// Spiele-Ecke – Kettenkrach: Grollo, der Oger-Metzger, zieht mit Kettenwaffen auf dem Rücken über Inseln – die Ketten schlagen
// von selbst zu, der Haken holt die Beute, Grollo verputzt sie und wird stärker. Werkstatt, Tagesaufgaben, Endgegner, Insel für Insel.
// Echtes 3D mit three.js (eigene Datei loch-three.js); Modelle in kette-daten.js, Haut-Bilder in kette-bilder.js.
// Alles bleibt auf dem Gerät (Eintrag „spiele-ecke-kette“ im Speicher), nichts geht ins Internet.
window.KK = window.KK || {};
/* Kettenkrach – Grollo, der Oger-Metzger: aus den Blender-Daten bauen (realistisch).
   Haut: gebackene Bilder (Farbe, Relief, Licht-Schatten, Rauheit) auf einem Netz mit Knochen.
   Augen: echte Augäpfel (Lederhaut mit Äderchen, Iris mit Fasern, Pupille, feuchter Glanz), die umherschauen.
   Ausrüstung: feste Teile an den Knochen (eigene Bilder bzw. Materialien).
   KK.Held(daten, opts) [VORSCHAU MIT KNIEN – aus knie-vorschau-bauen.ps1, nicht von Hand ändern] -> { gruppe, knochen, punkte, tick(dt), laufen(an,tempo), mampfen(), treffer(), schlag('L'|'R'),
                             ziehen(), schaue(vec3|null) }
   GRUNDREGEL: Arme nie erhoben. Schläge gehen flach auf Hüfthöhe (Oberkörper dreht, Arm schwingt nach vorn). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, BASIS = '';
  (function () { var s = document.currentScript; if (s && s.src) BASIS = s.src.replace(/[^\/]*$/, ''); })();

  function b64(s, Typ) {
    var bin = atob(s), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Typ(u.buffer);
  }
  var LADER = null;
  function bildLaden(datei, farbe) {
    LADER = LADER || new T.TextureLoader();
    var t = LADER.load((window.KK_BILDER && window.KK_BILDER[datei]) || BASIS + datei);
    t.colorSpace = farbe ? T.SRGBColorSpace : T.NoColorSpace;
    t.anisotropy = 8;
    return t;
  }

  /* ---------- Rauschen + Relief (für Teile ohne gebackene Bilder) ---------- */
  var GLSL_RAUSCH = [
    'float kkH3( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }',
    'float kkN3( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );',
    '  return mix( mix( mix( kkH3( i ), kkH3( i + vec3( 1, 0, 0 ) ), f.x ), mix( kkH3( i + vec3( 0, 1, 0 ) ), kkH3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),',
    '             mix( mix( kkH3( i + vec3( 0, 0, 1 ) ), kkH3( i + vec3( 1, 0, 1 ) ), f.x ), mix( kkH3( i + vec3( 0, 1, 1 ) ), kkH3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }',
    'vec3 kkRelief( vec3 n, float h, float st ) {',
    '  vec3 p = -vViewPosition; vec3 dx = dFdx( p ), dy = dFdy( p );',
    '  vec3 r1 = cross( dy, n ), r2 = cross( n, dx ); float det = dot( dx, r1 );',
    '  vec3 g = sign( det ) * ( dFdx( h ) * r1 + dFdy( h ) * r2 ) * st;',
    '  return normalize( abs( det ) * n - g ); }'
  ].join('\n');
  var RELIEF = {
    leder: 'kkN3( kkP * 140.0 ) * 0.5 + kkN3( kkP * 38.0 ) * 0.5',
    eisen: 'kkN3( kkP * 26.0 ) * 0.7 + kkN3( kkP * 90.0 ) * 0.2 + kkN3( kkP * vec3( 140.0, 40.0, 40.0 ) ) * 0.1',
    holz: 'kkN3( kkP * vec3( 8.0, 8.0, 160.0 ) ) * 0.7 + kkN3( kkP * 60.0 ) * 0.3',
    stoff: 'sin( kkP.x * 900.0 ) * sin( kkP.y * 900.0 + kkP.z * 900.0 ) * 0.25 * clamp( 1.0 - length( fwidth( kkP ) ) * 900.0 * 0.35, 0.0, 1.0 ) + kkN3( kkP * 60.0 ) * 0.5',   // Webmuster blendet aus, bevor es zu Streifen flimmert (Prüfer 12)
    grob: 'kkN3( kkP * vec3( 380.0, 120.0, 380.0 ) ) * 0.35 + kkN3( kkP * 45.0 ) * 0.45 + kkN3( kkP * 160.0 ) * 0.2',
    stroh: 'kkN3( kkP * vec3( 150.0, 4.0, 150.0 ) ) * 0.55 + kkN3( kkP * vec3( 420.0, 14.0, 420.0 ) ) * 0.25 + kkN3( kkP * 30.0 ) * 0.2',
    // Tierfell (Gegner): Haare laufen längs zum Körper (Modell-z = vorn/hinten), feine Strähnen quer dazu
    fell: 'kkN3( kkP * vec3( 520.0, 520.0, 46.0 ) ) * 0.5 + kkN3( kkP * vec3( 170.0, 170.0, 22.0 ) ) * 0.32 + kkN3( kkP * 28.0 ) * 0.18',
    // Baumrinde (Welt): tiefe Längsfurchen am Stamm (Modell-y = oben), grobe Platten dazwischen
    rinde: 'kkN3( kkP * vec3( 30.0, 2.2, 30.0 ) ) * 0.55 + kkN3( kkP * vec3( 90.0, 9.0, 90.0 ) ) * 0.3 + kkN3( kkP * 7.0 ) * 0.15'
  };
  function mitRelief(m, art, staerke, farbVar, rauVar, extra, spaet) {   // extra = GLSL nach der Farbe, spaet = GLSL nach Rauheit/Metall (darf Werte aus extra nutzen)
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vKkP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkP = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vKkP;\n' + GLSL_RAUSCH)
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 kkP = vKkP; float kkH = ' + RELIEF[art] + ';\n' +
          'diffuseColor.rgb *= 1.0 + ( kkH - 0.5 ) * ' + farbVar.toFixed(3) + ';\n' + (extra || ''))
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor * ( 1.0 + ( kkH - 0.5 ) * ' + rauVar.toFixed(3) + ' ), 0.05, 1.0 );')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (spaet || ''))
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = kkRelief( normal, kkH, ' + staerke.toFixed(5) + ' );');
    };
    m.customProgramCacheKey = function () { return 'kk-rel-' + art + staerke + farbVar + rauVar + (extra ? 'x' + extra.length : '') + (spaet ? 's' + spaet.length : ''); };
    return m;
  }

  /* Schürzenblut je Pixel statt je Eckpunkt: scharfe, ausgefranste Ränder, eingezogener brauner Hof, senkrechte Laufspuren,
     Spritzer; Wischspuren seitlich, wo er sich die Hände abwischt. kkP = Modellraum (y = Höhe, Schürze 0,15–0,48 m). */
  // Hauer (Prüfer 18: glatt-wachsig): zur Wurzel hin braungelb verfärbt, feine Längsrisse, die Spitzen glattgewetzt
  var ZAHN_FARBE = [
    'float kkWurzel = smoothstep( 0.995, 0.935, kkP.y + ( kkN3( kkP * 60.0 ) - 0.5 ) * 0.02 );',
    'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.55, 0.42, 0.24 ), kkWurzel * 0.75 );',
    'float kkRiss = smoothstep( 0.72, 0.8, kkN3( kkP * vec3( 320.0, 22.0, 320.0 ) + 5.0 ) ) * ( 1.0 - smoothstep( 1.0, 1.03, kkP.y ) );',
    'diffuseColor.rgb *= 1.0 - 0.45 * kkRiss;'
  ].join('\n');
  var ZAHN_SPAET = 'roughnessFactor = mix( roughnessFactor, 0.35, smoothstep( 0.99, 1.03, kkP.y ) );\nroughnessFactor = mix( roughnessFactor, 0.8, kkWurzel * 0.6 + kkRiss * 0.3 );';
  var SCHUERZEN_BLUT = [
    // Dreck am Saum: Schlamm spritzt beim Gehen von unten hoch (Prüfer 17: Schürze zu sauber, zu gleichmäßig)
    'float kkDr = 1.0 - smoothstep( 0.165, 0.29, kkP.y + ( kkN3( kkP * vec3( 40.0, 12.0, 40.0 ) ) - 0.5 ) * 0.1 );',
    'kkDr = kkDr * ( 0.55 + 0.45 * kkN3( kkP * 70.0 + 4.0 ) ) + smoothstep( 0.6, 0.68, kkN3( kkP * vec3( 55.0, 30.0, 55.0 ) + 6.0 ) ) * ( 1.0 - smoothstep( 0.2, 0.36, kkP.y ) );',   // Band unten + einzelne Spritzer darüber
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.056, 0.038 ) * ( 0.8 + 0.4 * kkN3( kkP * 300.0 ) ), clamp( kkDr * 1.2, 0.0, 0.9 ) );',
    'float kkB = kkN3( kkP * vec3( 9.0, 3.2, 9.0 ) ) * 0.5 + kkN3( kkP * vec3( 24.0, 8.0, 24.0 ) ) * 0.3 + kkN3( kkP * 75.0 ) * 0.2;',   // länglich: Blut zieht im Leinen nach unten (runde Flecken sahen aus wie Kuhfell)
    'float kkL = ( kkN3( kkP * vec3( 62.0, 5.0, 62.0 ) ) * 0.75 + kkN3( kkP * vec3( 150.0, 16.0, 150.0 ) ) * 0.25 ) * smoothstep( 0.36, 0.56, kkN3( kkP * 8.0 + 3.1 ) );',
    'float kkW = smoothstep( 0.09, 0.0, abs( abs( kkP.x ) - 0.19 ) ) * smoothstep( 0.45, 0.37, kkP.y ) * smoothstep( 0.25, 0.33, kkP.y );',
    'float kkBl = max( kkB - 0.585 + kkW * 0.13, ( kkL - 0.57 ) * 1.2 ) * smoothstep( 0.17, 0.3, kkP.y );',
    'float kkSp = kkN3( kkP * 190.0 ) * 0.7 + kkN3( kkP * 31.0 ) * 0.3;',
    'kkBl = max( kkBl, ( kkSp - 0.75 ) * 0.9 * smoothstep( 0.16, 0.3, kkP.y ) );',
    'float kkE = fwidth( kkBl ) * 1.3 + 0.001;',
    'float kkKern = smoothstep( 0.03 - kkE, 0.03 + kkE, kkBl );',
    'float kkHof = smoothstep( -0.022, 0.03, kkBl ) * 0.5;',
    'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.6, 0.43, 0.32 ), kkHof );',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.07, 0.011, 0.008 ) * ( 0.65 + 0.7 * kkN3( kkP * 40.0 ) ), kkKern * ( 0.72 + 0.24 * kkN3( kkP * 14.0 + 5.0 ) ) );'   // mal frisch und satt, mal ausgewaschen: das Leinen scheint durch
  ].join('\n');
  var MATS = null;
  function materialien() {
    if (MATS) return MATS;
    var S = function (o) { o.vertexColors = true; return new T.MeshStandardMaterial(o); };
    var P = function (o) { o.vertexColors = true; return new T.MeshPhysicalMaterial(o); };
    MATS = {
      zahn: mitRelief(P({ color: 0xb2a690, roughness: 0.6, clearcoat: 0.22, clearcoatRoughness: 0.38 }), 'eisen', 0.0012, 0.4, 0.4, ZAHN_FARBE, ZAHN_SPAET),   // vergilbt, rissig
      nagel: P({ color: 0x8a7350, roughness: 0.58, clearcoat: 0.14, clearcoatRoughness: 0.5 }),   // gelbliches, gesprungenes Horn
      haar: P({ color: 0x6e5a48, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
      fell: mitRelief(P({ color: 0x6a5240, roughness: 0.85 }), 'stoff', 0.001, 0.3, 0.2),   // zotteliger Fellbesatz: dunkel, matt
      wurst: mitRelief(P({ color: 0x5c2e1e, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.5 }), 'leder', 0.0016, 0.55, 0.3),   // geräuchert, runzlig, matt
      naht: S({ color: 0xcfa874, roughness: 0.85 }),
      naht_dunkel: S({ color: 0x24140f, roughness: 0.85 }),
      binde: mitRelief(S({ color: 0xb3a07e, roughness: 0.95 }), 'grob', 0.0018, 0.45, 0.1),
      leder: mitRelief(S({ color: 0x5c3d2b, roughness: 0.66 }), 'leder', 0.0016, 0.42, 0.5),
      leder_dunkel: mitRelief(S({ color: 0x2c1a12, roughness: 0.58 }), 'leder', 0.0016, 0.38, 0.5),
      schuerze: mitRelief(S({ color: 0xc4b596, roughness: 0.82 }), 'stoff', 0.0005, 0.3, 0.25, SCHUERZEN_BLUT, 'roughnessFactor = mix( roughnessFactor, 0.5, kkKern * ( 0.3 + 0.5 * kkN3( kkP * 14.0 + 5.0 ) ) );\nroughnessFactor = mix( roughnessFactor, 0.95, kkDr * 0.6 );'),   // frisches Blut glänzt noch etwas feucht, Schlamm ist stumpf (Prüfer 18: wie aufgeklebt)   // schweres Leinen, hell; Blut pixelgenau (Prüfer 13+14: aus Eckpunkt-Farben verwaschen/streifig)
      eisen: mitRelief(S({ color: 0x625f5c, metalness: 0.65, roughness: 0.66 }), 'eisen', 0.004, 0.45, 0.7),
      eisen_blut: mitRelief(S({ color: 0x625f5c, metalness: 0.65, roughness: 0.7 }), 'eisen', 0.004, 0.45, 0.7),   // Schulterpanzer mit Blutspritzern (Farbe je Punkt)
      eisen_dunkel: mitRelief(S({ color: 0x484d53, metalness: 0.85, roughness: 0.55 }), 'eisen', 0.004, 0.45, 0.7),
      eisen_rost: mitRelief(S({ color: 0x5e6064, metalness: 0.62, roughness: 0.74 }), 'eisen', 0.005, 0.55, 0.7),   // alte, rostige Schädelplatte
      messing: mitRelief(S({ color: 0x9a7438, metalness: 0.9, roughness: 0.5 }), 'eisen', 0.002, 0.35, 0.6),
      stahl: mitRelief(S({ color: 0xbcc3cb, metalness: 1, roughness: 0.38 }), 'eisen', 0.0018, 0.28, 0.6),
      blank: S({ color: 0xe8e6e0, metalness: 0.9, roughness: 0.27, envMapIntensity: 1.4 }),   // geschliffene Schneide: leicht angeraut, fängt aus jedem Winkel etwas Licht (als reiner Spiegel zeigte sie nur den dunklen Himmel)
      holz: mitRelief(S({ color: 0x6e4424, roughness: 0.75 }), 'holz', 0.002, 0.45, 0.3),
      holz_rot: S({ color: 0x8e2c1c, roughness: 0.5 }),
      seil: mitRelief(S({ color: 0xb89660, roughness: 0.9 }), 'stoff', 0.0015, 0.35, 0.1),
      hose: mitRelief(S({ color: 0x6e5a44, roughness: 0.93, side: T.DoubleSide }), 'grob', 0.0014, 0.3, 0.08)
    };
    KK.MATS = MATS;
    return MATS;
  }

  /* ---------- Haut ---------- */
  function hautMaterial(daten, U) {
    var B = daten.bilder || {}, mitBild = !!B.farbe;
    var m = new T.MeshPhysicalMaterial({
      color: 0xe0ecd2, roughness: 1, metalness: 0, vertexColors: !mitBild,   // Spur olivgrüner
      sheen: 0.35, sheenRoughness: 0.55, sheenColor: new T.Color(0.55, 0.32, 0.26),
      specularIntensity: 0.85   // feiner Fett- und Schweißglanz (Prüfer 16+17: matt wie Ton); Klarlack sah gleich aus, kostet am Handy aber Akku
    });
    if (mitBild) {
      m.map = bildLaden(B.farbe, true);
      m.normalMap = bildLaden(B.normal, false); m.normalScale = new T.Vector2(2.0, 2.0);
      var orm = bildLaden(B.orm, false);
      m.roughnessMap = orm; m.aoMap = orm; m.aoMapIntensity = 0.85;
    } else m.roughness = 0.62;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uBlitz = U.uBlitz; sh.uniforms.uRand = U.uRand;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vKkP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkP = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uBlitz; uniform float uRand;\nvarying vec3 vKkP;\n' + GLSL_RAUSCH)
        .replace('#include <map_fragment>', [
          '#include <map_fragment>',
          // große, unregelmäßige Farbzonen: hier rötlich-wettergegerbt, dort gräulich-fahl (Prüfer 16+17: überall gleich grüngelb)
          'float kkGross = kkN3( vKkP * 2.6 + 4.0 ) * 0.6 + kkN3( vKkP * 6.0 + 9.0 ) * 0.4;',
          'diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.2, 0.86, 0.8 ), smoothstep( 0.52, 0.72, kkGross ) * 0.55 );',
          'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.34, 0.4, 0.26 ) ) ) * vec3( 0.97, 0.98, 1.0 ), smoothstep( 0.46, 0.28, kkGross ) * 0.3 );',
          // Kopf und Schultern oben von Sonne und Staub ausgebleicht: von schräg oben (Spielansicht) heben sie sich ab (Prüfer 18)
          'vec3 kkWeltN = inverseTransformDirection( normalize( vNormal ), viewMatrix );',
          'diffuseColor.rgb *= 1.0 + 0.16 * smoothstep( 0.45, 0.95, kkWeltN.y ) * ( 0.7 + 0.6 * kkN3( vKkP * 30.0 ) );'
        ].join('\n'))
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          // feinste Hautstruktur (Poren, Fältchen) direkt im Bild gerechnet – blendet aus, bevor sie flimmern könnte
          'float kkW1 = length( fwidth( vKkP ) );',
          'float kkF1 = clamp( 1.0 - kkW1 * 700.0 * 0.55, 0.0, 1.0 ), kkF2 = clamp( 1.0 - kkW1 * 240.0 * 0.55, 0.0, 1.0 );',
          'float kkPor = smoothstep( 0.32, 0.0, kkN3( vKkP * 700.0 ) ) * kkF1;',
          'float kkFal = kkN3( vKkP * vec3( 240.0, 90.0, 240.0 ) + 7.0 ) * kkF2;',
          'normal = kkRelief( normal, kkFal * 0.5 - kkPor * 0.35, 0.0008 );',
          // gröbere, ledrige Oger-Haut: sichtbar auch aus mittlerer Entfernung (Prüfer 10: Körper glatt/wachsig)
          'float kkF3 = clamp( 1.0 - kkW1 * 85.0 * 0.5, 0.0, 1.0 );',
          'float kkLed = ( kkN3( vKkP * 85.0 + 13.0 ) * 0.65 + kkN3( vKkP * vec3( 150.0, 60.0, 150.0 ) + 29.0 ) * 0.35 ) * kkF3;',
          'normal = kkRelief( normal, kkLed, 0.0016 );',
          'roughnessFactor = clamp( roughnessFactor + kkPor * 0.08, 0.05, 1.0 );'
        ].join('\n'))
        .replace('#include <aomap_fragment>', [
          '#include <aomap_fragment>',
          // tiefe Mulden (Nasenlöcher, Ohren, Achseln) werfen sich selbst keinen Schatten: die eingebackene Abdunklung gilt hier auch für die Lampen (das kühle Kantenlicht leuchtete blau in die Nasenlöcher)
          '#ifdef USE_AOMAP',
          'reflectedLight.directDiffuse *= mix( 1.0, ambientOcclusion, 0.5 );',
          'reflectedLight.directSpecular *= ambientOcclusion * ambientOcclusion;',
          '#endif'
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          'float kkRand = pow( 1.0 - clamp( dot( normal, normalize( vViewPosition ) ), 0.0, 1.0 ), 3.0 );',
          // durchscheinender Rand (wie Licht in der Haut) + Treffer-Blitz
          'totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.9, 0.42, 0.3 ) * kkRand * uRand + uBlitz;',
          // Licht scheint an der Schattengrenze rötlich durch die Haut (wie eine Hand vor der Lampe)
          '#if NUM_DIR_LIGHTS > 0',
          'float kkNL = dot( normal, directionalLights[ 0 ].direction );',
          'float kkDurch = max( 0.0, ( kkNL + 0.5 ) / 1.5 ) - max( 0.0, kkNL ) * 0.85;',
          'totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.75, 0.16, 0.08 ) * kkDurch * directionalLights[ 0 ].color * 0.15 * ( 1.0 - kkRand * 0.5 );',
          '#endif'
        ].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'kk-haut6-' + mitBild; };
    return m;
  }

  function geometrie(t, Q) {
    var g = new T.BufferGeometry();
    var p16 = b64(t.p, Int16Array), n8 = b64(t.n, Int8Array);
    var P = new Float32Array(p16.length), N = new Float32Array(n8.length), i;
    for (i = 0; i < p16.length; i++) P[i] = p16[i] / 32767 * Q;
    for (i = 0; i < n8.length; i++) N[i] = n8[i] / 127;
    g.setAttribute('position', new T.BufferAttribute(P, 3));
    g.setAttribute('normal', new T.BufferAttribute(N, 3));
    if (t.uv) {
      var u16 = b64(t.uv, Uint16Array), UV = new Float32Array(u16.length);
      for (i = 0; i < u16.length; i++) UV[i] = u16[i] / 65535;
      g.setAttribute('uv', new T.BufferAttribute(UV, 2));
    }
    if (t.t) {
      var t8 = b64(t.t, Int8Array), TG = new Float32Array(t8.length);
      for (i = 0; i < t8.length; i++) TG[i] = t8[i] / 127;
      for (i = 3; i < t8.length; i += 4) TG[i] = t8[i] > 0 ? 1 : -1;
      g.setAttribute('tangent', new T.BufferAttribute(TG, 4));
    }
    if (t.c) {
      var c8 = b64(t.c, Uint8Array), CC = new Float32Array(c8.length);
      for (i = 0; i < c8.length; i++) CC[i] = Math.pow(c8[i] / 255, 2.2);
      g.setAttribute('color', new T.BufferAttribute(CC, 3));
    } else if (t.ao) {
      var ao = b64(t.ao, Uint8Array), C = new Float32Array(ao.length * 3);
      for (i = 0; i < ao.length; i++) { var a = 0.2 + 0.8 * ao[i] / 255; C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = a; }
      g.setAttribute('color', new T.BufferAttribute(C, 3));
    }
    g.setIndex(new T.BufferAttribute(t.i32 ? b64(t.i, Uint32Array) : b64(t.i, Uint16Array), 1));
    if (t.ki) {
      var ki = b64(t.ki, Uint8Array), kw = b64(t.kw, Uint8Array), n = ki.length / 2;
      var SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
      for (i = 0; i < n; i++) {
        SI[i * 4] = ki[i * 2]; SI[i * 4 + 1] = ki[i * 2 + 1];
        var w0 = kw[i * 2] / 255, w1 = kw[i * 2 + 1] / 255, s = (w0 + w1) || 1;
        SW[i * 4] = w0 / s; SW[i * 4 + 1] = w1 / s;
      }
      g.setAttribute('skinIndex', new T.BufferAttribute(SI, 4));
      g.setAttribute('skinWeight', new T.BufferAttribute(SW, 4));
    }
    return g;
  }

  /* ---------- Augapfel ---------- */
  function augenMaterial() {
    var m = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1 });
    m.onBeforeCompile = function (sh) {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vKkE;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkE = normalize( position );');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vKkE;\n' + GLSL_RAUSCH)
        .replace('#include <color_fragment>', [
          '#include <color_fragment>',
          'vec3 kkE = normalize( vKkE );',
          'float kkW = acos( clamp( kkE.z, -1.0, 1.0 ) );',             // Winkel von der Blickrichtung
          'float kkA = atan( kkE.y, kkE.x );',
          'float kkIris = 0.65, kkPup = 0.1;',   // kleine Pupille: Raubtierblick
          'vec3 kkLeder = vec3( 0.7, 0.55, 0.38 );',
          'float kkAder = smoothstep( 0.62, 0.7, kkN3( vec3( kkA * 4.0, kkW * 14.0, 0.0 ) ) * kkN3( vec3( kkA * 9.0, kkW * 5.0, 3.0 ) ) * 1.6 );',
          'kkLeder = mix( kkLeder, vec3( 0.6, 0.12, 0.08 ), clamp( kkAder * 1.3, 0.0, 1.0 ) * smoothstep( 0.66, 1.25, kkW ) );',
          'kkLeder = mix( kkLeder, vec3( 0.58, 0.22, 0.14 ), smoothstep( 0.8, 1.5, kkW ) * 0.6 );',   // blutunterlaufen zum Rand hin
          'kkLeder = mix( kkLeder, vec3( 0.68, 0.36, 0.26 ), smoothstep( 0.9, 1.5, kkW ) * 0.5 );',
          'kkLeder *= mix( 1.0, 0.72, smoothstep( 0.9, 1.6, kkW ) );',
          'float kkFaser = kkN3( vec3( kkA * 18.0, kkW * 3.0, 1.0 ) ) * 0.6 + kkN3( vec3( kkA * 42.0, kkW * 8.0, 5.0 ) ) * 0.4;',
          'float kkKrause = smoothstep( 0.05, 0.0, abs( kkW - kkPup - 0.12 - 0.03 * sin( kkA * 9.0 ) ) );',
          'vec3 kkIrisF = mix( vec3( 0.4, 0.07, 0.02 ), vec3( 0.95, 0.64, 0.13 ), clamp( smoothstep( kkPup, kkIris, kkW ) * 0.35 + kkFaser * 0.75 - kkKrause * 0.25, 0.0, 1.0 ) );',
          'kkIrisF = mix( kkIrisF, vec3( 0.06, 0.03, 0.015 ), smoothstep( kkIris - 0.13, kkIris - 0.01, kkW ) );',   // dunkler Rand
          'vec3 kkC = mix( kkIrisF, kkLeder, smoothstep( kkIris - 0.005, kkIris + 0.03, kkW ) );',
          'kkC = mix( vec3( 0.01 ), kkC, smoothstep( kkPup - 0.02, kkPup + 0.015, kkW ) );',
          'diffuseColor.rgb = kkC;'
        ].join('\n'))
        .replace('#include <emissivemap_fragment>', [
          '#include <emissivemap_fragment>',
          // Schatten vom Oberlid + feuchter Glanzpunkt (immer sichtbar, wie bei echten Augen)
          'diffuseColor.rgb *= 1.0 - 0.6 * smoothstep( 0.05, 0.75, normal.y );',
          'vec3 kkHl = normalize( normalize( vec3( -0.32, -0.26, 1.0 ) ) + vec3( 0.0, 0.0, 1.0 ) );',   // tiefer: unter dem schweren Oberlid sichtbar
          'totalEmissiveRadiance += vec3( 1.0, 0.97, 0.9 ) * ( smoothstep( 0.991, 0.996, dot( normal, kkHl ) ) * 1.8 + pow( max( dot( normal, kkHl ), 0.0 ), 30.0 ) * 0.08 );',
          'totalEmissiveRadiance += vec3( 1.0, 0.55, 0.1 ) * 0.22 * smoothstep( 0.6, 0.2, kkW ) * step( kkPup + 0.01, kkW );'   // glimmt böse von innen
        ].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'kk-auge5'; };
    return m;
  }

  /* ======================================================================= */
  function Held(daten, opts) {
    T = window.THREE; opts = opts || {};
    var self = this, Q = daten.q, mats = materialien();
    this.gruppe = new T.Group();
    this.koerperGruppe = new T.Group(); this.gruppe.add(this.koerperGruppe);
    var knochen = [], nach = {};
    daten.knochen.forEach(function (k) {
      var b = new T.Bone(); b.name = k.n; b.userData.p = new T.Vector3().fromArray(k.p);
      if (k.e >= 0) { var e = daten.knochen[k.e]; b.position.set(k.p[0] - e.p[0], k.p[1] - e.p[1], k.p[2] - e.p[2]); knochen[k.e].add(b); }
      else { b.position.fromArray(k.p); self.koerperGruppe.add(b); }
      knochen.push(b); nach[k.n] = b;
    });
    var inv = knochen.map(function (b) { return new T.Matrix4().makeTranslation(-b.userData.p.x, -b.userData.p.y, -b.userData.p.z); });
    this.skelett = new T.Skeleton(knochen, inv);
    this.knochen = nach;
    // Kopf etwas kleiner als modelliert: ein großer Kopf wirkt niedlich (Kindchenschema), ein kleiner, tief zwischen
    // den Schultern sitzender Kopf wirkt wuchtig und gefährlich. Alles am Kopf (Augen, Hauer, Platte, Haare) schrumpft mit.
    KK.KOPF_S = 0.88; if (nach.kopf) nach.kopf.scale.setScalar(KK.KOPF_S);
    this.U = { uRand: { value: 0.5 }, uBlitz: { value: new T.Color(0, 0, 0) } };

    var hg = geometrie(daten.haut, Q);
    var haut = new T.SkinnedMesh(hg, hautMaterial(daten.haut, this.U));
    haut.castShadow = true; haut.receiveShadow = true; haut.frustumCulled = false;
    this.koerperGruppe.add(haut); haut.bind(this.skelett, new T.Matrix4());
    this.haut = haut;

    function anKnochen(obj, kn) { var b = nach[kn], p = b.userData.p; obj.position.sub(p); b.add(obj); }
    // Ausrüstung
    var ausr = daten.ausruestung || null, ausrMat = null;
    if (ausr && ausr.bilder && ausr.bilder.farbe) {
      var orm = bildLaden(ausr.bilder.orm, false);
      ausrMat = new T.MeshStandardMaterial({ map: bildLaden(ausr.bilder.farbe, true), normalMap: bildLaden(ausr.bilder.normal, false),
        roughnessMap: orm, metalnessMap: orm, aoMap: orm, aoMapIntensity: 0.7, roughness: 1, metalness: 1 });
    }
    (daten.teile || []).forEach(function (t) {
      var g = geometrie(t, Q);
      var mat = t.m === 'atlas' ? ausrMat : (mats[t.m] || mats.leder);
      if (!mat) return;
      var mesh = new T.Mesh(g, mat); mesh.castShadow = true; mesh.receiveShadow = true;
      anKnochen(mesh, t.k);
    });
    // Kleider (bewegen sich mit den Knochen)
    (daten.kleider || []).forEach(function (t) {
      var k = new T.SkinnedMesh(geometrie(t, Q), mats[t.m] || mats.leder);
      k.castShadow = true; k.receiveShadow = true; k.frustumCulled = false;
      self.koerperGruppe.add(k); k.bind(self.skelett, new T.Matrix4());
    });
    // Augen
    var M = daten.marken, am = augenMaterial(), r = M.augeR_ || 0.03;
    this.augen = []; this.lider = [];
    ['augeL', 'augeR'].forEach(function (a, k) {
      var halter = new T.Group(); halter.position.fromArray(M[a]); anKnochen(halter, 'kopf');
      var ap = new T.Mesh(new T.SphereGeometry(r, 48, 32), am); ap.castShadow = false;
      halter.add(ap);
      halter.userData.grund = new T.Euler(0.13, (k ? -1 : 1) * 0.1, 0);
      self.augen.push(halter);
      // Lid zum Blinzeln: Kappe über dem Augapfel, sonst oben unter der Haut versteckt
      var lf = M[k ? 'lidR' : 'lidL'] || [0.45, 0.42, 0.36];
      var lm = mitRelief(new T.MeshStandardMaterial({ color: new T.Color().setRGB(lf[0], lf[1], lf[2], T.SRGBColorSpace), roughness: 0.6 }), 'leder', 0.0008, 0.15, 0.2);
      var lidH = new T.Group(); lidH.position.fromArray(M[a]); anKnochen(lidH, 'kopf');
      var lid = new T.Mesh(new T.SphereGeometry(r * 1.07, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), lm);
      lidH.add(lid); lid.rotation.x = -1.25; self.lider.push(lid);
    });
    // Haltepunkte (für Ketten, Haken, Waffen, Schilde)
    function punkt(kn, arr) { var o = new T.Object3D(); o.position.fromArray(arr); anKnochen(o, kn); return o; }
    this.punkte = { mund: punkt('kopf', M.mund) };
    if (M.anker) {
      this.punkte.anker = M.anker.map(function (a) { return punkt('brust', a); });
      this.punkte.winde = punkt('koerper', M.winde);
      this.punkte.faustL = punkt('unterarmL', M.faustL); this.punkte.faustR = punkt('unterarmR', M.faustR);
      this.punkte.schildL = punkt('unterarmL', M.unterarmL.slice(0, 3)); this.punkte.schildR = punkt('unterarmR', M.unterarmR.slice(0, 3));
    }
    this.marken = M; this.hoehe = M.hoehe;

    this.zeit = Math.random() * 10; this.lauf = 0; this.laufZiel = 0; this.phase = 0; this.tempo = 1;
    this.mampfT = -1; this.trefferT = -1; this.ruckT = -1; this.ruckS = 1; this.schlagT = { L: -1, R: -1 }; this.ziehT = -1;
    this.knurrT = 3; this.knurr = 0; this.maulExtra = 0;
    this.leerT = 5 + Math.random() * 3; this.leerZ = -1; this.leerArt = 0;   // Eigenheiten im Stehen: Nacken knacken / tief schnauben
    this.blinzelT = 2 + Math.random() * 3; this.blinzel = 0;
    this.blickT = 1; this.blick = new T.Vector2(); this.blickZiel = new T.Vector2(); this.blickPunkt = null;
    this.tick(0);
  }

  Held.prototype.laufen = function (an, tempo) { this.laufZiel = an ? 1 : 0; if (tempo) this.tempo = tempo; };
  Held.prototype.mampfen = function () { this.mampfT = 0; };
  Held.prototype.treffer = function () { this.trefferT = 0; };
  Held.prototype.schlag = function (sei) { if (this.schlagT[sei] < 0) this.schlagT[sei] = 0; };
  Held.prototype.ziehen = function () { this.ziehT = 0; };
  Held.prototype.ruck = function (seite) { this.ruckT = 0; this.ruckS = seite || 1; };
  Held.prototype.schaue = function (v) { this.blickPunkt = v; };

  function weich(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

  Held.prototype.tick = function (dt) {
    var K = this.knochen, t = (this.zeit += dt), S = Math.sin, PI = Math.PI;
    this.lauf += (this.laufZiel - this.lauf) * Math.min(1, dt * 6);
    var L = this.lauf;
    this.phase += dt * (4.4 + 1.2 * this.tempo) * (0.25 + 0.75 * L);
    var ph = this.phase;
    var atem = S(t * 1.55) * (1 - L * 0.5);   // schwerer Körper atmet langsam und tief (vorher 1.9)
    // Schritt: wenn ein Fuß aufsetzt (Beinschwung kehrt um), darf die Welt das spüren (Staub, leichtes Beben)
    var fussS = S(ph) >= 0; if (this._fussS !== undefined && fussS !== this._fussS && L > 0.5 && this.beiSchritt) this.beiSchritt(fussS ? 'R' : 'L', L); this._fussS = fussS;
    K.brust.scale.set(1 + 0.02 * atem, 1 + 0.01 * atem, 1 + 0.026 * atem);
    K.wurzel.position.y = K.wurzel.userData.p.y + Math.abs(S(ph)) * 0.05 * L - 0.008 * (1 - L);
    // Ruhehaltung nicht steif: Gewicht auf einem Bein (Hüfte gekippt, verlagert sich langsam), Körper leicht eingedreht
    // Gewicht wechselt alle gut 20 s langsam aufs andere Bein (vorher stand er immer auf demselben), dazwischen leichtes Pendeln
    var ruhe = 1 - L, gewichtS = Math.tanh(2.2 * S(t * 0.13 + 0.6)), gewicht = 0.04 * gewichtS + 0.008 * S(t * 0.31), schlagGewicht = 0, schlagKopf = 0, lehnSumme = 0;
    // im Kampf steht er fest wie vorher (sonst verschiebt das Pendeln die Reichweite der Waffen um ein paar Zentimeter)
    var kampfZiel = this.schlagT.L >= 0 || this.schlagT.R >= 0 || this.ziehT >= 0 || this.ruckT >= 0 || this.trefferT >= 0 ? 1 : 0;
    this.kampf = (this.kampf || 0) + (kampfZiel - (this.kampf || 0)) * Math.min(1, dt * 9);
    gewicht = gewicht * (1 - this.kampf) + 0.035 * this.kampf;
    K.koerper.rotation.set(0.04 * L, S(ph) * 0.06 * L + 0.05 * ruhe, S(ph) * 0.09 * L + gewicht * ruhe);
    var dreh = 0, armVorL = -0.03 * ruhe, armVorR = 0.06 * ruhe, unterL = 0.04 * L, unterR = 0.1, vorbeug = 0, sacken = 0, self = this;   // rechte Faust mit dem Hackebeil leicht bereit (Arme bleiben unten)
    ['L', 'R'].forEach(function (sei) {
      var s = self.schlagT[sei]; if (s < 0) return;
      s = self.schlagT[sei] += dt;
      var sg = sei === 'L' ? 1 : -1, aus = 0;
      // Ablauf wie ein schwerer Hieb: ausholen (Gewicht nach hinten), kurzer harter Schlag, Nachschwung (der Körper dreht
      // weiter, der Arm bleibt unten), dann langsam zurück. Der Arm geht dabei nie weiter nach vorn als vorher (nie hoch).
      if (s < 0.22) aus = -weich(s / 0.22) * 0.52;
      else if (s < 0.36) aus = -0.52 + weich((s - 0.22) / 0.14) * 1.17;   // Hieb so lang wie vorher (0,14 s): schneller rutscht das Beil durch die Puppe
      else if (s < 0.46) aus = 0.65;
      else if (s < 0.97) aus = 0.65 * (1 - weich((s - 0.46) / 0.51));
      else self.schlagT[sei] = -1;
      var hol = s < 0.26 ? Math.sin(Math.min(1, s / 0.18) * PI * 0.5) * (1 - weich((s - 0.18) / 0.08)) : 0;   // Ausholen: 0..1..0, vor dem Einschlag schon vorbei
      var nachS = s > 0.3 && s < 0.88 ? Math.sin((s - 0.3) / 0.58 * PI) : 0;                                // Nachschwung des Oberkörpers
      // Hackebeil (rechts): schräger Hieb mit ganzem Oberkörper. Fleischklopfer (links): hämmert eher von oben, weniger Drehung.
      var klopfer = sei === 'L';
      dreh += -sg * aus * (klopfer ? 0.5 : 0.8) - sg * nachS * (klopfer ? 0.12 : 0.24);
      var beug = Math.max(0, aus) * (klopfer ? 0.15 : 0.5) + Math.max(0, -aus) * (klopfer ? 1.5 : 0.9);   // beim Ausholen Ellbogen beugen (Oberarm bleibt unten): Klopfer kommt so von oben
      // Nachschwung: er lehnt sich hinein (Prüfer 19: Körper blieb starr) – der Arm dreht um genau diesen Winkel zurück, bleibt also unten
      var lehn = 0.1 * nachS; lehnSumme += lehn;
      if (klopfer) { armVorL += aus * 0.62; unterL += beug; } else { armVorR += aus * 0.7; unterR += beug; }
      vorbeug += Math.max(0, aus) * (klopfer ? 0.16 : 0.12) - 0.08 * hol + lehn;   // beim Ausholen kurz aufrichten, beim Nachschwung hinein lehnen
      schlagGewicht += sg * 0.04 * hol - sg * 0.05 * nachS;   // Gewicht erst aufs hintere, dann aufs vordere Bein
      schlagKopf = Math.max(schlagKopf, nachS);                // Kopf taucht in den Hieb mit ein
      if (s > 0.29 && s < 0.6) sacken = Math.max(sacken, Math.sin((s - 0.29) / 0.31 * PI));   // Gewicht: beim Einschlag kurz in die Knie
    });
    if (this.ruckT >= 0) {
      var rk = this.ruckT += dt;
      if (rk < 0.45) { var rw = Math.sin(Math.min(1, rk / 0.45) * PI); dreh += this.ruckS * 0.32 * rw; vorbeug += 0.08 * rw; armVorL -= 0.12 * rw; armVorR -= 0.12 * rw; unterL += 0.4 * rw; unterR += 0.4 * rw; }   // Ellbogen beim Ruck anwinkeln: Waffen bleiben über dem Boden
      else this.ruckT = -1;
    }
    if (this.ziehT >= 0) {
      var z = this.ziehT += dt;
      if (z < 0.9) { var k = S(Math.min(1, z / 0.9) * PI); vorbeug -= 0.12 * k; armVorR -= 0.35 * k * (0.6 + 0.4 * Math.abs(S(z * 14))); unterR += 0.55 * k; dreh += 0.25 * k; }   // beim Ziehen Ellbogen anwinkeln wie an einem Seil
      else this.ziehT = -1;
    }
    // Leerlauf-Eigenheiten (nur im Stehen und wenn sonst nichts läuft)
    var beschaeftigt = L > 0.05 || this.schlagT.L >= 0 || this.schlagT.R >= 0 || this.ziehT >= 0 || this.mampfT >= 0 || this.trefferT >= 0 || this.ruckT >= 0;
    var nackenZ = 0, schnaufAuf = 0, schnaufAus = 0, umschauY = 0;
    if (this.leerZ >= 0) {
      var lz = this.leerZ += dt;
      if (beschaeftigt) this.leerZ = -1;
      else if (this.leerArt === 0 && lz < 1.6) {   // Nacken knacken: Kopf links, rechts, Schultern rollen
        var nk = lz / 1.6; nackenZ = Math.sin(nk * PI * 2) * 0.16 * Math.sin(nk * PI);
        var sr = Math.sin(nk * PI); vorbeug -= 0.05 * sr; armVorL -= 0.08 * Math.sin(nk * PI * 2); armVorR -= 0.08 * Math.sin(nk * PI * 2 + 1.2);
      } else if (this.leerArt === 1 && lz < 1.9) {   // tief einatmen, dann schnaubend aus
        if (lz < 1.1) schnaufAuf = weich(lz / 1.1); else { if (lz - dt < 1.1) this.schnaubNeu = 1; schnaufAuf = 1 - weich((lz - 1.1) / 0.5); schnaufAus = Math.sin(Math.min(1, (lz - 1.1) / 0.8) * PI); }
        vorbeug -= 0.05 * schnaufAuf;
      } else if (this.leerArt === 2 && lz < 2.6) {   // misstrauisch über die Schulter schauen: Oberkörper dreht mit, die Ketten schwingen nach
        var us = lz / 2.6, uw = weich(us / 0.28) * (1 - weich((us - 0.72) / 0.28));
        dreh += 0.32 * uw * this.leerSeite; umschauY = 0.62 * uw * this.leerSeite; vorbeug += 0.04 * uw;
      } else this.leerZ = -1;
    } else if (!beschaeftigt) {
      this.leerT -= dt;
      if (this.leerT < 0) { this.leerT = 7 + Math.random() * 6; this.leerZ = 0; this.leerArt = (this.leerArt + 1) % 3; if (this.leerArt === 2) this.leerSeite = -(this.leerSeite || -1); }
    }
    if (schnaufAuf > 0) {   // tiefer Atemzug überdeckt das normale Atmen (sonst heben sich beide auf)
      var na = atem * (1 - schnaufAuf), tief = 0.03 * schnaufAuf;
      K.brust.scale.set(1 + 0.016 * na + tief, 1 + 0.008 * na + tief * 0.5, 1 + 0.02 * na + tief * 1.3);
    }
    var blitz = 0, rueck = 0, zorn = 0;
    if (this.trefferT >= 0) {   // getroffen: Oberkörper + Kopf schnappen zurück, Knie geben nach, Arme schwingen nach hinten (nie hoch), dann wütend schnauben
      var tr = this.trefferT += dt;
      if (tr < 0.8) {
        blitz = Math.max(0, 1 - tr / 0.28);
        rueck = tr < 0.09 ? weich(tr / 0.09) : 1 - weich((tr - 0.09) / 0.6);
        sacken = Math.max(sacken, rueck * 0.9); vorbeug -= 0.13 * rueck;
        armVorL -= 0.14 * rueck; armVorR -= 0.14 * rueck; unterL += 0.25 * rueck; unterR += 0.25 * rueck;
        zorn = tr > 0.35 ? Math.sin(Math.min(1, (tr - 0.35) / 0.45) * PI) : 0;
        if (tr > 0.42 && tr - dt <= 0.42) this.schnaubNeu = 1.25;   // wütend aus der Nase schnauben
      } else this.trefferT = -1;
    }
    K.wurzel.position.y -= 0.022 * sacken;   // Körper sackt beim Einschlag kurz ein
    K.koerper.rotation.y += dreh * 0.3;      // Hüfte dreht bei jeder Drehung des Oberkörpers mit (Schlag, Ruck, Ziehen)
    K.koerper.rotation.z += schlagGewicht;   // Hieb: Gewicht hinten beim Ausholen, vorn beim Nachschwung
    K.brust.rotation.set(0.06 + vorbeug + 0.03 * L - 0.012 * atem * (1 - schnaufAuf),dreh * 0.75 + S(t * 0.5) * 0.03 * (1 - L), -S(ph) * 0.05 * L);
    // VORSCHAU MIT KNIEN: Oberschenkel, Unterschenkel (Knie) und Fuß getrennt. Beim Vorschwingen beugt das Knie stark,
    // im Stand sind beide Knie locker gebeugt (das entlastete etwas mehr, wechselt langsam), Füße stehen etwas breiter
    // und bleiben flach auf dem Boden. Beim Einschlag/Treffer federt er in den Knien statt nur abzusacken.
    var aL = S(ph) * 0.5 * L, aR = -S(ph) * 0.5 * L, cph = Math.cos(ph), wechsel = -gewichtS;   // das entlastete Bein (tiefere Hüftseite) ist stärker gebeugt
    var kL = L * (0.12 + 0.62 * Math.max(0, -cph)) + ruhe * (0.12 + 0.07 * wechsel) + 0.8 * sacken;
    var kR = L * (0.12 + 0.62 * Math.max(0, cph)) + ruhe * (0.12 - 0.07 * wechsel) + 0.8 * sacken;
    var hL = aL - kL * 0.5, hR = aR - kR * 0.5, breit = 0.035 * ruhe;
    K.beinL.rotation.set(hL, 0, breit - 0.03); K.beinR.rotation.set(hR, 0, -breit + 0.03);
    if (K.schienbeinL) {
      K.schienbeinL.rotation.x = kL; K.schienbeinR.rotation.x = kR;
      K.fussL.rotation.set(-(hL + kL), 0, -(breit - 0.03)); K.fussR.rotation.set(-(hR + kR), 0, breit - 0.03);
      // Hüfthöhe aus der Beinlänge: das längere (Stand-)Bein steht genau auf dem Boden – kein Einsinken, kein Schweben
      var beinH = function (h, k) { return 0.17 * Math.cos(h) + 0.03 * Math.sin(h) + 0.11 * Math.cos(h + k) - 0.025 * Math.sin(h + k); };
      K.wurzel.position.y += -Math.abs(S(ph)) * 0.05 * L + 0.022 * sacken - (0.28 - Math.max(beinH(hL, kL), beinH(hR, kR)));
    }
    var pendel = S(t * 1.2) * 0.03;
    armVorL += lehnSumme; armVorR += lehnSumme;   // Hineinlehnen beim Nachschwung: die Arme gleichen es aus, sie hängen weiter senkrecht (nie nach vorn-oben)
    K.armL.rotation.set(-S(ph) * 0.28 * L + pendel - armVorL, -dreh * 0.3, 0.06 + 0.05 * L);
    K.armR.rotation.set(S(ph) * 0.28 * L - pendel - armVorR, -dreh * 0.3, -0.06 - 0.05 * L);
    K.unterarmL.rotation.set(-0.1 - unterL - 0.1 * L * Math.max(0, S(ph)) - 0.24 * L * Math.max(0, -S(ph)), 0, 0);   // auch beim Rückschwung leicht angewinkelt: Waffe bleibt über dem Boden
    K.unterarmR.rotation.set(-0.1 - unterR - 0.1 * L * Math.max(0, -S(ph)) - 0.32 * L * Math.max(0, S(ph)), 0, 0);
    K.kopf.rotation.set(0.0 + S(ph * 2) * 0.04 * L - 0.09 * schnaufAuf + 0.05 * schnaufAus, S(t * 0.37) * 0.2 * (1 - L) * (1 - Math.abs(umschauY) / 0.62) - dreh * 0.4 - 0.04 * ruhe + umschauY, S(t * 0.29) * 0.035 - gewicht * 0.7 * ruhe + nackenZ + 0.08 * rueck);   // Kopf gleicht die Hüfte aus
    K.kopf.rotation.x += 0.03 * rueck + 0.06 * zorn + 0.05 * schlagKopf;   // Treffer: der Oberkörper fängt den Stoß ab, der Kopf bleibt fast waagerecht (zurückgeworfen knickte der Hals sichtbar ab, Prüfer 14); beim Schnauben senkt er ihn wie ein Stier
    this.knurrT -= dt;
    if (this.knurrT < 0) { this.knurrT = 3 + Math.random() * 4; this.knurr = 1; }
    this.knurr = Math.max(0, this.knurr - dt * 1.6);
    var kiefer = 0.065 + 0.02 * S(t * 1.3) + Math.abs(S(this.knurr * PI * 3)) * 0.08 * this.knurr + 0.16 * schnaufAus + 0.24 * zorn;   // Maul leicht offen, schweres Atmen; nach einem Treffer wütend aufgerissen
    var quetsch = 0, bauch = 0;
    if (this.mampfT >= 0) {
      var m = this.mampfT += dt;
      if (m < 0.3) { var a = weich(m / 0.3); kiefer = 0.02 + 0.6 * a; K.kopf.rotation.x -= 0.28 * a; }
      else if (m < 0.42) { var b = weich((m - 0.3) / 0.12); kiefer = 0.62 - 0.6 * b; K.kopf.rotation.x -= 0.28 - 0.4 * b; quetsch = b * 0.6; }
      else if (m < 1.6) { var kk = (m - 0.42) / 1.18; kiefer = 0.02 + 0.14 * Math.abs(S(kk * PI * 4)); K.kopf.rotation.x += 0.12 * (1 - kk); bauch = weich((kk - 0.6) / 0.4) * (1 - weich((kk - 0.9) / 0.1)); }
      else this.mampfT = -1;
    }
    K.kiefer.rotation.set(kiefer + this.maulExtra, 0, 0);
    K.koerper.scale.set(1 + 0.05 * bauch, 1, 1 + 0.07 * bauch);
    quetsch = Math.max(quetsch, blitz * 0.8);
    this.U.uBlitz.value.setRGB(0.05 * blitz * blitz, 0.004 * blitz * blitz, 0.003 * blitz * blitz);   // nur ein Hauch Rot (gilt für alle Teile des Helden; kräftiger färbte ihn ganz orange wie im Comic)
    var q = quetsch * 0.06;
    this.koerperGruppe.scale.set(1 + q, 1 - q, 1 + q);
    // Augen: kurze Blicksprünge (wie echte Augen), sonst ruhig
    this.blickT -= dt;
    if (this.blickT < 0) { this.blickT = 0.6 + Math.random() * 2.2; this.blickZiel.set((Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.25); }
    this.blick.lerp(this.blickZiel, Math.min(1, dt * 22));
    var bx = this.blick.x, by = this.blick.y;
    this.augen.forEach(function (a) { var g = a.userData.grund; a.rotation.set(g.x - by, g.y + bx, 0); });
    this.blinzelT -= dt;
    if (this.blinzelT < 0) { this.blinzelT = 2.5 + Math.random() * 4; this.blinzel = 0.0001; }
    var zu = 0;
    if (this.blinzel > 0) { this.blinzel += dt; var bz = this.blinzel / 0.17; zu = bz < 0.5 ? bz * 2 : Math.max(0, 2 - bz * 2); if (bz >= 1) this.blinzel = 0; }
    if (this.trefferT >= 0) zu = Math.max(zu, 0.85);
    var ruhe = 0.2;   // Oberlid hängt in Ruhe leicht über der Iris: lauernder statt müder Blick (Augen bleiben klar erkennbar)
    this.lider.forEach(function (l) { l.rotation.x = -1.25 + ruhe + zu * (1.45 - ruhe) - by * 0.6; });
  };

  KK.Held = Held;
  KK.heldMaterialien = materialien;
  KK.heldGeo = geometrie;
  KK.mitRelief = mitRelief;
})();
/* Kettenkrach – Grollos Waffen: zwei in den Fäusten, vier an Ketten am Rückengestell, zwei Schilde an den Armschienen.
   Die Ketten sind echt beweglich (Glied für Glied gerechnet): sie hängen schwer, schwingen beim Laufen nach,
   prallen am Körper ab, und im Kampf fliegen die Waffen von selbst nach vorn und krachen herunter.
   KK.Ausruestung(held, szene, opts) -> { tick(dt), angriff(i), angriffsFolge(), wirbel(an), plaetze }
   opts.plaetze: { faustL, faustR, schildL, schildR, ketten: [0..3] }  (was schon freigespielt ist; Probe: alles) */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T;

  var ANORDNUNG = {
    faustR: 'hackebeil', faustL: 'klopfer', schildL: 'hackklotz', schildR: 'eisenschild',
    ketten: ['stachelkugel', 'haken', 'saege', 'amboss']      // oben links, oben rechts, unten links, unten rechts
  };
  var KETTEN_LAENGE = [0.645, 0.59, 0.735, 0.76];   // obere Ketten 24 cm kürzer: das Gestell ist seit 13.12. 04:30 25 cm niedriger (Bügel ragten über die Schultern)   // Haken-Kette kürzer: der größere Haken hängt frei statt am Boden zu liegen; Kugel + Säge seit dem Galgen-Gestell 3,5 cm kürzer (Stacheln/Zähne stachen sonst in den Boden)
  var GEWICHT = { stachelkugel: 7, haken: 5, saege: 4, amboss: 9 };
  // jede Kettenwaffe greift anders an (Ausholen -> Treffer -> Nachschwingen), passend zu Gewicht und Form
  // Peitschen (13.12., sein Wunsch „das muss richtig peitschen und knallen“): jeder Hieb hat drei Teile –
  //   aus:     so lange holt die Waffe erst außen hinten auf Hüfthöhe aus (nie hoch über den Kopf),
  //   peitsch: dann reißt Grollo die Kette mit einem Ruck nach vorn: die Kraft greift zuerst in der Kettenmitte an,
  //            die Waffe hängt nach und schnalzt hinterher (Peitschenwelle),
  //   knall:   ab diesem Tempo der Spitze (m/s) knallt es: Luftring + Blitz + Knall-Geräusch (Amboss: dumpfe Druckwelle)
  var STIL = {
    stachelkugel: { art: 'schlag', hoch: 0.17, vor: 300, auf: 110, ab: 260, runter: 260, ende: 0.46, aus: 0.13, peitsch: 380, knall: 11.5 },   // flacher Peitschenbogen von der Seite nach vorn, dann schwer herunter
    amboss:       { art: 'schlag', hoch: 0.22, vor: 260, auf: 80, ab: 290, runter: 360, ende: 0.52, aus: 0.15, peitsch: 0, knall: 13, druck: true },   // schwer: flacher Bogen nach vorn, dann wuchtig herunter (nicht hoch über den Kopf)
    haken:        { art: 'wurf', ende: 0.5, aus: 0.1, peitsch: 300, knall: 10 },
    saege:        { art: 'fege', ende: 0.42, aus: 0, peitsch: 260, peitschAb: 0.15, knall: 9 }   // die Säge holt in ihrem Fegen schon selbst außen aus: Ruck erst, wenn sie quer losfegt
  };
  KK.KETTEN_STIL = STIL;
  var DECKE = 1.15;   // höchster Punkt einer Kettenwaffe über Grollos Füßen (Kopf oben ≈ 1,15 m)
  // so weit rollt die Winde beim Angriff ab (1 = gar nicht): Säge und Amboss hängen tief und kurz, der Haken wird geworfen
  var AUSL = { stachelkugel: 1.65, haken: 1.9, saege: 1.68, amboss: 1.68 };   // Kugel/Haken: Winde gibt mehr nach, damit die kürzere Kette genauso weit reicht wie vorher (0,885·1,2 bzw. 0,83·1,35)
  var GROESSE = 1.22;   // Oger-Waffen: etwas größer als die Modelle
  var GR_EXTRA = { haken: 1.22, saege: 1.2 };   // Prüfer 11: Haken und Säge wirkten aus Spielabstand zu klein
  function gr(name) { return GROESSE * (GR_EXTRA[name] || 1); }
  var MITTE = { stachelkugel: [0.11 * gr('stachelkugel'), 0.13 * gr('stachelkugel')], haken: [0.16 * gr('haken'), 0.085 * gr('haken')], saege: [0.03 * gr('saege'), 0.12 * gr('saege')], amboss: [0.1 * gr('amboss'), 0.1 * gr('amboss')] };   // Abstand Öse->Mitte, Größe

  /* Klingen-Stahl je Pixel: feine Schleifspuren (blenden aus der Ferne aus, damit nichts flimmert), Rostflecken (matt, kein Metallglanz), kleine Narben im Stahl.
     kkP = Modellraum der Waffe (Hackebeil-Klinge etwa 0,25 lang) */
  var KLINGE_FARBE = [
    'float kkFern = clamp( 1.0 - length( fwidth( kkP ) ) * 420.0 * 0.35, 0.0, 1.0 );',
    'float kkSchliff = ( kkN3( kkP * vec3( 420.0, 9.0, 420.0 ) ) * 0.6 + kkN3( kkP * vec3( 1100.0, 30.0, 1100.0 ) ) * 0.4 - 0.5 ) * kkFern;',
    'float kkRost = smoothstep( 0.63, 0.75, kkN3( kkP * 22.0 + 7.3 ) * 0.65 + kkN3( kkP * 70.0 ) * 0.35 );',
    'float kkPit = smoothstep( 0.8, 0.88, kkN3( kkP * 300.0 ) ) * kkFern;',
    'diffuseColor.rgb *= 1.0 + 0.07 * kkSchliff;',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.062, 0.032 ) * ( 0.75 + 0.5 * kkN3( kkP * 140.0 ) ), kkRost * 0.75 );',
    'diffuseColor.rgb *= 1.0 - 0.45 * kkPit;'
  ].join('\n');
  var KLINGE_SPAET = 'roughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.6 * kkSchliff ) + kkRost * 0.35 + kkPit * 0.2, 0.05, 1.0 );\nmetalnessFactor *= 1.0 - 0.75 * kkRost;';
  // nur Hackebeil: blank geschliffene Fase an der Schneide (im Modell unten bei y = -0,136, Fase bis etwa -0,115) – heller, glatter Stahl ohne Rost
  // Grauschleier aus dem Modell nur zu gut einem Drittel übernehmen (sonst dunkelbraun wie ein Brett), Blut (rötlich) voll behalten
  var BEIL_VORN = 'float kkBlutV = clamp( ( vColor.r - vColor.g ) * 6.0, 0.0, 1.0 );\ndiffuseColor.rgb = diffuse * mix( mix( vec3( 1.0 ), vColor.rgb, 0.35 ), vColor.rgb, kkBlutV );\n';   // vColor.rgb: je nach three-Fassung ist vColor vec3 oder vec4
  // Beil: eigener, polierterer Stahl – Schliff nur im Glanz (als Farbe wirkte er wie Holzmaserung), Rost nur selten, kleine Narben bleiben
  var BEIL_STAHL = [
    'float kkFern = clamp( 1.0 - length( fwidth( kkP ) ) * 420.0 * 0.35, 0.0, 1.0 );',
    'float kkSchliff = ( kkN3( kkP * vec3( 30.0, 600.0, 14.0 ) ) * 0.6 + kkN3( kkP * vec3( 60.0, 1400.0, 30.0 ) ) * 0.4 - 0.5 ) * kkFern;',
    'float kkRost = smoothstep( 0.72, 0.82, kkN3( kkP * 22.0 + 7.3 ) * 0.65 + kkN3( kkP * 70.0 ) * 0.35 );',
    'float kkPit = smoothstep( 0.82, 0.9, kkN3( kkP * 300.0 ) ) * kkFern;',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.062, 0.032 ) * ( 0.75 + 0.5 * kkN3( kkP * 140.0 ) ), kkRost * 0.7 );',
    'diffuseColor.rgb *= 1.0 - 0.35 * kkPit;'
  ].join('\n');
  var BEIL_FARBE = BEIL_VORN + BEIL_STAHL + '\nfloat kkSchneide = smoothstep( -0.111, -0.121, kkP.y );\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.78, 0.77, 0.75 ) * ( 0.9 + 0.2 * kkN3( kkP * vec3( 900.0, 40.0, 60.0 ) ) ), kkSchneide );' +
    // Gebrauchsspuren (Prüfer 17: flache, einfarbige Platte): Rost am Rücken, helle Kratzer quer über das Blatt, Scharten in der Schneide
    '\nvec3 kkFn = normalize( cross( dFdx( kkP ) * 1000.0, dFdy( kkP ) * 1000.0 ) + vec3( 1e-6 ) );' +   // Flächenrichtung: Rücken und Stirnseiten sind dunkel geschmiedet (wirkten hell gestreift wie Holz)
    '\nfloat kkSchmal = smoothstep( 0.45, 0.25, abs( kkFn.x ) ) * ( 1.0 - kkSchneide );' +
    '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.125, 0.12 ) * ( 0.8 + 0.4 * kkN3( kkP * 90.0 ) ), kkSchmal );' +
    '\nfloat kkRuecken = smoothstep( 0.005, 0.03, kkP.y ) * smoothstep( 0.42, 0.62, kkN3( kkP * vec3( 40.0, 90.0, 50.0 ) + 2.0 ) );' +
    '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.085, 0.035 ) * ( 0.7 + 0.6 * kkN3( kkP * 220.0 ) ), kkRuecken * 0.8 );' +
    '\nfloat kkKratz = smoothstep( 0.78, 0.86, kkN3( kkP * vec3( 40.0, 700.0, 5.0 ) + 11.0 ) ) * kkFern * ( 1.0 - kkRuecken );' +
    '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9 ), kkKratz * 0.3 );' +
    '\nfloat kkScharte = smoothstep( 0.74, 0.8, kkN3( vec3( 1.0, 2.0, kkP.z * 140.0 ) ) ) * smoothstep( -0.115, -0.13, kkP.y );' +
    '\ndiffuseColor.rgb *= 1.0 - 0.6 * kkScharte;' +
    '\nfloat kkBl = smoothstep( 0.55, 0.6, kkN3( kkP * vec3( 22.0, 32.0, 13.0 ) ) * 0.7 + kkN3( kkP * 140.0 ) * 0.3 ) * smoothstep( -0.05, -0.1, kkP.y );' +
    '\nkkBl = max( kkBl, smoothstep( 0.66, 0.72, kkN3( kkP * vec3( 30.0, 4.0, 80.0 ) + 3.0 ) ) * smoothstep( 0.0, -0.08, kkP.y + ( kkN3( kkP * vec3( 30.0, 3.0, 50.0 ) + 8.0 ) - 0.5 ) * 0.1 ) );' +   // Blut läuft in Rinnsalen zur Schneide   // angetrocknetes Blut an der Schneide, längs verschmiert (Prüfer 16: kein Blut)
    '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.06, 0.007, 0.005 ) * ( 0.7 + 0.6 * kkN3( kkP * 300.0 ) ), kkBl );' +
    // frisches Blut (Prüfer 19: wirkte aufgemalt): in der Mitte der Flecken nass, kräftiger rot und spiegelnd, am Rand angetrocknet
    '\nfloat kkFrisch = kkBl * smoothstep( 0.42, 0.62, kkN3( kkP * vec3( 50.0, 20.0, 50.0 ) + 4.0 ) );' +
    '\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.012, 0.008 ), kkFrisch * 0.85 );';
  var BEIL_SPAET = 'roughnessFactor = mix( roughnessFactor, 0.85, kkRuecken * 0.8 );\nmetalnessFactor = mix( metalnessFactor, 0.15, kkRuecken * 0.8 );\nroughnessFactor = mix( roughnessFactor, 0.16, kkKratz * 0.6 );\nroughnessFactor = clamp( roughnessFactor * ( 1.0 + 0.45 * kkSchliff ) + kkRost * 0.4 + kkPit * 0.15, 0.05, 1.0 );\nmetalnessFactor *= 1.0 - 0.75 * kkRost;' + '\nroughnessFactor = mix( roughnessFactor, 0.52, kkSchneide );   // frisch geschliffene Fase: seidenmatt, fängt Licht von überall (auch vom hellen Himmel) – glatt spiegelte sie nur den dunklen Boden\nmetalnessFactor = mix( metalnessFactor, 0.95, kkSchneide );\nroughnessFactor = mix( roughnessFactor, 0.42, kkBl );\nmetalnessFactor = mix( metalnessFactor, 0.05, kkBl );\nroughnessFactor = mix( roughnessFactor, 0.72, kkSchmal * ( 1.0 - kkBl ) );\nmetalnessFactor = mix( metalnessFactor, 0.3, kkSchmal * ( 1.0 - kkBl ) );\nroughnessFactor = mix( roughnessFactor, 0.09, kkFrisch );';
  // Eisenschild (Prüfer 19: sauber, fast neu – passt nicht zum Metzger): grobe Rostfelder, eingeschlagene Dellen,
  // helle Kratzer kreuz und quer (fangen Licht), altes Blut in Spritzern – alles je Pixel, kein Bild nötig
  var SCHILD_FARBE = KLINGE_FARBE + [
    '',
    'float kkRostS = smoothstep( 0.52, 0.68, kkN3( kkP * 30.0 + 2.0 ) * 0.7 + kkN3( kkP * 110.0 ) * 0.3 );',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.16, 0.07, 0.03 ) * ( 0.65 + 0.7 * kkN3( kkP * 180.0 ) ), kkRostS * 0.7 );',
    'float kkDelle = smoothstep( 0.62, 0.74, kkN3( kkP * 20.0 + 4.0 ) );',
    'diffuseColor.rgb *= 1.0 - 0.3 * kkDelle;',
    'vec3 kkQ = vec3( kkP.x * 0.8 + kkP.y * 0.6, kkP.y * 0.8 - kkP.x * 0.6, kkP.z );',
    'float kkKr = max( smoothstep( 0.86, 0.9, kkN3( kkP * vec3( 30.0, 650.0, 6.0 ) + 11.0 ) ), smoothstep( 0.87, 0.91, kkN3( kkQ * vec3( 650.0, 22.0, 25.0 ) + 5.0 ) ) ) * kkFern * ( 1.0 - kkRostS );',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.75, 0.72, 0.68 ), kkKr * 0.32 );',
    'float kkBlS = smoothstep( 0.71, 0.76, kkN3( kkP * 48.0 + 9.0 ) * 0.75 + kkN3( kkP * 220.0 ) * 0.25 );',
    'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.075, 0.012, 0.008 ), kkBlS * 0.8 );'
  ].join('\n');
  var SCHILD_SPAET = KLINGE_SPAET + '\nroughnessFactor = mix( roughnessFactor, 0.92, kkRostS * 0.8 );\nmetalnessFactor = mix( metalnessFactor, 0.12, kkRostS * 0.8 );\nroughnessFactor = mix( roughnessFactor, 0.22, kkKr * 0.7 );\nroughnessFactor = mix( roughnessFactor, 0.55, kkBlS );\nmetalnessFactor = mix( metalnessFactor, 0.0, kkBlS );';
  var EXTRA = null;
  function material(name) {
    var m = KK.heldMaterialien();
    if (m[name]) return m[name];
    EXTRA = EXTRA || {
      holz_hell: KK.mitRelief(new T.MeshStandardMaterial({ color: 0xc48c50, roughness: 0.8, vertexColors: true }), 'holz', 0.0018, 0.35, 0.3),
      klinge: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x77716a, metalness: 0.64, roughness: 0.48, envMapIntensity: 0.45, vertexColors: true }), 'eisen', 0.0022, 0.45, 0.6, KLINGE_FARBE, KLINGE_SPAET),   // warmer, abgenutzter Stahl (Prüfer 11: wirkte wie bläuliches Blech)
      klinge_schild: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x77716a, metalness: 0.64, roughness: 0.48, envMapIntensity: 0.45, vertexColors: true }), 'eisen', 0.0026, 0.45, 0.6, SCHILD_FARBE, SCHILD_SPAET),
      klinge_beil: KK.mitRelief(new T.MeshStandardMaterial({ color: 0xc4c5c6, metalness: 0.7, roughness: 0.3, envMapIntensity: 1.1, vertexColors: true }), 'eisen', 0.0012, 0.2, 0.25, BEIL_FARBE, BEIL_SPAET)
    };
    return EXTRA[name] || m.eisen;
  }

  function waffeBauen(name) {
    var d = KK_MODELLE.waffen[name], g = new T.Group();
    d.teile.forEach(function (t) {
      // Eisenschild (Prüfer 19: „fast neu“): die Platte bekommt den abgenutzten Klingenstahl – Rostflecken, Narben, Schliffspuren
      var mesh = new T.Mesh(KK.heldGeo(t, 0.6), material(name === 'hackebeil' && t.m === 'klinge' ? 'klinge_beil' : name === 'eisenschild' && (t.m === 'eisen' || t.m === 'eisen_dunkel') ? 'klinge_schild' : t.m));
      mesh.castShadow = true; mesh.receiveShadow = true; g.add(mesh);
    });
    g.userData.marken = d.marken; g.name = name;
    if (d.art !== 'schild') g.scale.setScalar(gr(name));
    return g;
  }

  function anKnochen(held, obj, kn, p) {
    var b = held.knochen[kn]; obj.position.set(p[0], p[1], p[2]).sub(b.userData.p); b.add(obj); return obj;
  }

  function Ausruestung(held, szene, opts) {
    T = window.THREE; opts = opts || {};
    var self = this, M = held.marken;
    var pl = this.plaetze = opts.plaetze || { faustL: true, faustR: true, schildL: true, schildR: true, ketten: [0, 1, 2, 3] };
    this.held = held; this.faustSpitzen = []; this.ziele = []; this.schilde = [];
    // Faust-Waffen: Griff in der Faust, Stiel nach vorn, Klinge unten
    ['L', 'R'].forEach(function (s) {
      if (!pl['faust' + s]) return;
      var w = waffeBauen(ANORDNUNG['faust' + s]);
      held.punkte['faust' + s].add(w);
      w.rotation.set(0.04, s === 'L' ? 0.05 : -0.05, 0);
      var sp = new T.Object3D(); sp.position.fromArray(w.userData.marken.spitze); w.add(sp);
      self.faustSpitzen.push({ o: sp, p: new T.Vector3(), alt: new T.Vector3(), neu: true, sperre: 0, name: w.name });
    });
    // Schilde: außen auf der Armschiene, Vorderseite zeigt nach außen
    ['L', 'R'].forEach(function (s) {
      if (!pl['schild' + s]) return;
      var u = M['unterarm' + s], n = new T.Vector3(u[3], u[4], u[5]).normalize();
      var w = waffeBauen(ANORDNUNG['schild' + s]);
      var h = new T.Object3D(); anKnochen(held, h, 'unterarm' + s, [u[0] + n.x * 0.045, u[1] + n.y * 0.045, u[2] + n.z * 0.045]);
      var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), n);
      h.quaternion.copy(q); h.add(w);
      w.rotation.z = s === 'L' ? 0.3 : -0.3;
      self.schilde.push({ w: w, h: h, rx: w.rotation.x, ry: w.rotation.y, a: new T.Vector2(), v: new T.Vector2(), alt: null });
      // Halteriemen: zwei Lederriemen um Unterarm und Armschiene – der Schild hängt sichtbar daran, statt aufgeklebt zu wirken
      held.gruppe.updateMatrixWorld(true);
      var inv = new T.Matrix4().copy(h.matrixWorld).invert();
      var ell = new T.Vector3().setFromMatrixPosition(held.knochen['unterarm' + s].matrixWorld).applyMatrix4(inv);
      var fa = new T.Vector3(); held.punkte['faust' + s].getWorldPosition(fa); fa.applyMatrix4(inv);
      var ax = fa.sub(ell).normalize(), mitte0 = ell.clone().addScaledVector(ax, -ell.y / ax.y);
      self._riemenMat = self._riemenMat || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3a2418, roughness: 0.62, side: T.DoubleSide }), 'leder', 0.0016, 0.38, 0.5);
      self._schnalleMat = self._schnalleMat || new T.MeshStandardMaterial({ color: 0x4a4540, metalness: 0.8, roughness: 0.5 });
      var rad = Math.max(0.155, Math.abs(mitte0.z) - 0.045), qa = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), ax);
      [0.065, -0.07].forEach(function (dy, k) {
        var band = new T.Mesh(new T.CylinderGeometry(rad, rad * 0.985, 0.036, 44, 1, true), self._riemenMat);
        band.position.copy(mitte0).addScaledVector(ax, dy / ax.y); band.quaternion.copy(qa);
        band.castShadow = true; band.receiveShadow = true; h.add(band);
        var schn = new T.Mesh(new T.BoxGeometry(0.03, 0.044, 0.008), self._schnalleMat);   // Schnalle seitlich am Riemen
        var seite = (s === 'L' ? 1 : -1) * (k ? 1 : -1);
        schn.position.copy(band.position).add(new T.Vector3(seite * rad * 0.72, 0, rad * 0.69).applyQuaternion(qa));
        schn.quaternion.copy(qa); schn.rotateY(seite * 0.81); schn.castShadow = true; h.add(schn);
      });
    });
    // Körper-Kugeln, an denen die Ketten abprallen (three-Koordinaten im Grundzustand)
    var KUGELN = [['brust', [0, 0.76, 0.0], 0.34], ['koerper', [0, 0.48, 0.08], 0.34], ['kopf', [0, 1.12, 0.17], 0.2 * (KK.KOPF_S || 1)],
                  ['armL', [0.46, 0.84, 0.02], 0.17], ['armR', [-0.46, 0.84, 0.02], 0.17],
                  ['unterarmL', [0.54, 0.45, 0.07], 0.14], ['unterarmR', [-0.54, 0.45, 0.07], 0.14],
                  ['beinL', [0.18, 0.25, 0.0], 0.17], ['beinR', [-0.18, 0.25, 0.0], 0.17]];
    this.kugeln = KUGELN.map(function (k) { var o = new T.Object3D(); anKnochen(held, o, k[0], k[1]); return { o: o, r: k[2], p: new T.Vector3() }; });
    // Ketten
    this.welt = new T.Group(); szene.add(this.welt);
    var glied = new T.TorusGeometry(0.0152, 0.0064, 6, 12); glied.scale(1, 1.55, 1.25);   // Prüfer 12: gröbere Glieder, damit die Kette nicht wie ein glatter Stab wirkt   // schwere Schmiedekette (Prüfer 9: im Kampf zu dünn)
    var gliedMat = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5f5b55, metalness: 0.8, roughness: 0.55 }), 'eisen', 0.0025, 0.5, 0.7);   // matte Patina
    this.ketten = [];
    var anzGlieder = 0;
    (pl.ketten || []).forEach(function (i) {
      var name = ANORDNUNG.ketten[i], len = KETTEN_LAENGE[i], n = 12;
      var anker = held.punkte.anker[i];
      var w = waffeBauen(name); self.welt.add(w);
      var g = Math.round(len * (AUSL[name] || 1) / 0.03);   // Glieder für die ganz ausgerollte Kette (Winde gibt beim Angriff nach)
      self.ketten.push({ i: i, name: name, anker: anker, n: n, seg: len / n, w: w, p: [], v: [], gl: g, masse: GEWICHT[name] || 5,
                         vorn: new T.Vector3(0, 0, 1), start: anzGlieder, wirbelPhase: i * Math.PI / 2, ausl: 1 });
      anzGlieder += g;
    });
    this.glieder = new T.InstancedMesh(glied, gliedMat, Math.max(1, anzGlieder));
    this.glieder.castShadow = true; this.glieder.frustumCulled = false; this.welt.add(this.glieder);
    // jedes Glied etwas anders: heller/dunkler, manche rostig (feste Folge, damit es immer gleich aussieht)
    var zz = 12345, gc = new T.Color();
    function zufallG() { zz = (zz * 16807) % 2147483647; return zz / 2147483647; }
    for (var gi = 0; gi < anzGlieder; gi++) {
      var hv = 0.66 + zufallG() * 0.5, ro = zufallG() < 0.38 ? 0.55 + zufallG() * 0.6 : 0;
      gc.setRGB(hv * (1 + 0.25 * ro), hv * (1 - 0.1 * ro), hv * (1 - 0.35 * ro)); this.glieder.setColorAt(gi, gc);
    }
    if (this.glieder.instanceColor) this.glieder.instanceColor.needsUpdate = true;
    this._gliedDreh = []; for (gi = 0; gi < anzGlieder; gi++) this._gliedDreh.push((zufallG() - 0.5) * 0.6);   // jedes Glied leicht verdreht: geschmiedet, nicht gestanzt
    this.angriffe = []; this.wirbelAn = false; this.folgeT = -1; this._kontakte = [];
    this.effekte = new Effekte(szene); this.beiAufprall = opts.beiAufprall || null;
    this.beiKnall = opts.beiKnall || null; this.beiPeitsche = opts.beiPeitsche || null;   // Peitschen-Knall / Losreißen (für Geräusche)
    this.boden = this.effekte.boden = opts.boden || null;   // Spielwelt: Bodenhöhe je Ort (Probe-Bühne: flach auf 0)
    this._hilf = { a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3(), e: new T.Vector3(), q: new T.Quaternion(), m: new T.Matrix4(), s: new T.Vector3(1, 1, 1) };
    this.zuruecksetzen();
  }

  Ausruestung.prototype.zuruecksetzen = function () {
    var self = this;
    this.held.gruppe.updateMatrixWorld(true);
    this.ketten.forEach(function (k) {
      var a = k.anker.getWorldPosition(new T.Vector3());
      k.p = []; k.v = [];
      for (var j = 0; j <= k.n; j++) {
        var p = a.clone().add(new T.Vector3(0, -k.seg * j * 0.92, -0.04 * j));
        k.p.push(p); k.v.push(p.clone());     // v = Position im letzten Schritt
      }
    });
  };

  Ausruestung.prototype.angriff = function (welche, zielWelt) {
    var k = this.ketten.filter(function (k) { return k.i === welche; })[0];
    if (!k) k = this.ketten[welche % Math.max(1, this.ketten.length)];
    if (!k) return;
    var g = this.held.gruppe, yaw = g.rotation.y;
    g.updateMatrixWorld(true);
    var seite = g.worldToLocal(k.anker.getWorldPosition(new T.Vector3())).x >= 0 ? 1 : -1;   // jede Kette schlägt auf ihrer Seite zu
    if (!zielWelt && this.standardZiele && this.standardZiele.length) {
      var best = null, bd = 1e9;
      this.standardZiele.forEach(function (zp) { var l = g.worldToLocal(zp.clone()); var d = (l.x * seite < 0 ? 10 : 0) + l.length(); if (d < bd) { bd = d; best = zp; } });
      if (best) zielWelt = best.clone().add(new T.Vector3(0, 0.06, 0));
    }
    var ziel = zielWelt ? zielWelt.clone() : new T.Vector3(seite * 0.3, 0.35, 1.05).applyAxisAngle(new T.Vector3(0, 1, 0), yaw).add(g.position);
    // quer: Richtung, in die die Säge fegt (von ihrer eigenen Seite zur anderen)
    var quer = new T.Vector3(seite, 0, 0).applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    var st = STIL[k.name] || STIL.stachelkugel;
    this.angriffe.push({ k: k, ziel: ziel, t: 0, quer: quer, seite: seite, aus: st.aus || 0, ruck: false, knall: false }); k.kampfT = 1.4 + (st.aus || 0);
    if (!st.aus && this.held.ruck) this.held.ruck(seite);   // ohne Ausholen gleich rucken, sonst erst beim Losreißen (siehe tick)
  };
  /* Treffer an Zielen (z. B. Übungspuppen): Ketten-Waffen mit ihrer Mitte, Faust-Waffen mit der Spitze */
  Ausruestung.prototype.trefferPruefen = function (dt) {
    var self = this; if (!this.ziele.length) return;
    var c = new T.Vector3(), vel = new T.Vector3(), c2 = new T.Vector3();
    function pruefe(pos, v, gr, metall, name, sperreObj, mindest) {
      var tempo = v.length(); if (tempo < (mindest || 1.2) || sperreObj.sperre > 0) return false;
      for (var i = 0; i < self.ziele.length; i++) {
        var z = self.ziele[i]; if (z.aktiv === false) continue;
        var nah_ = z.p; if (z.halb) { nah_ = c2.copy(z.p); nah_.y = Math.max(z.p.y - z.halb[0], Math.min(z.p.y + z.halb[1], pos.y)); }
        if (pos.distanceTo(nah_) < z.r + gr) {
          var st = Math.min(1.8, tempo / 3.5);
          sperreObj.sperre = 0.28;
          z.treffer(v.clone().normalize(), st, pos.clone());
          self.effekte.aufprall(pos, st, metall, false, z.stoff, v.clone().normalize());
          if (self.beiAufprall) self.beiAufprall(pos, st, name);
          return true;
        }
      }
      return false;
    }
    this.ketten.forEach(function (k) { k.zsperre = k.zsperre || { sperre: 0 }; k.zsperre.sperre -= dt; });
    // Ketten-Treffer kommen aus der Kollision (siehe tick): dort wird die Waffe auch zurückgestoßen
    this._kontakte.forEach(function (t) {
      t.z.treffer(t.d, t.st, t.pos);
      self.effekte.aufprall(t.pos, t.st, true, false, t.z.stoff, t.d);
      if (self.beiAufprall) self.beiAufprall(t.pos, t.st, t.name);
    });
    this._kontakte.length = 0;
    this.faustSpitzen.forEach(function (f) {
      f.sperre -= dt; f.o.getWorldPosition(f.p);
      if (f.neu) { f.alt.copy(f.p); f.neu = false; return; }
      vel.copy(f.p).sub(f.alt).divideScalar(Math.max(1e-4, dt)); f.alt.copy(f.p);
      pruefe(f.p, vel, 0.06, true, f.name, f, 2.6);   // Faust-Waffen zählen nur bei echtem Schlag, nicht beim Mitschwingen
    });
  };
  /* Schilde sitzen auf Lederriemen: bei jedem Ruck des Arms schwingen sie kurz nach (Feder mit Dämpfung, höchstens ~7°) */
  Ausruestung.prototype.schildeWackeln = function (dt) {
    if (!dt) return;
    var q = new T.Quaternion(), d = new T.Quaternion(), ax = new T.Vector3();
    this.schilde.forEach(function (sc) {
      sc.h.getWorldQuaternion(q);
      if (!sc.alt) { sc.alt = q.clone(); return; }
      d.copy(sc.alt).invert().premultiply(q);          // Drehung seit dem letzten Bild (Welt)
      sc.alt.copy(q);
      var wk = 2 * Math.acos(Math.min(1, Math.abs(d.w)));
      ax.set(d.x, d.y, d.z); if (ax.lengthSq() > 1e-12) ax.normalize().multiplyScalar(wk / dt * (d.w < 0 ? -1 : 1)); else ax.set(0, 0, 0);
      ax.applyQuaternion(q.invert());                   // Drehtempo in Schild-Richtung
      var stoss = Math.min(14, ax.length()); if (stoss > 1e-6) ax.multiplyScalar(stoss / ax.length());
      // Feder: zieht zurück, Dämpfung bremst, Armruck schubst in Gegenrichtung (Trägheit)
      sc.v.x += (-90 * sc.a.x - 9 * sc.v.x - ax.y * 1.6) * dt;
      sc.v.y += (-90 * sc.a.y - 9 * sc.v.y + ax.x * 1.6) * dt;
      sc.a.x = Math.max(-0.12, Math.min(0.12, sc.a.x + sc.v.x * dt));
      sc.a.y = Math.max(-0.12, Math.min(0.12, sc.a.y + sc.v.y * dt));
      sc.w.rotation.x = sc.rx + sc.a.y; sc.w.rotation.y = sc.ry + sc.a.x;
    });
  };
  /* Wischspur hinter schnellen Kettenwaffen (Prüfer 15: zu wenig Wucht): ein Band vom Kettenende bis über die Waffe hinaus, das der
     Bewegung ein paar Bilder lang folgt und dabei verblasst. Erst ab hohem Tempo sichtbar – hängende oder pendelnde Waffen haben keine. */
  var SPUR_N = 7;   // etwa 0,1 s Spur – länger wirkte wie ein Lichtstrahl
  Ausruestung.prototype.spurenTick = function (dt) {
    var self = this, H = this._hilf;
    if (!this.spuren) {
      this.spuren = this.ketten.map(function () {
        // je Stützpunkt drei Punkte quer: Rand (durchsichtig) – Mitte – Rand (durchsichtig) → weiche Kanten statt einer Glasscherbe
        var geo = new T.BufferGeometry(), pos = new Float32Array(SPUR_N * 9), col = new Float32Array(SPUR_N * 12), idx = [];
        for (var i = 0; i < SPUR_N - 1; i++) { var a = i * 3; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4); }
        geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 4)); geo.setIndex(idx);
        var m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));   // hellt auf: sichtbar vor Haut, Himmel und Boden
        m.frustumCulled = false; m.renderOrder = 2; m.visible = false; self.effekte.gruppe.add(m);
        return { m: m, pos: pos, col: col, a: new Float32Array(SPUR_N), leer: true };
      });
    }
    if (dt <= 0) return;
    var schritte = Math.max(1, Math.min(6, Math.ceil(dt / (1 / 120)))), h = dt / schritte;
    this.ketten.forEach(function (k, ki) {
      var s = self.spuren[ki], n = k.n, ende = k.p[n], mi = MITTE[k.name] || [0.08, 0.08];
      // Band quer zur Bewegung und zur Kamera hin ausgerichtet, so breit wie die Waffe: ein Bewegungsschleier, nie ein dünner Strich
      var dir = H.a.copy(ende).sub(k.p[n - 1]); dir.divideScalar(dir.length() || 1);
      var mitteW = H.e.copy(ende).addScaledVector(dir, mi[0]);
      var bew = H.d.copy(ende).sub(k.v[n]), tempo = bew.length() / h;
      var a0 = Math.max(0, Math.min(1, (tempo - 4.5) / 6)) * 0.5;
      var quer = self.kamera ? H.a.copy(self.kamera.position).sub(mitteW).cross(bew) : null;
      if (!quer || quer.lengthSq() < 1e-12) a0 = 0; else quer.normalize().multiplyScalar(mi[1] * 0.6);
      var innen = H.b.copy(mitteW), aussen = H.c.copy(mitteW);
      if (quer) { innen.sub(quer); aussen.add(quer); }
      if (s.leer && a0 <= 0) { s.aj = 0; return; }
      var i, pos = s.pos, col = s.col;
      var neu = [innen.x, innen.y, innen.z, mitteW.x, mitteW.y, mitteW.z, aussen.x, aussen.y, aussen.z];
      if (s.leer) { for (i = 0; i < SPUR_N; i++) { pos.set(neu, i * 9); s.a[i] = 0; } }   // frisch: alle Stützpunkte hierher, sonst zöge sich ein Band zu alten Stellen
      else { pos.copyWithin(9, 0, (SPUR_N - 1) * 9); s.a.copyWithin(1, 0, SPUR_N - 1); }
      pos.set(neu, 0); s.a[0] = a0;
      // Sichtbarkeit hängt am JETZIGEN Tempo: die Spur klebt immer an der Waffe und verschwindet ganz, wenn sie langsamer wird
      s.aj = (s.aj || 0) + (a0 - (s.aj || 0)) * Math.min(1, dt * 18);
      var maxA = 0;
      for (i = 0; i < SPUR_N; i++) {
        var fl = 1 - i / (SPUR_N - 1), f = s.aj * fl * fl * (s.a[i] > 0 || i === 0 ? 1 : 0); maxA = Math.max(maxA, f);   // läuft quadratisch aus: kein Balken mit Ende (Prüfer 16)
        var g_ = f * 0.55; col.set([0, 0, 0, 0, g_, g_ * 0.9, g_ * 0.76, 1, 0, 0, 0, 0], i * 12);   // staubfarben statt weiß, zurückhaltend   // additiv: die Farbe ist die Stärke, Ränder schwarz = unsichtbar
      }
      s.leer = maxA <= 0.001; s.m.visible = !s.leer;
      s.m.geometry.attributes.position.needsUpdate = true; s.m.geometry.attributes.color.needsUpdate = true;
    });
  };
  Ausruestung.prototype.angriffsFolge = function () { this.folgeT = 0; this.folgeN = 0; };
  Ausruestung.prototype.wirbel = function (an) { this.wirbelAn = an; };

  Ausruestung.prototype.tick = function (dt) {
    var self = this, H = this._hilf, g = this.held.gruppe;
    g.updateMatrixWorld(true);
    this.kugeln.forEach(function (k) { k.o.getWorldPosition(k.p); });
    if (this.folgeT >= 0) {
      this.folgeT += dt;
      var reihe = [0, 1, 2, 3, 0, 1];
      if (this.folgeT > this.folgeN * 0.32 && this.folgeN < reihe.length) { this.angriff(reihe[this.folgeN]); this.folgeN++; }
      if (this.folgeN >= reihe.length && this.folgeT > 3) this.folgeT = -1;
    }
    var schritte = Math.max(1, Math.min(6, Math.ceil(dt / (1 / 120)))), h = dt / schritte;
    var mitte = new T.Vector3(g.position.x, 0, g.position.z);
    for (var s = 0; s < schritte; s++) {
      this.ketten.forEach(function (k) {
        var a = k.anker.getWorldPosition(H.a), n = k.n, j, p, v;
        if (s === 0) k.bh = self.boden ? self.boden(k.p[n].x, k.p[n].z) : 0;   // Boden unter der Waffe (einmal je Bild)
        var bh = k.bh || 0;
        // Winde am Gestell: beim Angriff rollt sie Kette ab (Waffe reicht weiter), danach spult sie langsamer wieder auf
        var greift = self.angriffe.some(function (an) { return an.k === k && an.t < (STIL[k.name] || STIL.stachelkugel).ende + an.aus; });
        var soll = greift ? (AUSL[k.name] || 1) : 1;
        k.ausl += Math.max(-0.9 * h, Math.min(5 * h, soll - k.ausl));
        var segL = k.seg * k.ausl;
        // in Ruhe schiebt der (leicht schwankende) Körper die Waffen nur weg, ohne ihnen Schwung zu geben – sonst hüpfen sie hoch
        var ruhig = !self.wirbelAn && (k.kampfT || 0) <= 0 && !self.angriffe.some(function (an) { return an.k === k; });
        // Kraft für die Waffe (letzter Punkt): Angriff oder Wirbel
        var kraft = H.b.set(0, -9.8, 0);
        if (ruhig) kraft.addScaledVector(H.c.copy(k.p[n]).sub(k.v[n]), -1.6 / h);   // Luftwiderstand in Ruhe: frei hängende Waffen pendeln aus statt sich aufzuschaukeln
        if (!k.fm) k.fm = new T.Vector3();
        k.fmJ = -1;   // Kettenglied, an dem der Peitschen-Ruck gerade zieht (-1 = keins)
        self.angriffe.forEach(function (an) {
          if (an.k !== k) return;
          var st = STIL[k.name] || STIL.stachelkugel;
          if (an.t > st.ende + an.aus) return;
          if (an.t < an.aus) {   // 1. Ausholen: Waffe schwingt außen nach hinten, auf Hüfthöhe (Kette spannt sich, nichts ragt hoch)
            var zu = g.localToWorld(H.d.set(an.seite * 0.82, 0.5, -0.55));
            kraft.addScaledVector(zu.sub(k.p[n]), 150).y += 9.8;
            kraft.addScaledVector(H.e.copy(k.p[n]).sub(k.v[n]), -5 / h);
            return;
          }
          var tt = an.t - an.aus;
          // 2. Losreißen: erst die Kettenmitte nach vorn – die Waffe hängt nach und schnalzt hinterher (Peitschenwelle)
          if (st.peitsch && tt >= (st.peitschAb || 0) && tt < (st.peitschAb || 0) + 0.075) {
            var jm = Math.max(1, Math.round(n * 0.42)); k.fmJ = jm;
            k.fm.copy(an.ziel).sub(k.p[jm]).normalize().multiplyScalar(st.peitsch); k.fm.y += 30 - 9.8;
          }
          var d = H.c.copy(an.ziel).sub(k.p[n]); var l = d.length(); d.divideScalar(l || 1);
          if (st.art === 'wurf') {            // Haken: flach nach vorn geschleudert, hakt ein – dann mit einem Ruck zurückgerissen
            if (tt < 0.11) kraft.addScaledVector(d, 240).y += 60;   // flacher Wurf (Decke auf Kopfhöhe)
            else if (tt < 0.3) kraft.addScaledVector(d, 250 * Math.min(1, l * 3)).y += 4;
            else kraft.addScaledVector(H.d.copy(a).sub(k.p[n]).normalize(), 170).y += 30;
          } else if (st.art === 'fege') {     // Säge: holt außen aus und fegt waagerecht quer durchs Ziel
            var punkt = H.d.copy(an.ziel).addScaledVector(an.quer, tt < 0.15 ? 0.75 : -0.7);
            punkt.y = an.ziel.y + (tt < 0.15 ? 0.3 : 0.12);
            kraft.addScaledVector(punkt.sub(k.p[n]), tt < 0.15 ? 150 : 175);
            kraft.y += 9.8;
          } else if (tt < st.hoch) kraft.addScaledVector(d, st.vor).y += st.auf;              // hochreißen und nach vorn
          else kraft.addScaledVector(d, st.ab * Math.min(1, l * 3)).y -= st.runter;            // herunterkrachen
        });
        // nach dem Angriff: liegt die Waffe vorn (z. B. über der Schulter), zieht Grollo sie mit einem Ruck wieder nach hinten
        if (!self.wirbelAn && !self.angriffe.some(function (an) { return an.k === k; })) {
          var lw = g.worldToLocal(H.d.copy(k.p[n])), la = g.worldToLocal(H.e.copy(a));
          // hat sich die Kette um die Schulter gewickelt (Waffe liegt oben fest), rutscht sie kurz ohne Körper-Anstoß nach hinten ab
          var vorn = lw.z > Math.max(la.z + 0.14, -0.12);   // wirklich vor dem Körper (nicht bloß seitlich nach vorn gependelt)
          if ((lw.y > 0.6 || vorn) && (k.kampfT || 0) <= 0) { k.obenT = (k.obenT || 0) + h; if (k.obenT > 0.9) { k.losT = 0.45; k.obenT = 0; } } else k.obenT = 0;
          if (k.losT > 0) {
            k.losT -= h;
            var ruhe3 = g.localToWorld(H.d.set(la.x, 0.35, la.z - 0.15));
            kraft.addScaledVector(ruhe3.sub(k.p[n]), 60);
          } else if (vorn) {
            var seiteR = Math.abs(lw.x) > 0.06 ? Math.sign(lw.x) : (Math.sign(la.x) || 1);
            var ueberSchulter = lw.y > 0.78 && Math.abs(lw.x) < 0.55;   // liegt oben auf der Schulter: erst waagerecht nach hinten herunterziehen
            var ruhe = ueberSchulter ? g.localToWorld(H.d.set(lw.x, lw.y + 0.06, la.z - 0.3))
                                     : g.localToWorld(H.d.set(seiteR * 0.78, 0.85, la.z - 0.12));   // sonst außen um den Körper herum nach hinten
            kraft.addScaledVector(ruhe.sub(k.p[n]), 70).y += 9.8;
            kraft.addScaledVector(H.e.copy(k.p[n]).sub(k.v[n]), -7 / h);
          } else if (lw.y > 0.55 && (k.kampfT || 0) <= 0) {   // liegt oben auf Schulter/Gestell: nach hinten unten abrutschen lassen
            var ruhe2 = g.localToWorld(H.d.set(la.x * 1.15, 0.1, la.z - 0.25));
            kraft.addScaledVector(ruhe2.sub(k.p[n]), 40);
          }
          // Hängende Waffe pendelt beim Faustschlag nicht weit seitlich hinaus (Prüfer 23: die Kugelkette stand im Nachschwung
          // kurz schräg ab wie ein ausgestreckter Arm): ab etwa 45° aus der Senkrechten bremst die Luft deutlich stärker
          var hx = k.p[n].x - a.x, hy = k.p[n].y - a.y, hz = k.p[n].z - a.z, hl = Math.sqrt(hx * hx + hy * hy + hz * hz) || 1;
          var schraeg = 1 + hy / hl;   // 0 = senkrecht unter der Öse, 1 = waagerecht
          if (schraeg > 0.3) kraft.addScaledVector(H.e.copy(k.p[n]).sub(k.v[n]), -Math.min(1, (schraeg - 0.25) * 3) * 14 / h);
        }
        if (self.wirbelAn) {
          var rel = H.c.copy(k.p[n]).sub(mitte); var hoehe = rel.y; rel.y = 0;
          var r = rel.length() || 0.001; rel.divideScalar(r);
          // Grollo dreht sich dabei selbst: die Ketten nehmen den Schwung vom Gestell mit und fliegen nach außen.
          // Kein eigenes Herumziehen mehr – das überholte seine Drehung und wickelte die Ketten um Hals und Schultern.
          kraft.addScaledVector(rel, Math.max(0, 1.3 - r) * 45).y += (0.78 + 0.14 * Math.sin(k.wirbelPhase) - hoehe) * 16 + 6;
        }
        for (j = 1; j <= n; j++) {
          p = k.p[j]; v = k.v[j];
          var gx = (p.x - v.x) * 0.992, gy = (p.y - v.y) * 0.992, gz = (p.z - v.z) * 0.992;
          v.copy(p);
          if (j === n) k.vyVor = gy / h;
          var f = j === n ? kraft : (j === k.fmJ ? k.fm : H.c.set(0, -9.8, 0));
          p.x += gx + f.x * h * h; p.y += gy + f.y * h * h; p.z += gz + f.z * h * h;
        }
        k.p[0].copy(a);
        for (var it = 0; it < 8; it++) {
          for (j = 0; j < n; j++) {
            var p0 = k.p[j], p1 = k.p[j + 1];
            var dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6;
            if (l <= segL) continue;                                   // Kette kann durchhängen, aber nicht länger werden
            var w0 = j === 0 ? 0 : 1, w1 = j + 1 === n ? 1 / k.masse : 1, ws = w0 + w1;
            var korr = (l - segL) / l / ws;
            p0.x += dx * korr * w0; p0.y += dy * korr * w0; p0.z += dz * korr * w0;
            p1.x -= dx * korr * w1; p1.y -= dy * korr * w1; p1.z -= dz * korr * w1;
          }
          // an Körper und Boden abprallen
          for (j = 2; j <= n; j++) {
            p = k.p[j];
            var rad = j === n ? 0.06 : 0.012;
            if (!(k.losT > 0)) self.kugeln.forEach(function (ku) {
              var ex = p.x - ku.p.x, ey = p.y - ku.p.y, ez = p.z - ku.p.z, el = Math.sqrt(ex * ex + ey * ey + ez * ez), rr = ku.r + rad;
              if (el < rr && el > 1e-6) { var m = rr / el, qx = ku.p.x + ex * m, qy = ku.p.y + ey * m, qz = ku.p.z + ez * m; if (ruhig) { var vj = k.v[j]; vj.x += qx - p.x; vj.y += qy - p.y; vj.z += qz - p.z; } p.x = qx; p.y = qy; p.z = qz; }
            });
            if (p.y < rad + bh) { p.y = rad + bh; k.v[j].x += (p.x - k.v[j].x) * 0.3; k.v[j].z += (p.z - k.v[j].z) * 0.3; if (ruhig) k.v[j].y = Math.min(k.v[j].y, p.y); }   // in Ruhe: liegt auf statt hochzuhüpfen
            if (j < n) self.ziele.forEach(function (z) {   // Kettenglieder gleiten außen an Puppen/Gegnern vorbei statt hindurch (Prüfer 15)
              if (z.aktiv === false) return;
              var zy = z.halb ? Math.max(z.p.y - z.halb[0], Math.min(z.p.y + z.halb[1], p.y)) : z.p.y;
              var ex = p.x - z.p.x, ey = p.y - zy, ez = p.z - z.p.z, el = Math.sqrt(ex * ex + ey * ey + ez * ez), rr = z.r + 0.015;
              if (el < rr && el > 1e-6) { var m = rr / el; p.x = z.p.x + ex * m; p.y = zy + ey * m; p.z = z.p.z + ez * m; }
            });
            if (j === n && !self.ohneDecke) {   // Decke auf Kopfhöhe (Regel: nichts darf wie ein erhobener Arm wirken – keine Kette steht schräg über den Kopf hinaus)
              var decke = g.position.y + DECKE;
              if (p.y > decke - 0.18) { var tief = Math.min(1, (p.y - decke + 0.18) / 0.18); k.v[j].y = Math.max(k.v[j].y, p.y - (p.y - k.v[j].y) * (1 - tief)); }   // Aufwärtsschwung weich auslaufen lassen
              if (p.y > decke) { p.y = decke; if (k.v[j].y < p.y) k.v[j].y = p.y; }
            }
            if (j === n) {   // der ganze Waffenkörper darf nicht in den Körper oder Boden ragen
              var mi = MITTE[k.name] || [0.08, 0.08], vp = k.p[n - 1];
              var ddx = p.x - vp.x, ddy = p.y - vp.y, ddz = p.z - vp.z, dl = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz) || 1;
              var cx = p.x + ddx / dl * mi[0], cy = p.y + ddy / dl * mi[0], cz = p.z + ddz / dl * mi[0];
              if (!(k.losT > 0)) self.kugeln.forEach(function (ku) {
                var ex = cx - ku.p.x, ey = cy - ku.p.y, ez = cz - ku.p.z, el = Math.sqrt(ex * ex + ey * ey + ez * ez), rr = ku.r + mi[1];
                if (el < rr && el > 1e-6) { var m = (rr - el) / el; p.x += ex * m; p.y += ey * m; p.z += ez * m; cx += ex * m; cy += ey * m; cz += ez * m; if (ruhig) { k.v[n].x += ex * m; k.v[n].y += ey * m; k.v[n].z += ez * m; } }
              });
              self.ziele.forEach(function (z) {   // Puppen/Gegner sind fest: Waffe prallt ab statt hineinzutauchen
                if (z.aktiv === false) return;
                var zy = z.halb ? Math.max(z.p.y - z.halb[0], Math.min(z.p.y + z.halb[1], cy)) : z.p.y;
                var ex = cx - z.p.x, ey = cy - zy, ez = cz - z.p.z, el = Math.sqrt(ex * ex + ey * ey + ez * ez), rr = z.r + mi[1] * 0.85;
                if (el < rr && el > 1e-6) {
                  if (it === 0 && (!k.zsperre || k.zsperre.sperre <= 0)) {
                    var vx = (p.x - k.v[n].x) / h, vy = (p.y - k.v[n].y) / h, vz = (p.z - k.v[n].z) / h, sp = Math.sqrt(vx * vx + vy * vy + vz * vz);
                    if (sp > 1.2) { k.zsperre = k.zsperre || { sperre: 0 }; k.zsperre.sperre = 0.28; self._kontakte.push({ z: z, d: new T.Vector3(vx, vy, vz).normalize(), st: Math.min(1.8, sp / 3.5), pos: new T.Vector3(cx, cy, cz), name: k.name }); }
                  }
                  var m = (rr - el) / el; p.x += ex * m; p.y += ey * m; p.z += ez * m; cx += ex * m; cy += ey * m; cz += ez * m;
                }
              });
              if (cy < mi[1] * 0.95 + bh) { var hoch_ = mi[1] * 0.95 + bh - cy; p.y += hoch_; if (ruhig) k.v[n].y = Math.min(k.v[n].y + hoch_, p.y); k.boden = true; k.bodenX = cx; k.bodenZ = cz; }
            }
          }
        }
        k.sperre = (k.sperre || 0) - h;
        k.kampfT = (k.kampfT || 0) - h;
        if (k.boden && k.vyVor < -1.4 && k.sperre <= 0 && (k.kampfT > 0 || self.wirbelAn)) {   // Staub/Funken nur im Kampf, nicht beim bloßen Hinfallen
          k.sperre = 0.3;
          var st = Math.min(1.6, -k.vyVor / 3), bp = H.c.set(k.bodenX, 0.02 + (k.bh || 0), k.bodenZ);
          self.effekte.aufprall(bp, st, true, true);
          if (self.beiAufprall) self.beiAufprall(bp, st, k.name);
        }
        k.boden = false;
      });
    }
    // Peitsche: beim Losreißen ruckt Grollo mit dem Körper; erreicht die Spitze ihr Knall-Tempo, knallt es einmal je Hieb
    this.angriffe.forEach(function (an) {
      var k = an.k, st = STIL[k.name] || STIL.stachelkugel, n = k.n;
      if (!an.ruck && an.t >= an.aus) {
        an.ruck = true;
        if (an.aus && self.held.ruck) self.held.ruck(an.seite);
        if (self.beiPeitsche) self.beiPeitsche(k.name, k.p[n]);
      }
      if (an.knall || an.t < an.aus || an.t > an.aus + st.ende || !st.knall || !(h > 0)) return;
      var dx = k.p[n].x - k.v[n].x, dy = k.p[n].y - k.v[n].y, dz = k.p[n].z - k.v[n].z, sp = Math.sqrt(dx * dx + dy * dy + dz * dz) / h;
      an.vmax = Math.max(an.vmax || 0, sp);
      if (sp < st.knall) return;
      // geknallt wird erst vorn und bei fast gestreckter Kette – wie bei einer echten Peitsche am Ende der Welle
      var ak = k.anker.getWorldPosition(H.a), vorn_ = g.worldToLocal(H.b.copy(k.p[n])).z;
      if (vorn_ < 0.15 || k.p[n].distanceTo(ak) < 0.78 * k.seg * n * k.ausl) return;
      an.knall = true;
      var dir = H.d.set(dx, dy, dz).normalize(), mi = MITTE[k.name] || [0.08, 0.08];
      var wo = H.e.copy(k.p[n]).addScaledVector(H.a.copy(k.p[n]).sub(k.p[n - 1]).normalize(), mi[0]);
      var wucht = Math.min(1.6, 0.7 + 0.3 * sp / st.knall);
      self.effekte.knall(wo, dir, wucht, st.druck ? 'druck' : 'peitsche');
      if (self.beiKnall) self.beiKnall(k.name, wo, wucht);
    });
    if (this.held.schnaubNeu) {   // Grollo schnaubt: aus beiden Nüstern pufft ein kleines Wölkchen schräg nach vorn unten
      var st = this.held.schnaubNeu, kopf = this.held.knochen.kopf; this.held.schnaubNeu = 0;
      for (var nl = -1; nl <= 1; nl += 2) this.effekte.atemWolke(kopf.localToWorld(H.a.set(0.03 * nl, 0.03, 0.36)), kopf.localToWorld(H.b.set(0.3 * nl, -0.45, 1.36)).sub(kopf.localToWorld(H.c.set(0, 0, 0.36))).normalize(), st);
    }
    if (this.wirbelAn) {   // Staubwirbel am Boden, dreht in Grollos Richtung mit
      this._wsT = (this._wsT || 0) - dt;
      if (this._wsT <= 0) {
        this._wsT = 0.075; var w = 0;
        this.ketten.forEach(function (k) { var p = k.p[k.n], v = k.v[k.n]; w += (p.z - mitte.z) * (p.x - v.x) - (p.x - mitte.x) * (p.z - v.z); });
        if (Math.abs(w) > 1e-5) this.effekte.wirbelStaub(mitte, w > 0 ? 1 : -1);
      }
    }
    this.spurenTick(dt);
    this.trefferPruefen(dt);
    this.schildeWackeln(dt);
    this.effekte.tick(dt);
    this.angriffe.forEach(function (an) { an.t += dt; });
    this.angriffe = this.angriffe.filter(function (an) { return an.t < 0.6 + an.aus; });
    // zeichnen: Glieder entlang der Kette, abwechselnd um 90° gedreht; Waffe hängt am Ende
    var Y = new T.Vector3(0, 1, 0), tw = new T.Quaternion();
    this.ketten.forEach(function (k) {
      var gl = Math.min(k.gl, Math.max(4, Math.round(k.gl * k.ausl / (AUSL[k.name] || 1)))), j = 0;   // aufgespulte Glieder stecken in der Winde
      // Längen der Abschnitte
      var lens = [], summe = 0;
      for (j = 0; j < k.n; j++) { var l = k.p[j].distanceTo(k.p[j + 1]); lens.push(l); summe += l; }
      for (var i = 0; i < gl; i++) {
        var sPos = (i + 0.5) / gl * summe, seg = 0;
        while (seg < k.n - 1 && sPos > lens[seg]) { sPos -= lens[seg]; seg++; }
        var t = lens[seg] > 1e-6 ? Math.min(1, sPos / lens[seg]) : 0;
        H.a.copy(k.p[seg]).lerp(k.p[seg + 1], t);
        H.b.copy(k.p[seg + 1]).sub(k.p[seg]).normalize();
        H.q.setFromUnitVectors(Y, H.b);
        tw.setFromAxisAngle(Y, (i % 2) * Math.PI / 2 + 0.3 + self._gliedDreh[k.start + i]);
        H.q.multiply(tw);
        H.m.compose(H.a, H.q, H.s);
        self.glieder.setMatrixAt(k.start + i, H.m);
      }
      H.m.makeScale(0, 0, 0);
      for (i = gl; i < k.gl; i++) self.glieder.setMatrixAt(k.start + i, H.m);
      // Waffe: Öse am letzten Punkt, hängt entlang der Kette, Vorderseite folgt der Bewegung
      var ende = k.p[k.n], vor = k.p[k.n - 1];
      var oben = H.b.copy(vor).sub(ende).normalize();
      var bew = H.c.copy(ende).sub(k.v[k.n]); bew.addScaledVector(oben, -bew.dot(oben));
      if (bew.lengthSq() > 1e-7) k.vorn.lerp(bew.normalize(), 0.15);
      k.vorn.addScaledVector(oben, -k.vorn.dot(oben));
      if (k.vorn.lengthSq() < 1e-6) k.vorn.set(oben.y > 0.9 ? 1 : 0, 0, oben.y > 0.9 ? 0 : 1);
      k.vorn.normalize();
      var x = new T.Vector3().crossVectors(oben, k.vorn).normalize();
      H.m.makeBasis(x, oben, new T.Vector3().crossVectors(x, oben));
      k.w.quaternion.setFromRotationMatrix(H.m);
      k.w.position.copy(ende);
    });
    this.glieder.instanceMatrix.needsUpdate = true;
  };

  /* ---------- Aufprall: Staubwolke, Funken, Druckring ---------- */
  var TEX = null;
  function texturen() {
    if (TEX) return TEX;
    function rund(innen, aussen, gr) {
      var c = document.createElement('canvas'); c.width = c.height = gr; var g = c.getContext('2d');
      var v = g.createRadialGradient(gr / 2, gr / 2, 0, gr / 2, gr / 2, gr / 2);
      v.addColorStop(0, innen); v.addColorStop(1, aussen); g.fillStyle = v; g.fillRect(0, 0, gr, gr);
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    // Staub als klumpige Wolke aus vielen weichen Flocken: ein glatter runder Verlauf sah aus wie ein Lichtkreis (Prüfer 18)
    function wolke(gr) {
      var c = document.createElement('canvas'); c.width = c.height = gr; var g = c.getContext('2d'), z = 9;
      function zf() { z = (z * 16807) % 2147483647; return z / 2147483647; }
      for (var i = 0; i < 22; i++) {
        var a = zf() * 6.283, r = Math.pow(zf(), 0.7) * gr * 0.26, x = gr / 2 + Math.cos(a) * r, y = gr / 2 + Math.sin(a) * r, rr = gr * (0.1 + zf() * 0.14);
        var v = g.createRadialGradient(x, y, 0, x, y, rr); v.addColorStop(0, 'rgba(255,255,255,' + (0.22 + zf() * 0.2).toFixed(2) + ')'); v.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = v; g.fillRect(0, 0, gr, gr);
      }
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    // Peitschenknall: heller Kern mit kurzen, unregelmäßigen Strahlen (zerrissene Luft)
    function knallStern(gr) {
      var c = document.createElement('canvas'); c.width = c.height = gr; var g = c.getContext('2d'), m = gr / 2;
      var v = g.createRadialGradient(m, m, 0, m, m, m * 0.5);
      v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.35, 'rgba(255,253,245,0.9)'); v.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = v; g.fillRect(0, 0, gr, gr);
      g.lineCap = 'round';
      for (var i = 0; i < 11; i++) {
        var a = i / 11 * Math.PI * 2 + (i % 3) * 0.17, r0 = m * (0.18 + 0.08 * (i % 2)), r1 = m * (0.62 + 0.36 * ((i * 7) % 5) / 4);
        var lg = g.createLinearGradient(m + Math.cos(a) * r0, m + Math.sin(a) * r0, m + Math.cos(a) * r1, m + Math.sin(a) * r1);
        lg.addColorStop(0, 'rgba(255,255,255,1)'); lg.addColorStop(1, 'rgba(255,255,255,0)');
        g.strokeStyle = lg; g.lineWidth = gr * (0.04 + 0.02 * (i % 2));
        g.beginPath(); g.moveTo(m + Math.cos(a) * r0, m + Math.sin(a) * r0); g.lineTo(m + Math.cos(a) * r1, m + Math.sin(a) * r1); g.stroke();
      }
      var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
    }
    TEX = { staub: wolke(96), funke: rund('rgba(255,250,220,1)', 'rgba(255,160,40,0)', 32), knall: knallStern(96) };
    return TEX;
  }
  function Effekte(szene) {
    var tx = texturen(); this.teile = []; this.gruppe = new T.Group(); szene.add(this.gruppe);
    for (var i = 0; i < 90; i++) {
      var funke = i >= 60;
      var m = new T.SpriteMaterial({ map: funke ? tx.funke : tx.staub, color: funke ? 0xffc878 : 0xa08466, transparent: true, depthWrite: false,
                                     blending: funke ? T.AdditiveBlending : T.NormalBlending, opacity: 0 });
      var s = new T.Sprite(m); s.visible = false; this.gruppe.add(s);
      this.teile.push({ s: s, funke: funke, t: 1, dauer: 1, v: new T.Vector3(), gr0: 0.1, gr1: 0.3 });
    }
    this.ringe = [];
    for (i = 0; i < 4; i++) {
      var rm = new T.Mesh(new T.RingGeometry(0.7, 1, 40), new T.MeshBasicMaterial({ color: 0x8c8782, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      rm.rotation.x = -Math.PI / 2; rm.visible = false; this.gruppe.add(rm); this.ringe.push({ m: rm, t: 1 });
    }
    // Peitschenknall: Luftring quer zur Flugrichtung + kurzer Blitzstern (Amboss: größere, langsamere Druckwelle)
    this.knaelle = [];
    for (i = 0; i < 5; i++) {
      var kr = new T.Mesh(new T.RingGeometry(0.85, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      kr.visible = false; kr.renderOrder = 3; this.gruppe.add(kr);
      var kr2 = new T.Mesh(new T.RingGeometry(0.7, 1, 48), new T.MeshBasicMaterial({ color: 0x1a1612, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }));
      kr2.visible = false; kr2.renderOrder = 2; this.gruppe.add(kr2);   // dunkler Schattenring dicht außen: hebt den weißen Ring auf hellem Gras hervor
      var ks = new T.Sprite(new T.SpriteMaterial({ map: tx.knall, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0 }));
      ks.visible = false; ks.renderOrder = 3; this.gruppe.add(ks);
      this.knaelle.push({ ring: kr, ring2: kr2, blitz: ks, t: 1, st: 1, art: 'peitsche' });
    }
    // Splitter: Strohhalme und Erdbrocken fliegen echt (Schwerkraft, Überschlag), bleiben kurz liegen und vergehen
    var sg = new T.BoxGeometry(1, 1, 1);
    this.splitterMesh = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), 160);
    this.splitterMesh.castShadow = true; this.splitterMesh.frustumCulled = false; this.gruppe.add(this.splitterMesh);
    this.splitter = []; var nul = new T.Matrix4().makeScale(0, 0, 0), weiss = new T.Color(1, 1, 1);
    for (i = 0; i < 160; i++) { this.splitterMesh.setMatrixAt(i, nul); this.splitterMesh.setColorAt(i, weiss); this.splitter.push({ t: 1, dauer: 1, p: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), achse: new T.Vector3(1, 0, 0), dreh: 0, gr: new T.Vector3(), liegt: false }); }
    this._sH = { m: new T.Matrix4(), q: new T.Quaternion(), c: new T.Color(), s: new T.Vector3() };
  }
  /* art: 'stroh' (Halme) oder 'erde' (Brocken); richtung = Schlagrichtung (Splitter fliegen überwiegend mit) */
  Effekte.prototype.splitterWerfen = function (pos, staerke, art, richtung, anzahl) {
    var H = this._sH, n = 0;
    for (var i = 0; i < this.splitter.length && n < anzahl; i++) {
      var sp = this.splitter[i]; if (sp.t < sp.dauer) continue; n++;
      var a = Math.random() * Math.PI * 2, schnell = (0.8 + Math.random() * 1.6) * (0.5 + 0.5 * staerke);
      sp.t = 0; sp.dauer = 2.4 + Math.random() * 1.4; sp.liegt = false; sp.bh = this.boden ? this.boden(pos.x, pos.z) : 0;
      sp.p.copy(pos).add(H.s.set((Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.1, (Math.random() - 0.5) * 0.08));
      sp.v.set(Math.cos(a) * schnell * 0.6, 0.8 + Math.random() * 1.8 * staerke, Math.sin(a) * schnell * 0.6);
      if (richtung) sp.v.addScaledVector(richtung, schnell * 0.9);
      sp.q.setFromEuler(new T.Euler(Math.random() * 6.3, Math.random() * 6.3, Math.random() * 6.3));
      sp.achse.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(); sp.dreh = 8 + Math.random() * 18;
      if (art === 'stroh') { sp.gr.set(0.0038, 0.035 + Math.random() * 0.05, 0.0026); sp.dauer = 1.6 + Math.random() * 1.0; var hs = 0.6 + Math.random() * 0.5; H.c.setRGB(0.25 * hs, 0.185 * hs, 0.075 * hs); }   // Rechenfarben (linear): altes, gedecktes Stroh, flach und dünn – hell und dick lagen sie wie Zahnstocher da (Prüfer 16)
      else if (art === 'schnee') { var bs = 0.014 + Math.random() * 0.024; sp.gr.set(bs, bs * (0.7 + Math.random() * 0.4), bs * (0.8 + Math.random() * 0.4)); var ds = 0.55 + Math.random() * 0.2; H.c.setRGB(ds * 0.94, ds * 0.97, ds); sp.dauer = 0.7 + Math.random() * 0.5; }   // Schneebrocken
      else if (art === 'sand') { var bn = 0.008 + Math.random() * 0.012; sp.gr.set(bn, bn * 0.7, bn); var dn = 0.32 + Math.random() * 0.14; H.c.setRGB(dn, dn * 0.74, dn * 0.42); sp.dauer = 0.5 + Math.random() * 0.4; }   // Sandkörner: klein, hell, rieseln schnell weg
      else if (art === 'stein') { var bt = 0.016 + Math.random() * 0.03; sp.gr.set(bt, bt * (0.6 + Math.random() * 0.5), bt * (0.7 + Math.random() * 0.5)); var dt2 = 0.18 + Math.random() * 0.12; H.c.setRGB(dt2, dt2 * 0.96, dt2 * 0.88); sp.dauer = 1.2 + Math.random() * 0.8; }   // Steinsplitter: grau, kantig
      else if (art === 'gold') { var bg2 = 0.012 + Math.random() * 0.02; sp.gr.set(bg2, bg2 * 0.7, bg2); H.c.setRGB(1.0, 0.62, 0.12); sp.dauer = 1.0 + Math.random() * 0.6; }   // Goldkrümel
      else if (art === 'eis') { var be = 0.016 + Math.random() * 0.028; sp.gr.set(be, be * (0.6 + Math.random() * 0.6), be); var de = 0.55 + Math.random() * 0.25; H.c.setRGB(de * 0.75, de * 0.9, de); sp.dauer = 0.9 + Math.random() * 0.6; }   // Eisstücke: hellblau
      else if (art === 'kristall') { var bk2 = 0.01 + Math.random() * 0.022; sp.gr.set(bk2 * 0.6, bk2 * 1.6, bk2 * 0.6); var kf = [[0.55, 0.25, 1.0], [0.2, 0.8, 1.0], [1.0, 0.3, 0.75]][Math.floor(Math.random() * 3)]; H.c.setRGB(kf[0], kf[1], kf[2]); sp.dauer = 0.9 + Math.random() * 0.6; }   // Kristallsplitter: bunt, länglich
      else if (art === 'kuerbis') { var bp = 0.018 + Math.random() * 0.03; sp.gr.set(bp, bp * 0.5, bp * 0.8); H.c.setRGB(0.85, 0.3, 0.02); sp.dauer = 1.4 + Math.random() * 0.8; }   // Kürbisstücke: orange
      else if (art === 'holz') { sp.gr.set(0.008, 0.05 + Math.random() * 0.05, 0.012); var dh = 0.16 + Math.random() * 0.08; H.c.setRGB(dh * 1.2, dh * 0.75, dh * 0.4); sp.dauer = 1.6 + Math.random() * 0.8; }   // Holzspäne
      else if (art === 'asche') { var ba2 = 0.012 + Math.random() * 0.022; sp.gr.set(ba2, ba2 * (0.5 + Math.random() * 0.5), ba2 * (0.8 + Math.random() * 0.4)); var gl2 = Math.random() < 0.22; if (gl2) H.c.setRGB(1.0, 0.32 + Math.random() * 0.2, 0.04); else { var da2 = 0.03 + Math.random() * 0.035; H.c.setRGB(da2, da2 * 0.95, da2 * 0.92); } sp.dauer = 1.0 + Math.random() * 0.7; }   // Asche + Basaltbröckchen, ab und zu ein glühendes
      else if (art === 'glut') { var bgl = 0.012 + Math.random() * 0.024; sp.gr.set(bgl, bgl * (0.6 + Math.random() * 0.5), bgl); H.c.setRGB(1.0, 0.28 + Math.random() * 0.32, 0.02 + Math.random() * 0.04); sp.dauer = 0.7 + Math.random() * 0.5; }   // Lavaspritzer: leuchtend orange
      else if (art === 'strand') { var bs2 = 0.008 + Math.random() * 0.012; sp.gr.set(bs2, bs2 * 0.7, bs2); var ds2 = 0.42 + Math.random() * 0.16; H.c.setRGB(ds2, ds2 * 0.86, ds2 * 0.64); sp.dauer = 0.5 + Math.random() * 0.4; }   // heller Strandsand
      else if (art === 'gischt') { var bw = 0.01 + Math.random() * 0.018; sp.gr.set(bw, bw, bw); var dw = 0.6 + Math.random() * 0.25; H.c.setRGB(dw * 0.86, dw * 0.96, dw); sp.dauer = 0.45 + Math.random() * 0.35; }   // Schaum und Spritzer: weiß-bläulich, kurz
      else if (art === 'kokos') { var bko = 0.016 + Math.random() * 0.026; sp.gr.set(bko, bko * 0.45, bko * (0.7 + Math.random() * 0.5)); if (Math.random() < 0.35) H.c.setRGB(0.72, 0.68, 0.6); else { var dko = 0.07 + Math.random() * 0.05; H.c.setRGB(dko * 1.5, dko, dko * 0.55); } sp.dauer = 1.4 + Math.random() * 0.8; }   // Kokos-Schale (braun) und weißes Fruchtfleisch
      else if (art === 'scherbe') { var bk = 0.02 + Math.random() * 0.03; sp.gr.set(bk, 0.006, bk * (0.6 + Math.random() * 0.5)); var dk = 0.3 + Math.random() * 0.12; H.c.setRGB(dk, dk * 0.42, dk * 0.2); sp.dauer = 1.6 + Math.random() * 0.8; }   // Tonscherben: flach, rotbraun
      else { var b = 0.012 + Math.random() * 0.02; sp.gr.set(b, b * (0.6 + Math.random() * 0.5), b * (0.8 + Math.random() * 0.4)); var d = 0.03 + Math.random() * 0.025; H.c.setRGB(d * 1.3, d, d * 0.75); sp.dauer = 0.9 + Math.random() * 0.6; }
      this.splitterMesh.setColorAt(i, H.c);
    }
    if (n && this.splitterMesh.instanceColor) this.splitterMesh.instanceColor.needsUpdate = true;
  };
  Effekte.prototype.frei = function (funke) {
    for (var i = 0; i < this.teile.length; i++) { var e = this.teile[i]; if (e.funke === funke && e.t >= e.dauer) return e; }
    return null;
  };
  Effekte.prototype.aufprall = function (pos, staerke, metall, boden, stoff, richtung) {
    var i, e, bh = this.boden ? this.boden(pos.x, pos.z) : 0;
    var ba = boden && this.bodenArt ? this.bodenArt(pos.x, pos.z) : null;   // z. B. Schnee auf dem Frostgipfel: weißer Staub, Schneebrocken
    if (stoff === 'stroh') { this.splitterWerfen(pos, staerke, 'stroh', richtung, Math.round(2 + 7 * staerke * staerke / 1.8)); metall = false; }   // schwache Treffer: ein paar Halme, wuchtige: ein ganzes Büschel
    else if (boden && staerke > 0.6) this.splitterWerfen(pos, staerke, ba ? ba.splitter : 'erde', null, Math.round(4 + 6 * staerke));
    for (i = 0; i < 10; i++) {
      e = this.frei(false); if (!e) break;
      var a = Math.random() * Math.PI * 2, sp = (0.35 + Math.random() * 0.6) * staerke;
      e.t = 0; e.dauer = 0.7 + Math.random() * 0.5; e.gr0 = 0.06; e.gr1 = 0.22 + Math.random() * 0.2;
      e.v.set(Math.cos(a) * sp, 0.25 + Math.random() * 0.5, Math.sin(a) * sp);
      e.s.position.set(pos.x + Math.cos(a) * 0.04, Math.max(0.03 + bh, pos.y), pos.z + Math.sin(a) * 0.04); e.s.visible = true;
      if (!boden) { e.v.y = (Math.random() - 0.3) * 0.6; e.s.material.color.setHex(stoff === 'stroh' ? 0x8a7650 : 0x8e8780); } else e.s.material.color.setHex(ba ? ba.staub : 0x8a847e);   // Erdstaub kühl-grau wie die neue Erde   // unbeleuchtet: Farbe passend zum Abendlicht, sonst leuchtet der Staub wie eine Lampe
    }
    if (metall) for (i = 0; i < (boden ? 4 : 12); i++) {   // auf Erde nur ein paar Funken (Steinchen), Metall auf Metall voll
      e = this.frei(true); if (!e) break;
      var b = Math.random() * Math.PI * 2, s2 = 1.2 + Math.random() * 2.2;
      e.t = 0; e.dauer = 0.25 + Math.random() * 0.3; e.gr0 = e.gr1 = 0.018 + Math.random() * 0.016;
      e.v.set(Math.cos(b) * s2, 1.2 + Math.random() * 2.4, Math.sin(b) * s2);
      e.s.position.set(pos.x, Math.max(0.05 + bh, pos.y), pos.z); e.s.visible = true;
    }
    if (boden) for (i = 0; i < this.ringe.length; i++) if (this.ringe[i].t >= 1) { var r = this.ringe[i]; r.t = 0; r.m.position.set(pos.x, 0.012 + bh, pos.z); r.m.visible = true; r.st = staerke; break; }
  };
  /* Peitschenknall an der Waffenspitze: richtung = Flugrichtung, art 'peitsche' (scharf, klein) oder 'druck' (Amboss: dumpfe Druckwelle) */
  Effekte.prototype.knall = function (pos, richtung, staerke, art) {
    var kn = null, i;
    for (i = 0; i < this.knaelle.length; i++) if (this.knaelle[i].t >= 1) { kn = this.knaelle[i]; break; }
    if (!kn) { kn = this.knaelle[0]; for (i = 1; i < this.knaelle.length; i++) if (this.knaelle[i].t > kn.t) kn = this.knaelle[i]; }
    kn.t = 0; kn.st = staerke || 1; kn.art = art || 'peitsche';
    var bh = this.boden ? this.boden(pos.x, pos.z) : 0;
    kn.ring.position.copy(pos); kn.ring.position.y = Math.max(pos.y, bh + 0.06);
    kn.ring.lookAt(kn.ring.position.x + richtung.x, kn.ring.position.y + richtung.y, kn.ring.position.z + richtung.z);
    kn.ring2.position.copy(kn.ring.position).addScaledVector(richtung, -0.005); kn.ring2.quaternion.copy(kn.ring.quaternion);
    kn.blitz.position.copy(kn.ring.position); kn.blitz.material.rotation = Math.random() * 6.3;
    kn.ring.visible = kn.ring2.visible = kn.blitz.visible = true;
    // ein paar aufgewirbelte Staubflocken im Luftstoß (Amboss mehr)
    for (i = 0; i < (kn.art === 'druck' ? 6 : 3); i++) {
      var e = this.frei(false); if (!e) break;
      var a = Math.random() * Math.PI * 2, sp = (0.6 + Math.random() * 0.7) * kn.st;
      e.t = 0; e.dauer = 0.45 + Math.random() * 0.3; e.gr0 = 0.04; e.gr1 = 0.14 + Math.random() * 0.1;
      e.v.copy(richtung).multiplyScalar(sp * 0.8).add(this._sH.s.set(Math.cos(a) * sp * 0.5, Math.random() * 0.4, Math.sin(a) * sp * 0.5));
      e.s.position.copy(kn.ring.position); e.s.visible = true; e.s.material.color.setHex(0xb8b2aa);
    }
  };
  /* Wirbel: die Füße schleifen beim Drehen über den Boden, der Luftzug der Ketten reißt den Staub im Kreis mit */
  Effekte.prototype.wirbelStaub = function (mitte, sinn) {
    var e = this.frei(false); if (!e) return;
    var a = Math.random() * Math.PI * 2, r = 0.28 + Math.random() * 0.55, rx = Math.cos(a), rz = Math.sin(a), sp = 0.9 + Math.random() * 0.8;
    e.t = 0; e.dauer = 1.0 + Math.random() * 0.5; e.gr0 = 0.1; e.gr1 = 0.34 + Math.random() * 0.2;
    e.v.set(sinn * rz * sp + rx * 0.25, 0.12 + Math.random() * 0.2, -sinn * rx * sp + rz * 0.25);
    e.s.position.set(mitte.x + rx * r, (this.boden ? this.boden(mitte.x, mitte.z) : 0) + 0.04 + Math.random() * 0.05, mitte.z + rz * r); e.s.visible = true;
    e.s.material.color.setHex(0x8c8680);
  };
  /* Schnaub-Wölkchen aus einer Nüster (kühle Abendluft): schießt kurz raus, bremst, quillt auf und vergeht */
  Effekte.prototype.atemWolke = function (pos, richtung, staerke) {
    for (var i = 0; i < 3; i++) {
      var e = this.frei(false); if (!e) return;
      var sp = (0.55 + Math.random() * 0.35) * staerke;
      e.t = 0; e.dauer = 0.8 + Math.random() * 0.5; e.gr0 = 0.025; e.gr1 = (0.1 + Math.random() * 0.06) * staerke;
      e.v.copy(richtung).multiplyScalar(sp).add(this._sH.s.set((Math.random() - 0.5) * 0.12, Math.random() * 0.08, (Math.random() - 0.5) * 0.12));
      e.s.position.copy(pos).addScaledVector(richtung, i * 0.012); e.s.visible = true;
      e.s.material.color.setHex(0xa09b95);
    }
  };
  Effekte.prototype.tick = function (dt) {
    this.teile.forEach(function (e) {
      if (e.t >= e.dauer) { e.s.visible = false; return; }
      e.t += dt; var k = Math.min(1, e.t / e.dauer);
      e.s.position.addScaledVector(e.v, dt);
      if (e.funke) e.v.y -= 9.8 * dt; else e.v.multiplyScalar(Math.max(0, 1 - dt * 2.5));
      var gr = e.gr0 + (e.gr1 - e.gr0) * Math.sqrt(k); e.s.scale.set(gr, gr, gr);
      e.s.material.opacity = e.funke ? (1 - k) : 0.55 * (1 - k) * Math.min(1, k * 8);
    });
    var H = this._sH, mesh = this.splitterMesh, neu = false;
    this.splitter.forEach(function (sp, i) {
      if (sp.t >= sp.dauer) { if (sp.t < 99) { H.m.makeScale(0, 0, 0); mesh.setMatrixAt(i, H.m); sp.t = 99; neu = true; } return; }
      sp.t += dt; neu = true;
      if (!sp.liegt) {
        sp.v.y -= 9.8 * dt; sp.v.multiplyScalar(1 - dt * (sp.gr.y > 0.03 ? 1.6 : 0.4));   // Halme flattern (Luft bremst), Brocken fallen
        sp.p.addScaledVector(sp.v, dt);
        H.q.setFromAxisAngle(sp.achse, sp.dreh * dt); sp.q.premultiply(H.q);
        var boden = Math.min(sp.gr.x, sp.gr.y, sp.gr.z) * 0.5 + (sp.bh || 0);
        if (sp.p.y < boden) {
          sp.p.y = boden;
          if (sp.v.y < -1.2 && sp.gr.y < 0.03) { sp.v.y *= -0.3; sp.v.x *= 0.5; sp.v.z *= 0.5; sp.dreh *= 0.5; }   // Brocken hüpfen einmal
          else { sp.liegt = true; var e = new T.Euler().setFromQuaternion(sp.q); sp.q.setFromEuler(new T.Euler(Math.PI / 2, e.y, 0)); if (sp.gr.y < 0.03) sp.q.setFromEuler(new T.Euler(0, e.y, 0)); }
        }
      }
      var k = sp.t / sp.dauer, sch = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;   // am Ende schrumpfen statt plötzlich weg
      H.s.copy(sp.gr).multiplyScalar(sch);
      H.m.compose(sp.p, sp.q, H.s); mesh.setMatrixAt(i, H.m);
    });
    if (neu) mesh.instanceMatrix.needsUpdate = true;
    this.knaelle.forEach(function (kn) {
      if (kn.t >= 1) { if (kn.ring.visible) kn.ring.visible = kn.ring2.visible = kn.blitz.visible = false; return; }
      var druck = kn.art === 'druck';
      kn.t = Math.min(1, kn.t + dt / (druck ? 0.32 : 0.17));
      var e = 1 - Math.pow(1 - kn.t, 3), r = (druck ? 0.05 + 0.6 * e : 0.03 + 0.34 * e) * kn.st;
      kn.ring.scale.set(r, r, r);
      kn.ring.material.opacity = (druck ? 0.45 : 0.85) * Math.pow(1 - kn.t, 1.4);
      var r2 = r * 1.07; kn.ring2.scale.set(r2, r2, r2); kn.ring2.material.opacity = kn.ring.material.opacity * 0.28;
      var bk = Math.min(1, kn.t / (druck ? 0.3 : 0.5));   // Blitz: nur ganz kurz
      kn.blitz.visible = bk < 1;
      var bg = (druck ? 0.7 : 0.85) * kn.st * (0.6 + 0.4 * bk);
      kn.blitz.scale.set(bg, bg, bg); kn.blitz.material.opacity = (druck ? 0.55 : 1) * (1 - bk * bk);
    });
    this.ringe.forEach(function (r) {
      if (r.t >= 1) { r.m.visible = false; return; }
      r.t = Math.min(1, r.t + dt / 0.35); var gr = 0.05 + 0.5 * r.t * (r.st || 1);
      r.m.scale.set(gr, gr, gr); r.m.material.opacity = 0.32 * (1 - r.t);   // dezenter Druckring (Prüfer 14: heller Kreis wirkte verschmiert)
    });
  };

  KK.Ausruestung = Ausruestung;
})();
/* Kettenkrach – Übungspuppe aus Stroh (nur für die Helden-Probe): Holzpfahl, Strohleib mit Seilen, Sackkopf.
   Wackelt bei Treffern federnd zurück.  KK.Puppe(szene, x, z) -> { gruppe, ziel: { p, r, treffer() }, tick(dt) } */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var MATS = null;
  function mats(T) {
    if (MATS) return MATS;
    var S = function (o) { return new T.MeshStandardMaterial(o); };
    MATS = {
      holz: KK.mitRelief(S({ color: 0x6b4a2e, roughness: 0.82 }), 'holz', 0.002, 0.45, 0.3),
      stroh: KK.mitRelief(S({ color: 0x8a7046, roughness: 0.9 }), 'stroh', 0.003, 0.9, 0.3),
      strohLeib: KK.mitRelief(S({ color: 0x8e7448, roughness: 0.92, vertexColors: true }), 'stroh', 0.0035, 0.95, 0.3),
      sack: KK.mitRelief(S({ color: 0x8f7a58, roughness: 0.95 }), 'grob', 0.0022, 0.5, 0.1),
      seil: KK.mitRelief(S({ color: 0x8a6c42, roughness: 0.9 }), 'stoff', 0.0015, 0.35, 0.1),
      dunkel: S({ color: 0x2a1c14, roughness: 0.8 })
    };
    return MATS;
  }
  function Puppe(szene, x, z, gr) {
    gr = gr || 1; this.gr = gr;
    var T = window.THREE, M = mats(T), self = this;
    this.gruppe = new T.Group(); this.gruppe.position.set(x, 0, z); this.gruppe.scale.setScalar(gr); szene.add(this.gruppe);
    this.gruppe.rotation.y = Math.atan2(-x, -z);     // schaut zum Helden
    this.wackel = new T.Group(); this.gruppe.add(this.wackel);
    function m(geo, mat, px, py, pz) { var o = new T.Mesh(geo, mat); o.position.set(px, py, pz); o.castShadow = true; o.receiveShadow = true; self.wackel.add(o); return o; }
    // Fuß (bleibt stehen)
    var fuss = new T.Group(); this.gruppe.add(fuss);
    [Math.PI / 4, -Math.PI / 4].forEach(function (a) {
      var b = new T.Mesh(new T.BoxGeometry(0.34, 0.05, 0.06), M.holz); b.rotation.y = a; b.position.y = 0.025; b.castShadow = b.receiveShadow = true; fuss.add(b);
    });
    m(new T.CylinderGeometry(0.03, 0.036, 0.95, 12), M.holz, 0, 0.47, 0);
    // Strohleib: etwas unregelmäßig, mit Seilen
    var leib = new T.CapsuleGeometry(0.14, 0.26, 10, 28), lp = leib.attributes.position, lf = [];
    var hiebe = [[0.5, 0.05], [2.6, -0.08], [4.4, 0.12]];   // alte Hiebstellen: dunkel, eingedrückt
    for (var i = 0; i < lp.count; i++) {
      var px = lp.getX(i), py = lp.getY(i), pz = lp.getZ(i), an = Math.atan2(pz, px);
      var w = 1 + 0.06 * Math.sin(py * 40 + an * 5) + 0.04 * Math.sin(py * 13) + 0.025 * Math.sin(an * 23 + py * 61) * Math.sin(py * 7 + an * 3);
      var hell = 0.82 + 0.14 * Math.sin(an * 7 + py * 17) * Math.sin(py * 29 - an * 4) + 0.08 * Math.sin(an * 41 + py * 90);
      hell *= 1 - 0.35 * Math.max(0, Math.min(1, (-py - 0.12) / 0.15));          // unten feucht und dreckig
      hiebe.forEach(function (h) { var da = Math.atan2(Math.sin(an - h[0]), Math.cos(an - h[0])), d = Math.sqrt(da * da * 0.02 + (py - h[1]) * (py - h[1])); if (d < 0.05) { w -= 0.05 * (1 - d / 0.05); hell *= 0.55 + 0.45 * d / 0.05; } });
      lp.setXYZ(i, px * w, py, pz * w * 0.82); lf.push(hell, hell * 0.95, hell * 0.86);
    }
    leib.setAttribute('color', new T.Float32BufferAttribute(lf, 3));
    leib.computeVertexNormals();
    m(leib, M.strohLeib, 0, 0.62, 0);
    [0.5, 0.74].forEach(function (y) { var t = m(new T.TorusGeometry(0.135, 0.012, 6, 28), M.seil, 0, y, 0); t.rotation.x = Math.PI / 2; t.scale.set(1.05, 0.86, 1); });
    // Arme: Querholz mit Strohbündeln
    var arm = m(new T.CylinderGeometry(0.022, 0.022, 0.5, 10), M.holz, 0, 0.7, 0); arm.rotation.z = Math.PI / 2;
    [-1, 1].forEach(function (s) {
      var b = m(new T.CylinderGeometry(0.05, 0.035, 0.12, 10), M.stroh, s * 0.25, 0.7, 0); b.rotation.z = Math.PI / 2;
    });
    // Sackkopf mit Seil am Hals und zwei aufgenähten Kreuzen
    var kopf = m(new T.SphereGeometry(0.095, 20, 14), M.sack, 0, 0.92, 0); kopf.scale.set(1, 1.08, 0.92);
    var hals = m(new T.TorusGeometry(0.05, 0.011, 6, 18), M.seil, 0, 0.84, 0); hals.rotation.x = Math.PI / 2;
    [-1, 1].forEach(function (s) {
      [0.6, -0.6].forEach(function (a) { var x_ = m(new T.BoxGeometry(0.034, 0.006, 0.006), M.dunkel, s * 0.033, 0.94, 0.085); x_.rotation.z = a; });
    });
    // feine Strohhalme (alle in einem Zug gezeichnet): unten aus dem Leib, an den Armenden, oben am Hals
    var halmGeo = new T.CylinderGeometry(0.0016, 0.0032, 1, 4, 1); halmGeo.translate(0, -0.5, 0);
    var HALME = 240, halme = new T.InstancedMesh(halmGeo, M.stroh, HALME), mm = new T.Matrix4(), qq = new T.Quaternion(), ee = new T.Euler(), ss = new T.Vector3(), pp = new T.Vector3();
    var dd = new T.Vector3(), UNTEN = new T.Vector3(0, -1, 0);
    var zufall = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(Math.round(Math.abs(x * 1000 + z * 77)) + 3);
    for (var hI = 0; hI < HALME; hI++) {
      var ort = hI < 80 ? 0 : (hI < 130 ? 1 : (hI < 150 ? 2 : 3)), a3 = zufall() * Math.PI * 2, laenge = 0.05 + zufall() * 0.07;
      if (ort === 0) {          // unten heraus, nach außen-unten gespreizt
        pp.set(Math.cos(a3) * 0.115, 0.37 + zufall() * 0.02, Math.sin(a3) * 0.095);
        ee.set(Math.PI + Math.sin(a3) * (0.35 + zufall() * 0.5), 0, -Math.cos(a3) * (0.35 + zufall() * 0.5));
      } else if (ort === 1) {   // Armenden, nach außen
        var s2 = hI % 2 ? 1 : -1, rr2 = zufall() * 0.035;
        pp.set(s2 * 0.305, 0.7 + Math.cos(a3) * rr2, Math.sin(a3) * rr2);
        ee.set((zufall() - 0.5) * 0.7, 0, s2 * Math.PI / 2 + (zufall() - 0.5) * 0.7); laenge *= 0.9;
      } else if (ort === 2) {   // oben am Hals, nach oben
        pp.set(Math.cos(a3) * 0.07, 0.86, Math.sin(a3) * 0.06);
        ee.set(Math.sin(a3) * 0.6, 0, -Math.cos(a3) * 0.6); laenge *= 0.55;
      } else {                  // überall aus dem Leib: abstehende, herunterhängende Halme (kein glatter Umriss)
        var hy = (zufall() - 0.5) * 0.5;
        pp.set(Math.cos(a3) * 0.138, 0.62 + hy, Math.sin(a3) * 0.138 * 0.82);
        dd.set(Math.cos(a3) * (0.25 + zufall() * 0.6), -1, Math.sin(a3) * (0.25 + zufall() * 0.6)).normalize();
        qq.setFromUnitVectors(UNTEN, dd); laenge *= 0.75;
        ss.set(1, laenge, 1); mm.compose(pp, qq, ss); halme.setMatrixAt(hI, mm); continue;
      }
      qq.setFromEuler(ee); ss.set(1, laenge, 1); mm.compose(pp, qq, ss); halme.setMatrixAt(hI, mm);
    }
    halme.castShadow = true; this.wackel.add(halme);
    this.w = new T.Vector2(); this.wv = new T.Vector2(); this.quetsch = 0; this.dreh = 0; this.drehV = 0;
    this.hoch = 0; this.zielHoch = 0; this.rest = 0; this.gruppe.visible = false;
    var mitte = new T.Vector3();
    this.ziel = {
      p: new T.Vector3(x, 0.62 * gr, z), r: 0.17 * gr, halb: [0.3 * gr, 0.3 * gr], aktiv: false, stoff: 'stroh',
      treffer: function (richtung, staerke, wo) {
        // Richtung in die Sicht der Puppe drehen: Kipp um x (vor/zurück) und z (seitlich)
        var inv = new T.Quaternion().copy(self.gruppe.quaternion).invert(), d = richtung.clone().applyQuaternion(inv);
        self.wv.x += d.z * 7 * staerke; self.wv.y += -d.x * 7 * staerke; self.quetsch = 1;
        if (wo) {   // seitlich getroffen: die Puppe dreht sich etwas um ihren Pfahl (jeder Treffer sieht anders aus)
          var o = wo.clone().sub(self.ziel.p).applyQuaternion(inv);
          self.drehV += Math.max(-6, Math.min(6, (o.z * d.x - o.x * d.z) / Math.max(0.05, self.ziel.r) * 4 * staerke));
        }
      }
    };
  }
  /* aus dem Boden wachsen lassen (bleibt 'sek' Sekunden, dann versinkt sie wieder) */
  Puppe.prototype.zeigen = function (sek) { var neu = this.zielHoch === 0 && this.hoch < 0.05; this.zielHoch = 1; this.rest = sek || 7; return neu; };
  Puppe.prototype.weg = function () { this.zielHoch = 0; this.rest = 0; };
  Puppe.prototype.tick = function (dt) {
    if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.zielHoch = 0; }
    this.hoch += Math.max(-dt * 1.6, Math.min(dt * 3.2, this.zielHoch - this.hoch));
    var e = this.hoch < 1 ? 1 - Math.pow(1 - this.hoch, 3) : 1;
    this.gruppe.position.y = (e - 1) * 1.02 * this.gr; this.gruppe.visible = this.hoch > 0.002;
    this.ziel.aktiv = this.hoch > 0.85;
    var k = 70, daempf = 5.5;
    this.wv.x += (-k * this.w.x - daempf * this.wv.x) * dt; this.wv.y += (-k * this.w.y - daempf * this.wv.y) * dt;
    this.w.addScaledVector(this.wv, dt);
    this.w.x = Math.max(-0.55, Math.min(0.55, this.w.x)); this.w.y = Math.max(-0.55, Math.min(0.55, this.w.y));
    this.drehV += (-40 * this.dreh - 3.5 * this.drehV) * dt; this.dreh = Math.max(-0.7, Math.min(0.7, this.dreh + this.drehV * dt));
    this.wackel.rotation.set(this.w.x, this.dreh, this.w.y);
    this.quetsch = Math.max(0, this.quetsch - dt * 5);
    var q = Math.sin(this.quetsch * Math.PI) * 0.06; this.wackel.scale.set(1 + q, 1 - q, 1 + q);
    // Mitte für Treffer nachführen
    this.ziel.p.set(0, 0.62 * this.gr, 0).applyEuler(this.wackel.rotation).applyQuaternion(this.gruppe.quaternion).add(this.gruppe.position);
  };
  KK.Puppe = Puppe;
})();
/* Kettenkrach – Gegner der Weide-Insel.
   Strohwicht (lebende Vogelscheuche, hüpft und piekst), Keiler (stürmt los, Hauer-Stoß), Schwarzer Stier (Endgegner, rammt).
   KK.Gegner(szene, art, x, z, staerke, opts) -> { gruppe, ziel, art, staerke, leben, lebenMax, tick(dt, u), schaden(n, richtung) }
   u (Umwelt, jedes Bild): { held: Vector3, heldR, heldLebt, hoehe(x,z), frei(x,z,r), andere: [Gegner], zeit }
   opts: { getroffen(g, staerke, richtung, wo), schlaegt(g, schaden, richtung, wucht), stirbt(g), staub(pos, staerke) }
   Die Tiere kommen aus blender/tiere.py (kk-tiere.js), der Strohwicht aus der Übungspuppe (kette-puppe.js). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T = null, MATS = null;

  function mats() {
    if (MATS) return MATS;
    var P = function (o) { o.vertexColors = true; return new T.MeshPhysicalMaterial(o); };
    MATS = {
      fell: KK.mitRelief(P({ color: 0xffffff, roughness: 0.8, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new T.Color(0.36, 0.31, 0.26) }), 'fell', 0.0018, 0.38, 0.3),
      fellSchwarz: KK.mitRelief(P({ color: 0xffffff, roughness: 0.62, sheen: 0.5, sheenRoughness: 0.42, sheenColor: new T.Color(0.2, 0.21, 0.25) }), 'fell', 0.0018, 0.32, 0.3),   // Stier: tiefschwarz mit kühlem Glanz
      horn: P({ color: 0xffffff, roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.6 }),
      horn_stier: KK.mitRelief(P({ color: 0xffffff, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4 }), 'eisen', 0.0016, 0.25, 0.3),
      zahn: P({ color: 0xffffff, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
      auge: P({ color: 0xffffff, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 }),
      nase: KK.mitRelief(P({ color: 0xffffff, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.25 }), 'leder', 0.0012, 0.4, 0.3),
      messing: P({ color: 0xffffff, metalness: 0.9, roughness: 0.32 }),
      hut: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x9a8150, roughness: 0.92 }), 'stroh', 0.0035, 0.9, 0.3),
      band: new T.MeshStandardMaterial({ color: 0x5a2a1c, roughness: 0.85 }),
      gabel: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5e5a55, metalness: 0.6, roughness: 0.6 }), 'eisen', 0.003, 0.5, 0.6)
    };
    return MATS;
  }

  var FELL_FARBIG = {};
  function fellFuer(art, farbe) {   // eigenes Fell je Art (Rotkeiler rostrot, Alter Eber grau gesprenkelt) – Relief wie beim normalen Fell
    if (!FELL_FARBIG[art]) {
      var P = new T.MeshPhysicalMaterial({ vertexColors: true, color: new T.Color(farbe[0], farbe[1], farbe[2]), roughness: 0.78, sheen: 0.55, sheenRoughness: 0.5, sheenColor: new T.Color(0.36, 0.31, 0.26) });
      FELL_FARBIG[art] = KK.mitRelief(P, 'fell', 0.0018, 0.38, 0.3);
    }
    return FELL_FARBIG[art];
  }
  function tierModell(name, art, A) {
    var d = KK_MODELLE.tiere[name], M = mats(), wurzel = new T.Group(), koerper = new T.Group(), teile = {};
    wurzel.add(koerper);
    var fell = A && A.farbe ? fellFuer(art, A.farbe) : null;
    Object.keys(d.teile).forEach(function (tn) {
      var m = d.marken[tn] || [0, 0, 0], piv = new T.Group(); piv.position.fromArray(m);
      d.teile[tn].forEach(function (t) {
        var mat = (name === 'stier' && t.m === 'fell') ? M.fellSchwarz : ((fell && t.m === 'fell') ? fell : (M[t.m] || M.fell));
        var o = new T.Mesh(KK.heldGeo(t, d.Q), mat); o.position.set(-m[0], -m[1], -m[2]);
        o.castShadow = true; o.receiveShadow = true; piv.add(o);
      });
      koerper.add(piv); teile[tn] = piv;
    });
    return { wurzel: wurzel, koerper: koerper, teile: teile, marken: d.marken };
  }

  // leben/schaden wachsen mit der Stärke; tempo in m/s; reich = Angriffsweite ab Körperrand
  var ARTEN = {
    strohwicht: { leben: 1.0, schaden: 1.0, tempo: 0.95, sicht: 4.0, reich: 0.5, radius: 0.24, pause: 1.25, stoff: 'stroh', masse: 0.7 },
    keiler: { leben: 1.25, schaden: 1.1, tempo: 1.15, sicht: 4.6, reich: 0.45, radius: 0.32, pause: 1.5, stoff: 'fell', masse: 1.4, sturm: 3.1 },
    stier: { leben: 4.6, schaden: 1.1, tempo: 1.0, sicht: 6.5, reich: 0.6, radius: 0.62, pause: 1.9, stoff: 'fell', masse: 5, sturm: 3.4, boss: true },
    // Insel 2: Herbstwald
    pilzwicht: { leben: 1.1, schaden: 1.1, tempo: 1.0, sicht: 4.2, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'pilz' },
    rotkeiler: { leben: 1.3, schaden: 1.15, tempo: 1.2, sicht: 4.8, reich: 0.48, radius: 0.36, pause: 1.45, stoff: 'fell', masse: 1.7, sturm: 3.3, modell: 'keiler', skala: 1.15, farbe: [1.35, 0.62, 0.38] },
    eber: { leben: 4.8, schaden: 1.12, tempo: 1.05, sicht: 6.5, reich: 0.66, radius: 0.68, pause: 1.8, stoff: 'fell', masse: 5.5, sturm: 3.6, boss: true, modell: 'keiler', skala: 2.1, farbe: [0.62, 0.58, 0.55] },
    // Werfer: bleiben auf Abstand und werfen (Rüben / Tannenzapfen) – der rote Kreis am Boden zeigt vorher, wo es einschlägt
    ruebenwerfer: { leben: 0.85, schaden: 0.9, tempo: 0.9, sicht: 6.5, reich: 0.5, radius: 0.24, pause: 2.6, stoff: 'stroh', masse: 0.7, wicht: true, werfer: { weit: 5.2, nah: 2.2 }, korb: 'ruebe' },
    zapfenwerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.4, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'pilz', werfer: { weit: 5.2, nah: 2.2 }, korb: 'zapfen' },
    // Frischlinge: kleine, flinke Rotte – kreist um Grollo und beißt abwechselnd zu
    frischling: { leben: 0.55, schaden: 0.7, tempo: 1.6, sicht: 5, reich: 0.4, radius: 0.22, pause: 1.2, stoff: 'fell', masse: 0.7, rudel: true, modell: 'keiler', skala: 0.62, farbe: [1.3, 0.95, 0.66] },
    // Glücks-Wicht: golden, greift nie an, flüchtet – wer ihn erwischt, bekommt seine Schatztruhe
    gluecksWicht: { leben: 0.55, schaden: 0, tempo: 1.75, sicht: 5.5, reich: 0, radius: 0.24, pause: 9, stoff: 'stroh', masse: 0.6, wicht: true, hut: 'krone', flieht: true },
    // Insel 3: Frostgipfel – Schneewichte mit Bommelmütze, Schneeball-Werfer, graue Wölfe (stürmen), ein Jungwolf-Rudel, Endgegner Eisbär
    schneewicht: { leben: 1.15, schaden: 1.1, tempo: 1.0, sicht: 4.3, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'muetze', frost: true },
    schneeballwerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.3, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'muetze', frost: true, werfer: { weit: 5.3, nah: 2.2 }, korb: 'schneeball' },
    wolf: { leben: 1.3, schaden: 1.2, tempo: 1.35, sicht: 5.2, reich: 0.5, radius: 0.34, pause: 1.35, stoff: 'fell', masse: 1.5, sturm: 3.7, modell: 'wolf', laut: 'knurr' },
    jungwolf: { leben: 0.6, schaden: 0.75, tempo: 1.7, sicht: 5.2, reich: 0.42, radius: 0.25, pause: 1.15, stoff: 'fell', masse: 0.8, rudel: true, modell: 'wolf', skala: 0.72, farbe: [1.18, 1.15, 1.1], laut: 'knurr' },
    eisbaer: { leben: 5.0, schaden: 1.15, tempo: 1.0, sicht: 6.5, reich: 0.7, radius: 0.72, pause: 1.8, stoff: 'fell', masse: 6, sturm: 3.4, boss: true, modell: 'baer', zielR: 0.55, laut: 'bruell' },
    // Insel 4: Wüsten-Oase – Mumien-Wichte (in Leinenbinden gewickelt), Krug-Werfer, Schakale (stürmen), ein Wüstenfuchs-Rudel, Endgegner Wüstenlöwe
    mumienwicht: { leben: 1.15, schaden: 1.1, tempo: 1.0, sicht: 4.3, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'mumie' },
    krugwerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.3, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'mumie', werfer: { weit: 5.3, nah: 2.2 }, korb: 'krug' },
    schakal: { leben: 1.3, schaden: 1.2, tempo: 1.4, sicht: 5.2, reich: 0.5, radius: 0.32, pause: 1.3, stoff: 'fell', masse: 1.3, sturm: 3.8, modell: 'wolf', skala: 0.88, farbe: [1.4, 1.0, 0.62], laut: 'knurr' },
    fennek: { leben: 0.6, schaden: 0.75, tempo: 1.75, sicht: 5.2, reich: 0.4, radius: 0.22, pause: 1.1, stoff: 'fell', masse: 0.6, rudel: true, modell: 'fennek', zielR: 0.18, laut: 'knurr' },
    loewe: { leben: 5.2, schaden: 1.15, tempo: 1.05, sicht: 6.5, reich: 0.7, radius: 0.7, pause: 1.75, stoff: 'fell', masse: 6, sturm: 3.6, boss: true, modell: 'loewe', zielR: 0.52, laut: 'bruell' },
    // Insel 5: Der Feuerberg – verkohlte Asche-Wichte mit Topfhelm, Glut-Werfer, Aschewölfe (stürmen), ein Rudel Feuerfüchse, Endgegner Magmawurm
    aschewicht: { leben: 1.15, schaden: 1.1, tempo: 1.0, sicht: 4.3, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'asche' },
    glutwerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.3, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'asche', werfer: { weit: 5.3, nah: 2.2 }, korb: 'glut' },
    aschewolf: { leben: 1.3, schaden: 1.2, tempo: 1.4, sicht: 5.2, reich: 0.5, radius: 0.34, pause: 1.3, stoff: 'fell', masse: 1.5, sturm: 3.8, modell: 'wolf', farbe: [0.5, 0.47, 0.46], laut: 'knurr' },
    feuerfuchs: { leben: 0.6, schaden: 0.75, tempo: 1.75, sicht: 5.2, reich: 0.4, radius: 0.22, pause: 1.1, stoff: 'fell', masse: 0.6, rudel: true, modell: 'fennek', farbe: [1.7, 0.62, 0.3], zielR: 0.18, laut: 'knurr' },
    magmawurm: { leben: 5.4, schaden: 1.18, tempo: 1.0, sicht: 6.8, reich: 0.75, radius: 0.75, pause: 1.7, stoff: 'fell', masse: 7, sturm: 3.5, boss: true, modell: 'wurm', zielR: 0.58, laut: 'grollen' },
    // Insel 6: Das Nebelmoor – Moorwichte mit Schilfkrone und Moosbart, Schlammwerfer, Moorkeiler (stürmen), ein Trupp Moorkröten, Endgegner Krötenkönig
    moorwicht: { leben: 1.15, schaden: 1.1, tempo: 1.0, sicht: 4.3, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'moor' },
    schlammwerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.3, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'moor', werfer: { weit: 5.3, nah: 2.2 }, korb: 'schlamm' },
    moorkeiler: { leben: 1.3, schaden: 1.18, tempo: 1.2, sicht: 4.8, reich: 0.48, radius: 0.36, pause: 1.45, stoff: 'fell', masse: 1.7, sturm: 3.4, modell: 'keiler', skala: 1.12, farbe: [0.52, 0.56, 0.4] },
    moorkroete: { leben: 0.62, schaden: 0.75, tempo: 1.6, sicht: 5.2, reich: 0.42, radius: 0.24, pause: 1.15, stoff: 'fell', masse: 0.7, rudel: true, modell: 'kroete', skala: 0.42, zielR: 0.2, laut: 'quak' },
    kroetenkoenig: { leben: 5.6, schaden: 1.2, tempo: 1.0, sicht: 6.8, reich: 0.78, radius: 0.78, pause: 1.7, stoff: 'fell', masse: 7.5, sturm: 3.3, boss: true, modell: 'kroete', skala: 1.15, zielR: 0.6, laut: 'quakTief' },
    // Insel 7: Die Piratenbucht – Piraten-Wichte (Kopftuch, Augenklappe, Ringelhemd, Säbel), Kokos-Werfer, Strandkrabben (stürmen), ein Trupp Rotkrabben, Endgegner Käpt’n Knack (Riesenkrabbe mit Dreispitz)
    piratenwicht: { leben: 1.15, schaden: 1.1, tempo: 1.0, sicht: 4.3, reich: 0.5, radius: 0.25, pause: 1.2, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'pirat' },
    kokoswerfer: { leben: 0.95, schaden: 1.0, tempo: 0.95, sicht: 6.5, reich: 0.5, radius: 0.25, pause: 2.3, stoff: 'stroh', masse: 0.8, wicht: true, hut: 'pirat', werfer: { weit: 5.3, nah: 2.2 }, korb: 'kokos' },
    strandkrabbe: { leben: 1.3, schaden: 1.2, tempo: 1.25, sicht: 4.8, reich: 0.62, radius: 0.42, pause: 1.4, stoff: 'fell', masse: 1.6, sturm: 3.6, modell: 'krabbe', skala: 0.62, farbe: [0.2, 2.6, 1.4], zielR: 0.34, laut: 'klack' },
    rotkrabbe: { leben: 0.6, schaden: 0.75, tempo: 1.7, sicht: 5.2, reich: 0.42, radius: 0.25, pause: 1.1, stoff: 'fell', masse: 0.6, rudel: true, modell: 'krabbe', skala: 0.36, farbe: [1.3, 1.15, 1.0], zielR: 0.2, laut: 'klack' },
    kaeptnKnack: { leben: 5.8, schaden: 1.22, tempo: 1.0, sicht: 6.8, reich: 0.95, radius: 0.86, pause: 1.65, stoff: 'fell', masse: 8, sturm: 3.4, boss: true, modell: 'krabbe', skala: 1.25, zielR: 0.62, laut: 'klackTief' }
  };
  KK.GEGNER_ARTEN = ARTEN;

  function Gegner(szene, art, x, z, staerke, opts) {
    T = window.THREE; this.opts = opts || {};
    var A = this.A = ARTEN[art], self = this;
    this.art = art; this.staerke = staerke; this.boss = !!A.boss;
    this.lebenMax = Math.round((6 + 6 * staerke) * A.leben); this.leben = this.lebenMax;
    this.schlagWert = Math.round((1 + 1.4 * staerke) * A.schaden);
    this.heim = new T.Vector3(x, 0, z); this.radius = A.radius;
    this.gruppe = new T.Group(); this.gruppe.position.set(x, 0, z); szene.add(this.gruppe);
    this.gruppe.rotation.y = Math.random() * 6.283;
    this.zustand = 'ruhe'; this.zT = 1 + Math.random() * 2; this.ph = Math.random() * 6; this.angriffT = 0; this.sturmCD = 2 + Math.random() * 2;
    this.wanderZiel = null; this.kv = new T.Vector3(); this.zuck = 0; this.zuckS = 1; this.blitz = 0; this.totT = -1; this.tempoJetzt = 0;
    this.erscheinT = 1;   // 0..1: wächst aus dem Boden / steht auf
    if (art === 'strohwicht' || A.wicht) {
      var gr = 0.8 + Math.min(0.35, staerke * 0.035) * (A.wicht ? 0.6 : 1);
      this.gr = gr;
      this.puppe = new KK.Puppe(this.gruppe, 0, 0, gr); this.puppe.gruppe.rotation.y = 0; this.puppe.zeigen(1e9);
      var M = mats();
      // Arme hängen herunter (nie ein Querholz, das beim Wackeln oder Umfallen wie ein erhobener Arm wirkt):
      // Querholz und Strohbündel der Übungspuppe weg, stattdessen zwei hängende, strohgestopfte Ärmel
      var weg_ = [];
      this.puppe.wackel.children.forEach(function (o) { if (o.isMesh && !o.isInstancedMesh && Math.abs(o.position.y - 0.7) < 0.001) weg_.push(o); });
      weg_.forEach(function (o) { o.parent.remove(o); });
      this.puppe.wackel.children.forEach(function (o) {   // Halme an den Armenden (80–129) verschwinden mit
        if (!o.isInstancedMesh) return;
        var nul = new T.Matrix4().makeScale(0, 0, 0); for (var i = 80; i < 130 && i < o.count; i++) o.setMatrixAt(i, nul); o.instanceMatrix.needsUpdate = true;
      });
      var PM = this.puppe.wackel.children[1] ? this.puppe.wackel.children[1].material : M.hut;   // Strohleib-Material
      [-1, 1].forEach(function (s) {
        var aermel = new T.Mesh(new T.CylinderGeometry(0.036, 0.05, 0.3, 12, 3), PM.vertexColors ? M.hut : PM);
        aermel.position.set(s * 0.155, 0.61, 0.01); aermel.rotation.z = s * 0.12; aermel.castShadow = true; aermel.userData.aermel = true; self.puppe.wackel.add(aermel);
        var buesch = new T.Mesh(new T.ConeGeometry(0.05, 0.1, 10, 1, true), M.hut);   // Strohbüschel als Hand, hängt nach unten
        buesch.position.set(s * 0.175, 0.42, 0.012); buesch.rotation.z = Math.PI + s * 0.12; buesch.castShadow = true; self.puppe.wackel.add(buesch);
      });
      var hut = new T.Group(); hut.position.set(0, 0.985, -0.005);
      if (A.hut === 'pilz') {   // Pilzwicht: breiter Fliegenpilz-Hut (rot, weiße Tupfen) + moosgrünes Halstuch
        var kg = new T.SphereGeometry(0.2, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); kg.scale(1, 0.55, 1);
        var kpa = kg.attributes.position, kcol = [];
        for (var ki = 0; ki < kpa.count; ki++) {
          var kx = kpa.getX(ki), ky = kpa.getY(ki), kz = kpa.getZ(ki), tupf = KK.WELT ? KK.WELT.hash2(Math.floor(kx * 26 + 40), Math.floor(kz * 26 + 40) + Math.floor(ky * 20)) > 0.74 : false;
          kcol.push(tupf ? 0.92 : 0.6, tupf ? 0.9 : 0.05, tupf ? 0.82 : 0.03);
        }
        kg.setAttribute('color', new T.Float32BufferAttribute(kcol, 3));
        var kappe = new T.Mesh(kg, M.pilzHut || (M.pilzHut = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.5 }))); kappe.castShadow = true; hut.add(kappe);
        var unter = new T.Mesh(new T.CircleGeometry(0.2, 26), M.pilzUnter || (M.pilzUnter = new T.MeshStandardMaterial({ color: 0xe6dcc0, roughness: 0.8, side: T.DoubleSide })));
        unter.rotation.x = Math.PI / 2; unter.position.y = 0.001; hut.add(unter);
        hut.position.y = 0.95; hut.rotation.set(-0.08, 0, 0.12); this.puppe.wackel.add(hut);
        M.tuchGruen = M.tuchGruen || new T.MeshStandardMaterial({ color: 0x3e5a22, roughness: 0.85 });
        var tuch2 = new T.Mesh(new T.ConeGeometry(0.075, 0.09, 16, 1, true), M.tuchGruen); tuch2.position.set(0, 0.8, 0.04); tuch2.rotation.x = Math.PI - 0.3; this.puppe.wackel.add(tuch2);
      } else if (A.hut === 'krone') {   // Glücks-Wicht: ganz aus Gold, kleine Zackenkrone mit rotem Stein, lila Umhang-Tuch
        var gold = M.gold || (M.gold = new T.MeshStandardMaterial({ color: 0xffc640, metalness: 1, roughness: 0.24, emissive: 0x5a3200, emissiveIntensity: 0.55 }));
        this.puppe.wackel.traverse(function (o) {
          if (!o.isMesh) return;
          var alt = o.material; o.material = new T.MeshStandardMaterial({ color: 0xffd36a, metalness: 0.85, roughness: 0.32, emissive: 0x4a2a00, emissiveIntensity: 0.5, vertexColors: !!alt.vertexColors });
        });
        var ring = new T.Mesh(new T.CylinderGeometry(0.1, 0.105, 0.05, 24, 1, true), gold); ring.position.y = 0.025; hut.add(ring);
        for (var zi = 0; zi < 6; zi++) {
          var za = zi / 6 * Math.PI * 2, zk = new T.Mesh(new T.ConeGeometry(0.022, 0.06, 6), gold);
          zk.position.set(Math.cos(za) * 0.1, 0.075, Math.sin(za) * 0.1); hut.add(zk);
        }
        var stein = new T.Mesh(new T.SphereGeometry(0.018, 12, 8), new T.MeshPhysicalMaterial({ color: 0xd0102a, roughness: 0.1, clearcoat: 1, emissive: 0x500010 })); stein.position.set(0, 0.03, 0.104); hut.add(stein);
        hut.rotation.set(-0.1, 0, 0.14); this.puppe.wackel.add(hut);
        var tuch3 = new T.Mesh(new T.ConeGeometry(0.075, 0.09, 16, 1, true), new T.MeshStandardMaterial({ color: 0x6a2a9a, roughness: 0.6 })); tuch3.position.set(0, 0.8, 0.04); tuch3.rotation.x = Math.PI - 0.3; this.puppe.wackel.add(tuch3);
        this.gold = true;
      } else if (A.hut === 'muetze') {   // Schneewicht: gestrickte Bommelmütze rot-weiß gestreift + dicker Schal; das Stroh ist bereift
        if (A.frost) this.puppe.wackel.traverse(function (o) {
          if (!o.isMesh || !o.material || o.material.userData.kkFrost) return;
          var fm = M['frost_' + o.material.uuid];
          if (!fm) {
            var alt = o.material; fm = M['frost_' + alt.uuid] = alt.clone(); fm.userData.kkFrost = true;
            fm.onBeforeCompile = alt.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(alt, 'customProgramCacheKey')) fm.customProgramCacheKey = alt.customProgramCacheKey;   // Relief bleibt
            if (fm.color) fm.color.multiply(new T.Color(0.92, 0.97, 1.08));
          }
          o.material = fm;
        });
        var mg = new T.SphereGeometry(0.115, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.55); mg.scale(1, 1.25, 1);
        var mpa = mg.attributes.position, mcol = [];
        for (var mi = 0; mi < mpa.count; mi++) { var my = mpa.getY(mi), streif = Math.floor(my * 38) % 2 === 0; mcol.push(streif ? 0.62 : 0.86, streif ? 0.05 : 0.84, streif ? 0.06 : 0.8); }
        mg.setAttribute('color', new T.Float32BufferAttribute(mcol, 3));
        M.strick = M.strick || KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'stroh', 0.002, 1.4, 0.4);
        var kappeM = new T.Mesh(mg, M.strick); kappeM.position.y = -0.01; kappeM.castShadow = true; hut.add(kappeM);
        M.strickRot = M.strickRot || KK.mitRelief(new T.MeshStandardMaterial({ color: 0xa8141c, roughness: 0.95 }), 'stroh', 0.002, 1.4, 0.4);
        var bund = new T.Mesh(new T.TorusGeometry(0.108, 0.026, 10, 28), M.strickRot); bund.rotation.x = Math.PI / 2; bund.position.y = 0.005; hut.add(bund);
        M.bommel = M.bommel || KK.mitRelief(new T.MeshStandardMaterial({ color: 0xf2eee6, roughness: 1 }), 'fell', 0.003, 0.5, 0.3);
        var bommel = new T.Mesh(new T.IcosahedronGeometry(0.045, 2), M.bommel); bommel.position.set(0.01, 0.15, -0.005); bommel.castShadow = true; hut.add(bommel);
        hut.position.y = 0.96; hut.rotation.set(-0.06, 0, 0.1); this.puppe.wackel.add(hut);
        var schal = new T.Mesh(new T.TorusGeometry(0.07, 0.03, 10, 22), M.strickRot); schal.rotation.x = Math.PI / 2 - 0.25; schal.position.set(0, 0.8, 0.01); schal.castShadow = true; this.puppe.wackel.add(schal);
        var zipfel = new T.Mesh(new T.BoxGeometry(0.05, 0.16, 0.02), M.strickRot); zipfel.position.set(0.05, 0.72, 0.075); zipfel.rotation.set(0.15, 0, 0.12); this.puppe.wackel.add(zipfel);   // Schalende hängt nach unten
      } else if (A.hut === 'mumie') {   // Mumien-Wicht: Leib, Ärmel und Kopf in alte Leinenbinden gewickelt, zwei glimmende Augen im Schlitz
        this.puppe.wackel.traverse(function (o) {   // das Stroh darunter ist staubig und ausgeblichen
          if (!o.isMesh || !o.material || o.material.userData.kkStaub) return;
          var fm = M['staub_' + o.material.uuid];
          if (!fm) {
            var alt = o.material; fm = M['staub_' + alt.uuid] = alt.clone(); fm.userData.kkStaub = true;
            fm.onBeforeCompile = alt.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(alt, 'customProgramCacheKey')) fm.customProgramCacheKey = alt.customProgramCacheKey;
            if (fm.color) fm.color.multiply(new T.Color(1.08, 1.0, 0.86));
          }
          o.material = fm;
        });
        M.binde = M.binde || KK.mitRelief(new T.MeshStandardMaterial({ color: 0xcfc1a2, roughness: 0.95, side: T.DoubleSide }), 'stroh', 0.0016, 1.8, 0.4);
        M.bindeDunkel = M.bindeDunkel || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x9c8a68, roughness: 0.95, side: T.DoubleSide }), 'stroh', 0.0016, 1.8, 0.4);
        var wk = this.puppe.wackel;
        wk.children.forEach(function (o) { if (o.userData && o.userData.aermel) o.material = M.binde; });
        [[0.42, 0.22, 0], [0.5, -0.2, 1.1], [0.58, 0.24, 2.3], [0.66, -0.18, 0.4], [0.74, 0.2, 1.7], [0.82, -0.14, 2.9]].forEach(function (b, i) {   // Binden kreuz und quer um den Leib
          var r_ = 0.148 - Math.max(0, Math.abs(b[0] - 0.62) - 0.12) * 0.45, ring = new T.Mesh(new T.CylinderGeometry(r_, r_, 0.04, 26, 1, true), i % 2 ? M.bindeDunkel : M.binde);
          ring.position.set(0, b[0], 0); ring.rotation.set(0, b[2], b[1]); ring.scale.set(1, 1, 0.86); ring.castShadow = true; wk.add(ring);
        });
        [[0.875, 0.16], [0.905, -0.1], [0.985, -0.22], [1.0, 0.18]].forEach(function (b, i) {   // Kopfbinden, frei bleibt nur ein Schlitz für die Augen
          var ring = new T.Mesh(new T.CylinderGeometry(0.1, 0.1, 0.03, 22, 1, true), i % 2 ? M.binde : M.bindeDunkel);
          ring.position.set(0, b[0], 0); ring.rotation.set(b[1], 0, b[1] * 0.4); ring.scale.set(1, 1, 0.93); ring.castShadow = true; wk.add(ring);
        });
        var haube = new T.Mesh(new T.SphereGeometry(0.1, 18, 8, 0, Math.PI * 2, 0, Math.PI * 0.32), M.binde); haube.position.set(0, 0.93, 0); haube.scale.set(1, 1.12, 0.94); wk.add(haube);
        M.mumAuge = M.mumAuge || new T.MeshStandardMaterial({ color: 0x3a1a00, emissive: 0xffa030, emissiveIntensity: 1.5 });
        [-1, 1].forEach(function (s) { var au = new T.Mesh(new T.SphereGeometry(0.013, 10, 8), M.mumAuge); au.position.set(s * 0.034, 0.945, 0.083); au.scale.set(1.3, 0.7, 0.6); wk.add(au); });
        var lose = new T.Mesh(new T.BoxGeometry(0.035, 0.24, 0.004), M.binde); lose.position.set(0.09, 0.36, 0.1); lose.rotation.set(0.12, 0.3, 0.18); lose.castShadow = true; wk.add(lose);   // lose Binde hängt herunter
        var lose2 = new T.Mesh(new T.BoxGeometry(0.03, 0.2, 0.004), M.bindeDunkel); lose2.position.set(-0.03, 0.8, -0.1); lose2.rotation.set(-0.25, 0.2, -0.1); wk.add(lose2);
      } else if (A.hut === 'asche') {   // Asche-Wicht: angekohltes Stroh, rußiger Topfhelm aus Eisen, Lederschürze, Glutaugen, hier und da glimmt es
        var wa = this.puppe.wackel;
        wa.traverse(function (o) {
          if (!o.isMesh || !o.material || o.material.userData.kkRuss) return;
          var fm = M['russ_' + o.material.uuid];
          if (!fm) {
            var alt = o.material; fm = M['russ_' + alt.uuid] = alt.clone(); fm.userData.kkRuss = true;
            fm.onBeforeCompile = alt.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(alt, 'customProgramCacheKey')) fm.customProgramCacheKey = alt.customProgramCacheKey;
            if (fm.color) fm.color.multiply(new T.Color(0.5, 0.44, 0.4));
          }
          o.material = fm;
        });
        M.eisenHelm = M.eisenHelm || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3a3634, metalness: 0.75, roughness: 0.55 }), 'eisen', 0.003, 0.5, 0.5);
        var topf = new T.Mesh(new T.SphereGeometry(0.115, 22, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), M.eisenHelm); topf.scale.set(1, 0.9, 1); topf.castShadow = true; hut.add(topf);
        var rand_ = new T.Mesh(new T.TorusGeometry(0.112, 0.014, 8, 26), M.eisenHelm); rand_.rotation.x = Math.PI / 2; rand_.position.y = 0.004; hut.add(rand_);
        var nieten = new T.Mesh(new T.BoxGeometry(0.018, 0.1, 0.02), M.eisenHelm); nieten.position.set(0, 0.07, 0.1); nieten.rotation.x = -0.5; hut.add(nieten);   // Nasenschutz-Steg vorn
        hut.position.y = 0.96; hut.rotation.set(-0.05, 0, 0.08); wa.add(hut);
        M.leder = M.leder || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x4a2c18, roughness: 0.85, side: T.DoubleSide }), 'leder', 0.002, 0.6, 0.3);
        var schuerze = new T.Mesh(new T.CylinderGeometry(0.15, 0.175, 0.36, 18, 1, true, -1.0, 2.0), M.leder); schuerze.position.set(0, 0.55, 0.012); schuerze.castShadow = true; wa.add(schuerze);   // Lederschürze vorn
        M.glutAuge = M.glutAuge || new T.MeshStandardMaterial({ color: 0x3a0800, emissive: 0xff5a14, emissiveIntensity: 2.2 });
        [-1, 1].forEach(function (s) { var au = new T.Mesh(new T.SphereGeometry(0.014, 10, 8), M.glutAuge); au.position.set(s * 0.034, 0.91, 0.088); au.scale.set(1.2, 0.8, 0.6); wa.add(au); });
        [[0.09, 0.72, 0.1], [-0.11, 0.62, 0.09], [0.05, 0.42, -0.12], [-0.07, 0.8, -0.1]].forEach(function (p) { var gl = new T.Mesh(new T.IcosahedronGeometry(0.014, 0), M.glutAuge); gl.position.set(p[0], p[1], p[2]); wa.add(gl); });   // glimmende Stellen im Stroh
      } else if (A.hut === 'moor') {   // Moorwicht: nasses, dunkles Stroh, Krone aus Schilfhalmen, Moos hängt in Zotteln herab, Augen glimmen grün wie Irrlichter
        var wm_ = this.puppe.wackel;
        wm_.traverse(function (o) {
          if (!o.isMesh || !o.material || o.material.userData.kkNass) return;
          var fm = M['nass_' + o.material.uuid];
          if (!fm) {
            var alt = o.material; fm = M['nass_' + alt.uuid] = alt.clone(); fm.userData.kkNass = true;
            fm.onBeforeCompile = alt.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(alt, 'customProgramCacheKey')) fm.customProgramCacheKey = alt.customProgramCacheKey;
            if (fm.color) fm.color.multiply(new T.Color(0.5, 0.56, 0.4));
            if (fm.roughness !== undefined) fm.roughness = Math.min(fm.roughness, 0.55);   // nass: etwas glänzend
          }
          o.material = fm;
        });
        M.schilf = M.schilf || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x7a7a3a, roughness: 0.8, side: T.DoubleSide }), 'stroh', 0.0015, 1.6, 0.4);
        M.moos = M.moos || KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3a5222, roughness: 0.95, side: T.DoubleSide }), 'fell', 0.003, 0.8, 0.35);
        var halmG = new T.ConeGeometry(0.008, 0.22, 4); halmG.translate(0, 0.11, 0);
        for (var hi2 = 0; hi2 < 11; hi2++) {   // Schilfkrone: Halme stehen schräg nach außen (nie nach oben gereckt wie Arme – nur kurze Halme)
          var ha = hi2 / 11 * 6.283, hl = new T.Mesh(halmG, M.schilf), hs = 0.75 + 0.5 * ((hi2 * 37) % 11) / 11;
          hl.position.set(Math.cos(ha) * 0.07, 0, Math.sin(ha) * 0.07); hl.rotation.set(Math.sin(ha) * 0.45, 0, -Math.cos(ha) * 0.45); hl.scale.set(1, hs, 1); hl.castShadow = true; hut.add(hl);
        }
        var bund2 = new T.Mesh(new T.TorusGeometry(0.085, 0.022, 8, 22), M.moos); bund2.rotation.x = Math.PI / 2; hut.add(bund2);
        hut.position.y = 0.95; hut.rotation.set(-0.05, 0, 0.1); wm_.add(hut);
        [[0.1, 0.78, 0.07, 0.2], [-0.12, 0.74, 0.05, 0.16], [0.02, 0.84, 0.11, 0.12], [-0.06, 0.7, -0.11, 0.2], [0.12, 0.66, -0.06, 0.14]].forEach(function (p, i) {   // Moos-Zotteln hängen herab
          var z_ = new T.Mesh(new T.ConeGeometry(0.035, p[3], 6, 1, true), M.moos); z_.position.set(p[0], p[1] - p[3] / 2, p[2]); z_.rotation.set(Math.PI + 0.1 * (i % 2 ? 1 : -1), i, 0); z_.castShadow = true; wm_.add(z_);
        });
        M.irrAuge = M.irrAuge || new T.MeshStandardMaterial({ color: 0x0a2a10, emissive: 0x7aff8a, emissiveIntensity: 2.0 });
        [-1, 1].forEach(function (s) { var au = new T.Mesh(new T.SphereGeometry(0.013, 10, 8), M.irrAuge); au.position.set(s * 0.034, 0.91, 0.088); au.scale.set(1.2, 0.85, 0.6); wm_.add(au); });
        M.linse = M.linse || new T.MeshStandardMaterial({ color: 0x6a9a2a, roughness: 0.6 });
        [[0.08, 0.5, 0.12], [-0.1, 0.58, 0.11], [0.12, 0.44, -0.05], [-0.04, 0.38, 0.14]].forEach(function (p) { var l_ = new T.Mesh(new T.CircleGeometry(0.012, 6), M.linse); l_.position.set(p[0], p[1], p[2]); l_.lookAt(p[0] * 3, p[1], p[2] * 3); wm_.add(l_); });   // Entengrütze klebt am Stroh
      } else if (A.hut === 'pirat') {   // Piraten-Wicht: rotes Kopftuch mit weißen Tupfen (Knoten hinten, Zipfel hängen herab), Augenklappe, Ringelhemd blau-weiß; das Stroh ist von Sonne und Salz ausgeblichen
        var wpi = this.puppe.wackel;
        wpi.traverse(function (o) {
          if (!o.isMesh || !o.material || o.material.userData.kkSalz) return;
          var fm = M['salz_' + o.material.uuid];
          if (!fm) {
            var alt = o.material; fm = M['salz_' + alt.uuid] = alt.clone(); fm.userData.kkSalz = true;
            fm.onBeforeCompile = alt.onBeforeCompile; if (Object.prototype.hasOwnProperty.call(alt, 'customProgramCacheKey')) fm.customProgramCacheKey = alt.customProgramCacheKey;
            if (fm.color) fm.color.multiply(new T.Color(1.12, 1.05, 0.9));
          }
          o.material = fm;
        });
        if (!M.tuchPiratG) {
          var tg = new T.SphereGeometry(0.113, 26, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), tpa = tg.attributes.position, tcol = [];
          for (var ti = 0; ti < tpa.count; ti++) { var tw = Math.atan2(tpa.getZ(ti), tpa.getX(ti)), ty = tpa.getY(ti), tupf = Math.sin(tw * 9) * Math.sin(ty * 75 + (Math.floor(tw * 9 / Math.PI) % 2) * 1.6) > 0.72; tcol.push(tupf ? 0.82 : 0.5, tupf ? 0.8 : 0.025, tupf ? 0.74 : 0.025); }
          tg.setAttribute('color', new T.Float32BufferAttribute(tcol, 3)); tg.scale(1, 1.02, 1.02); M.tuchPiratG = tg;
          var rg = new T.CylinderGeometry(0.152, 0.17, 0.3, 22, 10, true), rpa = rg.attributes.position, rcol = [];
          for (var ri2 = 0; ri2 < rpa.count; ri2++) { var streifen = Math.floor((rpa.getY(ri2) + 0.15) / 0.3 * 7 + 0.001) % 2 === 0; rcol.push(streifen ? 0.025 : 0.78, streifen ? 0.06 : 0.78, streifen ? 0.26 : 0.72); }
          rg.setAttribute('color', new T.Float32BufferAttribute(rcol, 3)); M.ringelG = rg;
          M.tuchPirat = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 'stroh', 0.0015, 1.6, 0.4);
          M.tuchRot = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8c0a0a, roughness: 0.85, side: T.DoubleSide }), 'stroh', 0.0015, 1.6, 0.4);
          M.klappe = new T.MeshStandardMaterial({ color: 0x0c0a08, roughness: 0.6, side: T.DoubleSide });
        }
        var tuchK = new T.Mesh(M.tuchPiratG, M.tuchPirat); tuchK.castShadow = true; hut.add(tuchK);
        var knoten = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), M.tuchRot); knoten.position.set(0, 0.025, -0.108); hut.add(knoten);
        [[-0.025, 0.25], [0.03, -0.2]].forEach(function (z_) { var zip = new T.Mesh(new T.ConeGeometry(0.022, 0.13, 6), M.tuchRot); zip.position.set(z_[0], -0.035, -0.12); zip.rotation.set(Math.PI - 0.25, 0, z_[1]); zip.castShadow = true; hut.add(zip); });   // Zipfel hängen nach unten
        hut.position.y = 0.925; hut.rotation.set(-0.08, 0, 0.12); wpi.add(hut);
        var hemd = new T.Mesh(M.ringelG, M.tuchPirat); hemd.position.set(0, 0.6, 0.004); hemd.scale.set(1, 1, 0.9); hemd.castShadow = true; wpi.add(hemd);
        var klappe = new T.Mesh(new T.CircleGeometry(0.024, 14), M.klappe); klappe.position.set(0.035, 0.912, 0.093); klappe.rotation.y = 0.2; wpi.add(klappe);
        var band = new T.Mesh(new T.TorusGeometry(0.104, 0.004, 4, 28), M.klappe); band.position.set(0, 0.925, 0); band.rotation.set(Math.PI / 2 + 0.28, 0.25, 0); wpi.add(band);
        M.ohrring = M.ohrring || new T.MeshStandardMaterial({ color: 0xe8b028, metalness: 0.9, roughness: 0.25, emissive: 0x3a2200, emissiveIntensity: 0.4 });
        var ring_ = new T.Mesh(new T.TorusGeometry(0.016, 0.004, 6, 14), M.ohrring); ring_.position.set(-0.1, 0.87, 0.02); ring_.rotation.y = Math.PI / 2; wpi.add(ring_);   // goldener Ohrring
      } else {
      // ausgefranster Strohhut + rotes Halstuch: lebendige Vogelscheuche statt Übungspuppe
      var krempe = new T.Mesh(new T.CylinderGeometry(0.17, 0.185, 0.018, 28, 1), M.hut); krempe.castShadow = true; hut.add(krempe);
      var kp = new T.Mesh(new T.CylinderGeometry(0.06, 0.095, 0.1, 22, 1), M.hut); kp.position.y = 0.055; kp.castShadow = true; hut.add(kp);
      var bd = new T.Mesh(new T.CylinderGeometry(0.097, 0.097, 0.022, 22, 1, true), M.band); bd.position.y = 0.02; hut.add(bd);
      hut.rotation.set(-0.12, 0, 0.18); this.puppe.wackel.add(hut);
      var tuch = new T.Mesh(new T.ConeGeometry(0.075, 0.09, 16, 1, true), M.band); tuch.position.set(0, 0.8, 0.04); tuch.rotation.x = Math.PI - 0.3; this.puppe.wackel.add(tuch);
      }
      if (A.korb) {   // Werfer: Weidenkorb auf dem Rücken, oben schauen Rüben bzw. Tannenzapfen heraus
        var korbM = M.korb || (M.korb = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a6a3a, roughness: 0.9 }), 'stroh', 0.003, 0.8, 0.5));
        var korb = new T.Mesh(new T.CylinderGeometry(0.11, 0.085, 0.22, 14, 1, true), korbM); korb.position.set(0, 0.68, -0.15); korb.rotation.x = -0.18; korb.castShadow = true;
        var boden_ = new T.Mesh(new T.CircleGeometry(0.085, 14), korbM); boden_.rotation.x = Math.PI / 2; boden_.position.y = -0.11; korb.add(boden_);
        var inhaltM = A.korb === 'ruebe' ? (M.ruebeK || (M.ruebeK = new T.MeshStandardMaterial({ color: 0xc83a5a, roughness: 0.55 })))
          : A.korb === 'schneeball' ? (M.schneeK || (M.schneeK = new T.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.9, emissive: 0x1a2430, emissiveIntensity: 0.3 })))
          : A.korb === 'krug' ? (M.krugK || (M.krugK = new T.MeshStandardMaterial({ color: 0xa8582c, roughness: 0.75 })))
          : A.korb === 'glut' ? (M.glutK || (M.glutK = new T.MeshStandardMaterial({ color: 0x2a0a02, emissive: 0xff5a10, emissiveIntensity: 1.6, roughness: 0.7 })))
          : A.korb === 'schlamm' ? (M.schlammK || (M.schlammK = new T.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.3 })))
          : A.korb === 'kokos' ? (M.kokosK || (M.kokosK = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5a3a1e, roughness: 0.95 }), 'fell', 0.003, 1.2, 0.35)))
          : (M.zapfenK || (M.zapfenK = new T.MeshStandardMaterial({ color: 0x6a4222, roughness: 0.85 })));
        for (var ri = 0; ri < 4; ri++) {
          var ra = ri / 4 * 6.283 + 0.4, rb = new T.Mesh(A.korb === 'ruebe' || A.korb === 'kokos' ? new T.SphereGeometry(A.korb === 'kokos' ? 0.05 : 0.045, 10, 8) : (A.korb === 'schneeball' || A.korb === 'schlamm' ? new T.IcosahedronGeometry(0.045, 1) : A.korb === 'glut' ? new T.DodecahedronGeometry(0.042, 0) : (A.korb === 'krug' ? new T.CylinderGeometry(0.026, 0.04, 0.1, 9) : new T.ConeGeometry(0.035, 0.09, 8))), inhaltM);
          rb.position.set(Math.cos(ra) * 0.05, 0.12, Math.sin(ra) * 0.05); rb.rotation.set(Math.sin(ra) * 0.4, 0, Math.cos(ra) * 0.4); korb.add(rb);
          if (A.korb === 'ruebe') { var blatt = new T.Mesh(new T.ConeGeometry(0.014, 0.08, 5), M.tuchGruen || (M.tuchGruen = new T.MeshStandardMaterial({ color: 0x3e5a22, roughness: 0.85 }))); blatt.position.set(rb.position.x, 0.19, rb.position.z); korb.add(blatt); }
        }
        this.puppe.wackel.add(korb);
      }
      // rostige Mistgabel in der hängenden Hand: damit piekst er (zeigt nach vorn und leicht nach unten, nie nach oben)
      if (!A.flieht && !A.werfer) {
      var gabel = new T.Group(); gabel.position.set(-0.18, 0.46, 0.03); gabel.rotation.x = 0.12;
      if (A.hut === 'pirat') {   // Piraten: Säbel statt Mistgabel – Griff in der Hand, Messing-Korb, Klinge nach vorn und leicht nach unten gebogen
        M.saebel = M.saebel || new T.MeshStandardMaterial({ color: 0xb4b8be, metalness: 0.9, roughness: 0.3 });
        M.messing = M.messing || new T.MeshStandardMaterial({ color: 0xc8963a, metalness: 0.85, roughness: 0.35 });
        if (!M.klingeG) {
          var kgeo = new T.BoxGeometry(0.03, 0.005, 0.4, 1, 1, 10), kpa2 = kgeo.attributes.position; kgeo.translate(0, 0, 0.2);
          for (var kv = 0; kv < kpa2.count; kv++) { var kz2 = kpa2.getZ(kv) / 0.4; kpa2.setX(kv, kpa2.getX(kv) * (1 - 0.55 * kz2 * kz2) + 0.012 * kz2 * kz2); kpa2.setY(kv, kpa2.getY(kv) - 0.06 * kz2 * kz2); }
          kgeo.computeVertexNormals(); M.klingeG = kgeo;
        }
        var griff = new T.Mesh(new T.CylinderGeometry(0.013, 0.013, 0.11, 8), this.puppe.wackel.children[0].material); griff.rotation.x = Math.PI / 2; griff.castShadow = true; gabel.add(griff);
        var korbS = new T.Mesh(new T.SphereGeometry(0.036, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.messing); korbS.rotation.x = Math.PI / 2; korbS.position.z = 0.055; gabel.add(korbS);
        var klinge = new T.Mesh(M.klingeG, M.saebel); klinge.position.z = 0.06; klinge.castShadow = true; gabel.add(klinge);
      } else {
      var stiel = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.62, 8), this.puppe.wackel.children[0].material); stiel.rotation.x = Math.PI / 2; stiel.position.z = 0.12; stiel.castShadow = true; gabel.add(stiel);
      [-0.03, 0, 0.03].forEach(function (dx) { var z_ = new T.Mesh(new T.ConeGeometry(0.006, 0.15, 6), M.gabel); z_.rotation.x = Math.PI / 2; z_.position.set(dx, 0, 0.5); z_.castShadow = true; gabel.add(z_); });
      var quer = new T.Mesh(new T.BoxGeometry(0.075, 0.012, 0.012), M.gabel); quer.position.z = 0.43; gabel.add(quer);
      }
      this.puppe.wackel.add(gabel); this.gabel = gabel;
      }
      this.mitteY = 0.62 * gr;
      this.ziel = { p: new T.Vector3(x, this.mitteY, z), r: 0.17 * gr, halb: [0.3 * gr, 0.3 * gr], aktiv: true, stoff: 'stroh' };
    } else {
      // eigene Modelle aus dem Code (nicht aus Blender): Magmawurm ohne Beine (kette-wurm.js), Kröten (kette-kroete.js)
      this.eigenM = A.modell === 'wurm' ? KK.WURM : (A.modell === 'kroete' ? KK.KROETE : (A.modell === 'krabbe' ? KK.KRABBE : null)) || null;
      this.wurm = A.modell === 'wurm' && !!this.eigenM;
      this.modell = this.eigenM ? this.eigenM.bauen(T, A) : tierModell(A.modell || art, art, A);
      if (this.modell.bodenGlut) this.gruppe.add(this.modell.bodenGlut);
      var skala = A.skala || 1;
      if (skala !== 1) { this.skalaG = new T.Group(); this.skalaG.scale.setScalar(skala); this.skalaG.add(this.modell.wurzel); this.gruppe.add(this.skalaG); }
      else this.gruppe.add(this.modell.wurzel);
      var mk = this.modell.marken.mitte;
      this.mitteY = mk[1];
      var rr = (A.zielR || (art === 'stier' ? 0.5 : 0.27)) * skala;
      this.ziel = { p: new T.Vector3(x, mk[1], z), r: rr, halb: [rr * 0.6, rr * 0.6], aktiv: true, stoff: 'fell' };
      this.beine = this.eigenM ? [] : ['beinVL', 'beinHR', 'beinVR', 'beinHL'].map(function (n) { return self.modell.teile[n]; });
    }
    this.ziel.gegner = this;
    this.ziel.treffer = function (richtung, staerke_, wo) { if (self.opts.getroffen && self.lebt()) self.opts.getroffen(self, staerke_, richtung, wo); };
  }

  Gegner.prototype.lebt = function () { return this.zustand !== 'tot' && this.zustand !== 'weg'; };
  /* Endgegner: aufbäumen und stampfen (dauer = Zeit zum Ausweichen) */
  Gegner.prototype.stampfen = function (dauer) {
    if (!this.lebt() || this.zustand === 'sturm' || this.zustand === 'sturmVor' || this.zustand === 'stampf' || this.zustand === 'spezial' || this.erscheinT < 1) return false;
    this.zustand = 'stampf'; this.zT = this.stampfDauer = dauer || 1; return true;
  };
  /* Endgegner: eigener Spezial-Angriff (Eber wühlt + schleudert Schlamm, Eisbär haut die Tatzen in den Boden, Löwe springt).
     Das Spiel führt Regie über opts.spezialTick(g, dt, f) – f läuft von 0 bis 1; hier nur Zeit, Blickrichtung und Haltung. */
  Gegner.prototype.spezial = function (art, dauer) {
    if (!this.lebt() || this.erscheinT < 1 || ['sturm', 'sturmVor', 'stampf', 'spezial', 'angriff'].indexOf(this.zustand) >= 0) return false;
    this.zustand = 'spezial'; this.spezArt = art; this.zT = this.spezDauer = dauer; this.spezR = undefined; this.hubY = 0; return true;
  };

  /* Schaden nehmen: zuckt weg, wird ein Stück zurückgestoßen, bei 0 fällt er um */
  Gegner.prototype.schaden = function (menge, richtung, wucht) {
    if (!this.lebt()) return false;
    this.leben = Math.max(0, this.leben - menge); this.blitz = 1;
    var w = (wucht || 1) / this.A.masse;
    if (richtung) { this.kv.x += richtung.x * 1.6 * w; this.kv.z += richtung.z * 1.6 * w; }
    this.zuck = 1; this.zuckS = Math.random() < 0.5 ? -1 : 1;
    if (this.puppe && richtung) {
      var inv = new T.Quaternion().copy(this.gruppe.quaternion).invert();
      this.puppe.ziel.treffer(richtung.clone().applyQuaternion(inv), Math.min(1.5, 0.5 + w * 0.6), null);
    }
    if (this.zustand === 'ruhe' || this.zustand === 'wandern') { this.zustand = 'jagen'; }
    if (this.leben <= 0) { this.zustand = 'tot'; this.totT = 0; this.ziel.aktiv = false; this.fallS = this.zuckS; return true; }
    return false;
  };

  /* nach dem Verschwinden an seinem Platz neu erscheinen (Strohwicht wächst aus dem Boden, Tiere stehen aus dem Staub auf) */
  Gegner.prototype.wiederkommen = function (staerke) {
    if (staerke) { this.staerke = staerke; this.lebenMax = Math.round((6 + 6 * staerke) * this.A.leben); this.schlagWert = Math.round((1 + 1.4 * staerke) * this.A.schaden); }
    this.leben = this.lebenMax; this.zustand = 'ruhe'; this.zT = 1.5; this.totT = -1; this.erscheinT = 0; this.kv.set(0, 0, 0);
    this.gruppe.position.copy(this.heim); this.gruppe.visible = true; this.ziel.aktiv = true;
    if (this.puppe) { this.puppe.hoch = 0; this.puppe.zeigen(1e9); this.puppe.wackel.rotation.set(0, 0, 0); }
    if (this.modell) { this.modell.koerper.rotation.set(0, 0, 0); this.modell.koerper.position.set(0, 0, 0); this.modell.wurzel.scale.setScalar(1); }
  };

  function winkelNach(von, nach) { var d = nach - von; return Math.atan2(Math.sin(d), Math.cos(d)); }

  Gegner.prototype.tick = function (dt, u) {
    var g = this.gruppe, p = g.position, A = this.A, self = this;
    if (this.zustand === 'weg') return;
    this.blitz = Math.max(0, this.blitz - dt * 4); this.zuck = Math.max(0, this.zuck - dt * 3.5);
    this.erscheinT = Math.min(1, this.erscheinT + dt / 0.9);
    var dx = u.held.x - p.x, dz = u.held.z - p.z, dist = Math.sqrt(dx * dx + dz * dz), randAbst = dist - this.radius - (u.heldR || 0.4);
    var will = 0, wR = g.rotation.y, tempo = A.tempo;   // will = gewünschtes Tempo (0..1), wR = Blickrichtung
    if (this.zustand === 'tot') { this.sterbenTick(dt); return; }
    this.angriffT = Math.max(0, this.angriffT - dt); this.sturmCD = Math.max(0, this.sturmCD - dt);
    var heimAbst = Math.hypot(p.x - this.heim.x, p.z - this.heim.z);
    if (this.erscheinT < 1) { will = 0; }
    else if (this.zustand === 'wurf') {   // Werfer: lehnt sich zurück, dann schnellt er nach vorn und wirft
      this.zT -= dt; wR = Math.atan2(dx, dz);
      if (!this.traf && this.zT < 0.22) { this.traf = true; if (this.opts.wirft && u.heldLebt) this.opts.wirft(this); }
      if (this.zT <= 0) { this.zustand = 'jagen'; this.angriffT = A.pause * (0.8 + Math.random() * 0.4); }
    } else if (this.zustand === 'stampf') {   // Endgegner bäumt sich auf und kracht mit den Vorderhufen herunter: Druckwelle
      this.zT -= dt; wR = Math.atan2(dx, dz);
      if (this.zT <= 0) { this.zustand = 'jagen'; this.angriffT = A.pause * 0.6; if (this.opts.stampf) this.opts.stampf(this); }
    } else if (this.zustand === 'spezial') {
      this.zT -= dt; wR = this.spezR !== undefined ? this.spezR : Math.atan2(dx, dz);
      if (this.opts.spezialTick) this.opts.spezialTick(this, dt, 1 - Math.max(0, this.zT) / this.spezDauer);
      if (this.zT <= 0 && this.zustand === 'spezial') {
        this.zustand = 'jagen'; this.angriffT = A.pause * 0.5; this.hubY = 0; this.spezR = undefined;
        if (this.opts.spezialEnde) this.opts.spezialEnde(this);
      }
    } else if (this.zustand === 'sturmVor') {   // scharrt mit dem Huf, senkt den Kopf – dann geht es los
      this.zT -= dt; wR = Math.atan2(dx, dz);
      if (this.zT <= 0) { this.zustand = 'sturm'; this.zT = 1.25; this.sturmR = Math.atan2(dx, dz); this.sturmTraf = false; }
    } else if (this.zustand === 'sturm') {
      this.zT -= dt; wR = this.sturmR; will = 1; tempo = A.sturm;
      if (!this.sturmTraf && randAbst < 0.12 && u.heldLebt) {
        this.sturmTraf = true; if (this.opts.schlaegt) this.opts.schlaegt(this, Math.round(this.schlagWert * 1.5), new T.Vector3(dx, 0, dz).normalize(), 1.6);
        this.zT = Math.min(this.zT, 0.15);
      }
      if (this.zT <= 0) { this.zustand = 'jagen'; this.angriffT = A.pause; this.sturmCD = 4 + Math.random() * 2; }
    } else if (this.zustand === 'angriff') {
      this.zT -= dt; wR = Math.atan2(dx, dz);
      if (!this.traf && this.zT < 0.22) {
        this.traf = true;
        if (randAbst < A.reich + 0.15 && u.heldLebt && this.opts.schlaegt) this.opts.schlaegt(this, this.schlagWert, new T.Vector3(dx, 0, dz).normalize(), 1);
      }
      if (this.zT <= 0) { this.zustand = 'jagen'; this.angriffT = A.pause; if (A.rudel) { this.kreisT = 1.6 + Math.random() * 1.8; this.kreisS = Math.random() < 0.5 ? -1 : 1; } }
    } else if (A.werfer && u.heldLebt && dist < A.sicht && heimAbst < 9) {   // Werfer: Abstand halten, werfen; ganz nah: zurückweichen oder pieksen
      this.zustand = 'jagen'; wR = Math.atan2(dx, dz);
      if (randAbst < A.reich && this.angriffT <= 0) { this.zustand = 'angriff'; this.zT = 0.5; this.traf = false; }
      else if (dist < A.werfer.nah) { wR = Math.atan2(-dx, -dz) + Math.sin(u.zeit * 1.7 + this.heim.z) * 0.5; will = 0.75; }
      else if (dist > A.werfer.weit) will = 0.8;
      else if (this.angriffT <= 0) { this.zustand = 'wurf'; this.zT = 0.8; this.traf = false; }
    } else if (A.rudel && u.heldLebt && dist < A.sicht && heimAbst < 9) {   // Rotte: kreisen, dann einzeln vorstoßen
      this.zustand = 'jagen';
      if (this.kreisT === undefined) { this.kreisT = 0.5 + Math.random() * 2.5; this.kreisS = Math.random() < 0.5 ? -1 : 1; }
      this.kreisT -= dt; this.ausweichT = Math.max(0, (this.ausweichT || 0) - dt);
      if (this.kreisT > 0) {
        var ka = Math.atan2(p.x - u.held.x, p.z - u.held.z) + 0.75 * this.kreisS, kr_ = 2.3;
        wR = Math.atan2(u.held.x + Math.sin(ka) * kr_ - p.x, u.held.z + Math.cos(ka) * kr_ - p.z); will = 0.85;
      } else if (randAbst < A.reich) {
        wR = Math.atan2(dx, dz);
        if (this.angriffT <= 0) { this.zustand = 'angriff'; this.zT = 0.45; this.traf = false; }
      } else { wR = Math.atan2(dx, dz); will = 1; tempo = A.tempo * 1.25; }
      if (this.ausweichT > 0 && this.zustand !== 'angriff') wR += this.ausweichR;
    } else if (A.flieht) {   // Glücks-Wicht: läuft im Zickzack vor Grollo davon, an Wasser/Bäumen biegt er ab
      this.ausweichT = Math.max(0, (this.ausweichT || 0) - dt);
      if (dist < A.sicht && u.heldLebt) {
        this.zustand = 'jagen';
        wR = Math.atan2(-dx, -dz) + Math.sin(u.zeit * 2.1 + this.heim.x) * 0.55 + (this.ausweichT > 0 ? this.ausweichR : 0);
        will = dist < 2.2 ? 1 : 0.8;
      } else {
        this.zustand = 'ruhe'; this.zT -= dt;
        if (this.zT <= 0) { this.zT = 1.2 + Math.random(); this.wanderR = Math.random() * 6.283; }
        wR = this.wanderR || 0; will = 0.35;
      }
    } else if (u.heldLebt && dist < A.sicht && heimAbst < 9) {   // sieht Grollo: hinterher
      this.zustand = 'jagen'; wR = Math.atan2(dx, dz);
      if (randAbst < A.reich) {
        if (this.angriffT <= 0) { this.zustand = 'angriff'; this.zT = this.puppe ? 0.5 : 0.6; this.traf = false; }
      } else if (A.sturm && this.sturmCD <= 0 && dist > 1.5 && dist < A.sicht * 0.9) {
        this.zustand = 'sturmVor'; this.zT = this.boss ? 1.1 : 0.75; if (this.opts.staub) this.opts.staub(p, this.boss ? 0.8 : 0.45);
      } else will = 1;
    } else {   // ruhig: grasen/umherstehen, ab und zu ein paar Schritte, nie zu weit weg von daheim
      if (this.zustand === 'jagen') { this.zustand = 'wandern'; this.wanderZiel = this.heim.clone(); }
      this.zT -= dt;
      if (this.zustand === 'ruhe' && this.zT <= 0) {
        var a = Math.random() * 6.283, r = Math.random() * 2.2;
        this.wanderZiel = new T.Vector3(this.heim.x + Math.cos(a) * r, 0, this.heim.z + Math.sin(a) * r); this.zustand = 'wandern';
      }
      if (this.zustand === 'wandern' && this.wanderZiel) {
        var wx = this.wanderZiel.x - p.x, wz = this.wanderZiel.z - p.z, wl = Math.hypot(wx, wz);
        if (wl < 0.15) { this.zustand = 'ruhe'; this.zT = 2 + Math.random() * 4; }
        else { wR = Math.atan2(wx, wz); will = 0.45; }
      }
    }
    // drehen (Tiere schwerfällig, im Sturm kaum noch lenkbar), dann vorwärts
    var dreh = winkelNach(g.rotation.y, wR), drehMax = (this.zustand === 'sturm' ? 0.6 : (this.puppe ? 7 : 3.2)) * dt;
    g.rotation.y += Math.max(-drehMax, Math.min(drehMax, dreh));
    var vor = will * tempo * Math.max(0, Math.cos(dreh));
    this.tempoJetzt += (vor - this.tempoJetzt) * Math.min(1, dt * (this.zustand === 'sturm' ? 4 : 6));
    var sx = Math.sin(g.rotation.y) * this.tempoJetzt * dt, sz = Math.cos(g.rotation.y) * this.tempoJetzt * dt;
    sx += this.kv.x * dt; sz += this.kv.z * dt; this.kv.multiplyScalar(Math.max(0, 1 - dt * 6));
    // nicht in Grollo hinein und nicht ineinander
    var nx = p.x + sx, nz = p.z + sz;
    var hx = nx - u.held.x, hz = nz - u.held.z, hl = Math.hypot(hx, hz), minH = this.radius + (u.heldR || 0.4) - 0.04;
    if (hl < minH && hl > 1e-4 && !(this.hubY > 0.3)) { nx = u.held.x + hx / hl * minH; nz = u.held.z + hz / hl * minH; }
    var andere = u.andere || [];   // schlichte Schleife, Weit-Entfernte sofort aussortieren (Akku: lief vorher für jeden Gegner über alle 60)
    for (var j = 0; j < andere.length; j++) {
      var o = andere[j]; if (o === self) continue;
      var op = o.gruppe.position, ox = nx - op.x; if (ox > 3 || ox < -3) continue;
      var oz = nz - op.z; if (oz > 3 || oz < -3) continue;
      if (!o.lebt()) continue;
      var ol = Math.hypot(ox, oz), mn = self.radius + o.radius;
      if (ol < mn && ol > 1e-4) { var s = (mn - ol) * 0.5; nx += ox / ol * s; nz += oz / ol * s; }
    }
    if (!u.frei || u.frei(nx, nz, this.radius)) { p.x = nx; p.z = nz; }
    else if (this.zustand === 'sturm') this.zT = 0;   // gegen Zaun/Baum/Wasser: Sturm endet
    else if ((A.flieht || A.rudel) && !(this.ausweichT > 0)) {   // Glücks-Wicht / Frischling steckt fest: zur freieren Seite abbiegen
      var links = u.frei(p.x + Math.sin(g.rotation.y + 1.4) * 0.5, p.z + Math.cos(g.rotation.y + 1.4) * 0.5, this.radius);
      this.ausweichR = (links ? 1 : -1) * (1.3 + Math.random() * 0.6); this.ausweichT = 0.8; this.wanderR = g.rotation.y + this.ausweichR;
    }
    p.y = u.hoehe ? u.hoehe(p.x, p.z) : 0;
    this.ph += dt * (this.puppe ? 9 : (this.zustand === 'sturm' ? 15 : 9)) * Math.min(1.6, 0.15 + this.tempoJetzt * 1.3) * (A.rudel ? 1.6 : 1);   // Frischlinge trippeln schneller
    if (this.puppe) this.wichtZeigen(dt, u); else this.tierZeigen(dt, u);
  };

  Gegner.prototype.wichtZeigen = function (dt, u) {
    var pu = this.puppe, g = this.gruppe, gr = this.gr;
    pu.tick(dt);
    var lauf = Math.min(1, this.tempoJetzt * 1.6);
    var hopf = Math.abs(Math.sin(this.ph)) * 0.13 * lauf;
    var angr = this.zustand === 'angriff' ? Math.sin(Math.max(0, Math.min(1, 1 - this.zT / 0.5)) * Math.PI) : 0;
    pu.gruppe.position.y += hopf + 0.05 * angr;
    // Werfen: weit zurücklehnen, dann nach vorn schnellen (nur der ganze Körper – die Ärmel hängen immer)
    var wf = this.zustand === 'wurf' ? 1 - this.zT / 0.8 : -1, lehne = 0;
    if (wf >= 0) lehne = wf < 0.68 ? -0.38 * Math.sin(wf / 0.68 * Math.PI / 2) : -0.38 + 0.9 * Math.sin((wf - 0.68) / 0.32 * Math.PI / 2);
    // Vorbeugen beim Hüpfen, beim Pieksen nach vorn schnellen; Treffer = zur Seite zucken
    pu.gruppe.rotation.set(0.12 * lauf + 0.42 * angr + lehne, 0, this.zuck * 0.35 * this.zuckS);
    pu.gruppe.position.z = 0.16 * angr;
    if (this.gabel) this.gabel.position.z = 0.02 + 0.12 * angr;
    var e = this.erscheinT, qb = this.blitz * this.blitz * 0.12;   // Treffer: kurz gestaucht
    pu.gruppe.scale.set(gr * (1 + qb), gr * (1 - qb), gr * (1 + qb));   // die Puppe ist schon auf gr skaliert
    if (e < 1) pu.gruppe.position.y -= (1 - (1 - Math.pow(1 - e, 3))) * 1.0 * gr;
    g.updateMatrixWorld(true);
    this.ziel.p.set(0, this.mitteY, 0); pu.wackel.localToWorld(this.ziel.p.set(0, 0.62, 0));
  };

  Gegner.prototype.tierZeigen = function (dt, u) {
    if (this.eigenM) { this.eigenM.zeigen(this, dt, u); return; }
    var m = this.modell, k = m.koerper, t = m.teile, ph = this.ph, lauf = Math.min(1, this.tempoJetzt / Math.max(0.5, this.A.tempo));
    var sturm = this.zustand === 'sturm', vor = this.zustand === 'sturmVor', angr = this.zustand === 'angriff';
    var amp = (sturm ? 0.75 : 0.5) * lauf;
    for (var i = 0; i < 4; i++) { var b = this.beine[i]; if (!b) continue; b.rotation.x = Math.sin(ph + (i < 2 ? 0 : Math.PI)) * amp; }
    if (vor && t.beinVR) t.beinVR.rotation.x = -0.35 + Math.sin(u.zeit * 16) * 0.45;   // scharrt mit dem Vorderhuf
    k.position.y = Math.abs(Math.sin(ph)) * 0.018 * lauf * (this.boss ? 1.8 : 1);   // Körper wippt beim Laufen – jedes Bild neu gesetzt (sonst addiert sich das Aufbäumen auf!)
    var stoss = angr ? Math.max(0, Math.min(1, 1 - this.zT / 0.6)) : 0;
    var kopfX = Math.sin(ph * 2) * 0.05 * lauf + (vor ? 0.38 : 0) + (sturm ? 0.3 : 0) + (stoss < 0.6 ? 0.45 * stoss / 0.6 : 0.45 - 1.1 * (stoss - 0.6) / 0.4);
    if (!lauf && !vor && !angr && !sturm) kopfX += 0.32 * Math.max(0, Math.sin(u.zeit * 0.4 + this.heim.x));   // grast: Kopf zum Boden
    if (t.kopf) { t.kopf.rotation.x += (kopfX - t.kopf.rotation.x) * Math.min(1, dt * 10); t.kopf.rotation.z = this.zuck * 0.25 * this.zuckS; }
    if (t.schwanz) t.schwanz.rotation.z = Math.sin(u.zeit * 3.1 + this.heim.z) * 0.35 * (0.5 + lauf);
    // Aufbäumen (nur Endgegner beim Stampfen): langsam hoch, schnell herunter
    var sf = this.zustand === 'stampf' ? 1 - this.zT / this.stampfDauer : -1, bh = 0;
    if (sf >= 0) {
      bh = sf < 0.78 ? Math.sin(sf / 0.78 * Math.PI / 2) : 1 - (sf - 0.78) / 0.22;
      if (t.beinVL) t.beinVL.rotation.x = -0.75 * bh + Math.sin(u.zeit * 14) * 0.15 * bh;
      if (t.beinVR) t.beinVR.rotation.x = -0.75 * bh - Math.sin(u.zeit * 14) * 0.15 * bh;
      if (t.beinHL) t.beinHL.rotation.x = 0.35 * bh;
      if (t.beinHR) t.beinHR.rotation.x = 0.35 * bh;
      if (t.kopf) t.kopf.rotation.x = -0.25 * bh;
    }
    k.rotation.set(-0.04 * lauf + (vor ? 0.05 : 0) - 0.5 * bh, 0, this.zuck * 0.14 * this.zuckS);
    if (bh) { k.position.y += 0.2 * bh; k.position.z = -0.07 * bh; } else k.position.z = 0;
    if (this.zustand === 'spezial') this.spezialHaltung(1 - Math.max(0, this.zT) / this.spezDauer, u);
    var e = this.erscheinT, sk = 0.6 + 0.4 * (1 - (1 - e) * (1 - e)), qb = this.blitz * this.blitz * 0.11;   // Treffer: kurz gestaucht
    m.wurzel.position.y = -(1 - e) * (1 - e) * 0.4 + (this.hubY || 0) / (this.A.skala || 1); m.wurzel.scale.set(sk * (1 + qb), sk * (1 - qb), sk * (1 + qb));
    this.gruppe.updateMatrixWorld(true);
    this.ziel.p.set(0, this.mitteY, 0.05); k.localToWorld(this.ziel.p);
  };

  /* Haltung beim Spezial-Angriff (nur Tiere). Nie etwas, das wie ein erhobener Arm wirkt: Vorderbeine gehen nur nach vorn/unten. */
  Gegner.prototype.spezialHaltung = function (f, u) {
    var m = this.modell, k = m.koerper, t = m.teile, a = this.spezArt, s = function (x) { return Math.max(0, Math.min(1, x)); };
    if (a === 'sprung' || a === 'satz') {   // Löwe: duckt sich tief (0–0,45), fliegt mit gestreckten Beinen (0,45–0,8), federt nach der Landung ab; „satz“ = kurzer Sprung zurück
      var F0 = a === 'satz' ? 0.25 : 0.45, F1 = a === 'satz' ? 0.7 : 0.8, st = a === 'satz' ? 0.5 : 1;
      var duck = f < F0 ? Math.sin(s(f / F0) * Math.PI / 2) * st : (f < F1 ? 0 : 0.7 * st * (1 - s((f - F1) / (1 - F1))));
      var fl = f >= F0 && f < F1 ? (f - F0) / (F1 - F0) : -1, flug = fl >= 0 ? Math.sin(fl * Math.PI) * st : 0;
      k.position.y -= 0.11 * duck;
      k.rotation.x += 0.06 * duck + (fl >= 0 ? -0.32 * Math.cos(fl * Math.PI) : 0);
      if (t.kopf) t.kopf.rotation.x = 0.22 * duck - 0.12 * flug;
      if (t.beinVL) t.beinVL.rotation.x = -0.95 * flug + 0.25 * duck;
      if (t.beinVR) t.beinVR.rotation.x = -0.85 * flug + 0.25 * duck;
      if (t.beinHL) t.beinHL.rotation.x = 0.85 * flug - 0.3 * duck;
      if (t.beinHR) t.beinHR.rotation.x = 0.95 * flug - 0.3 * duck;
      if (t.schwanz) t.schwanz.rotation.z = Math.sin(u.zeit * (duck > 0.5 ? 14 : 3)) * (0.2 + 0.4 * duck);
    } else if (a === 'schlamm') {   // Eber: Kopf runter und wühlen (Vorderläufe scharren), dann Kopf mit Schwung hoch – der Schlamm fliegt
      var w = f < 0.6 ? Math.min(1, f / 0.12) : 0, hoch = f >= 0.6 && f < 0.85 ? Math.sin(s((f - 0.6) / 0.25) * Math.PI) : 0;
      k.rotation.x += 0.12 * w - 0.12 * hoch;
      k.position.y -= 0.03 * w;
      if (t.kopf) t.kopf.rotation.x = 0.55 * w + Math.sin(u.zeit * 22) * 0.12 * w - 0.5 * hoch;
      if (t.beinVL) t.beinVL.rotation.x = Math.sin(u.zeit * 17) * 0.5 * w;
      if (t.beinVR) t.beinVR.rotation.x = -Math.sin(u.zeit * 17) * 0.5 * w;
    } else if (a === 'eis') {   // Eisbär: hebt den Oberkörper ein Stück, kracht mit beiden Tatzen auf den Boden, brüllt mit gesenktem Kopf
      var auf = f < 0.36 ? Math.sin(s(f / 0.36) * Math.PI / 2) : (f < 0.45 ? 1 - (f - 0.36) / 0.09 : 0);
      var nach = f >= 0.45 ? Math.max(0, 1 - (f - 0.45) / 0.5) : 0;
      k.rotation.x += -0.3 * auf + 0.1 * nach;
      k.position.y += 0.1 * auf - 0.04 * nach;
      if (t.beinVL) t.beinVL.rotation.x = -0.5 * auf + 0.15 * nach;
      if (t.beinVR) t.beinVR.rotation.x = -0.5 * auf + 0.15 * nach;
      if (t.beinHL) t.beinHL.rotation.x = 0.2 * auf;
      if (t.beinHR) t.beinHR.rotation.x = 0.2 * auf;
      if (t.kopf) t.kopf.rotation.x = -0.15 * auf + 0.3 * nach + Math.sin(u.zeit * 30) * 0.03 * nach;
    }
  };

  /* umfallen, kurz liegen bleiben – dann puff (das Spiel macht daraus einen Braten) */
  Gegner.prototype.sterbenTick = function (dt) {
    this.totT += dt; var f = Math.min(1, this.totT / 0.45), e = f * f * (3 - 2 * f);
    if (this.puppe) {
      this.puppe.tick(dt);
      this.puppe.gruppe.rotation.set(0.2 * e, 0, this.fallS * 1.45 * e);
      this.puppe.gruppe.position.y = -0.1 * e;
    } else if (this.eigenM) {
      this.eigenM.sterben(this, e, dt);
    } else {
      var k = this.modell.koerper; k.rotation.z = this.fallS * 1.5 * e; k.position.y = this.radius / (this.A.skala || 1) * 0.55 * e - 0.02;
      this.beine.forEach(function (b, i) { if (b) b.rotation.x = (i % 2 ? 0.3 : -0.3) * e; });
      if (this.modell.teile.kopf) this.modell.teile.kopf.rotation.x = -0.2 * e;
    }
    if (this.totT > 0.85) { this.zustand = 'weg'; this.gruppe.visible = false; if (this.opts.stirbt) this.opts.stirbt(this); }
  };

  KK.Gegner = Gegner;
})();
/* Kettenkrach – der Magmawurm: Endgegner von Insel 5 (Der Feuerberg).
   Ein riesiger Wurm ohne Arme und ohne Beine. Sein Panzer sind dunkle Basaltringe mit glühenden Rissen, zwischen den
   Ringen leuchtet die Lava durch, auf dem Rücken stehen Zacken aus schwarzem Vulkanglas. Vorn ragt er aus dem Boden wie
   eine Kobra, sein Ende steckt immer in der Erde – er schwimmt förmlich durch den Fels. Unter ihm glimmt der Boden.
   KK.WURM.bauen(T) -> Modell im selben Aufbau wie ein Tier (wurzel, koerper, teile, marken) + wurm (Ringe, Kopf, Kiefer)
   KK.WURM.zeigen(g, dt, u) – Haltung je Zustand (kriechen, zubeißen, losschießen, aufbäumen, Lava spucken, abtauchen)
   KK.WURM.sterben(g, e, dt) – sackt zusammen, die Glut erlischt */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, M = null, N = 13, SP = 0.3, S0 = 0.72, RC = 0.4;
  var RADIEN = [0.4, 0.44, 0.48, 0.5, 0.5, 0.49, 0.47, 0.44, 0.41, 0.38, 0.34, 0.3, 0.26];   // 0 = Kopf, danach die Ringe
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function weich(x) { x = clamp(x); return x * x * (3 - 2 * x); }

  /* Basalt-Bild mit Rissen – und dasselbe Bild nur mit den glühenden Rissen (leuchtet von selbst, auch nachts) */
  function bilder() {
    var W = KK.WELT, B = 256, H = 128;
    var c = document.createElement('canvas'); c.width = B; c.height = H; var g = c.getContext('2d');
    var e = document.createElement('canvas'); e.width = B; e.height = H; var h = e.getContext('2d');
    var bild = g.createImageData(B, H), d = bild.data;
    for (var y = 0; y < H; y++) for (var x = 0; x < B; x++) {
      var n = W.fbm(x / 20, y / 16, 3), k = W.vrausch(x / 4, y / 4), v = 24 + 44 * n + 16 * k, o = (y * B + x) * 4;
      var rand = Math.min(y, H - 1 - y) < 12 ? 0.55 + 0.0375 * Math.min(y, H - 1 - y) : 1;   // Ringkanten dunkler: dort fängt die Glut an
      d[o] = v * 1.12 * rand; d[o + 1] = v * 0.98 * rand; d[o + 2] = v * 0.9 * rand; d[o + 3] = 255;
    }
    g.putImageData(bild, 0, 0);
    h.fillStyle = '#000'; h.fillRect(0, 0, B, H);
    var z = W.zufall(9137);
    for (var r = 0; r < 16; r++) {
      var x0 = z() * B, y0 = 18 + z() * (H - 36), w = z() * 6.283, pts = [[x0, y0]];
      for (var s = 0; s < 7; s++) { w += (z() - 0.5) * 1.4; x0 += Math.cos(w) * 7; y0 += Math.sin(w) * 5; pts.push([x0, y0]); }
      for (var off = -B; off <= B; off += B) {
        [g, h].forEach(function (ctx, j) {
          ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
          ctx.strokeStyle = j ? 'rgb(255,150,50)' : 'rgb(30,10,4)'; ctx.lineWidth = j ? 1.4 : 2.4;
          if (j) { ctx.shadowColor = 'rgba(255,80,10,1)'; ctx.shadowBlur = 5; }
          ctx.beginPath(); pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0] + off, p[1]); else ctx.moveTo(p[0] + off, p[1]); }); ctx.stroke(); ctx.restore();
        });
      }
    }
    var v1 = h.createLinearGradient(0, 0, 0, H);   // vorn und hinten am Ring glüht es (dort scheint die Lava zwischen den Platten durch)
    v1.addColorStop(0, 'rgba(255,110,20,0.95)'); v1.addColorStop(0.08, 'rgba(255,90,10,0)'); v1.addColorStop(0.92, 'rgba(255,90,10,0)'); v1.addColorStop(1, 'rgba(255,110,20,0.95)');
    h.fillStyle = v1; h.fillRect(0, 0, B, H);
    var karte = new T.CanvasTexture(c); karte.colorSpace = T.SRGBColorSpace; karte.wrapS = T.RepeatWrapping; karte.anisotropy = 4;
    var glut = new T.CanvasTexture(e); glut.colorSpace = T.SRGBColorSpace; glut.wrapS = T.RepeatWrapping;
    return { karte: karte, glut: glut };
  }
  function mats() {
    if (M) return M;
    var b = bilder();
    M = {
      panzer: KK.mitRelief(new T.MeshStandardMaterial({ map: b.karte, emissiveMap: b.glut, emissive: 0xff6a1a, emissiveIntensity: 1.25, roughness: 0.78, metalness: 0.08 }), 'grob', 0.004, 0.5, 0.3),
      kern: new T.MeshStandardMaterial({ color: 0x4a1600, emissive: 0xff7a1a, emissiveIntensity: 1.7, roughness: 0.5 }),
      glas: new T.MeshPhysicalMaterial({ color: 0x14101a, roughness: 0.1, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 }),   // Obsidian: schwarz, spiegelnd
      auge: new T.MeshStandardMaterial({ color: 0x5a2800, emissive: 0xffc43a, emissiveIntensity: 2.4, roughness: 0.2 }),
      schlund: new T.MeshStandardMaterial({ color: 0x4a1000, emissive: 0xff5a10, emissiveIntensity: 1.9, roughness: 0.6 })
    };
    return M;
  }

  function bauen(TH) {
    T = TH; var m = mats(), W = KK.WELT, i;
    var wurzel = new T.Group(), koerper = new T.Group(); wurzel.add(koerper);
    // drei leicht verschiedene Ringe (Platten rundum, dazwischen Fugen, unten flacher Bauch)
    var ringG = [0, 1, 2].map(function (s) {
      var g = new T.SphereGeometry(1, 22, 14); g.rotateX(Math.PI / 2);   // Pole zeigen nach vorn und hinten
      var pa = g.attributes.position, v = new T.Vector3();
      for (var j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j);
        var a = Math.atan2(v.y, v.x), platte = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 3.5 + s)), 6);
        var k = platte * (1 + 0.07 * (W.vrausch(a * 2.4 + s * 9, v.z * 2.5 + s * 3) - 0.5));
        if (v.y < -0.3) k *= 1 - 0.12 * (-v.y - 0.3);
        pa.setXYZ(j, v.x * k, v.y * k, v.z);
      }
      g.computeVertexNormals(); return g;
    });
    var kernG = new T.SphereGeometry(1, 14, 10); kernG.rotateX(Math.PI / 2);
    var zackeG = new T.ConeGeometry(1, 1, 6); zackeG.translate(0, 0.5, 0);
    var ringe = [];
    for (i = 1; i < N; i++) {
      var r = RADIEN[i], gr = new T.Group();
      var platte = new T.Mesh(ringG[i % 3], m.panzer); platte.scale.set(r, r * 0.94, SP * 0.8); platte.castShadow = true; platte.receiveShadow = true; gr.add(platte);
      var kern = new T.Mesh(kernG, m.kern); kern.scale.set(r * 0.84, r * 0.8, SP * 0.9); gr.add(kern);   // glühender Kern: sieht man in den Fugen
      if (i < 10) {   // Rückenzacke aus Vulkanglas, nach hinten geneigt
        var zh = 0.16 + 0.24 * r, zk = new T.Mesh(zackeG, m.glas); zk.scale.set(0.05 + 0.06 * r, zh, 0.05 + 0.06 * r);
        zk.position.set(0, r * 0.86, -0.02); zk.rotation.x = -0.6; zk.castShadow = true; gr.add(zk);
      }
      koerper.add(gr); ringe.push(gr);
    }
    // Kopf: oben Schädel, unten der Kiefer (klappt auf), dazwischen der glühende Schlund; Zähne aus Vulkanglas
    var kopf = new T.Group(); kopf.rotation.order = 'YXZ'; koerper.add(kopf);
    var obenG = new T.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), untenG = new T.SphereGeometry(1, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    var opa = obenG.attributes.position;
    for (i = 0; i < opa.count; i++) { var ox = opa.getX(i), oy = opa.getY(i), oz = opa.getZ(i), ok = 1 + 0.05 * (W.vrausch(ox * 4 + 3, oz * 4 + oy * 3) - 0.5); opa.setXYZ(i, ox * ok, oy * ok, oz * ok); }
    obenG.computeVertexNormals();
    var schaedel = new T.Mesh(obenG, m.panzer); schaedel.scale.set(0.47, 0.37, 0.62); schaedel.castShadow = true; kopf.add(schaedel);
    var schlund = new T.Mesh(new T.SphereGeometry(1, 16, 10), m.schlund); schlund.scale.set(0.4, 0.2, 0.55); schlund.position.set(0, -0.03, 0.02); kopf.add(schlund);
    var kiefer = new T.Group(); kiefer.position.set(0, -0.01, -0.18); kopf.add(kiefer);
    var unter = new T.Mesh(untenG, m.panzer); unter.scale.set(0.44, 0.27, 0.58); unter.position.z = 0.18; unter.castShadow = true; kiefer.add(unter);
    var zahnG = new T.ConeGeometry(0.032, 0.11, 5);
    for (var t = 0; t < 7; t++) {
      var a = 0.5 + t / 6 * (Math.PI - 1.0), zx = Math.cos(a), zz = Math.sin(a);
      var zo = new T.Mesh(zahnG, m.glas); zo.position.set(zx * 0.42, -0.045, zz * 0.56); zo.rotation.x = Math.PI; kopf.add(zo);
      var zu = new T.Mesh(zahnG, m.glas); zu.position.set(zx * 0.39, 0.035, 0.18 + zz * 0.52); kiefer.add(zu);
    }
    [-1, 1].forEach(function (s) {
      var au = new T.Mesh(new T.SphereGeometry(0.062, 12, 10), m.auge); au.position.set(s * 0.27, 0.12, 0.42); kopf.add(au);
      var braue = new T.Mesh(obenG, m.panzer); braue.scale.set(0.13, 0.07, 0.15); braue.position.set(s * 0.25, 0.19, 0.38); braue.rotation.set(0.2, 0, s * 0.25); kopf.add(braue);
      var horn = new T.Mesh(zackeG, m.glas); horn.scale.set(0.06, 0.32, 0.06); horn.position.set(s * 0.2, 0.22, -0.28); horn.rotation.set(-1.25, 0, s * 0.25); horn.castShadow = true; kopf.add(horn);
    });
    // glimmender Boden unter dem Wurm (wandert mit, auch wenn er unter der Erde ist)
    var gc = document.createElement('canvas'); gc.width = gc.height = 64; var gg = gc.getContext('2d'), rg = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,120,30,0.55)'); rg.addColorStop(0.5, 'rgba(255,70,10,0.22)'); rg.addColorStop(1, 'rgba(255,60,0,0)'); gg.fillStyle = rg; gg.fillRect(0, 0, 64, 64);
    var gt = new T.CanvasTexture(gc); gt.colorSpace = T.SRGBColorSpace;
    var bodenGlut = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2 }));
    bodenGlut.rotation.x = -Math.PI / 2; bodenGlut.position.set(0, 0.05, -0.2); bodenGlut.scale.set(2.6, 3.8, 1); bodenGlut.renderOrder = 1;
    var wm = { ringe: ringe, kopf: kopf, kiefer: kiefer, pos: [], gp: [], L: [], ph: 0, H: new T.Vector3(), K: new T.Vector3(), C: new T.Vector3(),
      q: new T.Quaternion(), d: new T.Vector3(), Z: new T.Vector3(0, 0, 1), jetzt: { kH: 0.95, kV: 0, kP: 0.12, kief: 0.1, sink: 1, amp: 0.1, glut: 1, roll: 0 } };
    for (i = 0; i < N; i++) wm.pos.push(new T.Vector3());
    for (i = 0; i < 64; i++) { wm.gp.push(new T.Vector3()); wm.L.push(0); }
    legen(wm, wm.jetzt);
    return { wurzel: wurzel, koerper: koerper, teile: { kopf: kopf, kiefer: kiefer }, marken: { mitte: [0, 0.55, 0.1] }, wurm: wm, bodenGlut: bodenGlut };
  }

  /* Ringe an ihre Stelle legen. Führungslinie: Hals im Bogen vom Kopf zum Boden, ein Stück Leib am Boden, dann taucht der
     Leib schräg in die Erde. Die Ringe sitzen in gleichen Abständen auf dieser Linie (bäumt er sich auf, braucht der Hals mehr
     Länge – dann kommt einfach mehr Leib aus der Erde). z: kH Kopfhöhe, kV Kopf vor/zurück, kP Kopf nicken, kief Maul auf,
     sink 0..1 unter die Erde, amp Schlängeln, glut Leuchtkraft, roll Kopf seitlich (Treffer) */
  function legen(wm, z) {
    var H = wm.H.set(0, z.kH, S0 + z.kV), C = wm.C.set(0, RC, S0 - 1.0), K = wm.K.set(0, RC + 0.05, H.z + 0.05), P = wm.gp, L = wm.L, n = 0, j;
    for (j = 0; j <= 18; j++) { var t = j / 18, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, c = t * t; P[n++].set(0, a * H.y + b * K.y + c * C.y, a * H.z + b * K.z + c * C.z); }
    for (j = 1; j <= 8; j++) P[n++].set(0, RC, C.z - j * 0.18);
    for (j = 1; j <= 24; j++) P[n++].set(0, RC - 0.62 * j * 0.2, C.z - 1.44 - j * 0.2 * 0.78);
    L[0] = 0; for (j = 1; j < n; j++) L[j] = L[j - 1] + P[j].distanceTo(P[j - 1]);
    var k = 1, hub = z.sink * (Math.max(1, z.kH) + 1.0), i;
    for (i = 0; i < N; i++) {
      var s = i * SP; while (k < n - 1 && L[k] < s) k++;
      var f = Math.min(1, (s - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1])), p = wm.pos[i].lerpVectors(P[k - 1], P[k], f);
      p.x += z.amp * Math.sin(wm.ph - s * 2.3) * Math.min(1, s / 0.9);
      p.y -= hub;
    }
    var d = wm.d;
    for (i = 1; i < N; i++) {
      d.subVectors(wm.pos[i - 1], wm.pos[Math.min(N - 1, i + 1)]); if (d.lengthSq() < 1e-8) d.set(0, 0, 1); d.normalize();
      var gr = wm.ringe[i - 1]; gr.position.copy(wm.pos[i]); gr.quaternion.setFromUnitVectors(wm.Z, d);
    }
    var h0 = wm.pos[0], h2 = wm.pos[2];
    wm.kopf.position.copy(h0);
    wm.kopf.rotation.set(z.kP, 0.7 * Math.atan2(h0.x - h2.x, Math.abs(h0.z - h2.z) + 0.4), z.roll || 0);
    wm.kiefer.rotation.x = z.kief * 0.75;
    M.panzer.emissiveIntensity = 1.25 * z.glut; M.kern.emissiveIntensity = 1.7 * z.glut; M.auge.emissiveIntensity = 2.4 * Math.max(0.15, z.glut); M.schlund.emissiveIntensity = 1.9 * z.glut;
  }

  function zeigen(g, dt, u) {
    var m = g.modell, wm = m.wurm, A = g.A, zs = g.zustand, lauf = Math.min(1, g.tempoJetzt / Math.max(0.5, A.tempo)), ph = g.phase || 1;
    wm.ph += dt * (1.4 + 5.5 * lauf + (zs === 'sturm' ? 5 : 0));
    var zl = { kH: 1.2 + 0.08 * Math.sin(u.zeit * 1.3 + 0.5) - 0.2 * lauf, kV: -0.05, kP: 0.08 + 0.06 * Math.sin(u.zeit * 0.9), kief: 0.1 + 0.08 * Math.max(0, Math.sin(u.zeit * 0.7)), sink: 0, amp: 0.08 + 0.24 * lauf, glut: 1 + 0.25 * (ph - 1) };
    if (ph >= 3) zl.glut += 0.25 * Math.sin(u.zeit * 6);   // vor Wut pulsiert die Glut
    var schnell = false, a, b, c;
    if (zs === 'angriff') {   // ausholen (Kopf hoch und zurück, Maul auf) – dann zuschnappen
      var st = clamp(1 - g.zT / 0.6);
      if (st < 0.45) { a = weich(st / 0.45); zl.kH += 0.4 * a; zl.kV = -0.3 * a; zl.kP = -0.35 * a; zl.kief = a; }
      else { b = weich((st - 0.45) / 0.3); zl.kH = 1.35 - 0.85 * b; zl.kV = -0.3 + 0.95 * b; zl.kP = -0.35 + 0.9 * b; zl.kief = st < 0.8 ? 1 : 1 - (st - 0.8) / 0.2; }
      schnell = true;
    } else if (zs === 'sturmVor') { zl.kH = 0.62 + 0.03 * Math.sin(u.zeit * 30); zl.kV = -0.15; zl.kP = 0.35; zl.kief = 0.75; zl.amp = 0.3; zl.glut += 0.4; }
    else if (zs === 'sturm') { zl.kH = 0.55; zl.kV = 0.3; zl.kP = 0.4; zl.kief = 0.9; zl.amp = 0.16; zl.glut += 0.3; }
    else if (zs === 'stampf') {   // bäumt sich hoch auf – und kracht mit dem Kopf auf den Boden
      var sf = clamp(1 - g.zT / g.stampfDauer), bh = sf < 0.78 ? Math.sin(sf / 0.78 * Math.PI / 2) : 1 - (sf - 0.78) / 0.22, unten = sf > 0.78 ? Math.sin(clamp((sf - 0.78) / 0.22) * Math.PI) : 0;
      zl.kH = 0.95 + 1.5 * bh - 0.55 * unten; zl.kV = -0.45 * bh + (sf > 0.78 ? 0.5 : 0); zl.kP = -0.25 * bh + (sf > 0.78 ? 0.65 : 0); zl.kief = 0.7 * bh; zl.glut += 0.5 * bh;
      schnell = true;
    } else if (zs === 'spezial') {
      var f = clamp(1 - Math.max(0, g.zT) / g.spezDauer);
      if (g.spezArt === 'lava') {   // aufrichten, Kopf zurück, Maul auf, die Glut steigt – dann nach vorn spucken
        if (f < 0.5) { a = weich(f / 0.5); zl.kH = 0.95 + 0.75 * a; zl.kV = -0.35 * a; zl.kP = -0.5 * a; zl.kief = a; zl.glut += 1.4 * a; }
        else if (f < 0.66) { b = weich((f - 0.5) / 0.16); zl.kH = 1.7 - 0.35 * b; zl.kV = -0.35 + 0.7 * b; zl.kP = -0.5 + 0.75 * b; zl.kief = 1; zl.glut += 1.4 - b; }
        else { c = weich((f - 0.66) / 0.34); zl.kH = 1.35 - 0.4 * c; zl.kV = 0.35 * (1 - c); zl.kP = 0.25 - 0.13 * c; zl.kief = 1 - 0.9 * c; }
      } else if (g.spezArt === 'abtauchen') {   // Kopf voran in die Erde, unten durch zu Grollo, dann bricht er heraus
        if (f < 0.22) { a = weich(f / 0.22); zl.sink = a; zl.kP = 0.12 + 0.6 * a; zl.kV = 0.3 * a; zl.kief = 0.4; }
        else if (f < 0.74) zl.sink = 1;
        else if (f < 0.8) { b = clamp((f - 0.74) / 0.06); zl.sink = 1 - b; zl.kH = 0.95 + 1.1 * b; zl.kP = -0.45; zl.kief = 1; zl.glut += 0.8; }
        else { c = weich((f - 0.8) / 0.2); zl.kH = 2.05 - 1.1 * c; zl.kP = -0.45 + 0.57 * c; zl.kief = 1 - 0.9 * c; }
      }
      schnell = true;
    }
    var e = g.erscheinT; if (e < 1) zl.sink = Math.max(zl.sink, (1 - e) * (1 - e));   // neu da: kommt aus der Erde
    var j = wm.jetzt, k = Math.min(1, dt * (schnell ? 25 : 9));
    for (var key in zl) j[key] += (zl[key] - j[key]) * (key === 'sink' && zs === 'spezial' ? 1 : k);
    j.roll = g.zuck * 0.25 * g.zuckS;
    legen(wm, j);
    m.wurzel.visible = j.sink < 0.985;
    var qb = g.blitz * g.blitz * 0.08; m.wurzel.scale.set(1 + qb, 1 - qb, 1 + qb);
    if (m.bodenGlut) m.bodenGlut.material.opacity = clamp(0.45 + 0.35 * j.glut);
    g.gruppe.updateMatrixWorld(true);
    g.ziel.p.copy(wm.pos[2]); g.ziel.p.y += 0.1; m.koerper.localToWorld(g.ziel.p);
    g.ziel.aktiv = j.sink < 0.6;   // unter der Erde kann ihn keine Kette treffen
  }

  function sterben(g, e, dt) {
    var m = g.modell, wm = m.wurm, j = wm.jetzt, k = Math.min(1, dt * 6);
    j.kH += (0.42 - j.kH) * k; j.kV += (0.2 - j.kV) * k; j.kP += (0.55 - j.kP) * k; j.kief += (0.55 - j.kief) * k; j.amp *= 1 - k; j.glut += (0.12 - j.glut) * k; j.sink = 0;
    j.roll = (g.fallS || 1) * 0.5 * e;
    legen(wm, j); m.wurzel.visible = true;
    if (m.bodenGlut) m.bodenGlut.material.opacity = clamp(0.5 * (1 - e));
  }

  KK.WURM = { bauen: bauen, zeigen: zeigen, sterben: sterben };
})();
/* Kettenkrach – Kröten: der Krötenkönig (Endgegner von Insel 6, Das Nebelmoor) und seine kleinen Moorkröten (Rudel).
   Eine echte Erdkröte, nur riesig: breiter, flacher Leib voller Warzen, olivbraun mit dunklen Flecken, heller Bauch,
   große Drüsenwülste hinter den Augen, goldene Augen mit waagrechtem Schlitz, ein Kehlsack, der sich aufbläht.
   Vorderbeine kurz, stützen sich immer zum Boden hin ab (nie erhoben), Hinterbeine dick angewinkelt mit Schwimmhäuten.
   Sie bewegt sich in Hüpfern; die Zunge schnellt viele Meter weit heraus.
   Alle Kröten teilen sich dieselben Formen (einmal gebaut), kleine Teile sind zu einem Stück verschmolzen (Akku, Handy).
   KK.KROETE.bauen(T, A) -> Modell im selben Aufbau wie ein Tier (wurzel, koerper, teile, marken) + kroete (Gelenke, Haltung)
   KK.KROETE.zeigen(g, dt, u) – Haltung je Zustand (sitzen, hüpfen, zuschnappen, aufbäumen + Bauchklatscher, Zunge, Sprung)
   KK.KROETE.sterben(g, e, dt) – kippt auf die Seite */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, M = null, GEO = null;
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function weich(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  var Y0 = 0.36;   // Höhe des Leibs über dem Boden (sitzend)

  function mats() {
    if (M) return M;
    M = {
      haut: KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }), 'leder', 0.004, 1.2, 0.45),   // feucht glänzend
      bauch: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a7a48, roughness: 0.6 }), 'leder', 0.003, 1.4, 0.4),
      maul: new T.MeshStandardMaterial({ color: 0x5a1c22, roughness: 0.35 }),
      zunge: new T.MeshStandardMaterial({ color: 0xc4566a, roughness: 0.25, emissive: 0x3a0810, emissiveIntensity: 0.4 }),
      iris: new T.MeshStandardMaterial({ color: 0xc08a18, roughness: 0.15, metalness: 0.1, emissive: 0x6a4000, emissiveIntensity: 0.7 }),   // golden, auch nachts sichtbar
      pupille: new T.MeshStandardMaterial({ color: 0x050403, roughness: 0.1 }),
      glanz: new T.MeshBasicMaterial({ color: 0xfff4dc })
    };
    return M;
  }
  /* Warzen + Farbe in die Kugel „hineinmodellieren“: oben olivbraun mit dunklen Flecken, Warzenspitzen ocker, ein heller
     Rückenstreif, unten cremig gesprenkelt */
  function warzenKugel(sx, sy, sz, warzen, seed, bauchAb, seg) {
    var W = KK.WELT, g = new T.SphereGeometry(1, seg || 40, Math.round((seg || 40) * 0.66)), pa = g.attributes.position, col = [], v = new T.Vector3();
    for (var i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i);
      var oben = clamp((v.y - bauchAb) / 0.5), wz = W.vrausch(v.x * 7 + seed, v.z * 7 + v.y * 5), warze = Math.pow(clamp((wz - 0.55) / 0.45), 1.6) * oben;
      var k = 1 + warzen * warze + 0.04 * (W.fbm(v.x * 2 + seed, v.z * 2 + v.y, 2) - 0.5);
      var unten = v.y < -0.35 ? 1 - 0.32 * (-v.y - 0.35) : 1;   // Bauch etwas flacher
      pa.setXYZ(i, v.x * k * sx, v.y * k * sy * unten, v.z * k * sz);
      var fleck = clamp((W.fbm(v.x * 2.6 + seed * 2, v.z * 2.6 - v.y, 3) - 0.56) * 6), streif = Math.exp(-v.x * v.x * 90) * oben * clamp(v.y * 2);
      var r = 0.1 - 0.062 * fleck + 0.075 * warze + 0.04 * streif, gg = 0.088 - 0.052 * fleck + 0.042 * warze + 0.038 * streif, b = 0.02 - 0.013 * fleck + 0.008 * warze + 0.01 * streif;
      var hell = 1 - oben, sp = W.vrausch(v.x * 14 + 3, v.z * 14) > 0.75 ? 0.6 : 1;
      col.push(r * (1 - hell) + 0.3 * sp * hell, gg * (1 - hell) + 0.26 * sp * hell, b * (1 - hell) + 0.13 * sp * hell);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  }
  function farbig(g, c) { var n = g.attributes.position.count, a = []; for (var i = 0; i < n; i++) a.push(c[0], c[1], c[2]); g.setAttribute('color', new T.Float32BufferAttribute(a, 3)); return g; }
  function lage(px, py, pz, rx, ry, rz, sx, sy, sz) {
    return new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
  }
  function richtung(px, py, pz, dx, dy, dz) {   // Teil zeigt von (px,py,pz) in Richtung (dx,dy,dz) – für Finger und Zehen
    var d = new T.Vector3(dx, dy, dz).normalize();
    return new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d), new T.Vector3(1, 1, 1));
  }
  var FINGER = [0.32, 0.3, 0.26];   // Finger/Zehen: blass, etwas rosig
  function formen() {
    if (GEO) return GEO;
    var Z = KK.WELT.zusammen, G = GEO = { vorn: [], hinten: [] };
    G.rumpf = warzenKugel(0.6, 0.38, 0.7, 0.09, 11, -0.15, 48);
    // Kopfhaut: Schädel, warzige Lidwülste über den Augen und die dicken Drüsenwülste dahinter – ein Stück
    var kt = [{ g: warzenKugel(0.5, 0.24, 0.42, 0.05, 23, 0.0, 40), m: lage(0, 0.05, 0.1) }];
    [-1, 1].forEach(function (s) {
      kt.push({ g: warzenKugel(0.13, 0.06, 0.12, 0.08, 40 + s, -0.2, 20), m: lage(s * 0.26, 0.275, 0.29, -0.25) });
      kt.push({ g: warzenKugel(0.1, 0.08, 0.2, 0.06, 50 + s, -0.3, 20), m: lage(s * 0.34, 0.15, 0.02, 0.15, s * 0.35, 0) });
    });
    G.kopfHaut = Z(kt);
    G.maul = new T.SphereGeometry(1, 24, 10);
    // Augen: Iris (gold), Pupillen-Schlitze + Nasenlöcher (schwarz), Lichtpunkte
    var ir = [], pu = [], gl = [];
    [-1, 1].forEach(function (s) {
      ir.push({ g: new T.SphereGeometry(0.1, 18, 14), m: lage(s * 0.25, 0.2, 0.3) });
      pu.push({ g: new T.SphereGeometry(1, 14, 8), m: lage(s * 0.25 + s * 0.035, 0.21, 0.385, 0, s * 0.4, 0, 0.055, 0.022, 0.03) });
      pu.push({ g: new T.SphereGeometry(0.016, 6, 5), m: lage(s * 0.08, 0.13, 0.5) });
      gl.push({ g: new T.SphereGeometry(0.018, 8, 6), m: lage(s * 0.26, 0.26, 0.375) });
    });
    G.iris = Z(ir); G.pupille = Z(pu); G.glanz = Z(gl);
    G.uk = new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    G.lippe = farbig(new T.TorusGeometry(1, 0.035, 6, 40, Math.PI), [0.07, 0.062, 0.028]);
    G.sack = new T.SphereGeometry(1, 20, 14);
    var zg = new T.CylinderGeometry(0.06, 0.075, 1, 12, 1); zg.rotateX(Math.PI / 2); zg.translate(0, 0, 0.5); G.zStiel = zg;
    G.zKnubbel = new T.SphereGeometry(0.13, 14, 10);
    [-1, 1].forEach(function (s, i) {
      // Vorderbein: Oberarm (am Schultergelenk), Unterarm + Hand mit vier gespreizten Fingern (am Ellbogen) – zeigt nach unten
      var ober = warzenKugel(0.08, 0.11, 0.085, 0.05, 60 + s, -0.6, 20); ober.applyMatrix4(lage(s * 0.04, -0.06, 0.03, 0.3, 0, s * 0.3));
      var ut = [{ g: warzenKugel(0.06, 0.08, 0.065, 0.04, 70 + s, -0.6, 18), m: lage(0, -0.04, 0.01, -0.2) }];
      for (var f = 0; f < 4; f++) { var fa = -0.75 + f * 0.5, dx = Math.sin(fa) * s, dz = Math.cos(fa); ut.push({ g: farbig(new T.CapsuleGeometry(0.02, 0.08, 3, 6), FINGER), m: richtung(dx * 0.03, -0.12, 0.04 + dz * 0.03, dx, -0.12, dz) }); }
      G.vorn[i] = { ober: ober, unter: Z(ut) };
      // Hinterbein: dicker Oberschenkel, Unterschenkel, langer Fuß mit Schwimmhaut und fünf Zehen
      var ob = warzenKugel(0.17, 0.14, 0.3, 0.07, 80 + s, -0.4, 28); ob.applyMatrix4(lage(s * 0.06, 0, 0.08, 0.1, s * 0.25, 0));
      var us = warzenKugel(0.085, 0.08, 0.24, 0.05, 90 + s, -0.4, 20); us.applyMatrix4(lage(s * 0.02, -0.06, -0.17, -0.3, -s * 0.15, 0));
      var web = new T.CircleGeometry(0.13, 12, -Math.PI / 2 - 0.9, 1.8); web.rotateX(-Math.PI / 2);
      var ft = [{ g: farbig(web, [0.24, 0.21, 0.13]), m: lage(0, 0.012, 0.02) }];
      for (var z = 0; z < 5; z++) { var za = -0.6 + z * 0.3, ex = Math.sin(za) * s, ez = Math.cos(za); ft.push({ g: farbig(new T.CapsuleGeometry(0.02, 0.12 + (z === 3 ? 0.04 : 0), 3, 6), FINGER), m: richtung(ex * 0.07, 0.018, 0.02 + ez * 0.07, ex, 0.02, ez) }); }
      G.hinten[i] = { ob: ob, us: us, fuss: Z(ft) };
    });
    return G;
  }

  function bauen(TH, A) {
    T = TH; var m = mats(), G = formen();
    function teil(geo, mat, eltern, schatten) { var o = new T.Mesh(geo, mat); if (schatten !== false) o.castShadow = true; eltern.add(o); return o; }
    var wurzel = new T.Group(), koerper = new T.Group(); wurzel.add(koerper);
    var leib = new T.Group(); leib.position.set(0, Y0, 0); koerper.add(leib);   // dreht sich ums Becken (Aufbäumen, Hüpfen)
    var rumpf = teil(G.rumpf, m.haut, leib); rumpf.position.set(0, 0.06, 0.05); rumpf.receiveShadow = true;
    // Kopf: breit und flach, Oberkiefer fest, Unterkiefer klappt auf; dazwischen das Maul mit der Zunge
    var kopf = new T.Group(); kopf.position.set(0, 0.1, 0.52); leib.add(kopf);
    teil(G.kopfHaut, m.haut, kopf);
    var maul = teil(G.maul, m.maul, kopf, false); maul.scale.set(0.44, 0.1, 0.38); maul.position.set(0, -0.06, 0.14);
    teil(G.iris, m.iris, kopf, false); teil(G.pupille, m.pupille, kopf, false); teil(G.glanz, m.glanz, kopf, false);
    var kiefer = new T.Group(); kiefer.position.set(0, -0.04, -0.12); kopf.add(kiefer);
    var uk = teil(G.uk, m.bauch, kiefer); uk.scale.set(0.47, 0.14, 0.44); uk.position.set(0, 0.02, 0.24);
    var lippe = teil(G.lippe, m.haut, kiefer, false); lippe.rotation.set(-Math.PI / 2, 0, 0); lippe.scale.set(0.47, 0.44, 1); lippe.position.set(0, 0.015, 0.24);
    var sack = teil(G.sack, m.bauch, kiefer, false); sack.position.set(0, -0.12, 0.26);   // Kehlsack: bläht sich beim Rufen und vor dem Angriff
    var zunge = new T.Group(); zunge.position.set(0, -0.05, 0.2); kopf.add(zunge);
    teil(G.zStiel, m.zunge, zunge, false); var knubbel = teil(G.zKnubbel, m.zunge, zunge, false); knubbel.scale.set(1, 0.75, 1);
    zunge.visible = false;
    if (A && A.boss) {   // der König trägt eine kleine goldene Krone mit roten Steinen, leicht schief auf dem Kopf
      if (!G.krone) {
        var kg = [{ g: new T.CylinderGeometry(0.15, 0.13, 0.07, 22, 1, true), m: null }], ks = [];
        for (var z = 0; z < 6; z++) {
          var za = z / 6 * Math.PI * 2, zx = Math.cos(za) * 0.145, zz = Math.sin(za) * 0.145;
          var zk = new T.ConeGeometry(0.032, 0.09, 6); zk.translate(zx, 0.078, zz); kg.push({ g: zk, m: null });
          var kp = new T.SphereGeometry(0.016, 8, 6); kp.translate(zx, 0.128, zz); kg.push({ g: kp, m: null });
          var st = new T.SphereGeometry(0.02, 8, 6); st.scale(1, 1, 0.6); st.rotateY(-za + Math.PI / 2); st.translate(Math.cos(za + 0.52) * 0.15, 0.0, Math.sin(za + 0.52) * 0.15); ks.push({ g: st, m: null });
        }
        G.krone = KK.WELT.zusammen(kg); G.steine = KK.WELT.zusammen(ks);
      }
      if (!M.gold) { M.gold = new T.MeshStandardMaterial({ color: 0xe8b028, metalness: 0.85, roughness: 0.25, emissive: 0x4a2c00, emissiveIntensity: 0.45, side: T.DoubleSide }); M.stein = new T.MeshStandardMaterial({ color: 0xd0102a, roughness: 0.1, metalness: 0.2, emissive: 0x500010, emissiveIntensity: 0.6 }); }
      var krone = new T.Group(); krone.position.set(0.02, 0.29, 0.02); krone.rotation.set(-0.12, 0.3, 0.16); kopf.add(krone);
      teil(G.krone, M.gold, krone); teil(G.steine, M.stein, krone, false);
    }
    var beinV = [-1, 1].map(function (s, i) {
      var sch = new T.Group(); sch.position.set(s * 0.34, -0.1, 0.34); leib.add(sch);
      teil(G.vorn[i].ober, m.haut, sch);
      var unter = new T.Group(); unter.position.set(s * 0.1, -0.13, 0.08); sch.add(unter);
      teil(G.vorn[i].unter, m.haut, unter);
      return { sch: sch, unter: unter };
    });
    var beinH = [-1, 1].map(function (s, i) {
      var huefte = new T.Group(); huefte.position.set(s * 0.42, -0.06, -0.3); leib.add(huefte);
      teil(G.hinten[i].ob, m.haut, huefte);
      var knie = new T.Group(); knie.position.set(s * 0.14, -0.08, 0.3); huefte.add(knie);
      teil(G.hinten[i].us, m.haut, knie);
      var fuss = new T.Group(); fuss.position.set(s * 0.04, -0.18, -0.34); knie.add(fuss);
      teil(G.hinten[i].fuss, m.haut, fuss);
      return { huefte: huefte, knie: knie, fuss: fuss };
    });
    var kr = { leib: leib, kopf: kopf, kiefer: kiefer, sack: sack, zunge: zunge, knubbel: knubbel, beinV: beinV, beinH: beinH, hopf: 0,
      jetzt: { hub: 0, nick: 0, kief: 0.05, sack: 0.2, zunge: 0, streck: 0, duck: 0, roll: 0, vor: 0 } };
    haltung(kr, kr.jetzt);
    return { wurzel: wurzel, koerper: koerper, teile: { kopf: kopf, kiefer: kiefer }, marken: { mitte: [0, 0.45, 0.1] }, kroete: kr };
  }

  /* Haltung setzen. z: hub Leib hoch, nick Leib kippen (−: vorn hoch), kief Maul auf, sack Kehlsack, zunge Länge in Modell-Metern,
     streck Hinterbeine gestreckt (Absprung), duck geduckt, roll seitlich, vor Leib nach vorn */
  function haltung(kr, z) {
    var kipp = z.nick + 0.1 * z.duck;
    kr.leib.position.set(0, Y0 + z.hub - 0.1 * z.duck, z.vor);
    kr.leib.rotation.set(kipp, 0, z.roll);
    kr.kopf.rotation.x = -0.12 * z.kief;
    kr.kiefer.rotation.x = 0.85 * z.kief;
    var sk = 0.7 + 0.9 * z.sack; kr.sack.scale.set(0.24 * sk, 0.16 * sk, 0.2 * sk); kr.sack.position.y = -0.12 - 0.05 * z.sack;
    kr.zunge.visible = z.zunge > 0.05;
    if (kr.zunge.visible) { kr.zunge.children[0].scale.set(1, 1, z.zunge); kr.knubbel.position.z = z.zunge; kr.zunge.rotation.x = 0.12 * z.kief - kipp; }   // Zunge schießt waagrecht hinaus
    // Vorderbeine gleichen das Kippen des Leibs aus: die Hände bleiben unten, die Arme zeigen nie nach oben
    kr.beinV.forEach(function (b) {
      b.sch.rotation.x = -kipp * 0.95 + 0.2 * z.duck;
      b.unter.rotation.x = 0.35 * z.duck;
    });
    // Hinterbeine: angewinkelt (sitzen) – beim Absprung strecken sie sich nach hinten-unten
    kr.beinH.forEach(function (b) {
      b.huefte.rotation.x = -kipp * 0.7 - 0.12 * z.duck + 1.3 * z.streck;
      b.knie.rotation.x = -1.6 * z.streck;
      b.fuss.rotation.x = 0.6 * z.streck;
    });
  }

  function zeigen(g, dt, u) {
    var m = g.modell, kr = m.kroete, A = g.A, zs = g.zustand, lauf = Math.min(1, g.tempoJetzt / Math.max(0.5, A.tempo)), ph = g.phase || 1, sk = A.skala || 1;
    var j = kr.jetzt, zl = { hub: 0, nick: 0, kief: 0.04, sack: 0.25 + 0.55 * Math.pow(Math.max(0, Math.sin(u.zeit * 1.6 + g.heim.x)), 6), zunge: 0, streck: 0, duck: 0, roll: 0, vor: 0 };
    var schnell = false, a, b, f;
    // Fortbewegung in Hüpfern: je schneller, desto weiter und höher
    if (lauf > 0.08 || zs === 'sturm') {
      var tempo = zs === 'sturm' ? 2.2 : 1;
      kr.hopf += dt * (4.2 + 3.5 * lauf) * tempo;
      var h = Math.max(0, Math.sin(kr.hopf)), lande = Math.max(0, -Math.sin(kr.hopf));
      zl.hub = (0.16 + 0.12 * lauf) * h * tempo; zl.streck = h; zl.nick = -0.18 * h + 0.06 * lande; zl.duck = 0.4 * lande;
      schnell = true;
    } else kr.hopf = 0;
    if (zs === 'angriff') {   // ducken, vorschnellen, Maul auf, kurz die Zunge – zuschnappen
      var st = clamp(1 - g.zT / 0.6);
      if (st < 0.4) { a = weich(st / 0.4); zl.duck = 0.6 * a; zl.kief = 0.3 * a; zl.sack = 0.8 * a; }
      else { b = weich((st - 0.4) / 0.35); zl.vor = 0.25 * Math.sin(b * Math.PI); zl.kief = st < 0.8 ? 1 : 1 - (st - 0.8) / 0.2; zl.zunge = 0.5 * Math.sin(clamp((st - 0.45) / 0.3) * Math.PI); zl.nick = -0.12 * Math.sin(b * Math.PI); }
      schnell = true;
    } else if (zs === 'sturmVor') { zl.duck = 0.9; zl.sack = 1; zl.kief = 0.2 + 0.05 * Math.sin(u.zeit * 30); schnell = true; }
    else if (zs === 'stampf') {   // vorn hoch aufrichten – und mit dem Bauch auf den Boden klatschen
      var sf = clamp(1 - g.zT / g.stampfDauer), bh = sf < 0.78 ? Math.sin(sf / 0.78 * Math.PI / 2) : 1 - (sf - 0.78) / 0.22;
      zl.nick = -0.55 * bh; zl.hub = 0.25 * bh; zl.sack = 1; zl.kief = 0.4 * bh;
      if (sf > 0.78) { zl.duck = Math.sin(clamp((sf - 0.78) / 0.22) * Math.PI) * 0.9; zl.nick = 0.08; }
      schnell = true;
    } else if (zs === 'spezial') {
      f = clamp(1 - Math.max(0, g.zT) / g.spezDauer);
      if (g.spezArt === 'zunge') {   // zielen (Kehlsack bläht sich, Maul geht auf) – Zunge schnellt die rote Spur entlang – zurück
        var L = (g.zungeLen || 4) / sk;
        if (f < 0.45) { a = weich(f / 0.45); zl.duck = 0.5 * a; zl.sack = 0.4 + 0.6 * a; zl.kief = 0.35 * a; }
        else if (f < 0.56) { b = weich((f - 0.45) / 0.11); zl.kief = 1; zl.zunge = 0.3 + L * b; zl.duck = 0.5 - 0.3 * b; zl.vor = 0.12 * b; }
        else if (f < 0.8) { b = weich((f - 0.56) / 0.24); zl.kief = 1; zl.zunge = (0.3 + L) * (1 - b); zl.duck = 0.2; zl.vor = 0.12 * (1 - b); }
        else { b = weich((f - 0.8) / 0.2); zl.kief = 1 - b; zl.sack = 0.4 + 0.4 * Math.sin(b * Math.PI); }
      } else if (g.spezArt === 'sprung') {   // tief ducken – mit gestreckten Hinterbeinen durch die Luft – platsch
        var F0 = 0.45, F1 = 0.8, fl = f >= F0 && f < F1 ? (f - F0) / (F1 - F0) : -1;
        if (f < F0) { a = Math.sin(clamp(f / F0) * Math.PI / 2); zl.duck = a; zl.sack = 0.6 * a; zl.nick = 0.05 * a; }
        else if (fl >= 0) { zl.streck = Math.sin(Math.min(1, fl * 1.6) * Math.PI / 2); zl.nick = -0.3 * Math.cos(fl * Math.PI); zl.kief = 0.3; }
        else { b = clamp((f - F1) / (1 - F1)); zl.duck = 0.9 * (1 - b); zl.kief = 0.2 * (1 - b); }
      }
      schnell = true;
    }
    var k = Math.min(1, dt * (schnell ? 22 : 8));
    for (var key in zl) { if (key === 'zunge' && zs === 'spezial') j[key] = zl[key]; else j[key] += (zl[key] - j[key]) * k; }
    j.roll = g.zuck * 0.2 * g.zuckS;
    if (zs === 'jagen' && ph >= 3) j.sack = Math.max(j.sack, 0.6 + 0.3 * Math.sin(u.zeit * 9));   // vor Wut pumpt der Kehlsack
    haltung(kr, j);
    var e = g.erscheinT, s0 = 0.6 + 0.4 * (1 - (1 - e) * (1 - e)), qb = g.blitz * g.blitz * 0.11;
    m.wurzel.position.y = -(1 - e) * (1 - e) * 0.4 + (g.hubY || 0) / sk; m.wurzel.scale.set(s0 * (1 + qb), s0 * (1 - qb), s0 * (1 + qb));
    g.gruppe.updateMatrixWorld(true);
    g.ziel.p.set(0, 0.06, 0.1); kr.leib.localToWorld(g.ziel.p);
  }

  function sterben(g, e, dt) {   // kippt auf die Seite, die Beine strecken sich, das Maul klappt auf
    var kr = g.modell.kroete, j = kr.jetzt, k = Math.min(1, dt * 6);
    j.hub += (0.05 - j.hub) * k; j.nick += (0.1 - j.nick) * k; j.kief += (0.6 - j.kief) * k; j.sack += (0.1 - j.sack) * k; j.zunge = 0; j.streck += (0.5 - j.streck) * k; j.duck *= 1 - k; j.vor *= 1 - k;
    j.roll = (g.fallS || 1) * 1.35 * e;
    haltung(kr, j);
  }

  KK.KROETE = { bauen: bauen, zeigen: zeigen, sterben: sterben };
})();
/* Kettenkrach – Krabben: Käpt’n Knack (Endgegner von Insel 7, Die Piratenbucht), Strandkrabben und kleine Rotkrabben (Rudel).
   Echte Krabben, nur groß: breiter, flacher Panzer mit Zacken am Vorderrand, Höcker und dunkle Sprenkel, unten cremig hell,
   Stielaugen, zwei kräftige Scheren mit schwarzen Spitzen und acht Laufbeine.
   Die Scheren bleiben IMMER vorn und unten (nie erhoben): beim Zwicken schnellen sie flach nach vorn, beim Drohen spreizen sie
   zur Seite. Käpt’n Knack trägt einen schwarzen Dreispitz mit Goldborte.
   Alle Krabben teilen sich dieselben Formen (einmal gebaut); je Art nur eine andere Farbe (Material-Tönung, A.farbe).
   Wenige Teile je Krabbe (Akku, Handy): Panzer, Augen, Glanz, 4 Beingruppen, 2 Scheren + 2 bewegliche Finger.
   KK.KRABBE.bauen(T, A) -> Modell im selben Aufbau wie ein Tier (wurzel, koerper, teile, marken) + krabbe (Gelenke, Haltung)
   KK.KRABBE.zeigen(g, dt, u) – Haltung je Zustand (laufen, zwicken, drohen, stemmen + Krach, Seitwärts-Sturm, Blasen)
   KK.KRABBE.sterben(g, e, dt) – kippt auf die Seite, Beine knicken ein */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, GEO = null, MATS = {};
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function weich(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  var Y0 = 0.4;   // Höhe der Panzermitte über dem Boden

  function farbig(g, c) { var n = g.attributes.position.count, a = []; for (var i = 0; i < n; i++) a.push(c[0], c[1], c[2]); g.setAttribute('color', new T.Float32BufferAttribute(a, 3)); return g; }
  function lage(px, py, pz, rx, ry, rz, sx, sy, sz) {
    return new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
  }
  function stueck(geo, von, nach) {   // Teil (entlang +y, beginnt bei 0) von Punkt „von“ nach Punkt „nach“ legen
    var d = new T.Vector3(nach[0] - von[0], nach[1] - von[1], nach[2] - von[2]), L = d.length();
    geo.scale(1, L, 1);
    return { g: geo, m: new T.Matrix4().compose(new T.Vector3(von[0], von[1], von[2]), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)) };
  }
  /* Farben (linear): kräftiges Krabbenrot, dunkle Sprenkel, orange Ränder, helle Zackenspitzen, cremiger Bauch */
  var ROT = [0.42, 0.055, 0.022], DUNKEL = [0.15, 0.018, 0.01], ORANGE = [0.62, 0.2, 0.035], SPITZE = [0.7, 0.62, 0.48], BAUCH = [0.55, 0.44, 0.28], SCHWARZ = [0.018, 0.014, 0.012];
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* Panzer: breit und flach, vorn eine gerade Stirn zwischen den Augen, am Vorder-Seitenrand je vier Zacken, hinten schmaler;
     oben Höcker und Furchen, unten flach und hell. Mund (dunkle Platten) vorn unter der Stirn. */
  function panzerForm() {
    var W = KK.WELT, g = new T.SphereGeometry(1, 60, 32), pa = g.attributes.position, col = [], v = new T.Vector3();
    for (var i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i);
      var seite = Math.abs(Math.atan2(v.x, v.z)), rand = Math.exp(-v.y * v.y * 40), zacke = 0;
      if (seite > 0.42 && seite < 1.6) { var ph = (seite - 0.42) / 1.18 * 4; zacke = Math.pow(Math.abs(Math.sin(ph * Math.PI)), 5) * 0.13 * rand * clamp((1.6 - seite) * 3); }
      var sx = 0.62 * (1 - 0.2 * clamp(-v.z * 1.2)), sz = 0.47 * (1 - 0.24 * clamp(v.z) * clamp(1 - Math.abs(v.x) * 2.2));
      var dicke = v.y > 0 ? 0.25 : 0.12, hoeck = v.y > 0 ? 0.12 * (W.fbm(v.x * 3.2 + 5, v.z * 3.2, 2) - 0.5) + 0.06 * Math.exp(-v.x * v.x * 30) * clamp(v.z + 0.4) : 0;
      var k = 1 + zacke;
      pa.setXYZ(i, v.x * sx * k, v.y * dicke * (1 + hoeck), v.z * sz * k);
      var oben = clamp((v.y + 0.15) * 3), fleck = clamp((W.fbm(v.x * 4 + 11, v.z * 4 - 3, 3) - 0.55) * 5) * oben;
      var c = mix(ROT, DUNKEL, fleck * 0.75);
      c = mix(c, ORANGE, clamp(rand * 1.4 - 0.3) * 0.7 * oben);                                                   // heller Rand
      c = mix(c, SPITZE, clamp(zacke * 9 - 0.35));                                                                   // Zackenspitzen
      c = mix(c, [c[0] * 1.35, c[1] * 1.5, c[2] * 1.3], clamp(hoeck * 8));                                            // Höcker glänzen heller
      c = mix(c, BAUCH, 1 - oben);
      col.push(c[0], c[1], c[2]);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    var mund = farbig(new T.SphereGeometry(1, 14, 8), [0.12, 0.03, 0.02]); mund.applyMatrix4(lage(0, -0.035, 0.34, 0.3, 0, 0, 0.12, 0.05, 0.05));
    var platte = farbig(new T.SphereGeometry(1, 12, 6), [0.3, 0.07, 0.03]);  platte.applyMatrix4(lage(0, -0.07, 0.3, 0.5, 0, 0, 0.16, 0.04, 0.06));
    return KK.WELT.zusammen([{ g: g, m: null }, { g: mund, m: null }, { g: platte, m: null }]);
  }

  /* Stielaugen: kurzer roter Stiel, glänzend schwarze Augenkugel. Ein Stück. Glanzpunkte extra (leuchten immer). */
  var AUGE = [[-1, 0.12, 0.15, 0.27], [1, 0.12, 0.15, 0.27]];
  function augenForm() {
    var t = [], gl = [];
    AUGE.forEach(function (a) {
      var s = a[0], von = [s * a[1], a[2], a[3]], dir = new T.Vector3(s * 0.32, 1, 0.5).normalize(), L = 0.15, bis = [von[0] + dir.x * L, von[1] + dir.y * L, von[2] + dir.z * L];
      var st = farbig(new T.CylinderGeometry(0.024, 0.034, 1, 9, 1), ORANGE); st.translate(0, 0.5, 0); t.push(stueck(st, von, bis));
      var ring = farbig(new T.SphereGeometry(0.042, 12, 8), ROT); ring.translate(bis[0], bis[1] - 0.012, bis[2]); t.push({ g: ring, m: null });
      var kug = farbig(new T.SphereGeometry(0.05, 16, 12), SCHWARZ); kug.translate(bis[0] + dir.x * 0.025, bis[1] + dir.y * 0.025, bis[2] + dir.z * 0.025); t.push({ g: kug, m: null });
      var p = new T.SphereGeometry(0.014, 8, 6); p.translate(bis[0] + dir.x * 0.03 + s * 0.01, bis[1] + dir.y * 0.03 + 0.03, bis[2] + dir.z * 0.03 + 0.035); gl.push({ g: p, m: null });
    });
    return { augen: KK.WELT.zusammen(t), glanz: KK.WELT.zusammen(gl) };
  }

  /* Laufbeine: je Seite 4, in zwei Gruppen (Bein 1+3, Bein 2+4), die sich beim Laufen abwechseln. Jedes Bein: Oberglied steigt
     nach außen an, das Unterglied knickt nach unten zum Boden, Spitze dunkel. Gebaut um den Drehpunkt der Gruppe. */
  var HUEFTEN = [0.2, 0.04, -0.13, -0.29], SPREIZ = [0.62, 0.22, -0.2, -0.6];
  function beinGruppe(s, welche) {
    var teile = [], mitte = [s * 0.44, -0.07, (HUEFTEN[welche[0]] + HUEFTEN[welche[1]]) / 2];
    welche.forEach(function (i) {
      var h = [s * (0.46 - 0.05 * Math.abs(i - 1.5)), -0.07, HUEFTEN[i]], phi = SPREIZ[i], dx = s * Math.cos(phi), dz = Math.sin(phi);
      var L1 = 0.42 - 0.03 * Math.abs(i - 1.2), up = 0.5, L2 = 0.6, dn = 1.12;
      var knie = [h[0] + dx * L1 * Math.cos(up), h[1] + L1 * Math.sin(up), h[2] + dz * L1 * Math.cos(up)];
      var fuss = [knie[0] + dx * L2 * Math.cos(dn), -Y0 + 0.005, knie[2] + dz * L2 * Math.cos(dn)];
      function rel(p) { return [p[0] - mitte[0], p[1] - mitte[1], p[2] - mitte[2]]; }
      var o = farbig(new T.CylinderGeometry(0.036, 0.046, 1, 9, 1), mix(ROT, ORANGE, 0.25)); o.translate(0, 0.5, 0); o.scale(1, 1, 0.75); teile.push(stueck(o, rel(h), rel(knie)));
      var gel = farbig(new T.SphereGeometry(0.042, 10, 8), ORANGE); gel.translate(knie[0] - mitte[0], knie[1] - mitte[1], knie[2] - mitte[2]); teile.push({ g: gel, m: null });
      var u = new T.CylinderGeometry(0.012, 0.034, 1, 8, 4); u.translate(0, 0.5, 0);
      var uc = [], up_ = u.attributes.position; for (var k = 0; k < up_.count; k++) { var f = up_.getY(k); var c = mix(mix(ROT, ORANGE, 0.2), SCHWARZ, clamp((f - 0.8) * 5)); uc.push(c[0], c[1], c[2]); }
      u.setAttribute('color', new T.Float32BufferAttribute(uc, 3)); teile.push(stueck(u, rel(knie), rel(fuss)));
    });
    return { geo: KK.WELT.zusammen(teile), mitte: mitte };
  }

  /* Scheren: Oberarm + Handgelenk + dicke Hand mit festem Finger (ein Stück, Drehpunkt an der Schulter), beweglicher Finger extra.
     Zeigen nach vorn und etwas nach innen, die Spitzen liegen tiefer als der Panzer. Spitzen schwarz, unten hell. */
  function scherenForm(s) {
    var t = [];
    var sch = [0, 0, 0], ell = [s * 0.16, 0.02, 0.15], hg = [s * 0.02, -0.01, 0.3];
    var o = farbig(new T.CylinderGeometry(0.05, 0.062, 1, 10, 1), mix(ROT, ORANGE, 0.15)); o.translate(0, 0.5, 0); t.push(stueck(o, sch, ell));
    var e = farbig(new T.SphereGeometry(0.06, 12, 8), ORANGE); e.translate(ell[0], ell[1], ell[2]); t.push({ g: e, m: null });
    var c = farbig(new T.CylinderGeometry(0.055, 0.06, 1, 10, 1), ROT); c.translate(0, 0.5, 0); t.push(stueck(c, ell, hg));
    // Hand: dicke, glatte Ballenform, oben rot mit Höckerreihe, unten hell
    var hand = new T.SphereGeometry(1, 26, 16), pa = hand.attributes.position, col = [], v = new T.Vector3();
    for (var i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i);
      var buckel = v.y > 0.3 ? 0.08 * Math.pow(Math.abs(Math.sin(v.z * 9)), 4) : 0;
      pa.setXYZ(i, v.x * 0.105 * (1 + buckel), v.y * 0.09 * (1 + buckel), v.z * 0.19);
      var cc = mix(ROT, BAUCH, clamp(-v.y * 1.6 + 0.2)); cc = mix(cc, ORANGE, buckel * 6); col.push(cc[0], cc[1], cc[2]);
    }
    hand.setAttribute('color', new T.Float32BufferAttribute(col, 3)); hand.computeVertexNormals();
    var hm = [hg[0] - s * 0.02, hg[1] - 0.01, hg[2] + 0.17]; hand.applyMatrix4(lage(hm[0], hm[1], hm[2], 0.12, -s * 0.12, 0)); t.push({ g: hand, m: null });
    // fester Finger: unten vorn, leicht nach innen gebogen, schwarze Spitze, kleine Zähnchen innen
    var ff = fingerForm(0.045, 0.2, -1); ff.applyMatrix4(lage(hm[0] - s * 0.012, hm[1] - 0.035, hm[2] + 0.15, Math.PI / 2 + 0.12, 0, s * 0.12)); t.push({ g: ff, m: null });
    var dachGelenk = [hm[0] + s * 0.01, hm[1] + 0.035, hm[2] + 0.14];
    return { geo: KK.WELT.zusammen(t), gelenk: dachGelenk };
  }
  function fingerForm(r, L, sg) {   // gebogener Kegel entlang +y, Spitze schwarz, innen Zähnchen (sg = -1: unterer, fester Finger – biegt sich nach oben)
    var g = new T.CylinderGeometry(r * 0.18, r, L, 10, 8), pa = g.attributes.position, col = [];
    g.translate(0, L / 2, 0);
    for (var i = 0; i < pa.count; i++) {
      sg = sg || 1; var y = pa.getY(i), f = y / L, zahn = pa.getZ(i) * sg > r * 0.3 ? 0.012 * sg * Math.max(0, Math.sin(f * 30)) : 0;
      pa.setXYZ(i, pa.getX(i), y, pa.getZ(i) + 0.05 * sg * f * f + zahn);
      var c = mix(ROT, SCHWARZ, clamp((f - 0.55) * 3)); col.push(c[0], c[1], c[2]);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return g;
  }

  /* Dreispitz für Käpt’n Knack: schwarzer Filz, Krempe an drei Seiten hochgeschlagen (Spitze vorn), Goldborte, Goldknopf */
  function hutForm() {
    var N = 54, P = [], I = [], R0 = 0.15;
    function Rr(a) { return 0.27 * (1 + 0.2 * Math.cos(3 * a)); }   // a = 0: vorn – drei Ecken
    for (var i = 0; i <= N; i++) {
      var a = i / N * Math.PI * 2, R = Rr(a), ca = Math.sin(a), sa = Math.cos(a);   // a = 0 zeigt nach +z (vorn)
      P.push(ca * R0, 0, sa * R0, ca * R, 0.005, sa * R, ca * R * 1.04, 0.12 - 0.04 * Math.cos(3 * a), sa * R * 1.04);
    }
    for (i = 0; i < N; i++) { var q = i * 3, r = q + 3; I.push(q, r, q + 1, q + 1, r, r + 1, q + 1, r + 1, q + 2, q + 2, r + 1, r + 2); }
    var krempe = new T.BufferGeometry(); krempe.setAttribute('position', new T.Float32BufferAttribute(P, 3)); krempe.setIndex(I); krempe.computeVertexNormals();
    var kopf = new T.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); kopf.scale(0.17, 0.14, 0.17);
    var pts = [];
    for (i = 0; i < 48; i++) { var b = i / 48 * Math.PI * 2, Rb = Rr(b) * 1.04; pts.push(new T.Vector3(Math.sin(b) * Rb, 0.12 - 0.04 * Math.cos(3 * b), Math.cos(b) * Rb)); }
    var borte = new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 96, 0.011, 6, true);
    var knopf = new T.SphereGeometry(0.028, 12, 8); knopf.scale(1, 1, 0.5); knopf.translate(0, 0.09, 0.3);
    return { filz: KK.WELT.zusammen([{ g: krempe, m: null }, { g: kopf, m: null }]), gold: KK.WELT.zusammen([{ g: borte, m: null }, { g: knopf, m: null }]) };
  }

  function formen() {
    if (GEO) return GEO;
    var A = augenForm();
    GEO = { panzer: panzerForm(), augen: A.augen, glanz: A.glanz, beine: [], scheren: [], hut: null };
    [-1, 1].forEach(function (s, i) {
      GEO.beine[i] = [beinGruppe(s, [0, 2]), beinGruppe(s, [1, 3])];
      var sc = scherenForm(s), fi = fingerForm(0.04, 0.22);
      GEO.scheren[i] = { arm: sc.geo, gelenk: sc.gelenk, finger: fi };
    });
    return GEO;
  }
  function mats(A) {
    var key = (A && A.farbe ? A.farbe.join(',') : 'rot');
    if (MATS[key]) return MATS[key];
    var tint = A && A.farbe ? new T.Color(A.farbe[0], A.farbe[1], A.farbe[2]) : new T.Color(1, 1, 1);
    var schale = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.02, color: tint }), 'leder', 0.0014, 0.3, 0.3);   // harte, glänzende Schale (feine Poren, kaum Farbstreuung)
    MATS[key] = {
      schale: schale,
      auge: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.1, color: tint }),
      glanz: new T.MeshBasicMaterial({ color: 0xfff6e8 })
    };
    return MATS[key];
  }
  var HUT_M = null;

  function bauen(TH, A) {
    T = TH; var m = mats(A), G = formen();
    function teil(geo, mat, eltern, schatten) { var o = new T.Mesh(geo, mat); if (schatten !== false) o.castShadow = true; eltern.add(o); return o; }
    var wurzel = new T.Group(), koerper = new T.Group(); wurzel.add(koerper);
    var leib = new T.Group(); leib.position.set(0, Y0, 0); koerper.add(leib);
    var pz = teil(G.panzer, m.schale, leib); pz.receiveShadow = true;
    teil(G.augen, m.auge, leib, false); teil(G.glanz, m.glanz, leib, false);
    var beine = [], scheren = [];
    [-1, 1].forEach(function (s, i) {
      G.beine[i].forEach(function (bg, k) {
        var gr = new T.Group(); gr.position.set(bg.mitte[0], bg.mitte[1], bg.mitte[2]); leib.add(gr);
        teil(bg.geo, m.schale, gr); beine.push({ g: gr, s: s, k: k });
      });
      var arm = new T.Group(); arm.position.set(s * 0.36, -0.05, 0.3); leib.add(arm);
      teil(G.scheren[i].arm, m.schale, arm);
      var fg = new T.Group(); fg.position.set(G.scheren[i].gelenk[0], G.scheren[i].gelenk[1], G.scheren[i].gelenk[2]); arm.add(fg);
      var fin = teil(G.scheren[i].finger, m.schale, fg); fin.rotation.set(Math.PI / 2 - 0.05, 0, s * 0.12);
      scheren.push({ arm: arm, finger: fg, s: s, z0: 0.3 });
    });
    if (A && A.boss) {   // Käpt’n Knack: schwarzer Dreispitz, leicht schief und keck nach hinten gesetzt
      if (!G.hut) G.hut = hutForm();
      if (!HUT_M) HUT_M = { filz: KK.mitRelief(new T.MeshStandardMaterial({ color: 0x17130f, roughness: 0.92, side: T.DoubleSide }), 'fell', 0.002, 0.35, 0.3),
        gold: new T.MeshStandardMaterial({ color: 0xe8b028, metalness: 0.85, roughness: 0.28, emissive: 0x4a2c00, emissiveIntensity: 0.45 }) };
      var hut = new T.Group(); hut.position.set(0.02, 0.25, -0.04); hut.rotation.set(-0.1, 0.12, 0.07); leib.add(hut);
      teil(G.hut.filz, HUT_M.filz, hut); teil(G.hut.gold, HUT_M.gold, hut, false);
    }
    var kr = { leib: leib, beine: beine, scheren: scheren, gang: 0, seite: 1, warAngriff: false,
      jetzt: { hub: 0, nick: 0, roll: 0, duck: 0, kneif0: 0.1, kneif1: 0.1, stoss0: 0, stoss1: 0, spreiz: 0, heben: 0 } };
    haltung(kr, kr.jetzt, 0);
    return { wurzel: wurzel, koerper: koerper, teile: { kopf: null }, marken: { mitte: [0, Y0 + 0.05, 0] }, krabbe: kr };
  }

  /* Haltung: hub Leib hoch, nick vorn kippen (−: vorn hoch), roll seitlich, duck geduckt, kneif0/1 Schere links/rechts offen,
     stoss0/1 Schere schnellt flach nach vorn, spreiz Scheren zur Seite gedrückt (drohen), heben = Beine strecken (Leib hoch) */
  function haltung(kr, z, schritt) {
    kr.leib.position.y = Y0 + z.hub - 0.1 * z.duck;
    kr.leib.rotation.set(z.nick + 0.06 * z.duck, 0, z.roll);
    var ph = kr.gang, laeuft = schritt;
    kr.beine.forEach(function (b) {
      var p = ph + (b.k ? Math.PI : 0) + (b.s > 0 ? 0 : Math.PI / 2), auf = Math.max(0, Math.sin(p)) * 0.42 * laeuft, schw = Math.cos(p) * 0.3 * laeuft;
      // Leib hoch: Beine drehen nach unten (Füße bleiben am Boden); geduckt: Beine spreizen flach
      b.g.rotation.set(0, b.s * schw, b.s * (auf - 1.25 * z.hub - 0.9 * z.heben + 0.25 * z.duck));
    });
    kr.scheren.forEach(function (sc, i) {
      var st = i ? z.stoss1 : z.stoss0, kn = i ? z.kneif1 : z.kneif0;
      // die Schere gleicht das Kippen des Leibs aus: sie bleibt flach und vorn unten, zeigt nie nach oben
      sc.arm.rotation.set(-z.nick * 0.95 - 0.06 * z.duck + 0.12 * st, sc.s * (0.45 * z.spreiz - 0.3 * st), 0);
      sc.arm.position.z = sc.z0 + 0.16 * st;
      sc.arm.position.y = -0.05 - 0.04 * st;
      sc.finger.rotation.x = -0.85 * kn;   // beweglicher Finger klappt nach oben auf
    });
  }

  function zeigen(g, dt, u) {
    var m = g.modell, kr = m.krabbe, A = g.A, zs = g.zustand, lauf = Math.min(1, g.tempoJetzt / Math.max(0.5, A.tempo)), ph = g.phase || 1;
    var j = kr.jetzt, a, b, f;
    // in Ruhe klappern die Scheren ab und zu kurz (nicht dauernd – das Feld bleibt ruhig)
    var kl = Math.pow(Math.max(0, Math.sin(u.zeit * 0.8 + g.heim.x * 1.7)), 14);
    var zl = { hub: 0, nick: 0, roll: 0, duck: 0, kneif0: 0.08 + 0.45 * kl, kneif1: 0.08 + 0.45 * Math.pow(Math.max(0, Math.sin(u.zeit * 0.8 + g.heim.x * 1.7 - 0.4)), 14), stoss0: 0, stoss1: 0, spreiz: 0, heben: 0 };
    var schnell = false, gangT = 0;
    if (lauf > 0.08 || zs === 'sturm') { gangT = (8 + 8 * lauf) * (zs === 'sturm' ? 2 : 1); zl.hub = 0.015 * Math.sin(kr.gang * 2); schnell = true; }
    if (zs === 'angriff') {   // Schere auf – flach nach vorn schnellen – zuschnappen (abwechselnd links und rechts)
      if (!kr.warAngriff) kr.seite = 1 - kr.seite;
      var st = clamp(1 - g.zT / 0.6), k = kr.seite;
      if (st < 0.35) { a = weich(st / 0.35); zl['kneif' + k] = a; zl.duck = 0.3 * a; zl.spreiz = 0.15 * a; }
      else { b = weich((st - 0.35) / 0.4); zl['stoss' + k] = Math.sin(b * Math.PI); zl['kneif' + k] = st < 0.55 ? 1 : 0; zl.nick = 0.06 * Math.sin(b * Math.PI); }
      schnell = true;
    } else if (zs === 'sturmVor') { zl.duck = 0.7; zl.spreiz = 0.7; zl.kneif0 = 0.5 + 0.5 * Math.sin(u.zeit * 28); zl.kneif1 = 0.5 + 0.5 * Math.sin(u.zeit * 28 + 1.6); schnell = true; }
    else if (zs === 'stampf') {   // stemmt sich auf den Beinen hoch – und kracht mit Panzer und Scheren auf den Boden
      var sf = clamp(1 - g.zT / g.stampfDauer), bh = sf < 0.78 ? Math.sin(sf / 0.78 * Math.PI / 2) : 1 - (sf - 0.78) / 0.22;
      zl.heben = 0.3 * bh; zl.hub = 0.28 * bh; zl.kneif0 = zl.kneif1 = bh; zl.spreiz = 0.5 * bh;
      if (sf > 0.78) { var e2 = Math.sin(clamp((sf - 0.78) / 0.22) * Math.PI); zl.duck = e2; zl.stoss0 = zl.stoss1 = e2 * 0.6; zl.kneif0 = zl.kneif1 = 0; }
      schnell = true;
    } else if (zs === 'spezial') {
      f = clamp(1 - Math.max(0, g.zT) / g.spezDauer);
      if (g.spezArt === 'seitwaerts') {   // duckt sich, Scheren klappern – rast seitwärts die rote Spur entlang – schüttelt sich
        if (f < 0.4) { a = weich(f / 0.4); zl.duck = 0.5 * a; zl.spreiz = 0.6 * a; zl.kneif0 = 0.5 + 0.5 * Math.sin(u.zeit * 30); zl.kneif1 = 0.5 + 0.5 * Math.sin(u.zeit * 30 + 1.4); }
        else if (f < 0.82) { gangT = 34; zl.duck = 0.25; zl.spreiz = 0.35; zl.hub = 0.02 * Math.sin(kr.gang * 2); zl.kneif0 = zl.kneif1 = 0.8; }
        else { b = weich((f - 0.82) / 0.18); zl.roll = 0.12 * Math.sin(b * Math.PI * 3) * (1 - b); }
      } else if (g.spezArt === 'blasen') {   // pumpt (vorn leicht hoch, wippt), dann ein Ruck nach vorn – die Blasen fliegen
        if (f < 0.5) { a = weich(f / 0.5); zl.nick = -0.12 * a; zl.hub = 0.04 * a + 0.025 * Math.sin(u.zeit * 22) * a; zl.kneif0 = zl.kneif1 = 0.3 * a; zl.spreiz = 0.3 * a; }
        else if (f < 0.66) { b = weich((f - 0.5) / 0.16); zl.nick = -0.12 + 0.24 * b; zl.duck = 0.3 * b; zl.stoss0 = zl.stoss1 = 0.3 * b; }
        else { b = weich((f - 0.66) / 0.34); zl.nick = 0.12 * (1 - b); zl.duck = 0.3 * (1 - b); }
      }
      schnell = true;
    }
    kr.warAngriff = zs === 'angriff';
    kr.gang += dt * gangT;
    var k2 = Math.min(1, dt * (schnell ? 20 : 8));
    for (var key in zl) j[key] += (zl[key] - j[key]) * k2;
    kr.schritt = (kr.schritt || 0) + ((gangT > 0 ? 1 : 0) - (kr.schritt || 0)) * Math.min(1, dt * 10);
    var rollAlt = j.roll; j.roll += g.zuck * 0.12 * g.zuckS;
    haltung(kr, j, kr.schritt); j.roll = rollAlt;
    var sk = A.skala || 1, e = g.erscheinT, s0 = 0.6 + 0.4 * (1 - (1 - e) * (1 - e)), qb = g.blitz * g.blitz * 0.1;
    m.wurzel.position.y = -(1 - e) * (1 - e) * 0.4 + (g.hubY || 0) / sk; m.wurzel.scale.set(s0 * (1 + qb), s0 * (1 - qb), s0 * (1 + qb));
    g.gruppe.updateMatrixWorld(true);
    g.ziel.p.set(0, 0.05, 0.02); kr.leib.localToWorld(g.ziel.p);
  }

  function sterben(g, e, dt) {   // kippt auf die Seite, die Beine knicken ein, die Scheren klappen auf
    var kr = g.modell.krabbe, j = kr.jetzt, k = Math.min(1, dt * 6);
    j.hub += (0.06 - j.hub) * k; j.nick += (0.05 - j.nick) * k; j.duck *= 1 - k; j.spreiz += (0.3 - j.spreiz) * k; j.heben += (-0.5 - j.heben) * k;
    j.kneif0 += (0.7 - j.kneif0) * k; j.kneif1 += (0.7 - j.kneif1) * k; j.stoss0 *= 1 - k; j.stoss1 *= 1 - k;
    j.roll = (g.fallS || 1) * 1.4 * e;
    kr.schritt = (kr.schritt || 0) * (1 - k);
    haltung(kr, j, kr.schritt);
  }

  KK.KRABBE = { bauen: bauen, zeigen: zeigen, sterben: sterben };
})();
/* Kettenkrach – Insel 1: die saftige Weide.
   Wiese mit wehendem Gras und Blumen, Bach mit Holzbrücke und Schilf, Acker der Strohwichte, Eichenhain der Keiler,
   Gatter des Schwarzen Stiers, Tränke zum Verschnaufen, Heuballen, Felsen; rundherum Wasser.
   KK.Welt(szene, renderer) -> { hoehe(x,z), frei(x,z,r), start, traenke, gatter, plaetze, tick(dt, held, kamera, renderer) }
   Alles selbst erzeugt (keine Bilddateien). Gras, Blätter und Schilf: je ein Zeichenaufruf pro Stück Insel. */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T;

  /* ---------- Form der Insel (Meter; Grollo ist 1,3 m groß) ---------- */
  var MX = 0, MZ = -3.2;               // Inselmitte
  var GX = 0, GZ = -11.0, GR = 3.0;    // Gatter des Stiers (Tor nach Süden)
  var TOR_W = 0.34;                     // halbe Torbreite (Winkel)
  var WASSER = -0.28;
  var BRUECKE_B = 0.95;                 // halbe Brückenbreite
  var STEG_Z = -6.0;                    // langer Holzsteg nach Osten zur Insel 2 (Herbstwald)
  var MEIDEN1 = function () { return false; };   // Platz für Stege zu Bonus-Inseln (kette-bonus.js) – dort keine Bäume, Felsen, Heuballen, kein Gras
  function glatt(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function randR(a) { return 12.9 + 1.15 * Math.sin(3 * a + 1.0) + 0.65 * Math.sin(5 * a + 2.2) + 0.3 * Math.sin(9 * a + 0.4); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }   // > 0: Meter bis zum Ufer
  function bachZ(x) { return -1.9 + 0.7 * Math.sin(x * 0.33 + 0.6) + 0.25 * Math.sin(x * 0.9); }
  var BZ0 = bachZ(0);
  var WEG = [[0.3, 9.2], [0.6, 6.0], [0.0, 3.6], [-0.4, 1.6], [0.0, BZ0 + 1.6], [0.0, BZ0 - 1.6], [0.7, -5.6], [0.2, -7.2], [0.0, GZ + GR + 0.2]];
  function segAbst(px, pz, ax, az, bx, bz) {
    var vx = bx - ax, vz = bz - az, l = vx * vx + vz * vz, t = l ? Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / l)) : 0;
    return Math.hypot(px - ax - vx * t, pz - az - vz * t);
  }
  function wegAbst(x, z) { var m = 1e9; for (var i = 0; i < WEG.length - 1; i++) m = Math.min(m, segAbst(x, z, WEG[i][0], WEG[i][1], WEG[i + 1][0], WEG[i + 1][1])); return m; }
  var ACKER = { x: -4.7, z: 2.7, hb: 3.1, ht: 1.85, w: 0.1 };
  function ackerLokal(x, z) { var dx = x - ACKER.x, dz = z - ACKER.z, c = Math.cos(ACKER.w), s = Math.sin(ACKER.w); return [dx * c - dz * s, dx * s + dz * c]; }
  function ackerWert(x, z) { var l = ackerLokal(x, z); return glatt(0.25, -0.1, Math.abs(l[0]) - ACKER.hb) * glatt(0.25, -0.1, Math.abs(l[1]) - ACKER.ht); }
  function bachAbst(x, z) { return Math.abs(z - bachZ(x)); }
  function gatterAbst(x, z) { return Math.hypot(x - GX, z - GZ); }

  function grund(x, z) {
    var h = 0.12 + 0.15 * Math.sin(x * 0.29 + 0.4) * Math.cos(z * 0.25 - 0.3) + 0.07 * Math.sin(x * 0.71 + z * 0.53) + 0.03 * Math.sin(x * 1.7 - z * 1.3);
    h -= 0.03 * glatt(0.95, 0.25, wegAbst(x, z));                       // Weg leicht ausgetreten
    h += (0.1 - h) * glatt(GR + 1.5, GR - 0.2, gatterAbst(x, z));       // im Gatter eben
    var a = ackerWert(x, z); if (a > 0) { var l = ackerLokal(x, z); h += a * 0.035 * Math.sin(l[1] * Math.PI / 0.3); }   // Furchen
    var rinne = glatt(1.3, 0.35, bachAbst(x, z)); h = h * (1 - rinne) - 0.62 * rinne;
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.25 * u;
    return h;
  }
  function deckY(z) { var t = (z - BZ0) / 1.65; return 0.2 + 0.12 * Math.max(0, 1 - t * t); }
  function aufBruecke(x, z) { return Math.abs(x) < BRUECKE_B && Math.abs(z - BZ0) < 1.65; }
  function hoehe(x, z) { var h = grund(x, z); return aufBruecke(x, z) ? Math.max(h, deckY(z)) : h; }

  /* ---------- Platz für Gegner und Dinge ---------- */
  var PLAETZE = {
    start: [0.2, 6.0],
    traenke: [2.5, 5.4],
    wichte: [[-6.3, 2.3, 1], [-3.3, 3.9, 1], [-2.3, 1.5, 2], [-5.7, 4.0, 2], [-4.4, 1.3, 3], [4.3, 2.3, 3], [6.0, 4.0, 4], [3.5, 0.5, 5], [7.2, 1.0, 6]],
    keiler: [[-5.2, -5.0, 8], [4.8, -5.6, 10], [-7.2, -8.2, 12], [6.4, -8.6, 14], [-3.0, -7.4, 16]],
    stier: [GX, GZ - 0.4, 30]
  };
  var HINDERNISSE = [];   // { x, z, r }
  var ZAUN = [];          // Strecken { ax, az, bx, bz }

  function frei(x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    if (bachAbst(x, z) < 0.95 + r) { if (!(Math.abs(x) < BRUECKE_B - 0.22 && Math.abs(z - BZ0) < 1.75)) return false; }
    var gd = gatterAbst(x, z);
    if (Math.abs(gd - GR) < r + 0.1) {
      var a = Math.atan2(z - GZ, x - GX), da = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
      if (Math.abs(da) > TOR_W - 0.05) return false;
    }
    for (var i = 0; i < HINDERNISSE.length; i++) { var o = HINDERNISSE[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    for (i = 0; i < ZAUN.length; i++) { var s = ZAUN[i]; if (segAbst(x, z, s.ax, s.az, s.bx, s.bz) < r + 0.07) return false; }
    return true;
  }

  /* ---------- Zufall + Rauschen (fest, damit die Insel immer gleich aussieht) ---------- */
  function zufall(s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  function hash2(ix, iz) { var h = ix * 374761393 + iz * 668265263; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
  function vrausch(x, z) {
    var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    var a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  }
  function fbm(x, z, o) { var s = 0, a = 0.5, f = 1, n = 0; for (var i = 0; i < (o || 3); i++) { s += a * vrausch(x * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }

  /* ---------- Shader-Bausteine ---------- */
  var U = { uZeit: { value: 0 }, uHeld: { value: null }, uLoch: { value: null }, uLochZ: { value: 1 },
    uNacht: { value: 0 } };   // 1 = Nacht-Ansicht: Boden fast schwarz, alles darauf bleibt hell (sein Wunsch 13.12., entdeckt durch einen Handy-Fehler)
  var GLSL_LOCH = [
    'if ( uLoch.z > 0.0 ) {',
    '  float kkLd = length( gl_FragCoord.xy - uLoch.xy );',
    '  if ( kkLd < uLoch.z && gl_FragCoord.z < uLochZ ) {',
    '    float kkDh = fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) );',
    '    if ( kkDh < 0.82 * smoothstep( uLoch.z, uLoch.z * 0.5, kkLd ) ) discard;',
    '  }',
    '}'].join('\n');
  /* Durchsicht: Bäume vor Grollo werden rund um ihn herum gerastert durchsichtig – er verschwindet nie dahinter */
  function durchsicht(m) {
    var alt = m.onBeforeCompile, altKey = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : function () { return ''; };
    m.onBeforeCompile = function (sh, r) {
      if (alt) alt(sh, r);
      sh.uniforms.uLoch = U.uLoch; sh.uniforms.uLochZ = U.uLochZ;
      sh.fragmentShader = 'uniform vec3 uLoch;\nuniform float uLochZ;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + GLSL_LOCH);
    };
    m.customProgramCacheKey = function () { return altKey() + '-loch'; };
    return m;
  }
  /* Wind (+ Grollo drückt das Gras beiseite): für Gras, Schilf, Blumen; Höhe = Modell-y */
  function wind(m, hoch, stark) {
    var alt = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (alt) alt(sh, r);
      sh.uniforms.uZeit = U.uZeit; sh.uniforms.uHeld = U.uHeld;
      sh.vertexShader = 'uniform float uZeit;\nuniform vec3 uHeld;\n' + sh.vertexShader.replace('#include <project_vertex>', [
        'vec4 mvPosition = vec4( transformed, 1.0 );',
        '#ifdef USE_INSTANCING',
        'mvPosition = instanceMatrix * mvPosition;',
        '#endif',
        'float kkH = clamp( max( 0.0, transformed.y ) / ' + hoch.toFixed(3) + ', 0.0, 1.6 );',
        'vec2 kkW = vec2( sin( uZeit * 1.6 + mvPosition.x * 0.5 + mvPosition.z * 0.3 ) + 0.4 * sin( uZeit * 3.7 + mvPosition.x * 2.1 ), 0.5 * sin( uZeit * 1.3 + mvPosition.z * 0.6 ) );',
        'mvPosition.xz += kkW * ' + stark.toFixed(3) + ' * kkH * kkH;',
        'vec2 kkD = mvPosition.xz - uHeld.xz; float kkL = length( kkD );',
        'float kkP = smoothstep( 0.62, 0.12, kkL ) * kkH;',
        'mvPosition.xz += kkD / max( kkL, 0.001 ) * 0.13 * kkP * kkH; mvPosition.y -= 0.35 * ' + hoch.toFixed(3) + ' * kkP * kkH;',
        'mvPosition = modelViewMatrix * mvPosition;',
        'gl_Position = projectionMatrix * mvPosition;'].join('\n'));
    };
    var altKey = m.customProgramCacheKey ? m.customProgramCacheKey.bind(m) : function () { return ''; };
    m.customProgramCacheKey = function () { return altKey() + '-wind' + hoch + stark; };
    return m;
  }

  /* ---------- Geometrie-Helfer ---------- */
  function zusammen(teile) {   // [{ g, m: Matrix4|null }] -> eine Geometrie (position, normal, color)
    var P = [], N = [], C = [], I = [], basis = 0, v = new T.Vector3(), nm = new T.Matrix3();
    teile.forEach(function (t) {
      var g = t.g.index ? t.g : t.g, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
      if (t.m) nm.getNormalMatrix(t.m);
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i); if (t.m) v.applyMatrix4(t.m); P.push(v.x, v.y, v.z);
        v.fromBufferAttribute(nor, i); if (t.m) v.applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        if (col) C.push(col.getX(i), col.getY(i), col.getZ(i)); else C.push(1, 1, 1);
      }
      if (g.index) for (i = 0; i < g.index.count; i++) I.push(basis + g.index.getX(i)); else for (i = 0; i < pos.count; i++) I.push(basis + i);
      basis += pos.count;
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); out.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    out.setIndex(I); return out;
  }
  /* viele kleine Teile (Bretter, Latten …) je Material zu einem Stück verschmelzen: spart Zeichen-Aufrufe (Akku, Handy).
     Teile mit Bild (map) bleiben einzeln, weil zusammen() keine Bild-Koordinaten mitnimmt. */
  function verschmelzen(g) {
    g.updateMatrixWorld(true);
    var inv = new T.Matrix4().copy(g.matrixWorld).invert(), gruppen = new Map(), weg = [];
    g.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.material.map) return;
      var l = gruppen.get(o.material); if (!l) gruppen.set(o.material, l = []);
      l.push({ g: o.geometry, m: new T.Matrix4().multiplyMatrices(inv, o.matrixWorld) }); weg.push(o);
    });
    weg.forEach(function (o) { o.parent.remove(o); });
    gruppen.forEach(function (l, mat) { var m = new T.Mesh(zusammen(l), mat); m.castShadow = m.receiveShadow = true; g.add(m); });
    return g;
  }
  function farbeLin(hex) { return new T.Color(hex); }   // three rechnet Hex-Farben linear um

  /* ======================================================================== */
  function Welt(szene, renderer) {
    T = window.THREE;
    var self = this, zf = zufall(20261213);
    U.uHeld.value = new T.Vector3(0, -9, 0); U.uLoch.value = new T.Vector3(0, 0, 0);
    this.hoehe = hoehe; this.frei = frei; this.kueste = kueste; this.wasser = WASSER;
    this.start = new T.Vector3(PLAETZE.start[0], 0, PLAETZE.start[1]);
    this.traenke = new T.Vector3(PLAETZE.traenke[0], 0, PLAETZE.traenke[1]);
    this.gatter = { x: GX, z: GZ, r: GR }; this.plaetze = PLAETZE; this.durchsicht = durchsicht; this.U = U;

    // Bonus-Inseln (kette-bonus.js): ihre Stege brauchen schon beim Bauen der Hauptinseln freien Platz am Anleger
    var BON = KK.BonusInsel && KK.INSELBAU ? (KK.BONUS_INSELN || []) : [];
    function bonusZonen(n, lageN) { return BON.filter(function (b) { return b.an.indexOf(n) >= 0; }).map(function (b) { return KK.INSELBAU.stegZone(lageN, KK.BONUS_ANKER(b, n)); }); }
    function mitBonus(n, lageN, opts) {   // „meiden“ und „nachbar“ einer Hauptinsel um die Bonus-Inseln erweitern
      var zs = bonusZonen(n, lageN), m0 = opts.meiden, n0 = opts.nachbar, nb = BON.map(function (b) { return b.kueste; });
      return { meiden: function (x, z) { if (m0 && m0(x, z)) return true; for (var i = 0; i < zs.length; i++) if (zs[i](x, z)) return true; return false; },
        nachbar: function (x, z) { var k = n0 ? n0(x, z) : -1e9; for (var i = 0; i < nb.length; i++) k = Math.max(k, nb[i](x, z)); return k; } };
    }
    var z1 = bonusZonen(1, { mx: MX, mz: MZ, kueste: kueste });
    MEIDEN1 = function (x, z) { for (var i = 0; i < z1.length; i++) if (z1[i](x, z)) return true; return false; };
    this.himmel(szene, renderer);
    this.boden(szene, renderer, zf);
    this.wasserBauen(szene);
    this.dinge(szene, zf);          // vor dem Gras: Hindernisse halten das Gras frei
    this.muehle(szene, zf);         // Wahrzeichen: alte Windmühle hinten links (steht still – das Feld bleibt ruhig)
    this.grasBauen(szene, zf);
    this.baeume(szene, zf);
    // Inseln für die Karte (Umriss, gemaltes Bodenbild, Wahrzeichen)
    this.inseln = [{ nr: 1, name: 'El Prado Jugoso', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE, offen: true,
      baeume: this.baumOrte.map(function (b) { return [b.x, b.z, b.r]; }), farbeBaum: '#3f6e22',
      orte: [{ art: 'traenke', x: PLAETZE.traenke[0], z: PLAETZE.traenke[1] }, { art: 'gatter', x: GX, z: GZ, r: GR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'bach', punkte: (function () { var p = []; for (var x = -15; x <= 15; x += 1) p.push([x, bachZ(x)]); return p; })() },
        { art: 'bruecke', punkte: [[0, BZ0 - 1.7], [0, BZ0 + 1.7]] }] }];
    this.heilOrte = [{ x: this.traenke.x, z: this.traenke.z, r: 1.6, heim: [this.traenke.x - 0.9, this.traenke.z + 0.5] }];
    this.inselBei = function () { return 1; };
    this.mehrInseln = [];   // Inseln ab Nr. 3 (kette-insel3.js …), jede mit eigenem Steg von der vorigen
    // Insel 2 (Herbstwald) mit langem Steg: Höhe und „frei“ werden aus beiden Inseln zusammengesetzt
    if (KK.Insel2) {
      var mehr = (KK.INSELN_MEHR || []).slice().sort(function (a, b) { return a.nr - b.nr; }), IB = KK.INSELBAU;
      var n3 = mehr.length && mehr[0].nr === 3 ? mehr[0] : null;
      var i2 = this.insel2 = new KK.Insel2(szene, renderer, zf, mitBonus(2, KK.Insel2.lage, n3 ? { meiden: IB.stegZone(KK.Insel2.lage, n3), nachbar: n3.kueste } : {}));
      var h1 = hoehe, f1 = frei, GRENZE = i2.grenze;
      this.hoehe = function (x, z) { var s = i2.stegHoehe(x, z), h = x > GRENZE ? i2.hoehe(x, z) : h1(x, z); return s === null ? h : Math.max(h, s); };
      this.frei = function (x, z, r) { var s = i2.stegFrei(x, z, r); if (s !== null) return s; return x > GRENZE ? i2.frei(x, z, r) : f1(x, z, r); };
      this.inselBei = function (x) { return x > GRENZE ? 2 : 1; };
      this.baumOrte = this.baumOrte.concat(i2.baumOrte);
      this.inseln.push(i2.info);
      this.heilOrte.push(i2.quelle);
      this.wahrzeichen = (this.wahrzeichen || []).concat(i2.wahrzeichen || []);
      this.inseln[0].linien.push({ art: 'steg', punkte: [[i2.steg.x1, i2.steg.z], [i2.steg.x2, i2.steg.z]] });
      // Inseln 3, 4, …: jede wird an die vorige angehängt
      var vorige = i2, ex = this.mehrInseln;
      mehr.forEach(function (m, k) {
        var nach = mehr[k + 1] && mehr[k + 1].nr === m.nr + 1 ? mehr[k + 1] : null;
        var ins = m.bauen(szene, renderer, self, vorige, mitBonus(m.nr, m, nach ? { meiden: IB.stegZone(m, nach), nachbar: nach.kueste } : {}));
        ex.push(ins); vorige = ins;
        self.baumOrte = self.baumOrte.concat(ins.baumOrte || []);
        self.inseln.push(ins.info);
        self.heilOrte.push(ins.quelle);
        self.wahrzeichen = self.wahrzeichen.concat(ins.wahrzeichen || []);
      });
      if (ex.length) {
        var hB = this.hoehe, fB = this.frei, iB = this.inselBei;
        var welche = function (x, z) {   // welche der neuen Inseln hier „zuständig“ ist (die mit der nächsten Küste), sonst -1
          var best = -1, bk = -1e9;
          for (var i = 0; i < ex.length; i++) { var e = ex[i]; if (Math.abs(x - e.mx) > e.R + 6 || Math.abs(z - e.mz) > e.R + 6) continue; var k = e.kueste(x, z); if (k > bk) { bk = k; best = i; } }
          if (best < 0) return -1;
          return Math.max(kueste(x, z), i2.kueste(x, z)) >= bk ? -1 : best;
        };
        this.hoehe = function (x, z) {
          var w = welche(x, z), h = w < 0 ? hB(x, z) : ex[w].hoehe(x, z);
          for (var i = 0; i < ex.length; i++) { var s = ex[i].steg.hoehe(x, z); if (s !== null) return Math.max(h, s); }
          return h;
        };
        this.frei = function (x, z, r) {
          for (var i = 0; i < ex.length; i++) { var s = ex[i].steg.frei(x, z, r); if (s !== null) return s; }
          var w = welche(x, z); return w < 0 ? fB(x, z, r) : ex[w].frei(x, z, r);
        };
        this.inselBei = function (x, z) { var w = welche(x, z === undefined ? 0 : z); return w < 0 ? iB(x, z) : ex[w].nr; };
      }
    }
    // Bonus-Inseln (ab Nr. 101): Steinbruch in der Mitte mit Stegen zu allen Inseln, dazu je eine kleine an Insel 2, 3, 4
    this.bonusInseln = [];
    if (BON.length) {
      var hA = this.hoehe, fA = this.frei, iA = this.inselBei, alleH = [{ nr: 1, mx: MX, mz: MZ, kueste: kueste, hoehe: hA }], bx = this.bonusInseln;
      if (this.insel2) alleH.push({ nr: 2, mx: KK.Insel2.lage.mx, mz: KK.Insel2.lage.mz, kueste: this.insel2.kueste, hoehe: hA });
      this.mehrInseln.forEach(function (e) { alleH.push({ nr: e.nr, mx: e.mx, mz: e.mz, kueste: e.kueste, hoehe: hA }); });
      BON.forEach(function (d) {
        var an = alleH.filter(function (h) { return d.an.indexOf(h.nr) >= 0; }); if (!an.length) return;   // Hauptinsel fehlt (noch): dann auch keine Bonus-Insel
        var b = new KK.BonusInsel(szene, renderer, self, d, an, alleH);
        bx.push(b); self.inseln.push(b.info); self.heilOrte.push(b.quelle);
        self.wahrzeichen = (self.wahrzeichen || []).concat(b.wahrzeichen || []); self.baumOrte = self.baumOrte.concat(b.baumOrte || []);
      });
      if (bx.length) {
        var bonusBei = function (x, z) {   // Wasser zu den Hauptinseln ist überall mindestens 4,5 m breit: bis 2 m vor dem Ufer gehört es zur Bonus-Insel
          for (var i = 0; i < bx.length; i++) { var b = bx[i]; if (Math.abs(x - b.mx) > b.R + 3 || Math.abs(z - b.mz) > b.R + 3) continue; if (b.kueste(x, z) > -2) return b; }
          return null;
        };
        this.hoehe = function (x, z) {
          var b = bonusBei(x, z), h = b ? b.hoehe(x, z) : hA(x, z);
          for (var i = 0; i < bx.length; i++) for (var j = 0; j < bx[i].stege.length; j++) { var s = bx[i].stege[j].hoehe(x, z); if (s !== null) return Math.max(h, s); }
          return h;
        };
        this.frei = function (x, z, r) {
          for (var i = 0; i < bx.length; i++) for (var j = 0; j < bx[i].stege.length; j++) { var s = bx[i].stege[j].frei(x, z, r); if (s !== null) return s; }
          var b = bonusBei(x, z); return b ? b.frei(x, z, r) : fA(x, z, r);
        };
        this.inselBei = function (x, z) { var b = bonusBei(x, z === undefined ? 0 : z); return b ? b.nr : iA(x, z); };
      }
    }
  }
  /* Insel Nummer n (1 = Weide, 2 = Herbstwald, 3 … aus mehrInseln, ab 101 Bonus-Inseln) – fürs Spiel: Steg, Plätze, Texte */
  Welt.prototype.insel = function (n) {
    if (n >= 100) return (this.bonusInseln || []).filter(function (b) { return b.nr === n; })[0] || null;
    return n === 2 ? this.insel2 : n >= 3 ? this.mehrInseln[n - 3] || null : null;
  };
  Welt.prototype.anzahl = function () { return this.insel2 ? 2 + this.mehrInseln.length : 1; };

  /* ---------- Himmel, Licht-Umgebung, Sonne ---------- */
  Welt.prototype.himmel = function (szene, r) {
    var hs = new T.Scene(), geo = new T.SphereGeometry(50, 48, 24), pos = geo.attributes.position, cols = [];
    var oben = new T.Color(0x3f7fd0), hor = new T.Color(0xd8ecf8), unten = new T.Color(0x5d7a48), c = new T.Color();
    for (var i = 0; i < pos.count; i++) { var y = pos.getY(i) / 50; if (y > 0) c.copy(hor).lerp(oben, Math.pow(y, 0.6)); else c.copy(hor).lerp(unten, Math.min(1, -y * 5)); cols.push(c.r, c.g, c.b); }
    geo.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    hs.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    var so = new T.Mesh(new T.SphereGeometry(3, 16, 8), new T.MeshBasicMaterial({ color: new T.Color(1, 0.95, 0.82).multiplyScalar(30) }));
    so.position.set(-20, 32, 24); hs.add(so);
    [[-24, 16, 26, 30, 7, 2.2], [26, 18, -20, 36, 6, 1.8], [8, 22, -40, 44, 8, 1.6], [34, 12, 18, 26, 5, 2]].forEach(function (b) {   // Wolkenbänder: Metall spiegelt helle Wolken
      var m = new T.Mesh(new T.PlaneGeometry(b[3], b[4]), new T.MeshBasicMaterial({ color: new T.Color(1, 1, 1).multiplyScalar(b[5]), side: T.DoubleSide }));
      m.position.set(b[0], b[1], b[2]); m.lookAt(0, 0, 0); hs.add(m);
    });
    var pm = new T.PMREMGenerator(r); szene.environment = pm.fromScene(hs, 0.03).texture; szene.environmentIntensity = 0.55;
    var cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; var g = cv.getContext('2d');
    var gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3d7fd4'); gr.addColorStop(0.6, '#9cc8ee'); gr.addColorStop(1, '#dcefff');
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256); var bt = new T.CanvasTexture(cv); bt.colorSpace = T.SRGBColorSpace; szene.background = bt;
    szene.fog = new T.Fog(0xcfe4f2, 22, 60);
  };

  /* ---------- Boden: gemalte Wiese, Wege, Acker, Ufer, Bachbett; feine Struktur + ziehende Wolkenschatten ---------- */
  var X0 = -17, Z0 = -20, GROESSE = 34;
  Welt.prototype.boden = function (szene, r, zf) {
    // 1) Grundfarbe je Punkt (1024²)
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data;
    var GRAS1 = [0.19, 0.35, 0.065], GRAS2 = [0.3, 0.48, 0.09], TROCKEN = [0.44, 0.45, 0.15], KLEE = [0.13, 0.28, 0.055];
    var ERDE = [0.33, 0.22, 0.12], ERDE2 = [0.24, 0.16, 0.085], FURCHE = [0.16, 0.1, 0.055], SAND = [0.58, 0.49, 0.33], NASS = [0.32, 0.26, 0.17];
    var KIES = [0.33, 0.31, 0.27], TIEF = [0.12, 0.2, 0.19], SCHLAMM = [0.2, 0.19, 0.09];
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE;
        var n1 = fbm(x * 0.35, z * 0.35, 3), n2 = fbm(x * 1.7 + 30, z * 1.7, 2), n3 = vrausch(x * 6, z * 6);
        var f = mix(GRAS1, GRAS2, Math.min(1, Math.max(0, (n1 - 0.3) * 2)));
        f = mix(f, TROCKEN, glatt(0.62, 0.8, fbm(x * 0.22 + 7, z * 0.22, 2)) * 0.55);
        f = mix(f, KLEE, glatt(0.58, 0.72, n2) * 0.5);
        f = mix(f, [f[0] * 0.8, f[1] * 0.86, f[2] * 0.8], n3 * 0.5);
        var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.35;
        if (wr < 0.95) {
          var e = mix(ERDE, ERDE2, n3 * 0.6 + glatt(0.15, 0.0, Math.abs(Math.abs(w) - 0.28)) * 0.5);   // zwei Fahrspuren
          f = mix(f, e, glatt(0.95, 0.5, wr) * (0.85 + 0.15 * n3));
        }
        var ak = ackerWert(x, z);
        if (ak > 0) { var l = ackerLokal(x, z), fu = 0.5 + 0.5 * Math.sin(l[1] * Math.PI / 0.3); f = mix(f, mix(FURCHE, ERDE, fu * 0.8 + n3 * 0.2), ak); if (fu > 0.75 && n2 > 0.55) f = mix(f, [0.3, 0.45, 0.14], ak * 0.6); }
        var gd = gatterAbst(x, z);
        if (gd < GR + 0.5) { var gt = glatt(GR + 0.5, GR - 0.3, gd); f = mix(f, mix(ERDE2, ERDE, n2), gt * (0.65 + 0.35 * glatt(0.4, 0.7, n1))); }
        var s = bachAbst(x, z);
        if (s < 1.8) { f = mix(f, SCHLAMM, glatt(1.8, 1.0, s) * 0.55); f = mix(f, mix(KIES, NASS, n3), glatt(1.1, 0.75, s)); f = mix(f, mix(TIEF, KIES, n2 * 0.6), glatt(0.75, 0.2, s)); }
        var k = kueste(x, z);
        if (k < 2.2) {
          f = mix(f, mix(SAND, KIES, glatt(0.5, 0.8, n2) * 0.6), glatt(2.2, 1.3, k + (n1 - 0.5) * 0.6));
          f = mix(f, NASS, glatt(1.0, 0.45, k) * 0.8);
          f = mix(f, mix([0.42, 0.42, 0.33], TIEF, glatt(0.2, -2.5, k)), glatt(0.45, -0.3, k));
        }
        var o = (py * N + px) * 4;
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // 2) feine Dinge auf 2048²: Kiesel an Ufer und Weg, Hufspuren im Gatter, Laub unter Bäumen
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    for (var i = 0; i < 5200; i++) {
      var x = X0 + zf() * GROESSE, z = Z0 + zf() * GROESSE, k = kueste(x, z), w = wegAbst(x, z), s = bachAbst(x, z);
      var ufer = k > 0.1 && k < 1.6, amWeg = w < 0.75, amBach = s > 0.25 && s < 1.15;
      if (!(ufer || (amWeg && zf() < 0.4) || amBach)) continue;
      var p = wp(x, z), rr = 1.2 + zf() * (ufer ? 4 : 2.6);
      g2.globalAlpha = 0.5; g2.fillStyle = '#2a2116'; g2.beginPath(); g2.ellipse(p[0] + 0.8, p[1] + 1.2, rr * 1.1, rr * 0.8, 0, 0, 7); g2.fill();
      g2.globalAlpha = 0.85; g2.fillStyle = ['#9c9381', '#857b6a', '#b0a58e', '#6f675a'][i % 4]; g2.beginPath(); g2.ellipse(p[0], p[1], rr, rr * 0.72, zf() * 3, 0, 7); g2.fill();
    }
    for (i = 0; i < 160; i++) {   // Hufabdrücke im Gatter
      var a = zf() * 6.283, rr2 = Math.sqrt(zf()) * (GR - 0.2), q = wp(GX + Math.cos(a) * rr2, GZ + Math.sin(a) * rr2);
      g2.globalAlpha = 0.35; g2.fillStyle = '#2c2015';
      g2.beginPath(); g2.ellipse(q[0] - 2.2, q[1], 2, 3, 0, 0, 7); g2.fill(); g2.beginPath(); g2.ellipse(q[0] + 2.2, q[1], 2, 3, 0, 0, 7); g2.fill();
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 220, grund);
    // Meeresgrund weit draußen (unter dem Wasser, damit es bis zum Horizont nicht leer ist)
    var weit = new T.Mesh(new T.PlaneGeometry(220, 220), new T.MeshStandardMaterial({ color: 0x2f4a44, roughness: 1 })); weit.rotation.x = -Math.PI / 2; weit.position.y = -1.6; szene.add(weit);
  };

  /* Boden-Netz aus einem gemalten Bild (x0/z0/groesse in Metern): Höhen aus grund(), feine Körnung + ziehende Wolkenschatten im Shader */
  var DETAIL = null;
  function bodenNetz(szene, r, cv2, X0, Z0, GROESSE, SEG, grund, koernung) {   // koernung: wie stark die feine Körnung durchscheint (Schnee: schwach, sonst sieht man ihr Muster)
    var tex = new T.CanvasTexture(cv2); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = r.capabilities.getMaxAnisotropy(); tex.generateMipmaps = true;
    var det = DETAIL || (DETAIL = detailBild());
    var geo = new T.PlaneGeometry(GROESSE, GROESSE, SEG, SEG); geo.rotateX(-Math.PI / 2); geo.translate(X0 + GROESSE / 2, 0, Z0 + GROESSE / 2);
    var pa = geo.attributes.position;
    for (var i = 0; i < pa.count; i++) pa.setY(i, grund(pa.getX(i), pa.getZ(i)));
    geo.computeVertexNormals();
    var mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.93, metalness: 0 });
    var wieDicht = (57 * GROESSE / 34).toFixed(2), wolkeS = (1.3 * GROESSE / 34).toFixed(3), K = (koernung === undefined ? 1 : koernung).toFixed(2);   // Körnung + Wolken gleich groß wie auf Insel 1
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uDetail = { value: det }; sh.uniforms.uZeit = U.uZeit; sh.uniforms.uNacht = U.uNacht;
      sh.fragmentShader = 'uniform sampler2D uDetail;\nuniform float uZeit;\nuniform float uNacht;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', [
          '#include <map_fragment>',
          'float kkD1 = texture2D( uDetail, vMapUv * ' + wieDicht + ' ).r, kkD2 = texture2D( uDetail, vMapUv * 13.0 + 0.37 ).r;',
          'float kkFade = clamp( 1.0 - length( fwidth( vMapUv * ' + wieDicht + ' ) ) * 1.2, 0.0, 1.0 );',
          'diffuseColor.rgb *= mix( 1.0, ( 0.78 + 0.44 * kkD1 ), kkFade * ' + K + ' ) * ( 1.0 + ( 0.2 * kkD2 - 0.1 ) * ' + K + ' );',
          'float kkWolke = smoothstep( 0.5, 0.78, texture2D( uDetail, vMapUv * ' + wolkeS + ' + uZeit * vec2( 0.0035, 0.002 ) ).g );',
          'diffuseColor.rgb *= 1.0 - 0.2 * kkWolke;',
          'diffuseColor.rgb *= mix( 1.0, 0.03, uNacht );'].join('\n'))   // wie auf seinem Handybild: fast schwarz, Wege nur noch zu ahnen
        .replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          '{ float kkH = kkD1 * 0.7 + kkD2 * 0.3; vec3 kkPv = -vViewPosition; vec3 kkDx = dFdx( kkPv ), kkDy = dFdy( kkPv );',
          '  vec3 kkR1 = cross( kkDy, normal ), kkR2 = cross( normal, kkDx ); float kkDet = dot( kkDx, kkR1 );',
          '  vec3 kkG = sign( kkDet ) * ( dFdx( kkH ) * kkR1 + dFdy( kkH ) * kkR2 ) * 0.006 * kkFade * ' + K + ';',
          '  normal = normalize( abs( kkDet ) * normal - kkG ); }'].join('\n'));
    };
    mat.customProgramCacheKey = function () { return 'kk-boden1-' + wieDicht + '-' + K; };
    // Akku (13.12.): der Boden in 4×4 Stücken – gezeichnet wird nur, was gerade im Bild ist (vorher immer die ganze Insel,
    // auch die Nachbarinsel). Die Stücke teilen sich Punkte, Farben und Material, sehen also genau gleich aus.
    var boden = new T.Group(), idx = geo.index.array, KT = 4;
    for (var ty = 0; ty < KT; ty++) for (var tx = 0; tx < KT; tx++) {
      var ix0 = Math.round(SEG * tx / KT), ix1 = Math.round(SEG * (tx + 1) / KT), iy0 = Math.round(SEG * ty / KT), iy1 = Math.round(SEG * (ty + 1) / KT);
      var teil = new Uint32Array((ix1 - ix0) * (iy1 - iy0) * 6), n = 0, box = new T.Box3(), v = new T.Vector3();
      for (var iy = iy0; iy < iy1; iy++) for (var ix = ix0; ix < ix1; ix++) {
        var o = (iy * SEG + ix) * 6;
        for (var q = 0; q < 6; q++) { var pi = idx[o + q]; teil[n++] = pi; box.expandByPoint(v.fromBufferAttribute(pa, pi)); }
      }
      var tg = new T.BufferGeometry();
      tg.setAttribute('position', pa); tg.setAttribute('normal', geo.attributes.normal); tg.setAttribute('uv', geo.attributes.uv);
      tg.setIndex(new T.BufferAttribute(teil, 1));
      tg.boundingBox = box; tg.boundingSphere = box.getBoundingSphere(new T.Sphere());   // eigene Grenzen je Stück (sonst zählt die ganze Insel)
      var stueck = new T.Mesh(tg, mat); stueck.receiveShadow = true; boden.add(stueck);
    }
    szene.add(boden);
    return boden;
  }
  function detailBild() {
    // Detail-Bild (kachelbar): r = feine Körnung, g = große weiche Flecken (Wolkenschatten)
    var D = 256, dc = document.createElement('canvas'); dc.width = dc.height = D; var dg = dc.getContext('2d'), di = dg.createImageData(D, D);
    function kachel(u, v, f) {   // periodisches Rauschen aus Sinus mit ganzzahligen Frequenzen
      var s = 0; for (var o = 0; o < 5; o++) { var fr = f * (o + 1), ph = o * 1.7; s += Math.sin(6.283 * (u * fr + Math.sin(6.283 * v * (o % 3 + 1) + ph) * 0.15) + ph) * Math.sin(6.283 * (v * fr + Math.sin(6.283 * u * (o % 2 + 1)) * 0.15) + ph * 2) / (o + 1); }
      return 0.5 + 0.35 * s;
    }
    for (var yy = 0; yy < D; yy++) for (var xx = 0; xx < D; xx++) {
      var u = xx / D, v = yy / D, oi = (yy * D + xx) * 4;
      var fein = 0.55 * kachel(u, v, 7) + 0.3 * kachel(u + 0.3, v + 0.7, 17) + 0.15 * hash2(xx, yy);
      di.data[oi] = Math.max(0, Math.min(255, fein * 255)); di.data[oi + 1] = Math.max(0, Math.min(255, kachel(u + 0.5, v, 1) * 255)); di.data[oi + 2] = 128; di.data[oi + 3] = 255;
    }
    dg.putImageData(di, 0, 0);
    var det = new T.CanvasTexture(dc); det.wrapS = det.wrapT = T.RepeatWrapping; det.anisotropy = 8;
    return det;
  }

  /* ---------- Wasser: See rundherum + Bach; kleine Wellen, spiegelt den Himmel, flach durchsichtig ---------- */
  Welt.prototype.wasserBauen = function (szene) {
    var m = new T.MeshStandardMaterial({ color: 0x2c6d7a, roughness: 0.07, metalness: 0.05, transparent: true, opacity: 0.8, envMapIntensity: 1.25 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = U.uZeit;
      sh.vertexShader = 'varying vec3 vKkW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkW = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
      sh.fragmentShader = 'varying vec3 vKkW;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 q = vKkW.xz; float t = uZeit;',
        '  vec2 g = vec2( 0.0 );',
        '  g += vec2( 0.9, 0.4 ) * cos( dot( q, vec2( 0.9, 0.4 ) ) * 2.1 + t * 1.3 ) * 0.035;',
        '  g += vec2( -0.5, 0.8 ) * cos( dot( q, vec2( -0.5, 0.8 ) ) * 3.3 + t * 1.7 ) * 0.025;',
        '  g += vec2( 0.2, -0.95 ) * cos( dot( q, vec2( 0.2, -0.95 ) ) * 5.7 + t * 2.3 ) * 0.016;',
        '  g += vec2( 0.7, 0.7 ) * cos( dot( q, vec2( 0.7, 0.7 ) ) * 11.0 + t * 3.1 ) * 0.008;',
        '  vec3 nW = normalize( vec3( -g.x, 1.0, -g.y ) );',
        '  normal = normalize( ( viewMatrix * vec4( nW, 0.0 ) ).xyz ); }'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'kk-wasser1'; };
    var w = new T.Mesh(new T.PlaneGeometry(220, 220, 1, 1), m); w.rotation.x = -Math.PI / 2; w.position.y = WASSER; w.renderOrder = 3; szene.add(w); this.wasserMesh = w;
  };

  /* ---------- Windmühle: Bruchsteinturm, Schindelhaube, vier Flügel mit Segeltuch (stehen still) ---------- */
  var MUEHLE = { x: -5.9, z: -12.1, r: 1.0 };
  Welt.prototype.muehle = function (szene, zf) {
    var x = MUEHLE.x, z = MUEHLE.z, y0 = hoehe(x, z) - 0.15, g = new T.Group(); g.position.set(x, y0, z);
    g.rotation.y = Math.atan2(0 - x, -4 - z);   // Flügel schauen zur Inselmitte
    function leinwand(w, h, mal) { var c = document.createElement('canvas'); c.width = w; c.height = h; mal(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
    // Bruchsteine: unregelmäßige Reihen, jeder Stein etwas anders, dunkle Fugen
    var steinT = leinwand(512, 512, function (c, w, h) {
      c.fillStyle = '#4a4238'; c.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 36) for (var x = -(y / 36 % 2) * 30; x < w; x += 56 + zf() * 22) {
        var hell = 150 + zf() * 60, gelb = zf() * 18; c.fillStyle = 'rgb(' + Math.round(hell + gelb) + ',' + Math.round(hell * 0.93 + gelb * 0.6) + ',' + Math.round(hell * 0.8) + ')';
        c.beginPath(); if (c.roundRect) c.roundRect(x + 3, y + 3, 50 + zf() * 18, 30, 8); else c.rect(x + 3, y + 3, 50, 30); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(x + 7, y + 5, 30, 5);
        if (zf() < 0.25) { c.fillStyle = 'rgba(60,90,30,0.45)'; c.beginPath(); c.arc(x + 10 + zf() * 30, y + 26, 8 + zf() * 8, 0, 7); c.fill(); }   // etwas Moos unten
      }
    });
    steinT.wrapS = steinT.wrapT = T.RepeatWrapping; steinT.repeat.set(3, 2);
    var stein = durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ map: steinT, roughness: 0.92 }), 'grob', 0.004, 0.7, 0.4));
    var turm = new T.Mesh(new T.CylinderGeometry(0.72, 0.98, 2.7, 28, 1, true), stein); turm.position.y = 1.35; g.add(turm);
    var deckel = new T.Mesh(new T.CircleGeometry(0.72, 28), stein); deckel.rotation.x = -Math.PI / 2; deckel.position.y = 2.7; g.add(deckel);
    // Schindelhaube: Reihen dunkelroter Holzschindeln
    var schT = leinwand(256, 256, function (c, w, h) {
      c.fillStyle = '#4a1e14'; c.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 20) for (var x = -(y / 20 % 2) * 12; x < w; x += 24) { var r = 120 + zf() * 50; c.fillStyle = 'rgb(' + Math.round(r) + ',' + Math.round(r * 0.36) + ',' + Math.round(r * 0.25) + ')'; c.fillRect(x + 1, y + 1, 22, 18); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + 1, y + 15, 22, 4); }
    });
    schT.wrapS = schT.wrapT = T.RepeatWrapping; schT.repeat.set(4, 2);
    var haube = new T.Mesh(new T.ConeGeometry(0.92, 1.05, 28, 1, true), KK.mitRelief(new T.MeshStandardMaterial({ map: schT, roughness: 0.85, side: T.DoubleSide }), 'holz', 0.003, 0.5, 0.3));
    haube.position.y = 2.7 + 0.5; g.add(haube);
    var holz = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x6a4a2c, roughness: 0.85 }), 'holz', 0.0025, 0.5, 0.3);
    var kranz = new T.Mesh(new T.TorusGeometry(0.8, 0.07, 8, 32), holz); kranz.rotation.x = Math.PI / 2; kranz.position.y = 2.7; g.add(kranz);
    // Tür und Fenster
    var tuer = new T.Mesh(new T.BoxGeometry(0.46, 0.8, 0.1), holz); tuer.position.set(0, 0.55, 0.94); tuer.rotation.x = -0.09; g.add(tuer);
    var bogen = new T.Mesh(new T.CylinderGeometry(0.23, 0.23, 0.1, 16, 1, false, 0, Math.PI), holz); bogen.rotation.set(Math.PI / 2, 0, Math.PI / 2); bogen.position.set(0, 0.95, 0.92); g.add(bogen);
    var dunkelM = new T.MeshStandardMaterial({ color: 0x1a120a, roughness: 1 });
    [[0.35, 1.75], [-0.3, 2.25]].forEach(function (f) { var fe = new T.Mesh(new T.BoxGeometry(0.2, 0.28, 0.06), dunkelM); var a = f[0]; fe.position.set(Math.sin(a) * 0.82, f[1], Math.cos(a) * 0.82); fe.rotation.y = a; fe.rotation.x = -0.09; g.add(fe); });
    // Welle + vier Flügel (Gitter aus Latten, darauf helles Segeltuch), schräg gestellt
    var welle = new T.Mesh(new T.CylinderGeometry(0.09, 0.11, 0.7, 12), holz); welle.rotation.x = Math.PI / 2 - 0.15; welle.position.set(0, 3.05, 0.75); g.add(welle);
    var nabe = new T.Group(); nabe.position.set(0, 3.1, 1.1); nabe.rotation.set(-0.15, 0, 0.35); g.add(nabe);
    var tuchT = leinwand(64, 256, function (c, w, h) { c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(120,90,50,0.35)'; c.lineWidth = 2; for (var y = 0; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(150,110,60,0.18)'; c.fillRect(0, h * 0.7, w, h * 0.3); });
    var tuch = new T.MeshStandardMaterial({ map: tuchT, roughness: 0.9, side: T.DoubleSide });
    var latte = new T.MeshStandardMaterial({ color: 0x8a6a46, roughness: 0.85 });
    var kappe = new T.Mesh(new T.SphereGeometry(0.15, 14, 10), holz); nabe.add(kappe);
    for (var f = 0; f < 4; f++) {
      var arm = new T.Group(); arm.rotation.z = f * Math.PI / 2; nabe.add(arm);
      var rute = new T.Mesh(new T.BoxGeometry(0.08, 2.35, 0.08), holz); rute.position.y = 1.2; arm.add(rute);
      var segel = new T.Mesh(new T.PlaneGeometry(0.5, 1.7), tuch); segel.position.set(0.3, 1.42, 0.03); segel.rotation.y = 0.12; arm.add(segel);
      for (var q = 0; q < 6; q++) { var ql = new T.Mesh(new T.BoxGeometry(0.62, 0.035, 0.035), latte); ql.position.set(0.28, 0.6 + q * 0.32, 0.05); arm.add(ql); }
      var rand = new T.Mesh(new T.BoxGeometry(0.035, 1.75, 0.035), latte); rand.position.set(0.58, 1.42, 0.05); arm.add(rand);
    }
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    verschmelzen(g); szene.add(g);
    HINDERNISSE.push({ x: x, z: z, r: MUEHLE.r });
    this.wahrzeichen = (this.wahrzeichen || []).concat([{ art: 'muehle', name: 'Windmühle', x: x, z: z }]);
  };

  /* ---------- Dinge: Brücke, Zäune, Gatter, Heuballen, Felsen, Tränke ---------- */
  Welt.prototype.dinge = function (szene, zf) {
    var holzAlt = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.88, vertexColors: true }), 'holz', 0.0025, 0.5, 0.3);
    var holzDunkel = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x6a5440, roughness: 0.85, vertexColors: true }), 'holz', 0.0025, 0.5, 0.3);
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    function farbig(g, hex, varianz) {   // Eckpunkt-Farben: leicht unterschiedlich je Brett
      var c = new T.Color(hex), n = g.attributes.position.count, A = new Float32Array(n * 3), f = 1 + (zf() - 0.5) * (varianz || 0.25);
      for (var i = 0; i < n; i++) { A[i * 3] = c.r * f; A[i * 3 + 1] = c.g * f; A[i * 3 + 2] = c.b * f; }
      g.setAttribute('color', new T.BufferAttribute(A, 3)); return g;
    }
    // --- Brücke: Bohlen quer, gewölbt; zwei Tragbalken; niedriges Geländer ---
    var teile = [];
    for (var z = BZ0 - 1.72; z <= BZ0 + 1.72; z += 0.21) {
      var b = farbig(new T.BoxGeometry(BRUECKE_B * 2 + 0.1, 0.06, 0.19), 0xffffff, 0.35);
      E.set((zf() - 0.5) * 0.03, (zf() - 0.5) * 0.04, (zf() - 0.5) * 0.04); Q.setFromEuler(E);
      var y = deckY(z) - 0.03, dydz = (deckY(z + 0.05) - deckY(z - 0.05)) / 0.1;
      E.x += Math.atan(dydz) * -1; Q.setFromEuler(E);
      M4.compose(P.set((zf() - 0.5) * 0.06, y, z), Q, S.set(1, 1, 1)); teile.push({ g: b, m: M4.clone() });
    }
    [-1, 1].forEach(function (sx) {
      for (var k = -3; k < 3; k++) {   // Tragbalken in Stücken (folgt der Wölbung)
        var z1 = BZ0 + k * 0.58, z2 = z1 + 0.58, y1 = deckY(z1) - 0.12, y2 = deckY(z2) - 0.12, len = Math.hypot(0.58, y2 - y1);
        var g = farbig(new T.BoxGeometry(0.12, 0.16, len + 0.02), 0xcfc0a8, 0.1); E.set(-Math.atan2(y2 - y1, 0.58), 0, 0); Q.setFromEuler(E);
        M4.compose(P.set(sx * (BRUECKE_B - 0.12), (y1 + y2) / 2, (z1 + z2) / 2), Q, S.set(1, 1, 1)); teile.push({ g: g, m: M4.clone() });
      }
      for (k = 0; k <= 4; k++) {   // Geländer: Pfosten + Handlauf (kniehoch)
        var zp = BZ0 - 1.6 + k * 0.8, yp = deckY(zp);
        var po = farbig(new T.BoxGeometry(0.09, 0.5, 0.09), 0xb8a890, 0.15); M4.compose(P.set(sx * (BRUECKE_B + 0.02), yp + 0.22, zp), Q.identity(), S.set(1, 1, 1)); teile.push({ g: po, m: M4.clone() });
        if (k < 4) {
          var zq = zp + 0.8, yq = deckY(zq), hl = farbig(new T.BoxGeometry(0.07, 0.07, 0.86), 0xc8b8a0, 0.1);
          E.set(-Math.atan2(yq - yp, 0.8), 0, 0); Q.setFromEuler(E); M4.compose(P.set(sx * (BRUECKE_B + 0.02), (yp + yq) / 2 + 0.46, zp + 0.4), Q, S.set(1, 1, 1)); teile.push({ g: hl, m: M4.clone() });
        }
      }
    });
    var bruecke = new T.Mesh(zusammen(teile), holzAlt); bruecke.castShadow = true; bruecke.receiveShadow = true; szene.add(bruecke);
    // --- Zäune: Acker (Nord- und Westseite) + rundes Gatter mit offenem Tor ---
    var pfosten = [], latten = [];
    function zaunStrecke(ax, az, bx, bz, block) {
      var len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 1.5)), w = Math.atan2(bx - ax, bz - az);
      for (var i = 0; i <= n; i++) pfosten.push([ax + (bx - ax) * i / n, az + (bz - az) * i / n, 0.78 + zf() * 0.1, zf()]);
      for (i = 0; i < n; i++) {
        var x1 = ax + (bx - ax) * i / n, z1 = az + (bz - az) * i / n, x2 = ax + (bx - ax) * (i + 1) / n, z2 = az + (bz - az) * (i + 1) / n;
        [0.32, 0.6].forEach(function (hh) { latten.push([(x1 + x2) / 2, (z1 + z2) / 2, hh + (zf() - 0.5) * 0.05, w + (zf() - 0.5) * 0.03, len / n + 0.12, (zf() - 0.5) * 0.06]); });
      }
      if (block) ZAUN.push({ ax: ax, az: az, bx: bx, bz: bz });
    }
    var c = Math.cos(ACKER.w), s = Math.sin(ACKER.w);
    function ackerPunkt(lx, lz) { return [ACKER.x + lx * c + lz * s, ACKER.z - lx * s + lz * c]; }
    var e1 = ackerPunkt(-ACKER.hb - 0.3, -ACKER.ht - 0.3), e2 = ackerPunkt(ACKER.hb + 0.3, -ACKER.ht - 0.3), e3 = ackerPunkt(-ACKER.hb - 0.3, ACKER.ht + 0.3);
    zaunStrecke(e1[0], e1[1], e2[0] - 1.2, e2[1] + 0.1, true);   // Nordseite (Lücke zum Weg hin)
    zaunStrecke(e1[0], e1[1], e3[0], e3[1], true);               // Westseite
    var nG = 22;
    for (var i = 0; i < nG; i++) {   // Gatter: Kreis aus Strecken, das Tor (Süden) bleibt offen
      var a1 = Math.PI / 2 + TOR_W + (2 * Math.PI - 2 * TOR_W) * i / nG, a2 = Math.PI / 2 + TOR_W + (2 * Math.PI - 2 * TOR_W) * (i + 1) / nG;
      zaunStrecke(GX + Math.cos(a1) * GR, GZ + Math.sin(a1) * GR, GX + Math.cos(a2) * GR, GZ + Math.sin(a2) * GR, false);
    }
    var pg = new T.CylinderGeometry(0.055, 0.065, 1, 9, 1); pg.translate(0, 0.5, 0);
    var pm = new T.InstancedMesh(pg, KK.mitRelief(new T.MeshStandardMaterial({ color: 0x7c6a56, roughness: 0.9 }), 'holz', 0.0025, 0.5, 0.3), pfosten.length);
    pfosten.forEach(function (p, i) { E.set((p[3] - 0.5) * 0.08, p[3] * 6, (zf() - 0.5) * 0.08); Q.setFromEuler(E); M4.compose(P.set(p[0], hoehe(p[0], p[1]) - 0.05, p[1]), Q, S.set(1, p[2], 1)); pm.setMatrixAt(i, M4); });
    pm.castShadow = true; pm.receiveShadow = true; szene.add(pm);
    var lg = new T.BoxGeometry(0.05, 0.085, 1);
    var lm = new T.InstancedMesh(lg, KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8c7a64, roughness: 0.9 }), 'holz', 0.0025, 0.55, 0.3), latten.length);
    latten.forEach(function (l, i) { E.set(l[5], l[3], 0); Q.setFromEuler(E); M4.compose(P.set(l[0], hoehe(l[0], l[1]) + l[2], l[1]), Q, S.set(1, 1, l[4])); lm.setMatrixAt(i, M4); });
    lm.castShadow = true; lm.receiveShadow = true; szene.add(lm);
    // Torflügel: steht offen, schräg nach außen gedreht (liegt flach am Zaun, nichts ragt nach oben)
    var tf = [], ta = Math.PI / 2 + TOR_W, tx = GX + Math.cos(ta) * GR, tz = GZ + Math.sin(ta) * GR;
    [0.25, 0.52, 0.79].forEach(function (hh) { var g = farbig(new T.BoxGeometry(1.55, 0.08, 0.05), 0xa8987e, 0.1); M4.compose(P.set(0.78, hh, 0), Q.identity(), S.set(1, 1, 1)); tf.push({ g: g, m: M4.clone() }); });
    var sch = farbig(new T.BoxGeometry(1.62, 0.07, 0.045), 0x9a8a70, 0.1); E.set(0, 0, Math.atan2(0.54, 1.5)); Q.setFromEuler(E); M4.compose(P.set(0.78, 0.52, 0.01), Q, S.set(1, 1, 1)); tf.push({ g: sch, m: M4.clone() });
    var tor = new T.Mesh(zusammen(tf), holzDunkel); tor.position.set(tx, hoehe(tx, tz), tz); tor.rotation.y = -0.55; tor.castShadow = true; szene.add(tor);
    // --- Heuballen (Rundballen, liegend): Stroh außen, Wickelspirale an den Stirnseiten, Bindegarn ---
    var spCv = document.createElement('canvas'); spCv.width = spCv.height = 256; var sg = spCv.getContext('2d');
    sg.fillStyle = '#b39a5e'; sg.fillRect(0, 0, 256, 256);
    for (var rr = 4; rr < 128; rr += 2.2) { sg.strokeStyle = ['#8c7440', '#c9b276', '#a08654', '#d6c08a'][Math.floor(rr) % 4]; sg.globalAlpha = 0.7; sg.lineWidth = 1.6; sg.beginPath(); sg.arc(128 + Math.sin(rr) * 2, 128, rr, 0, 7); sg.stroke(); }
    sg.globalAlpha = 1;
    var spT = new T.CanvasTexture(spCv); spT.colorSpace = T.SRGBColorSpace;
    var strohSeite = KK.mitRelief(new T.MeshStandardMaterial({ color: 0xc2a96a, roughness: 0.95 }), 'stroh', 0.004, 0.9, 0.3);
    var strohKopf = KK.mitRelief(new T.MeshStandardMaterial({ map: spT, roughness: 0.95 }), 'grob', 0.002, 0.4, 0.2);
    var garn = new T.MeshStandardMaterial({ color: 0x3e5a8a, roughness: 0.8 });
    [[6.4, 6.0, 0.4], [7.4, 5.1, 1.3], [7.0, 6.9, 2.4], [-4.5, -9.5, 0.9], [4.3, -9.9, 2.0], [-8.4, 0.6, 0.2], [-1.8, -4.4, 1.0]].forEach(function (h) {
      if (MEIDEN1(h[0], h[1])) return;   // steht am Steg zum Steinbruch
      var g = new T.Group(), zyl = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.78, 36, 4), [strohSeite, strohKopf, strohKopf]);
      zyl.rotation.z = Math.PI / 2; zyl.castShadow = true; zyl.receiveShadow = true; g.add(zyl);
      [-0.22, 0, 0.22].forEach(function (dx) { var t = new T.Mesh(new T.TorusGeometry(0.445, 0.007, 5, 48), garn); t.rotation.y = Math.PI / 2; t.position.x = dx; g.add(t); });
      g.position.set(h[0], hoehe(h[0], h[1]) + 0.4, h[1]); g.rotation.y = h[2]; szene.add(g);
      HINDERNISSE.push({ x: h[0], z: h[1], r: 0.5 });
    });
    // --- Felsen: verwittert, unten im Boden, oben Moos ---
    var orte = [];
    for (i = 0; i < 34; i++) { var a = zf() * 6.283, k = 0.3 + zf() * 1.2, R = randR(a) - k; orte.push([MX + Math.cos(a) * R, MZ + Math.sin(a) * R, 0.1 + zf() * 0.2]); }
    [[-9.0, -1.0, 0.36], [9.4, -1.4, 0.42], [-2.6, -12.8, 0.32], [4.4, 6.4, 0.2], [-7.0, 6.3, 0.3], [8.6, -6.6, 0.3]].forEach(function (o) { orte.push(o); });
    orte = orte.filter(function (o) { return !(o[0] > 9 && Math.abs(o[1] - STEG_Z) < 2.2) && !MEIDEN1(o[0], o[1]); });   // Platz für den Steg zur Insel 2 und zum Steinbruch
    felsenBauen(szene, zf, orte, grund, kueste, HINDERNISSE);
    // --- Tränke: alter, aus einem Block gehauener Steintrog; aus einem Holzrohr plätschert Quellwasser hinein ---
    var tr = new T.Group(), tx2 = PLAETZE.traenke[0], tz2 = PLAETZE.traenke[1];
    (function () {
      var g = new T.BoxGeometry(1.4, 0.46, 0.72, 34, 10, 18), pa = g.attributes.position, v = new T.Vector3(), col = [];
      var hx = 0.7, hy = 0.23, hz = 0.36, rr = 0.075;
      for (var i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i);
        var cx = Math.max(-hx + rr, Math.min(hx - rr, v.x)), cy = Math.max(-hy + rr, Math.min(hy - rr, v.y)), cz = Math.max(-hz + rr, Math.min(hz - rr, v.z));
        var dx = v.x - cx, dy = v.y - cy, dz = v.z - cz, dl = Math.hypot(dx, dy, dz) || 1;
        var oben = v.y > hy - 0.001;
        v.set(cx + dx / dl * rr, cy + dy / dl * rr, cz + dz / dl * rr);   // abgerundete Kanten
        var mulde = oben ? glatt(0.6, 0.5, Math.abs(v.x)) * glatt(0.27, 0.17, Math.abs(v.z)) : 0;
        v.y -= 0.32 * mulde;                                                  // Becken oben
        var n1 = fbm(v.x * 9 + 3, v.z * 9 + v.y * 7, 3) - 0.5;
        v.x += n1 * 0.035; v.y += (fbm(v.x * 8, v.z * 8 + 11, 2) - 0.5) * 0.03 * (oben ? 0.4 : 1); v.z += n1 * 0.03;   // gehauen, abgestoßen
        pa.setXYZ(i, v.x, v.y, v.z);
        var hell = 0.4 + 0.16 * fbm(v.x * 6 + 1, v.y * 6 + v.z * 5, 3), moos = glatt(-0.05, -0.2, v.y) * glatt(0.35, 0.6, fbm(v.x * 4, v.z * 4 + 5, 2)) + 0.85 * mulde;
        var r_ = hell * 0.98, g_ = hell * 0.95, b_ = hell * 0.88;
        r_ += (0.1 - r_) * moos; g_ += (0.17 - g_) * moos; b_ += (0.06 - b_) * moos;   // unten Moos, im Becken grüne Algen
        col.push(r_ * r_, g_ * g_, b_ * b_);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      var trog = new T.Mesh(g, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), 'grob', 0.004, 0.4, 0.25));
      trog.position.y = hy - 0.05; trog.castShadow = true; trog.receiveShadow = true; tr.add(trog);
      // Wasser mit Ringen, wo der Strahl auftrifft
      var wm = new T.MeshStandardMaterial({ color: 0x2b7484, roughness: 0.04, metalness: 0.1, envMapIntensity: 1.6, transparent: true, opacity: 0.88 });
      wm.onBeforeCompile = function (sh) {
        sh.uniforms.uZeit = U.uZeit;
        sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
        sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
          '#include <normal_fragment_maps>',
          '{ vec2 d = vKkQ - vec2( 0.46, 0.0 ); float l = length( d ); float w = sin( l * 55.0 - uZeit * 9.0 ) * exp( -l * 5.0 ) * 0.22;',
          '  vec2 g = d / max( l, 0.001 ) * w + vec2( sin( vKkQ.x * 13.0 + uZeit * 1.7 ), cos( vKkQ.y * 17.0 + uZeit * 2.1 ) ) * 0.02;',
          '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
      };
      wm.customProgramCacheKey = function () { return 'kk-traenke1'; };
      var wT = new T.Mesh(new T.PlaneGeometry(1.06, 0.42), wm); wT.rotation.x = -Math.PI / 2; wT.position.y = 2 * hy - 0.05 - 0.075; tr.add(wT);
      // Holzpfosten mit Rohr, daraus der Wasserstrahl
      var holz = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x6e5236, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3);
      var pf = new T.Mesh(new T.CylinderGeometry(0.075, 0.09, 0.95, 12), holz); pf.position.set(0.86, 0.47, 0); pf.castShadow = true; tr.add(pf);
      var kappe = new T.Mesh(new T.ConeGeometry(0.1, 0.1, 12), holz); kappe.position.set(0.86, 0.99, 0); kappe.castShadow = true; tr.add(kappe);
      var rohr = new T.Mesh(new T.CylinderGeometry(0.03, 0.035, 0.36, 10), holz); rohr.rotation.z = Math.PI / 2 + 0.12; rohr.position.set(0.68, 0.7, 0); rohr.castShadow = true; tr.add(rohr);
      var sm = new T.MeshStandardMaterial({ color: 0xbfe6f0, roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 2 });
      sm.onBeforeCompile = function (sh) {   // fließender Strahl: Streifen wandern nach unten
        sh.uniforms.uZeit = U.uZeit;
        sh.vertexShader = 'varying float vKkY;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkY = position.y;');
        sh.fragmentShader = 'varying float vKkY;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= 0.65 + 0.35 * sin( vKkY * 60.0 + uZeit * 22.0 );\n#include <opaque_fragment>');
      };
      sm.customProgramCacheKey = function () { return 'kk-strahl1'; };
      var strahlH = 0.7 - (2 * hy - 0.125);
      var strahl = new T.Mesh(new T.CylinderGeometry(0.016, 0.022, strahlH, 8, 1, true), sm); strahl.position.set(0.5, 0.7 - strahlH / 2 - 0.01, 0); tr.add(strahl);
    })();
    var py_ = hoehe(tx2, tz2);
    tr.position.set(tx2, py_ - 0.04, tz2); tr.rotation.y = 0.35; szene.add(tr);
    HINDERNISSE.push({ x: tx2 - 0.35, z: tz2 + 0.12, r: 0.42 }, { x: tx2 + 0.35, z: tz2 - 0.12, r: 0.42 });
    // nasse, dunkle Erde rund um den Trog
    var nc = document.createElement('canvas'); nc.width = nc.height = 64; var ng = nc.getContext('2d'), nv = ng.createRadialGradient(32, 32, 0, 32, 32, 32);
    nv.addColorStop(0, 'rgba(30,26,12,0.55)'); nv.addColorStop(0.6, 'rgba(30,26,12,0.3)'); nv.addColorStop(1, 'rgba(30,26,12,0)'); ng.fillStyle = nv; ng.fillRect(0, 0, 64, 64);
    var nass = new T.Mesh(new T.PlaneGeometry(2.4, 1.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(nc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    nass.rotation.set(-Math.PI / 2, 0, 0.35); nass.position.set(tx2, py_ + 0.015, tz2); nass.renderOrder = 1; szene.add(nass);
    // --- Acker: Futterrüben in den Furchen (die bewachen die Strohwichte) ---
    (function () {
      var teile = [], lg = new T.PlaneGeometry(0.07, 0.17, 1, 2); lg.translate(0, 0.085, 0);
      var lp = lg.attributes.position; for (var i = 0; i < lp.count; i++) { var yy = lp.getY(i); lp.setZ(i, 0.06 * Math.pow(yy / 0.17, 2)); }   // Blatt biegt sich nach außen
      var lc = []; for (i = 0; i < lp.count; i++) { var t = lp.getY(i) / 0.17; lc.push(0.06 + 0.12 * t, 0.16 + 0.22 * t, 0.03 + 0.04 * t); }
      lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); lg.computeVertexNormals();
      for (i = 0; i < 6; i++) { var m = new T.Matrix4().makeRotationY(i * 1.05 + 0.3).multiply(new T.Matrix4().makeRotationX(-0.35)); teile.push({ g: lg.clone(), m: m }); }
      var kn = new T.SphereGeometry(0.045, 10, 7); kn.scale(1, 0.75, 1); var kc = [];
      for (i = 0; i < kn.attributes.position.count; i++) { var ky = kn.attributes.position.getY(i); kc.push(ky > 0 ? 0.32 : 0.72, ky > 0 ? 0.05 : 0.66, ky > 0 ? 0.17 : 0.52); }
      kn.setAttribute('color', new T.Float32BufferAttribute(kc, 3)); teile.push({ g: kn, m: new T.Matrix4().makeTranslation(0, 0.005, 0) });
      var pfl = zusammen(teile), orte = [];
      for (var reihe = -3; reihe <= 3; reihe++) {
        var lz = 0.15 + reihe * 0.6; if (Math.abs(lz) > ACKER.ht - 0.25) continue;
        for (var lx = -ACKER.hb + 0.3; lx < ACKER.hb - 0.2; lx += 0.34 + zf() * 0.1) {
          if (zf() < 0.18) continue;
          var c_ = Math.cos(ACKER.w), s_ = Math.sin(ACKER.w), wx = ACKER.x + lx * c_ + lz * s_, wz = ACKER.z - lx * s_ + lz * c_;
          orte.push([wx + (zf() - 0.5) * 0.06, wz + (zf() - 0.5) * 0.06]);
        }
      }
      var rm = wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }), 0.17, 0.02);
      var rueben = new T.InstancedMesh(pfl, rm, orte.length), M4_ = new T.Matrix4(), Q_ = new T.Quaternion(), E_ = new T.Euler(), S_ = new T.Vector3(), P_ = new T.Vector3();
      orte.forEach(function (o, i) { var gr = 0.8 + zf() * 0.5; E_.set((zf() - 0.5) * 0.2, zf() * 6.283, (zf() - 0.5) * 0.2); Q_.setFromEuler(E_); M4_.compose(P_.set(o[0], grund(o[0], o[1]) - 0.005, o[1]), Q_, S_.set(gr, gr, gr)); rueben.setMatrixAt(i, M4_); });
      rueben.castShadow = true; rueben.receiveShadow = true; szene.add(rueben);
    })();
  };

  /* ---------- Felsen: verwittert, unten im Boden, oben Moos (moos: [r,g,b] linear, Standard Wiesengrün) ---------- */
  function felsenBauen(szene, zf, orte, grund, kueste, hindernisse, moosF, hellF) {   // hellF: <1 = dunklere Steine (Standard 1)
    hellF = hellF || 1;
    var felsMat = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), 'grob', 0.003, 0.35, 0.2);
    var felsTeile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    var mf = moosF || [0.2, 0.3, 0.09];
    orte.forEach(function (o, n) {
      var g = new T.IcosahedronGeometry(1, 3), pa = g.attributes.position, col = [], v = new T.Vector3(), sd = n * 13.7 + (o[3] || 0);
      for (var j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j);
        var f = 0.78 + 0.32 * fbm(v.x * 1.6 + sd, v.z * 1.6 + v.y * 1.3, 3) + 0.06 * vrausch(v.x * 7 + sd, v.y * 7 + v.z * 3);
        v.multiplyScalar(f); v.y *= 0.62; if (v.y < -0.15) v.y = -0.15 - (v.y + 0.15) * 0.2;
        pa.setXYZ(j, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      var na = g.attributes.normal;
      for (j = 0; j < pa.count; j++) {
        var hell = (0.5 + 0.22 * fbm(pa.getX(j) * 3 + sd, pa.getZ(j) * 3, 2)) * hellF, moos = glatt(0.65, 0.9, na.getY(j)) * glatt(0.5, 0.75, fbm(pa.getX(j) * 2.2 + sd, pa.getZ(j) * 2.2 + 3, 2)) * 0.8;
        var cr = hell * 0.96, cg = hell * 0.94, cb = hell * 0.88; cr += (mf[0] - cr) * moos; cg += (mf[1] - cg) * moos; cb += (mf[2] - cb) * moos;
        col.push(cr * cr, cg * cg, cb * cb);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      E.set(zf() * 0.4, zf() * 6.283, zf() * 0.3); Q.setFromEuler(E);
      M4.compose(P.set(o[0], grund(o[0], o[1]) + o[2] * 0.12, o[1]), Q, S.set(o[2] * (1 + zf() * 0.5), o[2], o[2] * (0.8 + zf() * 0.4))); felsTeile.push({ g: g, m: M4.clone() });
      if (kueste(o[0], o[1]) > 0.9) hindernisse.push({ x: o[0], z: o[1], r: o[2] * 1.05 });
    });
    var felsen = new T.Mesh(zusammen(felsTeile), felsMat); felsen.castShadow = true; felsen.receiveShadow = true; szene.add(felsen);
    return felsen;
  }

  /* ---------- Gras, Blumen, Schilf ---------- */
  // Büschel: breite Halme (aus Spielabstand gut lesbar, kein Flimmern), unten wie der Boden, oben hell, manche trocken-gelblich
  function bueschel(anz, hMin, hMax, breite, seed, trocken, radius, unten, gruen) {
      radius = radius || 0.03; unten = unten || [0.03, 0.06, 0.012]; gruen = gruen || [0.17, 0.32, 0.05];
      var z2 = zufall(seed), P = [], C = [], Nn = [], I = [], b = 0;
      for (var h = 0; h < anz; h++) {
        var a = z2() * 6.283, neig = 0.15 + z2() * 0.5, l = hMin + z2() * (hMax - hMin), w = breite * (0.7 + z2() * 0.6);
        var dx = Math.cos(a), dz = Math.sin(a), ra = Math.sqrt(z2()) * radius, ox = Math.cos(a + 0.4) * ra, oz = Math.sin(a + 0.4) * ra;
        var tr_ = z2() < trocken, hell = 0.75 + z2() * 0.5;
        var top = tr_ ? [0.52 * hell, 0.48 * hell, 0.18 * hell] : [gruen[0] * hell, gruen[1] * hell, gruen[2] * hell];
        var stufen = [0, 0.4, 0.75, 1];
        stufen.forEach(function (t, k) {
          var y = l * t, aus = Math.sin(neig) * l * t * t, ww = w * (1 - t * 0.85);
          var cx = ox + dx * aus, cz = oz + dz * aus;
          var c = [unten[0] + (top[0] - unten[0]) * t, unten[1] + (top[1] - unten[1]) * t, unten[2] + (top[2] - unten[2]) * t];
          if (k < 3) {
            P.push(cx - dz * ww, y, cz + dx * ww, cx + dz * ww, y, cz - dx * ww); C.push(c[0], c[1], c[2], c[0], c[1], c[2]);
            Nn.push(dx * 0.3, 0.95, dz * 0.3, dx * 0.3, 0.95, dz * 0.3);
          } else { P.push(cx, y, cz); C.push(c[0], c[1], c[2]); Nn.push(dx * 0.3, 0.95, dz * 0.3); }
        });
        I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4, b + 3, b + 5, b + 4, b + 4, b + 5, b + 6);
        b += 7;
      }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setIndex(I); return g;
  }
  Welt.prototype.grasBauen = function (szene, zf) {
    var grasGeo = bueschel(9, 0.07, 0.19, 0.024, 77, 0.14, 0.075, [0.12, 0.2, 0.045], [0.3, 0.5, 0.1]);
    var grasMat = wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.19, 0.035);
    var dichte = function (x, z) {
      if (kueste(x, z) < 1.25 || MEIDEN1(x, z)) return 0;
      var w = wegAbst(x, z); if (w < 0.62) return 0; var d = glatt(0.62, 1.0, w);
      d *= 1 - ackerWert(x, z) * 0.97;
      var s = bachAbst(x, z); d *= glatt(1.0, 1.35, s);
      var gd = gatterAbst(x, z); if (gd < GR + 0.3) d *= gd > GR - 0.25 ? 0.7 : 0.18;
      for (var i = 0; i < HINDERNISSE.length; i++) { var o = HINDERNISSE[i], od = Math.hypot(x - o.x, z - o.z); if (od < o.r * 0.9) return 0; }
      return d * (0.55 + 0.45 * fbm(x * 0.4 + 5, z * 0.4, 2));
    };
    var KX = 4, KZ = 4, x0 = -14.5, z0 = -17, bx = 29 / KX, bz = 27.5 / KZ, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color();
    var proStueck = 430;
    this.grasStuecke = [];
    for (var kx = 0; kx < KX; kx++) for (var kz = 0; kz < KZ; kz++) {
      var liste = [];
      for (var v = 0; v < proStueck * 3 && liste.length < proStueck; v++) {
        var x = x0 + (kx + zf()) * bx, z = z0 + (kz + zf()) * bz;
        if (zf() < dichte(x, z)) liste.push([x, z]);
      }
      if (!liste.length) continue;
      var im = new T.InstancedMesh(grasGeo, grasMat, liste.length);
      liste.forEach(function (p, i) {
        var gr = 0.75 + zf() * 0.7; E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25); Q.setFromEuler(E);
        M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.5), gr)); im.setMatrixAt(i, M4);
        var tro = glatt(0.62, 0.8, fbm(p[0] * 0.22 + 7, p[1] * 0.22, 2)), nah = glatt(1.7, 1.1, bachAbst(p[0], p[1]));
        c.setRGB(1 + 0.35 * tro - 0.1 * nah, 1 + 0.1 * tro, 1 - 0.2 * tro - 0.05 * nah); im.setColorAt(i, c);
      });
      im.receiveShadow = true; im.castShadow = false; im.computeBoundingSphere(); szene.add(im); this.grasStuecke.push(im);
    }
    // Blumen: Löwenzahn, Gänseblümchen, Wiesenklee – kleine Köpfe, die über dem Gras im Wind nicken
    var blGeo = new T.CircleGeometry(0.028, 7); blGeo.rotateX(-Math.PI / 2); blGeo.translate(0, 0.2, 0);
    var bm = new T.MeshStandardMaterial({ roughness: 0.6, side: T.DoubleSide });
    wind(bm, 0.2, 0.04);
    var orte = [];
    for (var i = 0; i < 9000 && orte.length < 1400; i++) { var bx2 = -14 + zf() * 28, bz2 = -16.5 + zf() * 26; if (zf() < dichte(bx2, bz2) * glatt(0.45, 0.7, fbm(bx2 * 0.5 + 11, bz2 * 0.5, 2))) orte.push([bx2, bz2]); }
    var blumen = new T.InstancedMesh(blGeo, bm, Math.max(1, orte.length)), FARBEN = [0xf2d23a, 0xf7f4ea, 0xd889b8, 0xf2d23a, 0xf7f4ea, 0x9a8ad8];
    orte.forEach(function (p, i) { var gr = 0.7 + zf() * 0.6; E.set((zf() - 0.5) * 0.5, zf() * 6, (zf() - 0.5) * 0.5); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.02 - zf() * 0.05, p[1]), Q, S.set(gr, 0.7 + zf() * 0.5, gr)); blumen.setMatrixAt(i, M4); blumen.setColorAt(i, c.setHex(FARBEN[i % FARBEN.length])); });
    blumen.receiveShadow = true; szene.add(blumen);
    // Schilf am Bach (nicht an der Brücke): lange Halme + braune Rohrkolben
    var schGeo = bueschel(6, 0.45, 0.85, 0.02, 99, 0.35, 0.05, [0.1, 0.15, 0.05], [0.24, 0.4, 0.1]);
    var schMat = wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide }), 0.8, 0.05);
    var so = [];
    for (i = 0; i < 4000 && so.length < 420; i++) {
      var sx = -12 + zf() * 24, sz = bachZ(sx) + (zf() < 0.5 ? -1 : 1) * (0.72 + zf() * 0.5);
      if (Math.abs(sx) < 1.5 || kueste(sx, sz) < 1.2) continue; so.push([sx, sz]);
    }
    var schilf = new T.InstancedMesh(schGeo, schMat, so.length);
    so.forEach(function (p, i) { var gr = 0.8 + zf() * 0.5; E.set((zf() - 0.5) * 0.2, zf() * 6.283, (zf() - 0.5) * 0.2); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.03, p[1]), Q, S.set(gr, gr, gr)); schilf.setMatrixAt(i, M4); schilf.setColorAt(i, c.setRGB(1.1, 1.05, 0.9)); });
    schilf.receiveShadow = true; szene.add(schilf);
    var kolbenGeo = new T.CylinderGeometry(0.017, 0.017, 0.11, 8); kolbenGeo.translate(0, 0.8, 0);
    var km = wind(new T.MeshStandardMaterial({ color: 0x4a2e1a, roughness: 0.9 }), 0.8, 0.05);
    var kolben = new T.InstancedMesh(kolbenGeo, km, Math.min(90, so.length));
    for (i = 0; i < kolben.count; i++) { var p2 = so[i * 4 % so.length]; M4.compose(P.set(p2[0] + 0.03, grund(p2[0], p2[1]) - 0.03, p2[1]), Q.identity(), S.set(1, 0.85 + zf() * 0.3, 1)); kolben.setMatrixAt(i, M4); }
    kolben.castShadow = true; szene.add(kolben);
  };

  /* ---------- Eichen: Stamm mit tiefer Rinde und Moos, Krone aus vielen Blattbüscheln (weiches Licht von innen nach außen) ---------- */
  Welt.prototype.baeume = function (szene, zf) {
    var orte = [[-9.6, -3.6, 1.05], [-10.4, -7.4, 1.15], [-7.6, -11.2, 1.0], [9.4, -4.2, 1.1], [10.2, -7.8, 0.95], [7.8, -11.6, 1.1],
                [-9.8, 3.6, 0.9], [10.2, 1.6, 1.0], [-3.4, -14.6, 0.85], [4.2, -14.4, 0.9], [-8.4, -0.6, 0.8]];
    orte = orte.filter(function (o) { return kueste(o[0], o[1]) > 2.0 && !MEIDEN1(o[0], o[1]); });
    this.baumOrte = [];
    this.laub = baeumeBauen(szene, zf, orte, null, this.baumOrte, HINDERNISSE, grund).laub;
  };
  /* stil: { blatt: [Farben], seed, rinde(a, hy, sd) -> [r,g,b] (linear) } – auch für Insel 2 (Herbstwald) */
  function baeumeBauen(szene, zf, orte, stil, baumOrte, hindernisse, grund) {
    stil = stil || {};
    // Blatt-Bild: 2×2 Varianten, je ~30 Eichenblätter (gelappt) in Grüntönen, durchsichtiger Grund
    var cv = document.createElement('canvas'); cv.width = cv.height = 512; var g = cv.getContext('2d'), bz = zufall(stil.seed || 555);
    var GRUEN = stil.blatt || ['#5a922c', '#6caa36', '#4a8226', '#82b844', '#62a034', '#538c2c'];
    for (var zelle = 0; zelle < 4; zelle++) {
      var ox = (zelle % 2) * 256, oy = Math.floor(zelle / 2) * 256;
      for (var b = 0; b < 34; b++) {
        var cx = ox + 40 + bz() * 176, cy = oy + 40 + bz() * 176, w = bz() * 6.283, L = 26 + bz() * 22;
        g.save(); g.translate(cx, cy); g.rotate(w); g.fillStyle = GRUEN[b % GRUEN.length];
        for (var k = 0; k < 5; k++) { var t = k / 4, r = L * 0.22 * (1 - Math.abs(t - 0.45) * 0.9); g.beginPath(); g.arc(-r * 0.55, (t - 0.5) * L, r, 0, 7); g.arc(r * 0.55, (t - 0.5) * L + r * 0.3, r, 0, 7); g.fill(); }
        g.strokeStyle = 'rgba(30,50,15,0.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -L * 0.55); g.lineTo(0, L * 0.6); g.stroke();
        g.restore();
      }
    }
    var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    var stamm = [], P = [], N = [], C = [], UV = [], I = [], nb = 0, v = new T.Vector3();
    orte.forEach(function (o) {
      var s = o[2], x = o[0], z = o[1], y0 = grund(x, z) - 0.05, H = 2.3 * s, sd = x * 7.1 + z;
      // Stamm: verdrehte Rinde, Wurzelanläufe, leicht schief
      var sg = new T.CylinderGeometry(0.2 * s, 0.32 * s, H, 18, 12, true); sg.translate(0, H / 2, 0);
      var pa = sg.attributes.position, col = [];
      for (var i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); var hy = v.y / H, a = Math.atan2(v.z, v.x);
        var rr = 1 + 0.1 * Math.sin(a * 5 + hy * 3 + sd) + 0.5 * Math.pow(Math.max(0, 1 - hy * 5), 2) * (0.6 + 0.4 * Math.sin(a * 4 + sd));
        v.x *= rr; v.z *= rr; v.x += 0.12 * s * hy * hy * Math.sin(sd); v.z += 0.1 * s * hy * hy * Math.cos(sd);
        pa.setXYZ(i, v.x, v.y, v.z);
        if (stil.rinde) { var rc = stil.rinde(a, hy, sd); col.push(rc[0], rc[1], rc[2]); continue; }
        var moos = glatt(0.0, -0.8, Math.sin(a + 1.2)) * glatt(0.55, 0.05, hy), hell = 0.32 + 0.12 * vrausch(a * 3 + sd, hy * 9);
        col.push(hell * (1 - moos) + 0.16 * moos, hell * 0.92 * (1 - moos) + 0.24 * moos, hell * 0.82 * (1 - moos) + 0.07 * moos);
      }
      sg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); sg.computeVertexNormals();
      stamm.push({ g: sg, m: new T.Matrix4().makeTranslation(x, y0, z) });
      // drei Hauptäste schräg in die Krone
      for (var a2 = 0; a2 < 3; a2++) {
        var w = a2 * 2.1 + sd, ag = new T.CylinderGeometry(0.06 * s, 0.13 * s, 1.3 * s, 10, 3, true); ag.translate(0, 0.65 * s, 0);
        var ac = []; for (i = 0; i < ag.attributes.position.count; i++) ac.push(0.3, 0.27, 0.23); ag.setAttribute('color', new T.Float32BufferAttribute(ac, 3));
        var m = new T.Matrix4().compose(new T.Vector3(x, y0 + H * 0.82, z), new T.Quaternion().setFromEuler(new T.Euler(0.75 * Math.cos(w), 0, 0.75 * Math.sin(w), 'YXZ')), new T.Vector3(1, 1, 1));
        stamm.push({ g: ag, m: m });
      }
      // Krone: 4–5 Wolken aus Blattbüscheln
      var kx = x + 0.12 * s * Math.sin(sd), ky = y0 + H + 0.55 * s, kz = z + 0.1 * s * Math.cos(sd);
      baumOrte.push({ x: x, z: z, y: ky, r: 1.9 * s });
      var wolken = 4 + Math.floor(zf() * 2);
      for (var wk = 0; wk < wolken; wk++) {
        var wa = wk / wolken * 6.283 + zf(), wr = (wk === 0 ? 0 : 0.85 * s), cx = kx + Math.cos(wa) * wr, cz = kz + Math.sin(wa) * wr, cy = ky + (wk === 0 ? 0.45 * s : (zf() - 0.3) * 0.5 * s), R = (wk === 0 ? 1.25 : 0.95 + zf() * 0.3) * s;
        for (var kk = 0; kk < 64; kk++) {
          var th = zf() * 6.283, ph = Math.acos(2 * zf() - 1), rr2 = R * (0.55 + 0.45 * Math.sqrt(zf()));
          var px = cx + Math.sin(ph) * Math.cos(th) * rr2, py = cy + Math.cos(ph) * rr2 * 0.75, pz = cz + Math.sin(ph) * Math.sin(th) * rr2;
          var gr = (0.5 + zf() * 0.35) * s, q = new T.Quaternion().setFromEuler(new T.Euler(zf() * 6.283, zf() * 6.283, zf() * 6.283));
          var nx = px - kx, ny = py - ky + 0.6 * s, nz = pz - kz, nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
          var ao = Math.max(0.42, Math.min(1.05, 0.42 + 0.66 * (rr2 / R) * (0.75 + 0.3 * (py - ky) / R + 0.25)));
          var hue = 0.85 + zf() * 0.3, zel = Math.floor(zf() * 4), u0 = (zel % 2) * 0.5, v0 = Math.floor(zel / 2) * 0.5;
          var ecken = [[-1, -1, u0, v0 + 0.5], [1, -1, u0 + 0.5, v0 + 0.5], [1, 1, u0 + 0.5, v0], [-1, 1, u0, v0]];
          ecken.forEach(function (e) {
            v.set(e[0] * gr * 0.5, e[1] * gr * 0.5, 0).applyQuaternion(q); P.push(px + v.x, py + v.y, pz + v.z);
            N.push(nx, ny, nz); C.push(ao * hue, ao * (0.95 + 0.1 * hue), ao * 0.9); UV.push(e[2], 1 - e[3]);
          });
          I.push(nb, nb + 1, nb + 2, nb, nb + 2, nb + 3); nb += 4;
        }
      }
      hindernisse.push({ x: x, z: z, r: 0.36 * s });
    });
    var rinde = durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.012, 0.6, 0.2));
    var st = new T.Mesh(zusammen(stamm), rinde); st.castShadow = true; st.receiveShadow = true; szene.add(st);
    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); lg.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    lg.setAttribute('color', new T.Float32BufferAttribute(C, 3)); lg.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); lg.setIndex(I);
    var lm = new T.MeshStandardMaterial({ map: tex, vertexColors: true, alphaTest: 0.45, side: T.DoubleSide, roughness: 0.72 });
    var alt = lm.onBeforeCompile;
    lm.onBeforeCompile = function (sh) {   // Blätter rascheln im Wind
      sh.uniforms.uZeit = U.uZeit;
      sh.vertexShader = 'uniform float uZeit;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += vec3( sin( uZeit * 1.9 + position.x * 1.7 + position.y ), sin( uZeit * 2.3 + position.z * 1.9 ) * 0.6, sin( uZeit * 1.6 + position.z * 1.3 + position.x ) ) * 0.025;');
    };
    durchsicht(lm);
    var laub = new T.Mesh(lg, lm); laub.castShadow = true; laub.receiveShadow = true; szene.add(laub);
    return { stamm: st, laub: laub };
  }

  /* jedes Bild: Wind, Grollo im Gras, Durchsicht-Kreis um Grollo (nur wenn ein Baum davor steht) */
  var hv = null;
  Welt.prototype.tick = function (dt, held, kamera, renderer) {
    T = window.THREE; hv = hv || new T.Vector3();
    U.uZeit.value += dt; U.uHeld.value.copy(held);
    for (var k = 0; k < this.mehrInseln.length; k++) if (this.mehrInseln[k].tick) this.mehrInseln[k].tick(dt, held);
    // steht ein Baum zwischen Kamera und Grollo? Dann Kreis aufmachen
    var vor = false;
    for (var i = 0; i < this.baumOrte.length; i++) {
      var b = this.baumOrte[i];
      if (b.z > held.z - 0.3 && Math.abs(b.x - held.x) < b.r + 1.2 && b.z - held.z < 6) { vor = true; break; }
    }
    if (vor) {
      hv.copy(held); hv.y += 0.65; hv.project(kamera);
      var s = renderer.getDrawingBufferSize(new T.Vector2());
      U.uLoch.value.set((hv.x * 0.5 + 0.5) * s.x, (hv.y * 0.5 + 0.5) * s.y, s.y * 0.17); U.uLochZ.value = hv.z * 0.5 + 0.5 - 0.0005;
    } else U.uLoch.value.z = 0;
  };

  KK.Welt = Welt;
  // Bausteine für weitere Inseln (kette-insel2.js …)
  KK.WELT = { glatt: glatt, fbm: fbm, vrausch: vrausch, hash2: hash2, zufall: zufall, zusammen: zusammen, verschmelzen: verschmelzen, wind: wind, durchsicht: durchsicht, U: U,
    segAbst: segAbst, bueschel: bueschel, baeumeBauen: baeumeBauen, felsenBauen: felsenBauen, bodenNetz: bodenNetz,
    STEG_Z: STEG_Z, WASSER: WASSER, hoehe1: function (x, z) { return hoehe(x, z); }, kueste1: function (x, z) { return kueste(x, z); } };
})();
/* Kettenkrach – Insel 2: Der Herbstwald.
   Bunter Herbstwald östlich der Weide, über einen langen Holzsteg erreichbar (eine Kette sperrt ihn, bis der Schwarze Stier besiegt ist).
   Laub in Rot, Orange und Gold, Birken, Pilze, Farn, eine Quelle zum Verschnaufen, Pilzwichte im Süden, Rotkeiler im Norden
   und ganz im Osten die Suhle des Alten Ebers (Endgegner), umringt von umgestürzten Stämmen.
   KK.Insel2(szene, renderer, zf) -> { hoehe, frei, kueste, stegHoehe, stegFrei, grenze, plaetze, arena, quelle, info, baumOrte, gesperrt, oeffnen(an) }
   Baut auf den Bausteinen der Weide auf (KK.WELT aus kette-welt.js). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W;

  /* ---------- Form der Insel ---------- */
  var MX = 30.5, MZ = -6.0;
  function randR(a) { return 11.8 + 0.9 * Math.sin(3 * a + 2.1) + 0.55 * Math.sin(5 * a + 0.7) + 0.3 * Math.sin(8 * a + 1.9); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var AX = 37.0, AZ = -8.0, AR = 3.1, TOR = 0.42;   // Suhle des Alten Ebers, Eingang nach Westen
  var QX = 24.2, QZ = -3.0, QR = 0.95;              // Quelle zum Verschnaufen
  var X0 = 15.5, Z0 = -21, GROESSE = 30;
  var GRENZE = 16.3;                                // x > GRENZE gehört zum Herbstwald
  var WEG = [[19.0, -6.0], [23.2, -6.0], [26.6, -6.7], [30.0, -5.5], [33.0, -6.9], [AX - AR - 0.3, AZ + 0.2]];
  var PLAETZE = {
    pilzwichte: [[27.0, -1.6, 38], [28.6, 1.2, 42], [31.4, -1.4, 46], [34.0, 0.6, 50], [30.0, 3.0, 54], [25.4, 1.6, 58]],
    rotkeiler: [[25.8, -10.2, 62], [29.6, -12.4, 68], [33.2, -10.8, 74], [27.6, -13.6, 82], [31.6, -13.8, 90]],
    eber: [AX + 0.6, AZ - 0.3, 150]
  };
  var glatt, fbm, vrausch;
  function segAbst(px, pz, ax, az, bx, bz) { return W.segAbst(px, pz, ax, az, bx, bz); }
  function wegAbst(x, z) { var m = 1e9; for (var i = 0; i < WEG.length - 1; i++) m = Math.min(m, segAbst(x, z, WEG[i][0], WEG[i][1], WEG[i + 1][0], WEG[i + 1][1])); return m; }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }

  var MEIDEN = function () { return false; }, NACHBAR = null;   // Platz am Steg zur nächsten Insel; deren Küste (Seegrund weicht ihr aus)
  function grund(x, z) {
    if (NACHBAR) { var nk = NACHBAR(x, z), ek = kueste(x, z); if (nk > ek && ek < -1) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function grundEigen(x, z) {
    var h = 0.14 + 0.17 * Math.sin(x * 0.27 + 1.3) * Math.cos(z * 0.31 - 0.8) + 0.08 * Math.sin(x * 0.63 - z * 0.47) + 0.035 * Math.sin(x * 1.9 + z * 1.4);
    h -= 0.035 * glatt(0.9, 0.2, wegAbst(x, z));                                                     // Weg leicht ausgetreten
    var ad = arenaAbst(x, z); h += (0.06 - h) * glatt(AR + 1.5, AR - 0.2, ad); h -= 0.07 * glatt(AR - 0.4, AR * 0.25, ad);   // Suhle: eben, in der Mitte eingesunken
    var qd = quellAbst(x, z); h += (0.12 - h) * glatt(QR + 1.1, QR + 0.1, qd); h -= 0.42 * glatt(QR, QR * 0.45, qd);       // Quelle: Mulde mit Wasser
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.3 * u;
    return h;
  }

  /* ---------- Steg zur Weide ---------- */
  var STEG_Z, SX1, SX2, SHW = 0.78, KETTE_X;
  function deckY(x) { var t = Math.max(0, Math.min(1, (x - SX1) / (SX2 - SX1))); return 0.17 + 0.07 * Math.sin(Math.PI * t); }

  function Insel2(szene, renderer, zf, opts) {
    T = window.THREE; W = KK.WELT; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    var self = this;
    opts = opts || {};
    MEIDEN = opts.meiden || function () { return false; }; NACHBAR = opts.nachbar || null;
    this.nr = 2; this.mx = MX; this.mz = MZ; this.R = 13.4; this.randR = randR;
    STEG_Z = W.STEG_Z;
    var x = 8; while (x < 20 && W.kueste1(x, STEG_Z) > 1.6) x += 0.05; SX1 = x - 0.6;   // Steg beginnt gut 2 m vor dem Ufer der Weide …
    x = 26; while (x > 14 && kueste(x, STEG_Z) > 1.6) x -= 0.05; SX2 = x + 0.6;        // … und endet gut 2 m im Herbstwald
    // Kette gleich hinter dem letzten begehbaren Stück Ufer (auch seitlich neben dem Steg): niemand kommt drumherum
    var kx = SX1;
    for (var dz = -1.6; dz <= 1.6; dz += 0.2) { x = 8; while (x < 20 && W.kueste1(x, STEG_Z + dz) > 1.2) x += 0.05; kx = Math.max(kx, x); }
    KETTE_X = kx + 0.4;
    this.steg = { x1: SX1, x2: SX2, z: STEG_Z, halb: SHW, ketteX: KETTE_X };
    this.gesperrt = true;
    this.hindernisse = [];
    this.grenze = GRENZE; this.kueste = kueste; this.plaetze = PLAETZE;
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX - 1.2, QZ - 1.5] };
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.stegHoehe = function (x, z) { return (x >= SX1 && x <= SX2 && Math.abs(z - STEG_Z) <= SHW + 0.02) ? deckY(x) : null; };
    this.stegFrei = function (x, z, r) {
      if (x < SX1 - 0.3 || x > SX2 + 0.3 || Math.abs(z - STEG_Z) > SHW + 0.6) return null;
      r = r || 0.3;
      var aufDeck = Math.abs(z - STEG_Z) <= SHW - r * 0.6;
      var land = W.kueste1(x, z) > 0.95 + r || kueste(x, z) > 0.95 + r;
      if (self.gesperrt && x > KETTE_X - r && x < SX2 && (aufDeck || !land)) return false;   // die Kette sperrt den Steg
      if (aufDeck) return true;
      return land ? null : false;
    };
    // Bäume zuerst festlegen: Boden-Bild malt darunter Laub
    this.baeumePlanen(zf);
    this.boden(szene, renderer, zf);
    this.dinge(szene, zf);
    this.hochsitz(szene, zf);   // Wahrzeichen: Hochsitz am Waldrand im Südwesten
    this.stegBauen(szene, zf);
    this.pflanzen(szene, zf);
    var eichen = W.baeumeBauen(szene, zf, this.eichen, { seed: 777, blatt: ['#c8641e', '#e0902a', '#b8401c', '#d8a838', '#9a3a18', '#e8b040'] }, this.baumOrte = [], this.hindernisse, grund);
    var birken = W.baeumeBauen(szene, zf, this.birken, { seed: 991, blatt: ['#e8c040', '#f0d050', '#d8a830', '#c8b040', '#f2dc6a', '#b89a30'], rinde: birkenRinde }, this.baumOrte, this.hindernisse, grund);
    this.laub = [eichen.laub, birken.laub];
    // für die Karte
    this.info = { nr: 2, name: 'El Bosque Otoñal', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.baumOrte.map(function (b) { return [b.x, b.z, b.r]; }), farbeBaum: '#c8641e',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'suhle', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !self.gesperrt; } });
  }

  /* Hochsitz (Kanzel): vier Rundholz-Beine, Leiter, Bretterhäuschen mit Sehschlitz und Dachpappe */
  Insel2.prototype.hochsitz = function (szene, zf) {
    var x = 27.5, z = -8.3, g = new T.Group(); g.position.set(x, grund(x, z) - 0.05, z);   // am Rand der Lichtung, gleich nördlich vom Weg – gut zu sehen
    g.rotation.y = 0.5;   // Leiter zeigt schräg zum Weg
    // durchsicht: steht Grollo dahinter, wird der Hochsitz um ihn herum durchsichtig (wie die Bäume)
    var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5a4430, roughness: 0.92 }), 'holz', 0.003, 0.6, 0.4));
    var brett = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a6a48, roughness: 0.88, vertexColors: true }), 'holz', 0.0025, 0.5, 0.3));
    var pappe = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x2e3a26, roughness: 0.8 }), 'grob', 0.003, 0.5, 0.3));
    var H = 2.05, B = 0.62;
    function stamm(ax, ay, az, bx, by, bz, r, mat) {
      var a = new T.Vector3(ax, ay, az), b = new T.Vector3(bx, by, bz), l = a.distanceTo(b);
      var m = new T.Mesh(new T.CylinderGeometry(r * 0.85, r, l, 9), mat || rinde); m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(m); return m;
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { stamm(s[0] * (B + 0.22), 0, s[1] * (B + 0.22), s[0] * B, H + 0.05, s[1] * B, 0.075); });
    [[-1, -1, 1, -1], [-1, 1, 1, 1], [-1, -1, -1, 1], [1, -1, 1, 1]].forEach(function (s) {   // Querstreben (Kreuz) zwischen den Beinen
      stamm(s[0] * (B + 0.17), 0.3, s[1] * (B + 0.17), s[2] * (B + 0.06), 1.5, s[3] * (B + 0.06), 0.035);
      stamm(s[2] * (B + 0.17), 0.3, s[3] * (B + 0.17), s[0] * (B + 0.06), 1.5, s[1] * (B + 0.06), 0.035);
    });
    function bretter(w, h, d, n, quer) {   // Wand aus einzelnen Brettern mit leicht anderer Farbe
      var gr = new T.Group();
      for (var i = 0; i < n; i++) {
        var bg = quer ? new T.BoxGeometry(w, h / n - 0.008, d) : new T.BoxGeometry(w / n - 0.008, h, d), f = 0.8 + zf() * 0.35, col = [], cnt = bg.attributes.position.count;
        for (var k = 0; k < cnt; k++) col.push(f, f * 0.97, f * 0.92);
        bg.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        var m = new T.Mesh(bg, brett); if (quer) m.position.y = -h / 2 + (i + 0.5) * h / n; else m.position.x = -w / 2 + (i + 0.5) * w / n; gr.add(m);
      }
      return gr;
    }
    var boden = bretter(B * 2 + 0.2, B * 2 + 0.2, 0.05, 1, true); boden.rotation.x = -Math.PI / 2; boden.position.y = H; g.add(boden);
    var W_ = B * 2 + 0.1, WH = 1.0;
    var vorn = bretter(W_, 0.55, 0.04, 6, false); vorn.position.set(0, H + 0.3, B + 0.05); g.add(vorn);              // vorn: Brüstung, darüber der Sehschlitz
    var vornOben = bretter(W_, 0.16, 0.04, 6, false); vornOben.position.set(0, H + WH - 0.06, B + 0.05); g.add(vornOben);
    var hinten = bretter(W_, WH + 0.1, 0.04, 6, false); hinten.position.set(0, H + 0.5, -B - 0.05); g.add(hinten);
    [-1, 1].forEach(function (s) { var sw = bretter(W_ + 0.08, WH, 0.04, 6, false); sw.rotation.y = Math.PI / 2; sw.position.set(s * (B + 0.05), H + 0.5, 0); g.add(sw); });
    var dach = new T.Mesh(new T.BoxGeometry(W_ + 0.4, 0.05, W_ + 0.5), pappe); dach.position.set(0, H + WH + 0.12, 0.02); dach.rotation.x = 0.18; g.add(dach);
    // Leiter vorn, schräg angelehnt
    var lz = B + 0.08, lf = 1.35;
    [-0.24, 0.24].forEach(function (lx) { stamm(lx, 0, lz + lf, lx, H + 0.1, lz, 0.04); });
    for (var sp = 1; sp < 8; sp++) { var t = sp / 8; stamm(-0.24, H * t, lz + lf * (1 - t), 0.24, H * t, lz + lf * (1 - t), 0.022); }
    W.verschmelzen(g); szene.add(g);   // ~60 Bretter/Stämme → 3 Zeichen-Aufrufe
    this.hindernisse.push({ x: x, z: z, r: B + 0.35 });
    var lv = new T.Vector3(0, 0, lz + lf * 0.6).applyQuaternion(g.quaternion); this.hindernisse.push({ x: x + lv.x, z: z + lv.z, r: 0.3 });   // Leiterfuß
    this.wahrzeichen = [{ art: 'hochsitz', name: 'Puesto de caza', x: x, z: z }];
  };

  function birkenRinde(a, hy, sd) {   // weiße Rinde mit schwarzen Querstreifen, unten dunkel und rissig
    var streif = vrausch(a * 2.2 + sd, hy * 26) > 0.72 ? 1 : 0, fleck = vrausch(a * 5 + sd, hy * 60);
    var w = 0.62 + 0.12 * fleck, unten = glatt(0.25, 0.0, hy);
    w = w * (1 - 0.88 * streif) * (1 - 0.75 * unten);
    return [w, w * 0.97, w * 0.92];
  }

  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.22) {   // umgestürzte Stämme rund um die Suhle, Eingang im Westen
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  /* ---------- Bäume planen: Eichen in Herbstfarben + Birken in Gold; frei bleiben Weg, Suhle, Quelle, Gegnerplätze, Steg ---------- */
  Insel2.prototype.baeumePlanen = function (zf) {
    var alle = [], heime = PLAETZE.pilzwichte.concat(PLAETZE.rotkeiler, [PLAETZE.eber]);
    // nur als Waldrand rund ums Ufer: in der Mitte würden Kronen Grollo und die Gegner verdecken
    for (var i = 0; i < 900 && alle.length < 30; i++) {
      var a = zf() * 6.283, rr = 6 + zf() * 6, x = MX + Math.cos(a) * rr, z = MZ + Math.sin(a) * rr, kz = kueste(x, z);
      if (kz < 2.0 || kz > (z < MZ ? 4.6 : 3.4) || wegAbst(x, z) < 1.7 || arenaAbst(x, z) < AR + 1.6 || quellAbst(x, z) < 2.7) continue;
      if (x < SX2 + 2.2 && Math.abs(z - STEG_Z) < 2.4) continue;
      if (MEIDEN(x, z)) continue;
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.9; })) continue;
      if (alle.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 2.2; })) continue;
      alle.push([x, z, 0.82 + zf() * 0.3]);
    }
    this.eichen = alle.filter(function (b, i) { return i % 3 !== 2; });
    this.birken = alle.filter(function (b, i) { return i % 3 === 2; }).map(function (b) { return [b[0], b[1], b[2] * 0.88]; });
    this.alleBaeume = alle;
  };
  function baumNahe(alle, x, z) {   // 0..1: wie sehr liegt hier Laub von einem Baum
    var s = 0; for (var i = 0; i < alle.length; i++) { var dx = x - alle[i][0], dz = z - alle[i][1], d2 = dx * dx + dz * dz; if (d2 < 12) s += Math.exp(-d2 / (3.2 * alle[i][2])); }
    return Math.min(1, s);
  }

  /* ---------- Boden: Waldboden mit Moos und buntem Laub, Weg, Schlamm-Suhle, Quelle, Ufer ---------- */
  Insel2.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data, alle = this.alleBaeume;
    var GRAS = [0.3, 0.29, 0.075], MOOS = [0.13, 0.2, 0.045], BODEN = [0.24, 0.16, 0.07];
    var L1 = [0.55, 0.2, 0.035], L2 = [0.4, 0.085, 0.025], L3 = [0.62, 0.42, 0.07], ERDE = [0.27, 0.18, 0.095], ERDE2 = [0.19, 0.13, 0.07];
    var SCHL = [0.12, 0.08, 0.04], PFUETZE = [0.06, 0.045, 0.03], SAND = [0.56, 0.47, 0.32], KIES = [0.33, 0.31, 0.27], NASS = [0.3, 0.24, 0.16], TIEF = [0.12, 0.2, 0.19];
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    var nahe = new Float32Array(128 * 128);   // Baumnähe grob vorrechnen (schnell)
    for (var j = 0; j < 128; j++) for (var i = 0; i < 128; i++) nahe[j * 128 + i] = baumNahe(alle, X0 + (i + 0.5) / 128 * GROESSE, Z0 + (j + 0.5) / 128 * GROESSE);
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE;
        var k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.6) { f = TIEF; }
        else {
          var n1 = fbm(x * 0.3, z * 0.3, 3), n2 = fbm(x * 1.5 + 40, z * 1.5, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(GRAS, MOOS, glatt(0.42, 0.66, n1));
          f = mix(f, BODEN, glatt(0.5, 0.75, fbm(x * 0.6 + 3, z * 0.6, 2)) * 0.6);
          var bn = nahe[Math.min(127, Math.floor((z - Z0) / GROESSE * 128)) * 128 + Math.min(127, Math.floor((x - X0) / GROESSE * 128))];
          var laubF = mix(L1, L2, glatt(0.35, 0.7, n2)); laubF = mix(laubF, L3, glatt(0.62, 0.85, n3) * 0.8);
          f = mix(f, laubF, Math.min(0.88, 0.22 + glatt(0.4, 0.75, fbm(x * 0.45 + 9, z * 0.45, 2)) * 0.45 + bn * 0.75));
          f = mix(f, [f[0] * 0.75, f[1] * 0.8, f[2] * 0.75], n3 * 0.45);
          var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.35;
          if (wr < 0.95) f = mix(f, mix(ERDE, ERDE2, n3 * 0.7 + glatt(0.15, 0.0, Math.abs(w - 0.28)) * 0.4), glatt(0.95, 0.45, wr) * (0.85 + 0.15 * n3));
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.8) {
            f = mix(f, mix(SCHL, ERDE2, glatt(0.3, 0.7, n2) * 0.5), glatt(AR + 0.8, AR - 0.3, ad) * 0.95);
            if (ad < AR - 0.4) f = mix(f, PFUETZE, glatt(0.56, 0.68, fbm(x * 1.1 + 70, z * 1.1, 2)) * 0.9);
          }
          var qd = quellAbst(x, z);
          if (qd < QR + 1.4) { f = mix(f, mix(MOOS, [0.06, 0.12, 0.03], n3), glatt(QR + 1.4, QR + 0.2, qd) * 0.8); f = mix(f, mix(KIES, TIEF, 0.5), glatt(QR + 0.05, QR - 0.2, qd)); }
          if (k < 2.2) {
            f = mix(f, mix(SAND, KIES, glatt(0.5, 0.8, n2) * 0.6), glatt(2.2, 1.3, k + (n1 - 0.5) * 0.6));
            f = mix(f, NASS, glatt(1.0, 0.45, k) * 0.8);
            f = mix(f, mix([0.42, 0.42, 0.33], TIEF, glatt(0.2, -2.5, k)), glatt(0.45, -0.3, k));
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: Blätter auf dem Boden, Kiesel am Ufer, Hufabdrücke in der Suhle
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    var BLATT = ['#d8742a', '#b8461e', '#e8a63a', '#8a3416', '#f0c050', '#c25a1a', '#a8401a'];
    for (var i2 = 0; i2 < 16000; i2++) {
      var bx = X0 + zf() * GROESSE, bz = Z0 + zf() * GROESSE, kk = kueste(bx, bz);
      if (kk < 1.1 || arenaAbst(bx, bz) < AR - 0.2 || quellAbst(bx, bz) < QR + 0.2) continue;
      if (zf() > 0.25 + 0.75 * baumNahe(alle, bx, bz)) continue;
      var p = wp(bx, bz), rr = 2.2 + zf() * 3.2, wi = zf() * 3.14;
      g2.globalAlpha = 0.28; g2.fillStyle = '#20140a'; g2.beginPath(); g2.ellipse(p[0] + 0.9, p[1] + 1.1, rr, rr * 0.55, wi, 0, 7); g2.fill();
      g2.globalAlpha = 0.9; g2.fillStyle = BLATT[i2 % BLATT.length]; g2.beginPath(); g2.ellipse(p[0], p[1], rr, rr * 0.55, wi, 0, 7); g2.fill();
    }
    for (i2 = 0; i2 < 3200; i2++) {
      var sx = X0 + zf() * GROESSE, sz = Z0 + zf() * GROESSE, sk = kueste(sx, sz);
      if (!(sk > 0.1 && sk < 1.6)) continue;
      var q = wp(sx, sz), r2 = 1.2 + zf() * 4;
      g2.globalAlpha = 0.5; g2.fillStyle = '#2a2116'; g2.beginPath(); g2.ellipse(q[0] + 0.8, q[1] + 1.2, r2 * 1.1, r2 * 0.8, 0, 0, 7); g2.fill();
      g2.globalAlpha = 0.85; g2.fillStyle = ['#9c9381', '#857b6a', '#b0a58e', '#6f675a'][i2 % 4]; g2.beginPath(); g2.ellipse(q[0], q[1], r2, r2 * 0.72, zf() * 3, 0, 7); g2.fill();
    }
    for (i2 = 0; i2 < 140; i2++) {   // Hufabdrücke des Ebers (paarig, klein)
      var ha = zf() * 6.283, hr = Math.sqrt(zf()) * (AR - 0.3), hq = wp(AX + Math.cos(ha) * hr, AZ + Math.sin(ha) * hr);
      g2.globalAlpha = 0.4; g2.fillStyle = '#140c05';
      g2.beginPath(); g2.ellipse(hq[0] - 1.6, hq[1], 1.3, 2.4, 0.2, 0, 7); g2.fill(); g2.beginPath(); g2.ellipse(hq[0] + 1.6, hq[1], 1.3, 2.4, -0.2, 0, 7); g2.fill();
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund);
  };

  /* ---------- Dinge: Stämme um die Suhle, Quelle mit Steinkranz, Felsen am Ufer ---------- */
  Insel2.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    // umgestürzte Stämme im Kreis: Rinde mit Moos, Schnittflächen hell mit Jahresringen
    var ringCv = document.createElement('canvas'); ringCv.width = ringCv.height = 128; var rg = ringCv.getContext('2d');
    rg.fillStyle = '#c9a874'; rg.fillRect(0, 0, 128, 128);
    for (var rr = 3; rr < 64; rr += 3.2) { rg.strokeStyle = rr % 2 < 1 ? '#9a7a4a' : '#b8925e'; rg.lineWidth = 1.4; rg.beginPath(); rg.arc(64 + Math.sin(rr) * 1.5, 64, rr, 0, 7); rg.stroke(); }
    rg.strokeStyle = '#4a3420'; rg.lineWidth = 7; rg.beginPath(); rg.arc(64, 64, 61, 0, 7); rg.stroke();
    var ringT = new T.CanvasTexture(ringCv); ringT.colorSpace = T.SRGBColorSpace;
    var rinde = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2);
    var schnitt = new T.MeshStandardMaterial({ map: ringT, roughness: 0.85 });
    var nL = 8, bogen = 2 * Math.PI - 2 * TOR;
    for (var i = 0; i < nL; i++) {
      var a1 = Math.PI + TOR + bogen * i / nL, a2 = Math.PI + TOR + bogen * (i + 1) / nL;
      var x1 = AX + Math.cos(a1) * AR, z1 = AZ + Math.sin(a1) * AR, x2 = AX + Math.cos(a2) * AR, z2 = AZ + Math.sin(a2) * AR;
      var len = Math.hypot(x2 - x1, z2 - z1) + 0.35 + zf() * 0.2, rad = 0.2 + zf() * 0.07;
      var g = new T.CylinderGeometry(rad * 0.92, rad, len, 16, 6), pa = g.attributes.position, col = [], v = new T.Vector3();
      for (var j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j); var an = Math.atan2(v.z, v.x), moos = glatt(0.2, 0.8, Math.sin(an)) * glatt(0.4, 0.7, fbm(v.y * 3 + i, an * 2, 2));
        var hell = 0.05 + 0.035 * vrausch(an * 3 + i * 5, v.y * 9);   // dunkle, rissige Rinde (die Sonne hellt stark auf)
        col.push(hell * (1 - moos) + 0.035 * moos, hell * 0.74 * (1 - moos) + 0.08 * moos, hell * 0.55 * (1 - moos) + 0.016 * moos);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      var stamm = new T.Mesh(g, [rinde, schnitt, schnitt]);
      var mx = (x1 + x2) / 2, mz = (z1 + z2) / 2;
      stamm.position.set(mx, grund(mx, mz) + rad * 0.75, mz);
      stamm.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), Math.PI / 2 + (zf() - 0.5) * 0.06, 'YXZ');
      stamm.castShadow = true; stamm.receiveShadow = true; szene.add(stamm);
    }
    // Quelle: Wasser mit Ringen, Steinkranz rundherum
    var orte = [];
    for (i = 0; i < 11; i++) { var qa = i / 11 * 6.283 + zf() * 0.2; orte.push([QX + Math.cos(qa) * (QR + 0.12), QZ + Math.sin(qa) * (QR + 0.12), 0.17 + zf() * 0.1, i * 3.1]); }
    W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.1, 0.2, 0.05], 0.62);   // dunkle, bemooste Quellsteine
    var wm = new T.MeshStandardMaterial({ color: 0x0f3a40, roughness: 0.04, metalness: 0.15, envMapIntensity: 1.3, transparent: true, opacity: 0.9 });   // tiefes, dunkles Quellwasser
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 d = vKkQ - vec2( 0.18, 0.1 ); float l = length( d ); float w = sin( l * 38.0 - uZeit * 5.0 ) * exp( -l * 3.0 ) * 0.16;',
        '  vec2 g = d / max( l, 0.001 ) * w + vec2( sin( vKkQ.x * 11.0 + uZeit * 1.3 ), cos( vKkQ.y * 13.0 + uZeit * 1.7 ) ) * 0.02;',
        '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-quelle1'; };
    var wasser = new T.Mesh(new T.CircleGeometry(QR + 0.05, 40), wm); wasser.rotation.x = -Math.PI / 2; wasser.position.set(QX, 0.02, QZ); szene.add(wasser);
    H.push({ x: QX, z: QZ, r: QR + 0.05 });
    // Felsen am Ufer (nicht am Steg)
    orte = [];
    for (i = 0; i < 28; i++) { var a = zf() * 6.283, k = 0.3 + zf() * 1.2, R = randR(a) - k, fx = MX + Math.cos(a) * R, fz = MZ + Math.sin(a) * R; if (fx < SX2 + 2 && Math.abs(fz - STEG_Z) < 2.4) continue; if (MEIDEN(fx, fz)) continue; orte.push([fx, fz, 0.1 + zf() * 0.22, i * 7.3]); }
    [[35.0, -3.4, 0.34], [24.0, -12.6, 0.3], [33.6, 4.2, 0.28], [40.6, -5.2, 0.36]].forEach(function (o) { if (kueste(o[0], o[1]) > 1.5 && !MEIDEN(o[0], o[1])) orte.push(o); });
    W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.24, 0.2, 0.06], 0.85);
  };

  /* ---------- Steg: Bohlen auf zwei Längsbalken, Pfähle im Wasser, kniehohes Geländer; Sperrkette am Weide-Ende ---------- */
  Insel2.prototype.stegBauen = function (szene, zf) {
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), teile = [];
    function farbig(g, hex, varianz) {
      var c = new T.Color(hex), n = g.attributes.position.count, A = new Float32Array(n * 3), f = 1 + (zf() - 0.5) * (varianz || 0.25);
      for (var i = 0; i < n; i++) { A[i * 3] = c.r * f; A[i * 3 + 1] = c.g * f; A[i * 3 + 2] = c.b * f; }
      g.setAttribute('color', new T.BufferAttribute(A, 3)); return g;
    }
    var hoehe = function (x, z) { return x > GRENZE ? grund(x, z) : W.hoehe1(x, z); };
    for (var x = SX1; x <= SX2; x += 0.21) {   // Bohlen quer
      var y = deckY(x) - 0.03; if (hoehe(x, STEG_Z) > y + 0.04) continue;
      var b = farbig(new T.BoxGeometry(0.19, 0.06, SHW * 2 + 0.08), 0xffffff, 0.35);
      E.set((zf() - 0.5) * 0.04, (zf() - 0.5) * 0.05, (zf() - 0.5) * 0.03); Q.setFromEuler(E);
      M4.compose(P.set(x, y, STEG_Z + (zf() - 0.5) * 0.05), Q, S.set(1, 1, 1)); teile.push({ g: b, m: M4.clone() });
    }
    [-1, 1].forEach(function (sz) {
      var zz = STEG_Z + sz * (SHW - 0.1);
      for (var x1 = SX1; x1 < SX2 - 0.01; x1 += 1.4) {   // Längsbalken in Stücken (folgen der Wölbung)
        var x2 = Math.min(SX2, x1 + 1.4), y1 = deckY(x1) - 0.12, y2 = deckY(x2) - 0.12, len = Math.hypot(x2 - x1, y2 - y1);
        var g = farbig(new T.BoxGeometry(len + 0.02, 0.15, 0.12), 0xcfc0a8, 0.1); E.set(0, 0, Math.atan2(y2 - y1, x2 - x1)); Q.setFromEuler(E);
        M4.compose(P.set((x1 + x2) / 2, (y1 + y2) / 2, zz), Q, S.set(1, 1, 1)); teile.push({ g: g, m: M4.clone() });
      }
      for (var xp = SX1 + 0.7; xp < SX2 - 0.3; xp += 1.4) {   // Pfähle bis in den Seegrund, oben kniehohe Geländerpfosten
        var unten = Math.min(hoehe(xp, zz) - 0.1, -1.5), oben = deckY(xp) + 0.5, ph = oben - unten;
        var po = farbig(new T.CylinderGeometry(0.07, 0.085, ph, 9), 0xa8987e, 0.15); M4.compose(P.set(xp, unten + ph / 2, STEG_Z + sz * (SHW + 0.02)), Q.identity(), S.set(1, 1, 1)); teile.push({ g: po, m: M4.clone() });
        var xq = Math.min(SX2 - 0.3, xp + 1.4);
        if (xq - xp > 0.3) {
          var yq = deckY(xq) + 0.46, yp = deckY(xp) + 0.46, hl = farbig(new T.BoxGeometry(xq - xp + 0.08, 0.065, 0.07), 0xc8b8a0, 0.1);
          E.set(0, 0, Math.atan2(yq - yp, xq - xp)); Q.setFromEuler(E); M4.compose(P.set((xp + xq) / 2, (yp + yq) / 2, STEG_Z + sz * (SHW + 0.02)), Q, S.set(1, 1, 1)); teile.push({ g: hl, m: M4.clone() });
        }
      }
    });
    var holz = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.88, vertexColors: true }), 'holz', 0.0025, 0.5, 0.3);
    var steg = new T.Mesh(W.zusammen(teile), holz); steg.castShadow = true; steg.receiveShadow = true; szene.add(steg);
    // Sperre: zwei dicke Pfosten, schwere Kette quer, Schild mit Schloss (zeigt zur Kamera)
    var sperre = new T.Group(); szene.add(sperre); this.sperre = sperre;
    var dunkel = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5e4630, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3);
    var eisen = new T.MeshStandardMaterial({ color: 0x4a4a4e, metalness: 0.8, roughness: 0.42 });
    var yK = deckY(KETTE_X), hk = hoehe(KETTE_X, STEG_Z), pOben = Math.max(yK, hk) + 0.92, pUnten = Math.min(hk, -0.2) - 0.5;
    [-1, 1].forEach(function (sz) {   // dicke Pfosten neben dem Steg, bis in den Grund gerammt
      var p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, pOben - pUnten, 12), dunkel); p.position.set(KETTE_X, (pOben + pUnten) / 2, STEG_Z + sz * (SHW + 0.1)); p.castShadow = true; sperre.add(p);
      var kp = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), eisen); kp.position.set(KETTE_X, Math.max(yK, hk) + 0.93, STEG_Z + sz * (SHW + 0.1)); kp.scale.y = 0.6; sperre.add(kp);
    });
    this.hindernisse.push({ x: KETTE_X, z: STEG_Z - SHW - 0.1, r: 0.13 }, { x: KETTE_X, z: STEG_Z + SHW + 0.1, r: 0.13 });
    var kette = new T.Group(); sperre.add(kette); this.kette = kette;
    // Glieder abwechselnd hochkant und flach, leicht durchhängend
    var glied = new T.TorusGeometry(0.05, 0.015, 6, 14), nG = 20, z1 = STEG_Z - SHW - 0.1, z2 = STEG_Z + SHW + 0.1, oben = Math.max(yK, hk) + 0.8;
    for (var i = 0; i < nG; i++) {
      var t = (i + 0.5) / nG, zg = z1 + (z2 - z1) * t, yg = oben - 0.26 * Math.sin(Math.PI * t), neig = -0.26 * Math.PI * Math.cos(Math.PI * t) / (z2 - z1);
      var m = new T.Mesh(glied, eisen); m.position.set(KETTE_X, yg, zg);
      if (i % 2) { m.rotation.set(Math.PI / 2 + neig, 0, 0); m.scale.set(1, 1.35, 1); }
      else { m.rotation.set(neig, Math.PI / 2, 0, 'XYZ'); m.scale.set(1.35, 1, 1); }
      m.castShadow = true; kette.add(m);
    }
    var sc = document.createElement('canvas'); sc.width = 128; sc.height = 96; var sg = sc.getContext('2d');
    var hg = sg.createLinearGradient(0, 0, 0, 96); hg.addColorStop(0, '#8a6038'); hg.addColorStop(1, '#5e3e20'); sg.fillStyle = hg; sg.fillRect(0, 0, 128, 96);
    sg.strokeStyle = '#3a2410'; sg.lineWidth = 6; sg.strokeRect(3, 3, 122, 90);
    sg.font = '58px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('🔒', 64, 52);
    var st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace;
    var schild = new T.Mesh(new T.PlaneGeometry(0.44, 0.33), new T.MeshStandardMaterial({ map: st, roughness: 0.8 }));
    schild.position.set(KETTE_X, Math.max(yK, hk) + 0.62, z2 + 0.13); schild.rotation.x = -0.15; schild.castShadow = true; kette.add(schild);
  };
  Insel2.prototype.oeffnen = function (an) { this.gesperrt = !an; if (this.kette) this.kette.visible = !an; };

  /* ---------- Pflanzen: Herbstgras, Farn unter den Bäumen, buntes Laub, Pilze (auch Hexenringe) ---------- */
  Insel2.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, alle = this.alleBaeume, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color();
    function inHindernis(x, z, f) { if (MEIDEN(x, z)) return true; for (var i = 0; i < H.length; i++) { var o = H[i]; if (Math.hypot(x - o.x, z - o.z) < o.r * (f || 0.9)) return true; } return false; }
    function amStamm(x, z) { for (var i = 0; i < alle.length; i++) if (Math.hypot(x - alle[i][0], z - alle[i][1]) < 0.42 * alle[i][2]) return true; return false; }
    var dichte = function (x, z) {
      if (kueste(x, z) < 1.25) return 0;
      var w = wegAbst(x, z); if (w < 0.62) return 0; var d = glatt(0.62, 1.0, w);
      var ad = arenaAbst(x, z); if (ad < AR + 0.4) d *= ad > AR - 0.2 ? 0.6 : 0.05;
      if (quellAbst(x, z) < QR + 0.3) return 0;
      if (x < SX2 + 0.4 && Math.abs(z - STEG_Z) < SHW + 0.3) return 0;
      if (inHindernis(x, z) || amStamm(x, z)) return 0;
      return d * (0.35 + 0.4 * fbm(x * 0.4 + 15, z * 0.4, 2)) * (1 - 0.45 * baumNahe(alle, x, z));
    };
    // Herbstgras: halb vertrocknet, gelbgrün bis strohfarben
    var grasGeo = W.bueschel(9, 0.07, 0.2, 0.024, 177, 0.45, 0.075, [0.12, 0.13, 0.04], [0.36, 0.42, 0.12]);
    var grasMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.2, 0.035);
    var KX = 4, KZ = 4, x0 = MX - 12.5, z0 = MZ - 12.5, bx = 25 / KX, bz = 25 / KZ;
    for (var kx = 0; kx < KX; kx++) for (var kz = 0; kz < KZ; kz++) {
      var liste = [];
      for (var v = 0; v < 1100 && liste.length < 380; v++) { var x = x0 + (kx + zf()) * bx, z = z0 + (kz + zf()) * bz; if (zf() < dichte(x, z)) liste.push([x, z]); }
      if (!liste.length) continue;
      var im = new T.InstancedMesh(grasGeo, grasMat, liste.length);
      liste.forEach(function (p, i) {
        var gr = 0.75 + zf() * 0.7; E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25); Q.setFromEuler(E);
        M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.5), gr)); im.setMatrixAt(i, M4);
        var tro = fbm(p[0] * 0.3 + 2, p[1] * 0.3, 2); c.setRGB(1.2 + 0.45 * tro, 0.95 + 0.02 * tro, 0.7 - 0.25 * tro); im.setColorAt(i, c);
      });
      im.receiveShadow = true; im.computeBoundingSphere(); szene.add(im);
    }
    // Farn unter den Bäumen (breite Wedel, einige schon rostbraun)
    var farnGeo = W.bueschel(9, 0.3, 0.52, 0.05, 313, 0.3, 0.05, [0.06, 0.1, 0.025], [0.22, 0.4, 0.08]);
    var farnMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide }), 0.5, 0.04);
    var fo = [];
    alle.forEach(function (b) { for (var n = 0; n < 16; n++) { var a = zf() * 6.283, rr = 0.7 + zf() * 1.9, x = b[0] + Math.cos(a) * rr, z = b[1] + Math.sin(a) * rr; if (dichte(x, z) > 0.05 || (kueste(x, z) > 1.4 && wegAbst(x, z) > 0.9 && !inHindernis(x, z, 1) && !amStamm(x, z) && arenaAbst(x, z) > AR + 0.5 && quellAbst(x, z) > QR + 0.4)) fo.push([x, z]); } });
    var farn = new T.InstancedMesh(farnGeo, farnMat, Math.max(1, fo.length));
    fo.forEach(function (p, i) { var gr = 0.8 + zf() * 0.6; E.set((zf() - 0.5) * 0.2, zf() * 6.283, (zf() - 0.5) * 0.2); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.02, p[1]), Q, S.set(gr, gr, gr)); farn.setMatrixAt(i, M4); var r_ = zf(); farn.setColorAt(i, c.setRGB(1 + r_ * 0.9, 1 - r_ * 0.25, 1 - r_ * 0.55)); });
    farn.receiveShadow = true; farn.computeBoundingSphere(); szene.add(farn);
    // buntes Laub obendrauf: echte Blätter (gelappte Form), unter Bäumen dicht
    var lc = document.createElement('canvas'); lc.width = lc.height = 64; var lg = lc.getContext('2d');
    lg.fillStyle = '#fff'; lg.translate(32, 32); lg.rotate(0.6);
    for (var kk = 0; kk < 5; kk++) { var t = kk / 4, rad = 14 * 0.22 * (1 - Math.abs(t - 0.45) * 0.9) * 2.2; lg.beginPath(); lg.arc(-rad * 0.55, (t - 0.5) * 40, rad, 0, 7); lg.arc(rad * 0.55, (t - 0.5) * 40 + rad * 0.3, rad, 0, 7); lg.fill(); }
    lg.fillRect(-1.2, 16, 2.4, 10);
    var lt = new T.CanvasTexture(lc); lt.colorSpace = T.SRGBColorSpace;
    var blattGeo = new T.PlaneGeometry(0.15, 0.15); blattGeo.rotateX(-Math.PI / 2);
    var blattMat = new T.MeshStandardMaterial({ map: lt, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.82 });
    var LAUB = [0xd8742a, 0xb8461e, 0xe8a63a, 0x8a3416, 0xf0c050, 0xc25a1a, 0xe0b040], lo = [];
    for (var i = 0; i < 16000 && lo.length < 3800; i++) {
      var lx = MX - 12.5 + zf() * 25, lz = MZ - 12.5 + zf() * 25;
      if (kueste(lx, lz) < 1.2 || arenaAbst(lx, lz) < AR - 0.1 || quellAbst(lx, lz) < QR + 0.2 || inHindernis(lx, lz, 1) || amStamm(lx, lz)) continue;
      if (zf() > 0.3 + 0.7 * baumNahe(alle, lx, lz) * (wegAbst(lx, lz) < 0.5 ? 0.4 : 1)) continue;
      lo.push([lx, lz]);
    }
    var laub = new T.InstancedMesh(blattGeo, blattMat, Math.max(1, lo.length));
    lo.forEach(function (p, i) { var gr = 0.7 + zf() * 0.6; E.set((zf() - 0.5) * 0.35, zf() * 6.283, (zf() - 0.5) * 0.35); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.012 + zf() * 0.01, p[1]), Q, S.set(gr, 1, gr)); laub.setMatrixAt(i, M4); laub.setColorAt(i, c.setHex(LAUB[i % LAUB.length])); });
    laub.receiveShadow = true; laub.computeBoundingSphere(); szene.add(laub);
    // Pilze: Fliegenpilze (rot, weiße Tupfen) in Hexenringen + einzeln, braune Steinpilze unter den Bäumen
    function pilzGeo(hut, tupfen) {
      var stiel = new T.CylinderGeometry(0.011, 0.016, 0.075, 8); stiel.translate(0, 0.0375, 0);
      var sc = []; for (var i = 0; i < stiel.attributes.position.count; i++) sc.push(0.85, 0.82, 0.74); stiel.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
      var kappe = new T.SphereGeometry(0.044, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2); kappe.scale(1, 0.62, 1); kappe.translate(0, 0.07, 0);
      var kc = [], kp = kappe.attributes.position;
      for (i = 0; i < kp.count; i++) { var wx = kp.getX(i), wy = kp.getY(i), wz = kp.getZ(i), punkt = tupfen && W.hash2(Math.floor(wx * 70 + 50), Math.floor(wz * 70 + 50) + Math.floor(wy * 60)) > 0.72; kc.push(punkt ? 0.9 : hut[0], punkt ? 0.88 : hut[1], punkt ? 0.8 : hut[2]); }
      kappe.setAttribute('color', new T.Float32BufferAttribute(kc, 3));
      var unter = new T.CircleGeometry(0.044, 16); unter.rotateX(Math.PI / 2); unter.translate(0, 0.07, 0);
      var uc = []; for (i = 0; i < unter.attributes.position.count; i++) uc.push(0.78, 0.7, 0.55); unter.setAttribute('color', new T.Float32BufferAttribute(uc, 3));
      return W.zusammen([{ g: stiel, m: null }, { g: kappe, m: null }, { g: unter, m: null }]);
    }
    var pm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
    var po = [], so = [];
    [[29.2, -8.8], [35.4, -2.0], [24.6, -8.6]].forEach(function (ring) {   // Hexenringe
      for (var n = 0; n < 11; n++) { var a = n / 11 * 6.283 + zf() * 0.3, x = ring[0] + Math.cos(a) * 0.75, z = ring[1] + Math.sin(a) * 0.75; if (kueste(x, z) > 1.3 && !inHindernis(x, z, 1) && wegAbst(x, z) > 0.6) po.push([x, z]); }
    });
    for (i = 0; i < 600 && po.length < 70; i++) { var px = MX - 11 + zf() * 22, pz = MZ - 11 + zf() * 22; if (dichte(px, pz) > 0.1 && zf() < 0.6) po.push([px, pz]); }
    alle.forEach(function (b) { for (var n = 0; n < 3; n++) { var a = zf() * 6.283, rr = 0.6 + zf() * 1.2, x = b[0] + Math.cos(a) * rr, z = b[1] + Math.sin(a) * rr; if (kueste(x, z) > 1.3 && !inHindernis(x, z, 1) && !amStamm(x, z) && wegAbst(x, z) > 0.6) so.push([x, z]); } });
    [[pilzGeo([0.62, 0.05, 0.03], true), po], [pilzGeo([0.33, 0.17, 0.07], false), so]].forEach(function (pp) {
      var m = new T.InstancedMesh(pp[0], pm, Math.max(1, pp[1].length));
      pp[1].forEach(function (p, i) { var gr = 1.0 + zf() * 0.9; E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.005, p[1]), Q, S.set(gr, gr * (0.85 + zf() * 0.3), gr)); m.setMatrixAt(i, M4); });
      m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); szene.add(m);
    });
  };

  KK.Insel2 = Insel2;
  KK.Insel2.lage = { mx: MX, mz: MZ, kueste: kueste };   // für den Steg zur nächsten Insel (schon vor dem Bauen bekannt)
})();
/* Kettenkrach – Bausteine für die Inseln ab Nr. 3 (sein Wunsch 13.12.: „mindestens 20 Inseln, nach und nach“).
   Jede neue Insel ist eine eigene Datei (kette-insel3.js …) und meldet sich an mit
     KK.INSELN_MEHR.push({ nr: 3, bauen: function (szene, renderer, welt, vorige) { … return insel; } })
   Die Welt (kette-welt.js) setzt daraus Höhe, „frei“, Karte und Heil-Orte zusammen.
   Hier: Steg in jede Richtung (mit Sperrkette), verschneite Tannen, Berg mit Schneekappe, Eisschollen, Dampf. */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  KK.INSELN_MEHR = KK.INSELN_MEHR || [];
  var T, W;
  function init() { T = window.THREE; W = KK.WELT; }

  /* ---------- Steg von Insel a nach Insel b ----------
     a/b: { mx, mz, kueste(x,z) } – findet selbst die Ufer (Steg beginnt und endet gut 2 m im Land), baut Bohlen, Pfähle,
     kniehohes Geländer und am Anfang eine Sperrkette mit Schloss-Schild. hoehe(x,z): Boden der Welt (für Pfähle/Bohlen). */
  function stegLage(a, b) {   // nur rechnen (ohne bauen): wo der Steg liegt – braucht die vorige Insel schon beim Bauen (Platz frei halten)
    var dx = b.mx - a.mx, dz = b.mz - a.mz, L0 = Math.hypot(dx, dz); dx /= L0; dz /= L0;
    var mx = (a.mx + b.mx) / 2, mz = (a.mz + b.mz) / 2, t = 0;
    while (t < L0 / 2 && a.kueste(mx - dx * t, mz - dz * t) <= 1.6) t += 0.05;
    var Ax = mx - dx * (t + 0.6), Az = mz - dz * (t + 0.6);
    t = 0; while (t < L0 / 2 && b.kueste(mx + dx * t, mz + dz * t) <= 1.6) t += 0.05;
    var Bx = mx + dx * (t + 0.6), Bz = mz + dz * (t + 0.6);
    return { Ax: Ax, Az: Az, Bx: Bx, Bz: Bz, dx: dx, dz: dz, nx: -dz, nz: dx, L: Math.hypot(Bx - Ax, Bz - Az) };
  }
  function stegZone(a, b) {   // Bereich am Steg (2,6 m Rand), in dem keine Bäume, Felsen, Pilze stehen sollen
    var l = stegLage(a, b);
    return function (x, z) { var px = x - l.Ax, pz = z - l.Az, u = px * l.dx + pz * l.dz, v = px * l.nx + pz * l.nz; return u > -2.6 && u < l.L + 2.6 && Math.abs(v) < 2.6; };
  }
  function Steg(szene, zf, a, b, hoehe) {
    init();
    var lg = stegLage(a, b), dx = lg.dx, dz = lg.dz, nx = lg.nx, nz = lg.nz, SHW = 0.78, self = this;
    var Ax = lg.Ax, Az = lg.Az, Bx = lg.Bx, Bz = lg.Bz, L = lg.L;
    function welt(u, v) { return [Ax + dx * u + nx * v, Az + dz * u + nz * v]; }
    // Kette gleich hinter dem letzten begehbaren Stück Ufer von a (auch seitlich neben dem Steg): niemand kommt drumherum
    var km = 0;
    for (var v = -1.6; v <= 1.6; v += 0.2) { var u = 0, p = welt(u, v); while (u < L && a.kueste(p[0], p[1]) > 1.2) { u += 0.05; p = welt(u, v); } km = Math.max(km, u); }
    var KU = km + 0.4;
    function deckY(u) { var q = Math.max(0, Math.min(1, u / L)); return 0.17 + 0.07 * Math.sin(Math.PI * q); }
    var posten = [welt(KU, -SHW - 0.1), welt(KU, SHW + 0.1)];
    this.a = { x: Ax, z: Az }; this.b = { x: Bx, z: Bz }; this.L = L; this.halb = SHW; this.ketteU = KU;
    var kp = welt(KU, 0); this.kettePunkt = { x: kp[0], z: kp[1] };
    this.linie = [[Ax, Az], [Bx, Bz]];
    this.gesperrt = true;
    function lokal(x, z) { var px = x - Ax, pz = z - Az; return [px * dx + pz * dz, px * nx + pz * nz]; }
    this.hoehe = function (x, z) { var l = lokal(x, z); return (l[0] >= 0 && l[0] <= L && Math.abs(l[1]) <= SHW + 0.02) ? deckY(l[0]) : null; };
    this.frei = function (x, z, r) {
      var l = lokal(x, z), u = l[0], v = l[1];
      if (u < -0.3 || u > L + 0.3 || Math.abs(v) > SHW + 0.6) return null;
      r = r || 0.3;
      for (var i = 0; i < 2; i++) if (Math.hypot(x - posten[i][0], z - posten[i][1]) < 0.13 + r) return false;
      var aufDeck = Math.abs(v) <= SHW - r * 0.6;
      var land = a.kueste(x, z) > 0.95 + r || b.kueste(x, z) > 0.95 + r;
      if (self.gesperrt && u > KU - r && u < L && (aufDeck || !land)) return false;   // die Kette sperrt den Steg
      if (aufDeck) return true;
      return land ? null : false;
    };
    this.nahKette = function (x, z) { var l = lokal(x, z); return Math.abs(l[1]) < 1.6 && l[0] > KU - 1.3 && l[0] < KU + 0.5; };
    this.frisch = function (x, z) { var l = lokal(x, z); return l[0] > -2.6 && l[0] < L + 2.6 && Math.abs(l[1]) < 2.6; };   // Platz am Steg frei halten (Bäume, Felsen, Gras)

    // --- bauen: im eigenen Rahmen (x = längs, z = quer), dann gedreht ---
    var gr = new T.Group(); gr.position.set(Ax, 0, Az); gr.rotation.y = Math.atan2(-dz, dx); szene.add(gr);
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), teile = [];
    function farbig(g, hex, varianz) {
      var c = new T.Color(hex), n = g.attributes.position.count, A = new Float32Array(n * 3), f = 1 + (zf() - 0.5) * (varianz || 0.25);
      for (var i = 0; i < n; i++) { A[i * 3] = c.r * f; A[i * 3 + 1] = c.g * f; A[i * 3 + 2] = c.b * f; }
      g.setAttribute('color', new T.BufferAttribute(A, 3)); return g;
    }
    function h(u, v) { var p = welt(u, v); return hoehe(p[0], p[1]); }
    for (var x = 0; x <= L; x += 0.21) {   // Bohlen quer
      var y = deckY(x) - 0.03; if (h(x, 0) > y + 0.04) continue;
      var bo = farbig(new T.BoxGeometry(0.19, 0.06, SHW * 2 + 0.08), 0xffffff, 0.35);
      E.set((zf() - 0.5) * 0.04, (zf() - 0.5) * 0.05, (zf() - 0.5) * 0.03); Q.setFromEuler(E);
      M4.compose(P.set(x, y, (zf() - 0.5) * 0.05), Q, S.set(1, 1, 1)); teile.push({ g: bo, m: M4.clone() });
    }
    [-1, 1].forEach(function (sz) {
      var zz = sz * (SHW - 0.1);
      for (var x1 = 0; x1 < L - 0.01; x1 += 1.4) {   // Längsbalken in Stücken (folgen der Wölbung)
        var x2 = Math.min(L, x1 + 1.4), y1 = deckY(x1) - 0.12, y2 = deckY(x2) - 0.12, len = Math.hypot(x2 - x1, y2 - y1);
        var g = farbig(new T.BoxGeometry(len + 0.02, 0.15, 0.12), 0xcfc0a8, 0.1); E.set(0, 0, Math.atan2(y2 - y1, x2 - x1)); Q.setFromEuler(E);
        M4.compose(P.set((x1 + x2) / 2, (y1 + y2) / 2, zz), Q, S.set(1, 1, 1)); teile.push({ g: g, m: M4.clone() });
      }
      for (var xp = 0.7; xp < L - 0.3; xp += 1.4) {   // Pfähle bis in den Seegrund, oben kniehohe Geländerpfosten
        var unten = Math.min(h(xp, sz * (SHW + 0.02)) - 0.1, -1.5), oben = deckY(xp) + 0.5, ph = oben - unten;
        var po = farbig(new T.CylinderGeometry(0.07, 0.085, ph, 9), 0xa8987e, 0.15); M4.compose(P.set(xp, unten + ph / 2, sz * (SHW + 0.02)), Q.identity(), S.set(1, 1, 1)); teile.push({ g: po, m: M4.clone() });
        var xq = Math.min(L - 0.3, xp + 1.4);
        if (xq - xp > 0.3) {
          var yq = deckY(xq) + 0.46, yp = deckY(xp) + 0.46, hl = farbig(new T.BoxGeometry(xq - xp + 0.08, 0.065, 0.07), 0xc8b8a0, 0.1);
          E.set(0, 0, Math.atan2(yq - yp, xq - xp)); Q.setFromEuler(E); M4.compose(P.set((xp + xq) / 2, (yp + yq) / 2, sz * (SHW + 0.02)), Q, S.set(1, 1, 1)); teile.push({ g: hl, m: M4.clone() });
        }
      }
    });
    var holz = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x8a7a66, roughness: 0.88, vertexColors: true }), 'holz', 0.0025, 0.5, 0.3);
    var steg = new T.Mesh(W.zusammen(teile), holz); steg.castShadow = true; steg.receiveShadow = true; gr.add(steg);
    // Sperre: zwei dicke Pfosten, schwere Kette quer, Schild mit Schloss (zeigt zur Kamera)
    var dunkel = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5e4630, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3);
    var eisen = new T.MeshStandardMaterial({ color: 0x4a4a4e, metalness: 0.8, roughness: 0.42 });
    var yK = deckY(KU), hk = h(KU, 0), pOben = Math.max(yK, hk) + 0.92, pUnten = Math.min(hk, -0.2) - 0.5;
    [-1, 1].forEach(function (sz) {
      var p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, pOben - pUnten, 12), dunkel); p.position.set(KU, (pOben + pUnten) / 2, sz * (SHW + 0.1)); p.castShadow = true; gr.add(p);
      var kn = new T.Mesh(new T.SphereGeometry(0.11, 12, 8), eisen); kn.position.set(KU, Math.max(yK, hk) + 0.93, sz * (SHW + 0.1)); kn.scale.y = 0.6; gr.add(kn);
    });
    var kette = new T.Group(); gr.add(kette); this.kette = kette;
    var glied = new T.TorusGeometry(0.05, 0.015, 6, 14), nG = 20, z1 = -SHW - 0.1, z2 = SHW + 0.1, obenK = Math.max(yK, hk) + 0.8;
    for (var i = 0; i < nG; i++) {
      var tt = (i + 0.5) / nG, zg = z1 + (z2 - z1) * tt, yg = obenK - 0.26 * Math.sin(Math.PI * tt), neig = -0.26 * Math.PI * Math.cos(Math.PI * tt) / (z2 - z1);
      var m = new T.Mesh(glied, eisen); m.position.set(KU, yg, zg);
      if (i % 2) { m.rotation.set(Math.PI / 2 + neig, 0, 0); m.scale.set(1, 1.35, 1); }
      else { m.rotation.set(neig, Math.PI / 2, 0, 'XYZ'); m.scale.set(1.35, 1, 1); }
      m.castShadow = true; kette.add(m);
    }
    var sc = document.createElement('canvas'); sc.width = 128; sc.height = 96; var sg = sc.getContext('2d');
    var hg = sg.createLinearGradient(0, 0, 0, 96); hg.addColorStop(0, '#8a6038'); hg.addColorStop(1, '#5e3e20'); sg.fillStyle = hg; sg.fillRect(0, 0, 128, 96);
    sg.strokeStyle = '#3a2410'; sg.lineWidth = 6; sg.strokeRect(3, 3, 122, 90);
    sg.font = '58px "Segoe UI Emoji", "Apple Color Emoji", sans-serif'; sg.textAlign = 'center'; sg.textBaseline = 'middle'; sg.fillText('🔒', 64, 52);
    var st = new T.CanvasTexture(sc); st.colorSpace = T.SRGBColorSpace;
    var schild = new T.Mesh(new T.PlaneGeometry(0.44, 0.33), new T.MeshStandardMaterial({ map: st, roughness: 0.8 }));
    var sv = nz >= 0 ? SHW + 0.23 : -SHW - 0.23, sp = welt(KU, sv);   // auf der Seite zur Kamera, in Welt-Richtung zur Kamera gedreht
    schild.position.set(sp[0], Math.max(yK, hk) + 0.62, sp[1]); schild.rotation.x = -0.15; schild.castShadow = true; szene.add(schild); this.schild = schild;
  }
  Steg.prototype.oeffnen = function (an) { this.gesperrt = !an; this.kette.visible = !an; this.schild.visible = !an; };

  /* ---------- Tannen: Stamm + 5 gestufte Nadel-Kegel mit zackigem, hängendem Rand; Schnee obenauf ----------
     orte: [[x, z, groesse]], stil: { gruen: [r,g,b] (linear), schnee: 0..1 } – alle Tannen zusammen: 2 Zeichen-Aufrufe */
  function tannenBauen(szene, zf, orte, stil, baumOrte, hindernisse, grund) {
    init(); stil = stil || {};
    var GR = stil.gruen || [0.03, 0.075, 0.04], SCH = stil.schnee === undefined ? 1 : stil.schnee;
    var stamm = [], kronen = [], v = new T.Vector3(), E = new T.Euler();
    orte.forEach(function (o, n) {
      var s = o[2], x = o[0], z = o[1], y0 = grund(x, z) - 0.06, H = 3.4 * s, sd = n * 7.31 + x;
      var sg = new T.CylinderGeometry(0.08 * s, 0.17 * s, H * 0.92, 10, 4, true); sg.translate(0, H * 0.46, 0);
      var sc = []; for (var i = 0; i < sg.attributes.position.count; i++) { var hy = sg.attributes.position.getY(i) / H; var dk = 0.16 + 0.06 * W.vrausch(i * 0.7 + sd, hy * 9); sc.push(dk, dk * 0.72, dk * 0.5); }
      sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
      stamm.push({ g: sg, m: new T.Matrix4().makeTranslation(x, y0, z) });
      var lagen = 5, dreh = zf() * 6.283;
      for (var l = 0; l < lagen; l++) {
        var f = l / (lagen - 1), R = (1.32 - 0.98 * f) * s, hL = (1.05 - 0.3 * f) * s, yL = y0 + (0.62 + l * 0.6) * s + hL * 0.5;
        var g = new T.ConeGeometry(R, hL, 16, 3, false), pa = g.attributes.position, col = [];
        for (i = 0; i < pa.count; i++) {
          v.fromBufferAttribute(pa, i);
          var a = Math.atan2(v.z, v.x) + dreh + l, rand = (v.y < -hL * 0.49) && Math.hypot(v.x, v.z) > R * 0.5;
          var t_ = (v.y + hL / 2) / hL;                                    // 0 unten (Rand) .. 1 Spitze
          var zack = 1 + 0.13 * Math.sin(a * 8) + 0.06 * Math.sin(a * 13 + sd);
          if (rand) { v.x *= zack; v.z *= zack; v.y -= 0.14 * s * (0.6 + 0.4 * Math.sin(a * 8)); }   // Rand hängt in Zacken
          else if (v.y > -hL * 0.49) { var k = 1 + 0.05 * Math.sin(a * 8) * (1 - t_); v.x *= k; v.z *= k; }
          pa.setXYZ(i, v.x, v.y, v.z);
          var innen = rand ? 1 : 0.55 + 0.45 * (1 - t_);                    // nach innen/unten dunkler (wie gebackenes Licht)
          var unterseite = v.y < -hL * 0.49 && !rand;
          var schnee = unterseite ? 0 : SCH * W.glatt(0.35, 0.75, t_ + 0.25 * W.vrausch(a * 1.7 + sd, t_ * 3 + l)) * (rand ? 0.25 : 1);
          var gr_ = 0.8 + 0.4 * W.vrausch(a * 2.3 + l * 3, t_ * 4 + sd);
          var c0 = GR[0] * gr_ * innen, c1 = GR[1] * gr_ * innen, c2 = GR[2] * gr_ * innen;
          if (unterseite) { c0 *= 0.45; c1 *= 0.45; c2 *= 0.45; }
          col.push(c0 + (0.62 - c0) * schnee, c1 + (0.66 - c1) * schnee, c2 + (0.72 - c2) * schnee);
        }
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
        E.set((zf() - 0.5) * 0.06, 0, (zf() - 0.5) * 0.06);
        kronen.push({ g: g, m: new T.Matrix4().compose(new T.Vector3(x + 0.04 * s * Math.sin(sd), yL, z), new T.Quaternion().setFromEuler(E), new T.Vector3(1, 1, 1)) });
      }
      baumOrte.push({ x: x, z: z, y: y0 + 2.2 * s, r: 1.35 * s });
      hindernisse.push({ x: x, z: z, r: 0.32 * s });
    });
    var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
    var st = new T.Mesh(W.zusammen(stamm), rinde); st.castShadow = true; st.receiveShadow = true; szene.add(st);
    var nadel = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82 }), 'grob', 0.004, 0.45, 0.25));
    var kr = new T.Mesh(W.zusammen(kronen), nadel); kr.castShadow = true; kr.receiveShadow = true; szene.add(kr);
    return { stamm: st, laub: kr };
  }

  /* ---------- Berg: zerklüfteter Fels, oben Schnee; ragt am Inselrand ins Meer (dahinter kann niemand laufen) ----------
     o: { x, z, r, h, seed } → Mesh; Grollo kommt bis r·0,88 heran */
  function bergBauen(szene, o) {
    init();
    var RINGE = 34, SEG = 112, P = [], C = [], I = [], z2 = W.zufall(o.seed || 7);
    var sd = z2() * 50;
    // Grate laufen vom Gipfel nach unten (leicht gewunden), dazwischen tiefe Rinnen; ein Nebengipfel macht die Form unruhiger
    var NG = { a: sd % 6.283, t: 0.42, h: 0.62 };
    function grate(a, t) {
      var w = a + 0.35 * Math.sin(t * 4 + sd) + 0.15 * Math.sin(t * 9 + a * 2);
      var r1 = 1 - Math.abs(Math.sin(w * 3.5 + sd)), r2 = 1 - Math.abs(Math.sin(w * 7 + sd * 1.7));
      return 0.65 * r1 * r1 + 0.35 * r2 * r2;   // 0 = Rinne, 1 = Grat
    }
    function hoch(rho, a) {
      var t = rho / o.r, prof = Math.pow(Math.max(0, 1 - t), 1.55) * (1 + 0.55 * t);
      var gr = grate(a, t), y = o.h * prof * (0.72 + 0.4 * gr * (0.4 + t));
      var dn = Math.hypot(Math.cos(a) * t - Math.cos(NG.a) * NG.t, Math.sin(a) * t - Math.sin(NG.a) * NG.t);
      y = Math.max(y, o.h * NG.h * Math.pow(Math.max(0, 1 - dn / 0.42), 1.4));
      y += o.h * 0.06 * (W.fbm(Math.cos(a) * 3 * t + sd, Math.sin(a) * 3 * t, 3) - 0.5);
      return y - (t > 0.96 ? (t - 0.96) * 45 : 0);
    }
    for (var j = 0; j <= RINGE; j++) {
      var t = j / RINGE, rho = o.r * (1.04 * t);
      for (var k = 0; k < SEG; k++) {
        var a = k / SEG * 6.283, wob = 1 + 0.07 * Math.sin(a * 5 + sd) + 0.05 * Math.sin(a * 9 + sd * 3);
        var x = o.x + Math.cos(a) * rho * wob, z = o.z + Math.sin(a) * rho * wob, y = j === 0 ? o.h * 1.04 : hoch(rho, a);
        y += 0.18 * (W.vrausch(x * 2.1, z * 2.1) - 0.5) * (1 - t * 0.5);
        P.push(x, Math.max(y, -1.6), z);
      }
    }
    for (j = 0; j < RINGE; j++) for (k = 0; k < SEG; k++) {
      var a0 = j * SEG + k, a1 = j * SEG + (k + 1) % SEG, b0 = (j + 1) * SEG + k, b1 = (j + 1) * SEG + (k + 1) % SEG;
      I.push(a0, a1, b0, a1, b1, b0);   // Flächen zeigen nach außen/oben
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    var pa = g.attributes.position, na = g.attributes.normal;
    for (var i = 0; i < pa.count; i++) {
      var px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i), ny = na.getY(i);
      var fels = 0.07 + 0.08 * W.fbm(px * 0.9 + sd, pz * 0.9 + py * 0.6, 3), streif = 0.8 + 0.2 * Math.sin(py * 6 + W.vrausch(px * 2, pz * 2) * 3);   // dunkler, geschichteter Fels
      var cr = fels * streif * 0.95, cg = fels * streif * 0.96, cb = fels * streif * 1.06;
      var hoehe = py / o.h, rau = W.fbm(px * 1.3 + 9, pz * 1.3, 2) - 0.5;
      var schnee = W.glatt(0.12, 0.3, hoehe + 0.2 * rau) * W.glatt(0.55, 0.8, ny + 0.15 * rau);   // Schnee bleibt nur auf flacheren Stellen liegen – steile Wände zeigen Fels
      schnee = Math.max(schnee, W.glatt(0.7, 0.85, hoehe) * W.glatt(0.25, 0.5, ny));            // Gipfelkappe
      if (py < 0.05) { cr *= 0.6; cg *= 0.62; cb *= 0.66; }   // nass am Wasser
      C.push(cr + (0.6 - cr) * schnee, cg + (0.64 - cg) * schnee, cb + (0.71 - cb) * schnee);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    var m = new T.Mesh(g, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'grob', 0.006, 0.25, 0.2));
    m.castShadow = true; m.receiveShadow = true; szene.add(m);
    return m;
  }

  /* ---------- Eisschollen auf dem Wasser rund um eine Insel (stehen still) ---------- */
  function schollenBauen(szene, zf, mx, mz, randR, anz, wasserY) {
    init();
    var teile = [];
    for (var n = 0; n < anz; n++) {
      var a = zf() * 6.283, R0 = randR(a), d = (R0 || 0) + 1.2 + zf() * 3.6, x = mx + Math.cos(a) * d, z = mz + Math.sin(a) * d, r = 0.18 + zf() * zf() * 0.55;
      if (R0 === null) continue;   // dort nicht (z. B. unter dem Steg)
      var g = new T.CylinderGeometry(r, r * 1.08, 0.07, 9, 1), pa = g.attributes.position, col = [], hell = 0.78 + zf() * 0.22;
      for (var i = 0; i < pa.count; i++) { var ax = pa.getX(i), az = pa.getZ(i), w = Math.atan2(az, ax), k = 1 + 0.25 * Math.sin(w * 3 + n) + 0.12 * Math.sin(w * 5 + n * 2); pa.setX(i, ax * k); pa.setZ(i, az * k * 0.8); var oben = pa.getY(i) > 0, rnd = Math.hypot(ax, az) > r * 0.6 ? 0.88 : 1; col.push((oben ? 0.5 : 0.22) * hell * rnd, (oben ? 0.6 : 0.42) * hell * rnd, (oben ? 0.68 : 0.5) * hell * rnd); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      teile.push({ g: g, m: new T.Matrix4().compose(new T.Vector3(x, wasserY + 0.02, z), new T.Quaternion().setFromEuler(new T.Euler((zf() - 0.5) * 0.05, zf() * 6.283, (zf() - 0.5) * 0.05)), new T.Vector3(1, 1, 1)) });
    }
    var m = new T.Mesh(W.zusammen(teile), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, envMapIntensity: 1.1 }));
    m.receiveShadow = true; m.renderOrder = 4; szene.add(m); return m;
  }

  /* ---------- Dampf (heiße Quelle): weiche Wölkchen steigen langsam auf und vergehen ---------- */
  var DAMPF_TEX = null;
  function dampfBauen(szene, x, y, z, r) {
    init();
    if (!DAMPF_TEX) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, 'rgba(255,255,255,0.75)'); v.addColorStop(0.5, 'rgba(240,248,255,0.32)'); v.addColorStop(1, 'rgba(240,248,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
      DAMPF_TEX = new T.CanvasTexture(c);
    }
    var wolken = [];
    for (var i = 0; i < 9; i++) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: DAMPF_TEX, transparent: true, depthWrite: false, opacity: 0 }));
      sp.userData = { t: i / 9 * 4.5, a: i * 2.4, d: (i % 3) / 3 * r * 0.7 }; szene.add(sp); wolken.push(sp);
    }
    return {
      tick: function (dt) {
        wolken.forEach(function (sp) {
          var u = sp.userData; u.t = (u.t + dt) % 4.5; var f = u.t / 4.5;
          sp.position.set(x + Math.cos(u.a) * u.d + 0.15 * Math.sin(f * 4 + u.a), y + 0.1 + f * 1.4, z + Math.sin(u.a) * u.d);
          var s = 0.45 + f * 0.9; sp.scale.set(s, s, s);
          sp.material.opacity = 0.42 * Math.sin(Math.PI * f) * (1 - 0.3 * f);
        });
      }
    };
  }

  KK.INSELBAU = { Steg: Steg, stegLage: stegLage, stegZone: stegZone, tannenBauen: tannenBauen, bergBauen: bergBauen, schollenBauen: schollenBauen, dampfBauen: dampfBauen };
})();
/* Kettenkrach – Insel 3: Der Frostgipfel.
   Verschneite Insel südöstlich vom Herbstwald, über einen Steg erreichbar (Kette fällt, wenn der Alte Eber besiegt ist).
   Am Nordrand ragt der schneebedeckte Gipfel ins Meer, im Westen eine Berghütte mit warmem Fensterlicht neben einer dampfenden
   heißen Quelle, verschneite Tannen am Ufer, Eisschollen auf dem Wasser. Schneewichte im Süden, graue Wölfe im Osten,
   vor dem Gipfel die Eishöhle des Eisbären (Endgegner), umringt von Eisblöcken.
   Meldet sich bei KK.INSELN_MEHR an; Bausteine aus kette-welt.js (KK.WELT) und kette-inselbau.js (KK.INSELBAU). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form der Insel ---------- */
  var MX = 53, MZ = 15;
  function randR(a) { return 12.4 + 0.8 * Math.sin(3 * a + 0.4) + 0.5 * Math.sin(5 * a + 2.6) + 0.3 * Math.sin(7 * a + 1.1); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var AX = 59.6, AZ = 12.3, AR = 3.1, TOR = 0.42;   // Eishöhle des Eisbären, Eingang nach Westen
  var QX = 48.6, QZ = 14.4, QR = 0.95;              // heiße Quelle zum Verschnaufen
  var BERG = { x: 56.8, z: 3.4, r: 5.2, h: 7.5, seed: 31 };
  var HX = 45.3, HZ = 15.6;                         // Berghütte
  var X0 = 38.5, Z0 = 0.5, GROESSE = 30;
  var WEG = [[45.9, 8.4], [48.2, 10.4], [51.2, 11.0], [54.2, 12.8], [AX - AR - 0.3, AZ]];
  var PLAETZE = {
    schneewichte: [[47.6, 18.0, 115], [50.2, 19.6, 125], [52.8, 18.4, 135], [55.4, 20.4, 145], [49.0, 22.0, 160], [53.0, 23.2, 175]],
    woelfe: [[58.6, 17.6, 185], [61.2, 19.0, 205], [57.6, 21.6, 225], [62.6, 15.6, 245], [59.6, 22.2, 270]],
    werfer: [[54.4, 9.4, 150], [55.8, 23.4, 235]],
    rudel: [[56.2, 16.8, 160], [57.0, 16.0, 160], [55.6, 15.8, 170], [56.6, 15.2, 170]],
    baer: [AX + 0.6, AZ - 0.3, 450]
  };
  function wegAbst(x, z) { var m = 1e9; for (var i = 0; i < WEG.length - 1; i++) m = Math.min(m, W.segAbst(x, z, WEG[i][0], WEG[i][1], WEG[i + 1][0], WEG[i + 1][1])); return m; }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }
  function bergAbst(x, z) { return Math.hypot(x - BERG.x, z - BERG.z); }
  function huettAbst(x, z) { return Math.hypot(x - HX, z - HZ); }

  var NACHBARN = [];   // Küsten der Nachbarinseln: wo eine davon näher ist, weicht der Seegrund nach unten aus (kein Flimmern unter Wasser)
  function grund(x, z) {
    var ek = kueste(x, z);
    if (ek < -1) for (var i = 0; i < NACHBARN.length; i++) { var nk = NACHBARN[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function grundEigen(x, z) {
    var h = 0.16 + 0.2 * Math.sin(x * 0.23 + 0.7) * Math.cos(z * 0.29 - 1.1) + 0.09 * Math.sin(x * 0.57 - z * 0.41) + 0.04 * Math.sin(x * 1.7 + z * 1.3);
    h -= 0.04 * glatt(0.9, 0.2, wegAbst(x, z));                                                       // Weg festgetreten
    var ad = arenaAbst(x, z); h += (0.08 - h) * glatt(AR + 1.5, AR - 0.2, ad);                       // Eishöhle: eben
    var qd = quellAbst(x, z); h += (0.12 - h) * glatt(QR + 1.1, QR + 0.1, qd); h -= 0.42 * glatt(QR, QR * 0.45, qd);
    h += 0.55 * glatt(BERG.r * 1.3, BERG.r * 0.86, bergAbst(x, z));                                  // zum Bergfuß hin steigt der Schnee an
    h += (0.18 - h) * glatt(2.3, 1.3, huettAbst(x, z));                                              // Hütte steht eben
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.34 * u;
    return h;
  }

  function Insel3(szene, renderer, welt, vorige, opts) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    opts = opts || {};
    NACHBARN = [vorige.kueste].concat(opts.nachbar ? [opts.nachbar] : []);
    var self = this, zf = W.zufall(31120613);
    this.nr = 3; this.mx = MX; this.mz = MZ; this.R = 13.6; this.randR = randR;
    this.kueste = kueste; this.hindernisse = [];
    this.meiden = opts.meiden || function () { return false; };   // Platz für den Steg zur nächsten Insel
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX - 0.2, QZ - 1.9] };
    // Steg vom Herbstwald: zuerst, damit Bäume, Felsen und Gras seinen Platz frei lassen
    var hoeheBeide = function (x, z) { return vorige.kueste(x, z) > kueste(x, z) ? vorige.hoehe(x, z) : grund(x, z); };
    this.steg = new B.Steg(szene, zf, vorige, { mx: MX, mz: MZ, kueste: kueste }, hoeheBeide);
    var st = this.steg;
    Object.defineProperty(this, 'gesperrt', { get: function () { return st.gesperrt; } });
    this.platzFrei = function (x, z) { return !st.frisch(x, z) && !self.meiden(x, z); };
    this.baeumePlanen(zf);
    this.boden(szene, renderer, zf);
    this.dinge(szene, zf);
    this.huette(szene, zf);
    this.pflanzen(szene, zf);
    var tannen = B.tannenBauen(szene, zf, this.tannen, { gruen: [0.028, 0.07, 0.042], schnee: 1 }, this.baumOrte = [], this.hindernisse, grund);
    this.laub = [tannen.laub];
    this.baumOrte.push({ x: HX, z: HZ, y: 1.4, r: 1.5 });   // steht Grollo hinter der Hütte, wird sie um ihn herum durchsichtig
    this.dampf = B.dampfBauen(szene, QX, grund(QX, QZ) + 0.05, QZ, QR);
    this.wahrzeichen = [{ art: 'huette', name: 'Refugio', x: HX, z: HZ }, { art: 'gipfel', name: 'Pico Helado', x: BERG.x, z: BERG.z }];
    // für die Karte
    this.info = { nr: 3, name: 'El Pico Helado', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.tannen.map(function (b) { return [b[0], b[1], 1.35 * b[2]]; }), farbeBaum: '#3c5a48',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'hoehle', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'steg', punkte: st.linie }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !st.gesperrt; } });
    // Stimmung: kühleres Licht und heller Dunst, solange Grollo hier ist; Treffer am Boden wirbeln Schnee auf
    this.licht = { nebel: 0xe4eef7, oben: 0xdde9ff, unten: 0xaebccb };
    this.bodenArt = { staub: 0xd4dee8, splitter: 'schnee' };
    // Spiel: Texte, Endgegner, Gegner (Grundstärke = Stärke auf Stufe 1)
    this.spiel = {
      titel: 'Isla 3: El Pico Helado', klein: 'Duendes de nieve, lobos grises – y junto a la cumbre vive el Oso Polar.',
      der: 'El Pico Helado', die: 'el Pico Helado', hin: 'al Pico Helado', hinB: 'al <b>Pico Helado</b>',
      boss: { art: 'eisbaer', p: PLAETZE.baer, dreh: -Math.PI / 2, helfer: 'wolf',
        texte: { schild: 'El Oso Polar', den: 'al <b>Oso Polar</b>', zum: 'el <b>Oso Polar</b>', der: 'El Oso Polar', wo: 'vive en su cueva de hielo junto a la cumbre.', ort: 'Cueva de hielo de la cumbre', ikon: '🐻‍❄️' } },
      top: 270,
      gegner: [].concat(
        PLAETZE.schneewichte.map(function (p) { return ['schneewicht', p]; }),
        PLAETZE.woelfe.map(function (p) { return ['wolf', p]; }),
        PLAETZE.werfer.map(function (p) { return ['schneeballwerfer', p]; }),
        PLAETZE.rudel.map(function (p) { return ['jungwolf', p]; }))
    };
  }
  Insel3.prototype.oeffnen = function (an) { this.steg.oeffnen(an); };
  Insel3.prototype.tick = function (dt) { this.dampf.tick(dt); };

  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    if (bergAbst(x, z) < BERG.r * 0.9 + r) return false;
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.25) {   // Eisblöcke rund um die Höhle, Eingang im Westen
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  /* ---------- Tannen: als Waldrand am Ufer (in der Mitte würden sie Grollo und die Gegner verdecken) ---------- */
  Insel3.prototype.baeumePlanen = function (zf) {
    var alle = [], heime = [].concat(PLAETZE.schneewichte, PLAETZE.woelfe, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.baer]), self = this;
    for (var i = 0; i < 1000 && alle.length < 30; i++) {
      var a = zf() * 6.283, rr = 6 + zf() * 7, x = MX + Math.cos(a) * rr, z = MZ + Math.sin(a) * rr, kz = kueste(x, z);
      if (kz < 1.9 || kz > (z < MZ ? 4.8 : 3.6) || wegAbst(x, z) < 1.7 || arenaAbst(x, z) < AR + 1.7 || quellAbst(x, z) < 2.6 || huettAbst(x, z) < 2.8) continue;
      if (bergAbst(x, z) < BERG.r + 1.2 || !self.platzFrei(x, z)) continue;
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.9; })) continue;
      if (alle.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 2.1; })) continue;
      alle.push([x, z, 0.82 + zf() * 0.32]);
    }
    this.tannen = alle;
  };
  function baumNahe(alle, x, z) { var s = 0; for (var i = 0; i < alle.length; i++) { var dx = x - alle[i][0], dz = z - alle[i][1], d2 = dx * dx + dz * dz; if (d2 < 10) s += Math.exp(-d2 / (2.4 * alle[i][2])); } return Math.min(1, s); }

  /* ---------- Boden: Pulverschnee mit blauen Schatten, Harsch, durchschauendes trockenes Gras, Fels, festgetretener Weg,
     Eisfläche in der Höhle, grünes Moos an der warmen Quelle, Ufereis ---------- */
  Insel3.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data, alle = this.tannen;
    var SCHNEE = [0.5, 0.535, 0.59], BLAU = [0.3, 0.38, 0.5], HARSCH = [0.54, 0.55, 0.57], GRAS = [0.3, 0.25, 0.11], HEIDE = [0.19, 0.14, 0.1];
    var FELS = [0.17, 0.17, 0.19], WEGF = [0.44, 0.46, 0.51], MATSCH = [0.25, 0.25, 0.27], EIS = [0.36, 0.55, 0.65], EIS2 = [0.55, 0.72, 0.8];
    var MOOS = [0.07, 0.16, 0.05], NASS = [0.1, 0.1, 0.11], KIES = [0.3, 0.3, 0.31], TIEF = [0.08, 0.16, 0.21], UFEREIS = [0.5, 0.66, 0.74];
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    var nahe = new Float32Array(128 * 128);
    for (var j = 0; j < 128; j++) for (var i = 0; i < 128; i++) nahe[j * 128 + i] = baumNahe(alle, X0 + (i + 0.5) / 128 * GROESSE, Z0 + (j + 0.5) / 128 * GROESSE);
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.6) f = TIEF;
        else {
          var n1 = fbm(x * 0.28, z * 0.28, 3), n2 = fbm(x * 1.4 + 40, z * 1.4, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(SCHNEE, HARSCH, glatt(0.45, 0.7, n1) * 0.7);
          var weh = fbm(x * 0.5 + 3, z * 0.5, 2);
          f = mix(f, BLAU, glatt(0.5, 0.78, weh) * 0.5);                                                // weiche blaue Schneeschatten (Verwehungen)
          f = mix(f, [f[0] * 1.1, f[1] * 1.1, f[2] * 1.08], glatt(0.42, 0.25, weh) * 0.6);               // sonnige Kuppen dazwischen
          var bn = nahe[Math.min(127, Math.floor((z - Z0) / GROESSE * 128)) * 128 + Math.min(127, Math.floor((x - X0) / GROESSE * 128))];
          f = mix(f, BLAU, bn * 0.35);                                                                    // unter den Tannen bläulicher
          var gras = glatt(0.6, 0.78, fbm(x * 0.55 + 17, z * 0.55, 3)) * (1 - bn);
          f = mix(f, mix(GRAS, HEIDE, glatt(0.4, 0.7, n2)), gras * 0.85);                                // trockenes Gras schaut heraus
          f = mix(f, FELS, glatt(0.74, 0.86, fbm(x * 0.8 + 70, z * 0.8, 2)) * 0.8);                     // Felsplatten
          f = mix(f, [f[0] * 1.08, f[1] * 1.08, f[2] * 1.1], n3 * 0.4);
          var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.35;
          if (wr < 0.95) f = mix(f, mix(WEGF, MATSCH, glatt(0.15, 0.0, Math.abs(w - 0.28)) * 0.45 + n3 * 0.2), glatt(0.95, 0.45, wr) * (0.8 + 0.2 * n3));
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.8) {
            f = mix(f, mix(EIS, EIS2, glatt(0.3, 0.7, n2)), glatt(AR + 0.8, AR - 0.3, ad) * 0.92);
            f = mix(f, [0.24, 0.38, 0.47], glatt(0.025, 0.0, Math.abs(Math.sin(x * 2.3 + z * 1.1) * Math.sin(x * 1.3 - z * 2.7 + n2 * 4))) * glatt(AR, AR - 0.5, ad) * 0.7);   // Risse im Eis
          }
          var qd = quellAbst(x, z);
          if (qd < QR + 1.1) { var mr = qd + (n2 - 0.5) * 0.5; f = mix(f, mix(MOOS, [0.12, 0.2, 0.07], n3), glatt(QR + 1.0, QR + 0.3, mr) * 0.8); f = mix(f, NASS, glatt(QR + 0.3, QR, qd)); }   // warm: Schnee weg, etwas Moos am Rand
          var hd = huettAbst(x, z); if (hd < 2.2) f = mix(f, mix(WEGF, MATSCH, n3 * 0.5), glatt(2.2, 1.4, hd) * 0.7);
          if (bergAbst(x, z) < BERG.r * 1.2) f = mix(f, mix(FELS, SCHNEE, glatt(0.4, 0.7, n1)), glatt(BERG.r * 1.2, BERG.r * 0.9, bergAbst(x, z)) * 0.5);
          if (k < 2.2) {
            f = mix(f, mix(KIES, NASS, glatt(0.5, 0.8, n2) * 0.6), glatt(2.2, 1.2, k + (n1 - 0.5) * 0.6));
            f = mix(f, mix(UFEREIS, EIS, n2), glatt(0.9, 0.2, k) * 0.85);                                  // Ufereis
            f = mix(f, mix([0.36, 0.46, 0.5], TIEF, glatt(0.2, -2.5, k)), glatt(0.2, -0.4, k));
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: Glitzern im Schnee, Pfotenspuren der Wölfe, Kiesel am Ufer, Fischgräten in der Höhle
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    for (var i2 = 0; i2 < 9000; i2++) {   // Glitzer: winzige helle Punkte
      var gxw = X0 + zf() * GROESSE, gzw = Z0 + zf() * GROESSE; if (kueste(gxw, gzw) < 1.2 || quellAbst(gxw, gzw) < QR + 1.2 || wegAbst(gxw, gzw) < 0.5) continue;
      var gp = wp(gxw, gzw); g2.globalAlpha = 0.5 + zf() * 0.5; g2.fillStyle = zf() < 0.7 ? '#ffffff' : '#d8ecff'; g2.fillRect(gp[0], gp[1], 1.6, 1.6);
    }
    function pfote(x, z, w, gr) {
      var p = wp(x, z), c = Math.cos(w), s = Math.sin(w);
      function pkt(ax, az, r) { g2.beginPath(); g2.ellipse(p[0] + ax * c - az * s, p[1] + ax * s + az * c, r, r * 1.2, w, 0, 7); g2.fill(); }
      pkt(0, 0, 2.6 * gr); pkt(-2.6 * gr, -3.2 * gr, 1.2 * gr); pkt(-0.9 * gr, -4.2 * gr, 1.2 * gr); pkt(0.9 * gr, -4.2 * gr, 1.2 * gr); pkt(2.6 * gr, -3.2 * gr, 1.2 * gr);
    }
    g2.fillStyle = 'rgba(70,90,120,0.38)';
    for (i2 = 0; i2 < 14; i2++) {   // Spuren-Linien: ein Wolf ist hier entlanggetrottet
      var sx = MX - 6 + zf() * 14, sz = MZ - 2 + zf() * 10, sw = zf() * 6.283;
      for (var sp = 0; sp < 12; sp++) {
        sx += Math.cos(sw) * 0.36; sz += Math.sin(sw) * 0.36; sw += (zf() - 0.5) * 0.3;
        if (kueste(sx, sz) < 1.4 || arenaAbst(sx, sz) < AR + 0.4 || bergAbst(sx, sz) < BERG.r) break;
        pfote(sx + Math.cos(sw + 1.57) * (sp % 2 ? 0.09 : -0.09), sz + Math.sin(sw + 1.57) * (sp % 2 ? 0.09 : -0.09), sw + 1.57, 1);
      }
    }
    for (i2 = 0; i2 < 3000; i2++) {
      var kx = X0 + zf() * GROESSE, kzw = Z0 + zf() * GROESSE, kk = kueste(kx, kzw);
      if (!(kk > 0.15 && kk < 1.7)) continue;
      var q = wp(kx, kzw), r2 = 1.2 + zf() * 4;
      g2.globalAlpha = 0.5; g2.fillStyle = '#1e2228'; g2.beginPath(); g2.ellipse(q[0] + 0.8, q[1] + 1.2, r2 * 1.1, r2 * 0.8, 0, 0, 7); g2.fill();
      g2.globalAlpha = 0.85; g2.fillStyle = ['#8c919a', '#767b84', '#a2a8b2', '#5f646c'][i2 % 4]; g2.beginPath(); g2.ellipse(q[0], q[1], r2, r2 * 0.72, zf() * 3, 0, 7); g2.fill();
      g2.globalAlpha = 0.7; g2.fillStyle = '#eef4fa'; g2.beginPath(); g2.ellipse(q[0] - r2 * 0.2, q[1] - r2 * 0.25, r2 * 0.6, r2 * 0.35, 0, 0, 7); g2.fill();   // Schneehäubchen
    }
    g2.globalAlpha = 0.75; g2.strokeStyle = '#e8e2d2'; g2.lineCap = 'round';
    for (i2 = 0; i2 < 9; i2++) {   // Fischgräten: der Eisbär hat gefrühstückt
      var fa = zf() * 6.283, fr = Math.sqrt(zf()) * (AR - 0.6), fq = wp(AX + Math.cos(fa) * fr, AZ + Math.sin(fa) * fr), fw = zf() * 6.283, L = 14 + zf() * 8;
      g2.save(); g2.translate(fq[0], fq[1]); g2.rotate(fw); g2.lineWidth = 2;
      g2.beginPath(); g2.moveTo(-L, 0); g2.lineTo(L, 0); g2.stroke();
      for (var gi = -3; gi <= 3; gi++) { g2.beginPath(); g2.moveTo(gi * L / 4.5, 0); g2.lineTo(gi * L / 4.5 - 3, -5); g2.moveTo(gi * L / 4.5, 0); g2.lineTo(gi * L / 4.5 - 3, 5); g2.stroke(); }
      g2.beginPath(); g2.moveTo(L, 0); g2.lineTo(L + 6, -5); g2.lineTo(L + 6, 5); g2.closePath(); g2.stroke();
      g2.fillStyle = '#e8e2d2'; g2.beginPath(); g2.ellipse(-L - 3, 0, 4.5, 3.2, 0, 0, 7); g2.fill();
      g2.restore();
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund, 0.3);
  };

  /* ---------- Dinge: Gipfel, Eisblöcke um die Höhle, heiße Quelle, verschneite Felsen, Eisschollen ---------- */
  Insel3.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, self = this;
    B.bergBauen(szene, BERG);
    // Eisblöcke im Kreis um die Höhle (Eingang nach Westen); oben eine Schneehaube
    var eis = [], kappen = [], nL = 15, bogen = 2 * Math.PI - 2 * TOR, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    for (var i = 0; i < nL; i++) {
      var a = Math.PI + TOR + bogen * (i + 0.5) / nL, bx = AX + Math.cos(a) * AR, bz = AZ + Math.sin(a) * AR;
      var w = 0.62 + zf() * 0.22, hh = 0.55 + zf() * 0.45, tiefe = 0.5 + zf() * 0.2;
      var g = new T.BoxGeometry(w, hh, tiefe, 2, 3, 2), pa = g.attributes.position, col = [], v = new T.Vector3();
      for (var j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j);
        v.x += (vrausch(v.y * 5 + i, v.z * 5) - 0.5) * 0.08; v.z += (vrausch(v.x * 5, v.y * 5 + i) - 0.5) * 0.08;   // geschmolzene, unregelmäßige Kanten
        pa.setXYZ(j, v.x, v.y, v.z);
        var t_ = (v.y + hh / 2) / hh; col.push(0.28 + 0.3 * t_, 0.5 + 0.3 * t_, 0.62 + 0.26 * t_);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      E.set((zf() - 0.5) * 0.12, -a + Math.PI / 2 + (zf() - 0.5) * 0.3, (zf() - 0.5) * 0.12); Q.setFromEuler(E);
      var y = grund(bx, bz) + hh / 2 - 0.08;
      M4.compose(P.set(bx, y, bz), Q, S.set(1, 1, 1)); eis.push({ g: g, m: M4.clone() });
      var kg = new T.SphereGeometry(0.5, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2); kg.scale(w * 1.02, 0.22, tiefe * 1.02);
      var kc = []; for (j = 0; j < kg.attributes.position.count; j++) kc.push(0.62, 0.66, 0.72); kg.setAttribute('color', new T.Float32BufferAttribute(kc, 3));
      M4.compose(P.set(bx, y + hh / 2 - 0.02, bz), Q, S.set(1, 1, 1)); kappen.push({ g: kg, m: M4.clone() });
    }
    var eisMat = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.6, emissive: 0x0c2a38, emissiveIntensity: 0.35 });
    var eisM = new T.Mesh(W.zusammen(eis), eisMat); eisM.castShadow = true; eisM.receiveShadow = true; szene.add(eisM);
    var schneeMat = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'grob', 0.002, 0.4, 0.2);
    var kapM = new T.Mesh(W.zusammen(kappen), schneeMat); kapM.castShadow = true; kapM.receiveShadow = true; szene.add(kapM);
    // heiße Quelle: türkises Wasser mit Ringen, dunkle nasse Steine rundherum (der Dampf kommt aus kette-inselbau.js)
    var orte = [];
    for (i = 0; i < 12; i++) { var qa = i / 12 * 6.283 + zf() * 0.2; orte.push([QX + Math.cos(qa) * (QR + 0.12), QZ + Math.sin(qa) * (QR + 0.12), 0.16 + zf() * 0.1, i * 3.7]); }
    W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.08, 0.17, 0.05], 0.55);
    var wm = new T.MeshStandardMaterial({ color: 0x1d8f97, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.3, transparent: true, opacity: 0.88, emissive: 0x0a3438, emissiveIntensity: 0.4 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 d = vKkQ - vec2( -0.12, 0.08 ); float l = length( d ); float w = sin( l * 30.0 - uZeit * 3.2 ) * exp( -l * 2.6 ) * 0.14;',
        '  vec2 g = d / max( l, 0.001 ) * w + vec2( sin( vKkQ.x * 9.0 + uZeit * 1.1 ), cos( vKkQ.y * 11.0 + uZeit * 1.4 ) ) * 0.025;',
        '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-quelle3'; };
    var wasser = new T.Mesh(new T.CircleGeometry(QR + 0.05, 40), wm); wasser.rotation.x = -Math.PI / 2; wasser.position.set(QX, 0.02, QZ); szene.add(wasser);
    H.push({ x: QX, z: QZ, r: QR + 0.05 });
    // Felsen am Ufer mit Schneehauben (nicht am Steg)
    orte = [];
    for (i = 0; i < 30; i++) { var fa = zf() * 6.283, kk = 0.3 + zf() * 1.3, R = randR(fa) - kk, fx = MX + Math.cos(fa) * R, fz = MZ + Math.sin(fa) * R; if (!self.platzFrei(fx, fz) || bergAbst(fx, fz) < BERG.r * 0.8) continue; orte.push([fx, fz, 0.12 + zf() * 0.24, i * 7.3]); }
    [[51.0, 7.4, 0.34], [62.4, 21.6, 0.3], [47.0, 23.4, 0.32], [60.8, 8.0, 0.4], [45.6, 11.8, 0.28]].forEach(function (o) { if (kueste(o[0], o[1]) > 1.5 && self.platzFrei(o[0], o[1])) orte.push(o); });
    W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.6, 0.64, 0.7], 0.8);
    // Eisschollen auf dem Meer (nicht unter dem Steg)
    B.schollenBauen(szene, zf, MX, MZ, function (a) { var x = MX + Math.cos(a) * 15, z = MZ + Math.sin(a) * 15; return self.platzFrei(x, z) && bergAbst(x, z) > BERG.r + 1 ? randR(a) : null; }, 26, W.WASSER);
  };

  /* ---------- Berghütte: Blockhaus aus Rundhölzern, warmes Licht im Fenster, Schnee auf dem steilen Dach, Holzstapel ---------- */
  Insel3.prototype.huette = function (szene, zf) {
    var g = new T.Group(); g.position.set(HX, grund(HX, HZ) - 0.04, HZ);
    var BX = 1.15, BZ = 0.95, WH = 1.3, rS = 0.095;
    var holzMat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'holz', 0.003, 0.55, 0.4));
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), E = new T.Euler();
    function farbe(geo, r, gg, b) { var n = geo.attributes.position.count, A = [], f = 0.85 + zf() * 0.3; for (var i = 0; i < n; i++) A.push(r * f, gg * f, b * f); geo.setAttribute('color', new T.Float32BufferAttribute(A, 3)); return geo; }
    var lagen = Math.round(WH / (rS * 1.9));
    for (var l = 0; l < lagen; l++) {   // Rundhölzer, an den Ecken überkreuzt
      var y = rS + l * rS * 1.9;
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (w, wi) {
        var laengs = w[0] === 0, len = (laengs ? BX : BZ) * 2 + 0.36;
        var geo = farbe(new T.CylinderGeometry(rS, rS, len, 10), 0.36, 0.24, 0.14);
        if (laengs) E.set(0, 0, Math.PI / 2); else E.set(Math.PI / 2, 0, 0);
        Q.setFromEuler(E); M4.compose(P.set(w[0] * BX, y + (wi > 1 ? rS * 0.95 : 0), w[1] * BZ), Q, S); teile.push({ g: geo, m: M4.clone() });
      });
    }
    // Giebel vorn und hinten: kürzer werdende Balken
    var FH = 0.95;
    [1, -1].forEach(function (s) {
      for (var k = 0; k < 5; k++) {
        var t_ = (k + 0.5) / 5, len = (BX * 2 + 0.1) * (1 - t_), geo = farbe(new T.CylinderGeometry(rS * 0.9, rS * 0.9, Math.max(0.1, len), 10), 0.34, 0.23, 0.13);
        Q.setFromEuler(E.set(0, 0, Math.PI / 2)); M4.compose(P.set(0, WH + 0.12 + t_ * FH * 0.92, s * BZ), Q, S); teile.push({ g: geo, m: M4.clone() });
      }
    });
    var waende = new T.Mesh(W.zusammen(teile), holzMat); waende.castShadow = true; waende.receiveShadow = true; g.add(waende);
    // Dach: zwei schräge Bretterflächen, darauf eine dicke Schneedecke mit weichem Rand
    var dachMat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3a2a1c, roughness: 0.9 }), 'holz', 0.003, 0.5, 0.3));
    var schneeMat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0xd2dbe6, roughness: 0.95, emissive: 0x101820, emissiveIntensity: 0.15 }), 'grob', 0.002, 0.4, 0.2));
    var neig = Math.atan2(FH, BX + 0.25), lang = Math.hypot(BX + 0.35, FH) + 0.1;
    [1, -1].forEach(function (s) {
      var d = new T.Mesh(new T.BoxGeometry(lang, 0.07, BZ * 2 + 0.6), dachMat); d.position.set(s * (BX + 0.35) / 2, WH + 0.1 + FH / 2, 0); d.rotation.z = -s * neig; d.castShadow = true; g.add(d);
      var sg = new T.BoxGeometry(lang + 0.04, 0.16, BZ * 2 + 0.66, 6, 2, 6), sp = sg.attributes.position;
      for (var i = 0; i < sp.count; i++) { var yy = sp.getY(i); if (yy > 0) sp.setY(i, yy + 0.04 * Math.sin(sp.getX(i) * 9 + sp.getZ(i) * 5)); }
      sg.computeVertexNormals();
      var sn = new T.Mesh(sg, schneeMat); sn.position.set(s * (BX + 0.35) / 2 + s * 0.05 * Math.sin(neig), WH + 0.21 + FH / 2, 0); sn.rotation.z = -s * neig; sn.castShadow = true; sn.receiveShadow = true; g.add(sn);
    });
    // Schornstein aus Feldsteinen mit Schneehaube
    var stein = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x6c6a66, roughness: 0.95 }), 'grob', 0.005, 0.4, 0.3));
    var sch = new T.Mesh(new T.BoxGeometry(0.3, 0.75, 0.3), stein); sch.position.set(BX * 0.45, WH + FH * 0.75, -BZ * 0.35); sch.castShadow = true; g.add(sch);
    var schK = new T.Mesh(new T.BoxGeometry(0.36, 0.08, 0.36), schneeMat); schK.position.set(BX * 0.45, WH + FH * 0.75 + 0.41, -BZ * 0.35); g.add(schK);
    // Tür und Fenster vorn (zur Kamera), im Fenster warmes Licht
    var tuer = new T.Mesh(new T.BoxGeometry(0.5, 0.95, 0.06), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x4a2e18, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3)));
    tuer.position.set(-0.35, 0.5, BZ + 0.1); g.add(tuer);
    var griff = new T.Mesh(new T.SphereGeometry(0.03, 8, 6), new T.MeshStandardMaterial({ color: 0x9a7a3a, metalness: 0.8, roughness: 0.35 })); griff.position.set(-0.17, 0.5, BZ + 0.14); g.add(griff);
    var fenster = new T.Mesh(new T.PlaneGeometry(0.42, 0.34), new T.MeshStandardMaterial({ color: 0x3a2208, emissive: 0xffb247, emissiveIntensity: 1.4 }));
    fenster.position.set(0.5, 0.78, BZ + 0.105); g.add(fenster);
    var rahmen = W.durchsicht(new T.MeshStandardMaterial({ color: 0x2e1c0e, roughness: 0.9 }));
    [[0, 0.2, 0.5, 0.05], [0, -0.2, 0.5, 0.05], [0.23, 0, 0.05, 0.45], [-0.23, 0, 0.05, 0.45], [0, 0, 0.03, 0.36], [0, 0, 0.46, 0.03]].forEach(function (rr) {
      var m = new T.Mesh(new T.BoxGeometry(rr[2], rr[3], 0.05), rahmen); m.position.set(0.5 + rr[0], 0.78 + rr[1], BZ + 0.12); g.add(m);
    });
    // Holzstapel an der Seite
    var stapel = [];
    for (var r_ = 0; r_ < 3; r_++) for (var c = 0; c < 5 - r_; c++) {
      var geo = farbe(new T.CylinderGeometry(0.07, 0.07, 0.55, 9), 0.42, 0.29, 0.17);
      Q.setFromEuler(E.set(Math.PI / 2, 0, 0)); M4.compose(P.set(-BX - 0.45, 0.08 + r_ * 0.13, -0.3 + (c + r_ * 0.5) * 0.15), Q, S); stapel.push({ g: geo, m: M4.clone() });
    }
    var st = new T.Mesh(W.zusammen(stapel), holzMat); st.castShadow = true; g.add(st);
    var stS = new T.Mesh(new T.BoxGeometry(0.62, 0.07, 0.8), schneeMat); stS.position.set(-BX - 0.45, 0.47, -0.0); g.add(stS);
    szene.add(g);
    this.hindernisse.push({ x: HX, z: HZ, r: 1.35 }, { x: HX - BX - 0.45, z: HZ, r: 0.42 });
  };

  /* ---------- Pflanzen: trockene Grasbüschel, verschneite Sträucher, Eiskristalle, Schneehügel ---------- */
  Insel3.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, alle = this.tannen, self = this, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color();
    function inHindernis(x, z, f) { for (var i = 0; i < H.length; i++) { var o = H[i]; if (Math.hypot(x - o.x, z - o.z) < o.r * (f || 0.9)) return true; } return false; }
    function ok(x, z, rand) {
      if (kueste(x, z) < (rand || 1.25) || wegAbst(x, z) < 0.65 || arenaAbst(x, z) < AR + 0.4 || quellAbst(x, z) < QR + 0.3 || huettAbst(x, z) < 1.8) return false;
      if (bergAbst(x, z) < BERG.r * 0.95 || !self.platzFrei(x, z) || inHindernis(x, z)) return false;
      for (var i = 0; i < alle.length; i++) if (Math.hypot(x - alle[i][0], z - alle[i][1]) < 0.4 * alle[i][2]) return false;
      return true;
    }
    // trockenes Gras: nur dort, wo es aus dem Schnee schaut (wie im Bodenbild)
    var grasGeo = W.bueschel(8, 0.08, 0.22, 0.022, 377, 0.75, 0.07, [0.1, 0.08, 0.04], [0.34, 0.3, 0.13]);
    var grasMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 0.22, 0.03);
    var go = [];
    for (var i = 0; i < 9000 && go.length < 1500; i++) {
      var x = MX - 13 + zf() * 26, z = MZ - 13 + zf() * 26;
      if (!ok(x, z)) continue;
      var gras = glatt(0.58, 0.74, fbm(x * 0.55 + 17, z * 0.55, 3));
      if (zf() < gras * 0.9) go.push([x, z]);
    }
    var gm = new T.InstancedMesh(grasGeo, grasMat, Math.max(1, go.length));
    go.forEach(function (p, i) { var gr = 0.8 + zf() * 0.6; E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.5), gr)); gm.setMatrixAt(i, M4); gm.setColorAt(i, c.setRGB(1 + zf() * 0.2, 1, 0.9 + zf() * 0.2)); });
    gm.receiveShadow = true; gm.computeBoundingSphere(); szene.add(gm);
    // verschneite Sträucher: dunkelgrüne Kugelbüsche mit weißer Haube
    var busch = new T.IcosahedronGeometry(0.22, 2), bp = busch.attributes.position, bc = [];
    for (i = 0; i < bp.count; i++) { var by = bp.getY(i), bxw = bp.getX(i), bzw = bp.getZ(i), k = 1 + 0.18 * Math.sin(bxw * 31 + bzw * 17) * Math.sin(by * 23); bp.setXYZ(i, bxw * k, by * k * 0.75, bzw * k); var sn = glatt(0.02, 0.12, by + 0.04 * Math.sin(bxw * 40)); bc.push(0.04 + (0.62 - 0.04) * sn, 0.1 + (0.66 - 0.1) * sn, 0.06 + (0.72 - 0.06) * sn); }
    busch.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); busch.computeVertexNormals();
    var bo = [];
    alle.forEach(function (b) { for (var n = 0; n < 4; n++) { var a = zf() * 6.283, rr = 1.0 + zf() * 1.6, x = b[0] + Math.cos(a) * rr, z = b[1] + Math.sin(a) * rr; if (ok(x, z, 1.4)) bo.push([x, z]); } });
    for (i = 0; i < 300 && bo.length < 70; i++) { var sx = MX - 12 + zf() * 24, sz = MZ - 12 + zf() * 24; if (ok(sx, sz, 1.6) && zf() < 0.25) bo.push([sx, sz]); }
    var bm = new T.InstancedMesh(busch, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'grob', 0.003, 0.6, 0.3), Math.max(1, bo.length));
    bo.forEach(function (p, i) { var gr = 0.7 + zf() * 0.7; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.05 * gr, p[1]), Q, S.set(gr, gr, gr)); bm.setMatrixAt(i, M4); });
    bm.castShadow = true; bm.receiveShadow = true; bm.computeBoundingSphere(); szene.add(bm);
    // Eiskristalle: Büschel aus hellblauen Spitzen, glänzen in der Sonne
    var kristall = [], kz2 = W.zufall(4242);
    for (var n = 0; n < 6; n++) {
      var kg = new T.OctahedronGeometry(0.06, 0); kg.scale(0.7, 2.6 + kz2() * 1.6, 0.7);
      var ka = n / 6 * 6.283 + kz2(), kn = 0.25 + kz2() * 0.35;
      kristall.push({ g: kg, m: new T.Matrix4().compose(new T.Vector3(Math.cos(ka) * 0.05, 0.1, Math.sin(ka) * 0.05), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(ka) * kn, 0, -Math.cos(ka) * kn)), new T.Vector3(1, 1, 1)) });
    }
    var kgeo = W.zusammen(kristall), ko = [];
    for (i = 0; i < 600 && ko.length < 26; i++) { var kx = MX - 11 + zf() * 22, kzw = MZ - 11 + zf() * 22; if (ok(kx, kzw, 1.6)) ko.push([kx, kzw]); }
    [[AX - 3.9, AZ - 2.0], [AX + 1.2, AZ + 3.9], [AX + 3.6, AZ - 1.6], [BERG.x - 4.4, BERG.z + 3.6]].forEach(function (p) { if (kueste(p[0], p[1]) > 1.3) ko.push(p); });
    var km = new T.InstancedMesh(kgeo, new T.MeshPhysicalMaterial({ color: 0xa8e4ff, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x3a8cbc, emissiveIntensity: 0.45, envMapIntensity: 1.8 }), Math.max(1, ko.length));
    ko.forEach(function (p, i) { var gr = 0.8 + zf() * 0.8; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.02, p[1]), Q, S.set(gr, gr, gr)); km.setMatrixAt(i, M4); });
    km.castShadow = true; km.computeBoundingSphere(); szene.add(km);
    // Schneehügel: weiche Verwehungen am Fuß der Tannen und Felsen
    var huegel = new T.SphereGeometry(0.5, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), hc = [];
    for (i = 0; i < huegel.attributes.position.count; i++) hc.push(0.52, 0.56, 0.63);
    huegel.setAttribute('color', new T.Float32BufferAttribute(hc, 3));
    var ho = [];
    alle.forEach(function (b) { var a = zf() * 6.283; ho.push([b[0] + Math.cos(a) * 0.55, b[1] + Math.sin(a) * 0.55, 0.9 + zf() * 0.5]); });
    var hm = new T.InstancedMesh(huegel, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'grob', 0.002, 0.5, 0.2), ho.length || 1);
    ho.forEach(function (p, i) { Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.06, p[1]), Q, S.set(p[2] * 1.3, p[2] * 0.4, p[2])); hm.setMatrixAt(i, M4); });
    hm.receiveShadow = true; hm.computeBoundingSphere(); szene.add(hm);
  };

  KK.Insel3 = Insel3;
  KK.INSELN_MEHR.push({ nr: 3, mx: MX, mz: MZ, kueste: kueste, bauen: function (szene, renderer, welt, vorige, opts) { return new Insel3(szene, renderer, welt, vorige, opts); } });
})();
/* Kettenkrach – Insel 4: Die Wüsten-Oase.
   Sandinsel südlich vom Frostgipfel, über einen Steg erreichbar (Kette fällt, wenn der Eisbär besiegt ist).
   Goldene Dünen mit Windrippeln, im Westen eine alte Stufenpyramide halb im Meer, in der Mitte die Oase mit Palmen,
   Schilf und grünem Gras, daneben ein Wüstenzelt mit Teppich und Laterne. Im Osten die Tempelruine (Säulen und
   Mauerreste) – dort lauert der Wüstenlöwe (Endgegner). Mumien-Wichte im Norden, Schakale im Osten und Süden,
   ein Rudel Wüstenfüchse in der Mitte, zwei Krug-Werfer.
   Meldet sich bei KK.INSELN_MEHR an; Bausteine aus kette-welt.js (KK.WELT) und kette-inselbau.js (KK.INSELBAU). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form der Insel ---------- */
  var MX = 50, MZ = 43.5;
  function randR(a) { return 12.6 + 0.7 * Math.sin(3 * a + 1.3) + 0.5 * Math.sin(5 * a + 0.2) + 0.3 * Math.sin(7 * a + 2.4); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var AX = 56.6, AZ = 46.6, AR = 3.2, TOR = 0.46;   // Tempelruine des Wüstenlöwen, Eingang nach Westen
  var QX = 46.0, QZ = 47.0, QR = 1.5;               // Oase: Wasserloch zum Verschnaufen
  var PYR = { x: 38.6, z: 41.0, halb: 4.2, h: 5.4, dreh: 0.1 };   // Stufenpyramide am Westufer
  var HX = 42.4, HZ = 50.2;                         // Wüstenzelt
  var X0 = 35, Z0 = 28.5, GROESSE = 30;
  var WEG = [[51.3, 32.4], [50.6, 35.4], [49.6, 38.6], [49.4, 41.8], [51.2, 44.6], [AX - AR - 0.3, AZ]];
  var PLAETZE = {
    mumien: [[49.0, 36.0, 340], [52.2, 35.6, 360], [46.0, 37.8, 380], [55.0, 37.6, 400], [47.6, 40.6, 430], [51.0, 39.4, 460]],
    schakale: [[55.4, 34.6, 560], [57.6, 39.4, 600], [59.4, 42.2, 650], [52.6, 51.2, 720], [55.0, 50.6, 800]],
    werfer: [[44.6, 35.2, 450], [48.6, 52.4, 700]],
    rudel: [[53.4, 42.6, 480], [54.2, 42.0, 480], [52.8, 41.8, 510], [53.8, 41.2, 510]],
    loewe: [AX + 0.6, AZ - 0.2, 1350]
  };
  function wegAbst(x, z) { var m = 1e9; for (var i = 0; i < WEG.length - 1; i++) m = Math.min(m, W.segAbst(x, z, WEG[i][0], WEG[i][1], WEG[i + 1][0], WEG[i + 1][1])); return m; }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }
  function zeltAbst(x, z) { return Math.hypot(x - HX, z - HZ); }
  var PC = Math.cos(PYR.dreh), PS = Math.sin(PYR.dreh);
  function pyrLokal(x, z) { var dx = x - PYR.x, dz = z - PYR.z; return [dx * PC + dz * PS, -dx * PS + dz * PC]; }
  function pyrAbst(x, z) { var l = pyrLokal(x, z); return Math.max(Math.abs(l[0]), Math.abs(l[1])); }   // „Kasten-Abstand“: < halb = unter der Pyramide

  var NACHBARN = [];   // Küsten der Nachbarinseln: wo eine davon näher ist, weicht der Seegrund nach unten aus
  function grund(x, z) {
    var ek = kueste(x, z);
    if (ek < -1) for (var i = 0; i < NACHBARN.length; i++) { var nk = NACHBARN[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function duene(x, z) {   // sanfte Dünen, dazu Dünenkämme mit scharfer Kante (begehbar, aber man sieht sie)
    var kamm = 1 - Math.abs(Math.sin((x * 0.42 + z * 0.26) + 1.4 * Math.sin(z * 0.19 + x * 0.07)));
    return 0.22 * Math.sin(x * 0.21 + 0.4) * Math.cos(z * 0.27 - 0.9) + 0.1 * Math.sin(x * 0.5 - z * 0.37) + 0.035 * Math.sin(x * 1.6 + z * 1.1) + 0.16 * kamm * kamm;
  }
  function grundEigen(x, z) {
    var h = 0.2 + duene(x, z);
    h -= 0.05 * glatt(0.9, 0.2, wegAbst(x, z));                                                        // Weg festgetreten
    var ad = arenaAbst(x, z); h += (0.14 - h) * glatt(AR + 1.6, AR - 0.2, ad);                        // Tempelboden: eben
    var qd = quellAbst(x, z); h += (0.1 - h) * glatt(QR + 2.4, QR + 0.6, qd); h -= 0.5 * glatt(QR, QR * 0.4, qd);   // Senke der Oase
    h += 0.55 * glatt(PYR.halb * 1.45, PYR.halb * 1.02, pyrAbst(x, z));                               // Sand weht an die Pyramide
    h += (0.16 - h) * glatt(2.4, 1.5, zeltAbst(x, z));                                                 // Zelt steht eben
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.34 * u;
    return h;
  }

  function Insel4(szene, renderer, welt, vorige, opts) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    opts = opts || {};
    NACHBARN = [vorige.kueste].concat(opts.nachbar ? [opts.nachbar] : []);
    var self = this, zf = W.zufall(41120613);
    this.nr = 4; this.mx = MX; this.mz = MZ; this.R = 13.8; this.randR = randR;
    this.kueste = kueste; this.hindernisse = [];
    this.meiden = opts.meiden || function () { return false; };   // Platz für den Steg zur nächsten Insel
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX + 0.3, QZ - 2.4] };
    // Steg vom Frostgipfel: zuerst, damit Palmen, Felsen und Gras seinen Platz frei lassen
    var hoeheBeide = function (x, z) { return vorige.kueste(x, z) > kueste(x, z) ? vorige.hoehe(x, z) : grund(x, z); };
    this.steg = new B.Steg(szene, zf, vorige, { mx: MX, mz: MZ, kueste: kueste }, hoeheBeide);
    var st = this.steg;
    Object.defineProperty(this, 'gesperrt', { get: function () { return st.gesperrt; } });
    this.platzFrei = function (x, z) { return !st.frisch(x, z) && !self.meiden(x, z); };
    this.palmenPlanen(zf);
    this.boden(szene, renderer, zf);
    this.dinge(szene, zf);
    this.pyramide(szene, zf);
    this.tempel(szene, zf);
    this.zelt(szene, zf);
    this.baumOrte = [];
    this.palmenBauen(szene, zf);
    this.pflanzen(szene, zf);
    this.baumOrte.push({ x: HX, z: HZ, y: 1.2, r: 1.6 });                     // steht Grollo hinter dem Zelt, wird es um ihn herum durchsichtig
    this.baumOrte.push({ x: PYR.x, z: PYR.z, y: 2.6, r: PYR.halb });           // … und hinter der Pyramide auch
    this.wahrzeichen = [{ art: 'zelt', name: 'Tienda del desierto', x: HX, z: HZ }, { art: 'pyramide', name: 'Pirámide', x: PYR.x, z: PYR.z }];
    // für die Karte
    this.info = { nr: 4, name: 'El Oasis del Desierto', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.palmen.map(function (b) { return [b[0], b[1], 1.25 * b[2]]; }), farbeBaum: '#4f7a24',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'ruine', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'steg', punkte: st.linie }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !st.gesperrt; } });
    // Stimmung: warmes, goldenes Licht und heller Sanddunst, solange Grollo hier ist; Treffer am Boden wirbeln Sand auf
    this.licht = { nebel: 0xf2dfbe, oben: 0xfff0d4, unten: 0xc9a06a };
    this.bodenArt = { staub: 0xdcb880, splitter: 'sand' };
    // Spiel: Texte, Endgegner, Gegner (Grundstärke = Stärke auf Stufe 1)
    this.spiel = {
      titel: 'Isla 4: El Oasis del Desierto', klein: 'Duendes momia, chacales, zorros del desierto muy rápidos – y en las ruinas del templo acecha el León del Desierto.',
      der: 'El Oasis del Desierto', die: 'el Oasis del Desierto', hin: 'al Oasis del Desierto', hinB: 'al <b>Oasis del Desierto</b>',
      boss: { art: 'loewe', p: PLAETZE.loewe, dreh: -Math.PI / 2, helfer: 'schakal',
        texte: { schild: 'El León del Desierto', den: 'al <b>León del Desierto</b>', zum: 'el <b>León del Desierto</b>', der: 'El León del Desierto', wo: 'acecha en las viejas ruinas del templo.', ort: 'Ruinas del templo', ikon: '🦁' } },
      top: 800,
      gegner: [].concat(
        PLAETZE.mumien.map(function (p) { return ['mumienwicht', p]; }),
        PLAETZE.schakale.map(function (p) { return ['schakal', p]; }),
        PLAETZE.werfer.map(function (p) { return ['krugwerfer', p]; }),
        PLAETZE.rudel.map(function (p) { return ['fennek', p]; }))
    };
  }
  Insel4.prototype.oeffnen = function (an) { this.steg.oeffnen(an); };

  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    if (pyrAbst(x, z) < PYR.halb + 0.05 + r) return false;
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.3) {   // Mauerreste und Säulen rund um den Tempel, Eingang im Westen
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  /* ---------- Palmen: Ring um die Oase, dazu ein paar am Ufer (in der Mitte würden sie Grollo verdecken) ---------- */
  Insel4.prototype.palmenPlanen = function (zf) {
    var alle = [], heime = [].concat(PLAETZE.mumien, PLAETZE.schakale, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.loewe]), self = this;
    function ok(x, z, abst) {
      if (wegAbst(x, z) < 1.5 || arenaAbst(x, z) < AR + 1.4 || zeltAbst(x, z) < 2.2 || pyrAbst(x, z) < PYR.halb + 1.0 || !self.platzFrei(x, z)) return false;
      if (Math.hypot(x - QX - 0.3, z - QZ + 2.4) < 1.8) return false;   // Platz zum Verschnaufen an der Oase frei halten
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.7; })) return false;
      return !alle.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < abst; });
    }
    for (var i = 0; i < 400 && alle.length < 4; i++) {   // Oasen-Ring: nur auf der Westseite (sonst verdecken die Kronen Grollo am Weg)
      var a = 1.75 + zf() * 2.6, rr = QR + 1.0 + zf() * 1.5, x = QX + Math.cos(a) * rr, z = QZ + Math.sin(a) * rr;
      if (kueste(x, z) > 2.2 && ok(x, z, 1.9)) alle.push([x, z, 0.8 + zf() * 0.25]);
    }
    for (i = 0; i < 1200 && alle.length < 16; i++) {     // Ufer
      var a2 = zf() * 6.283, x2 = MX + Math.cos(a2) * (randR(a2) - 2.2 - zf() * 1.6), z2 = MZ + Math.sin(a2) * (randR(a2) - 2.2 - zf() * 1.6), kz = kueste(x2, z2);
      if (kz < 1.9 || kz > 4.2 || quellAbst(x2, z2) < 3.2) continue;
      if (ok(x2, z2, 3.2)) alle.push([x2, z2, 0.75 + zf() * 0.4]);
    }
    this.palmen = alle;
  };

  /* ---------- Boden: goldener Sand mit Windrippeln, rote Felsplatten, rissiger Lehm, Weg mit Kamelspuren, Oasen-Gras,
     Steinplatten im Tempel, nasser Sand am Ufer und türkises Flachwasser ---------- */
  Insel4.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data;
    var SAND = [0.56, 0.4, 0.2], HELL = [0.68, 0.52, 0.29], SCHATTEN = [0.42, 0.27, 0.13], ROTSAND = [0.54, 0.31, 0.15];
    var FELS = [0.3, 0.15, 0.075], FELS2 = [0.42, 0.24, 0.12], LEHM = [0.44, 0.31, 0.19], RISS = [0.15, 0.09, 0.05];
    var WEGF = [0.45, 0.34, 0.2], GRAS = [0.08, 0.17, 0.03], GRAS2 = [0.17, 0.27, 0.06], MATSCH = [0.11, 0.08, 0.045];
    var PLATTE = [0.5, 0.37, 0.22], PLATTE2 = [0.42, 0.3, 0.17], FUGE = [0.2, 0.13, 0.07], NASS = [0.3, 0.2, 0.1];
    var FLACH = [0.22, 0.42, 0.38], TIEF = [0.04, 0.15, 0.19];
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    var ac = Math.cos(0.33), as = Math.sin(0.33);
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.8) f = TIEF;
        else {
          var n1 = fbm(x * 0.26, z * 0.26, 3), n2 = fbm(x * 1.3 + 40, z * 1.3, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(SAND, ROTSAND, glatt(0.5, 0.75, n1) * 0.6);
          // Dünen: Luv-Seite hell, Lee-Seite schattig (aus der Höhe abgeleitet), dazu feine Windrippel quer zum Wind
          var hx = (duene(x + 0.15, z) - duene(x - 0.15, z)) / 0.3, hz = (duene(x, z + 0.15) - duene(x, z - 0.15)) / 0.3;
          var licht = -hx * 0.7 - hz * 0.55;
          f = mix(f, licht > 0 ? HELL : SCHATTEN, Math.min(1, Math.abs(licht) * 9) * 0.7);
          var rip = Math.sin((x * ac + z * as) * 11 + n1 * 9 + 2 * Math.sin(z * 0.9 - x * 0.4));
          var ripStark = glatt(0.3, 0.5, fbm(x * 0.4 + 9, z * 0.4, 2)) * 0.17;
          f = mix(f, rip > 0 ? HELL : SCHATTEN, Math.abs(rip) * ripStark);
          f = mix(f, mix(FELS, FELS2, n2), glatt(0.76, 0.86, fbm(x * 0.7 + 70, z * 0.7, 3)) * 0.85);      // rote Felsplatten schauen heraus
          var lehm = glatt(0.66, 0.74, fbm(x * 0.45 + 120, z * 0.45 - 30, 3));
          if (lehm > 0.01) {                                                                                     // rissiger, trockener Lehm in den Senken
            var risse = glatt(0.045, 0.0, Math.abs(Math.sin(x * 2.6 + n2 * 3) * Math.sin(z * 2.9 - x * 0.8 + n2 * 4))) + glatt(0.04, 0.0, Math.abs(Math.sin(x * 4.1 - z * 3.3 + n1 * 5)));
            f = mix(f, mix(LEHM, RISS, Math.min(1, risse) * 0.8), lehm * 0.85);
          }
          f = mix(f, [f[0] * 1.07, f[1] * 1.06, f[2] * 1.04], n3 * 0.5);
          var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.35;
          if (wr < 1.0) f = mix(f, mix(WEGF, SCHATTEN, n3 * 0.3), glatt(1.0, 0.5, wr) * (0.75 + 0.2 * n3));
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.6) {                                                                                   // Steinplatten im Tempel, halb vom Sand zugeweht
            var lx = x - AX, lz = z - AZ, tx = (lx * 0.94 + lz * 0.34) / 0.62, tz = (-lx * 0.34 + lz * 0.94) / 0.62;
            var fx = Math.abs(tx - Math.round(tx)), fz = Math.abs(tz - Math.round(tz + (Math.round(tx) % 2) * 0.5));
            var platte = mix(PLATTE, PLATTE2, W.hash2(Math.round(tx) + 50, Math.round(tz) + 50) * 0.8 + n3 * 0.2);
            platte = mix(platte, FUGE, glatt(0.07, 0.02, Math.min(fx, fz)) * 0.85);
            var zugeweht = glatt(0.45, 0.65, fbm(x * 0.9 + 5, z * 0.9, 2) + glatt(AR - 1.2, AR, ad) * 0.3);
            f = mix(f, mix(platte, SAND, zugeweht * 0.75), glatt(AR + 0.6, AR - 0.2, ad));
          }
          var qd = quellAbst(x, z);
          if (qd < QR + 2.6) {                                                                                   // die Oase: sattes Gras, nasser Rand
            var gr = qd + (n2 - 0.5) * 0.9 + (n1 - 0.5) * 0.8;
            f = mix(f, mix(GRAS, GRAS2, glatt(0.3, 0.7, n2) * 0.7 + n3 * 0.3), glatt(QR + 2.4, QR + 1.2, gr) * 0.92);
            f = mix(f, mix(MATSCH, NASS, 0.5), glatt(QR + 0.25, QR + 0.02, qd) * 0.7);
          }
          var zd = zeltAbst(x, z); if (zd < 2.4) f = mix(f, mix(WEGF, SCHATTEN, n3 * 0.4), glatt(2.4, 1.5, zd) * 0.55);
          var pd = pyrAbst(x, z); if (pd < PYR.halb + 1.4) f = mix(f, mix(HELL, SAND, n1), glatt(PYR.halb + 1.4, PYR.halb + 0.2, pd) * 0.5);   // angewehter heller Sand
          if (k < 2.0) {
            f = mix(f, NASS, glatt(1.6, 0.35, k + (n1 - 0.5) * 0.5) * 0.8);                                  // nasser Sand am Ufer
            f = mix(f, mix(FLACH, TIEF, glatt(-0.2, -2.6, k)), glatt(0.25, -0.35, k));                         // türkises Flachwasser
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: Kamelspuren auf dem Weg, Löwenspuren am Tempel, Knochen in der Ruine, Kiesel, Muscheln am Strand
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    g2.fillStyle = 'rgba(90,60,30,0.32)';
    for (var i2 = 0; i2 < WEG.length - 1; i2++) {   // Kamel: zwei Reihen großer, ovaler Abdrücke
      var a0 = WEG[i2], a1 = WEG[i2 + 1], L = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), wl = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
      for (var s = 0.3; s < L; s += 0.55) {
        var sx = a0[0] + (a1[0] - a0[0]) * s / L, sz = a0[1] + (a1[1] - a0[1]) * s / L, seite = (Math.round(s / 0.55) % 2 ? 1 : -1) * 0.18;
        var q = wp(sx - Math.sin(wl) * seite, sz + Math.cos(wl) * seite);
        g2.beginPath(); g2.ellipse(q[0], q[1], 5.5, 4.2, wl, 0, 7); g2.fill();
      }
    }
    function pfote(x, z, w, gr) {
      var p = wp(x, z), c = Math.cos(w), sn = Math.sin(w);
      function pkt(ax, az, rr) { g2.beginPath(); g2.ellipse(p[0] + ax * c - az * sn, p[1] + ax * sn + az * c, rr, rr * 1.15, w, 0, 7); g2.fill(); }
      pkt(0, 0, 3.4 * gr); pkt(-3.2 * gr, -4.0 * gr, 1.5 * gr); pkt(-1.1 * gr, -5.2 * gr, 1.5 * gr); pkt(1.1 * gr, -5.2 * gr, 1.5 * gr); pkt(3.2 * gr, -4.0 * gr, 1.5 * gr);
    }
    g2.fillStyle = 'rgba(100,62,28,0.4)';
    for (i2 = 0; i2 < 8; i2++) {   // große Pfoten: der Löwe streift um seine Ruine
      var la = zf() * 6.283, lr = AR + 0.8 + zf() * 2.2, lx = AX + Math.cos(la) * lr, lz = AZ + Math.sin(la) * lr, lw = la + 1.57 + (zf() - 0.5);
      for (var sp = 0; sp < 9; sp++) {
        lx += Math.cos(lw) * 0.45; lz += Math.sin(lw) * 0.45; lw += (zf() - 0.5) * 0.25;
        if (kueste(lx, lz) < 1.4 || Math.abs(arenaAbst(lx, lz) - AR) < 0.45) break;
        pfote(lx + Math.cos(lw + 1.57) * (sp % 2 ? 0.12 : -0.12), lz + Math.sin(lw + 1.57) * (sp % 2 ? 0.12 : -0.12), lw + 1.57, 1);
      }
    }
    g2.lineCap = 'round';
    for (i2 = 0; i2 < 10; i2++) {   // abgenagte Knochen im Tempel
      var ka = zf() * 6.283, kr = Math.sqrt(zf()) * (AR - 0.6), kq = wp(AX + Math.cos(ka) * kr, AZ + Math.sin(ka) * kr), kw = zf() * 6.283, KL = 10 + zf() * 12;
      g2.save(); g2.translate(kq[0], kq[1]); g2.rotate(kw);
      g2.strokeStyle = 'rgba(60,40,20,0.35)'; g2.lineWidth = 6; g2.beginPath(); g2.moveTo(-KL + 1, 2); g2.lineTo(KL + 1, 2); g2.stroke();
      g2.strokeStyle = '#efe4c8'; g2.lineWidth = 4; g2.beginPath(); g2.moveTo(-KL, 0); g2.lineTo(KL, 0); g2.stroke();
      g2.fillStyle = '#efe4c8'; [-KL, KL].forEach(function (e) { g2.beginPath(); g2.arc(e, -2.5, 3.2, 0, 7); g2.arc(e, 2.5, 3.2, 0, 7); g2.fill(); });
      g2.restore();
    }
    for (i2 = 0; i2 < 2600; i2++) {   // Kiesel am Ufer und auf den Felsplatten
      var kx = X0 + zf() * GROESSE, kzw = Z0 + zf() * GROESSE, kk = kueste(kx, kzw);
      var fels = glatt(0.72, 0.8, fbm(kx * 0.7 + 70, kzw * 0.7, 3));
      if (!((kk > 0.15 && kk < 1.6) || (kk > 1 && fels > 0.3 && zf() < 0.5))) continue;
      var kp = wp(kx, kzw), r2 = 1.2 + zf() * 3.4;
      g2.globalAlpha = 0.45; g2.fillStyle = '#2a1a0c'; g2.beginPath(); g2.ellipse(kp[0] + 0.8, kp[1] + 1.1, r2 * 1.1, r2 * 0.8, 0, 0, 7); g2.fill();
      g2.globalAlpha = 0.85; g2.fillStyle = ['#b08454', '#8e5e36', '#c69a64', '#7a4a2a', '#d4b080'][i2 % 5]; g2.beginPath(); g2.ellipse(kp[0], kp[1], r2, r2 * 0.72, zf() * 3, 0, 7); g2.fill();
    }
    for (i2 = 0; i2 < 260; i2++) {   // Muscheln: kleine helle Fächer am Strand
      var mx_ = X0 + zf() * GROESSE, mz_ = Z0 + zf() * GROESSE, mk = kueste(mx_, mz_);
      if (!(mk > 0.3 && mk < 1.5)) continue;
      var mq = wp(mx_, mz_), mw = zf() * 6.283;
      g2.globalAlpha = 0.9; g2.fillStyle = ['#f4e8dc', '#f2d4c4', '#fff4e0'][i2 % 3];
      g2.beginPath(); g2.moveTo(mq[0], mq[1]); g2.arc(mq[0], mq[1], 3.2 + zf() * 1.5, mw, mw + 1.9); g2.closePath(); g2.fill();
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund, 0.55);
  };

  /* ---------- Dinge: Oasen-Wasser mit Seerosen, Steine am Wasser, rote Sandsteinfelsen ---------- */
  Insel4.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, self = this;
    // Oase: klares, blaugrünes Wasser mit kleinen Ringen (wie die heiße Quelle, nur kühler)
    var wm = new T.MeshStandardMaterial({ color: 0x1f8a8c, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.3, transparent: true, opacity: 0.86, emissive: 0x082a2c, emissiveIntensity: 0.35 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 g = vec2( sin( vKkQ.x * 7.0 + uZeit * 0.9 ), cos( vKkQ.y * 8.0 + uZeit * 1.1 ) ) * 0.03;',
        '  g += vec2( sin( ( vKkQ.x + vKkQ.y ) * 13.0 - uZeit * 1.7 ), cos( ( vKkQ.x - vKkQ.y ) * 11.0 + uZeit * 1.3 ) ) * 0.012;',
        '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-oase4'; };
    var wg = new T.CircleGeometry(QR + 0.06, 48), wpa = wg.attributes.position;
    for (var i = 1; i < wpa.count; i++) { var wx = wpa.getX(i), wy = wpa.getY(i), wa = Math.atan2(wy, wx), wk = 1 + 0.06 * Math.sin(wa * 3 + 1) + 0.04 * Math.sin(wa * 5); wpa.setXY(i, wx * wk, wy * wk); }   // nicht kreisrund
    var wasser = new T.Mesh(wg, wm); wasser.rotation.x = -Math.PI / 2; wasser.position.set(QX, 0.0, QZ); szene.add(wasser);
    H.push({ x: QX, z: QZ, r: QR + 0.05 });
    // Seerosen-Blätter mit ein paar weißen Blüten
    var blaetter = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    for (i = 0; i < 9; i++) {
      var ba = zf() * 6.283, br = QR * (0.45 + zf() * 0.45), bg = new T.CircleGeometry(0.13 + zf() * 0.07, 14, 0.35, 5.9), bc = [];
      for (var j = 0; j < bg.attributes.position.count; j++) { var hl = 0.8 + 0.3 * zf(); bc.push(0.05 * hl, 0.16 * hl, 0.03 * hl); }
      bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bg.rotateX(-Math.PI / 2);
      M4.compose(P.set(QX + Math.cos(ba) * br, 0.015, QZ + Math.sin(ba) * br), Q.setFromEuler(E.set(0, zf() * 6.283, 0)), S); blaetter.push({ g: bg, m: M4.clone() });
      if (i % 3 === 0) {
        for (var bl = 0; bl < 6; bl++) {
          var pg = new T.ConeGeometry(0.03, 0.06, 4), pc = []; pg.translate(0, 0.03, 0); pg.rotateZ(0.7);
          for (j = 0; j < pg.attributes.position.count; j++) pc.push(0.92, 0.88, 0.84);
          pg.setAttribute('color', new T.Float32BufferAttribute(pc, 3));
          M4.compose(P.set(QX + Math.cos(ba) * br, 0.03, QZ + Math.sin(ba) * br), Q.setFromEuler(E.set(0, bl / 6 * 6.283, 0)), S); blaetter.push({ g: pg, m: M4.clone() });
        }
      }
    }
    var rosen = new T.Mesh(W.zusammen(blaetter), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide })); rosen.receiveShadow = true; szene.add(rosen);
    // Steine am Wasser (flach, hell) und rote Sandsteinfelsen am Ufer und auf der Insel (nicht auf Palmen-Plätzen)
    function nahePalme(x, z) { return self.palmen.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 0.9; }); }
    var orte = [];
    for (i = 0; i < 10; i++) { var qa = i / 10 * 6.283 + zf() * 0.3; if (Math.abs(Math.atan2(Math.sin(qa + 1.3), Math.cos(qa + 1.3))) < 0.55) continue; orte.push([QX + Math.cos(qa) * (QR + 0.14), QZ + Math.sin(qa) * (QR + 0.14), 0.14 + zf() * 0.1, i * 3.7]); }
    var steine = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.16, 0.24, 0.06], 0.75);
    farbeMal(steine, [1.18, 1.0, 0.8]);
    orte = [];
    for (i = 0; i < 34; i++) {
      var fa = zf() * 6.283, kk = 0.2 + zf() * 1.4, R = randR(fa) - kk, fx = MX + Math.cos(fa) * R, fz = MZ + Math.sin(fa) * R;
      if (!self.platzFrei(fx, fz) || pyrAbst(fx, fz) < PYR.halb + 0.6 || nahePalme(fx, fz)) continue; orte.push([fx, fz, 0.14 + zf() * 0.3, i * 7.3]);
    }
    [[44.2, 33.8, 0.42], [58.8, 36.6, 0.36], [61.0, 48.6, 0.34], [44.0, 54.6, 0.4], [53.0, 55.4, 0.3], [47.4, 44.2, 0.22]].forEach(function (o) { if (kueste(o[0], o[1]) > 1.3 && self.platzFrei(o[0], o[1]) && quellAbst(o[0], o[1]) > QR + 0.8 && !nahePalme(o[0], o[1])) orte.push(o); });
    var felsen = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.62, 0.46, 0.26], 0.95);
    farbeMal(felsen, [1.45, 0.92, 0.62]);   // roter Sandstein, oben liegt Sand
  };
  function farbeMal(mesh, f) {   // vorhandene Eckfarben tönen (Felsen kommen grau aus felsenBauen)
    var c = mesh.geometry.attributes.color; if (!c) return;
    for (var i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * f[0]), Math.min(1, c.getY(i) * f[1]), Math.min(1, c.getZ(i) * f[2]));
    c.needsUpdate = true;
  }

  /* ---------- Stufenpyramide: sieben Stufen aus Sandsteinquadern (Bild mit Fugen), die oberste abgebrochen,
     unten vom Sand zugeweht, vorn ein dunkler Eingang ---------- */
  var QUADER = null;
  function quaderBild() {   // Sandsteinquader mit Fugen, verwittert (kachelt)
    if (QUADER) return QUADER;
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), z2 = W.zufall(777);
    g.fillStyle = '#6a4a2a'; g.fillRect(0, 0, 256, 256);
    for (var reihe = 0; reihe < 4; reihe++) {
      var y = reihe * 64, x = (reihe % 2) * -48;
      while (x < 256) {
        var w = 80 + Math.floor(z2() * 40), h_ = 64;
        var hl = 0.85 + z2() * 0.3, r_ = Math.round(196 * hl), gg = Math.round(156 * hl), b_ = Math.round(104 * hl);
        var gr = g.createLinearGradient(0, y, 0, y + h_); gr.addColorStop(0, 'rgb(' + (r_ + 14) + ',' + (gg + 12) + ',' + (b_ + 8) + ')'); gr.addColorStop(1, 'rgb(' + (r_ - 22) + ',' + (gg - 22) + ',' + (b_ - 18) + ')');
        g.fillStyle = gr; g.fillRect(x + 3, y + 3, w - 6, h_ - 6);
        for (var p = 0; p < 40; p++) { g.fillStyle = 'rgba(' + (z2() < 0.5 ? '90,60,30' : '240,215,170') + ',' + (0.12 + z2() * 0.2) + ')'; g.fillRect(x + 3 + z2() * (w - 8), y + 3 + z2() * (h_ - 8), 2 + z2() * 5, 1 + z2() * 3); }
        if (z2() < 0.35) { g.strokeStyle = 'rgba(70,45,20,0.55)'; g.lineWidth = 1.5; g.beginPath(); var cx = x + 10 + z2() * (w - 20); g.moveTo(cx, y + 3); g.lineTo(cx + (z2() - 0.5) * 20, y + 30); g.lineTo(cx + (z2() - 0.5) * 30, y + 60); g.stroke(); }   // Riss
        if (x + w > 256) { g.drawImage(c, x, y, w, h_, x - 256, y, w, h_); }
        x += w;
      }
    }
    QUADER = new T.CanvasTexture(c); QUADER.wrapS = QUADER.wrapT = T.RepeatWrapping; QUADER.colorSpace = T.SRGBColorSpace; QUADER.anisotropy = 4;
    return QUADER;
  }
  function zusammenUV(teile) {   // wie W.zusammen, nimmt aber die Bild-Koordinaten mit
    var Pp = [], N = [], U2 = [], C = [], I = [], basis = 0, v = new T.Vector3(), nm = new T.Matrix3();
    teile.forEach(function (t) {
      var g = t.g, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, col = g.attributes.color;
      nm.getNormalMatrix(t.m);
      for (var i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(t.m); Pp.push(v.x, v.y, v.z);
        v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z);
        U2.push(uv.getX(i), uv.getY(i)); if (col) C.push(col.getX(i), col.getY(i), col.getZ(i)); else C.push(1, 1, 1);
      }
      if (g.index) for (i = 0; i < g.index.count; i++) I.push(basis + g.index.getX(i)); else for (i = 0; i < pos.count; i++) I.push(basis + i);
      basis += pos.count;
    });
    var out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(Pp, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); out.setAttribute('color', new T.Float32BufferAttribute(C, 3)); out.setIndex(I);
    return out;
  }
  function weltUV(g, m, gr) {   // Bild-Koordinaten aus der Lage in der Welt (Quader überall gleich groß, auch über Stufen hinweg)
    var pa = g.attributes.position, na = g.attributes.normal, uv = g.attributes.uv, v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (var i = 0; i < pa.count; i++) {
      v.fromBufferAttribute(pa, i).applyMatrix4(m); n.fromBufferAttribute(na, i).applyMatrix3(nm);
      if (Math.abs(n.y) > 0.6) uv.setXY(i, v.x / gr, v.z / gr);
      else if (Math.abs(n.x) > Math.abs(n.z)) uv.setXY(i, v.z / gr, v.y / (gr * 1.1));
      else uv.setXY(i, v.x / gr, v.y / (gr * 1.1));
    }
  }
  Insel4.prototype.pyramide = function (szene, zf) {
    var teile = [], STUFEN = 7, sh = PYR.h / STUFEN, M4 = new T.Matrix4(), Q = new T.Quaternion().setFromEuler(new T.Euler(0, -PYR.dreh, 0)), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    var unten = -1.4;
    for (var s = 0; s < STUFEN; s++) {
      var halb = PYR.halb * (1 - s / (STUFEN + 0.6)), y0 = s === 0 ? unten : s * sh, y1 = (s + 1) * sh, hoch = y1 - y0;
      var g = new T.BoxGeometry(halb * 2, hoch, halb * 2, Math.max(2, Math.round(halb * 3)), Math.max(1, Math.round(hoch * 3)), Math.max(2, Math.round(halb * 3)));
      var pa = g.attributes.position, col = [], v = new T.Vector3();
      for (var i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i);
        var oben = v.y > hoch / 2 - 0.01, kante = Math.max(Math.abs(v.x), Math.abs(v.z)) > halb - 0.01;
        if (oben && kante) { var ab = vrausch(v.x * 1.7 + s * 9, v.z * 1.7) * 0.18 * (s / STUFEN + 0.4); v.y -= ab; v.x *= 1 - ab * 0.15; v.z *= 1 - ab * 0.15; }   // abgebröckelte Kanten
        if (s === STUFEN - 1 && oben) v.y -= 0.35 * vrausch(v.x * 2 + 3, v.z * 2);                                                  // oben zerfallen
        pa.setXYZ(i, v.x, v.y, v.z);
        var wy = y0 + hoch / 2 + v.y, sand = oben ? glatt(0.35, 0.6, vrausch(v.x * 1.3 + s * 4, v.z * 1.3)) * 0.85 : 0;
        sand = Math.max(sand, glatt(0.9, 0.1, wy) * 0.9);                                                                              // unten zugeweht
        var dunkel = 0.82 + 0.25 * vrausch(v.x * 0.9 + s, v.y * 2 + v.z * 0.9);
        col.push(dunkel + (1.25 - dunkel) * sand, dunkel + (1.12 - dunkel) * sand, dunkel + (0.9 - dunkel) * sand);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      M4.compose(P.set(PYR.x, y0 + hoch / 2, PYR.z), Q, S);
      weltUV(g, M4, 2.0); teile.push({ g: g, m: M4.clone() });
    }
    // umgestürzte Quader am Fuß
    for (var k = 0; k < 9; k++) {
      var a = zf() * 6.283, l_ = [Math.cos(a) * (PYR.halb + 0.3 + zf() * 1.4), Math.sin(a) * (PYR.halb + 0.3 + zf() * 1.4)];
      var wx = PYR.x + l_[0] * PC - l_[1] * PS, wz = PYR.z + l_[0] * PS + l_[1] * PC;
      if (kueste(wx, wz) < 0.6 || !this.platzFrei(wx, wz) || wegAbst(wx, wz) < 1.2) continue;
      var qg = new T.BoxGeometry(0.75, 0.42, 0.5, 2, 1, 2), qc = [];
      for (i = 0; i < qg.attributes.position.count; i++) { var q2 = qg.attributes.position; q2.setXYZ(i, q2.getX(i) * (1 + (vrausch(i * 3.1 + k, 1) - 0.5) * 0.16), q2.getY(i), q2.getZ(i)); qc.push(0.95, 0.9, 0.84); }
      qg.setAttribute('color', new T.Float32BufferAttribute(qc, 3)); qg.computeVertexNormals();
      M4.compose(P.set(wx, grund(wx, wz) + 0.12, wz), new T.Quaternion().setFromEuler(new T.Euler((zf() - 0.5) * 0.3, zf() * 6.283, (zf() - 0.5) * 0.4)), S);
      weltUV(qg, M4, 2.0); teile.push({ g: qg, m: M4.clone() });
      if (kueste(wx, wz) > 0.95) this.hindernisse.push({ x: wx, z: wz, r: 0.42 });
    }
    var mat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ map: quaderBild(), vertexColors: true, roughness: 0.92 }), 'grob', 0.004, 0.35, 0.25));
    var m = new T.Mesh(zusammenUV(teile), mat); m.castShadow = true; m.receiveShadow = true; szene.add(m);
    // dunkler Eingang auf der Südseite (zur Kamera), mit Sturz-Stein darüber
    var tg = new T.Group(); tg.position.set(PYR.x, 0, PYR.z); tg.rotation.y = -PYR.dreh; szene.add(tg);
    var eh = sh * 2 + 0.05, tuer = new T.Mesh(new T.PlaneGeometry(0.9, eh), new T.MeshBasicMaterial({ color: 0x120a04 }));
    tuer.position.set(0, eh / 2 + 0.02, PYR.halb + 0.012); tg.add(tuer);
    var sturz = new T.Mesh(new T.BoxGeometry(1.4, 0.26, 0.3), mat); sturz.position.set(0, eh + 0.12, PYR.halb + 0.05); sturz.castShadow = true; tg.add(sturz);
    [-1, 1].forEach(function (sx) { var pf = new T.Mesh(new T.BoxGeometry(0.22, eh, 0.22), mat); pf.position.set(sx * 0.58, eh / 2, PYR.halb + 0.04); pf.castShadow = true; tg.add(pf); });
  };

  /* ---------- Tempelruine: niedrige Mauerreste im Kreis (Eingang im Westen), darauf Säulen – manche heil mit Kapitell,
     manche abgebrochen; zwei hohe Torsäulen, umgestürzte Säulentrommeln davor ---------- */
  Insel4.prototype.tempel = function (szene, zf) {
    var mauer = [], saeulen = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), self = this;
    function sandstein(g, hell, unten) {
      var pa = g.attributes.position, col = [];
      for (var i = 0; i < pa.count; i++) {
        var h_ = hell * (0.86 + 0.24 * vrausch(pa.getX(i) * 4 + hell * 30, pa.getY(i) * 3 + pa.getZ(i) * 4));
        var sd = unten !== undefined ? glatt(unten + 0.4, unten, pa.getY(i)) * 0.5 : 0;
        col.push(h_ * 0.86 + 0.1 * sd, h_ * 0.62 + 0.06 * sd, h_ * 0.36);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    }
    var nL = 16, bogen = 2 * Math.PI - 2 * TOR;
    for (var i = 0; i < nL; i++) {
      var a = Math.PI + TOR + bogen * (i + 0.5) / nL, bx = AX + Math.cos(a) * AR, bz = AZ + Math.sin(a) * AR;
      var w = 1.12 + zf() * 0.18, hh = 0.32 + zf() * 0.38, tiefe = 0.5;
      var g = new T.BoxGeometry(w, hh, tiefe, 3, 2, 2), pa = g.attributes.position, v = new T.Vector3();
      for (var j = 0; j < pa.count; j++) { v.fromBufferAttribute(pa, j); if (v.y > 0) v.y += (vrausch(v.x * 3 + i * 5, v.z * 3) - 0.5) * 0.22; v.x *= 1 + (vrausch(v.y * 4, v.z * 4 + i) - 0.5) * 0.06; pa.setXYZ(j, v.x, v.y, v.z); }   // abgebrochene Oberkante
      g.computeVertexNormals(); sandstein(g, 0.62 + zf() * 0.12);
      var y = grund(bx, bz) + hh / 2 - 0.06;
      E.set(0, -a + Math.PI / 2 + (zf() - 0.5) * 0.12, (zf() - 0.5) * 0.06); Q.setFromEuler(E);
      M4.compose(P.set(bx, y, bz), Q, S); mauer.push({ g: g, m: M4.clone() });
      if (i % 3 === 1 || i === 0 || i === nL - 1) saeulen.push({ x: bx, z: bz, y: y + hh / 2 - 0.04, tor: i === 0 || i === nL - 1, n: i });
    }
    // Säulen: kanneliert (Rillen), Basis-Platte, oben Kapitell oder Bruchkante
    saeulen.forEach(function (s, k) {
      var heil = s.heil = s.tor || k % 2 === 0, H = s.tor ? 2.5 : (heil ? 1.9 + zf() * 0.3 : 0.55 + zf() * 0.8), R = s.tor ? 0.24 : 0.21;
      var g = new T.CylinderGeometry(R * 0.9, R, H, 24, Math.max(2, Math.round(H * 4)), false), pa = g.attributes.position, v = new T.Vector3();
      for (var j = 0; j < pa.count; j++) {
        v.fromBufferAttribute(pa, j);
        var an = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z), fl = 1 - 0.07 * Math.pow(Math.abs(Math.cos(an * 8)), 3);   // 16 Rillen
        if (rr > 0.01) { v.x *= fl; v.z *= fl; }
        if (!heil && v.y > H / 2 - 0.01) v.y -= 0.25 * vrausch(v.x * 9 + k, v.z * 9) + 0.08 * Math.sin(an * 3 + k);                   // Bruchkante
        pa.setXYZ(j, v.x, v.y, v.z);
      }
      g.computeVertexNormals(); sandstein(g, 0.74 + zf() * 0.1, -H / 2);
      var lean = s.tor ? 0 : (zf() - 0.5) * 0.06;
      M4.compose(P.set(s.x, s.y + H / 2, s.z), Q.setFromEuler(E.set(lean, zf() * 6.283, -lean)), S); mauer.push({ g: g, m: M4.clone() });
      var basis = new T.BoxGeometry(R * 2.9, 0.16, R * 2.9); sandstein(basis, 0.66);
      M4.compose(P.set(s.x, s.y + 0.07, s.z), Q.setFromEuler(E.set(0, zf(), 0)), S); mauer.push({ g: basis, m: M4.clone() });
      if (heil) {
        var kap = new T.CylinderGeometry(R * 1.45, R * 0.95, 0.2, 20, 1); sandstein(kap, 0.78);
        var deck = new T.BoxGeometry(R * 3.2, 0.13, R * 3.2); sandstein(deck, 0.72);
        M4.compose(P.set(s.x, s.y + H + 0.1, s.z), Q.setFromEuler(E.set(0, zf(), 0)), S); mauer.push({ g: kap, m: M4.clone() });
        M4.compose(P.set(s.x, s.y + H + 0.26, s.z), Q, S); mauer.push({ g: deck, m: M4.clone() });
      }
    });
    // umgestürzte Säulentrommeln draußen
    [[AX - AR - 1.6, AZ + 1.9, 0.5], [AX + 0.4, AZ + AR + 1.1, 2.2]].forEach(function (t, k) {
      if (kueste(t[0], t[1]) < 1.4 || !self.platzFrei(t[0], t[1])) return;
      var g = new T.CylinderGeometry(0.21, 0.21, 0.7, 20, 2), pa = g.attributes.position;
      for (var j = 0; j < pa.count; j++) { var an = Math.atan2(pa.getZ(j), pa.getX(j)), fl = 1 - 0.07 * Math.pow(Math.abs(Math.cos(an * 8)), 3); if (Math.hypot(pa.getX(j), pa.getZ(j)) > 0.01) pa.setXYZ(j, pa.getX(j) * fl, pa.getY(j), pa.getZ(j) * fl); }
      g.computeVertexNormals(); sandstein(g, 0.7);
      M4.compose(P.set(t[0], grund(t[0], t[1]) + 0.17, t[1]), Q.setFromEuler(E.set(0, t[2], Math.PI / 2)), S); mauer.push({ g: g, m: M4.clone() });
      self.hindernisse.push({ x: t[0], z: t[1], r: 0.42 });
    });
    var stein = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'grob', 0.004, 0.4, 0.25));
    var m = new T.Mesh(W.zusammen(mauer), stein); m.castShadow = true; m.receiveShadow = true; szene.add(m);
    // hohe Säulen machen sich durchsichtig, wenn Grollo dahinter kämpft
    this.saeulenOrte = saeulen.filter(function (s) { return s.heil; }).map(function (s) { return { x: s.x, z: s.z, y: 1.2, r: 0.5 }; });
  };

  /* ---------- Wüstenzelt: dunkles, gestreiftes Ziegenhaar-Tuch über drei Stangenreihen, vorn offen; drinnen ein bunter
     Teppich mit Kissen, an der Mittelstange eine Messing-Laterne, davor Tonkrüge und eine Holztruhe ---------- */
  Insel4.prototype.zelt = function (szene, zf) {
    var g = new T.Group(); g.position.set(HX, grund(HX, HZ) - 0.02, HZ); g.rotation.y = 0.35; szene.add(g);
    var BR = 1.45, TF = 1.05;   // halbe Breite (x), halbe Tiefe (z); vorn = +z
    function dachY(u, v) {   // u: −BR..BR, v: −TF (hinten) .. +TF (vorn)
      var hv = 1.72 - 0.5 * Math.pow(Math.abs(v) / TF, 1.4) - (v > 0 ? 0.12 * v / TF : 0.2 * -v / TF);
      return hv - 0.13 * Math.pow(Math.sin(Math.PI * u / BR), 2);   // zwischen den Stangen hängt das Tuch durch
    }
    var dg = new T.PlaneGeometry(BR * 2, TF * 2, 30, 20), pa = dg.attributes.position, col = [];
    for (var i = 0; i < pa.count; i++) {
      var u = pa.getX(i), v = -pa.getY(i);
      pa.setXYZ(i, u, dachY(u, v), v);
      var streif = Math.floor((v + TF) / (TF * 2) * 9) % 3, hl = 0.85 + 0.25 * vrausch(u * 6, v * 6);
      var c = streif === 1 ? [0.5, 0.36, 0.2] : (streif === 2 ? [0.32, 0.06, 0.04] : [0.09, 0.06, 0.04]);
      col.push(c[0] * hl, c[1] * hl, c[2] * hl);
    }
    dg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); dg.computeVertexNormals();
    var tuch = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }), 'grob', 0.003, 0.7, 0.3));
    var dach = new T.Mesh(dg, tuch); dach.castShadow = true; dach.receiveShadow = true; g.add(dach);
    // Rückwand und Seitenwände hängen bis zum Boden
    function wand(x1, z1, x2, z2) {
      var wg = new T.PlaneGeometry(1, 1, 16, 6), wpa = wg.attributes.position, wc = [];
      for (var j = 0; j < wpa.count; j++) {
        var t = wpa.getX(j) + 0.5, s = wpa.getY(j) + 0.5, x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, top = dachY(x, z);
        wpa.setXYZ(j, x + 0.04 * Math.sin(t * 20) * (1 - s), top * s, z + 0.04 * Math.sin(t * 20) * (1 - s));
        var hl = 0.8 + 0.25 * vrausch(t * 9, s * 5), st = Math.floor(s * 5) % 2; wc.push((st ? 0.08 : 0.42) * hl, (st ? 0.055 : 0.3) * hl, (st ? 0.04 : 0.17) * hl);
      }
      wg.setAttribute('color', new T.Float32BufferAttribute(wc, 3)); wg.computeVertexNormals();
      var m = new T.Mesh(wg, tuch); m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    wand(-BR, -TF, BR, -TF); wand(-BR, -TF, -BR, TF * 0.15); wand(BR, TF * 0.15, BR, -TF);
    // Stangen und Spannseile
    var holz = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x6a4626, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3));
    var seilM = new T.MeshStandardMaterial({ color: 0xb8a078, roughness: 0.9 });
    [-BR, 0, BR].forEach(function (u) {
      [TF * 0.98, 0].forEach(function (v) {
        var h_ = dachY(u, v) + 0.06, st = new T.Mesh(new T.CylinderGeometry(0.035, 0.045, h_, 8), holz); st.position.set(u, h_ / 2, v); st.castShadow = true; g.add(st);
        if (v > 0) {   // Seil vom vorderen Stangenkopf schräg zum Pflock
          var ax = u * 1.25 + (u === 0 ? 0 : 0.2 * Math.sign(u)), az = v + 0.95, dx = ax - u, dz = az - v, dy = -h_, L = Math.hypot(dx, dy, dz);
          var sl = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, L, 5), seilM); sl.position.set(u + dx / 2, h_ + dy / 2, v + dz / 2);
          sl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(dx, dy, dz).normalize()); g.add(sl);
          var pf = new T.Mesh(new T.CylinderGeometry(0.02, 0.012, 0.16, 6), holz); pf.position.set(ax, 0.06, az); pf.rotation.x = -0.3; g.add(pf);
        }
      });
    });
    // Teppich mit Muster
    var tc = document.createElement('canvas'); tc.width = 128; tc.height = 96; var tg = tc.getContext('2d');
    tg.fillStyle = '#8a1a14'; tg.fillRect(0, 0, 128, 96); tg.strokeStyle = '#e0a840'; tg.lineWidth = 5; tg.strokeRect(6, 6, 116, 84);
    tg.strokeStyle = '#1e2a5a'; tg.lineWidth = 3; tg.strokeRect(14, 14, 100, 68);
    tg.fillStyle = '#e8b448'; tg.beginPath(); tg.moveTo(64, 26); tg.lineTo(90, 48); tg.lineTo(64, 70); tg.lineTo(38, 48); tg.closePath(); tg.fill();
    tg.fillStyle = '#1e2a5a'; tg.beginPath(); tg.moveTo(64, 36); tg.lineTo(78, 48); tg.lineTo(64, 60); tg.lineTo(50, 48); tg.closePath(); tg.fill();
    for (i = 0; i < 6; i++) { tg.fillStyle = i % 2 ? '#e8b448' : '#f2e6c8'; tg.fillRect(20 + i * 16, 20, 6, 6); tg.fillRect(20 + i * 16, 70, 6, 6); }
    var tt = new T.CanvasTexture(tc); tt.colorSpace = T.SRGBColorSpace;
    var teppich = new T.Mesh(new T.PlaneGeometry(1.9, 1.35), W.durchsicht(new T.MeshStandardMaterial({ map: tt, roughness: 0.95 })));
    teppich.rotation.x = -Math.PI / 2; teppich.position.set(0, 0.03, 0.05); teppich.receiveShadow = true; g.add(teppich);
    // Kissen
    [[-0.6, -0.45, 0x2a5a8a], [0.55, -0.5, 0xc8761e], [0, -0.62, 0x6a2a6a]].forEach(function (k) {
      var ki = new T.Mesh(new T.SphereGeometry(0.22, 16, 10), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: k[2], roughness: 0.85 }), 'grob', 0.002, 0.8, 0.3)));
      ki.scale.set(1.3, 0.45, 0.9); ki.position.set(k[0], 0.11, k[1]); ki.castShadow = true; g.add(ki);
    });
    // Laterne an der vorderen Mittelstange: warmes Licht
    var lat = new T.Group(); lat.position.set(0.09, 1.2, TF * 0.98); g.add(lat);
    var messing = new T.MeshStandardMaterial({ color: 0xc89a3a, metalness: 0.9, roughness: 0.3 });
    var glas = new T.Mesh(new T.CylinderGeometry(0.055, 0.065, 0.16, 8), new T.MeshStandardMaterial({ color: 0x3a2208, emissive: 0xffa83a, emissiveIntensity: 1.6 })); lat.add(glas);
    var kappe = new T.Mesh(new T.ConeGeometry(0.08, 0.08, 8), messing); kappe.position.y = 0.12; lat.add(kappe);
    var fuss = new T.Mesh(new T.CylinderGeometry(0.07, 0.06, 0.03, 8), messing); fuss.position.y = -0.095; lat.add(fuss);
    // Tonkrüge und Holztruhe neben dem Eingang
    var ton = KK.mitRelief(new T.MeshStandardMaterial({ color: 0xa8582c, roughness: 0.8 }), 'grob', 0.002, 0.5, 0.3);
    [[BR + 0.35, TF * 0.7, 1], [BR + 0.6, TF * 0.25, 0.8], [BR + 0.25, TF * 0.05, 0.9]].forEach(function (k) { var kr = krugMesh(ton, k[2]); kr.position.set(k[0], 0, k[1]); kr.rotation.y = zf() * 6; g.add(kr); });
    var truhe = new T.Mesh(new T.BoxGeometry(0.55, 0.32, 0.36), holz); truhe.position.set(-BR - 0.4, 0.16, TF * 0.55); truhe.rotation.y = 0.2; truhe.castShadow = true; g.add(truhe);
    var deckel = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.55, 12, 1, false, 0, Math.PI), holz); deckel.rotation.z = Math.PI / 2; deckel.position.set(-BR - 0.4, 0.32, TF * 0.55); deckel.rotation.y = 0.2; g.add(deckel);
    var band = new T.Mesh(new T.BoxGeometry(0.06, 0.5, 0.38), messing); band.position.set(-BR - 0.4, 0.3, TF * 0.55); band.rotation.y = 0.2; g.add(band);
    W.verschmelzen(g);
    var c = Math.cos(0.35), s = Math.sin(0.35), lx = BR + 0.45, lz = TF * 0.4;   // Krüge rechts neben dem Eingang (gedreht wie das Zelt)
    this.hindernisse.push({ x: HX, z: HZ - 0.15, r: 1.45 }, { x: HX + lx * c + lz * s, z: HZ - lx * s + lz * c, r: 0.4 });
  };
  function krugMesh(mat, gr) {   // Amphore: bauchig, enger Hals, kleiner Rand
    var pr = [], A = [[0, 0], [0.09, 0.01], [0.15, 0.08], [0.17, 0.2], [0.15, 0.32], [0.08, 0.42], [0.055, 0.5], [0.07, 0.54], [0.065, 0.56]];
    A.forEach(function (p) { pr.push(new T.Vector2(p[0] * gr, p[1] * gr)); });
    var m = new T.Mesh(new T.LatheGeometry(pr, 16), mat); m.castShadow = true; m.receiveShadow = true;
    var gg = new T.Group(); gg.add(m); return gg;
  }
  KK.krugMesh = krugMesh;

  /* ---------- Palmen: geschwungener Stamm mit Ringen, Krone aus gefiederten Wedeln, Dattelbüschel ---------- */
  Insel4.prototype.palmenBauen = function (szene, zf) {
    var staemme = [], wedel = [], self = this;
    this.palmen.forEach(function (o, n) {
      var x = o[0], z = o[1], s = o[2], y0 = grund(x, z) - 0.05, H = (3.3 + zf() * 1.1) * s;
      var la = zf() * 6.283, lean = (0.25 + zf() * 0.35) * s;
      if (quellAbst(x, z) < 4.5) la = Math.atan2(z - QZ, x - QX) + (zf() - 0.5) * 0.6;   // um die Oase: zum Wasser hin weg geneigt
      function achse(t) { var b = lean * t * t; return [x + Math.cos(la) * b, y0 + H * t, z + Math.sin(la) * b]; }
      var RINGE = 22, SEG = 9, P = [], C = [], I = [];
      for (var i = 0; i <= RINGE; i++) {
        var t = i / RINGE, p = achse(t), r = (0.17 - 0.07 * t) * s * (i % 2 ? 1.0 : 1.12) * (i === 0 ? 1.35 : 1);
        for (var k = 0; k <= SEG; k++) {
          var a = k / SEG * 6.283; P.push(p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r);
          var hl = (i % 2 ? 0.62 : 0.85) * (0.85 + 0.25 * vrausch(k * 1.3 + n, i * 0.7)); C.push(0.3 * hl, 0.23 * hl, 0.15 * hl);
        }
      }
      for (i = 0; i < RINGE; i++) for (k = 0; k < SEG; k++) { var a0 = i * (SEG + 1) + k, b0 = a0 + SEG + 1; I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      staemme.push({ g: g, m: null });
      // Krone: 11 Wedel, gefiedert (Zick-Zack-Rand), mit Mittelrippe, hängen nach außen herab
      var top = achse(1), NW = 11;
      for (var w = 0; w < NW; w++) {
        var wa = w / NW * 6.283 + zf() * 0.4, L = (1.2 + zf() * 0.35) * s, auf = 0.45 + zf() * 0.35, SEGW = 14, WP = [], WC = [], WI = [];
        var ca = Math.cos(wa), sa = Math.sin(wa);
        for (var j = 0; j <= SEGW; j++) {
          var u = j / SEGW, dist = L * u, yy = top[1] + L * (auf * u - 0.95 * u * u), breit = 0.3 * s * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.7) * (j % 2 ? 0.55 : 1);
          var mx = top[0] + ca * dist, mz = top[2] + sa * dist, qx = -sa, qz = ca;
          WP.push(mx - qx * breit, yy - 0.08 * breit, mz - qz * breit, mx, yy + 0.03, mz, mx + qx * breit, yy - 0.08 * breit, mz + qz * breit);
          var gh = 0.75 + 0.3 * vrausch(j * 0.7 + w, n * 2), spitz = u > 0.8 ? (u - 0.8) * 2.5 : 0;
          var cr = (0.07 + 0.12 * spitz) * gh, cg = (0.2 + 0.03 * spitz) * gh, cb = 0.04 * gh;
          WC.push(cr, cg, cb, cr * 1.4 + 0.02, cg * 1.2, cb, cr, cg, cb);
        }
        for (j = 0; j < SEGW; j++) { var q0 = j * 3; WI.push(q0, q0 + 3, q0 + 1, q0 + 1, q0 + 3, q0 + 4, q0 + 1, q0 + 4, q0 + 2, q0 + 2, q0 + 4, q0 + 5); }
        var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new T.Float32BufferAttribute(WC, 3)); wg.setIndex(WI); wg.computeVertexNormals();
        wedel.push({ g: wg, m: null });
      }
      // Dattelbüschel unter der Krone
      for (var d = 0; d < 3; d++) {
        var da = zf() * 6.283;
        for (var e = 0; e < 7; e++) {
          var dg = new T.SphereGeometry(0.045 * s, 6, 4), dc = [];
          for (k = 0; k < dg.attributes.position.count; k++) dc.push(0.42, 0.16, 0.03);
          dg.setAttribute('color', new T.Float32BufferAttribute(dc, 3));
          dg.translate(top[0] + Math.cos(da) * (0.16 + 0.05 * (e % 3)) * s, top[1] - 0.15 * s - 0.06 * Math.floor(e / 3) * s, top[2] + Math.sin(da) * (0.16 + 0.05 * (e % 3)) * s + 0.03 * (e % 2));
          wedel.push({ g: dg, m: null });
        }
      }
      self.baumOrte.push({ x: top[0], z: top[2], y: top[1] - 0.4, r: 1.6 * s });
      self.hindernisse.push({ x: x, z: z, r: 0.24 * s });
    });
    var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
    var st = new T.Mesh(W.zusammen(staemme), rinde); st.castShadow = true; st.receiveShadow = true; szene.add(st);
    var blatt = W.durchsicht(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, side: T.DoubleSide }));
    var kr = new T.Mesh(W.zusammen(wedel), blatt); kr.castShadow = true; kr.receiveShadow = true; szene.add(kr);
    this.laub = [kr];
    if (this.saeulenOrte) this.baumOrte = this.baumOrte.concat(this.saeulenOrte);
  };

  /* ---------- Pflanzen: trockene Grasbüschel, Dornbüsche, Aloe-Rosetten, sattes Oasen-Gras und Schilf ---------- */
  Insel4.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, self = this, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color();
    function inHindernis(x, z, f) { for (var i = 0; i < H.length; i++) { var o = H[i]; if (Math.hypot(x - o.x, z - o.z) < o.r * (f || 0.9)) return true; } return false; }
    function ok(x, z, rand) {
      if (kueste(x, z) < (rand || 1.25) || wegAbst(x, z) < 0.65 || arenaAbst(x, z) < AR + 0.45 || zeltAbst(x, z) < 1.9) return false;
      if (pyrAbst(x, z) < PYR.halb + 0.25 || !self.platzFrei(x, z) || inHindernis(x, z)) return false;
      return true;
    }
    // trockenes Wüstengras: in Büscheln, wo der Sand fester ist
    var grasGeo = W.bueschel(9, 0.1, 0.3, 0.018, 4377, 0.85, 0.06, [0.12, 0.08, 0.035], [0.3, 0.32, 0.1]);
    var grasMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 0.3, 0.03);
    var go = [];
    for (var i = 0; i < 9000 && go.length < 900; i++) {
      var x = MX - 13 + zf() * 26, z = MZ - 13 + zf() * 26;
      if (!ok(x, z) || quellAbst(x, z) < QR + 2.6) continue;
      var d = glatt(0.55, 0.72, fbm(x * 0.5 + 17, z * 0.5, 3));
      if (zf() < d * 0.8) go.push([x, z]);
    }
    var gm = new T.InstancedMesh(grasGeo, grasMat, Math.max(1, go.length));
    go.forEach(function (p, i) { var gr = 0.8 + zf() * 0.7; E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.5), gr)); gm.setMatrixAt(i, M4); gm.setColorAt(i, c.setRGB(1 + zf() * 0.25, 0.95 + zf() * 0.1, 0.85)); });
    gm.receiveShadow = true; gm.computeBoundingSphere(); szene.add(gm);
    // sattes Gras an der Oase
    var oaseGeo = W.bueschel(11, 0.08, 0.24, 0.022, 4411, 0.08, 0.075, [0.05, 0.1, 0.02], [0.22, 0.42, 0.08]);
    var oaseMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.24, 0.035);
    var oo = [];
    for (i = 0; i < 4000 && oo.length < 700; i++) {
      var oa = zf() * 6.283, orr = QR + 0.25 + Math.sqrt(zf()) * 2.3, ox = QX + Math.cos(oa) * orr, oz = QZ + Math.sin(oa) * orr;
      if (!ok(ox, oz) || zf() > glatt(QR + 2.7, QR + 1.2, orr + (fbm(ox * 1.3 + 40, oz * 1.3, 2) - 0.5) * 0.9)) continue;
      oo.push([ox, oz]);
    }
    var om = new T.InstancedMesh(oaseGeo, oaseMat, Math.max(1, oo.length));
    oo.forEach(function (p, i) { var gr = 0.9 + zf() * 0.6; Q.setFromEuler(E.set((zf() - 0.5) * 0.2, zf() * 6.283, (zf() - 0.5) * 0.2)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr, gr)); om.setMatrixAt(i, M4); om.setColorAt(i, c.setRGB(0.9 + zf() * 0.2, 1, 0.9)); });
    om.receiveShadow = true; om.computeBoundingSphere(); szene.add(om);
    // Schilf am Wasserrand (nicht auf der Seite zum Weg, damit man ans Wasser kommt)
    var schilfGeo = W.bueschel(14, 0.45, 0.85, 0.02, 4423, 0.25, 0.05, [0.06, 0.1, 0.03], [0.2, 0.34, 0.09]);
    var schilfMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.85, 0.05);
    var so = [];
    for (i = 0; i < 60; i++) { var sa = i / 60 * 6.283 + zf() * 0.1; if (Math.abs(Math.atan2(Math.sin(sa + 1.3), Math.cos(sa + 1.3))) < 0.9) continue; if (zf() < 0.35) continue; so.push([QX + Math.cos(sa) * (QR + 0.05 + zf() * 0.3), QZ + Math.sin(sa) * (QR + 0.05 + zf() * 0.3)]); }
    var sm = new T.InstancedMesh(schilfGeo, schilfMat, Math.max(1, so.length));
    so.forEach(function (p, i) { var gr = 0.8 + zf() * 0.5; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.05, p[1]), Q, S.set(gr, gr, gr)); sm.setMatrixAt(i, M4); });
    sm.computeBoundingSphere(); szene.add(sm);
    // Wüstensträucher: dunkle, verzweigte Äste mit kleinen salbeigrünen Blattbüscheln (kein Klotz – man sieht durch)
    var bteile = [], bz2 = W.zufall(6161);
    for (var bi = 0; bi < 7; bi++) {
      var ba = bi / 7 * 6.283 + bz2() * 0.5, bn = 0.35 + bz2() * 0.4, bl = 0.2 + bz2() * 0.12;
      var ast = new T.CylinderGeometry(0.006, 0.014, bl, 5, 1), ac2 = []; ast.translate(0, bl / 2, 0);
      for (var j2 = 0; j2 < ast.attributes.position.count; j2++) ac2.push(0.1, 0.07, 0.04);
      ast.setAttribute('color', new T.Float32BufferAttribute(ac2, 3));
      var am4 = new T.Matrix4().compose(new T.Vector3(0, 0, 0), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(ba) * bn, 0, -Math.cos(ba) * bn)), new T.Vector3(1, 1, 1));
      bteile.push({ g: ast, m: am4 });
      var spitze = new T.Vector3(0, bl, 0).applyMatrix4(am4);
      var blb = new T.IcosahedronGeometry(0.06 + bz2() * 0.035, 1), bp = blb.attributes.position, bc = [];
      for (i = 0; i < bp.count; i++) { var bx = bp.getX(i), by = bp.getY(i), bz = bp.getZ(i), k = 1 + 0.35 * Math.sin(bx * 61 + bz * 43) * Math.sin(by * 53); bp.setXYZ(i, bx * k, by * k * 0.75, bz * k); var hl = (0.7 + 0.4 * glatt(-0.05, 0.06, by)) * (0.85 + 0.3 * bz2()); bc.push(0.17 * hl, 0.21 * hl, 0.1 * hl); }
      blb.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); blb.computeVertexNormals();
      bteile.push({ g: blb, m: new T.Matrix4().makeTranslation(spitze.x, spitze.y, spitze.z) });
    }
    var busch = W.zusammen(bteile);
    var bo = [];
    for (i = 0; i < 600 && bo.length < 46; i++) { var sx = MX - 12 + zf() * 24, sz = MZ - 12 + zf() * 24; if (ok(sx, sz, 1.6) && quellAbst(sx, sz) > QR + 2 && zf() < 0.4) bo.push([sx, sz]); }
    var bm = new T.InstancedMesh(busch, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'grob', 0.003, 0.7, 0.3), Math.max(1, bo.length));
    bo.forEach(function (p, i) { var gr = 0.7 + zf() * 0.8; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.03 * gr, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.4), gr)); bm.setMatrixAt(i, M4); });
    bm.castShadow = true; bm.receiveShadow = true; bm.computeBoundingSphere(); szene.add(bm);
    // Aloe-Rosetten: dicke, spitze, blaugrüne Blätter
    var aloe = [], az2 = W.zufall(5151);
    for (var n = 0; n < 11; n++) {
      var ag = new T.ConeGeometry(0.045, 0.42, 6, 3); ag.scale(1, 1, 0.45); ag.translate(0, 0.21, 0);
      var aa = n / 11 * 6.283 + az2() * 0.3, an = 0.45 + (n % 3) * 0.22 + az2() * 0.15, apa = ag.attributes.position, ac = [];
      for (var j = 0; j < apa.count; j++) { var ty = apa.getY(j) / 0.42; ac.push(0.1 + 0.12 * ty, 0.22 + 0.1 * ty, 0.16 + 0.06 * ty); }
      ag.setAttribute('color', new T.Float32BufferAttribute(ac, 3));
      aloe.push({ g: ag, m: new T.Matrix4().compose(new T.Vector3(Math.cos(aa) * 0.04, 0, Math.sin(aa) * 0.04), new T.Quaternion().setFromEuler(new T.Euler(Math.sin(aa) * an, 0, -Math.cos(aa) * an)), new T.Vector3(1, 1, 1)) });
    }
    var aGeo = W.zusammen(aloe); aGeo.computeVertexNormals();
    var ao = [];
    for (i = 0; i < 800 && ao.length < 24; i++) { var ax = MX - 11 + zf() * 22, azw = MZ - 11 + zf() * 22; if (ok(ax, azw, 1.5) && quellAbst(ax, azw) > QR + 1.5) ao.push([ax, azw]); }
    [[AX - 3.9, AZ - 2.2], [AX - 4.2, AZ + 2.0], [PYR.x + PYR.halb + 0.9, PYR.z + 2.6]].forEach(function (p) { if (ok(p[0], p[1], 1.3)) ao.push(p); });
    var am = new T.InstancedMesh(aGeo, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), 'grob', 0.002, 0.4, 0.2), Math.max(1, ao.length));
    ao.forEach(function (p, i) { var gr = 0.7 + zf() * 0.6; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.02, p[1]), Q, S.set(gr, gr, gr)); am.setMatrixAt(i, M4); });
    am.castShadow = true; am.computeBoundingSphere(); szene.add(am);
  };

  KK.Insel4 = Insel4;
  KK.INSELN_MEHR.push({ nr: 4, mx: MX, mz: MZ, kueste: kueste, bauen: function (szene, renderer, welt, vorige, opts) { return new Insel4(szene, renderer, welt, vorige, opts); } });
})();
/* Kettenkrach – Insel 5: Der Feuerberg.
   Vulkaninsel westlich der Wüsten-Oase (Steg von dort; ein zweiter, langer Steg kommt vom Steinbruch). Schwarzer Basalt mit
   Strick-Lava, graue Aschefelder, rostrote Erde, ein Strand aus schwarzem Sand. Im Nordwesten steht der Feuerberg halb im
   Meer: oben glüht und raucht der Krater, ein Lavastrom fließt die Flanke hinab in den Lavasee an seinem Fuß. Im Südwesten
   der Glutkessel – ein Ring aus Basaltsäulen, der Boden aus Sechsecken, zwischen denen die Glut heraufleuchtet: dort haust
   der Magmawurm (Endgegner). Im Nordosten eine dampfende Quelle mit bunten Sinterterrassen, im Südosten eine verlassene
   Schmiede mit glimmender Esse. Asche-Wichte, Glut-Werfer, Aschewölfe, ein Rudel Feuerfüchse; dazwischen verkohlte Bäume
   und leuchtend rote Feuerlilien.
   Meldet sich bei KK.INSELN_MEHR an; Bausteine aus kette-welt.js (KK.WELT) und kette-inselbau.js (KK.INSELBAU). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form der Insel ---------- */
  var MX = 20, MZ = 54;
  function randR(a) { return 12.3 + 0.7 * Math.sin(3 * a + 0.7) + 0.45 * Math.sin(5 * a + 2.1) + 0.3 * Math.sin(7 * a + 0.4); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var VX = 12.6, VZ = 45.6, VR = 5.2, VH = 6.4, TR = 0.2, CD = 0.95;    // Feuerberg: Mitte, Fußradius, Höhe, Kraterrand (Anteil), Kratertiefe
  var LX = 17.0, LZ = 50.6, LR = 1.3;                                  // Lavasee am Fuß des Berges
  var AX = 15.6, AZ = 60.2, AR = 3.3, TOR = 0.5, TORW = -0.954;         // Glutkessel des Magmawurms, Eingang nach Nordosten
  var QX = 27.0, QZ = 49.8, QR = 1.15;                                 // dampfende Quelle mit Sinterterrassen
  var SX = 27.6, SZ = 58.6, SDREH = -0.6;                              // alte Schmiede (offen nach Südwesten)
  var X0 = 5, Z0 = 39, GROESSE = 30;
  var WEG = [[31.0, 50.4], [28.6, 52.0], [25.4, 53.6], [22.2, 54.6], [19.4, 56.2], [17.9, 57.2]];
  var WEG2 = [[21.8, 42.8], [21.7, 45.6], [21.9, 48.6], [22.6, 51.6], [22.2, 54.6]];
  // Lavastrom: vom Kraterrand die Südost-Flanke hinab bis in den Lavasee ([x, z, t] – t = Abstand zur Bergmitte / Fußradius)
  var STROM = (function () {
    var p = [];
    for (var t = TR + 0.02; t <= 1.0001; t += 0.04) { var a = 0.85 + 0.1 * Math.sin(t * 9); p.push([VX + Math.cos(a) * VR * t, VZ + Math.sin(a) * VR * t, t]); }
    p.push([LX - Math.cos(0.85) * LR * 0.6, LZ - Math.sin(0.85) * LR * 0.6, 1.25]);
    return p;
  })();
  var PLAETZE = {
    asche: [[24.6, 46.4, 1020], [19.6, 47.4, 1080], [17.6, 53.6, 1140], [23.8, 50.2, 1200], [20.6, 51.2, 1290], [29.6, 53.6, 1380]],
    woelfe: [[31.0, 56.0, 1680], [24.6, 62.0, 1800], [20.4, 62.4, 1950], [10.8, 55.4, 2160], [27.2, 61.4, 2400]],
    werfer: [[25.2, 46.6, 1350], [12.4, 56.4, 2100]],
    rudel: [[23.2, 57.0, 1440], [24.2, 56.6, 1440], [22.8, 58.0, 1530], [24.0, 57.8, 1530]],
    wurm: [AX - 0.3, AZ + 0.3, 4050]
  };
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function linie(L, x, z) { var m = 1e9; for (var i = 0; i < L.length - 1; i++) m = Math.min(m, W.segAbst(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])); return m; }
  function wegAbst(x, z) { return Math.min(linie(WEG, x, z), linie(WEG2, x, z)); }
  function stromAbst(x, z) { return linie(STROM, x, z); }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }
  function seeAbst(x, z) { return Math.hypot(x - LX, z - LZ); }
  function vulkAbst(x, z) { return Math.hypot(x - VX, z - VZ); }
  function schmiedeAbst(x, z) { return Math.hypot(x - SX, z - SZ); }

  /* Feuerberg: Grate und Rinnen laufen vom Krater herab; oben eine Mulde (Krater), der Rand scharf */
  function rinne(a, t) { var r = 1 - Math.abs(Math.sin(a * 4.5 + 0.8 * Math.sin(t * 5) + 1.3)); return r * r; }   // 0 = Rinne, 1 = Grat
  function vulkH(rho, a) {
    var t = rho / VR, y;
    if (t < TR) { var c = t / TR; y = VH - CD * (1 - c * c * c); }
    else { var s = Math.min(1, (t - TR) / (1 - TR)); y = VH * Math.pow(1 - s, 1.45) * (1 + (0.32 * rinne(a, t) - 0.16) * s); }
    y += 0.14 * (fbm(Math.cos(a) * 3 * t + 5, Math.sin(a) * 3 * t, 3) - 0.5) * Math.min(1, t * 3);
    return y - (t > 0.97 ? (t - 0.97) * 40 : 0);
  }

  var NACHBARN = [];   // Küsten der Nachbarinseln: wo eine davon näher ist, weicht der Seegrund nach unten aus
  function grund(x, z) {
    var ek = kueste(x, z);
    if (ek < -1) for (var i = 0; i < NACHBARN.length; i++) { var nk = NACHBARN[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function grundEigen(x, z) {
    var h = 0.24 + 0.15 * Math.sin(x * 0.23 + 0.6) * Math.cos(z * 0.21 - 0.4) + 0.07 * Math.sin(x * 0.6 - z * 0.45) + 0.08 * (fbm(x * 0.45 + 3, z * 0.45, 2) - 0.5);
    h -= 0.05 * glatt(0.9, 0.2, wegAbst(x, z));                                                       // Weg festgetreten
    var ad = arenaAbst(x, z); h += (0.14 - h) * glatt(AR + 1.4, AR - 0.2, ad);                       // Kesselboden: eben
    var qd = quellAbst(x, z); h += (0.12 - h) * glatt(QR + 2.0, QR + 0.5, qd); h -= 0.45 * glatt(QR, QR * 0.4, qd);   // Quellbecken
    var sd = seeAbst(x, z); h += (0.08 - h) * glatt(LR + 1.2, LR + 0.3, sd); h -= 0.25 * glatt(LR + 0.1, LR * 0.5, sd); // Lavasee-Mulde
    h += (0.2 - h) * glatt(2.6, 1.8, schmiedeAbst(x, z));                                             // Schmiede steht eben
    h += 0.45 * glatt(VR + 1.4, VR * 0.8, vulkAbst(x, z));                                            // Geröll am Fuß des Berges
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.34 * u;
    return h;
  }

  function Insel5(szene, renderer, welt, vorige, opts) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    opts = opts || {};
    NACHBARN = [vorige.kueste].concat(opts.nachbar ? [opts.nachbar] : []);
    var self = this, zf = W.zufall(51120613);
    this.nr = 5; this.mx = MX; this.mz = MZ; this.R = 13.6; this.randR = randR;
    this.kueste = kueste; this.hindernisse = []; this.saeulenOrte = [];
    this.meiden = opts.meiden || function () { return false; };   // Platz für weitere Stege (Steinbruch, nächste Insel)
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX - 0.6, QZ + 2.2] };
    // Steg von der Wüsten-Oase: zuerst, damit Bäume, Felsen und Blumen seinen Platz frei lassen
    var hoeheBeide = function (x, z) { return vorige.kueste(x, z) > kueste(x, z) ? vorige.hoehe(x, z) : grund(x, z); };
    this.steg = new B.Steg(szene, zf, vorige, { mx: MX, mz: MZ, kueste: kueste }, hoeheBeide);
    var st = this.steg;
    Object.defineProperty(this, 'gesperrt', { get: function () { return st.gesperrt; } });
    this.platzFrei = function (x, z) { return !st.frisch(x, z) && !self.meiden(x, z); };
    this.baumOrte = [];
    this.boden(szene, renderer, zf);
    this.vulkan(szene, zf);
    this.kessel(szene, zf);
    this.quelleBauen(szene, zf);
    this.schmiede(szene, zf);
    this.dinge(szene, zf);
    this.baeumeBauen(szene, zf);
    this.pflanzen(szene, zf);
    this.baumOrte = this.baumOrte.concat(this.saeulenOrte);
    this.wahrzeichen = [{ art: 'vulkan', name: 'Monte de Fuego', x: VX, z: VZ }, { art: 'schmiede', name: 'Vieja Forja', x: SX, z: SZ }];
    // für die Karte
    this.info = { nr: 5, name: 'El Monte de Fuego', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.baumKarte, farbeBaum: '#1e1714',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'kessel', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'weg', punkte: WEG2 }, { art: 'steg', punkte: st.linie }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !st.gesperrt; } });
    // Stimmung: warmes, rauchiges Licht von oben, rötlicher Schein von unten; Treffer am Boden wirbeln Asche auf
    this.licht = { nebel: 0xbfa89a, oben: 0xffe2cc, unten: 0x7a3420 };
    this.bodenArt = { staub: 0x5a524c, splitter: 'asche' };
    // Spiel: Texte, Endgegner, Gegner (Grundstärke = Stärke auf Stufe 1)
    this.spiel = {
      titel: 'Isla 5: El Monte de Fuego', klein: 'Duendes de ceniza, lobos de ceniza, zorros de fuego muy rápidos – y en la caldera de brasas acecha el Gusano de Magma.',
      der: 'El Monte de Fuego', die: 'el Monte de Fuego', hin: 'al Monte de Fuego', hinB: 'al <b>Monte de Fuego</b>',
      boss: { art: 'magmawurm', p: PLAETZE.wurm, dreh: 2.52, helfer: 'aschewolf',
        texte: { schild: 'El Gusano de Magma', den: 'al <b>Gusano de Magma</b>', zum: 'el <b>Gusano de Magma</b>', der: 'El Gusano de Magma', wo: 'vive en la caldera de brasas, al pie del Monte de Fuego.', ort: 'Caldera de brasas', ikon: '🪱' } },
      top: 2400,
      gegner: [].concat(
        PLAETZE.asche.map(function (p) { return ['aschewicht', p]; }),
        PLAETZE.woelfe.map(function (p) { return ['aschewolf', p]; }),
        PLAETZE.werfer.map(function (p) { return ['glutwerfer', p]; }),
        PLAETZE.rudel.map(function (p) { return ['feuerfuchs', p]; }))
    };
  }
  Insel5.prototype.oeffnen = function (an) { this.steg.oeffnen(an); };
  Insel5.prototype.tick = function (dt) {   // Lava fließt langsam, Rauch steigt aus Krater und Kamin, die Quelle dampft
    if (this.lavaBild) this.lavaBild.offset.y -= dt * 0.035;
    if (this.rauchBerg) this.rauchBerg.tick(dt);
    if (this.rauchKamin) this.rauchKamin.tick(dt);
    if (this.dampf) this.dampf.tick(dt);
  };

  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    var vd = vulkAbst(x, z);
    if (vd < VR * 0.93 + r) return false;                                   // der Feuerberg
    if (seeAbst(x, z) < LR + 0.12 + r) return false;                         // Lavasee
    if (vd < VR + 1.3 && stromAbst(x, z) < 0.34 + r) return false;           // Lavastrom am Fuß
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.32) {   // Säulenring um den Glutkessel, Eingang im Nordosten
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - TORW), Math.cos(a - TORW));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  /* ---------- Bilder: fließende Lava (kachelbar), Glutschein, Rauch ---------- */
  var LAVA = null, GLUT_TEX = null, RAUCH_TEX = null;
  /* Lava: dunkle Krustenschollen treiben auf der Glut, dazwischen leuchtende Risse; wo es heißer ist, sind die Risse breit
     und gelb, die Schollen klein (Zellen-Muster, nahtlos kachelbar) */
  function lavaBild() {
    if (LAVA) return LAVA;
    var S = 256, c = document.createElement('canvas'); c.width = c.height = S; var g = c.getContext('2d'), bild = g.createImageData(S, S), d = bild.data;
    function per(u, v, f, ph) { return Math.sin(6.283 * (u * f + 0.18 * Math.sin(6.283 * (v * 2 + ph)))) * Math.sin(6.283 * (v * f + 0.2 * Math.sin(6.283 * (u * 3 + ph * 1.3)) + ph)); }
    var Z = 9, pk = [], zz = W.zufall(9091);
    for (var i = 0; i < Z * Z; i++) pk.push([(i % Z + 0.15 + zz() * 0.7) / Z * S, (Math.floor(i / Z) + 0.15 + zz() * 0.7) / Z * S, zz()]);
    for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
      var u = x / S, v = y / S, cx = Math.floor(x / S * Z), cy = Math.floor(y / S * Z), f1 = 1e9, f2 = 1e9, hz = 0;
      var wx = x + 5 * per(u, v, 3, 0.4), wy = y + 5 * per(v, u, 3, 1.2);   // Ränder der Schollen leicht gewellt
      for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
        var ix = cx + ox, iy = cy + oy, wxx = (ix + Z) % Z, wyy = (iy + Z) % Z, p = pk[wyy * Z + wxx];
        var px = p[0] + (ix - wxx) / Z * S, py = p[1] + (iy - wyy) / Z * S, dd = Math.hypot(wx - px, wy - py);
        if (dd < f1) { f2 = f1; f1 = dd; hz = p[2]; } else if (dd < f2) f2 = dd;
      }
      var kante = (f2 - f1) * 0.5, heiss = 0.5 + 0.32 * per(u, v, 1, 0.3) + 0.18 * per(u, v, 2, 2.1);
      // flüssige Glut: orangerot mit gelben Schlieren, die in Fließrichtung gezogen sind
      var schliere = 0.5 + 0.3 * per(u * 2, v, 3, 0.9) + 0.2 * per(u * 3, v * 2, 5, 2.6);
      var fluess = mix([0.8, 0.1, 0.008], [1.0, 0.66, 0.16], glatt(0.4, 0.85, schliere) * (0.5 + 0.5 * glatt(0.4, 0.8, heiss)));
      // erkaltende Schollen nur, wo es kühler ist; je kühler, desto größer
      var kuehl = glatt(0.62, 0.3, heiss) * (0.55 + 0.45 * hz), rand = 2.5 + 9 * (1 - kuehl);
      var scholle = glatt(rand, rand + 2.5, kante) * glatt(0.05, 0.25, kuehl);
      var kr = 0.05 + 0.04 * hz + 0.02 * per(u * 3, v * 3, 4, hz * 6);
      var f = mix(fluess, [kr * 2.0, kr * 0.75, kr * 0.5], scholle);
      f = mix(f, [0.55, 0.07, 0.01], glatt(rand + 4, rand + 2.5, kante) * scholle * 0.5);   // Schollenrand glüht dunkelrot
      var o = (y * S + x) * 4;
      d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
    }
    g.putImageData(bild, 0, 0);
    LAVA = new T.CanvasTexture(c); LAVA.colorSpace = T.SRGBColorSpace; LAVA.wrapS = LAVA.wrapT = T.RepeatWrapping; LAVA.anisotropy = 4;
    return LAVA;
  }
  function glutTex() {
    if (GLUT_TEX) return GLUT_TEX;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,140,50,0.9)'); v.addColorStop(0.4, 'rgba(255,80,10,0.35)'); v.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    GLUT_TEX = new T.CanvasTexture(c); GLUT_TEX.colorSpace = T.SRGBColorSpace; return GLUT_TEX;
  }
  /* Rauch: weiche graue Wolken steigen langsam auf, treiben mit dem Wind nach Osten und vergehen */
  function rauchBauen(szene, x, y, z, gr, anz, hoch, dauer, farbe, dicht) {
    if (!RAUCH_TEX) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, 'rgba(255,255,255,0.8)'); v.addColorStop(0.55, 'rgba(255,255,255,0.3)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
      RAUCH_TEX = new T.CanvasTexture(c);
    }
    var wolken = [];
    for (var i = 0; i < anz; i++) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: RAUCH_TEX, color: farbe, transparent: true, depthWrite: false, opacity: 0 }));
      sp.userData = { t: i / anz * dauer, a: i * 2.4 }; szene.add(sp); wolken.push(sp);
    }
    return {
      tick: function (dt) {
        wolken.forEach(function (sp) {
          var u = sp.userData; u.t = (u.t + dt) % dauer; var f = u.t / dauer;
          sp.position.set(x + f * hoch * 0.35 + 0.15 * gr * Math.sin(f * 5 + u.a), y + f * hoch, z + 0.15 * gr * Math.cos(f * 4 + u.a));
          var s = gr * (0.5 + 1.7 * f); sp.scale.set(s, s, s);
          sp.material.opacity = dicht * Math.sin(Math.PI * Math.min(1, f * 1.3)) * (1 - 0.4 * f);
        });
      }
    };
  }
  function farbeMal(mesh, f) {   // vorhandene Eckfarben tönen (Felsen kommen grau aus felsenBauen)
    var c = mesh.geometry.attributes.color; if (!c) return;
    for (var i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * f[0]), Math.min(1, c.getY(i) * f[1]), Math.min(1, c.getZ(i) * f[2]));
    c.needsUpdate = true;
  }
  /* Sechseck-Gitter (Basaltsäulen von oben): Abstand zur nächsten Fuge und Kennung der Zelle */
  function hexZelle(lx, lz, s) {
    var h = Math.sqrt(3) * s, i0 = Math.round(lx / (1.5 * s)), best = 1e9, zweit = 1e9, id = 0;
    for (var i = i0 - 1; i <= i0 + 1; i++) {
      var off = (i & 1) ? 0.5 : 0, j0 = Math.round(lz / h - off);
      for (var j = j0 - 1; j <= j0 + 1; j++) {
        var cx = i * 1.5 * s, cz = (j + off) * h, dd = Math.hypot(lx - cx, lz - cz);
        if (dd < best) { zweit = best; best = dd; id = i * 131 + j * 17; } else if (dd < zweit) zweit = dd;
      }
    }
    return { fuge: (zweit - best) * 0.5, id: id };
  }

  /* ---------- Boden: schwarzer Basalt mit Strick-Lava, Aschefelder, rostrote Erde, Weg aus festgetretener Asche,
     Sechseck-Boden im Glutkessel, Sinterterrassen an der Quelle, Strand aus schwarzem Sand. Dazu ein zweites Bild nur mit
     der Glut (Fugen im Kessel, Schein am Lavasee, glühende Erdspalten) – das leuchtet von selbst, auch nachts ---------- */
  Insel5.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data;
    var BASALT = [0.058, 0.04, 0.032], BASALT2 = [0.095, 0.064, 0.048], STRICK = [0.14, 0.1, 0.078], ASCHE = [0.1, 0.092, 0.086], ASCHE2 = [0.145, 0.132, 0.12];
    var ROST = [0.2, 0.07, 0.03], ROST2 = [0.3, 0.115, 0.045], WEGF = [0.16, 0.142, 0.126], MOOS = [0.05, 0.11, 0.025], MOOS2 = [0.13, 0.22, 0.05];
    var SAND = [0.03, 0.03, 0.034], NASS = [0.016, 0.016, 0.02], FLACH = [0.08, 0.26, 0.3], TIEF = [0.03, 0.1, 0.14];
    var SINTER = [[0.03, 0.16, 0.36], [0.08, 0.42, 0.45], [0.6, 0.52, 0.12], [0.62, 0.3, 0.05], [0.38, 0.13, 0.05]];   // von innen nach außen: tiefblau, türkis, gelb, orange, rostrot
    var KESSEL = [0.05, 0.045, 0.043], KESSEL2 = [0.095, 0.086, 0.08], FUGE = [0.01, 0.008, 0.008], KRUSTE = [0.03, 0.022, 0.02];
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.8) f = TIEF;
        else {
          var n1 = fbm(x * 0.24, z * 0.24, 3), n2 = fbm(x * 1.2 + 40, z * 1.2, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(BASALT, BASALT2, n2 * 0.8);
          // Strick-Lava: gewellte Wülste quer zur Fließrichtung (vom Berg weg), nur in den Lavafeldern
          var vd = vulkAbst(x, z), feld = glatt(0.5, 0.62, fbm(x * 0.3 + 11, z * 0.3 - 4, 3));
          var strick = Math.sin(vd * 21 + n1 * 9 + n2 * 4 + 1.5 * Math.sin(Math.atan2(z - VZ, x - VX) * 6));
          f = mix(f, strick > 0 ? STRICK : [0.035, 0.026, 0.022], feld * 0.28 * glatt(0.35, 0.65, n2) * Math.pow(Math.abs(strick), 0.8));
          var asche = glatt(0.64, 0.8, fbm(x * 0.35 + 70, z * 0.35, 3));                                         // graue Aschefelder
          f = mix(f, mix(ASCHE, ASCHE2, n3 * 0.6 + n2 * 0.4), asche * 0.8);
          var rost = glatt(0.6, 0.74, fbm(x * 0.5 - 30, z * 0.5 + 60, 3));                                      // rostrote Erde
          f = mix(f, mix(ROST, ROST2, n2 * 0.7 + n3 * 0.3), rost * 0.8);
          f = mix(f, [f[0] * 1.2, f[1] * 1.17, f[2] * 1.15], n3 * 0.5);
          f = mix(f, mix(ASCHE, BASALT2, n3), glatt(VR + 1.4, VR * 0.9, vd) * 0.55);                              // Geröll am Fuß des Berges
          var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.35;
          if (wr < 1.0) f = mix(f, mix(WEGF, ASCHE, n3 * 0.3), glatt(1.0, 0.5, wr) * (0.75 + 0.2 * n3));
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.7) {                                                                                     // Glutkessel: Sechsecke, Fugen dunkel
            var hz = hexZelle(x - AX, z - AZ, 0.42), hz2 = W.hash2(hz.id + 500, 77);
            var hf = mix(KESSEL, KESSEL2, hz2 * 0.8 + n3 * 0.2);
            hf = mix(hf, FUGE, glatt(0.045, 0.012, hz.fuge));
            f = mix(f, hf, glatt(AR + 0.7, AR - 0.1, ad));
          }
          var qd = quellAbst(x, z);
          if (qd < QR + 2.6) {                                                                                     // Quelle: Moos, dann Sinterterrassen in Ringen
            var qr = qd + (n2 - 0.5) * 0.5 + (n1 - 0.5) * 0.4;
            f = mix(f, mix(MOOS, MOOS2, n2 * 0.7 + n3 * 0.3), glatt(QR + 2.6, QR + 1.8, qr) * glatt(QR + 0.9, QR + 1.5, qr) * 0.85);
            var si = Math.max(0, Math.min(3.999, (qr - QR * 0.55) / 0.42)), s0 = Math.floor(si), sf = si - s0;
            var sinter = mix(SINTER[s0], SINTER[s0 + 1], glatt(0.2, 0.8, sf));
            sinter = mix(sinter, [sinter[0] * 1.25, sinter[1] * 1.25, sinter[2] * 1.2], Math.max(0, Math.sin(qr * 26)) * 0.35);   // feine Terrassenkanten
            f = mix(f, sinter, glatt(QR + 1.25, QR + 0.85, qr));
          }
          var sd = seeAbst(x, z);
          if (sd < LR + 1.0) f = mix(f, mix(KRUSTE, BASALT, n3 * 0.5), glatt(LR + 1.0, LR + 0.15, sd));             // verkrusteter Rand am Lavasee
          var sch = schmiedeAbst(x, z); if (sch < 2.6) f = mix(f, mix(WEGF, BASALT, n3 * 0.5), glatt(2.6, 1.7, sch) * 0.6);
          if (k < 2.0) {
            f = mix(f, mix(SAND, BASALT, n3 * 0.25), glatt(1.9, 0.6, k + (n1 - 0.5) * 0.5) * 0.9);                  // Strand aus schwarzem Sand
            f = mix(f, NASS, glatt(0.9, 0.3, k) * 0.7);
            f = mix(f, mix(FLACH, TIEF, glatt(-0.2, -2.6, k)), glatt(0.25, -0.35, k));
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: helle Bimssteinchen auf der Asche, Obsidian-Splitter, Glitzern im schwarzen Sand
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    var i2;
    for (i2 = 0; i2 < 2200; i2++) {
      var kx = X0 + zf() * GROESSE, kz = Z0 + zf() * GROESSE, kk = kueste(kx, kz);
      if (kk < 0.8 || arenaAbst(kx, kz) < AR + 0.4 || quellAbst(kx, kz) < QR + 1.3 || seeAbst(kx, kz) < LR + 0.2) continue;
      var kp = wp(kx, kz), r2 = 1.0 + zf() * 2.6, wahl = zf();
      g2.globalAlpha = 0.45; g2.fillStyle = '#060404'; g2.beginPath(); g2.ellipse(kp[0] + 0.8, kp[1] + 1.0, r2 * 1.1, r2 * 0.8, 0, 0, 7); g2.fill();
      g2.globalAlpha = 0.85; g2.fillStyle = wahl < 0.5 ? ['#8a8580', '#6e6a66', '#a29c94'][i2 % 3] : (wahl < 0.8 ? ['#5a2a14', '#7a3a1a'][i2 % 2] : '#101014');
      g2.beginPath(); g2.ellipse(kp[0], kp[1], r2, r2 * 0.72, zf() * 3, 0, 7); g2.fill();
      if (wahl >= 0.8) { g2.globalAlpha = 0.8; g2.fillStyle = '#c8d0e0'; g2.fillRect(kp[0] - r2 * 0.4, kp[1] - r2 * 0.3, Math.max(1, r2 * 0.4), 1); }   // Obsidian glänzt
    }
    for (i2 = 0; i2 < 900; i2++) {   // Glitzern im schwarzen Sand
      var sx = X0 + zf() * GROESSE, sz = Z0 + zf() * GROESSE, sk = kueste(sx, sz); if (!(sk > 0.25 && sk < 1.8)) continue;
      var sq = wp(sx, sz); g2.globalAlpha = 0.5 + zf() * 0.4; g2.fillStyle = zf() < 0.5 ? '#9aa4b4' : '#5a6070'; g2.fillRect(sq[0], sq[1], 1.5, 1.5);
    }
    g2.globalAlpha = 1;
    // Glut-Bild (512 px): Fugen im Kessel, Schein am Lavasee und am Strom, glühende Erdspalten
    var GN = 512, gc = document.createElement('canvas'); gc.width = gc.height = GN; var gg = gc.getContext('2d');
    gg.fillStyle = '#000'; gg.fillRect(0, 0, GN, GN);
    function gp(x, z) { return [(x - X0) / GROESSE * GN, (z - Z0) / GROESSE * GN]; }
    var gi = gg.getImageData(0, 0, GN, GN), gd = gi.data;
    for (var yy = 0; yy < GN; yy++) for (var xx = 0; xx < GN; xx++) {
      var wx = X0 + (xx + 0.5) / GN * GROESSE, wz = Z0 + (yy + 0.5) / GN * GROESSE, ad2 = arenaAbst(wx, wz), sd2 = seeAbst(wx, wz), gl = 0;
      if (ad2 < AR + 0.2) {   // in manchen Fugen des Kessels steigt die Glut herauf
        var h2 = hexZelle(wx - AX, wz - AZ, 0.42);
        gl = 0.75 * glatt(0.03, 0.0, h2.fuge) * glatt(0.56, 0.7, fbm((wx - AX) * 0.8, (wz - AZ) * 0.8 + 9, 2)) * glatt(AR + 0.2, AR - 0.4, ad2);
      }
      if (sd2 < LR + 1.1) gl = Math.max(gl, 0.75 * Math.pow(glatt(LR + 1.1, LR - 0.1, sd2), 1.6));   // der Lavasee wirft Schein auf den Boden
      if (vulkAbst(wx, wz) < VR + 1.3) gl = Math.max(gl, 0.7 * Math.pow(glatt(0.9, 0.1, stromAbst(wx, wz)), 1.5));
      if (gl > 0.002) { var go = (yy * GN + xx) * 4; gd[go] = 255 * gl; gd[go + 1] = 95 * gl * gl + 20 * gl; gd[go + 2] = 12 * gl; }
    }
    gg.putImageData(gi, 0, 0);
    // glühende Erdspalten quer durch die Ebene (im Grundbild dunkel, im Glut-Bild orange)
    [[23.0, 47.4, 0.4], [28.2, 55.4, 2.2], [12.0, 53.4, -0.5], [19.4, 58.8, 1.2], [25.6, 59.8, 2.8]].forEach(function (sp0) {
      var x = sp0[0], z = sp0[1], w = sp0[2], pts = [[x, z]];
      for (var s = 0; s < 9; s++) { w += (zf() - 0.5) * 0.9; x += Math.cos(w) * 0.42; z += Math.sin(w) * 0.42; if (kueste(x, z) < 1.2 || arenaAbst(x, z) < AR + 0.6 || quellAbst(x, z) < QR + 1.2 || wegAbst(x, z) < 0.6) break; pts.push([x, z]); }
      if (pts.length < 3) return;
      g2.save(); g2.strokeStyle = 'rgba(14,6,4,0.95)'; g2.lineWidth = 7; g2.lineCap = 'round'; g2.lineJoin = 'round'; g2.beginPath();
      pts.forEach(function (p, i) { var q = wp(p[0], p[1]); if (i) g2.lineTo(q[0], q[1]); else g2.moveTo(q[0], q[1]); }); g2.stroke();
      g2.strokeStyle = 'rgba(230,90,20,0.9)'; g2.lineWidth = 2; g2.stroke(); g2.restore();
      gg.save(); gg.strokeStyle = 'rgb(255,110,25)'; gg.lineWidth = 1.6; gg.shadowColor = 'rgb(255,70,0)'; gg.shadowBlur = 5; gg.lineCap = 'round'; gg.lineJoin = 'round'; gg.beginPath();
      pts.forEach(function (p, i) { var q = gp(p[0], p[1]); if (i) gg.lineTo(q[0], q[1]); else gg.moveTo(q[0], q[1]); }); gg.stroke(); gg.restore();
    });
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund, 0.5);
    var glutT = new T.CanvasTexture(gc); glutT.colorSpace = T.SRGBColorSpace;
    var bm = this.bodenMesh.children[0] && this.bodenMesh.children[0].material;
    if (bm) { bm.emissiveMap = glutT; bm.emissive = new T.Color(1, 1, 1); bm.emissiveIntensity = 1.35; bm.needsUpdate = true; }
  };

  /* ---------- Feuerberg: Kegel mit Rinnen und Graten, oben rostrot verfärbt, Schwefelgelb am Kraterrand, unten Asche;
     im Krater brodelt Lava, ein Strom fließt die Südost-Flanke hinab in den Lavasee; aus dem Krater steigt Rauch ---------- */
  Insel5.prototype.vulkan = function (szene, zf) {
    var RINGE = 44, SEG = 128, P = [], U2 = [], I = [], C = [], j, k, i;
    for (j = 0; j <= RINGE; j++) {
      var t = 1.08 * j / RINGE, rho = VR * t;
      for (k = 0; k <= SEG; k++) {
        var a = k / SEG * 6.283, y = j === 0 ? VH - CD : vulkH(rho, a);
        P.push(VX + Math.cos(a) * rho, Math.max(y, -1.6), VZ + Math.sin(a) * rho); U2.push(k / SEG, j / RINGE);
      }
    }
    for (j = 0; j < RINGE; j++) for (k = 0; k < SEG; k++) {
      var a0 = j * (SEG + 1) + k, a1 = a0 + 1, b0 = a0 + SEG + 1, b1 = b0 + 1;
      I.push(a0, a1, b0, a1, b1, b0);
    }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U2, 2)); g.setIndex(I); g.computeVertexNormals();
    var pa = g.attributes.position;
    for (i = 0; i < pa.count; i++) {
      var px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i), rr = Math.hypot(px - VX, pz - VZ) / VR, aa = Math.atan2(pz - VZ, px - VX);
      var fels = 0.022 + 0.03 * fbm(px * 0.9 + 3, pz * 0.9 + py * 0.6, 3), streif = 0.75 + 0.25 * Math.sin(py * 7 + vrausch(px * 2, pz * 2) * 3);
      var c = [fels * streif * 1.15, fels * streif, fels * streif * 0.88];
      c = mix(c, [0.15, 0.05, 0.02], glatt(0.78, 0.25, rr) * glatt(0.32, 0.6, fbm(px * 0.7 + 20, pz * 0.7 + py, 2)) * 0.85);       // rostrot verfärbt oben
      c = mix(c, [0.085, 0.078, 0.072], (1 - rinne(aa, rr)) * glatt(0.35, 0.6, rr) * glatt(0.42, 0.62, fbm(px * 1.1, pz * 1.1 + 7, 2)) * 0.7);   // Asche in den Rinnen
      c = mix(c, [0.07, 0.06, 0.055], glatt(0.82, 1.0, rr) * 0.6);                                                                  // unten wie der Boden ringsum
      if (rr < TR * 1.08) c = mix([0.12, 0.04, 0.02], [0.42, 0.33, 0.05], glatt(0.55, 0.75, fbm(px * 2 + 9, pz * 2, 2)) * glatt(TR * 0.5, TR * 1.05, rr));   // im Krater dunkelrot, am Rand Schwefelgelb
      if (py < 0.05) c = [c[0] * 0.6, c[1] * 0.6, c[2] * 0.65];
      C.push(c[0], c[1], c[2]);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    // Glut am Berg (leuchtet von selbst): unten im Krater, links und rechts vom Strom, ein paar glühende Risse am Hang
    var ec = document.createElement('canvas'); ec.width = 512; ec.height = 128; var eg = ec.getContext('2d');
    eg.fillStyle = '#000'; eg.fillRect(0, 0, 512, 128);
    function ex(a) { return (((a / 6.283) % 1) + 1) % 1 * 512; } function ey(tt) { return tt / 1.08 * 128; }
    var kg = eg.createLinearGradient(0, 0, 0, ey(TR) + 2); kg.addColorStop(0, 'rgb(255,150,50)'); kg.addColorStop(0.75, 'rgb(170,45,6)'); kg.addColorStop(1, 'rgb(0,0,0)'); eg.fillStyle = kg; eg.fillRect(0, 0, 512, ey(TR) + 2);
    eg.save(); eg.strokeStyle = 'rgb(255,110,20)'; eg.lineWidth = 7; eg.shadowColor = 'rgb(255,80,10)'; eg.shadowBlur = 12; eg.lineCap = 'round'; eg.beginPath();
    STROM.forEach(function (p, n) { if (p[2] > 1.02) return; var X = ex(Math.atan2(p[1] - VZ, p[0] - VX)), Y = ey(p[2]); if (n) eg.lineTo(X, Y); else eg.moveTo(X, Y); }); eg.stroke(); eg.restore();
    for (i = 0; i < 7; i++) {
      var ra = zf() * 6.283, rt = 0.3 + zf() * 0.5;
      eg.save(); eg.strokeStyle = 'rgb(255,90,15)'; eg.lineWidth = 1.5; eg.shadowColor = 'rgb(255,60,0)'; eg.shadowBlur = 5; eg.beginPath(); eg.moveTo(ex(ra), ey(rt));
      for (var s = 0; s < 6; s++) { ra += (zf() - 0.5) * 0.08; rt += 0.035 + zf() * 0.03; eg.lineTo(ex(ra), ey(rt)); }
      eg.stroke(); eg.restore();
    }
    var et = new T.CanvasTexture(ec); et.colorSpace = T.SRGBColorSpace;
    var mat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, emissive: 0xffffff, emissiveMap: et, emissiveIntensity: 1.2 }), 'grob', 0.006, 0.25, 0.2));
    this.baumOrte.push({ x: VX + 1.6, z: VZ + 1.8, y: 2.2, r: 2.6 });   // steht Grollo hinter dem Berg, wird er um ihn herum durchsichtig
    var berg = new T.Mesh(g, mat); berg.castShadow = true; berg.receiveShadow = true; szene.add(berg);
    // Lava: im Krater, als Strom die Flanke hinab, im See am Fuß – ein Bild für alles, es fließt langsam (tick)
    var lava = lavaBild(); this.lavaBild = lava;
    var lavaM = new T.MeshBasicMaterial({ map: lava, side: T.DoubleSide });
    var kr = new T.Mesh(new T.CircleGeometry(VR * TR * 0.78, 32), lavaM); kr.rotation.x = -Math.PI / 2; kr.position.set(VX, VH - CD + 0.12, VZ); szene.add(kr);
    var RP = [], RU = [], RI = [], len = 0;
    for (i = 0; i < STROM.length; i++) {
      var p = STROM[i], q0 = STROM[Math.max(0, i - 1)], q1 = STROM[Math.min(STROM.length - 1, i + 1)];
      var tx = q1[0] - q0[0], tz = q1[1] - q0[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
      if (i) len += Math.hypot(p[0] - STROM[i - 1][0], p[1] - STROM[i - 1][1]);
      var wd = 0.2 + 0.24 * Math.min(1, p[2]);
      for (var sg = -1; sg <= 1; sg += 2) {
        var x = p[0] + nx * wd * sg, z = p[1] + nz * wd * sg;
        RP.push(x, Math.max(vulkH(Math.hypot(x - VX, z - VZ), Math.atan2(z - VZ, x - VX)), grund(x, z)) + 0.08, z); RU.push(sg < 0 ? 0 : 1, len / 1.2);
      }
    }
    for (i = 0; i < STROM.length - 1; i++) { var b = i * 2; RI.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
    var rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(RP, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(RU, 2)); rg.setIndex(RI); rg.computeVertexNormals();
    var strom = new T.Mesh(rg, lavaM); strom.renderOrder = 1; szene.add(strom);
    var seeG = new T.CircleGeometry(LR + 0.06, 40), spa = seeG.attributes.position, suv = seeG.attributes.uv;
    for (i = 1; i < spa.count; i++) { var sx = spa.getX(i), sy = spa.getY(i), sa = Math.atan2(sy, sx), sk = 1 + 0.07 * Math.sin(sa * 3 + 1) + 0.04 * Math.sin(sa * 5); spa.setXY(i, sx * sk, sy * sk); }
    for (i = 0; i < suv.count; i++) suv.setXY(i, suv.getX(i) * 2.2, suv.getY(i) * 2.2);
    var see = new T.Mesh(seeG, lavaM); see.rotation.x = -Math.PI / 2; see.position.set(LX, -0.02, LZ); szene.add(see);
    // Schein über dem Krater und Rauch
    var schein = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.75 }));
    schein.position.set(VX, VH + 0.5, VZ); schein.scale.set(4.6, 3.2, 1); szene.add(schein);
    this.rauchBerg = rauchBauen(szene, VX - 0.3, VH + 0.9, VZ - 0.6, 1.6, 9, 6, 10, 0x5e5650, 0.38);
  };

  /* ---------- Glutkessel: Ring aus sechseckigen Basaltsäulen (Eingang im Nordosten). Zur Kamera hin niedrig, hinten hoch –
     so sieht man immer in den Kessel hinein. Außen stehen kürzere Säulen dicht an dicht. ---------- */
  Insel5.prototype.kessel = function (szene, zf) {
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), self = this;
    function saeule(x, z, rr, h) {
      var g = new T.CylinderGeometry(rr, rr * 1.05, h, 6, 1), pa = g.attributes.position, col = [];
      for (var i = 0; i < pa.count; i++) {
        var y = pa.getY(i), oben = y > h / 2 - 0.001;
        if (oben) pa.setY(i, y + (vrausch(pa.getX(i) * 9 + x * 3, pa.getZ(i) * 9 + z * 3) - 0.5) * 0.1);   // Oberseite leicht schief
        var hl = 0.03 + 0.03 * vrausch(x * 7 + i * 0.3, z * 7 + y * 2), staub = glatt(0.3, 0.0, y + h / 2) * 0.5;
        var c = oben ? [0.08, 0.072, 0.066] : [hl * 1.08, hl, hl * 0.92];
        c = mix(c, [0.1, 0.092, 0.086], staub);
        col.push(c[0], c[1], c[2]);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      M4.compose(P.set(x, grund(x, z) - 0.12 + h / 2, z), Q.setFromEuler(E.set((zf() - 0.5) * 0.06, zf() * 6.283, (zf() - 0.5) * 0.06)), S); teile.push({ g: g, m: M4.clone() });
    }
    var nL = 20, bogen = 2 * Math.PI - 2 * TOR;
    for (var i = 0; i < nL; i++) {
      var a = TORW + TOR + bogen * (i + 0.5) / nL, tor = i === 0 || i === nL - 1;
      var hoch = tor ? 2.3 : (0.42 + 1.9 * glatt(0.35, -0.6, Math.sin(a))) * (0.8 + zf() * 0.4);   // Math.sin(a) > 0: Seite zur Kamera
      var rad = AR + (zf() - 0.5) * 0.12, x = AX + Math.cos(a) * rad, z = AZ + Math.sin(a) * rad;
      saeule(x, z, 0.27 + zf() * 0.06, hoch);
      var a2 = a + (zf() - 0.5) * 0.12, rad2 = AR + 0.42 + zf() * 0.15;
      saeule(AX + Math.cos(a2) * rad2, AZ + Math.sin(a2) * rad2, 0.24 + zf() * 0.06, hoch * (0.55 + zf() * 0.35));
      if (hoch > 1.3) self.saeulenOrte.push({ x: x, z: z, y: hoch * 0.6, r: 0.55 });
    }
    var mat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, flatShading: true }), 'grob', 0.003, 0.4, 0.25));
    var m = new T.Mesh(W.zusammen(teile), mat); m.castShadow = true; m.receiveShadow = true; szene.add(m);
  };

  /* ---------- Quelle: tiefblaues, dampfendes Becken, ringsum bunte Sinterterrassen (im Boden), kleine Steine am Rand ---------- */
  Insel5.prototype.quelleBauen = function (szene, zf) {
    var wm = new T.MeshStandardMaterial({ color: 0x1e88a8, roughness: 0.05, metalness: 0.1, envMapIntensity: 1.3, transparent: true, opacity: 0.84, emissive: 0x06303c, emissiveIntensity: 0.4 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 g = vec2( sin( vKkQ.x * 7.0 + uZeit * 0.9 ), cos( vKkQ.y * 8.0 + uZeit * 1.1 ) ) * 0.03;',
        '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-quelle5'; };
    var wg = new T.CircleGeometry(QR + 0.06, 44), wpa = wg.attributes.position;
    for (var i = 1; i < wpa.count; i++) { var wx = wpa.getX(i), wy = wpa.getY(i), wa = Math.atan2(wy, wx), wk = 1 + 0.06 * Math.sin(wa * 3 + 2) + 0.04 * Math.sin(wa * 5); wpa.setXY(i, wx * wk, wy * wk); }
    var wasser = new T.Mesh(wg, wm); wasser.rotation.x = -Math.PI / 2; wasser.position.set(QX, 0.0, QZ); szene.add(wasser);
    this.hindernisse.push({ x: QX, z: QZ, r: QR + 0.05 });
    var orte = [];
    for (i = 0; i < 9; i++) { var qa = i / 9 * 6.283 + zf() * 0.3; if (Math.abs(Math.atan2(Math.sin(qa - 1.83), Math.cos(qa - 1.83))) < 0.6 || !this.platzFrei(QX + Math.cos(qa) * (QR + 0.16), QZ + Math.sin(qa) * (QR + 0.16))) continue; orte.push([QX + Math.cos(qa) * (QR + 0.16), QZ + Math.sin(qa) * (QR + 0.16), 0.12 + zf() * 0.08, i * 3.1]); }   // Seite zum Ruheplatz bleibt frei
    var steine = W.felsenBauen(szene, zf, orte, grund, kueste, this.hindernisse, [0.5, 0.42, 0.12], 0.8);
    farbeMal(steine, [1.2, 1.1, 0.95]);
    this.dampf = B.dampfBauen(szene, QX, grund(QX, QZ) + 0.05, QZ, QR);
  };

  /* ---------- Alte Schmiede: Bruchsteinmauern (vorn offen), Pultdach aus Schiefer auf Holzpfosten, gemauerte Esse mit
     glimmender Kohle, Kamin mit Rauch; davor Amboss auf dem Hackklotz, Wasserfass, Hammer ---------- */
  var STEIN_BILD = null;
  function steinBild() {
    if (STEIN_BILD) return STEIN_BILD;
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'), z2 = W.zufall(4242);
    g.fillStyle = '#2a2624'; g.fillRect(0, 0, 256, 256);
    for (var n = 0; n < 150; n++) {
      var x = z2() * 256, y = z2() * 256, rx = 12 + z2() * 16, ry = 8 + z2() * 9, hl = 0.75 + z2() * 0.5;
      for (var ox = -256; ox <= 256; ox += 256) for (var oy = -256; oy <= 256; oy += 256) {
        var gr = g.createRadialGradient(x + ox - rx * 0.3, y + oy - ry * 0.4, 1, x + ox, y + oy, rx);
        gr.addColorStop(0, 'rgb(' + Math.round(120 * hl) + ',' + Math.round(112 * hl) + ',' + Math.round(104 * hl) + ')'); gr.addColorStop(1, 'rgb(' + Math.round(62 * hl) + ',' + Math.round(56 * hl) + ',' + Math.round(52 * hl) + ')');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x + ox, y + oy, rx, ry, (z2() - 0.5) * 0.4, 0, 7); g.fill();
      }
    }
    g.fillStyle = 'rgba(20,14,10,0.35)'; for (n = 0; n < 400; n++) g.fillRect(z2() * 256, z2() * 256, 2, 2);   // Ruß
    STEIN_BILD = new T.CanvasTexture(c); STEIN_BILD.colorSpace = T.SRGBColorSpace; STEIN_BILD.wrapS = STEIN_BILD.wrapT = T.RepeatWrapping; STEIN_BILD.anisotropy = 4;
    return STEIN_BILD;
  }
  Insel5.prototype.schmiede = function (szene, zf) {
    var g = new T.Group(); g.position.set(SX, grund(SX, SZ) - 0.02, SZ); g.rotation.y = SDREH; szene.add(g);
    var BR = 1.1, TF = 0.85, WH = 1.25;
    function wand(b, h, t, x, y, z) {
      var geo = new T.BoxGeometry(b, h, t), uv = geo.attributes.uv, pa = geo.attributes.position, na = geo.attributes.normal;
      for (var i = 0; i < uv.count; i++) {   // Bild-Koordinaten in Metern (Steine überall gleich groß)
        var px = pa.getX(i), py = pa.getY(i), pz = pa.getZ(i);
        if (Math.abs(na.getX(i)) > 0.5) uv.setXY(i, pz / 1.2, py / 1.2); else if (Math.abs(na.getY(i)) > 0.5) uv.setXY(i, px / 1.2, pz / 1.2); else uv.setXY(i, px / 1.2, py / 1.2);
      }
      var m = new T.Mesh(geo, stein); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    }
    var stein = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ map: steinBild(), roughness: 0.92 }), 'grob', 0.004, 0.4, 0.25));
    wand(BR * 2 + 0.22, WH + 0.4, 0.24, 0, (WH + 0.4) / 2, -TF);   // Rückwand bis unters Dach
    wand(0.24, WH, TF * 2, -BR, WH / 2, 0);
    wand(0.24, WH * 0.75, TF * 1.3, BR, WH * 0.375, -TF * 0.35);   // rechte Wand halb eingefallen
    // Pultdach aus Schiefer: hinten hoch, vorn tiefer, auf zwei Holzpfosten
    var holz = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x5a3c22, roughness: 0.9 }), 'holz', 0.003, 0.5, 0.3));
    var schiefer = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x2c2e34, roughness: 0.7, metalness: 0.05 }), 'grob', 0.003, 0.6, 0.3));
    var dach = new T.Mesh(new T.BoxGeometry(BR * 2 + 0.5, 0.09, TF * 2 + 0.6), schiefer); dach.position.set(0, WH + 0.2, 0.08); dach.rotation.x = 0.24; dach.castShadow = true; dach.receiveShadow = true; g.add(dach);
    [-1, 1].forEach(function (s) { var po = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, WH - 0.05, 8), holz); po.position.set(s * (BR - 0.05), (WH - 0.05) / 2, TF + 0.15); po.castShadow = true; g.add(po); });
    // Esse mit glimmender Kohle und Kamin
    var esse = new T.Mesh(new T.BoxGeometry(0.85, 0.62, 0.62), stein); esse.position.set(-0.45, 0.31, -TF + 0.42); esse.castShadow = true; g.add(esse);
    var kohleM = new T.MeshStandardMaterial({ color: 0x1a0602, emissive: 0xff5a10, emissiveIntensity: 1.8, roughness: 0.8 });
    for (var i = 0; i < 12; i++) { var ko = new T.Mesh(new T.DodecahedronGeometry(0.045 + zf() * 0.03, 0), kohleM); ko.position.set(-0.45 + (zf() - 0.5) * 0.55, 0.64, -TF + 0.42 + (zf() - 0.5) * 0.4); ko.rotation.set(zf() * 3, zf() * 3, 0); g.add(ko); }
    var kamin = new T.Mesh(new T.BoxGeometry(0.46, 2.4, 0.46), stein); kamin.position.set(-0.55, 0.62 + 1.2, -TF + 0.2); kamin.castShadow = true; g.add(kamin);
    var glut = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55 })); glut.position.set(-0.45, 0.85, -TF + 0.42); glut.scale.set(1.3, 0.9, 1); g.add(glut);
    // Amboss auf dem Hackklotz, Hammer daneben, Wasserfass
    var eisen = KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3c3c40, metalness: 0.85, roughness: 0.38 }), 'eisen', 0.002, 0.5, 0.4);
    var ax = 0.55, az = TF + 0.75;
    var klotz = new T.Mesh(new T.CylinderGeometry(0.21, 0.25, 0.42, 12), holz); klotz.position.set(ax, 0.21, az); klotz.castShadow = true; g.add(klotz);
    var fuss = new T.Mesh(new T.BoxGeometry(0.3, 0.1, 0.2), eisen); fuss.position.set(ax, 0.47, az); g.add(fuss);
    var hals = new T.Mesh(new T.BoxGeometry(0.16, 0.1, 0.12), eisen); hals.position.set(ax, 0.56, az); g.add(hals);
    var bahn = new T.Mesh(new T.BoxGeometry(0.42, 0.11, 0.17), eisen); bahn.position.set(ax, 0.66, az); bahn.castShadow = true; g.add(bahn);
    var horn = new T.Mesh(new T.ConeGeometry(0.075, 0.24, 10), eisen); horn.rotation.z = -Math.PI / 2; horn.position.set(ax + 0.33, 0.67, az); horn.castShadow = true; g.add(horn);
    var stiel = new T.Mesh(new T.CylinderGeometry(0.014, 0.016, 0.34, 6), holz); stiel.position.set(ax - 0.05, 0.75, az + 0.02); stiel.rotation.set(0.0, 0.3, 1.25); g.add(stiel);
    var kopfH = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.12), eisen); kopfH.position.set(ax - 0.2, 0.72, az + 0.06); kopfH.rotation.y = 0.3; g.add(kopfH);
    var fass = new T.Mesh(new T.CylinderGeometry(0.2, 0.18, 0.46, 14), holz); fass.position.set(BR + 0.45, 0.23, TF * 0.1); fass.castShadow = true; g.add(fass);
    var wasserF = new T.Mesh(new T.CircleGeometry(0.18, 14), new T.MeshStandardMaterial({ color: 0x0e2630, roughness: 0.1, metalness: 0.2 })); wasserF.rotation.x = -Math.PI / 2; wasserF.position.set(BR + 0.45, 0.44, TF * 0.1); g.add(wasserF);
    [0.08, 0.38].forEach(function (y) { var band = new T.Mesh(new T.TorusGeometry(0.195, 0.012, 6, 20), eisen); band.rotation.x = Math.PI / 2; band.position.set(BR + 0.45, y, TF * 0.1); g.add(band); });
    // Hindernisse und Durchsicht in Weltkoordinaten
    var c = Math.cos(SDREH), s = Math.sin(SDREH);
    function welt(lx, lz) { return [SX + lx * c + lz * s, SZ - lx * s + lz * c]; }
    var mitte = welt(0, -0.1), amb = welt(ax, az), fs = welt(BR + 0.45, TF * 0.1), km = welt(-0.55, -TF + 0.2);
    this.hindernisse.push({ x: mitte[0], z: mitte[1], r: 1.3 }, { x: amb[0], z: amb[1], r: 0.32 }, { x: fs[0], z: fs[1], r: 0.24 });
    this.baumOrte.push({ x: SX, z: SZ, y: 1.3, r: 1.7 });
    this.rauchKamin = rauchBauen(szene, km[0], grund(SX, SZ) + 3.1, km[1], 0.45, 6, 2.4, 4.5, 0x8a8480, 0.4);
  };

  /* ---------- Felsen aus dunklem Basalt am Ufer und in der Ebene, dazu schwarz glänzende Obsidian-Brocken ---------- */
  Insel5.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, self = this, orte = [], i;
    function ok(x, z, abst) { return self.platzFrei(x, z) && vulkAbst(x, z) > VR + 0.4 && arenaAbst(x, z) > AR + 1.0 && schmiedeAbst(x, z) > 2.4 && quellAbst(x, z) > QR + 1.6 && seeAbst(x, z) > LR + 0.8 && wegAbst(x, z) > (abst || 1.0); }
    for (i = 0; i < 44; i++) {
      var fa = zf() * 6.283, kk = 0.2 + zf() * 1.4, R = randR(fa) - kk, fx = MX + Math.cos(fa) * R, fz = MZ + Math.sin(fa) * R;
      if (!ok(fx, fz, 0.8)) continue; orte.push([fx, fz, 0.16 + zf() * 0.32, i * 7.3]);
    }
    [[24.8, 55.8, 0.3], [30.6, 52.8, 0.34], [18.4, 53.4, 0.26], [26.0, 60.2, 0.28], [21.6, 60.6, 0.22]].forEach(function (o) { if (kueste(o[0], o[1]) > 1.3 && ok(o[0], o[1], 1.2)) orte.push(o); });
    var felsen = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.09, 0.085, 0.08], 0.42);
    farbeMal(felsen, [1.05, 0.98, 0.94]);
    // Obsidian: schwarzes Vulkanglas, kantig und spiegelnd (am Fuß des Berges und am Kessel)
    var obs = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    for (i = 0; i < 400 && obs.length < 16; i++) {
      var oa = zf() * 6.283, nahB = zf() < 0.6, od = nahB ? VR + 0.5 + zf() * 1.6 : AR + 1.1 + zf() * 1.4, ox = (nahB ? VX : AX) + Math.cos(oa) * od, oz = (nahB ? VZ : AZ) + Math.sin(oa) * od;
      if (kueste(ox, oz) < 1.2 || !self.platzFrei(ox, oz) || wegAbst(ox, oz) < 1.0 || seeAbst(ox, oz) < LR + 0.6 || stromAbst(ox, oz) < 0.9) continue;
      if (obs.some(function (q) { return Math.hypot(q.x - ox, q.z - oz) < 1.0; })) continue;
      var gr = 0.12 + zf() * 0.16, og = new T.DodecahedronGeometry(1, 0);
      M4.compose(P.set(ox, grund(ox, oz) + gr * 0.3, oz), Q.setFromEuler(E.set(zf() * 3, zf() * 3, zf() * 3)), S.set(gr * (0.8 + zf() * 0.6), gr * (1 + zf() * 0.8), gr * (0.7 + zf() * 0.5)));
      obs.push({ g: og, m: M4.clone(), x: ox, z: oz });
      if (gr > 0.2) H.push({ x: ox, z: oz, r: gr * 0.9 });
    }
    if (obs.length) {
      var om = new T.Mesh(W.zusammen(obs), new T.MeshPhysicalMaterial({ color: 0x0e0c12, roughness: 0.08, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, flatShading: true }));
      om.castShadow = true; om.receiveShadow = true; szene.add(om);
    }
  };

  /* ---------- Verkohlte Bäume: schwarze, kahle Stämme mit ein paar Ästen (Feuer hat sie erwischt, sie stehen noch) ---------- */
  Insel5.prototype.baeumeBauen = function (szene, zf) {
    var self = this, orte = [], heime = [].concat(PLAETZE.asche, PLAETZE.woelfe, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.wurm]), i;
    function ok(x, z) {
      if (wegAbst(x, z) < 1.5 || arenaAbst(x, z) < AR + 1.5 || vulkAbst(x, z) < VR + 0.7 || seeAbst(x, z) < LR + 1.3 || quellAbst(x, z) < QR + 2.0 || schmiedeAbst(x, z) < 2.8 || !self.platzFrei(x, z)) return false;
      if (Math.hypot(x - QX + 0.6, z - QZ - 2.2) < 1.8) return false;
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.8; })) return false;
      if (!frei(self, x, z, 0.3)) return false;
      return !orte.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 3.2; });
    }
    for (i = 0; i < 1500 && orte.length < 10; i++) {
      var a = zf() * 6.283, rr = randR(a) - 1.8 - zf() * (zf() < 0.4 ? 6 : 2.2), x = MX + Math.cos(a) * rr, z = MZ + Math.sin(a) * rr;
      if (kueste(x, z) > 1.6 && ok(x, z)) orte.push([x, z, 0.8 + zf() * 0.45]);
    }
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3();
    function zweig(x0, y0, z0, dx, dy, dz, len, r0, dunkel) {   // Zylinder von (x0,y0,z0) in Richtung (dx,dy,dz)
      var g = new T.CylinderGeometry(r0 * 0.35, r0, len, 6, 2); g.translate(0, len / 2, 0);
      var col = [], n = g.attributes.position.count; for (var k = 0; k < n; k++) { var hl = dunkel * (0.8 + 0.4 * zf()); col.push(hl * 1.15, hl, hl * 0.9); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      Q.setFromUnitVectors(up, dir.set(dx, dy, dz).normalize()); M4.compose(P.set(x0, y0, z0), Q, S); teile.push({ g: g, m: M4.clone() });
    }
    orte.forEach(function (o) {
      var x = o[0], z = o[1], s = o[2], y0 = grund(x, z) - 0.05, H = (1.7 + zf() * 0.9) * s, la = zf() * 6.283, lean = 0.12 + zf() * 0.15;
      var tx = Math.cos(la) * lean, tz = Math.sin(la) * lean;
      zweig(x, y0, z, tx, 1, tz, H, 0.13 * s, 0.035);
      var na = 3 + Math.floor(zf() * 3);
      for (var k = 0; k < na; k++) {
        var hh = 0.45 + zf() * 0.45, ba = zf() * 6.283, bl = (0.35 + zf() * 0.45) * s * (1.2 - hh * 0.6), auf = 0.55 + zf() * 0.6;
        var bx = x + tx * H * hh, by = y0 + H * hh, bz = z + tz * H * hh;
        zweig(bx, by, bz, Math.cos(ba), auf, Math.sin(ba), bl, 0.045 * s, 0.03);
        var ex = bx + Math.cos(ba) * bl * 0.8 / Math.hypot(1, auf), ey = by + auf * bl * 0.8 / Math.hypot(1, auf), ez = bz + Math.sin(ba) * bl * 0.8 / Math.hypot(1, auf);
        zweig(ex, ey, ez, Math.cos(ba + 0.7), auf + 0.3, Math.sin(ba + 0.7), bl * 0.45, 0.02 * s, 0.03);
      }
      self.baumOrte.push({ x: x, z: z, y: y0 + H * 0.6, r: 1.0 * s });
      self.hindernisse.push({ x: x, z: z, r: 0.18 * s });
    });
    this.baumKarte = orte.map(function (o) { return [o[0], o[1], 0.75 * o[2]]; });
    if (!teile.length) return;
    var mat = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
    var m = new T.Mesh(W.zusammen(teile), mat); m.castShadow = true; m.receiveShadow = true; szene.add(m);
  };

  /* ---------- Pflanzen: leuchtend rote Feuerlilien (an der Quelle viele, sonst vereinzelt), Farn an der Quelle,
     trockene Grasbüschel in der Asche ---------- */
  Insel5.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, self = this, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), i;
    function inHindernis(x, z) { for (var k = 0; k < H.length; k++) { var o = H[k]; if (Math.hypot(x - o.x, z - o.z) < o.r * 0.9 + 0.1) return true; } return false; }
    function ok(x, z, rand) {
      if (kueste(x, z) < (rand || 1.3) || wegAbst(x, z) < 0.6 || arenaAbst(x, z) < AR + 0.5 || vulkAbst(x, z) < VR + 0.2 || seeAbst(x, z) < LR + 0.7 || schmiedeAbst(x, z) < 2.0) return false;
      if (stromAbst(x, z) < 0.7 || !self.platzFrei(x, z) || inHindernis(x, z)) return false;
      return true;
    }
    // Feuerlilien: je Büschel drei Blüten mit sechs Blütenblättern (innen gelb, außen tiefrot) auf grünen Stielen
    var lt = [], lz = W.zufall(7171);
    function farbe(g, f) { var col = [], pa = g.attributes.position; for (var k = 0; k < pa.count; k++) { var c = f(pa.getY(k)); col.push(c[0], c[1], c[2]); } g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return g; }
    for (var b = 0; b < 3; b++) {
      var ba = b / 3 * 6.283 + lz(), bd = 0.05 + lz() * 0.04, bh = 0.26 + lz() * 0.14, bx = Math.cos(ba) * bd, bz = Math.sin(ba) * bd;
      var stg = farbe(new T.CylinderGeometry(0.006, 0.008, bh, 4), function () { return [0.05, 0.13, 0.03]; }); stg.translate(bx, bh / 2, bz); lt.push({ g: stg, m: null });
      for (var k = 0; k < 6; k++) {
        var pg = new T.ConeGeometry(0.022, 0.09, 4); pg.translate(0, 0.045, 0);
        farbe(pg, function (y) { var t = Math.max(0, Math.min(1, y / 0.09)); return mix([1.0, 0.62, 0.06], [0.7, 0.04, 0.02], t); });
        pg.rotateZ(1.0); pg.rotateY(k / 6 * 6.283 + ba); pg.translate(bx, bh, bz); lt.push({ g: pg, m: null });
      }
      for (var l = 0; l < 2; l++) {
        var lg = farbe(new T.ConeGeometry(0.012, 0.22, 3), function (y) { var t = (y + 0.11) / 0.22; return [0.04 + 0.05 * t, 0.1 + 0.12 * t, 0.02]; });
        lg.translate(0, 0.11, 0); lg.rotateZ(0.5); lg.rotateY(ba + l * 3.1 + 0.8); lg.translate(bx * 0.5, 0, bz * 0.5); lt.push({ g: lg, m: null });
      }
    }
    var lilieGeo = W.zusammen(lt);
    var lo = [];
    for (i = 0; i < 4000 && lo.length < 80; i++) {
      var nahQ = zf() < 0.3, la = zf() * 6.283, lr = nahQ ? QR + 0.6 + Math.sqrt(zf()) * 1.9 : 0, lx = nahQ ? QX + Math.cos(la) * lr : MX - 12 + zf() * 24, lzz = nahQ ? QZ + Math.sin(la) * lr : MZ - 12 + zf() * 24;
      if (!ok(lx, lzz)) continue;
      if (!nahQ && zf() > glatt(0.5, 0.7, fbm(lx * 0.4 + 31, lzz * 0.4, 3)) * 0.5) continue;   // sonst nur in kleinen Gruppen
      lo.push([lx, lzz]);
    }
    var lm = new T.InstancedMesh(lilieGeo, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, side: T.DoubleSide }), 0.35, 0.03), Math.max(1, lo.length));
    lo.forEach(function (p, n) { var gr = 0.85 + zf() * 0.5; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr, gr)); lm.setMatrixAt(n, M4); });
    lm.castShadow = true; lm.computeBoundingSphere(); szene.add(lm);
    // Farn an der Quelle
    var farnGeo = W.bueschel(12, 0.14, 0.3, 0.03, 5571, 0.05, 0.08, [0.03, 0.06, 0.015], [0.12, 0.3, 0.05]);
    var farnMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.28, 0.03);
    var fo = [];
    for (i = 0; i < 3000 && fo.length < 150; i++) {
      var fa = zf() * 6.283, fr = QR + 0.5 + Math.sqrt(zf()) * 2.2, fx = QX + Math.cos(fa) * fr, fz = QZ + Math.sin(fa) * fr;
      if (!ok(fx, fz) || Math.hypot(fx - QX + 0.6, fz - QZ - 2.2) < 1.0 || zf() > glatt(QR + 2.8, QR + 1.2, fr)) continue;
      fo.push([fx, fz]);
    }
    var fm = new T.InstancedMesh(farnGeo, farnMat, Math.max(1, fo.length));
    fo.forEach(function (p, n) { var gr = 0.8 + zf() * 0.6; Q.setFromEuler(E.set((zf() - 0.5) * 0.2, zf() * 6.283, (zf() - 0.5) * 0.2)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr, gr)); fm.setMatrixAt(n, M4); });
    fm.receiveShadow = true; fm.computeBoundingSphere(); szene.add(fm);
    // trockene Grasbüschel in der Asche
    var grasGeo = W.bueschel(8, 0.1, 0.24, 0.016, 5591, 0.9, 0.05, [0.07, 0.055, 0.03], [0.28, 0.26, 0.12]);
    var grasMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 0.24, 0.03);
    var go = [];
    for (i = 0; i < 6000 && go.length < 420; i++) {
      var gx = MX - 13 + zf() * 26, gz = MZ - 13 + zf() * 26;
      if (!ok(gx, gz) || quellAbst(gx, gz) < QR + 2.4) continue;
      if (zf() < glatt(0.5, 0.68, fbm(gx * 0.5 + 17, gz * 0.5, 3)) * 0.7) go.push([gx, gz]);
    }
    var gm = new T.InstancedMesh(grasGeo, grasMat, Math.max(1, go.length)), c = new T.Color();
    go.forEach(function (p, n) { var gr = 0.8 + zf() * 0.6; Q.setFromEuler(E.set((zf() - 0.5) * 0.25, zf() * 6.283, (zf() - 0.5) * 0.25)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.8 + zf() * 0.4), gr)); gm.setMatrixAt(n, M4); gm.setColorAt(n, c.setRGB(0.9 + zf() * 0.2, 0.85 + zf() * 0.1, 0.8)); });
    gm.receiveShadow = true; gm.computeBoundingSphere(); szene.add(gm);
  };

  KK.Insel5 = Insel5;
  (KK.INSELN_MEHR = KK.INSELN_MEHR || []).push({ nr: 5, mx: MX, mz: MZ, kueste: kueste, bauen: function (szene, renderer, welt, vorige, opts) { return new Insel5(szene, renderer, welt, vorige, opts); } });
})();
/* Kettenkrach – Insel 6: Das Nebelmoor.
   Moorinsel südlich vom Feuerberg (Steg von dort). Dunkler Torfboden, leuchtend grüne und rote Torfmoos-Polster, dazwischen
   schwarze Moortümpel mit Seerosen und Entengrütze, Schilf mit Rohrkolben, weißes Wollgras. Ein Bohlenweg aus Holz führt
   vom Steg quer durchs Moor. Im Westen steht die Hexenhütte auf Stelzen über einem Tümpel (grün leuchtendes Fenster,
   Laterne, Rauch aus dem schiefen Kamin), im Nordosten eine klare Quelle zwischen bemoosten Steinen. Im Südosten die
   Krötenlichtung: ein Ring aus Schilfbulten und morschen Baumstümpfen – dort hockt der Krötenkönig (Endgegner).
   Moorbäume mit Moosbärten, tote Bäume, Totholz, leuchtende Pilze; über den Tümpeln liegt Nebel, Irrlichter glimmen.
   Moorwichte, Schlammwerfer, Moorkeiler, ein Trupp Moorkröten.
   Meldet sich bei KK.INSELN_MEHR an; Bausteine aus kette-welt.js (KK.WELT) und kette-inselbau.js (KK.INSELBAU). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form der Insel ---------- */
  var MX = 30.5, MZ = 82;
  function randR(a) { return 12.4 + 0.5 * Math.sin(3 * a + 0.9) + 0.35 * Math.sin(5 * a + 2.4) + 0.2 * Math.sin(9 * a + 1.1); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var X0 = MX - 15, Z0 = MZ - 15, GROESSE = 30;
  var TY = 0.05;                                                  // Wasserspiegel der Tümpel
  // Tümpel: [x, z, Radius, Form] – nicht kreisrund; der erste liegt unter der Hexenhütte
  var TUEMPEL = [[23.1, 82.6, 1.5, 0.3], [26.6, 89.0, 1.2, 1.7], [37.6, 80.6, 1.4, 2.9], [25.0, 76.6, 0.9, 4.1], [39.0, 86.0, 0.85, 5.3], [32.6, 72.8, 0.7, 0.9]];
  var HX = 23.1, HZ = 82.6;                                       // Hexenhütte (über Tümpel 0), Leiter nach Osten
  var AX = 33.0, AZ = 87.0, AR = 3.3, TOR = 0.5, TORW = -2.034;   // Krötenlichtung, Eingang nach Nordwesten
  var QX = 34.6, QZ = 75.2, QR = 0.95;                            // klare Quelle
  var WEG = [[27.2, 73.4], [28.0, 76.0], [29.4, 78.8], [30.0, 81.6], [30.6, 83.2], [31.5, 84.1]];
  var WEG2 = [[30.0, 81.6], [27.8, 81.8], [25.7, 82.4]];
  var WEG3 = [[29.4, 78.8], [31.4, 77.2], [33.4, 76.2]];
  var PLAETZE = {
    wichte: [[27.4, 79.2, 3060], [33.4, 79.8, 3240], [28.6, 85.6, 3420], [32.0, 76.8, 3600], [23.8, 86.4, 3870], [38.2, 84.0, 4140]],
    keiler: [[31.2, 74.6, 5040], [22.0, 78.6, 5400], [30.0, 90.6, 5850], [40.6, 80.4, 6300], [21.6, 85.6, 7200]],
    werfer: [[36.2, 83.0, 4050], [25.2, 79.8, 6300]],
    rudel: [[37.4, 76.0, 4320], [38.4, 76.4, 4320], [37.6, 77.0, 4590], [38.6, 77.4, 4590]],
    koenig: [AX + 0.2, AZ + 0.3, 12150]
  };
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function linie(L, x, z) { var m = 1e9; for (var i = 0; i < L.length - 1; i++) m = Math.min(m, W.segAbst(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])); return m; }
  function wegAbst(x, z) { return Math.min(linie(WEG, x, z), linie(WEG2, x, z), linie(WEG3, x, z)); }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }
  function tRand(t, a) { return t[2] * (1 + 0.14 * Math.sin(3 * a + t[3] * 2) + 0.07 * Math.sin(5 * a + t[3] * 3.1)); }
  function tAbst(t, x, z) { var dx = x - t[0], dz = z - t[1]; return Math.hypot(dx, dz) - tRand(t, Math.atan2(dz, dx)); }   // < 0: im Wasser
  function tuempelAbst(x, z) { var m = 1e9; for (var i = 0; i < TUEMPEL.length; i++) { var t = TUEMPEL[i]; if (Math.abs(x - t[0]) > t[2] * 1.3 + 3 || Math.abs(z - t[1]) > t[2] * 1.3 + 3) continue; m = Math.min(m, tAbst(t, x, z)); } return m; }

  var NACHBARN = [];   // Küsten der Nachbarinseln: wo eine davon näher ist, weicht der Seegrund nach unten aus
  function grund(x, z) {
    var ek = kueste(x, z);
    if (ek < -1) for (var i = 0; i < NACHBARN.length; i++) { var nk = NACHBARN[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function grundEigen(x, z) {
    var h = 0.2 + 0.08 * Math.sin(x * 0.27 + 0.3) * Math.cos(z * 0.23 - 0.7) + 0.05 * Math.sin(x * 0.7 - z * 0.5) + 0.07 * (fbm(x * 0.5 + 7, z * 0.5, 2) - 0.5);
    h += 0.06 * glatt(0.55, 0.8, fbm(x * 1.4 + 2, z * 1.4 - 5, 2));                                    // Moosbulten
    h -= 0.04 * glatt(0.9, 0.2, wegAbst(x, z));                                                       // Bohlenweg liegt in einer Rinne
    var ad = arenaAbst(x, z); h += (0.15 - h) * glatt(AR + 1.4, AR - 0.2, ad);                       // Lichtung: eben
    var qd = quellAbst(x, z); h += (0.14 - h) * glatt(QR + 1.8, QR + 0.5, qd); h -= 0.42 * glatt(QR, QR * 0.4, qd);   // Quellbecken
    var td = tuempelAbst(x, z); if (td < 0.8) h -= (h + 0.24) * glatt(0.6, -0.7, td);               // Tümpel: Mulden bis unter den Wasserspiegel
    var u = glatt(1.8, -1.7, kueste(x, z)); h = h * (1 - u) - 1.34 * u;
    return h;
  }
  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    if (tuempelAbst(x, z) < 0.12 + r) return false;                    // Moortümpel
    if (quellAbst(x, z) < QR + 0.05 + r) return false;                 // Quelle
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.3) {   // Ring aus Bulten und Stümpfen um die Lichtung, Eingang im Nordwesten
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - TORW), Math.cos(a - TORW));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  function Insel6(szene, renderer, welt, vorige, opts) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    opts = opts || {};
    NACHBARN = [vorige.kueste].concat(opts.nachbar ? [opts.nachbar] : []);
    var self = this, zf = W.zufall(61120613);
    this.nr = 6; this.mx = MX; this.mz = MZ; this.R = 13.4; this.randR = randR;
    this.kueste = kueste; this.hindernisse = [];
    this.meiden = opts.meiden || function () { return false; };   // Platz für weitere Stege (nächste Insel)
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.tuempelBei = function (x, z) { return Math.abs(x - MX) < 15 && Math.abs(z - MZ) < 15 && (tuempelAbst(x, z) < 0.5 || quellAbst(x, z) < QR + 0.4); };   // Kröten springen darüber hinweg
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX - 0.6, QZ + 2.0] };
    // Steg vom Feuerberg: zuerst, damit Bäume, Steine und Schilf seinen Platz frei lassen
    var hoeheBeide = function (x, z) { return vorige.kueste(x, z) > kueste(x, z) ? vorige.hoehe(x, z) : grund(x, z); };
    this.steg = new B.Steg(szene, zf, vorige, { mx: MX, mz: MZ, kueste: kueste }, hoeheBeide);
    var st = this.steg;
    Object.defineProperty(this, 'gesperrt', { get: function () { return st.gesperrt; } });
    this.platzFrei = function (x, z) { return !st.frisch(x, z) && !self.meiden(x, z); };
    this.baumOrte = [];
    this.boden(szene, renderer, zf);
    this.tuempelBauen(szene, zf);
    this.huette(szene, zf);
    this.quelleBauen(szene, zf);
    this.lichtung(szene, zf);
    this.bohlenweg(szene, zf);
    this.dinge(szene, zf);
    this.baeumeBauen(szene, zf);
    this.pflanzen(szene, zf);
    this.stimmung(szene, zf);
    this.wahrzeichen = [{ art: 'stelzenhuette', name: 'Cabaña de la bruja', x: HX, z: HZ }];
    // für die Karte
    this.info = { nr: 6, name: 'El Pantano Brumoso', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.baumKarte, farbeBaum: '#22361a',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'lichtung', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'weg', punkte: WEG2 }, { art: 'weg', punkte: WEG3 }, { art: 'steg', punkte: st.linie }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !st.gesperrt; } });
    // Stimmung: grünlich-grauer Dunst, weiches Licht von oben, moosgrüner Schein von unten; Treffer am Boden werfen Torf auf
    this.licht = { nebel: 0x9aac96, oben: 0xdde8cf, unten: 0x3a4a2a };
    this.bodenArt = { staub: 0x3e3424, splitter: 'erde' };
    // Spiel: Texte, Endgegner, Gegner (Grundstärke = Stärke auf Stufe 1)
    this.spiel = {
      titel: 'Isla 6: El Pantano Brumoso', klein: 'Duendes del pantano, lanzabarro, jabalíes salvajes, una pandilla de sapos – y en el claro se sienta el Rey Sapo.',
      der: 'El Pantano Brumoso', die: 'el Pantano Brumoso', hin: 'al Pantano Brumoso', hinB: 'al <b>Pantano Brumoso</b>',
      boss: { art: 'kroetenkoenig', p: PLAETZE.koenig, dreh: -2.67, helfer: 'moorkeiler',
        texte: { schild: 'El Rey Sapo', den: 'al <b>Rey Sapo</b>', zum: 'el <b>Rey Sapo</b>', der: 'El Rey Sapo', wo: 'se sienta en el Claro de los Sapos, al sur del pantano.', ort: 'Claro de los Sapos', ikon: '🐸' } },
      top: 7200,
      gegner: [].concat(
        PLAETZE.wichte.map(function (p) { return ['moorwicht', p]; }),
        PLAETZE.keiler.map(function (p) { return ['moorkeiler', p]; }),
        PLAETZE.werfer.map(function (p) { return ['schlammwerfer', p]; }),
        PLAETZE.rudel.map(function (p) { return ['moorkroete', p]; }))
    };
  }
  Insel6.prototype.oeffnen = function (an) { this.steg.oeffnen(an); };
  Insel6.prototype.tick = function (dt) {   // Nebel treibt ganz langsam, Irrlichter glimmen auf und ab, Rauch aus dem Kamin
    var t = (this.zeit = (this.zeit || 0) + dt);
    if (this.nebel) this.nebel.forEach(function (n) { var u = n.userData; n.position.x = u.x + 0.5 * Math.sin(t * 0.05 + u.p); n.position.z = u.z + 0.35 * Math.cos(t * 0.04 + u.p); });
    if (this.irr) this.irr.forEach(function (s) { var u = s.userData, f = 0.55 + 0.45 * Math.sin(t * 0.9 + u.p); s.material.opacity = 0.35 + 0.55 * f; s.position.y = u.y + 0.08 * Math.sin(t * 0.6 + u.p * 2); s.scale.setScalar(u.gr * (0.85 + 0.25 * f)); });
    if (this.rauch) this.rauch.tick(dt);
  };

  /* ---------- Boden: dunkler Torf, Torfmoos-Polster (leuchtend grün und rostrot), nasse schwarze Stellen, Schlamm unter dem
     Bohlenweg, die Lichtung zertrampelt mit Pfützen, bemooste Ufer an den Tümpeln, ein Strand aus grauem Schlick ---------- */
  Insel6.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data;
    var TORF = [0.068, 0.048, 0.027], TORF2 = [0.11, 0.078, 0.042], MOOS = [0.11, 0.19, 0.03], MOOS2 = [0.22, 0.31, 0.06], ROT = [0.22, 0.065, 0.035], ROT2 = [0.3, 0.12, 0.05];
    var GRAS = [0.11, 0.14, 0.045], GRAS2 = [0.2, 0.2, 0.08], NASS = [0.03, 0.028, 0.016], SCHLICK = [0.085, 0.064, 0.04];
    var LICHT = [0.085, 0.066, 0.04], SAND = [0.12, 0.105, 0.075], FLACH = [0.06, 0.15, 0.12], TIEF = [0.03, 0.08, 0.08], GRUND = [0.016, 0.02, 0.01];
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.8) f = TIEF;
        else {
          var n1 = fbm(x * 0.24, z * 0.24, 3), n2 = fbm(x * 1.2 + 40, z * 1.2, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(TORF, TORF2, n2 * 0.8);
          var moos = glatt(0.42, 0.6, fbm(x * 0.42 + 11, z * 0.42 - 4, 3));                                  // Torfmoos-Polster
          var mf = mix(MOOS, MOOS2, glatt(0.3, 0.8, n2) * 0.8 + n3 * 0.2);
          f = mix(f, mf, moos * 0.85);
          var rot = glatt(0.62, 0.75, fbm(x * 0.6 - 30, z * 0.6 + 60, 3)) * moos;                              // rotes Torfmoos dazwischen
          f = mix(f, mix(ROT, ROT2, n3 * 0.6 + n2 * 0.4), rot * 0.8);
          var gras = glatt(0.55, 0.7, fbm(x * 0.5 + 70, z * 0.5, 3)) * (1 - moos * 0.6);                        // Pfeifengras
          f = mix(f, mix(GRAS, GRAS2, n3 * 0.7), gras * 0.7);
          f = mix(f, NASS, glatt(0.66, 0.8, fbm(x * 0.8 - 12, z * 0.8 + 9, 2)) * (1 - moos) * 0.7);           // nasse, schwarze Stellen
          f = mix(f, [f[0] * 1.25, f[1] * 1.22, f[2] * 1.2], n3 * 0.4);
          var w = wegAbst(x, z), wr = w + (n2 - 0.5) * 0.3;
          if (wr < 0.9) f = mix(f, mix(SCHLICK, NASS, n3 * 0.4), glatt(0.9, 0.5, wr) * 0.85);                  // Schlamm unter dem Bohlenweg
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.9) {                                                                                   // Lichtung: zertrampelt, ein paar Pfützen
            var lf = mix(LICHT, SCHLICK, n2 * 0.6);
            lf = mix(lf, NASS, glatt(0.62, 0.7, fbm((x - AX) * 1.3 + 5, (z - AZ) * 1.3, 2)) * 0.8);
            f = mix(f, lf, glatt(AR + 0.9, AR - 0.3, ad) * 0.9);
          }
          var td = tuempelAbst(x, z);
          if (td < 1.4) {                                                                                         // bemoostes Ufer, dann dunkler Grund
            f = mix(f, mix(MOOS2, MOOS, n3 * 0.5), glatt(1.4, 0.6, td + (n2 - 0.5) * 0.4) * glatt(-0.1, 0.25, td) * 0.8);
            f = mix(f, GRUND, glatt(0.15, -0.25, td));
          }
          var qd = quellAbst(x, z);
          if (qd < QR + 1.8) f = mix(f, mix(MOOS2, [0.14, 0.24, 0.05], n3), glatt(QR + 1.8, QR + 0.6, qd + (n2 - 0.5) * 0.4) * 0.8);
          if (k < 2.0) {
            f = mix(f, mix(SAND, SCHLICK, n3 * 0.5), glatt(1.9, 0.6, k + (n1 - 0.5) * 0.5) * 0.9);                  // Strand aus grauem Schlick
            f = mix(f, NASS, glatt(0.9, 0.3, k) * 0.6);
            f = mix(f, mix(FLACH, TIEF, glatt(-0.2, -2.6, k)), glatt(0.25, -0.35, k));
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: Laub und Ästchen, Moos-Sternchen, kleine Wasserlachen
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    var i2;
    for (i2 = 0; i2 < 2600; i2++) {
      var kx = X0 + zf() * GROESSE, kz = Z0 + zf() * GROESSE;
      if (kueste(kx, kz) < 0.8 || tuempelAbst(kx, kz) < 0.2 || quellAbst(kx, kz) < QR + 0.3) continue;
      var kp = wp(kx, kz), wahl = zf();
      if (wahl < 0.45) {   // braunes Laub
        var r2 = 1.6 + zf() * 2.2; g2.globalAlpha = 0.8; g2.fillStyle = ['#4a2e14', '#6a4420', '#3a2410', '#7a5a2a'][i2 % 4];
        g2.beginPath(); g2.ellipse(kp[0], kp[1], r2, r2 * 0.5, zf() * 3, 0, 7); g2.fill();
      } else if (wahl < 0.7) {   // Ästchen
        var la = zf() * 3.14, ll = 4 + zf() * 9; g2.globalAlpha = 0.75; g2.strokeStyle = '#2a1a0c'; g2.lineWidth = 1.2;
        g2.beginPath(); g2.moveTo(kp[0], kp[1]); g2.lineTo(kp[0] + Math.cos(la) * ll, kp[1] + Math.sin(la) * ll); g2.stroke();
      } else {   // helle Moos-Sternchen
        g2.globalAlpha = 0.7; g2.fillStyle = zf() < 0.7 ? '#9ab84a' : '#c8d070';
        for (var s = 0; s < 5; s++) { var sa = s / 5 * 6.283; g2.fillRect(kp[0] + Math.cos(sa) * 1.6, kp[1] + Math.sin(sa) * 1.6, 1.4, 1.4); }
      }
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund, 0.6);
  };

  /* ---------- Tümpel: schwarzes, spiegelndes Moorwasser mit feinen Ringen; Seerosen (weiß und rosa), Teppiche aus
     Entengrütze am Rand ---------- */
  Insel6.prototype.tuempelBauen = function (szene, zf) {
    var wm = new T.MeshStandardMaterial({ color: 0x14201a, roughness: 0.04, metalness: 0.2, envMapIntensity: 1.4, transparent: true, opacity: 0.93 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 g = vec2( sin( vKkQ.x * 5.0 + uZeit * 0.5 ), cos( vKkQ.y * 6.0 + uZeit * 0.6 ) ) * 0.018;',
        '  g += vec2( sin( ( vKkQ.x + vKkQ.y ) * 11.0 - uZeit * 0.8 ), cos( ( vKkQ.x - vKkQ.y ) * 9.0 + uZeit * 0.7 ) ) * 0.008;',
        '  normal = normalize( normal + ( viewMatrix * vec4( g.x, 0.0, g.y, 0.0 ) ).xyz ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-moor6'; };
    var wasser = [], blaetter = [], gruetze = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), i, j;
    TUEMPEL.forEach(function (t, n) {
      var wg = new T.CircleGeometry(1, 40), wpa = wg.attributes.position;
      for (i = 1; i < wpa.count; i++) { var wa = Math.atan2(wpa.getY(i), wpa.getX(i)), rr = tRand(t, -wa) + 0.12; wpa.setXY(i, Math.cos(wa) * rr, Math.sin(wa) * rr); }   // nach dem Drehen zeigt y nach −z: Winkel spiegeln
      wg.rotateX(-Math.PI / 2); wg.translate(t[0], TY, t[1]); wasser.push({ g: wg, m: null });
      // Seerosenblätter (mit Kerbe) – nicht unter der Hütte
      var nb = n === 0 ? 3 : Math.round(4 + t[2] * 4);
      for (i = 0; i < nb; i++) {
        var ba = zf() * 6.283, br = tRand(t, ba) * (0.35 + zf() * 0.5), bx = t[0] + Math.cos(ba) * br, bz = t[1] + Math.sin(ba) * br;
        if (n === 0 && Math.abs(bx - HX) < 1.1 && Math.abs(bz - HZ) < 1.0) continue;
        var bg = new T.CircleGeometry(0.12 + zf() * 0.09, 14, 0.3, 5.95), bc = [];
        for (j = 0; j < bg.attributes.position.count; j++) { var hl = 0.75 + 0.35 * zf(); bc.push(0.05 * hl, 0.15 * hl, 0.03 * hl); }
        bg.setAttribute('color', new T.Float32BufferAttribute(bc, 3)); bg.rotateX(-Math.PI / 2);
        M4.compose(P.set(bx, TY + 0.008, bz), Q.setFromEuler(E.set(0, zf() * 6.283, 0)), S); blaetter.push({ g: bg, m: M4.clone() });
        if (zf() < 0.35) {   // Blüte: zwei Kränze spitzer Blütenblätter, innen gelb
          var rosa = zf() < 0.35, farbe = rosa ? [0.95, 0.55, 0.65] : [0.95, 0.94, 0.9];
          for (var kr = 0; kr < 2; kr++) for (var bl = 0; bl < 7; bl++) {
            var pg = new T.ConeGeometry(0.022 - kr * 0.004, 0.07 - kr * 0.015, 4), pc = []; pg.translate(0, 0.035, 0); pg.rotateZ(1.0 - kr * 0.45);
            for (j = 0; j < pg.attributes.position.count; j++) pc.push(farbe[0], farbe[1], farbe[2]);
            pg.setAttribute('color', new T.Float32BufferAttribute(pc, 3));
            M4.compose(P.set(bx, TY + 0.02 + kr * 0.012, bz), Q.setFromEuler(E.set(0, bl / 7 * 6.283 + kr * 0.45, 0)), S); blaetter.push({ g: pg, m: M4.clone() });
          }
          var herz = new T.SphereGeometry(0.016, 8, 6), hc = []; for (j = 0; j < herz.attributes.position.count; j++) hc.push(0.95, 0.7, 0.1);
          herz.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); M4.compose(P.set(bx, TY + 0.045, bz), Q.identity(), S); blaetter.push({ g: herz, m: M4.clone() });
        }
      }
      // Entengrütze: ein grüner Teppich am Rand, unregelmäßig
      for (var gt = 0; gt < 2; gt++) {
        var ga = zf() * 6.283, gr = tRand(t, ga) * 0.72, gx = t[0] + Math.cos(ga) * gr, gz = t[1] + Math.sin(ga) * gr, gg = new T.CircleGeometry(1, 28), gpa = gg.attributes.position, gc = [], gs = (0.24 + 0.14 * zf()) * t[2], gp = zf() * 6;
        for (i = 0; i < gpa.count; i++) {   // weicher, welliger Rand (keine Zacken)
          var ra = Math.atan2(gpa.getY(i), gpa.getX(i)), rk = gs * (1 + 0.22 * Math.sin(ra * 3 + gp) + 0.1 * Math.sin(ra * 5 + gp * 2)), ix = i ? Math.cos(ra) * rk : 0, iy = i ? Math.sin(ra) * rk : 0;
          gpa.setXY(i, ix, iy); var gh = i ? 0.85 + 0.2 * Math.sin(ra * 4 + gp) : 1.05; gc.push(0.06 * gh, 0.15 * gh, 0.02 * gh);
        }
        gg.setAttribute('color', new T.Float32BufferAttribute(gc, 3)); gg.rotateX(-Math.PI / 2); gg.translate(gx, TY + 0.004, gz); gruetze.push({ g: gg, m: null });
      }
    });
    var wm_ = new T.Mesh(W.zusammen(wasser), wm); wm_.receiveShadow = true; szene.add(wm_);
    var bm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: T.DoubleSide });
    var rosen = new T.Mesh(W.zusammen(blaetter), bm); rosen.receiveShadow = true; szene.add(rosen);
    var gm = new T.Mesh(W.zusammen(gruetze), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 })); gm.receiveShadow = true; szene.add(gm);
  };

  /* ---------- Hexenhütte auf Stelzen: vier krumme Pfähle im Tümpel, Plattform aus Bohlen mit Geländer, Hütte aus dunklen
     Brettern, steiles Dach aus Schilf mit Moos, schiefer Kamin mit Rauch, grün leuchtendes Fenster, Laterne an der Tür,
     eine Leiter hinunter zum Ufer; auf der Plattform Töpfe und Flaschen ---------- */
  Insel6.prototype.huette = function (szene, zf) {
    var g = new T.Group(); g.position.set(HX, TY, HZ); szene.add(g);
    var holz = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'holz', 0.003, 0.5, 0.3));
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    function brett(b, h, t, x, y, z, rx, ry, rz, farbe) {
      var geo = new T.BoxGeometry(b, h, t), c = farbe || [0.2, 0.14, 0.09], f = 0.8 + zf() * 0.4, col = [];
      for (var i = 0; i < geo.attributes.position.count; i++) col.push(c[0] * f, c[1] * f, c[2] * f);
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      M4.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), S); teile.push({ g: geo, m: M4.clone() });
    }
    function pfahl(x, z, y0, y1, r, neig) {
      var geo = new T.CylinderGeometry(r * 0.85, r, y1 - y0, 8, 2), col = []; geo.translate(0, (y1 - y0) / 2, 0);
      for (var i = 0; i < geo.attributes.position.count; i++) { var hy = geo.attributes.position.getY(i) / (y1 - y0), nass = hy < 0.35 ? 0.55 : 1; col.push(0.17 * nass, 0.13 * nass, 0.08 * nass); }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      M4.compose(P.set(x, y0, z), Q.setFromEuler(E.set(neig[0], 0, neig[1])), S); teile.push({ g: geo, m: M4.clone() });
    }
    var PY = 1.05, PB = 1.25, PT = 1.1;   // Plattform: Höhe über dem Wasser, halbe Breite (x), halbe Tiefe (z)
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { pfahl(s[0] * (PB - 0.12), s[1] * (PT - 0.12), -0.6, PY + 0.02, 0.085, [(zf() - 0.5) * 0.12, (zf() - 0.5) * 0.12]); });
    for (var x = -PB; x <= PB + 0.001; x += 0.2) brett(0.18, 0.05, PT * 2 + 0.06, x, PY, (zf() - 0.5) * 0.04, 0, 0, (zf() - 0.5) * 0.03);   // Bohlen
    brett(PB * 2 + 0.1, 0.1, 0.1, 0, PY - 0.08, -PT + 0.1); brett(PB * 2 + 0.1, 0.1, 0.1, 0, PY - 0.08, PT - 0.1);
    // Hütte: Bretterwände (Tür nach Osten, Fenster nach Süden zur Kamera)
    var HB = 0.85, HT = 0.75, HH = 1.15, y0 = PY + 0.03, dunkel = [0.13, 0.09, 0.06];
    for (var bx = -HB; bx <= HB + 0.001; bx += 0.17) {
      if (bx > -0.35 && bx < 0.05) {   // Fensterloch nach Süden, die Rückwand bleibt zu
        brett(0.16, 0.42, 0.04, bx, y0 + 0.21, HT, 0, 0, 0, dunkel); brett(0.16, 0.22, 0.04, bx, y0 + HH - 0.11, HT, 0, 0, 0, dunkel);
        brett(0.16, HH, 0.04, bx, y0 + HH / 2, -HT, 0, 0, 0, dunkel); continue;
      }
      brett(0.16, HH, 0.04, bx, y0 + HH / 2, HT, 0, 0, (zf() - 0.5) * 0.03, dunkel);
      brett(0.16, HH, 0.04, bx, y0 + HH / 2, -HT, 0, 0, (zf() - 0.5) * 0.03, dunkel);
    }
    for (var bz = -HT; bz <= HT + 0.001; bz += 0.17) {
      brett(0.04, HH, 0.16, -HB, y0 + HH / 2, bz, (zf() - 0.5) * 0.03, 0, 0, dunkel);
      if (bz > -0.32 && bz < 0.3) { brett(0.04, 0.2, 0.16, HB, y0 + HH - 0.1, bz, 0, 0, 0, dunkel); continue; }   // Tür
      brett(0.04, HH, 0.16, HB, y0 + HH / 2, bz, (zf() - 0.5) * 0.03, 0, 0, dunkel);
    }
    // Geländer an drei Seiten (Osten offen zur Leiter), Pfosten
    [[-PB, -PT], [PB, -PT], [-PB, PT], [PB, PT], [0, PT], [-PB, 0]].forEach(function (p) { brett(0.07, 0.5, 0.07, p[0], PY + 0.25, p[1]); });
    brett(PB * 2, 0.05, 0.06, 0, PY + 0.45, PT); brett(PB * 2, 0.05, 0.06, 0, PY + 0.45, -PT); brett(0.06, 0.05, PT * 2, -PB, PY + 0.45, 0);
    // Leiter: zwei Holme vom Plattformrand zum Ufer, Sprossen
    var LX0 = PB + 0.05, LX1 = 2.05, LY0 = PY, LY1 = grund(HX + LX1, HZ) - TY, L = Math.hypot(LX1 - LX0, LY0 - LY1), la = Math.atan2(LY0 - LY1, LX1 - LX0);
    [-0.22, 0.22].forEach(function (zz) { brett(L + 0.1, 0.06, 0.06, (LX0 + LX1) / 2, (LY0 + LY1) / 2, zz, 0, 0, -la); });
    for (var sp = 0.15; sp < L; sp += 0.26) { var tx = LX0 + (LX1 - LX0) * sp / L, ty = LY0 + (LY1 - LY0) * sp / L; brett(0.05, 0.04, 0.5, tx, ty, 0); }
    var hm = new T.Mesh(W.zusammen(teile), holz); hm.castShadow = true; hm.receiveShadow = true; g.add(hm);
    // Dach: steile Pyramide aus Schilf (strohig, unten etwas ausgefranst), Moos darauf
    // kantige Flächen (jede Dachseite eigenes Licht), Strohreihen als helle/dunkle Bänder, Moosflecken, unten nass und dunkel
    var dg = new T.ConeGeometry(1.0, 1.0, 4, 12, true).toNonIndexed(), dpa = dg.attributes.position, dc = [];
    for (var i = 0; i < dpa.count; i++) {
      var vy = dpa.getY(i), hy2 = vy + 0.5, vx = dpa.getX(i), vz = dpa.getZ(i);
      var mo = glatt(0.45, 0.7, fbm(vx * 3 + 1, vz * 3 + vy * 2, 2)) * (1 - hy2 * 0.6), band = 0.78 + 0.22 * Math.sin(hy2 * 70 + vx * 3), st_ = band * (0.85 + 0.25 * vrausch(vx * 9, vy * 14)) * (0.7 + 0.3 * glatt(0, 0.25, hy2));
      dc.push(0.2 * st_ * (1 - mo) + 0.06 * mo, 0.15 * st_ * (1 - mo) + 0.12 * mo, 0.075 * st_ * (1 - mo) + 0.025 * mo);
    }
    dg.setAttribute('color', new T.Float32BufferAttribute(dc, 3)); dg.computeVertexNormals();
    var dachM = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide, flatShading: true }), 'stroh', 0.006, 1.2, 0.4));
    var dach = new T.Mesh(dg, dachM); dach.rotation.y = Math.PI / 4; dach.scale.set(HB * 1.85, 1.25, HT * 2.05); dach.position.set(0.02, y0 + HH + 0.6, 0); dach.rotation.z = 0.05; dach.castShadow = true; g.add(dach);
    // Kamin (schief, aus Feldsteinen) mit Rauch
    var kamin = new T.Mesh(new T.CylinderGeometry(0.13, 0.17, 0.9, 7), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ color: 0x4a4438, roughness: 0.9 }), 'grob', 0.004, 0.4, 0.25)));
    kamin.position.set(-0.45, y0 + HH + 0.55, -0.3); kamin.rotation.z = 0.16; kamin.castShadow = true; g.add(kamin);
    this.rauch = rauchBauen(szene, HX - 0.37, TY + y0 + HH + 1.05, HZ - 0.3, 0.45, 6, 2.2, 5, 0x9aa490, 0.32);
    // Fenster: grün-gelb leuchtend (Hexenküche), Laterne an der Tür
    var licht = new T.MeshStandardMaterial({ color: 0x1a2a08, emissive: 0xb4ff5a, emissiveIntensity: 1.5 });
    var fenster = new T.Mesh(new T.PlaneGeometry(0.38, 0.42), licht); fenster.position.set(-0.15, y0 + 0.64, HT + 0.005); g.add(fenster);
    var tuer = new T.Mesh(new T.PlaneGeometry(0.58, HH - 0.2), new T.MeshBasicMaterial({ color: 0x0a0804 })); tuer.rotation.y = Math.PI / 2; tuer.position.set(HB + 0.006, y0 + (HH - 0.2) / 2, 0); g.add(tuer);
    var lat = new T.Group(); lat.position.set(HB + 0.12, y0 + 0.95, 0.45); g.add(lat);
    var lm = new T.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.7, roughness: 0.4 });
    var lk = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.14, 6), new T.MeshStandardMaterial({ color: 0x3a2000, emissive: 0xffb040, emissiveIntensity: 1.8, transparent: true, opacity: 0.9 })); lat.add(lk);
    var ld = new T.Mesh(new T.ConeGeometry(0.08, 0.07, 6), lm); ld.position.y = 0.1; lat.add(ld);
    var lh = new T.Mesh(new T.BoxGeometry(0.2, 0.02, 0.02), lm); lh.position.set(-0.08, 0.15, 0); lat.add(lh);
    var schein = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 })); schein.position.set(HB + 0.12, y0 + 0.95, 0.45); schein.scale.set(0.8, 0.8, 1); g.add(schein);
    var fschein = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xb0ff60, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.35 })); fschein.position.set(-0.15, y0 + 0.64, HT + 0.15); fschein.scale.set(1.0, 0.9, 1); g.add(fschein);
    // Töpfe und Flaschen auf der Plattform (vor der Hütte, Seite zur Kamera)
    var ton = new T.MeshStandardMaterial({ color: 0x7a4a2a, roughness: 0.8 }), glas = new T.MeshPhysicalMaterial({ color: 0x2a6a3a, roughness: 0.1, transmission: 0, metalness: 0.1, clearcoat: 1 });
    [[0.6, 0.95, 0.12, ton], [0.9, 0.9, 0.09, ton], [-0.7, 0.95, 0.07, glas], [-0.55, 1.0, 0.06, glas]].forEach(function (d) {
      var m = new T.Mesh(d[3] === glas ? new T.CylinderGeometry(d[2] * 0.4, d[2], d[2] * 3, 10) : new T.SphereGeometry(d[2], 12, 9), d[3]);
      m.position.set(d[0], PY + 0.03 + (d[3] === glas ? d[2] * 1.5 : d[2] * 0.8), d[1]); m.castShadow = true; g.add(m);
    });
    // Ufer: die Leiter steht auf festem Boden
    this.hindernisse.push({ x: HX + LX1, z: HZ, r: 0.28 });
    this.baumOrte.push({ x: HX, z: HZ, y: 1.9, r: 1.8 });
  };

  /* ---------- Quelle: klares, grünblaues Wasser zwischen bemoosten Steinen, Farn ringsum (der Heilplatz) ---------- */
  Insel6.prototype.quelleBauen = function (szene, zf) {
    var wm = new T.MeshStandardMaterial({ color: 0x2a8a84, vertexColors: true, roughness: 0.08, metalness: 0.05, envMapIntensity: 0.8, transparent: true, opacity: 0.85, emissive: 0x041816, emissiveIntensity: 0.3 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = position.xy;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 g = vec2( sin( vKkQ.x * 7.0 + uZeit * 0.9 ), cos( vKkQ.y * 8.0 + uZeit * 1.1 ) ) * 0.03;',
        '  normal = normalize( normal + vec3( g.x, g.y, 0.0 ) ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return 'kk-quelle6'; };
    var wg = new T.CircleGeometry(QR + 0.06, 40), wpa = wg.attributes.position;
    for (var i = 1; i < wpa.count; i++) { var wx = wpa.getX(i), wy = wpa.getY(i), wa = Math.atan2(wy, wx), wk = 1 + 0.07 * Math.sin(wa * 3 + 1.4) + 0.04 * Math.sin(wa * 5); wpa.setXY(i, wx * wk, wy * wk); }
    var qc = [0.32, 0.4, 0.42]; for (i = 1; i < wpa.count; i++) qc.push(1, 1, 0.95);   // Mitte tief und dunkel, am Rand hell und flach
    wg.setAttribute('color', new T.Float32BufferAttribute(qc, 3));
    var wasser = new T.Mesh(wg, wm); wasser.rotation.x = -Math.PI / 2; wasser.position.set(QX, 0.0, QZ); szene.add(wasser);
    this.hindernisse.push({ x: QX, z: QZ, r: QR + 0.05 });
    var orte = [];
    for (i = 0; i < 11; i++) { var qa = i / 11 * 6.283 + zf() * 0.3; if (Math.abs(Math.atan2(Math.sin(qa - 1.86), Math.cos(qa - 1.86))) < 0.6 || !this.platzFrei(QX + Math.cos(qa) * (QR + 0.15), QZ + Math.sin(qa) * (QR + 0.15))) continue; orte.push([QX + Math.cos(qa) * (QR + 0.15), QZ + Math.sin(qa) * (QR + 0.15), 0.13 + zf() * 0.1, i * 2.9]); }   // Seite zum Ruheplatz bleibt frei
    W.felsenBauen(szene, zf, orte, grund, kueste, this.hindernisse, [0.12, 0.26, 0.05], 0.75);
  };

  /* ---------- Krötenlichtung: Ring aus Schilfbulten und morschen Baumstümpfen (zur Kamera hin niedrig, hinten hoch –
     so sieht man immer hinein), am Eingang zwei bemooste Findlinge, hinten der hohle Thron-Stumpf des Krötenkönigs ---------- */
  Insel6.prototype.lichtung = function (szene, zf) {
    var stumpf = [], self = this, nL = 18, bogen = 2 * Math.PI - 2 * TOR, bulten = [];
    function stumpfBauen(x, z, r, h, hohl) {
      var g = new T.CylinderGeometry(r * 0.88, r * 1.15, h, 14, 4, hohl), pa = g.attributes.position, col = [], v = new T.Vector3();
      for (var i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); var hy = (v.y + h / 2) / h, a = Math.atan2(v.z, v.x);
        var rr = 1 + 0.12 * Math.sin(a * 5 + x) + 0.35 * Math.pow(Math.max(0, 1 - hy * 3), 2) * (0.6 + 0.4 * Math.sin(a * 4 + z));   // Wurzelanläufe
        if (v.y > h / 2 - 0.001) v.y += (vrausch(v.x * 8 + x, v.z * 8 + z) - 0.5) * h * 0.5;   // abgebrochen, ausgefranst
        pa.setXYZ(i, v.x * rr, v.y, v.z * rr);
        var moos = glatt(0.2, 0.75, fbm(v.x * 3 + x, v.z * 3 + v.y * 2, 2)) * (0.5 + 0.5 * hy), hl = 0.11 + 0.07 * vrausch(a * 4 + x, hy * 8);
        col.push(hl * 1.1 * (1 - moos) + 0.07 * moos, hl * 0.85 * (1 - moos) + 0.15 * moos, hl * 0.6 * (1 - moos) + 0.025 * moos);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      stumpf.push({ g: g, m: new T.Matrix4().makeTranslation(x, grund(x, z) + h / 2 - 0.08, z) });
    }
    for (var i = 0; i < nL; i++) {
      var a = TORW + TOR + bogen * (i + 0.5) / nL, tor = i === 0 || i === nL - 1, hinten = glatt(0.35, -0.6, Math.sin(a));   // Math.sin(a) > 0: Seite zur Kamera
      var rad = AR + (zf() - 0.5) * 0.1, x = AX + Math.cos(a) * rad, z = AZ + Math.sin(a) * rad;
      if (tor) continue;
      if (i % 2 === 0 && hinten > 0.3) { stumpfBauen(x, z, 0.26 + zf() * 0.08, 0.5 + 1.1 * hinten * (0.7 + zf() * 0.5)); self.baumOrte.push({ x: x, z: z, y: 0.8, r: 0.5 }); }
      else bulten.push([x, z, 0.75 + 0.55 * hinten + zf() * 0.2]);
      bulten.push([AX + Math.cos(a + 0.09) * (AR + 0.45), AZ + Math.sin(a + 0.09) * (AR + 0.45), 0.6 + 0.4 * hinten]);
    }
    // Thron: großer hohler Stumpf hinten rechts, dort sitzt der König, wenn er ruht
    var ta = -1.0, tx = AX + Math.cos(ta) * (AR + 0.1), tz = AZ + Math.sin(ta) * (AR + 0.1);
    stumpfBauen(tx, tz, 0.55, 1.35, true); this.hindernisse.push({ x: tx, z: tz, r: 0.6 }); this.baumOrte.push({ x: tx, z: tz, y: 1.0, r: 1.0 });
    var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
    var sm = new T.Mesh(W.zusammen(stumpf), rinde); sm.castShadow = true; sm.receiveShadow = true; szene.add(sm);
    // Findlinge am Eingang
    var tl = [];
    [-1, 1].forEach(function (s) { var ga = TORW + s * (TOR + 0.1), gr2 = AR + 0.1; tl.push([AX + Math.cos(ga) * gr2, AZ + Math.sin(ga) * gr2, 0.42, s * 9]); });
    W.felsenBauen(szene, zf, tl, grund, kueste, this.hindernisse, [0.12, 0.24, 0.04], 0.8);
    this.bultOrte = bulten;
    // Bulten: bemooste Hügel (moosgrün, oben heller, unten torfbraun) – darauf wächst das Schilf; so sieht man den Ring gut
    var huegel = [];
    bulten.forEach(function (b, n) {
      var gr = b[2], hg = new T.SphereGeometry(1, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), pa = hg.attributes.position, col = [];
      for (var j = 0; j < pa.count; j++) {
        var vx = pa.getX(j), vy = pa.getY(j), vz = pa.getZ(j), w = 1 + 0.18 * (vrausch(vx * 3 + n, vz * 3 + vy * 2) - 0.5);
        pa.setXYZ(j, vx * w, vy * w, vz * w);
        var hl = 0.8 + 0.4 * vrausch(vx * 9 + n * 3, vz * 9), oben = glatt(0.15, 0.85, vy), rot = vrausch(vx * 2 + n, vz * 2) > 0.7 ? 1 : 0;
        col.push((0.06 + 0.06 * oben + 0.1 * rot) * hl, (0.07 + 0.13 * oben - 0.05 * rot) * hl, (0.025 + 0.02 * oben) * hl);
      }
      hg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); hg.computeVertexNormals();
      hg.scale(0.36 * gr + 0.1, 0.24 * gr, 0.36 * gr + 0.1); hg.rotateY(zf() * 6.283); hg.translate(b[0], grund(b[0], b[1]) - 0.05, b[1]);
      huegel.push({ g: hg, m: null });
    });
    var hm = new T.Mesh(W.zusammen(huegel), KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 'fell', 0.006, 1.5, 0.3));
    hm.castShadow = true; hm.receiveShadow = true; szene.add(hm);
  };

  /* ---------- Bohlenweg: quer liegende Bretter auf zwei Längsbalken, leicht schief, manche dunkler (nass) ---------- */
  Insel6.prototype.bohlenweg = function (szene, zf) {
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    function farbig(g, f) { var c = []; for (var i = 0; i < g.attributes.position.count; i++) c.push(f[0], f[1], f[2]); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g; }
    [WEG, WEG2, WEG3].forEach(function (L, li) {
      for (var i = 0; i < L.length - 1; i++) {
        var ax = L[i][0], az = L[i][1], bx = L[i + 1][0], bz = L[i + 1][1], len = Math.hypot(bx - ax, bz - az), dr = Math.atan2(bx - ax, bz - az);
        for (var s = (i === 0 && li ? 0.6 : 0.12); s < len; s += 0.25) {
          var x = ax + (bx - ax) * s / len, z = az + (bz - az) * s / len;
          if (tuempelAbst(x, z) < 0.3 || arenaAbst(x, z) < AR + 0.2) continue;
          var nass = zf() < 0.3 ? 0.6 : 1, h = 0.75 + zf() * 0.35;
          var br = farbig(new T.BoxGeometry(0.82 + (zf() - 0.5) * 0.12, 0.045, 0.19), [0.26 * nass * h, 0.19 * nass * h, 0.11 * nass * h]);
          M4.compose(P.set(x + (zf() - 0.5) * 0.04, grund(x, z) + 0.05, z), Q.setFromEuler(E.set((zf() - 0.5) * 0.05, dr + (zf() - 0.5) * 0.08, (zf() - 0.5) * 0.06, 'YXZ')), S); teile.push({ g: br, m: M4.clone() });
        }
        [-1, 1].forEach(function (sd) {   // Längsbalken links und rechts
          var mx = (ax + bx) / 2 + Math.cos(dr) * sd * 0.3, mz = (az + bz) / 2 - Math.sin(dr) * sd * 0.3;
          var lb = farbig(new T.BoxGeometry(0.08, 0.07, len), [0.12, 0.09, 0.05]);
          M4.compose(P.set(mx, grund(mx, mz) + 0.02, mz), Q.setFromEuler(E.set(0, dr, 0)), S); teile.push({ g: lb, m: M4.clone() });
        });
      }
    });
    var mat = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 'holz', 0.003, 0.5, 0.3);
    var m = new T.Mesh(W.zusammen(teile), mat); m.castShadow = true; m.receiveShadow = true; szene.add(m);
  };

  /* ---------- Bemooste Findlinge am Ufer und im Moor, umgestürzte Stämme (Totholz) mit Moos und Pilzen ---------- */
  Insel6.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, self = this, orte = [], i;
    var heime = [].concat(PLAETZE.wichte, PLAETZE.keiler, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.koenig]);
    function ok(x, z, abst) {
      if (!self.platzFrei(x, z) || tuempelAbst(x, z) < 0.6 || arenaAbst(x, z) < AR + 1.0 || quellAbst(x, z) < QR + 1.4 || wegAbst(x, z) < (abst || 1.0)) return false;
      if (Math.hypot(x - HX, z - HZ) < 2.6 || Math.hypot(x - QX + 0.6, z - QZ - 2.0) < 1.5) return false;
      return !heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.3; });
    }
    for (i = 0; i < 40; i++) {
      var fa = zf() * 6.283, kk = 0.2 + zf() * 1.3, R = randR(fa) - kk, fx = MX + Math.cos(fa) * R, fz = MZ + Math.sin(fa) * R;
      if (!ok(fx, fz, 0.8)) continue; orte.push([fx, fz, 0.14 + zf() * 0.28, i * 5.3]);
    }
    [[35.6, 85.0, 0.3], [24.2, 74.0, 0.26], [36.8, 73.4, 0.24], [20.6, 82.0, 0.3], [32.0, 92.0, 0.26]].forEach(function (o) { if (kueste(o[0], o[1]) > 1.3 && ok(o[0], o[1], 1.1)) orte.push(o); });
    W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.1, 0.22, 0.04], 0.6);
    // Totholz: liegende, morsche Stämme mit Moos obendrauf, ein paar Pilze (leuchten nachts)
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), pilze = [];
    var gesetzt = 0;
    for (i = 0; i < 300 && gesetzt < 4; i++) {
      var lx = MX - 10 + zf() * 20, lz = MZ - 10 + zf() * 20, ld = zf() * 3.14, ll = 1.6 + zf() * 1.2, lr = 0.14 + zf() * 0.06;
      var ex = Math.sin(ld) * ll / 2, ez = Math.cos(ld) * ll / 2;
      if (kueste(lx, lz) < 2.2 || !ok(lx, lz, 1.3) || !ok(lx + ex, lz + ez, 1.0) || !ok(lx - ex, lz - ez, 1.0)) continue;
      var lg = new T.CylinderGeometry(lr * 0.9, lr, ll, 12, 6), pa = lg.attributes.position, col = [];
      for (var j = 0; j < pa.count; j++) { var vy = pa.getY(j), vx = pa.getX(j), vz = pa.getZ(j), moos = glatt(0.0, 0.8, vz / lr) * glatt(0.35, 0.65, fbm(vx * 4 + lx, vy * 2 + lz, 2)), hl = 0.12 + 0.06 * vrausch(vy * 6 + lx, Math.atan2(vz, vx) * 3); col.push(hl * 1.1 * (1 - moos) + 0.08 * moos, hl * 0.86 * (1 - moos) + 0.17 * moos, hl * 0.6 * (1 - moos) + 0.03 * moos); }
      lg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); lg.computeVertexNormals();
      M4.compose(P.set(lx, grund(lx, lz) + lr * 0.7, lz), Q.setFromEuler(E.set(Math.PI / 2, 0, -ld, 'YXZ')), S);
      Q.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.sin(ld), 0, Math.cos(ld))); M4.compose(P, Q, S); teile.push({ g: lg, m: M4.clone() });
      for (var t = -0.4; t <= 0.41; t += 0.4) H.push({ x: lx + Math.sin(ld) * ll * t, z: lz + Math.cos(ld) * ll * t, r: lr + 0.12 });
      for (var p = 0; p < 4; p++) { var pt = (zf() - 0.5) * ll * 0.8, ps = zf() < 0.5 ? 1 : -1; pilze.push([lx + Math.sin(ld) * pt + Math.cos(ld) * ps * (lr + 0.05), lz + Math.cos(ld) * pt - Math.sin(ld) * ps * (lr + 0.05)]); }
      self.baumOrte.push({ x: lx, z: lz, y: 0.3, r: 0.4 });
      gesetzt++;
    }
    if (teile.length) {
      var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.008, 0.6, 0.2));
      var tm = new T.Mesh(W.zusammen(teile), rinde); tm.castShadow = true; tm.receiveShadow = true; szene.add(tm);
    }
    this.pilzOrte = pilze;
  };

  /* ---------- Bäume: Moor-Erlen (dunkles, dichtes Laub, bemooste Rinde) und tote, kahle Bäume – an beiden hängen lange
     graugrüne Moosbärte herab ---------- */
  Insel6.prototype.baeumeBauen = function (szene, zf) {
    var self = this, orte = [], tote = [], i;
    var heime = [].concat(PLAETZE.wichte, PLAETZE.keiler, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.koenig]);
    function ok(x, z, abst) {
      if (wegAbst(x, z) < 1.4 || arenaAbst(x, z) < AR + 1.4 || quellAbst(x, z) < QR + 1.8 || tuempelAbst(x, z) < 0.35 || Math.hypot(x - HX, z - HZ) < 2.8 || !self.platzFrei(x, z)) return false;
      if (Math.hypot(x - QX + 0.6, z - QZ - 2.0) < 1.8) return false;
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.8; })) return false;
      if (!frei(self, x, z, 0.35)) return false;
      return !orte.concat(tote).some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < (abst || 3.0); });
    }
    for (i = 0; i < 2000 && orte.length < 9; i++) {
      var a = zf() * 6.283, rr = randR(a) - 1.8 - zf() * (zf() < 0.45 ? 7 : 2.5), x = MX + Math.cos(a) * rr, z = MZ + Math.sin(a) * rr;
      if (kueste(x, z) > 1.7 && ok(x, z)) orte.push([x, z, 0.72 + zf() * 0.3]);
    }
    for (i = 0; i < 2000 && tote.length < 5; i++) {
      var a2 = zf() * 6.283, r2 = randR(a2) - 1.6 - zf() * 6, x2 = MX + Math.cos(a2) * r2, z2 = MZ + Math.sin(a2) * r2;
      if (kueste(x2, z2) > 1.6 && ok(x2, z2, 2.6)) tote.push([x2, z2, 0.8 + zf() * 0.4]);
    }
    // Moor-Erlen: der Baum-Baustein von Insel 1 mit dunkelgrünem Laub und bemooster, fast schwarzer Rinde
    W.baeumeBauen(szene, zf, orte, { seed: 6061, blatt: ['#2e4a1a', '#3a5a20', '#24401a', '#46662a', '#33511c', '#2a4418'],
      rinde: function (a, hy, sd) { var moos = glatt(0.0, -0.7, Math.sin(a + 0.8)) * glatt(0.7, 0.1, hy), hl = 0.09 + 0.06 * vrausch(a * 3 + sd, hy * 9); return [hl * (1 - moos) + 0.06 * moos, hl * 0.9 * (1 - moos) + 0.14 * moos, hl * 0.75 * (1 - moos) + 0.03 * moos]; } },
      this.baumOrte, this.hindernisse, grund);
    // tote Bäume: graue, kahle Stämme mit wenigen krummen Ästen
    var teile = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), P = new T.Vector3(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), enden = [];
    function zweig(x0, y0, z0, dx, dy, dz, len, r0) {
      var g = new T.CylinderGeometry(r0 * 0.35, r0, len, 7, 3); g.translate(0, len / 2, 0);
      var col = [], n = g.attributes.position.count; for (var k = 0; k < n; k++) { var hl = 0.13 * (0.8 + 0.4 * zf()); col.push(hl * 1.05, hl, hl * 0.9); }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      dir.set(dx, dy, dz).normalize(); Q.setFromUnitVectors(up, dir); M4.compose(P.set(x0, y0, z0), Q, S); teile.push({ g: g, m: M4.clone() });
      return [x0 + dir.x * len, y0 + dir.y * len, z0 + dir.z * len];
    }
    tote.forEach(function (o) {
      var x = o[0], z = o[1], s = o[2], y0 = grund(x, z) - 0.05, H = (2.0 + zf() * 1.0) * s, la = zf() * 6.283, lean = 0.1 + zf() * 0.15;
      var tx = Math.cos(la) * lean, tz = Math.sin(la) * lean;
      zweig(x, y0, z, tx, 1, tz, H, 0.14 * s);
      var na = 3 + Math.floor(zf() * 3);
      for (var k = 0; k < na; k++) {
        var hh = 0.5 + zf() * 0.42, ba = zf() * 6.283, bl = (0.5 + zf() * 0.5) * s * (1.2 - hh * 0.6), auf = 0.25 + zf() * 0.45;
        var e1 = zweig(x + tx * H * hh, y0 + H * hh, z + tz * H * hh, Math.cos(ba), auf, Math.sin(ba), bl, 0.05 * s);
        var e2 = zweig(e1[0], e1[1], e1[2], Math.cos(ba + 0.6), auf - 0.2, Math.sin(ba + 0.6), bl * 0.5, 0.022 * s);
        enden.push(e1, e2);
      }
      self.baumOrte.push({ x: x, z: z, y: y0 + H * 0.6, r: 1.0 * s });
      self.hindernisse.push({ x: x, z: z, r: 0.2 * s });
    });
    if (teile.length) {
      var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
      var tm = new T.Mesh(W.zusammen(teile), rinde); tm.castShadow = true; tm.receiveShadow = true; szene.add(tm);
    }
    // Moosbärte: lange, schmale Fransen hängen von den Ästen (an Erlen unter der Krone, an toten Bäumen an den Astenden)
    orte.forEach(function (o) {
      var s = o[2], y0 = grund(o[0], o[1]) - 0.05, ky = y0 + 2.3 * s + 0.2 * s;
      for (var k = 0; k < 7; k++) { var a = k / 7 * 6.283 + zf(), r = (0.7 + zf() * 0.7) * s; enden.push([o[0] + Math.cos(a) * r, ky - zf() * 0.3 * s, o[1] + Math.sin(a) * r]); }
    });
    var fransen = [], v = new T.Vector3();
    enden.forEach(function (e, n) {
      var anz = 2 + (n % 2);
      for (var k = 0; k < anz; k++) {
        var lang = 0.35 + zf() * 0.7, br = 0.05 + zf() * 0.04, g = new T.PlaneGeometry(br, lang, 1, 4), pa = g.attributes.position, col = [];
        for (var j = 0; j < pa.count; j++) {
          var fy = (pa.getY(j) + lang / 2) / lang; pa.setX(j, pa.getX(j) * (0.3 + 0.7 * fy) + Math.sin(fy * 5 + n) * 0.02);
          var hl = 0.55 + 0.45 * fy; col.push(0.2 * hl, 0.25 * hl, 0.15 * hl);
        }
        g.translate(0, -lang / 2, 0); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
        M4.compose(P.set(e[0] + (zf() - 0.5) * 0.1, e[1], e[2] + (zf() - 0.5) * 0.1), Q.setFromAxisAngle(up, zf() * 6.283), S); fransen.push({ g: g, m: M4.clone() });
      }
    });
    if (fransen.length) {
      var fm = W.durchsicht(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }));
      var mm = new T.Mesh(W.zusammen(fransen), fm); mm.castShadow = true; szene.add(mm);
    }
    this.baumKarte = orte.map(function (o) { return [o[0], o[1], 1.5 * o[2]]; }).concat(tote.map(function (o) { return [o[0], o[1], 0.7 * o[2]]; }));
  };

  /* ---------- Pflanzen: Schilf mit Rohrkolben an Tümpeln und Ufer, weißes Wollgras auf dem Moos, Farn, Pfeifengras,
     kleine leuchtende Pilze an Totholz und unter den Bäumen ---------- */
  Insel6.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, self = this, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), i, c = new T.Color();
    function inHindernis(x, z) { for (var k = 0; k < H.length; k++) { var o = H[k]; if (Math.hypot(x - o.x, z - o.z) < o.r * 0.9 + 0.08) return true; } return false; }
    function ok(x, z, rand) {
      if (kueste(x, z) < (rand || 1.2) || wegAbst(x, z) < 0.55 || arenaAbst(x, z) < AR - 0.2 && arenaAbst(x, z) > 0 || quellAbst(x, z) < QR + 0.2) return false;
      if (!self.platzFrei(x, z) || inHindernis(x, z)) return false;
      return true;
    }
    function streuen(anz, versuche, wo) { var l = []; for (var k = 0; k < versuche && l.length < anz; k++) { var p = wo(); if (p) l.push(p); } return l; }
    function setzen(geo, mat, orte, gr0, grS, kipp, farbe) {
      var im = new T.InstancedMesh(geo, mat, Math.max(1, orte.length));
      orte.forEach(function (p, n) { var gr = gr0 + zf() * grS; Q.setFromEuler(E.set((zf() - 0.5) * kipp, zf() * 6.283, (zf() - 0.5) * kipp)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.85 + zf() * 0.3), gr)); im.setMatrixAt(n, M4); if (farbe) im.setColorAt(n, c.setRGB(farbe[0] + zf() * 0.15, farbe[1] + zf() * 0.1, farbe[2])); });
      im.count = orte.length; im.receiveShadow = true; im.computeBoundingSphere(); szene.add(im); return im;
    }
    // Schilf: hohe Halme + braune Rohrkolben auf Stielen (ein Büschel = eine Form)
    var schilf = W.bueschel(14, 0.55, 1.0, 0.022, 6611, 0.25, 0.09, [0.05, 0.06, 0.02], [0.26, 0.32, 0.09]);
    var kolben = [{ g: schilf, m: null }], kz = W.zufall(6633);
    for (var kb = 0; kb < 3; kb++) {
      var ka = kz() * 6.283, kd = 0.03 + kz() * 0.05, kh = 0.85 + kz() * 0.35, kx = Math.cos(ka) * kd, kz_ = Math.sin(ka) * kd;
      var stiel = new T.CylinderGeometry(0.006, 0.008, kh, 4); stiel.translate(kx, kh / 2, kz_);
      var sc = []; for (i = 0; i < stiel.attributes.position.count; i++) sc.push(0.18, 0.22, 0.08); stiel.setAttribute('color', new T.Float32BufferAttribute(sc, 3)); kolben.push({ g: stiel, m: null });
      var kopf = new T.CapsuleGeometry(0.022, 0.12, 3, 8); kopf.translate(kx, kh - 0.02, kz_);
      var kc = []; for (i = 0; i < kopf.attributes.position.count; i++) kc.push(0.2, 0.09, 0.035); kopf.setAttribute('color', new T.Float32BufferAttribute(kc, 3)); kolben.push({ g: kopf, m: null });
    }
    var schilfMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.9, 0.03);
    var so = streuen(260, 6000, function () {
      var wahl = zf();
      if (wahl < 0.72) {   // an den Tümpeln
        var t = TUEMPEL[Math.floor(zf() * TUEMPEL.length)], a = zf() * 6.283, r = tRand(t, a) + 0.18 + zf() * 0.55, x = t[0] + Math.cos(a) * r, z = t[1] + Math.sin(a) * r;
        if (t === TUEMPEL[0] && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.7) return null;   // vor der Leiter bleibt frei
        return ok(x, z) && tuempelAbst(x, z) > 0.12 ? [x, z] : null;
      }
      var fa = zf() * 6.283, fr = randR(fa) - 1.0 - zf() * 1.0, fx = MX + Math.cos(fa) * fr, fz = MZ + Math.sin(fa) * fr;   // am Ufer
      return ok(fx, fz, 0.9) && tuempelAbst(fx, fz) > 0.3 ? [fx, fz] : null;
    });
    setzen(W.zusammen(kolben), schilfMat, so, 0.8, 0.45, 0.2);
    // Schilfbulten am Ring der Lichtung
    if (this.bultOrte && this.bultOrte.length) {
      var bim = new T.InstancedMesh(W.zusammen(kolben), schilfMat, this.bultOrte.length);
      this.bultOrte.forEach(function (p, n) { var gr = p[2]; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.1 * gr, p[1]), Q, S.set(gr * 1.3, gr, gr * 1.3)); bim.setMatrixAt(n, M4); });
      bim.computeBoundingSphere(); bim.receiveShadow = true; szene.add(bim);
    }
    // Wollgras: dünne Halme mit weißen, flauschigen Köpfchen
    var wt = [], wz = W.zufall(6655);
    for (var wk = 0; wk < 5; wk++) {
      var wa = wz() * 6.283, wd = wz() * 0.06, wh = 0.22 + wz() * 0.14, wx = Math.cos(wa) * wd, wzz = Math.sin(wa) * wd;
      var ws = new T.CylinderGeometry(0.003, 0.004, wh, 3); ws.translate(wx, wh / 2, wzz); var wc = []; for (i = 0; i < ws.attributes.position.count; i++) wc.push(0.14, 0.18, 0.06); ws.setAttribute('color', new T.Float32BufferAttribute(wc, 3)); wt.push({ g: ws, m: null });
      var wb = new T.IcosahedronGeometry(0.028, 1), wbp = wb.attributes.position, wcc = [];
      for (i = 0; i < wbp.count; i++) { var fl = 1 + 0.3 * wz(); wbp.setXYZ(i, wbp.getX(i) * fl, wbp.getY(i) * fl * 1.3, wbp.getZ(i) * fl); wcc.push(0.95, 0.95, 0.92); }
      wb.translate(wx, wh + 0.02, wzz); wb.setAttribute('color', new T.Float32BufferAttribute(wcc, 3)); wb.computeVertexNormals(); wt.push({ g: wb, m: null });
    }
    var wo = streuen(320, 6000, function () { var x = MX - 12 + zf() * 24, z = MZ - 12 + zf() * 24; if (!ok(x, z) || tuempelAbst(x, z) < 0.4 || arenaAbst(x, z) < AR + 0.6) return null; return zf() < glatt(0.45, 0.62, fbm(x * 0.42 + 11, z * 0.42 - 4, 3)) * 0.8 ? [x, z] : null; });
    setzen(W.zusammen(wt), W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 0.3, 0.04), wo, 0.85, 0.4, 0.2);
    // Farn unter Bäumen und an der Quelle
    var farnGeo = W.bueschel(12, 0.16, 0.34, 0.032, 6671, 0.05, 0.08, [0.03, 0.05, 0.015], [0.1, 0.26, 0.05]);
    var fo = streuen(180, 5000, function () {
      var nahQ = zf() < 0.3, x, z;
      if (nahQ) { var fa = zf() * 6.283, fr = QR + 0.45 + Math.sqrt(zf()) * 1.8; x = QX + Math.cos(fa) * fr; z = QZ + Math.sin(fa) * fr; if (Math.hypot(x - QX + 0.6, z - QZ - 2.0) < 1.0) return null; }
      else { var b = self.baumOrte[Math.floor(zf() * self.baumOrte.length)]; if (!b) return null; var ba = zf() * 6.283, bd = 0.5 + zf() * 1.4; x = b.x + Math.cos(ba) * bd; z = b.z + Math.sin(ba) * bd; }
      return ok(x, z) && tuempelAbst(x, z) > 0.3 && arenaAbst(x, z) > AR + 0.6 ? [x, z] : null;
    });
    setzen(farnGeo, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.3, 0.03), fo, 0.8, 0.6, 0.2);
    // Pfeifengras-Büschel (gelbgrün, teils strohig)
    var grasGeo = W.bueschel(9, 0.12, 0.3, 0.016, 6691, 0.45, 0.05, [0.05, 0.05, 0.02], [0.3, 0.34, 0.1]);
    var go = streuen(460, 7000, function () { var x = MX - 13 + zf() * 26, z = MZ - 13 + zf() * 26; if (!ok(x, z) || tuempelAbst(x, z) < 0.25 || arenaAbst(x, z) < AR + 0.5) return null; return zf() < glatt(0.5, 0.66, fbm(x * 0.5 + 70, z * 0.5, 3)) * 0.8 + 0.08 ? [x, z] : null; });
    setzen(grasGeo, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 0.28, 0.03), go, 0.8, 0.6, 0.25, [0.85, 0.85, 0.8]);
    // leuchtende Pilze: kleine Gruppen am Totholz und unter Bäumen, die Hüte glimmen türkis (nachts schön)
    var pt = [], pz = W.zufall(6699);
    for (var pk = 0; pk < 4; pk++) {
      var pa = pz() * 6.283, pd = pk ? 0.04 + pz() * 0.05 : 0, ph = 0.04 + pz() * 0.05, px = Math.cos(pa) * pd, pzz = Math.sin(pa) * pd;
      var ps = new T.CylinderGeometry(0.007, 0.009, ph, 6); ps.translate(px, ph / 2, pzz); var psc = []; for (i = 0; i < ps.attributes.position.count; i++) psc.push(0.75, 0.78, 0.7); ps.setAttribute('color', new T.Float32BufferAttribute(psc, 3)); pt.push({ g: ps, m: null });
      var hut = new T.SphereGeometry(0.022 + pz() * 0.012, 10, 5, 0, 6.283, 0, Math.PI / 2); hut.scale(1, 0.6, 1); hut.translate(px, ph, pzz); var hc = []; for (i = 0; i < hut.attributes.position.count; i++) hc.push(0.4, 0.95, 0.85); hut.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); pt.push({ g: hut, m: null });
    }
    var pilzOrte = (this.pilzOrte || []).filter(function (p) { return ok(p[0], p[1]); });
    pilzOrte = pilzOrte.concat(streuen(24, 1500, function () { var b = self.baumOrte[Math.floor(zf() * self.baumOrte.length)]; if (!b) return null; var ba = zf() * 6.283, bd = 0.35 + zf() * 0.5, x = b.x + Math.cos(ba) * bd, z = b.z + Math.sin(ba) * bd; return ok(x, z) && tuempelAbst(x, z) > 0.3 ? [x, z] : null; }));
    var pilzMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, emissive: 0x30c0a0, emissiveIntensity: 0.55 });
    setzen(W.zusammen(pt), pilzMat, pilzOrte, 0.9, 0.6, 0.15);
  };

  /* ---------- Stimmung: Nebelschwaden liegen flach über den Tümpeln (treiben ganz langsam), Irrlichter glimmen still ---------- */
  var NEBEL_TEX = null;
  Insel6.prototype.stimmung = function (szene, zf) {
    if (!NEBEL_TEX) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, 'rgba(255,255,255,0.7)'); v.addColorStop(0.5, 'rgba(255,255,255,0.28)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
      NEBEL_TEX = new T.CanvasTexture(c);
    }
    var nebel = this.nebel = [], self = this;
    TUEMPEL.forEach(function (t, n) {
      for (var k = 0; k < (t[2] > 1.1 ? 2 : 1); k++) {
        var m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: NEBEL_TEX, color: 0xe4ece0, transparent: true, opacity: 0.32, depthWrite: false }));
        m.rotation.x = -Math.PI / 2; var gr = t[2] * (2.4 + zf() * 0.8); m.scale.set(gr * 1.4, gr, 1); m.renderOrder = 4;
        m.userData = { x: t[0] + (zf() - 0.5) * t[2], z: t[1] + (zf() - 0.5) * t[2], p: zf() * 6 + n };
        m.position.set(m.userData.x, TY + 0.22 + k * 0.14, m.userData.z); szene.add(m); nebel.push(m);
      }
    });
    var irr = this.irr = [];
    [[0, 0.6, -0.3], [1, -0.4, 0.3], [2, 0.3, 0.5], [4, 0, 0], [5, -0.2, 0.1]].forEach(function (q, n) {
      var t = TUEMPEL[q[0]], s = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: n % 2 ? 0xa8ffd0 : 0xd8ffa0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.7 }));
      s.userData = { y: TY + 0.55 + zf() * 0.35, p: n * 1.7, gr: 0.36 + zf() * 0.12 };
      s.position.set(t[0] + q[1] * t[2], s.userData.y, t[1] + q[2] * t[2]); s.scale.setScalar(s.userData.gr); szene.add(s); irr.push(s);
      var kern = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.9 }));
      kern.scale.setScalar(0.32); s.add(kern);
    });
  };

  /* ---------- kleine Helfer: Glutschein (für Fenster, Laterne, Irrlichter) und Rauch ---------- */
  var GLUT_TEX = null, RAUCH_TEX = null;
  function glutTex() {
    if (GLUT_TEX) return GLUT_TEX;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,255,255,0.95)'); v.addColorStop(0.35, 'rgba(255,255,255,0.4)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    GLUT_TEX = new T.CanvasTexture(c); GLUT_TEX.colorSpace = T.SRGBColorSpace; return GLUT_TEX;
  }
  function rauchBauen(szene, x, y, z, gr, anz, hoch, dauer, farbe, dicht) {
    if (!RAUCH_TEX) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, 'rgba(255,255,255,0.8)'); v.addColorStop(0.55, 'rgba(255,255,255,0.3)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
      RAUCH_TEX = new T.CanvasTexture(c);
    }
    var wolken = [];
    for (var i = 0; i < anz; i++) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: RAUCH_TEX, color: farbe, transparent: true, depthWrite: false, opacity: 0 }));
      sp.userData = { t: i / anz * dauer, a: i * 2.4 }; szene.add(sp); wolken.push(sp);
    }
    return {
      tick: function (dt) {
        wolken.forEach(function (sp) {
          var u = sp.userData; u.t = (u.t + dt) % dauer; var f = u.t / dauer;
          sp.position.set(x + f * hoch * 0.35 + 0.15 * gr * Math.sin(f * 5 + u.a), y + f * hoch, z + 0.15 * gr * Math.cos(f * 4 + u.a));
          var s = gr * (0.5 + 1.7 * f); sp.scale.set(s, s, s);
          sp.material.opacity = dicht * Math.sin(Math.PI * Math.min(1, f * 1.3)) * (1 - 0.4 * f);
        });
      }
    };
  }

  KK.Insel6 = Insel6;
  (KK.INSELN_MEHR = KK.INSELN_MEHR || []).push({ nr: 6, mx: MX, mz: MZ, kueste: kueste, bauen: function (szene, renderer, welt, vorige, opts) { return new Insel6(szene, renderer, welt, vorige, opts); } });
})();
/* Kettenkrach – Insel 7: Die Piratenbucht.
   Sonnige Sandinsel südwestlich vom Nebelmoor (Steg von dort). Heller Strand mit Schaumkante und türkisem Flachwasser,
   im Nordwesten liegt in einer kleinen Bucht ein gestrandetes Piratenschiff auf der Seite (Loch im Rumpf, abgebrochener Mast,
   zerrissene schwarze Fahne), im Norden ein rot-weißer Leuchtturm auf einer Felsnase (die Lampe brennt, der Strahl dreht sich
   nicht). In der Mitte das Piratenlager: Lagerfeuer, Zelt aus altem Segeltuch, Fässer, Kisten, eine offene Schatztruhe,
   eine Kanone. Kokospalmen neigen sich übers Wasser, zwei türkise Lagunen im Süden, eine klare Quelle im Osten.
   Im Südwesten das Krabbenriff: ein Ring aus Riffsteinen mit Korallen – dort wartet Käpt’n Knack (Endgegner).
   Piraten-Wichte, Kokos-Werfer, Strandkrabben, ein Trupp Rotkrabben.
   Meldet sich bei KK.INSELN_MEHR an; Bausteine aus kette-welt.js (KK.WELT) und kette-inselbau.js (KK.INSELBAU). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form der Insel ---------- */
  var MX = 10, MZ = 103, BUCHT = -2.26;   // kleine Bucht im Nordwesten (dort liegt das Wrack)
  function randR(a) { var db = Math.atan2(Math.sin(a - BUCHT), Math.cos(a - BUCHT)); return 12.5 + 0.55 * Math.sin(3 * a + 0.4) + 0.35 * Math.sin(5 * a + 1.9) + 0.2 * Math.sin(8 * a + 0.7) - 1.5 * Math.exp(-db * db / 0.1); }
  function kueste(x, z) { var dx = x - MX, dz = z - MZ; return randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); }
  var X0 = MX - 15, Z0 = MZ - 15, GROESSE = 30;
  var KW = 0.56;                                                   // dort (Abstand zur Küste) steht das Meer am Strand
  var TY = 0.02;                                                   // Wasserspiegel der Lagunen
  var LAGUNEN = [[12.6, 110.4, 1.5, 0.7], [18.4, 108.2, 0.8, 2.3]];
  var AX = 5.5, AZ = 108.5, AR = 3.4, TOR = 0.5, TORW = -0.785;   // Krabbenriff, Eingang nach Nordosten
  var QX = 15.8, QZ = 106.2, QR = 0.95;                            // Süßwasser-Quelle
  var LX = 9.6, LZ = 91.9;                                         // Leuchtturm
  var FX = 8.8, FZ = 98.9;                                         // Lagerfeuer
  var ZX = 7.2, ZZ = 96.9;                                         // Zelt aus Segeltuch
  var WX = 3.6, WZ = 95.2, WR = 2.26, WL = 3.0, WB = 1.1, WH = 1.25;   // Wrack: Mitte, Richtung des Kiels, halbe Länge, halbe Breite, Tiefe
  var BX = -1.2, BZ = 101.2;                                       // Ruderboot am Strand
  var KAX = 4.9, KAZ = 97.6;                                       // Kanone
  var TRX = 7.4, TRZ = 100.4;                                      // Schatztruhe
  var FAX = 10.3, FAZ = 95.4;                                      // Fahnenmast
  var FAESSER = [[10.7, 96.7], [11.25, 97.0], [10.95, 96.25]], KISTEN = [[5.9, 99.5, 0.5], [5.5, 100.2, 0.4]];
  var WEG = [[16.6, 96.2], [14.5, 97.4], [12.0, 98.6], [9.8, 99.6]];
  var WEG2 = [[11.0, 100.5], [10.0, 102.8], [8.8, 104.6], [7.8, 106.0]];
  var WEG3 = [[12.0, 98.6], [14.0, 101.5], [15.2, 104.0]];
  var WEG4 = [[9.0, 97.7], [9.2, 95.6], [9.5, 93.4]];
  var PLAETZE = {
    wichte: [[12.8, 100.8, 9180], [6.0, 102.0, 9720], [14.6, 103.0, 10260], [8.2, 101.4, 10800], [11.2, 106.2, 11610], [18.0, 101.0, 12420]],
    krabben: [[16.4, 101.8, 15120], [0.8, 103.2, 16200], [10.2, 111.6, 17550], [19.6, 105.4, 18900], [7.6, 94.4, 21600]],
    werfer: [[12.6, 95.0, 12150], [15.6, 110.8, 18900]],
    rudel: [[2.6, 100.6, 12960], [3.6, 100.0, 12960], [2.0, 99.6, 13770], [3.0, 99.2, 13770]],
    knack: [AX + 0.2, AZ + 0.3, 36450]
  };
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function linie(L, x, z) { var m = 1e9; for (var i = 0; i < L.length - 1; i++) m = Math.min(m, W.segAbst(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1])); return m; }
  function wegAbst(x, z) { return Math.min(linie(WEG, x, z), linie(WEG2, x, z), linie(WEG3, x, z), linie(WEG4, x, z)); }
  function arenaAbst(x, z) { return Math.hypot(x - AX, z - AZ); }
  function quellAbst(x, z) { return Math.hypot(x - QX, z - QZ); }
  function lagerAbst(x, z) { return Math.hypot(x - 8.4, z - 98.4); }
  function lRand(t, a) { return t[2] * (1 + 0.16 * Math.sin(3 * a + t[3] * 2) + 0.08 * Math.sin(5 * a + t[3] * 3.1)); }
  function lAbst(t, x, z) { var dx = x - t[0], dz = z - t[1]; return Math.hypot(dx, dz) - lRand(t, Math.atan2(dz, dx)); }   // < 0: im Wasser
  function lagunenAbst(x, z) { var m = 1e9; for (var i = 0; i < LAGUNEN.length; i++) { var t = LAGUNEN[i]; if (Math.abs(x - t[0]) > t[2] * 1.3 + 3 || Math.abs(z - t[1]) > t[2] * 1.3 + 3) continue; m = Math.min(m, lAbst(t, x, z)); } return m; }
  var WSN = Math.sin(WR), WCS = Math.cos(WR);
  function wrackLokal(x, z) { var dx = x - WX, dz = z - WZ; return [dx * WSN + dz * WCS, dx * WCS - dz * WSN]; }   // [entlang des Kiels, quer (+ = zur See)]
  function wrackAbst(x, z) { var l = wrackLokal(x, z); return Math.hypot(Math.max(0, Math.abs(l[0]) - WL), Math.max(0, Math.abs(l[1]) - WB)); }

  var NACHBARN = [];   // Küsten der Nachbarinseln: wo eine davon näher ist, weicht der Seegrund nach unten aus
  function grund(x, z) {
    var ek = kueste(x, z);
    if (ek < -1) for (var i = 0; i < NACHBARN.length; i++) { var nk = NACHBARN[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
    return grundEigen(x, z);
  }
  function grundEigen(x, z) {
    var h = 0.26 + 0.07 * Math.sin(x * 0.31 + 0.5) * Math.cos(z * 0.27 - 0.3) + 0.04 * Math.sin(x * 0.8 - z * 0.6) + 0.08 * (fbm(x * 0.4 + 3, z * 0.4, 2) - 0.5);
    h += 0.05 * glatt(0.6, 0.85, fbm(x * 0.9 - 4, z * 0.9 + 6, 2));                                   // kleine Dünenbuckel
    h -= 0.03 * glatt(0.9, 0.2, wegAbst(x, z));                                                       // Trampelpfade
    var ad = arenaAbst(x, z); h += (0.14 - h) * glatt(AR + 1.2, AR - 0.2, ad);                       // Riffplatz: eben
    var la = lagerAbst(x, z); h += (0.24 - h) * glatt(3.0, 1.6, la);                                 // Lager: eben
    var qd = quellAbst(x, z); h += (0.2 - h) * glatt(QR + 1.6, QR + 0.5, qd); h -= 0.4 * glatt(QR, QR * 0.4, qd);   // Quellbecken
    var ld = lagunenAbst(x, z); if (ld < 0.9) h -= (h + 0.26) * glatt(0.7, -0.8, ld);               // Lagunen: Mulden bis unter den Wasserspiegel
    h += 0.3 * glatt(2.2, 0.8, Math.hypot(x - LX, z - LZ));                                           // Felsnase unter dem Leuchtturm
    var u = glatt(2.0, -1.7, kueste(x, z)); h = h * (1 - u) - 1.34 * u;
    return h;
  }
  function frei(self, x, z, r) {
    r = r || 0.3;
    if (kueste(x, z) < 0.95 + r) return false;
    if (lagunenAbst(x, z) < 0.1 + r) return false;                     // Lagunen
    if (quellAbst(x, z) < QR + 0.05 + r) return false;                 // Quelle
    var ad = arenaAbst(x, z);
    if (Math.abs(ad - AR) < r + 0.3) {   // Ring aus Riffsteinen um das Krabbenriff, Eingang im Nordosten
      var a = Math.atan2(z - AZ, x - AX), da = Math.atan2(Math.sin(a - TORW), Math.cos(a - TORW));
      if (Math.abs(da) > TOR - 0.04) return false;
    }
    var H = self.hindernisse;
    for (var i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
    return true;
  }

  function Insel7(szene, renderer, welt, vorige, opts) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    opts = opts || {};
    NACHBARN = [vorige.kueste].concat(opts.nachbar ? [opts.nachbar] : []);
    var self = this, zf = W.zufall(71120613);
    this.nr = 7; this.mx = MX; this.mz = MZ; this.R = 13.6; this.randR = randR;
    this.kueste = kueste; this.hindernisse = [];
    this.meiden = opts.meiden || function () { return false; };   // Platz für weitere Stege (nächste Insel)
    this.hoehe = function (x, z) { return grund(x, z); };
    this.frei = function (x, z, r) { return frei(self, x, z, r); };
    this.arena = { x: AX, z: AZ, r: AR };
    this.quelle = { x: QX, z: QZ, r: QR + 1.15, heim: [QX - 0.6, QZ - 2.1] };
    // Steg vom Nebelmoor: zuerst, damit Palmen, Steine und Gras seinen Platz frei lassen
    var hoeheBeide = function (x, z) { return vorige.kueste(x, z) > kueste(x, z) ? vorige.hoehe(x, z) : grund(x, z); };
    this.steg = new B.Steg(szene, zf, vorige, { mx: MX, mz: MZ, kueste: kueste }, hoeheBeide);
    var st = this.steg;
    Object.defineProperty(this, 'gesperrt', { get: function () { return st.gesperrt; } });
    this.platzFrei = function (x, z) { return !st.frisch(x, z) && !self.meiden(x, z); };
    this.baumOrte = [];
    this.holzTeile = []; this.eisenTeile = []; this.tuchTeile = [];   // alles Holz, Eisen, Tuch der Insel wird am Ende je zu einem Stück (Akku)
    this.palmenPlanen(zf);
    this.boden(szene, renderer, zf);
    this.lagunenBauen(szene, zf);
    this.quelleBauen(szene, zf);
    this.riff(szene, zf);
    this.lager(szene, zf);
    this.wrack(szene, zf);
    this.leuchtturm(szene, zf);
    this.ruderboot(szene, zf);
    this.dinge(szene, zf);
    this.stueckeFertig(szene);
    this.palmenBauen(szene, zf);
    this.pflanzen(szene, zf);
    this.wahrzeichen = [{ art: 'wrack', name: 'Barco naufragado', x: WX, z: WZ }, { art: 'leuchtturm', name: 'Faro', x: LX, z: LZ }];
    // für die Karte
    this.info = { nr: 7, name: 'La Cala Pirata', mx: MX, mz: MZ, randR: randR, bild: this.bodenBild, x0: X0, z0: Z0, groesse: GROESSE,
      baeume: this.palmen.map(function (b) { return [b[0], b[1], 1.3 * b[2]]; }), farbeBaum: '#2f7a26',
      orte: [{ art: 'quelle', x: QX, z: QZ }, { art: 'riff', x: AX, z: AZ, r: AR }],
      linien: [{ art: 'weg', punkte: WEG }, { art: 'weg', punkte: WEG2 }, { art: 'weg', punkte: WEG3 }, { art: 'weg', punkte: WEG4 }, { art: 'steg', punkte: st.linie }] };
    Object.defineProperty(this.info, 'offen', { get: function () { return !st.gesperrt; } });
    // Stimmung: klare Meeresluft, warme Sonne von oben, türkiser Schein vom Wasser; Treffer am Boden wirbeln hellen Sand auf
    this.licht = { nebel: 0xb6e0e8, oben: 0xfff2dc, unten: 0x5aa69c };
    this.bodenArt = { staub: 0xe6d2a2, splitter: 'strand' };
    // Spiel: Texte, Endgegner, Gegner (Grundstärke = Stärke auf Stufe 1)
    this.spiel = {
      titel: 'Isla 7: La Cala Pirata', klein: 'Duendes piratas, lanzacocos, cangrejos de playa, una pandilla de cangrejos rojos – y en el Arrecife de los Cangrejos espera el Capitán Tenaza.',
      der: 'La Cala Pirata', die: 'la Cala Pirata', hin: 'a la Cala Pirata', hinB: 'a la <b>Cala Pirata</b>',
      boss: { art: 'kaeptnKnack', p: PLAETZE.knack, dreh: 2.356, helfer: 'strandkrabbe',
        texte: { schild: 'Capitán Tenaza', den: 'al <b>Capitán Tenaza</b>', zum: 'el <b>Capitán Tenaza</b>', der: 'Capitán Tenaza', wo: 'espera en el Arrecife de los Cangrejos, al suroeste de la cala.', ort: 'Arrecife de los Cangrejos', ikon: '🦀' } },
      top: 21600,
      gegner: [].concat(
        PLAETZE.wichte.map(function (p) { return ['piratenwicht', p]; }),
        PLAETZE.krabben.map(function (p) { return ['strandkrabbe', p]; }),
        PLAETZE.werfer.map(function (p) { return ['kokoswerfer', p]; }),
        PLAETZE.rudel.map(function (p) { return ['rotkrabbe', p]; }))
    };
  }
  Insel7.prototype.oeffnen = function (an) { this.steg.oeffnen(an); };
  Insel7.prototype.tick = function (dt) {   // nur das Lagerfeuer flackert, Rauch steigt
    var t = (this.zeit = (this.zeit || 0) + dt);
    if (this.flammen) this.flammen.forEach(function (s, n) {
      var u = s.userData, f = 1 + 0.16 * Math.sin(t * 11 + n * 2.1) + 0.09 * Math.sin(t * 23 + n) + 0.05 * Math.sin(t * 37 + n * 3);
      s.scale.set(u.b * (1 + 0.06 * Math.sin(t * 17 + n)), u.h * f, 1); s.position.y = u.y + u.h * (f - 1) * 0.5;
      s.material.opacity = u.o * (0.85 + 0.15 * Math.sin(t * 19 + n * 1.3));
    });
    if (this.feuerSchein) this.feuerSchein.material.opacity = 0.32 + 0.05 * Math.sin(t * 9) + 0.03 * Math.sin(t * 21);
    if (this.rauch) this.rauch.tick(dt);
  };

  /* ---------- kleine Helfer ---------- */
  function farbig(g, c) { var n = g.attributes.position.count, a = []; for (var i = 0; i < n; i++) a.push(c[0], c[1], c[2]); g.setAttribute('color', new T.Float32BufferAttribute(a, 3)); return g; }
  function lage(px, py, pz, rx, ry, rz) { return new T.Matrix4().compose(new T.Vector3(px, py, pz), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')), new T.Vector3(1, 1, 1)); }
  function stab(von, nach, r0, r1, farbe, seg) {   // Rundholz/Seil von Punkt zu Punkt
    var d = new T.Vector3(nach[0] - von[0], nach[1] - von[1], nach[2] - von[2]), L = d.length(), g = new T.CylinderGeometry(r1, r0, L, seg || 8, 1); g.translate(0, L / 2, 0); farbig(g, farbe);
    return { g: g, m: new T.Matrix4().compose(new T.Vector3(von[0], von[1], von[2]), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)) };
  }
  function brett(liste, b, h, t, M, x, y, z, rx, ry, rz, farbe, zf) {   // Brett/Balken in einem Gruppen-Raum (M)
    var g = new T.BoxGeometry(b, h, t), f = 0.82 + zf() * 0.36; farbig(g, [farbe[0] * f, farbe[1] * f, farbe[2] * f]);
    var m = lage(x, y, z, rx, ry, rz); if (M) m.premultiply(M); liste.push({ g: g, m: m });
  }
  function toenen(mesh, f) { var c = mesh.geometry.attributes.color; for (var i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * f[0], c.getY(i) * f[1], c.getZ(i) * f[2]); c.needsUpdate = true; }
  function seepocken(mesh, unten, oben, rosa) {   // Felsen am Wasser: helle Seepocken und grüne Algen am Wasserrand (nur Eckfarben, keine Extra-Teile)
    var c = mesh.geometry.attributes.color, p = mesh.geometry.attributes.position;
    for (var i = 0; i < c.count; i++) {
      var y = p.getY(i), x = p.getX(i), z = p.getZ(i), band = glatt(unten - 0.15, unten + 0.1, y) * glatt(oben + 0.2, oben - 0.05, y);
      if (band <= 0) continue;
      var alge = glatt(0.5, 0.72, fbm(x * 3 + 7, z * 3 + y * 2, 2)) * band, pocke = vrausch(x * 26 + 3, z * 26 + y * 19) > 0.86 ? band * 0.45 : 0;
      var r = c.getX(i), gg = c.getY(i), b = c.getZ(i);
      r += (0.03 - r) * alge * 0.6; gg += (0.08 - gg) * alge * 0.6; b += (0.03 - b) * alge * 0.6;
      if (rosa) { var ro = glatt(0.58, 0.7, fbm(x * 2.5 - 3, z * 2.5 + y, 2)) * 0.45; r += (0.42 - r) * ro; gg += (0.16 - gg) * ro; b += (0.15 - b) * ro; }   // ein paar rosa Kalkalgen-Flecken
      r += (0.46 - r) * pocke; gg += (0.44 - gg) * pocke; b += (0.38 - b) * pocke;
      c.setXYZ(i, r, gg, b);
    }
    c.needsUpdate = true;
  }
  var GLUT_TEX = null, FLAMME_TEX = null, RAUCH_TEX = null, FLAGGE_TEX = null;
  function glutTex() {
    if (GLUT_TEX) return GLUT_TEX;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    v.addColorStop(0, 'rgba(255,255,255,0.95)'); v.addColorStop(0.35, 'rgba(255,255,255,0.4)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
    GLUT_TEX = new T.CanvasTexture(c); GLUT_TEX.colorSpace = T.SRGBColorSpace; return GLUT_TEX;
  }
  function flammeTex() {   // Flammenzunge: unten breit und hell, oben spitz und rot
    if (FLAMME_TEX) return FLAMME_TEX;
    var c = document.createElement('canvas'); c.width = 64; c.height = 128; var g = c.getContext('2d');
    var v = g.createLinearGradient(0, 128, 0, 0); v.addColorStop(0, 'rgba(255,250,210,1)'); v.addColorStop(0.3, 'rgba(255,200,80,0.95)'); v.addColorStop(0.65, 'rgba(255,110,30,0.7)'); v.addColorStop(1, 'rgba(200,40,10,0)');
    g.fillStyle = v; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(44, 40, 60, 70, 56, 100); g.bezierCurveTo(52, 122, 12, 122, 8, 100); g.bezierCurveTo(4, 70, 20, 40, 32, 2); g.fill();
    FLAMME_TEX = new T.CanvasTexture(c); FLAMME_TEX.colorSpace = T.SRGBColorSpace; return FLAMME_TEX;
  }
  function flaggeTex() {   // schwarze Piratenfahne: weißer Totenkopf mit gekreuzten Knochen, ausgefranst
    if (FLAGGE_TEX) return FLAGGE_TEX;
    var c = document.createElement('canvas'); c.width = 192; c.height = 128; var g = c.getContext('2d');
    g.fillStyle = '#121010'; g.fillRect(0, 0, 192, 128);
    g.fillStyle = 'rgba(60,50,45,0.5)'; for (var i = 0; i < 40; i++) g.fillRect((i * 53) % 192, (i * 37) % 128, 3, 1);
    g.strokeStyle = '#ece6d6'; g.lineCap = 'round'; g.lineWidth = 9;
    g.beginPath(); g.moveTo(66, 92); g.lineTo(126, 118); g.moveTo(126, 92); g.lineTo(66, 118); g.stroke();
    g.fillStyle = '#ece6d6'; [[62, 90], [62, 120], [130, 90], [130, 120]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], 7, 0, 7); g.fill(); });
    g.beginPath(); g.ellipse(96, 54, 30, 28, 0, 0, 7); g.fill(); g.fillRect(80, 66, 32, 22);
    g.fillStyle = '#121010'; g.beginPath(); g.ellipse(85, 54, 8, 9, 0, 0, 7); g.ellipse(107, 54, 8, 9, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(96, 62); g.lineTo(91, 72); g.lineTo(101, 72); g.closePath(); g.fill();
    g.fillRect(84, 80, 2, 8); g.fillRect(92, 80, 2, 8); g.fillRect(100, 80, 2, 8); g.fillRect(108, 80, 2, 8);
    FLAGGE_TEX = new T.CanvasTexture(c); FLAGGE_TEX.colorSpace = T.SRGBColorSpace; return FLAGGE_TEX;
  }
  function fahne(b, h, zerfetzt) {   // Fahnentuch (Ecke oben links am Mast), sanft gewellt, steht still; zerfetzt: Rand ausgefranst
    var g = new T.PlaneGeometry(b, h, 12, 6), pa = g.attributes.position;
    for (var i = 0; i < pa.count; i++) {
      var x = pa.getX(i) + b / 2, y = pa.getY(i), f = x / b;
      pa.setZ(i, 0.05 * Math.sin(f * 6.5) * f - 0.02 * f);
      if (zerfetzt && f > 0.6) pa.setX(i, pa.getX(i) - b * 0.18 * (f - 0.6) * (0.5 + 0.5 * Math.sin(y * 31 + f * 9)));
      pa.setY(i, y - 0.04 * f * f);
    }
    g.translate(b / 2, -h / 2, 0); g.computeVertexNormals();
    return g;
  }
  function rauchBauen(szene, x, y, z, gr, anz, hoch, dauer, farbe, dicht) {
    if (!RAUCH_TEX) {
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), v = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      v.addColorStop(0, 'rgba(255,255,255,0.8)'); v.addColorStop(0.55, 'rgba(255,255,255,0.3)'); v.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = v; g.fillRect(0, 0, 64, 64);
      RAUCH_TEX = new T.CanvasTexture(c);
    }
    var wolken = [];
    for (var i = 0; i < anz; i++) {
      var sp = new T.Sprite(new T.SpriteMaterial({ map: RAUCH_TEX, color: farbe, transparent: true, depthWrite: false, opacity: 0 }));
      sp.userData = { t: i / anz * dauer, a: i * 2.4 }; szene.add(sp); wolken.push(sp);
    }
    return {
      tick: function (dt) {
        wolken.forEach(function (sp) {
          var u = sp.userData; u.t = (u.t + dt) % dauer; var f = u.t / dauer;
          sp.position.set(x + f * hoch * 0.3 + 0.15 * gr * Math.sin(f * 5 + u.a), y + f * hoch, z + 0.15 * gr * Math.cos(f * 4 + u.a));
          var s = gr * (0.5 + 1.7 * f); sp.scale.set(s, s, s);
          sp.material.opacity = dicht * Math.sin(Math.PI * Math.min(1, f * 1.3)) * (1 - 0.4 * f);
        });
      }
    };
  }
  function wasserMat(farbe, deckkraft, key) {   // stilles Wasser mit feinen Ringen
    var wm = new T.MeshStandardMaterial({ color: farbe, roughness: 0.05, metalness: 0.05, envMapIntensity: 1.2, transparent: true, opacity: deckkraft, emissive: 0x0a3a38, emissiveIntensity: 0.3 });
    wm.onBeforeCompile = function (sh) {
      sh.uniforms.uZeit = W.U.uZeit;
      sh.vertexShader = 'varying vec2 vKkQ;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvKkQ = ( modelMatrix * vec4( position, 1.0 ) ).xz;');
      sh.fragmentShader = 'varying vec2 vKkQ;\nuniform float uZeit;\n' + sh.fragmentShader.replace('#include <normal_fragment_maps>', [
        '#include <normal_fragment_maps>',
        '{ vec2 g = vec2( sin( vKkQ.x * 6.0 + uZeit * 0.8 ), cos( vKkQ.y * 7.0 + uZeit * 0.9 ) ) * 0.025;',
        '  g += vec2( sin( ( vKkQ.x + vKkQ.y ) * 12.0 - uZeit * 1.3 ), cos( ( vKkQ.x - vKkQ.y ) * 10.0 + uZeit * 1.1 ) ) * 0.01;',
        '  normal = normalize( normal + ( viewMatrix * vec4( g.x, 0.0, g.y, 0.0 ) ).xyz ); }'].join('\n'));
    };
    wm.customProgramCacheKey = function () { return key; };
    return wm;
  }

  /* ---------- Palmen: am Strand, nach außen übers Wasser geneigt; ein paar im Inneren (nicht am Lager und am Riff) ---------- */
  Insel7.prototype.palmenPlanen = function (zf) {
    var alle = [], heime = [].concat(PLAETZE.wichte, PLAETZE.krabben, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.knack]), self = this;
    function ok(x, z, abst) {
      if (wegAbst(x, z) < 1.5 || arenaAbst(x, z) < AR + 1.4 || lagerAbst(x, z) < 3.6 || quellAbst(x, z) < QR + 1.2 || lagunenAbst(x, z) < 0.9 || !self.platzFrei(x, z)) return false;
      if (Math.hypot(x - LX, z - LZ) < 2.4 || wrackAbst(x, z) < 1.6 || Math.hypot(x - BX, z - BZ) < 2.0 || Math.hypot(x - QX + 0.6, z - QZ + 2.1) < 1.6) return false;
      if (heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.7; })) return false;
      return !alle.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < abst; });
    }
    for (var i = 0; i < 2000 && alle.length < 15; i++) {   // am Strand
      var a = zf() * 6.283, x = MX + Math.cos(a) * (randR(a) - 1.7 - zf() * 1.4), z = MZ + Math.sin(a) * (randR(a) - 1.7 - zf() * 1.4), k = kueste(x, z);
      if (k < 1.6 || k > 3.4) continue;
      if (ok(x, z, 2.8)) alle.push([x, z, 0.8 + zf() * 0.35, 1]);
    }
    for (i = 0; i < 600 && alle.length < 19; i++) {     // im Inneren, nur nördlich der Mitte (die Kronen verdecken sonst Grollo)
      var x2 = MX - 7 + zf() * 14, z2 = MZ - 8 + zf() * 7;
      if (kueste(x2, z2) > 3.6 && ok(x2, z2, 3.4)) alle.push([x2, z2, 0.85 + zf() * 0.25, 0]);
    }
    this.palmen = alle;
  };

  /* ---------- Boden: heller Strandsand mit Windrippeln, Grasflecken im Inneren, Trampelpfade mit Fußspuren, Asche am Feuer,
     nasser Sand und weiße Schaumkante am Wasser, türkises Flachwasser; im Riff dunkler, nasser Sand mit Pfützen ---------- */
  Insel7.prototype.boden = function (szene, r, zf) {
    var N = 1024, cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d');
    var bild = gx.createImageData(N, N), d = bild.data;
    var SAND = [0.6, 0.48, 0.3], HELL = [0.74, 0.64, 0.45], DUNKEL = [0.46, 0.35, 0.21], NASS = [0.3, 0.23, 0.14], NASS2 = [0.4, 0.32, 0.2];
    var WEGF = [0.47, 0.37, 0.23], GRAS = [0.1, 0.19, 0.04], GRAS2 = [0.2, 0.3, 0.07], ASCHE = [0.07, 0.065, 0.06], RIFFF = [0.3, 0.26, 0.2], PFUETZE = [0.07, 0.2, 0.2];
    var SCHAUM = [0.86, 0.9, 0.88], FLACH = [0.13, 0.56, 0.5], MITTEL = [0.035, 0.3, 0.36], TIEF = [0.02, 0.1, 0.17];
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * GROESSE;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * GROESSE, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -3.4) f = TIEF;
        else {
          var n1 = fbm(x * 0.26, z * 0.26, 3), n2 = fbm(x * 1.3 + 40, z * 1.3, 2), n3 = vrausch(x * 6, z * 6);
          f = mix(SAND, HELL, glatt(0.35, 0.75, n1) * 0.7);
          var rip = Math.sin((x * 0.82 + z * 0.57) * 10 + n1 * 8 + 1.5 * Math.sin(z * 0.8 - x * 0.3));                  // feine Windrippel
          f = mix(f, rip > 0 ? HELL : DUNKEL, Math.abs(rip) * 0.13 * glatt(0.3, 0.55, fbm(x * 0.4 + 9, z * 0.4, 2)));
          f = mix(f, [f[0] * 1.06, f[1] * 1.05, f[2] * 1.03], n3 * 0.5);
          var gras = glatt(0.58, 0.72, fbm(x * 0.5 + 70, z * 0.5, 3)) * glatt(2.6, 4.5, k);                                // etwas Gras im Inneren
          f = mix(f, mix(GRAS, GRAS2, n2 * 0.7 + n3 * 0.3), gras * 0.7);
          var wr = wegAbst(x, z) + (n2 - 0.5) * 0.3;
          if (wr < 0.85) f = mix(f, mix(WEGF, DUNKEL, n3 * 0.3), glatt(0.85, 0.4, wr) * 0.7);                                // Trampelpfade
          var la = lagerAbst(x, z);
          if (la < 3.4) f = mix(f, mix(WEGF, DUNKEL, n2 * 0.6), glatt(3.4, 2.0, la + (n2 - 0.5) * 0.8) * 0.55);            // zertrampelt am Lager
          var fd = Math.hypot(x - FX, z - FZ); if (fd < 1.0) f = mix(f, ASCHE, glatt(1.0, 0.35, fd + (n3 - 0.5) * 0.2) * 0.9);   // Asche am Feuer
          var ad = arenaAbst(x, z);
          if (ad < AR + 0.8) {   // Riffplatz: nasser, dunkler Sand, flache Felsplatten, kleine Pfützen
            var rf = mix(NASS2, RIFFF, glatt(0.55, 0.7, fbm(x * 1.1 + 5, z * 1.1, 2)));
            rf = mix(rf, PFUETZE, glatt(0.66, 0.72, fbm((x - AX) * 1.4 + 9, (z - AZ) * 1.4, 2)) * 0.85);
            f = mix(f, rf, glatt(AR + 0.8, AR - 0.3, ad) * 0.9);
          }
          var ld = lagunenAbst(x, z);
          if (ld < 1.2) { f = mix(f, NASS2, glatt(1.2, 0.2, ld) * 0.7); f = mix(f, HELL, glatt(0.1, -0.6, ld) * 0.85); }   // nasser Rand, heller Grund
          var qd = quellAbst(x, z);
          if (qd < QR + 2.0) f = mix(f, mix(GRAS, GRAS2, n3), glatt(QR + 2.0, QR + 0.6, qd + (n2 - 0.5) * 0.5) * 0.8);
          if (k < 2.4) {
            f = mix(f, mix(NASS2, NASS, glatt(1.4, KW + 0.1, k)), glatt(2.2, KW + 0.5, k + (n1 - 0.5) * 0.5) * 0.85);      // nasser Sand am Wasser
            var sw = k - KW - 0.07 * Math.sin(x * 2.3 + z * 1.7) - 0.05 * (n2 - 0.5);
            f = mix(f, SCHAUM, glatt(0.12, 0.0, Math.abs(sw - 0.05)) * 0.7);                                                    // Schaumkante
            f = mix(f, k > KW - 1.6 ? mix(FLACH, MITTEL, glatt(KW - 0.1, KW - 1.6, k)) : mix(MITTEL, TIEF, glatt(KW - 1.6, -3.4, k)), glatt(KW - 0.02, KW - 0.3, k));
          }
        }
        d[o] = Math.min(255, Math.pow(f[0], 1 / 2.2) * 255); d[o + 1] = Math.min(255, Math.pow(f[1], 1 / 2.2) * 255); d[o + 2] = Math.min(255, Math.pow(f[2], 1 / 2.2) * 255); d[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    // feine Dinge: Fußspuren auf den Pfaden, Krabbenspuren, Muscheln, Seetang an der Wasserkante, Kiesel
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 2048; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 2048, 2048);
    function wp(x, z) { return [(x - X0) / GROESSE * 2048, (z - Z0) / GROESSE * 2048]; }
    g2.fillStyle = 'rgba(92,66,36,0.3)';
    [WEG, WEG2, WEG3, WEG4].forEach(function (L) {   // Stiefelabdrücke: zwei Reihen ovaler Spuren
      for (var i = 0; i < L.length - 1; i++) {
        var a0 = L[i], a1 = L[i + 1], len = Math.hypot(a1[0] - a0[0], a1[1] - a0[1]), wl = Math.atan2(a1[1] - a0[1], a1[0] - a0[0]);
        for (var s = 0.25; s < len; s += 0.42) {
          var sx = a0[0] + (a1[0] - a0[0]) * s / len, sz = a0[1] + (a1[1] - a0[1]) * s / len, seite = (Math.round(s / 0.42) % 2 ? 1 : -1) * 0.12;
          var q = wp(sx - Math.sin(wl) * seite, sz + Math.cos(wl) * seite);
          g2.beginPath(); g2.ellipse(q[0], q[1], 4.6, 2.4, wl, 0, 7); g2.fill();
        }
      }
    });
    g2.fillStyle = 'rgba(80,58,30,0.35)';
    for (var i2 = 0; i2 < 16; i2++) {   // Krabbenspuren: Reihen feiner Pünktchen, seitwärts über den Strand
      var ka = zf() * 6.283, kr = randR(ka) - 1.2 - zf() * 2.5, kx = MX + Math.cos(ka) * kr, kz = MZ + Math.sin(ka) * kr, kw = ka + 1.57 + (zf() - 0.5) * 0.8;
      for (var sp = 0; sp < 26; sp++) {
        kx += Math.cos(kw) * 0.09; kz += Math.sin(kw) * 0.09; kw += (zf() - 0.5) * 0.15;
        if (kueste(kx, kz) < KW + 0.2) break;
        var kp = wp(kx, kz), qx = -Math.sin(kw) * 6, qz = Math.cos(kw) * 6;
        g2.fillRect(kp[0] + qx, kp[1] + qz, 1.6, 1.6); g2.fillRect(kp[0] - qx, kp[1] - qz, 1.6, 1.6);
      }
    }
    g2.lineCap = 'round';
    for (i2 = 0; i2 < 140; i2++) {   // Seetang: dunkle, wellige Strähnen dicht an der Wasserkante
      var ta = zf() * 6.283, tr = randR(ta) - KW - 0.15 - zf() * 0.5, tx = MX + Math.cos(ta) * tr, tz = MZ + Math.sin(ta) * tr;
      if (kueste(tx, tz) < KW + 0.08) continue;
      var tp = wp(tx, tz), tw = ta + 1.57 + (zf() - 0.5) * 0.6, tl = 8 + zf() * 18;
      g2.strokeStyle = zf() < 0.5 ? 'rgba(40,52,18,0.8)' : 'rgba(70,50,20,0.75)'; g2.lineWidth = 1.5 + zf() * 1.6;
      g2.beginPath(); g2.moveTo(tp[0], tp[1]);
      for (var tt = 1; tt <= 5; tt++) g2.lineTo(tp[0] + Math.cos(tw) * tl * tt / 5 + Math.sin(tt * 1.9 + i2) * 2.2, tp[1] + Math.sin(tw) * tl * tt / 5 + Math.cos(tt * 2.3 + i2) * 2.2);
      g2.stroke();
    }
    for (i2 = 0; i2 < 1800; i2++) {   // Kiesel und Muschelbruch am Strand
      var mx_ = X0 + zf() * GROESSE, mz_ = Z0 + zf() * GROESSE, mk = kueste(mx_, mz_);
      if (!(mk > KW + 0.1 && mk < 2.6) || zf() < 0.3) continue;
      var mq = wp(mx_, mz_);
      if (zf() < 0.55) { g2.globalAlpha = 0.85; g2.fillStyle = ['#f6ecde', '#f2d8c8', '#fff6e6', '#e8c0a8'][i2 % 4]; var mw = zf() * 6.283; g2.beginPath(); g2.moveTo(mq[0], mq[1]); g2.arc(mq[0], mq[1], 2.4 + zf() * 2.4, mw, mw + 1.9); g2.closePath(); g2.fill(); }
      else { var r2 = 1.0 + zf() * 2.2; g2.globalAlpha = 0.8; g2.fillStyle = ['#9a8a72', '#7a6a54', '#bcae94'][i2 % 3]; g2.beginPath(); g2.ellipse(mq[0], mq[1], r2, r2 * 0.75, zf() * 3, 0, 7); g2.fill(); }
    }
    g2.globalAlpha = 1;
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, GROESSE, 190, grund, 0.5);
  };

  /* ---------- Lagunen: klares, türkises Wasser über hellem Sand, ein paar Seesterne am Grund ---------- */
  Insel7.prototype.lagunenBauen = function (szene, zf) {
    var wasser = [];
    LAGUNEN.forEach(function (t) {
      var wg = new T.CircleGeometry(1, 44), wpa = wg.attributes.position;
      for (var i = 1; i < wpa.count; i++) { var wa = Math.atan2(wpa.getY(i), wpa.getX(i)), rr = lRand(t, -wa) + 0.14; wpa.setXY(i, Math.cos(wa) * rr, Math.sin(wa) * rr); }   // nach dem Drehen zeigt y nach −z: Winkel spiegeln
      var wc = [0.55, 0.85, 0.82]; for (i = 1; i < wpa.count; i++) wc.push(1, 1, 1);   // Mitte tiefer (dunkler)
      wg.setAttribute('color', new T.Float32BufferAttribute(wc, 3));
      wg.rotateX(-Math.PI / 2); wg.translate(t[0], TY, t[1]); wasser.push({ g: wg, m: null });
    });
    var wm = wasserMat(0x46d8c8, 0.62, 'kk-lagune7'); wm.vertexColors = true;
    var m = new T.Mesh(W.zusammen(wasser), wm); m.receiveShadow = true; szene.add(m);
  };

  /* ---------- Quelle: klares Süßwasser zwischen hellen Steinen, Gras und Farn ringsum (der Heilplatz) ---------- */
  Insel7.prototype.quelleBauen = function (szene, zf) {
    var wg = new T.CircleGeometry(QR + 0.06, 40), wpa = wg.attributes.position;
    for (var i = 1; i < wpa.count; i++) { var wx = wpa.getX(i), wy = wpa.getY(i), wa = Math.atan2(wy, wx), wk = 1 + 0.07 * Math.sin(wa * 3 + 1.4) + 0.04 * Math.sin(wa * 5); wpa.setXY(i, wx * wk, wy * wk); }
    var qc = [0.35, 0.45, 0.48]; for (i = 1; i < wpa.count; i++) qc.push(1, 1, 0.96);
    wg.setAttribute('color', new T.Float32BufferAttribute(qc, 3)); wg.rotateX(-Math.PI / 2); wg.translate(QX, 0.0, QZ);
    var wm = wasserMat(0x2a9a94, 0.85, 'kk-quelle7'); wm.vertexColors = true;
    szene.add(new T.Mesh(wg, wm));
    this.hindernisse.push({ x: QX, z: QZ, r: QR + 0.05 });
    var orte = [], ruhe = Math.atan2(-2.1, -0.6);
    for (i = 0; i < 11; i++) { var qa = i / 11 * 6.283 + zf() * 0.3; if (Math.abs(Math.atan2(Math.sin(qa - ruhe), Math.cos(qa - ruhe))) < 0.6 || !this.platzFrei(QX + Math.cos(qa) * (QR + 0.15), QZ + Math.sin(qa) * (QR + 0.15))) continue; orte.push([QX + Math.cos(qa) * (QR + 0.15), QZ + Math.sin(qa) * (QR + 0.15), 0.13 + zf() * 0.1, i * 2.9]); }   // Seite zum Ruheplatz bleibt frei
    var st = W.felsenBauen(szene, zf, orte, grund, kueste, this.hindernisse, [0.14, 0.26, 0.06], 0.95);
    toenen(st, [1.12, 1.04, 0.9]);
  };

  /* ---------- Krabbenriff: Ring aus Riffsteinen (zur Kamera hin niedrig, hinten hoch – so sieht man immer hinein), darauf
     bunte Korallen, Seepocken und rosa Kalkalgen; am Eingang zwei große Riffsteine ---------- */
  Insel7.prototype.riff = function (szene, zf) {
    var nL = 20, bogen = 2 * Math.PI - 2 * TOR, steine = [], korallen = [], hirn = [];
    for (var i = 0; i < nL; i++) {
      var a = TORW + TOR + bogen * (i + 0.5) / nL, hinten = glatt(0.35, -0.6, Math.sin(a));   // Math.sin(a) > 0: Seite zur Kamera
      var rad = AR + (zf() - 0.5) * 0.12, x = AX + Math.cos(a) * rad, z = AZ + Math.sin(a) * rad, gr = 0.24 + 0.26 * hinten + zf() * 0.08;
      steine.push([x, z, gr, i * 3.1]);
      if (zf() < 0.65) { var a2 = a + 0.08, g2 = 0.16 + 0.16 * hinten; steine.push([AX + Math.cos(a2) * (AR + 0.45), AZ + Math.sin(a2) * (AR + 0.45), g2, i * 7.7]); }
      var nk = 1 + Math.round(hinten * 1.6 + zf() * 0.8);
      for (var k = 0; k < nk; k++) {
        var kx = x + (zf() - 0.5) * gr * 0.9, kz = z + (zf() - 0.5) * gr * 0.9, ky = grund(kx, kz) + gr * 0.62;
        if (zf() < 0.65) korallen.push([kx, ky, kz, (0.5 + 0.55 * hinten) * (0.75 + zf() * 0.5)]); else hirn.push([kx, ky - 0.04, kz, (0.6 + 0.4 * hinten) * (0.7 + zf() * 0.4)]);
      }
    }
    [-1, 1].forEach(function (s) { var ga = TORW + s * (TOR + 0.1); steine.push([AX + Math.cos(ga) * (AR + 0.1), AZ + Math.sin(ga) * (AR + 0.1), 0.46, s * 9]); });
    var fm = W.felsenBauen(szene, zf, steine, grund, kueste, this.hindernisse, [0.1, 0.22, 0.12], 0.72);
    toenen(fm, [1.0, 0.94, 0.88]); seepocken(fm, 0.05, 0.5, true);
    // Geweihkorallen: verzweigte Äste, unten dunkler, Spitzen hell (die Farbe kommt je Koralle dazu)
    var ast = [], zk = W.zufall(7711);
    function zweig(x0, y0, z0, dx, dy, dz, len, r0, tiefe) {
      var d = new T.Vector3(dx, dy, dz).normalize(), g = new T.CylinderGeometry(r0 * 0.55, r0, len, 6, 1); g.translate(0, len / 2, 0);
      var pa = g.attributes.position, c = [];
      for (var j = 0; j < pa.count; j++) { var h = (pa.getY(j) / len) * 0.4 + (3 - tiefe) * 0.2; c.push(0.45 + h * 0.6, 0.45 + h * 0.6, 0.45 + h * 0.6); }
      g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
      ast.push({ g: g, m: new T.Matrix4().compose(new T.Vector3(x0, y0, z0), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d), new T.Vector3(1, 1, 1)) });
      var e = [x0 + d.x * len, y0 + d.y * len, z0 + d.z * len];
      if (tiefe > 0) for (var n = 0; n < 2 + (tiefe > 1 ? 1 : 0); n++) { var wa = zk() * 6.283, sp = 0.5 + zk() * 0.4; zweig(e[0], e[1], e[2], d.x + Math.cos(wa) * sp, d.y, d.z + Math.sin(wa) * sp, len * 0.72, r0 * 0.6, tiefe - 1); }
      else { var kn = new T.SphereGeometry(r0 * 0.75, 6, 4); kn.translate(e[0], e[1], e[2]); farbig(kn, [1.05, 1.05, 1.05]); ast.push({ g: kn, m: null }); }
    }
    for (var s = 0; s < 3; s++) { var wa0 = s / 3 * 6.283; zweig(Math.cos(wa0) * 0.03, 0, Math.sin(wa0) * 0.03, Math.cos(wa0) * 0.35, 1, Math.sin(wa0) * 0.35, 0.13, 0.03, 2); }
    var korGeo = W.zusammen(ast), farben = [[1.0, 0.36, 0.42], [1.0, 0.55, 0.22], [0.72, 0.36, 0.9], [1.0, 0.82, 0.3], [0.32, 0.8, 0.78]];
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color();
    var km = new T.InstancedMesh(korGeo, KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 'grob', 0.002, 0.5, 0.25), Math.max(1, korallen.length));
    korallen.forEach(function (p, n) { var f = farben[n % farben.length]; Q.setFromEuler(E.set((zf() - 0.5) * 0.3, zf() * 6.283, (zf() - 0.5) * 0.3)); M4.compose(P.set(p[0], p[1], p[2]), Q, S.set(p[3], p[3], p[3])); km.setMatrixAt(n, M4); km.setColorAt(n, c.setRGB(f[0] * 0.55, f[1] * 0.55, f[2] * 0.55)); });
    km.count = korallen.length; km.castShadow = true; km.computeBoundingSphere(); szene.add(km);
    // Hirnkorallen: runde Polster mit gewundenen Rillen
    var hg = new T.SphereGeometry(0.16, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), hp = hg.attributes.position, hc = [], v = new T.Vector3();
    for (var j = 0; j < hp.count; j++) { v.fromBufferAttribute(hp, j); var rille = Math.sin(v.x * 70 + Math.sin(v.z * 55) * 2.2); var f2 = 1 + 0.05 * rille; hp.setXYZ(j, v.x * f2, v.y * f2 * 0.8, v.z * f2); var hl = 0.6 + 0.25 * rille; hc.push(hl, hl * 0.92, hl * 0.8); }
    hg.setAttribute('color', new T.Float32BufferAttribute(hc, 3)); hg.computeVertexNormals();
    var hm = new T.InstancedMesh(hg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), Math.max(1, hirn.length));
    hirn.forEach(function (p, n) { var f = [[0.75, 0.6, 0.3], [0.5, 0.62, 0.3], [0.8, 0.45, 0.4]][n % 3]; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); M4.compose(P.set(p[0], p[1], p[2]), Q, S.set(p[3], p[3], p[3])); hm.setMatrixAt(n, M4); hm.setColorAt(n, c.setRGB(f[0], f[1], f[2])); });
    hm.count = hirn.length; hm.castShadow = true; hm.computeBoundingSphere(); szene.add(hm);
  };

  /* ---------- Piratenlager: Lagerfeuer im Steinring, Zelt aus geflicktem Segeltuch, Fässer, Kisten, offene Schatztruhe,
     eine Kanone mit Kugeln, ein Fahnenmast mit Piratenfahne, zwei Baumstämme zum Sitzen ---------- */
  Insel7.prototype.lager = function (szene, zf) {
    var H = this.hindernisse, HT = this.holzTeile, ET = this.eisenTeile, TT = this.tuchTeile, i, j;
    var HOLZ = [0.26, 0.17, 0.09], HOLZ2 = [0.34, 0.23, 0.12], DUNKEL = [0.1, 0.07, 0.04], SEIL = [0.36, 0.3, 0.18], EISEN = [0.09, 0.09, 0.1];
    // Feuerstelle: Steinring, Scheite wie ein kleines Zelt, Flammen, Glut-Schein am Boden, Rauch
    var ring = [];
    for (i = 0; i < 9; i++) { var a = i / 9 * 6.283 + zf() * 0.3; ring.push([FX + Math.cos(a) * 0.5, FZ + Math.sin(a) * 0.5, 0.11 + zf() * 0.05, i * 3]); }
    var rs = W.felsenBauen(szene, zf, ring, grund, kueste, [], [0.2, 0.2, 0.18], 0.75); toenen(rs, [0.85, 0.8, 0.76]);
    H.push({ x: FX, z: FZ, r: 0.62 });
    var fy = grund(FX, FZ);
    for (i = 0; i < 5; i++) {
      var sa = i / 5 * 6.283 + 0.3, g = stab([FX + Math.cos(sa) * 0.34, fy + 0.02, FZ + Math.sin(sa) * 0.34], [FX + Math.cos(sa) * 0.04, fy + 0.36, FZ + Math.sin(sa) * 0.04], 0.04, 0.03, [0.06, 0.045, 0.03]);
      var gp = g.g.attributes.position, gc = g.g.attributes.color; for (j = 0; j < gp.count; j++) { var hy = gp.getY(j) / 0.45; gc.setXYZ(j, 0.05 + 0.14 * (1 - hy), 0.04 + 0.08 * (1 - hy), 0.03 + 0.03 * (1 - hy)); }   // oben verkohlt
      HT.push(g);
    }
    var flammen = this.flammen = [];
    [[0.62, 0.9, 0.0, 0xff8a30, 0.85], [0.42, 0.62, 0.0, 0xffd060, 0.95], [0.32, 0.5, 0.12, 0xff6020, 0.75], [0.3, 0.46, -0.12, 0xffa040, 0.8]].forEach(function (q, n) {
      var s = new T.Sprite(new T.SpriteMaterial({ map: flammeTex(), color: q[3], transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: q[4] }));
      s.userData = { b: q[0], h: q[1], y: fy + 0.12 + q[1] * 0.5, o: q[4] }; s.position.set(FX + q[2], s.userData.y, FZ + q[2] * 0.5); s.scale.set(q[0], q[1], 1); szene.add(s); flammen.push(s);
    });
    var schein = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xff9a40, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 })); schein.position.set(FX, fy + 0.5, FZ); schein.scale.set(1.8, 1.8, 1); szene.add(schein);
    var boden = new T.Mesh(new T.PlaneGeometry(3.2, 3.2), new T.MeshBasicMaterial({ map: glutTex(), color: 0xff8a30, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.34, polygonOffset: true, polygonOffsetFactor: -2 }));
    boden.rotation.x = -Math.PI / 2; boden.position.set(FX, fy + 0.03, FZ); szene.add(boden); this.feuerSchein = boden;
    this.rauch = rauchBauen(szene, FX, fy + 0.8, FZ, 0.32, 5, 2.0, 4.5, 0x8a8680, 0.2);
    // Sitz-Stämme am Feuer
    [[7.55, 99.75, 0.65], [10.15, 98.2, 1.9]].forEach(function (l) {
      var la = l[2], lx = l[0], lz = l[1], ly = grund(lx, lz) + 0.12, ex = Math.cos(la) * 0.5, ez = Math.sin(la) * 0.5;
      var g = stab([lx - ex, ly, lz - ez], [lx + ex, ly, lz + ez], 0.13, 0.12, HOLZ2, 10); HT.push(g);
      [-1, 1].forEach(function (s) { var sc = new T.CircleGeometry(0.12, 10); farbig(sc, [0.5, 0.38, 0.22]); var m = new T.Matrix4().compose(new T.Vector3(lx + ex * s * 1.002, ly, lz + ez * s * 1.002), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(ex * s, 0, ez * s).normalize()), new T.Vector3(1, 1, 1)); HT.push({ g: sc, m: m }); });
      H.push({ x: lx, z: lz, r: 0.3 }); H.push({ x: lx + ex * 0.7, z: lz + ez * 0.7, r: 0.18 }); H.push({ x: lx - ex * 0.7, z: lz - ez * 0.7, r: 0.18 });
    });
    // Zelt: zwei Pfosten, Firststange, Segeltuch schräg nach hinten bis auf den Boden, vorn ein kurzes Vordach; geflickt
    var zy = grund(ZX, ZZ), dreh = Math.atan2(FX - ZX, FZ - ZZ), ZM = lage(ZX, zy, ZZ, 0, dreh, 0);
    [-1, 1].forEach(function (s) { var p = stab([s * 0.95, -0.05, 0.25], [s * 0.95, 1.42, 0.25], 0.05, 0.04, HOLZ); p.m.premultiply(ZM); HT.push(p); });
    var first = stab([-1.05, 1.36, 0.25], [1.05, 1.36, 0.25], 0.04, 0.04, HOLZ2); first.m.premultiply(ZM); HT.push(first);
    function tuch(z0, y0, z1, y1, durchh) {   // Tuchbahn von (z0,y0) nach (z1,y1), quer über x = −1.08..1.08
      var NX = 14, NZ = 8, P = [], C = [], I = [];
      for (var a = 0; a <= NZ; a++) for (var b = 0; b <= NX; b++) {
        var u = a / NZ, xx = -1.08 + 2.16 * b / NX, zz = z0 + (z1 - z0) * u, yy = y0 + (y1 - y0) * u - durchh * Math.sin(Math.PI * u) * (1 - Math.pow(xx / 1.1, 2));
        P.push(xx, yy, zz);
        var fx = Math.floor((xx + 1.08) / 0.42), fzz = Math.floor(u * 4), w = W.hash2(fx + 7, fzz + Math.round(z0 * 10)), c = [0.5, 0.45, 0.35];
        if (w > 0.82) c = [0.42, 0.3, 0.17]; else if (w > 0.72) c = [0.48, 0.14, 0.09];   // Flicken (braun, verblichenes Rot)
        var dreck = 0.75 + 0.25 * glatt(0.0, 0.25, yy) + 0.06 * vrausch(xx * 6, u * 9);
        C.push(c[0] * dreck, c[1] * dreck, c[2] * dreck);
      }
      for (a = 0; a < NZ; a++) for (b = 0; b < NX; b++) { var q = a * (NX + 1) + b, r = q + NX + 1; I.push(q, r, q + 1, q + 1, r, r + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      TT.push({ g: g, m: ZM.clone() });
    }
    tuch(0.25, 1.38, -1.12, 0.03, 0.1); tuch(0.25, 1.38, 0.8, 1.02, 0.04);
    var rolle = new T.CylinderGeometry(0.14, 0.14, 0.85, 10); rolle.rotateZ(Math.PI / 2); rolle.translate(-0.3, 0.14, -0.45); farbig(rolle, [0.32, 0.1, 0.07]); TT.push({ g: rolle, m: ZM.clone() });   // Schlafrolle
    [-1, 1].forEach(function (s) { var sl = stab([s * 1.0, 1.36, 0.28], [s * 1.6, 0.0, 1.0], 0.009, 0.009, SEIL, 4); sl.m.premultiply(ZM); HT.push(sl); var pf = stab([s * 1.6, -0.08, 1.0], [s * 1.6, 0.12, 1.0], 0.025, 0.02, HOLZ, 5); pf.m.premultiply(ZM); HT.push(pf); });
    [[0, -0.42, 0.95], [-0.95, 0.25, 0.12], [0.95, 0.25, 0.12]].forEach(function (p) { var w = new T.Vector3(p[0], 0, p[1]).applyMatrix4(ZM); H.push({ x: w.x, z: w.z, r: p[2] }); });
    this.baumOrte.push({ x: ZX, z: ZZ, y: 0.9, r: 1.3 });
    // Fässer: gewölbte Dauben, eiserne Reifen, Deckel
    var pr = [], FH = 0.62; for (i = 0; i <= 10; i++) { var t = i / 10; pr.push(new T.Vector2(0.2 + 0.05 * Math.sin(Math.PI * t), t * FH)); }
    function fassGeo() {
      var g = new T.LatheGeometry(pr, 16), pa = g.attributes.position, col = [];
      for (var k = 0; k < pa.count; k++) {
        var y = pa.getY(k) / FH, a = Math.atan2(pa.getZ(k), pa.getX(k)), dauge = Math.floor((a + Math.PI) / 6.283 * 16 + 0.5), hl = 0.75 + 0.3 * W.hash2(dauge, 3);
        var reif = Math.abs(y - 0.1) < 0.05 || Math.abs(y - 0.9) < 0.05 || Math.abs(y - 0.33) < 0.04 || Math.abs(y - 0.67) < 0.04;
        if (reif) col.push(0.07, 0.065, 0.06); else col.push(0.3 * hl, 0.19 * hl, 0.1 * hl);
      }
      g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      var de = new T.CircleGeometry(0.2, 16); de.rotateX(-Math.PI / 2); de.translate(0, FH - 0.02, 0); farbig(de, [0.22, 0.14, 0.07]);
      return W.zusammen([{ g: g, m: null }, { g: de, m: null }]);
    }
    FAESSER.forEach(function (f, n) {
      var y = grund(f[0], f[1]) - 0.02, liegt = n === 2;
      HT.push({ g: fassGeo(), m: liegt ? lage(f[0], y + 0.24, f[1], Math.PI / 2, 0.9, 0) : lage(f[0], y, f[1], 0, zf() * 6, 0) });
      H.push({ x: f[0], z: f[1], r: 0.27 });
    });
    // Kisten: Bretterkasten mit dunklen Kanten-Leisten und Querstrebe
    KISTEN.forEach(function (k, n) {
      var gr = k[2], ky = grund(k[0], k[1]), KM = lage(k[0], ky, k[1], 0, 0.4 + n * 0.7, 0);
      brett(HT, gr, gr, gr, KM, 0, gr / 2, 0, 0, 0, 0, HOLZ2, zf);
      var e = gr / 2, l = 0.05;
      [[-e, -e], [e, -e], [-e, e], [e, e]].forEach(function (p) {
        brett(HT, l, gr + 0.01, l, KM, p[0], gr / 2, p[1], 0, 0, 0, DUNKEL, zf);
        brett(HT, gr + 0.01, l, l, KM, 0, p[0] < 0 ? 0.02 : gr - 0.02, p[1], 0, 0, 0, DUNKEL, zf);
        brett(HT, l, l, gr + 0.01, KM, p[1], p[0] < 0 ? 0.02 : gr - 0.02, 0, 0, 0, 0, DUNKEL, zf);
      });
      brett(HT, l * 0.8, gr * 1.3, 0.03, KM, 0, gr / 2, e + 0.01, 0, 0, 0.78, DUNKEL, zf);
      H.push({ x: k[0], z: k[1], r: gr * 0.72 });
    });
    var kl = KISTEN[0]; brett(HT, 0.3, 0.3, 0.3, lage(kl[0], grund(kl[0], kl[1]) + kl[2], kl[1], 0, 1.1, 0), 0, 0.15, 0, 0, 0, 0, HOLZ, zf);   // kleine Kiste obendrauf
    // Schatztruhe: offen, voller Gold, ein paar Münzen und Edelsteine davor im Sand
    var ty = grund(TRX, TRZ), tdreh = Math.atan2(FX - TRX, FZ - TRZ), TM = lage(TRX, ty, TRZ, 0, tdreh, 0), ROT = [0.24, 0.07, 0.04];
    brett(HT, 0.74, 0.38, 0.46, TM, 0, 0.19, 0, 0, 0, 0, ROT, zf);
    [-0.25, 0.25].forEach(function (x) { brett(ET, 0.06, 0.4, 0.48, TM, x, 0.2, 0, 0, 0, 0, EISEN, zf); });
    var dk = new T.CylinderGeometry(0.23, 0.23, 0.74, 14, 1, false, 0, Math.PI); dk.rotateZ(Math.PI / 2); dk.translate(0, 0, 0.23); farbig(dk, ROT);   // Deckel: Scharnier hinten oben, weit aufgeklappt
    HT.push({ g: dk, m: lage(0, 0.38, -0.23, -1.95, 0, 0).premultiply(TM) });
    var schloss = new T.BoxGeometry(0.09, 0.1, 0.03); farbig(schloss, [0.8, 0.6, 0.15]);
    var goldTeile = [{ g: schloss, m: lage(0, 0.3, 0.24, 0, 0, 0).premultiply(TM) }];
    var haufen = new T.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), hpa = haufen.attributes.position;
    for (i = 0; i < hpa.count; i++) { var bu = 1 + 0.1 * Math.sin(hpa.getX(i) * 23) * Math.sin(hpa.getZ(i) * 19); hpa.setXYZ(i, hpa.getX(i) * 0.33 * bu, hpa.getY(i) * 0.14 * bu, hpa.getZ(i) * 0.2 * bu); }
    haufen.computeVertexNormals(); farbig(haufen, [1, 0.72, 0.2]); goldTeile.push({ g: haufen, m: lage(0, 0.34, 0, 0, 0, 0).premultiply(TM) });
    for (i = 0; i < 9; i++) {
      var mu = new T.CylinderGeometry(0.035, 0.035, 0.008, 10); farbig(mu, [1, 0.74, 0.22]);
      var ma = zf() * 2.4 - 1.2, mr = 0.38 + zf() * 0.35;
      goldTeile.push({ g: mu, m: lage(Math.sin(ma) * mr, 0.01 + (i % 3) * 0.006, Math.cos(ma) * mr, (zf() - 0.5) * 0.3, 0, (zf() - 0.5) * 0.3).premultiply(TM) });
    }
    var gold = new T.Mesh(W.zusammen(goldTeile), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.9, roughness: 0.25, emissive: 0x7a4a00, emissiveIntensity: 0.55 })); gold.castShadow = true; szene.add(gold);
    var steine = [];
    [[0.95, 0.12, 0.2], [0.15, 0.75, 0.3], [0.2, 0.35, 1.0], [0.95, 0.12, 0.2]].forEach(function (f, n) { var oc = new T.OctahedronGeometry(0.045, 0); farbig(oc, f); steine.push({ g: oc, m: lage(-0.18 + n * 0.12, 0.41 + (n % 2) * 0.02, -0.04 + (n % 2) * 0.06, 0.3, n, 0).premultiply(TM) }); });
    szene.add(new T.Mesh(W.zusammen(steine), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, metalness: 0.2, emissive: 0x401020, emissiveIntensity: 0.6 })));
    var gs = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xffc040, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.35 })); gs.position.set(TRX, ty + 0.5, TRZ); gs.scale.set(1.1, 1.1, 1); szene.add(gs);
    H.push({ x: TRX, z: TRZ, r: 0.46 });
    // Kanone: eisernes Rohr auf Holzlafette mit vier Rädern, zeigt aufs Meer; daneben ein Häufchen Kugeln
    var ky = grund(KAX, KAZ), kdreh = Math.atan2(0 - KAX, 94 - KAZ), KM = lage(KAX, ky, KAZ, 0, kdreh, 0);
    [-1, 1].forEach(function (s) {
      brett(HT, 0.08, 0.3, 0.8, KM, s * 0.15, 0.3, -0.05, 0, 0, 0, HOLZ, zf);
      [-0.3, 0.28].forEach(function (zz) { var rad = new T.CylinderGeometry(0.13, 0.13, 0.06, 14); rad.rotateZ(Math.PI / 2); farbig(rad, [0.2, 0.13, 0.07]); HT.push({ g: rad, m: lage(s * 0.24, 0.13, zz, 0, 0, 0).premultiply(KM) }); });
    });
    [-0.3, 0.28].forEach(function (zz) { var ac = new T.CylinderGeometry(0.03, 0.03, 0.56, 6); ac.rotateZ(Math.PI / 2); farbig(ac, EISEN); ET.push({ g: ac, m: lage(0, 0.13, zz, 0, 0, 0).premultiply(KM) }); });
    var rp = [[0, -0.05], [0.07, -0.05], [0.11, -0.01], [0.13, 0.05], [0.13, 0.11], [0.115, 0.13], [0.11, 0.45], [0.1, 0.72], [0.095, 0.86], [0.112, 0.88], [0.112, 0.95], [0.07, 0.95], [0.06, 0.92], [0.055, 0.3]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var rohr = new T.LatheGeometry(rp, 18); farbig(rohr, [0.11, 0.11, 0.12]);
    var knauf = new T.SphereGeometry(0.05, 10, 8); knauf.translate(0, -0.08, 0); farbig(knauf, [0.11, 0.11, 0.12]);
    var zapfen = new T.CylinderGeometry(0.035, 0.035, 0.38, 8); zapfen.rotateZ(Math.PI / 2); zapfen.translate(0, 0.4, 0); farbig(zapfen, [0.11, 0.11, 0.12]);
    var RM = lage(0, 0.42, -0.42, Math.PI / 2 - 0.12, 0, 0).premultiply(KM);
    ET.push({ g: rohr, m: RM }); ET.push({ g: knauf, m: RM.clone() }); ET.push({ g: zapfen, m: RM.clone() });
    H.push({ x: KAX, z: KAZ, r: 0.5 }); var vorn = new T.Vector3(0, 0, 0.55).applyMatrix4(KM); H.push({ x: vorn.x, z: vorn.z, r: 0.2 });
    var kx = KAX + 0.65, kz = KAZ + 0.55, kgy = grund(kx, kz);
    [[-0.08, 0, -0.05], [0.08, 0, -0.05], [0, 0, 0.09], [0, 0.13, 0]].forEach(function (p) { var ku = new T.SphereGeometry(0.075, 12, 8); farbig(ku, [0.1, 0.1, 0.11]); ET.push({ g: ku, m: lage(kx + p[0], kgy + 0.07 + p[1], kz + p[2]) }); });
    // Fahnenmast mit Piratenfahne (steht still)
    var fmy = grund(FAX, FAZ); HT.push(stab([FAX, fmy - 0.1, FAZ], [FAX, fmy + 2.75, FAZ], 0.05, 0.035, HOLZ));
    var kn = new T.SphereGeometry(0.06, 8, 6); kn.translate(FAX, fmy + 2.78, FAZ); farbig(kn, [0.7, 0.52, 0.16]); ET.push({ g: kn, m: null });
    var fl = new T.Mesh(fahne(0.82, 0.55, false), new T.MeshStandardMaterial({ map: flaggeTex(), roughness: 0.9, side: T.DoubleSide }));
    fl.position.set(FAX, fmy + 2.68, FAZ); fl.rotation.y = -0.5; fl.castShadow = true; szene.add(fl);
    H.push({ x: FAX, z: FAZ, r: 0.12 });
    this.baumOrte.push({ x: FAX, z: FAZ, y: 2.2, r: 0.7 });
  };

  /* ---------- Rumpf eines Schiffs (Wrack und Ruderboot): Planken mit Fugen, unten nass mit Algen; loch(u, v): fehlende Planken ---------- */
  function rumpfGeo(L, Bb, Hh, loch, holzF) {
    var NU = 34, NV = 16, P = [], I = [], info = [], i, j;
    function quer(u) { var bug = u > 0.62 ? Math.pow((u - 0.62) / 0.38, 1.7) : 0, heck = u < 0.06 ? (0.06 - u) / 0.06 : 0; return [Bb * (1 - 0.96 * bug) * (1 - 0.12 * heck), Hh * (1 - 0.25 * bug), 0.28 * Hh * Math.pow(Math.abs(u - 0.42) / 0.58, 2)]; }
    for (i = 0; i <= NU; i++) {
      var u = i / NU, zz = -L + 2 * L * u, q = quer(u);
      for (j = 0; j <= NV; j++) { var v = j / NV * Math.PI; P.push(-Math.cos(v) * q[0], -Math.pow(Math.sin(v), 0.8) * q[1] + q[2], zz); }
    }
    for (i = 0; i < NU; i++) for (j = 0; j < NV; j++) {
      if (loch && loch((i + 0.5) / NU, (j + 0.5) / NV)) continue;
      var a = i * (NV + 1) + j, b = a + NV + 1; I.push(a, b, a + 1, a + 1, b, b + 1); info.push(i, j, i, j);
    }
    // Heckspiegel: flache Wand hinten
    var q0 = quer(0), mitte = P.length / 3; P.push(0, -q0[1] * 0.4 + q0[2], -L);
    for (j = 0; j < NV; j++) { I.push(mitte, j + 1, j); info.push(-1, j); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
    var ng = g.toNonIndexed(), C = [];
    for (var t = 0; t < info.length / 2; t++) {
      var fi = info[t * 2], fj = info[t * 2 + 1], c;
      if (fi < 0) { var hl0 = 0.8 + 0.25 * W.hash2(fj, 77); c = [0.22 * hl0 * holzF[0], 0.14 * hl0 * holzF[1], 0.08 * hl0 * holzF[2]]; }
      else {
        var stoss = Math.floor(fi / 6 + (fj % 2) * 0.5), hl = 0.72 + 0.4 * W.hash2(fj + 11, stoss + 3), unten = Math.sin((fj + 0.5) / NV * Math.PI);
        c = [0.3 * hl * holzF[0], 0.2 * hl * holzF[1], 0.11 * hl * holzF[2]];
        var alge = glatt(0.7, 0.95, unten);
        c = mix(c, [0.06, 0.1, 0.04], alge * 0.75);
        if ((fi % 6) === 0 && (fj % 2) === 0) c = [c[0] * 0.55, c[1] * 0.55, c[2] * 0.55];   // Plankenstoß
      }
      for (var e = 0; e < 3; e++) C.push(c[0], c[1], c[2]);
    }
    ng.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return { g: ng, quer: quer };
  }

  /* ---------- Wrack: Piratenschiff, auf der Seite gestrandet, zur See hin gekippt. Loch in der Landseite (man sieht die Spanten),
     Reste vom Deck, abgebrochener Mast mit Rah und zerrissenem Segel, Bugspriet; davor im Sand das Steuerrad und Treibgut ---------- */
  Insel7.prototype.wrack = function (szene, zf) {
    var HT = this.holzTeile, TT = this.tuchTeile, H = this.hindernisse, i;
    var WM = new T.Matrix4().compose(new T.Vector3(WX, 0.5, WZ), new T.Quaternion().setFromEuler(new T.Euler(0.05, WR, -0.34, 'YXZ')), new T.Vector3(1, 1, 1));
    function loch(u, v) { var du = (u - 0.48) / 0.15, dv = (v - 0.27) / 0.17, n = W.hash2(Math.floor(u * 34), Math.floor(v * 16)) * 0.45; return du * du + dv * dv < 1 - n; }
    var r = rumpfGeo(WL, WB, WH, loch, [1, 1, 1]); HT.push({ g: r.g, m: WM });
    var HOLZ = [0.24, 0.16, 0.09], DUNKEL = [0.13, 0.09, 0.05];
    // Spanten: innen sichtbar, oben abgebrochen (ragen über die Bordwand)
    [0.3, 0.4, 0.5, 0.6, 0.7].forEach(function (u, n) {
      var q = r.quer(u), zz = -WL + 2 * WL * u, pts = [], ende = 0.92 + 0.08 * W.hash2(n, 5), ueber = n % 2 ? 0.25 : 0.05;
      for (var k = 0; k <= 12; k++) { var v = 0.04 * Math.PI + k / 12 * Math.PI * ende * 0.94; pts.push(new T.Vector3(-Math.cos(v) * q[0] * 0.93, -Math.pow(Math.sin(v), 0.8) * q[1] * 0.93 + q[2], zz)); }
      pts.unshift(new T.Vector3(-q[0] * 0.97, q[2] + ueber, zz));
      var tg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 24, 0.045, 5, false); farbig(tg, DUNKEL); HT.push({ g: tg, m: WM });
    });
    // Bordwand oben (Schandeckel) beidseitig
    [-1, 1].forEach(function (s) {
      var pts = []; for (var k = 0; k <= 20; k++) { var u = k / 20, q = r.quer(u); pts.push(new T.Vector3(s * q[0], q[2] + 0.02, -WL + 2 * WL * u)); }
      var tg = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.05, 5, false); farbig(tg, [0.2, 0.13, 0.07]); HT.push({ g: tg, m: WM });
    });
    // Achterdeck: Planken quer, ein paar fehlen
    for (var zd = 0.05; zd < 0.3; zd += 0.035) {
      if (W.hash2(Math.round(zd * 100), 9) < 0.28) continue;
      var q = r.quer(zd); brett(HT, q[0] * 1.9, 0.04, 0.1, WM, (W.hash2(Math.round(zd * 100), 4) - 0.5) * 0.1, q[2] - 0.06, -WL + 2 * WL * zd, 0, 0, (W.hash2(Math.round(zd * 100), 2) - 0.5) * 0.08, HOLZ, zf);
    }
    // Mast: steht noch ein Stück, oben abgebrochen (zackig), mit schiefer Rah und zerrissenem Segel; ganz oben die Fahne
    var MH = 2.6, MM = lage(0, -WH * 0.8, 0.1, -0.12, 0, 0.16).premultiply(WM);
    var mg = new T.CylinderGeometry(0.085, 0.11, MH, 10, 4), mp = mg.attributes.position;
    for (i = 0; i < mp.count; i++) if (mp.getY(i) > MH / 2 - 0.01) mp.setY(i, mp.getY(i) + (W.hash2(i, 3) - 0.5) * 0.3);
    mg.translate(0, MH / 2, 0); mg.computeVertexNormals(); farbig(mg, [0.28, 0.19, 0.1]); HT.push({ g: mg, m: MM });
    var RAH = lage(0, MH * 0.78, 0, 0.1, 0.35, 0.22).premultiply(MM);
    var rah = new T.CylinderGeometry(0.045, 0.05, 2.0, 8); rah.rotateZ(Math.PI / 2); farbig(rah, [0.26, 0.17, 0.09]); HT.push({ g: rah, m: RAH });
    var sg = new T.PlaneGeometry(1.7, 1.15, 14, 8), sp = sg.attributes.position, keep = [];
    for (i = 0; i < sp.count; i++) { var sx = sp.getX(i), sy = sp.getY(i), f = (0.575 - sy) / 1.15; sp.setZ(i, 0.06 * Math.sin(sx * 3.1) * f + 0.08 * f); sp.setY(i, sy - 0.575 - 0.05 * f * Math.sin(sx * 7)); if (f > 0.55) sp.setY(i, sp.getY(i) + (W.hash2(Math.round(sx * 10), 1) - 0.3) * 0.35 * (f - 0.55)); }
    sg.computeVertexNormals();
    var si = sg.index.array, neuI = [];
    for (i = 0; i < si.length; i += 3) { var cx = (sp.getX(si[i]) + sp.getX(si[i + 1]) + sp.getX(si[i + 2])) / 3, cy = (sp.getY(si[i]) + sp.getY(si[i + 1]) + sp.getY(si[i + 2])) / 3; if (Math.hypot(cx - 0.35, cy + 0.7) < 0.2 || Math.hypot(cx + 0.45, cy + 0.45) < 0.13 || (cy < -0.95 && W.hash2(Math.round(cx * 8), 6) < 0.4)) continue; neuI.push(si[i], si[i + 1], si[i + 2]); }   // Risse und Löcher
    sg.setIndex(neuI); var sc = []; for (i = 0; i < sp.count; i++) { var dd = 0.06 + 0.03 * vrausch(sp.getX(i) * 5, sp.getY(i) * 5); sc.push(dd, dd * 0.95, dd * 0.9); } sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
    TT.push({ g: sg, m: RAH.clone() });
    var fl = new T.Mesh(fahne(0.55, 0.36, true), new T.MeshStandardMaterial({ map: flaggeTex(), roughness: 0.9, side: T.DoubleSide }));
    var fp = new T.Vector3(0.0, MH - 0.08, 0).applyMatrix4(MM); fl.position.copy(fp); fl.rotation.y = WR + 1.2; fl.castShadow = true; szene.add(fl);
    // Bugspriet
    var q1 = r.quer(1); HT.push((function () { var g = stab([0, q1[2] - 0.05, WL - 0.1], [0, q1[2] + 0.45, WL + 1.15], 0.07, 0.05, HOLZ); g.m.premultiply(WM); return g; })());
    // Steuerrad im Sand (halb eingegraben), ein paar Planken und ein Fass Treibgut
    var sx0 = 6.3, sz0 = 95.4, SR = lage(sx0, grund(sx0, sz0) + 0.05, sz0, -1.32, 0.6, 0);
    var rad = new T.TorusGeometry(0.36, 0.032, 6, 28); farbig(rad, HOLZ); HT.push({ g: rad, m: SR });
    for (i = 0; i < 8; i++) { var wa = i / 8 * 6.283, sp2 = stab([Math.cos(wa) * 0.06, Math.sin(wa) * 0.06, 0], [Math.cos(wa) * 0.52, Math.sin(wa) * 0.52, 0], 0.02, 0.026, [0.3, 0.2, 0.1], 6); sp2.m.premultiply(SR); HT.push(sp2); }
    var nabe = new T.CylinderGeometry(0.08, 0.08, 0.08, 10); nabe.rotateX(Math.PI / 2); farbig(nabe, [0.5, 0.36, 0.14]); HT.push({ g: nabe, m: SR.clone() });
    H.push({ x: sx0, z: sz0, r: 0.3 });
    [[0.9, 97.9, 0.4], [1.6, 98.6, 2.2], [6.6, 93.2, 1.2]].forEach(function (p) { if (kueste(p[0], p[1]) > KW + 0.2) brett(HT, 1.2, 0.05, 0.2, null, p[0], grund(p[0], p[1]) + 0.02, p[1], 0.05, p[2], 0.04, [0.32, 0.24, 0.15], zf); });
    // Hindernisse: der Teil des Rumpfs, der auf dem Strand liegt
    for (var t = -1; t <= 1.001; t += 0.25) for (var qs = -0.6; qs <= 0.61; qs += 0.6) {
      var px = WX + WSN * WL * t + WCS * WB * qs, pz = WZ + WCS * WL * t - WSN * WB * qs;
      if (kueste(px, pz) > 0.3) H.push({ x: px, z: pz, r: 0.62 });
    }
    this.baumOrte.push({ x: WX, z: WZ, y: 1.0, r: 2.6 });
  };

  /* ---------- Leuchtturm: Felsensockel, rot-weiß gestreifter Turm mit Tür und Fenstern, Galerie mit Geländer, Laterne mit
     warmem Licht (leuchtet still, kein drehender Strahl), rotes Dach ---------- */
  Insel7.prototype.leuchtturm = function (szene, zf) {
    var y0 = grund(LX, LZ) - 0.1, HH = 3.7, R0 = 0.66, R1 = 0.44, i, ET = this.eisenTeile;
    var fels = [];
    for (i = 0; i < 9; i++) { var a = i / 9 * 6.283 + zf() * 0.4, rr = R0 + 0.25 + zf() * 0.25; fels.push([LX + Math.cos(a) * rr, LZ + Math.sin(a) * rr, 0.24 + zf() * 0.18, i * 5]); }
    [[-1.1, -1.5, 0.45], [0.9, -1.7, 0.38], [0.1, -2.3, 0.5], [-1.9, -0.6, 0.32], [1.7, -0.9, 0.3]].forEach(function (p, n) { fels.push([LX + p[0], LZ + p[1], p[2], 40 + n]); });
    var fm = W.felsenBauen(szene, zf, fels, grund, kueste, this.hindernisse, [0.12, 0.2, 0.08], 0.82); seepocken(fm, W.WASSER || -0.28, (W.WASSER || -0.28) + 0.35, false);
    var tg = new T.CylinderGeometry(R1, R0, HH, 36, 40, true), pa = tg.attributes.position, col = [];
    for (i = 0; i < pa.count; i++) {
      var y = (pa.getY(i) + HH / 2) / HH, aa = Math.atan2(pa.getX(i), pa.getZ(i)), rot = Math.floor(y * 5) % 2 === 1;
      var c = rot ? [0.5, 0.04, 0.03] : [0.84, 0.82, 0.76];
      if ((Math.abs(aa) < 0.17 && ((y > 0.43 && y < 0.51) || (y > 0.73 && y < 0.8))) || (Math.abs(aa - 2.2) < 0.17 && y > 0.6 && y < 0.67) || (Math.abs(aa) < 0.24 && y < 0.17)) c = [0.04, 0.035, 0.03];   // Fenster, Tür (nach Süden)
      var sch = 0.86 + 0.14 * vrausch(aa * 4, y * 22) - 0.18 * glatt(0.16, 0, y);
      col.push(c[0] * sch, c[1] * sch, c[2] * sch);
    }
    tg.setAttribute('color', new T.Float32BufferAttribute(col, 3)); tg.translate(LX, y0 + HH / 2, LZ);
    var dach = new T.ConeGeometry(R1 + 0.02, 0.42, 20); dach.translate(LX, y0 + HH + 0.58 + 0.21, LZ); farbig(dach, [0.45, 0.04, 0.03]);
    var spitze = new T.SphereGeometry(0.06, 8, 6); spitze.translate(LX, y0 + HH + 1.04, LZ); farbig(spitze, [0.12, 0.11, 0.1]);
    var stufe = new T.BoxGeometry(0.62, 0.12, 0.32); stufe.translate(LX, grund(LX, LZ + R0 + 0.15) + 0.02, LZ + R0 + 0.1); farbig(stufe, [0.4, 0.38, 0.34]);
    var turm = new T.Mesh(W.zusammen([{ g: tg, m: null }, { g: dach, m: null }, { g: spitze, m: null }, { g: stufe, m: null }]), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), 'grob', 0.002, 0.5, 0.25)));
    turm.castShadow = true; turm.receiveShadow = true; szene.add(turm);
    // Galerie, Geländer, Laternen-Rahmen (Eisen)
    var gy = y0 + HH, EIS = [0.08, 0.085, 0.09];
    var gal = new T.CylinderGeometry(R1 + 0.22, R1 + 0.18, 0.08, 24); gal.translate(LX, gy, LZ); farbig(gal, EIS); ET.push({ g: gal, m: null });
    var hand = new T.TorusGeometry(R1 + 0.19, 0.015, 5, 32); hand.rotateX(Math.PI / 2); hand.translate(LX, gy + 0.34, LZ); farbig(hand, EIS); ET.push({ g: hand, m: null });
    for (i = 0; i < 14; i++) { var ga = i / 14 * 6.283; ET.push(stab([LX + Math.cos(ga) * (R1 + 0.19), gy, LZ + Math.sin(ga) * (R1 + 0.19)], [LX + Math.cos(ga) * (R1 + 0.19), gy + 0.34, LZ + Math.sin(ga) * (R1 + 0.19)], 0.012, 0.012, EIS, 4)); }
    for (i = 0; i < 6; i++) { var la = i / 6 * 6.283 + 0.26; ET.push(stab([LX + Math.cos(la) * 0.3, gy + 0.04, LZ + Math.sin(la) * 0.3], [LX + Math.cos(la) * 0.3, gy + 0.6, LZ + Math.sin(la) * 0.3], 0.018, 0.018, EIS, 4)); }
    var ring2 = new T.TorusGeometry(0.31, 0.025, 5, 24); ring2.rotateX(Math.PI / 2); ring2.translate(LX, gy + 0.58, LZ); farbig(ring2, EIS); ET.push({ g: ring2, m: null });
    var glas = new T.Mesh(new T.CylinderGeometry(0.29, 0.29, 0.52, 18), new T.MeshStandardMaterial({ color: 0x3a2a08, emissive: 0xffd77a, emissiveIntensity: 1.7, roughness: 0.15 }));
    glas.position.set(LX, gy + 0.31, LZ); szene.add(glas);
    var schein = new T.Sprite(new T.SpriteMaterial({ map: glutTex(), color: 0xffe0a0, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.55 }));
    schein.position.set(LX, gy + 0.32, LZ); schein.scale.set(2.0, 2.0, 1); szene.add(schein);
    this.hindernisse.push({ x: LX, z: LZ, r: R0 + 0.12 });
    this.baumOrte.push({ x: LX, z: LZ, y: 2.4, r: 1.1 });
  };

  /* ---------- Ruderboot: halb im Wasser an den Strand gezogen, zwei Bänke, Ruder ---------- */
  Insel7.prototype.ruderboot = function (szene, zf) {
    var HT = this.holzTeile, dreh = Math.atan2(BX - MX, BZ - MZ) + Math.PI / 2;
    var BM = lage(BX, grund(BX, BZ) + 0.16, BZ, 0.06, dreh, 0.12);
    var r = rumpfGeo(0.95, 0.42, 0.32, null, [1.15, 1.25, 1.35]); HT.push({ g: r.g, m: BM });
    [-0.3, 0.25].forEach(function (zz) { var q = r.quer((zz + 0.95) / 1.9); brett(HT, q[0] * 1.9, 0.035, 0.14, BM, 0, q[2] - 0.1, zz, 0, 0, 0, [0.36, 0.27, 0.16], zf); });
    [-1, 1].forEach(function (s) {
      var ru = stab([s * 0.12, 0.02, -0.7], [s * 0.2, 0.06, 0.75], 0.02, 0.02, [0.4, 0.3, 0.17], 6); ru.m.premultiply(BM); HT.push(ru);
      var bl = new T.BoxGeometry(0.11, 0.012, 0.34); farbig(bl, [0.4, 0.3, 0.17]); HT.push({ g: bl, m: lage(s * 0.205, 0.06, 0.62, 0, 0.05 * s, 0).premultiply(BM) });
    });
    var an = stab([BX + 0.9, grund(BX + 0.9, BZ + 0.6) - 0.05, BZ + 0.6], [BX + 0.9, grund(BX + 0.9, BZ + 0.6) + 0.35, BZ + 0.6], 0.04, 0.03, [0.3, 0.2, 0.1]); HT.push(an);
    var bug = new T.Vector3(0, 0.1, 0.9).applyMatrix4(BM); HT.push(stab([bug.x, bug.y, bug.z], [BX + 0.9, grund(BX + 0.9, BZ + 0.6) + 0.3, BZ + 0.6], 0.012, 0.012, [0.36, 0.3, 0.18], 4));
    [-0.55, 0, 0.55].forEach(function (zz) { var p = new T.Vector3(0, 0, zz).applyMatrix4(BM); if (kueste(p.x, p.z) > 0.3) this.hindernisse.push({ x: p.x, z: p.z, r: 0.45 }); }, this);
    this.hindernisse.push({ x: BX + 0.9, z: BZ + 0.6, r: 0.1 });
  };

  /* ---------- Dinge: Felsen am Ufer (mit Seepocken und Algen), Treibholz, Seesterne und Muscheln, Kokosnüsse unter den Palmen ---------- */
  Insel7.prototype.dinge = function (szene, zf) {
    var H = this.hindernisse, self = this, i, orte = [];
    var heime = [].concat(PLAETZE.wichte, PLAETZE.krabben, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.knack]);
    function ok(x, z, abst) {
      if (!self.platzFrei(x, z) || lagunenAbst(x, z) < 0.6 || arenaAbst(x, z) < AR + 1.0 || quellAbst(x, z) < QR + 1.4 || wegAbst(x, z) < (abst || 1.0) || lagerAbst(x, z) < 3.3) return false;
      if (wrackAbst(x, z) < 1.0 || Math.hypot(x - BX, z - BZ) < 1.6 || Math.hypot(x - LX, z - LZ) < 1.9 || Math.hypot(x - QX + 0.6, z - QZ + 2.1) < 1.5) return false;
      if (self.palmen.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 0.9; })) return false;
      return !heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.3; });
    }
    for (i = 0; i < 46; i++) {   // Uferfelsen, manche schon im Wasser
      var fa = zf() * 6.283, kk = -0.4 + zf() * 1.7, R = randR(fa) - kk, fx = MX + Math.cos(fa) * R, fz = MZ + Math.sin(fa) * R;
      if (!ok(fx, fz, 0.8) || zf() < 0.35) continue; orte.push([fx, fz, 0.16 + zf() * 0.32, i * 5.3]);
    }
    var fm = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.08, 0.18, 0.06], 0.78); toenen(fm, [1.05, 0.98, 0.9]);
    seepocken(fm, W.WASSER || -0.28, (W.WASSER || -0.28) + 0.4, false);
    // Treibholz: ausgebleichte, glatte Stämme mit Aststummeln
    var teile = [], gesetzt = 0;
    for (i = 0; i < 400 && gesetzt < 5; i++) {
      var ta = zf() * 6.283, tr = randR(ta) - 1.2 - zf() * 1.3, lx = MX + Math.cos(ta) * tr, lz = MZ + Math.sin(ta) * tr, ld = ta + 1.57 + (zf() - 0.5) * 0.8, ll = 1.0 + zf() * 1.0, lr = 0.07 + zf() * 0.05;
      var ex = Math.sin(ld) * ll / 2, ez = Math.cos(ld) * ll / 2;
      if (kueste(lx, lz) < KW + 0.5 || !ok(lx, lz, 1.0) || !ok(lx + ex, lz + ez, 0.8) || !ok(lx - ex, lz - ez, 0.8)) continue;
      var g = stab([lx - ex, grund(lx - ex, lz - ez) + lr * 0.6, lz - ez], [lx + ex, grund(lx + ex, lz + ez) + lr * 0.5, lz + ez], lr, lr * 0.7, [0.5, 0.46, 0.4], 9);
      var gp = g.g.attributes.position, gc = g.g.attributes.color; for (var j = 0; j < gp.count; j++) { var hl = 0.8 + 0.3 * vrausch(gp.getY(j) * 4 + i, Math.atan2(gp.getZ(j), gp.getX(j)) * 2); gc.setXYZ(j, 0.5 * hl, 0.46 * hl, 0.4 * hl); }
      teile.push(g);
      var stu = stab([lx + ex * 0.3, grund(lx, lz) + lr, lz + ez * 0.3], [lx + ex * 0.3 + Math.cos(ld) * 0.25, grund(lx, lz) + lr + 0.16, lz + ez * 0.3 - Math.sin(ld) * 0.25], lr * 0.45, lr * 0.25, [0.46, 0.42, 0.36], 6); teile.push(stu);
      H.push({ x: lx, z: lz, r: lr + 0.12 }); H.push({ x: lx + ex * 0.6, z: lz + ez * 0.6, r: lr + 0.08 }); H.push({ x: lx - ex * 0.6, z: lz - ez * 0.6, r: lr + 0.08 });
      gesetzt++;
    }
    if (teile.length) { var tm = new T.Mesh(W.zusammen(teile), KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), 'holz', 0.004, 0.5, 0.3)); tm.castShadow = true; tm.receiveShadow = true; szene.add(tm); }
    // Seesterne (orange, rot, violett) und große Muscheln am Strand und in den Lagunen
    var stern = (function () {
      var P = [0, 0.03, 0], C = [0.9, 0.55, 0.3], I = [], NA = 10;
      for (var k = 0; k < NA; k++) { var a = k / NA * 6.283, rr = k % 2 ? 0.045 : 0.13; P.push(Math.cos(a) * rr, k % 2 ? 0.012 : 0.008, Math.sin(a) * rr); C.push(k % 2 ? 0.85 : 1, k % 2 ? 0.5 : 0.7, k % 2 ? 0.3 : 0.45); }
      for (k = 0; k < NA; k++) I.push(0, 1 + (k + 1) % NA, 1 + k);
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    })();
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color(), so = [];
    for (i = 0; i < 900 && so.length < 26; i++) {
      var sa = zf() * 6.283, sr = randR(sa) - KW - 0.2 - zf() * 1.6, sx = MX + Math.cos(sa) * sr, sz = MZ + Math.sin(sa) * sr;
      if (kueste(sx, sz) < KW + 0.1 || !self.platzFrei(sx, sz) || wegAbst(sx, sz) < 0.5) continue; so.push([sx, sz]);
    }
    LAGUNEN.forEach(function (t) { for (var k = 0; k < 3; k++) { var a = zf() * 6.283, rr = t[2] * zf() * 0.6; so.push([t[0] + Math.cos(a) * rr, t[1] + Math.sin(a) * rr]); } });
    var sm = new T.InstancedMesh(stern, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }), Math.max(1, so.length));
    so.forEach(function (p, n) { var f = [[1, 0.55, 0.3], [0.95, 0.28, 0.25], [0.7, 0.35, 0.8], [1, 0.75, 0.35]][n % 4]; Q.setFromEuler(E.set(0, zf() * 6.283, 0)); var gr = 0.8 + zf() * 0.6; M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.005, p[1]), Q, S.set(gr, gr, gr)); sm.setMatrixAt(n, M4); sm.setColorAt(n, c.setRGB(f[0], f[1], f[2])); });
    sm.count = so.length; sm.receiveShadow = true; sm.computeBoundingSphere(); szene.add(sm);
    var mg = new T.SphereGeometry(0.08, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mpa = mg.attributes.position, mc = [];
    for (i = 0; i < mpa.count; i++) { var ma = Math.atan2(mpa.getZ(i), mpa.getX(i)), rip = 1 + 0.08 * Math.abs(Math.sin(ma * 7)); mpa.setXYZ(i, mpa.getX(i) * rip, mpa.getY(i) * 0.45, mpa.getZ(i) * rip * 0.85); var hl = 0.85 + 0.15 * Math.sin(ma * 14); mc.push(0.95 * hl, 0.85 * hl, 0.75 * hl); }
    mg.setAttribute('color', new T.Float32BufferAttribute(mc, 3)); mg.computeVertexNormals();
    var mo = [];
    for (i = 0; i < 900 && mo.length < 30; i++) { var ma2 = zf() * 6.283, mr = randR(ma2) - KW - 0.15 - zf() * 1.8, mx = MX + Math.cos(ma2) * mr, mz = MZ + Math.sin(ma2) * mr; if (kueste(mx, mz) < KW + 0.1 || !self.platzFrei(mx, mz) || wegAbst(mx, mz) < 0.5) continue; mo.push([mx, mz]); }
    var mm = new T.InstancedMesh(mg, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.4 }), Math.max(1, mo.length));
    mo.forEach(function (p, n) { var f = [[1, 0.92, 0.85], [1, 0.75, 0.65], [0.95, 0.85, 1]][n % 3]; Q.setFromEuler(E.set((zf() - 0.5) * 0.3, zf() * 6.283, (zf() - 0.5) * 0.3)); var gr = 0.7 + zf() * 0.7; M4.compose(P.set(p[0], grund(p[0], p[1]), p[1]), Q, S.set(gr, gr, gr)); mm.setMatrixAt(n, M4); mm.setColorAt(n, c.setRGB(f[0], f[1], f[2])); });
    mm.count = mo.length; mm.castShadow = true; mm.computeBoundingSphere(); szene.add(mm);
  };

  /* ---------- Holz, Eisen und Tuch der ganzen Insel: je ein Stück (wenige Zeichen-Aufrufe) ---------- */
  Insel7.prototype.stueckeFertig = function (szene) {
    var holz = new T.Mesh(W.zusammen(this.holzTeile), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, side: T.DoubleSide }), 'holz', 0.003, 0.5, 0.3)));
    holz.castShadow = true; holz.receiveShadow = true; szene.add(holz);
    var eisen = new T.Mesh(W.zusammen(this.eisenTeile), new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.7, roughness: 0.45 }));
    eisen.castShadow = true; eisen.receiveShadow = true; szene.add(eisen);
    var tuch = new T.Mesh(W.zusammen(this.tuchTeile), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide }), 'stroh', 0.0015, 0.4, 0.3)));
    tuch.castShadow = true; tuch.receiveShadow = true; szene.add(tuch);
    this.holzTeile = this.eisenTeile = this.tuchTeile = null;
  };

  /* ---------- Kokospalmen: geschwungener Stamm mit Ringen, Krone aus gefiederten Wedeln, grüne und braune Kokosnüsse ---------- */
  Insel7.prototype.palmenBauen = function (szene, zf) {
    var staemme = [], wedel = [], self = this, liegen = [];
    this.palmen.forEach(function (o, n) {
      var x = o[0], z = o[1], s = o[2], y0 = grund(x, z) - 0.05, H = (3.4 + zf() * 1.2) * s;
      var la = o[3] ? Math.atan2(z - MZ, x - MX) + (zf() - 0.5) * 0.5 : zf() * 6.283, lean = (o[3] ? 0.7 + zf() * 0.5 : 0.25 + zf() * 0.3) * s;   // am Strand weit übers Wasser geneigt
      function achse(t) { var b = lean * t * t; return [x + Math.cos(la) * b, y0 + H * t, z + Math.sin(la) * b]; }
      var RINGE = 22, SEG = 9, P = [], C = [], I = [];
      for (var i = 0; i <= RINGE; i++) {
        var t = i / RINGE, p = achse(t), r = (0.16 - 0.06 * t) * s * (i % 2 ? 1.0 : 1.12) * (i === 0 ? 1.4 : 1);
        for (var k = 0; k <= SEG; k++) { var a = k / SEG * 6.283; P.push(p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r); var hl = (i % 2 ? 0.6 : 0.85) * (0.85 + 0.25 * vrausch(k * 1.3 + n, i * 0.7)); C.push(0.34 * hl, 0.27 * hl, 0.18 * hl); }
      }
      for (i = 0; i < RINGE; i++) for (k = 0; k < SEG; k++) { var a0 = i * (SEG + 1) + k, b0 = a0 + SEG + 1; I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals();
      staemme.push({ g: g, m: null });
      var top = achse(1), NW = 12;
      for (var w = 0; w < NW; w++) {
        var wa = w / NW * 6.283 + zf() * 0.4, L = (1.35 + zf() * 0.4) * s, auf = 0.5 + zf() * 0.35, SEGW = 14, WP = [], WC = [], WI = [];
        var ca = Math.cos(wa), sa = Math.sin(wa);
        for (var j = 0; j <= SEGW; j++) {
          var u = j / SEGW, dist = L * u, yy = top[1] + L * (auf * u - 0.95 * u * u), breit = 0.32 * s * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.7) * (j % 2 ? 0.5 : 1);
          var mx = top[0] + ca * dist, mz = top[2] + sa * dist, qx = -sa, qz = ca;
          WP.push(mx - qx * breit, yy - 0.08 * breit, mz - qz * breit, mx, yy + 0.03, mz, mx + qx * breit, yy - 0.08 * breit, mz + qz * breit);
          var gh = 0.8 + 0.3 * vrausch(j * 0.7 + w, n * 2), spitz = u > 0.82 ? (u - 0.82) * 2.5 : 0;
          var cr = (0.05 + 0.12 * spitz) * gh, cg = (0.24 + 0.02 * spitz) * gh, cb = 0.05 * gh;
          WC.push(cr, cg, cb, cr * 1.4 + 0.02, cg * 1.22, cb, cr, cg, cb);
        }
        for (j = 0; j < SEGW; j++) { var q0 = j * 3; WI.push(q0, q0 + 3, q0 + 1, q0 + 1, q0 + 3, q0 + 4, q0 + 1, q0 + 4, q0 + 2, q0 + 2, q0 + 4, q0 + 5); }
        var wg = new T.BufferGeometry(); wg.setAttribute('position', new T.Float32BufferAttribute(WP, 3)); wg.setAttribute('color', new T.Float32BufferAttribute(WC, 3)); wg.setIndex(WI); wg.computeVertexNormals();
        wedel.push({ g: wg, m: null });
      }
      for (var d = 0; d < 5; d++) {   // Kokosnüsse unter der Krone: manche grün, manche reif und braun
        var da = d / 5 * 6.283 + zf() * 0.6, dg = new T.SphereGeometry(0.075 * s, 8, 6), reif = zf() < 0.5;
        dg.scale(1, 1.15, 1); farbig(dg, reif ? [0.24, 0.13, 0.05] : [0.2, 0.3, 0.06]);
        dg.translate(top[0] + Math.cos(da) * 0.14 * s, top[1] - 0.14 * s - 0.05 * (d % 2) * s, top[2] + Math.sin(da) * 0.14 * s);
        wedel.push({ g: dg, m: null });
      }
      if (zf() < 0.7) liegen.push([x + Math.cos(la) * 0.5 + (zf() - 0.5) * 0.5, z + Math.sin(la) * 0.5 + (zf() - 0.5) * 0.5]);   // eine liegt im Sand
      self.baumOrte.push({ x: top[0], z: top[2], y: top[1] - 0.4, r: 1.7 * s });
      self.hindernisse.push({ x: x, z: z, r: 0.22 * s });
    });
    var rinde = W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), 'rinde', 0.01, 0.6, 0.2));
    var st = new T.Mesh(W.zusammen(staemme), rinde); st.castShadow = true; st.receiveShadow = true; szene.add(st);
    var blatt = W.durchsicht(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: T.DoubleSide }));
    var kr = new T.Mesh(W.zusammen(wedel), blatt); kr.castShadow = true; kr.receiveShadow = true; szene.add(kr);
    this.laub = [kr];
    var kg = new T.SphereGeometry(0.075, 10, 7); kg.scale(1, 1.15, 1);
    var km = new T.InstancedMesh(kg, KK.mitRelief(new T.MeshStandardMaterial({ color: 0x3e2410, roughness: 0.95 }), 'fell', 0.003, 0.5, 0.35), Math.max(1, liegen.length));
    var M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    liegen.forEach(function (p, n) { Q.setFromEuler(E.set(1.3, zf() * 6.283, 0)); M4.compose(P.set(p[0], grund(p[0], p[1]) + 0.05, p[1]), Q, S); km.setMatrixAt(n, M4); });
    km.count = liegen.length; km.castShadow = true; km.computeBoundingSphere(); szene.add(km);
  };

  /* ---------- Pflanzen: Strandhafer auf den Dünen, blühende Büsche (rot und gelb), grüne Grasbüschel im Inneren,
     Farn und Gras an der Quelle ---------- */
  Insel7.prototype.pflanzen = function (szene, zf) {
    var H = this.hindernisse, self = this, M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3(), c = new T.Color(), i;
    function inHindernis(x, z) { for (var k = 0; k < H.length; k++) { var o = H[k]; if (Math.hypot(x - o.x, z - o.z) < o.r * 0.9 + 0.08) return true; } return false; }
    function ok(x, z, rand) {
      if (kueste(x, z) < (rand || 1.3) || wegAbst(x, z) < 0.6 || arenaAbst(x, z) < AR + 0.5 || quellAbst(x, z) < QR + 0.2 || lagunenAbst(x, z) < 0.3) return false;
      if (lagerAbst(x, z) < 2.6 || wrackAbst(x, z) < 0.5 || Math.hypot(x - QX + 0.6, z - QZ + 2.1) < 1.0 || !self.platzFrei(x, z) || inHindernis(x, z)) return false;
      return true;
    }
    function streuen(anz, versuche, wo) { var l = []; for (var k = 0; k < versuche && l.length < anz; k++) { var p = wo(); if (p) l.push(p); } return l; }
    function setzen(geo, mat, orte, gr0, grS, kipp, farbe, schatten) {
      var im = new T.InstancedMesh(geo, mat, Math.max(1, orte.length));
      orte.forEach(function (p, n) { var gr = gr0 + zf() * grS; Q.setFromEuler(E.set((zf() - 0.5) * kipp, zf() * 6.283, (zf() - 0.5) * kipp)); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr * (0.85 + zf() * 0.3), gr)); im.setMatrixAt(n, M4); if (farbe) im.setColorAt(n, c.setRGB(farbe[0] + zf() * 0.15, farbe[1] + zf() * 0.1, farbe[2])); });
      im.count = orte.length; im.receiveShadow = true; if (schatten) im.castShadow = true; im.computeBoundingSphere(); szene.add(im); return im;
    }
    // Strandhafer: lange, blassgrüne Halme in Büscheln auf dem trockenen Sand
    var hafer = W.bueschel(16, 0.3, 0.62, 0.014, 7311, 0.45, 0.1, [0.2, 0.17, 0.09], [0.34, 0.42, 0.18]);
    var ho = streuen(240, 6000, function () {
      var a = zf() * 6.283, r = randR(a) - 1.4 - zf() * 3.2, x = MX + Math.cos(a) * r, z = MZ + Math.sin(a) * r;
      if (!ok(x, z, 1.4)) return null;
      return zf() < 0.35 + 0.5 * glatt(0.45, 0.6, fbm(x * 0.6 + 13, z * 0.6, 2)) ? [x, z] : null;
    });
    setzen(hafer, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.55, 0.045), ho, 0.8, 0.5, 0.25);
    // grünes Gras im Inneren und an der Quelle
    var gras = W.bueschel(10, 0.1, 0.26, 0.02, 7333, 0.12, 0.06, [0.04, 0.08, 0.015], [0.18, 0.36, 0.07]);
    var go = streuen(520, 7000, function () {
      var nahQ = zf() < 0.25, x, z;
      if (nahQ) { var qa = zf() * 6.283, qr = QR + 0.3 + Math.sqrt(zf()) * 1.8; x = QX + Math.cos(qa) * qr; z = QZ + Math.sin(qa) * qr; }
      else { x = MX - 11 + zf() * 22; z = MZ - 11 + zf() * 22; if (zf() > glatt(0.5, 0.68, fbm(x * 0.5 + 70, z * 0.5, 3)) * 0.9) return null; }
      return ok(x, z, 2.4) ? [x, z] : null;
    });
    setzen(gras, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.24, 0.035), go, 0.8, 0.6, 0.2, [0.9, 0.95, 0.85]);
    // Blütenbüsche: dunkles, glänzendes Laub mit großen roten (oder gelben) Blüten
    function busch(blume, seed) {
      var t = [], z2 = W.zufall(seed);
      for (var k = 0; k < 7; k++) {
        var a = k / 7 * 6.283 + z2() * 0.5, rr = 0.12 + z2() * 0.12, h = 0.2 + z2() * 0.22, lb = new T.SphereGeometry(0.17 + z2() * 0.08, 12, 9), lp = lb.attributes.position, lc = [];
        for (var j = 0; j < lp.count; j++) { var bx = lp.getX(j), by = lp.getY(j), bz = lp.getZ(j), kk = 1 + 0.16 * Math.sin(bx * 41 + bz * 37) * Math.sin(by * 33) + 0.08 * Math.sin(bx * 90 - by * 70 + bz * 60); lp.setXYZ(j, bx * kk, by * kk * 0.8, bz * kk); var hl = (0.6 + 0.5 * glatt(-0.1, 0.12, by)) * (0.8 + 0.4 * vrausch(bx * 60 + seed, bz * 60 + by * 40)); lc.push(0.04 * hl, 0.16 * hl, 0.04 * hl); }
        lb.setAttribute('color', new T.Float32BufferAttribute(lc, 3)); lb.computeVertexNormals(); lb.translate(Math.cos(a) * rr, h, Math.sin(a) * rr); t.push({ g: lb, m: null });
      }
      for (k = 0; k < 9; k++) {
        var ba = z2() * 6.283, br = 0.18 + z2() * 0.16, bh = 0.25 + z2() * 0.25;
        for (var bl = 0; bl < 5; bl++) { var pg = new T.SphereGeometry(0.04, 6, 4); pg.scale(1, 0.35, 0.7); pg.translate(0.035, 0, 0); pg.rotateY(bl / 5 * 6.283); farbig(pg, blume); pg.translate(Math.cos(ba) * br, bh, Math.sin(ba) * br); t.push({ g: pg, m: null }); }
        var st = new T.SphereGeometry(0.014, 5, 4); farbig(st, [1, 0.85, 0.3]); st.translate(Math.cos(ba) * br, bh + 0.02, Math.sin(ba) * br); t.push({ g: st, m: null });
      }
      return W.zusammen(t);
    }
    var heime = [].concat(PLAETZE.wichte, PLAETZE.krabben, PLAETZE.werfer, PLAETZE.rudel, [PLAETZE.knack]);
    var bo = streuen(34, 2500, function () { var x = MX - 11 + zf() * 22, z = MZ - 11 + zf() * 22; return ok(x, z, 1.8) && wegAbst(x, z) > 1.0 && !heime.some(function (h) { return Math.hypot(h[0] - x, h[1] - z) < 1.4; }) ? [x, z] : null; });
    var bmat = KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }), 'grob', 0.002, 0.6, 0.25);
    var rot = bo.filter(function (p, n) { return n % 3 !== 2; }), gelb = bo.filter(function (p, n) { return n % 3 === 2; });
    [[busch([0.85, 0.05, 0.08], 7351), rot], [busch([1.0, 0.7, 0.08], 7353), gelb]].forEach(function (q) {
      var im = setzen(q[0], bmat, q[1], 0.8, 0.6, 0.1, null, true);
      q[1].forEach(function (p) { H.push({ x: p[0], z: p[1], r: 0.25 }); });
      return im;
    });
    // Farn an der Quelle
    var farn = W.bueschel(12, 0.16, 0.34, 0.032, 7371, 0.05, 0.08, [0.03, 0.05, 0.015], [0.1, 0.28, 0.06]);
    var fo = streuen(40, 1200, function () { var fa = zf() * 6.283, fr = QR + 0.4 + Math.sqrt(zf()) * 1.4, x = QX + Math.cos(fa) * fr, z = QZ + Math.sin(fa) * fr; return ok(x, z) ? [x, z] : null; });
    setzen(farn, W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: T.DoubleSide }), 0.3, 0.03), fo, 0.8, 0.6, 0.2);
  };

  KK.Insel7 = Insel7;
  (KK.INSELN_MEHR = KK.INSELN_MEHR || []).push({ nr: 7, mx: MX, mz: MZ, kueste: kueste, bauen: function (szene, renderer, welt, vorige, opts) { return new Insel7(szene, renderer, welt, vorige, opts); } });
})();
/* Kettenkrach – Bonus-Inseln (seine Wünsche 13.12.: „Bonusinseln, wo man sich nur Taler holen kann, indem man Steine oder
   Eis oder … klopft“ und „Wege von Insel zu Insel – ich will auch von drei auf eins kommen“).
   Keine Gegner, nur Dinge zum Draufhauen: jeder Treffer bringt Taler, ist es kaputt, gibt es eine Handvoll obendrauf,
   nach ein, zwei Minuten wächst es nach. In der Mitte liegt der Steinbruch mit Stegen zu allen vier Hauptinseln – so kommt
   man von jeder Insel auf jede andere. Dazu hat jede Hauptinsel ab der zweiten eine kleine Bonus-Insel mit eigenem Look.
   Nummern ab 101 (die Hauptinseln zählen 1, 2, 3 …). kette-welt.js baut sie nach den Hauptinseln, kette-spiel.es.js macht die
   Klopf-Dinge lebendig (Treffer, Taler, Nachwachsen). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  var T, W, B, glatt, fbm, vrausch;

  /* ---------- Form: Ellipse mit leicht welligem Ufer ---------- */
  function form(d) {
    d.randR = function (a) { var u = Math.cos(a - d.w0), v = Math.sin(a - d.w0); return (1 / Math.sqrt(u * u / (d.A * d.A) + v * v / (d.B * d.B))) * (1 + 0.05 * Math.sin(3 * a + d.seed) + 0.04 * Math.sin(5 * a + d.seed * 2)); };
    d.kueste = function (x, z) { var dx = x - d.mx, dz = z - d.mz; return d.randR(Math.atan2(dz, dx)) - Math.hypot(dx, dz); };
    d.R = Math.max(d.A, d.B) * 1.1;
    return d;
  }
  // Lage im Browser ausgerechnet: überall mindestens 4,5 m Wasser zu den Nachbarn, Stege 9–13 m, Anleger frei von Hütte, Höhle, Tempel
  var DEFS = [
    // versatz: der Steg zu Insel 3 zielt 4 m weiter südlich (sonst endet er direkt an der Berghütte), der zu Insel 4 etwas
    // nordöstlich (sonst läuft man gegen die Pyramidenecke)
    { nr: 101, art: 'stein', name: 'La Cantera', ikon: '⛏️', mx: 25, mz: 20, A: 13, B: 9, w0: Math.atan2(23.5, 25), an: [1, 2, 3, 4, 5], seed: 1, versatz: { 3: [0, 4], 4: [4, -2] } },
    { nr: 102, art: 'kuerbis', name: 'El Huerto de Calabazas', ikon: '🎃', mx: 30, mz: -29.5, A: 8.6, B: 6.9, w0: 0.2, an: [2], seed: 2 },
    { nr: 103, art: 'eis', name: 'El Témpano', ikon: '🧊', mx: 78.6, mz: 23.6, A: 8.2, B: 7.0, w0: 0.4, an: [3], seed: 3 },
    { nr: 104, art: 'kristall', name: 'La Isla de Cristal', ikon: '💎', mx: 56.6, mz: 68.2, A: 8.6, B: 7.4, w0: -0.3, an: [4], seed: 4 }
  ].map(form);
  KK.BONUS_INSELN = DEFS;
  // Zielpunkt eines Stegs auf der Bonus-Insel (meist die Mitte, mit „versatz“ etwas daneben) – Welt und Insel rechnen gleich
  function anker(d, n) { var v = (d.versatz && d.versatz[n]) || [0, 0]; return { mx: d.mx + v[0], mz: d.mz + v[1], kueste: d.kueste }; }
  KK.BONUS_ANKER = anker;

  /* ---------- Klopf-Dinge: wie oft man draufhauen muss (max), was ein Schlag wert ist (wert × Grundbetrag) ---------- */
  var KLOPF = {
    stein:          { max: 6, wert: 1,   r: 0.62, h: 0.78, splitter: 'stein',    stoff: 'stein',    karte: '#b8b0a0', name: 'Roca' },
    gold:           { max: 10, wert: 5,   r: 0.7,  h: 0.86, splitter: 'gold',     stoff: 'stein',    karte: '#ffd23c', name: 'Veta de oro', glanz: true },
    kuerbis:        { max: 4, wert: 1,   r: 0.5,  h: 0.62, splitter: 'kuerbis',  stoff: 'kuerbis',  karte: '#ff8a1e', name: 'Calabaza' },
    fass:           { max: 5, wert: 1.4, r: 0.44, h: 0.92, splitter: 'holz',     stoff: 'holz',     karte: '#a8743a', name: 'Barril' },
    goldkuerbis:    { max: 8, wert: 5,   r: 0.6,  h: 0.72, splitter: 'gold',     stoff: 'kuerbis',  karte: '#ffd23c', name: 'Calabaza dorada', glanz: true },
    eis:            { max: 7, wert: 1.2, r: 0.55, h: 0.98, splitter: 'eis',      stoff: 'eis',      karte: '#bfe8ff', name: 'Bloque de hielo' },
    goldeis:        { max: 11, wert: 6,   r: 0.66, h: 1.12, splitter: 'eis',      stoff: 'eis',      karte: '#ffd23c', name: 'Tesoro en el hielo', glanz: true },
    kristall:       { max: 7, wert: 1.5, r: 0.55, h: 1.1,  splitter: 'kristall', stoff: 'kristall', karte: '#c88aff', name: 'Cristal' },
    riesenkristall: { max: 12, wert: 7,   r: 0.78, h: 1.8,  splitter: 'kristall', stoff: 'kristall', karte: '#ffd23c', name: 'Cristal gigante', glanz: true }
  };
  KK.KLOPF = KLOPF;

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  /* ---------- Themen: Boden (Höhe + Farbe), Licht, Texte, was zum Klopfen da ist ---------- */
  var THEMEN = {
    stein: {
      klopf: [['gold', 2], ['stein', 10]],
      licht: { nebel: 0xcdc6b6, oben: 0xf0ece0, unten: 0x7a7060 }, bodenArt: { staub: 0xb8ae9a, splitter: 'stein' },
      titel: '⛏️ Isla extra: La Cantera', klein: '¡Sin enemigos! Haz pedazos las rocas: cada golpe da monedas, y las vetas de oro, muchísimas. Desde aquí salen puentes a todas las islas.',
      wort: 'rocas', nass: [0.2, 0.19, 0.16], flach: [0.2, 0.4, 0.38], tief: [0.04, 0.15, 0.19],
      hoehe: function (x, z) { return 0.2 + 0.06 * fbm(x * 0.22 + 3, z * 0.22, 3) + 0.025 * Math.sin(x * 0.9 + z * 0.4); },
      farbe: function (x, z, k, n1, n2, n3) {
        // Schotter in warmem Grau-Braun, heller Abbau-Staub in Flecken, wenige gesägte Platten (wo schon abgebaut wurde),
        // dunkle feuchte Senken, Moos und Gras am Rand – keine Fliesen-Optik
        var KIES = [0.16, 0.14, 0.115], KIES2 = [0.25, 0.22, 0.18], STAUB = [0.38, 0.34, 0.27], PLATTE = [0.33, 0.3, 0.25], PLATTE2 = [0.26, 0.235, 0.2], FUGE = [0.08, 0.07, 0.055];
        var SENKE = [0.09, 0.075, 0.06], MOOS = [0.07, 0.11, 0.035], GRAS = [0.11, 0.17, 0.045], ROST = [0.3, 0.17, 0.08];
        var f = mix(KIES, KIES2, n1 * 0.75 + n3 * 0.25);
        f = mix(f, STAUB, glatt(0.62, 0.78, fbm(x * 0.42 + 40, z * 0.42, 3)) * 0.45);
        f = mix(f, ROST, glatt(0.72, 0.82, fbm(x * 0.6 - 20, z * 0.6 + 7, 2)) * 0.35);               // eisenhaltige, rostige Stellen
        var platten = glatt(0.71, 0.77, fbm(x * 0.14 + 9, z * 0.14 - 4, 3));                         // nur ein paar Felder mit Platten (gut ein Zehntel)
        if (platten > 0.01) {
          var ox = Math.floor(z / 0.95) * 0.37, tx = (x + ox) / 1.35, tz = z / 0.95, fx = Math.abs(tx - Math.round(tx)), fz = Math.abs(tz - Math.round(tz));
          var p = mix(PLATTE, PLATTE2, W.hash2(Math.round(tx) + 70, Math.round(tz) + 30) * 0.8 + n3 * 0.2);
          p = mix(p, FUGE, glatt(0.05, 0.015, Math.min(fx * 1.35, fz * 0.95)) * 0.85);
          p = mix(p, f, glatt(0.45, 0.7, n2) * 0.6);                                                    // halb mit Schotter überstreut
          f = mix(f, p, platten * 0.9);
        }
        f = mix(f, SENKE, glatt(0.4, 0.28, fbm(x * 0.35 + 3, z * 0.35 + 50, 3)) * 0.6);               // feuchte, dunkle Senken
        var kiesel = glatt(0.8, 0.88, n3); f = mix(f, [f[0] * 1.6, f[1] * 1.55, f[2] * 1.45], kiesel * 0.55);   // helle Kiesel
        f = mix(f, [f[0] * 0.55, f[1] * 0.55, f[2] * 0.55], glatt(0.22, 0.12, n3) * 0.5);                      // dunkle Kiesel
        f = mix(f, mix(MOOS, GRAS, n2), glatt(0.7, 0.8, fbm(x * 0.5 + 90, z * 0.5, 2)) * 0.5);                  // Moosflecken
        if (k < 2.8) f = mix(f, mix(GRAS, MOOS, n2 * 0.6), glatt(2.8, 1.5, k + (n1 - 0.5) * 1.2) * 0.75);       // am Ufer wächst Gras
        return f;
      }
    },
    kuerbis: {
      klopf: [['goldkuerbis', 1], ['fass', 2], ['kuerbis', 7]],
      licht: { nebel: 0xe8cca8, oben: 0xffe2bc, unten: 0x6a4a28 }, bodenArt: { staub: 0x7a5a38, splitter: 'erde' },
      titel: '🎃 Isla extra: El Huerto de Calabazas', klein: '¡Sin enemigos! Revienta calabazas y barriles: cada golpe da monedas, y la calabaza dorada, más que nada.',
      wort: 'calabazas', nass: [0.13, 0.09, 0.05], flach: [0.2, 0.36, 0.3], tief: [0.04, 0.14, 0.16],
      reihe: function (x, z, d) { return (x - d.mx) * Math.cos(d.w0 + 1.2) + (z - d.mz) * Math.sin(d.w0 + 1.2); },
      hoehe: function (x, z, d) { return 0.24 + 0.04 * fbm(x * 0.3, z * 0.3, 2) + 0.035 * Math.sin(this.reihe(x, z, d) * 5.7); },
      farbe: function (x, z, k, n1, n2, n3, d) {
        var ERDE = [0.17, 0.1, 0.05], ERDE2 = [0.25, 0.16, 0.08], FURCHE = [0.09, 0.05, 0.025], STROH = [0.5, 0.38, 0.16], GRAS = [0.16, 0.22, 0.05], GRAS2 = [0.3, 0.3, 0.08];
        var r = Math.sin(this.reihe(x, z, d) * 5.7 + n2 * 0.6), f = mix(ERDE, ERDE2, n1);
        f = mix(f, FURCHE, glatt(-0.3, -0.85, r) * 0.75); f = mix(f, [f[0] * 1.25, f[1] * 1.2, f[2] * 1.1], glatt(0.4, 0.9, r) * 0.6);   // Furchen dunkel, Dämme hell
        f = mix(f, STROH, glatt(0.8, 0.9, n3) * 0.7);                                                                                 // Strohhalme
        var rand = glatt(2.4, 1.2, k + (n1 - 0.5) * 1.4); f = mix(f, mix(GRAS, GRAS2, n2), rand * 0.9);                                // Grasrand
        return f;
      }
    },
    eis: {
      klopf: [['goldeis', 1], ['eis', 8]],
      licht: { nebel: 0xdcecf8, oben: 0xeaf4ff, unten: 0xa8c4d8 }, bodenArt: { staub: 0xf2f8ff, splitter: 'schnee' },
      titel: '🧊 Isla extra: El Témpano', klein: '¡Sin enemigos! Rompe los bloques de hielo: dentro hay monedas y peces, y en el hielo dorado, todo un tesoro.',
      wort: 'bloques de hielo', nass: [0.4, 0.52, 0.6], flach: [0.3, 0.55, 0.62], tief: [0.05, 0.17, 0.24],
      hoehe: function (x, z) { return 0.2 + 0.09 * fbm(x * 0.25 + 7, z * 0.25, 3); },
      farbe: function (x, z, k, n1, n2, n3) {
        var SCHNEE = [0.74, 0.78, 0.84], SCHNEE2 = [0.6, 0.66, 0.76], EIS = [0.3, 0.52, 0.66], EIS2 = [0.46, 0.68, 0.8], RISS = [0.16, 0.3, 0.42];
        var f = mix(SCHNEE, SCHNEE2, n1 * 0.7 + n3 * 0.15);
        var eis = glatt(0.56, 0.64, fbm(x * 0.32 + 11, z * 0.32, 3));                    // blanke Eisflächen
        if (eis > 0.01) {
          var e = mix(EIS, EIS2, n2), riss = glatt(0.05, 0.0, Math.abs(Math.sin(x * 2.3 + n2 * 4) * Math.sin(z * 2.1 - x * 0.6 + n1 * 3)));
          e = mix(e, RISS, riss * 0.7); f = mix(f, e, eis * 0.85);
        }
        f = mix(f, [f[0] * 1.08, f[1] * 1.08, f[2] * 1.06], glatt(0.8, 0.92, n3));          // Glitzern
        return f;
      }
    },
    kristall: {
      klopf: [['riesenkristall', 1], ['kristall', 8]],
      licht: { nebel: 0xc8bce0, oben: 0xefe2ff, unten: 0x4a3e66 }, bodenArt: { staub: 0x9a8cb8, splitter: 'kristall' },
      titel: '💎 Isla extra: La Isla de Cristal', klein: '¡Sin enemigos! Arranca los cristales brillantes: cada golpe da monedas, y el cristal gigante, más que nada.',
      wort: 'cristales', nass: [0.1, 0.09, 0.14], flach: [0.2, 0.34, 0.44], tief: [0.04, 0.12, 0.2],
      hoehe: function (x, z) { return 0.22 + 0.08 * fbm(x * 0.3 + 2, z * 0.3, 3); },
      farbe: function (x, z, k, n1, n2, n3) {
        var SCHIEFER = [0.055, 0.05, 0.08], SCHIEFER2 = [0.11, 0.1, 0.145], ADER = [0.55, 0.3, 0.9], ADER2 = [0.25, 0.65, 0.85], SAND = [0.22, 0.2, 0.28], MOOS = [0.06, 0.09, 0.07];
        var f = mix(SCHIEFER, SCHIEFER2, n1 * 0.8 + n3 * 0.2);
        f = mix(f, SAND, glatt(0.64, 0.76, fbm(x * 0.45 + 30, z * 0.45, 2)) * 0.45);        // glitzernder Sand in Mulden
        f = mix(f, MOOS, glatt(0.7, 0.8, fbm(x * 0.6 + 77, z * 0.6, 2)) * 0.5);              // dunkles Moos
        var adern = glatt(0.62, 0.7, fbm(x * 0.2 + 13, z * 0.2 - 8, 2));                      // Adern nur in einzelnen Feldern, nicht überall
        var ader = glatt(0.028, 0.0, Math.abs(Math.sin(x * 1.3 + n2 * 4.5) * Math.sin(z * 1.5 - n1 * 3.5)));
        f = mix(f, mix(ADER, ADER2, glatt(0.4, 0.6, n2)), ader * adern * 0.55);                 // leuchtende Adern im Fels
        f = mix(f, [0.8, 0.75, 0.95], glatt(0.92, 0.98, n3) * 0.35);                            // Funkeln
        return f;
      }
    }
  };

  /* ---------- gemeinsame Materialien ---------- */
  var M = null;
  function mats() {
    if (M) return M;
    M = {
      fels: KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), 'grob', 0.003, 0.35, 0.2),
      gold: new T.MeshStandardMaterial({ color: 0xffc640, metalness: 1, roughness: 0.24, emissive: 0x5a3400, emissiveIntensity: 0.7 }),
      kuerbis: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }),
      stiel: new T.MeshStandardMaterial({ color: 0x4e5a24, roughness: 0.85 }),
      holz: KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 'holz', 0.0025, 0.5, 0.3),
      eisen: new T.MeshStandardMaterial({ color: 0x46464c, metalness: 0.8, roughness: 0.45 }),
      eis: new T.MeshStandardMaterial({ color: 0x8fd0ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.62, envMapIntensity: 1.8, emissive: 0x0e4a7a, emissiveIntensity: 0.55, depthWrite: false }),
      schnee: new T.MeshStandardMaterial({ color: 0xf4f8ff, roughness: 0.75 }),
      fisch: new T.MeshStandardMaterial({ color: 0xe8702a, roughness: 0.4, metalness: 0.2 }),
      licht: new T.MeshStandardMaterial({ color: 0xffd890, emissive: 0xffa630, emissiveIntensity: 1.2, roughness: 0.4 }),
      kristall: {}
    };
    return M;
  }
  function kristallMat(hex, stark) {
    var m = mats().kristall, k = hex + (stark ? 's' : '');
    if (!m[k]) m[k] = new T.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: stark ? 0.7 : 0.45, roughness: 0.1, metalness: 0.15, flatShading: true, transparent: true, opacity: 0.9, vertexColors: true });
    return m[k];
  }
  function faerben(g, fn) {   // Eckfarben aus fn(x, y, z) -> [r,g,b] (linear)
    var pa = g.attributes.position, c = [];
    for (var i = 0; i < pa.count; i++) { var f = fn(pa.getX(i), pa.getY(i), pa.getZ(i)); c.push(f[0], f[1], f[2]); }
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return g;
  }
  function farbeMal(mesh, f) {
    var c = mesh.geometry.attributes.color; if (!c) return;
    for (var i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * f[0]), Math.min(1, c.getY(i) * f[1]), Math.min(1, c.getZ(i) * f[2]));
    c.needsUpdate = true;
  }

  /* ---------- Modelle der Klopf-Dinge (Ursprung = Boden-Mitte) ---------- */
  // Felsbrocken: gebrochen mit glatten Spaltflächen (wie im Steinbruch abgeschlagen), Goldader mit Nuggets
  // Gesteinsarten (Farben vor dem Quadrieren): Granit grau, Sandstein warm, Schiefer dunkel – jeder Brocken etwas anders
  var GESTEIN = [[0.56, 0.54, 0.52], [0.62, 0.53, 0.42], [0.5, 0.47, 0.44], [0.6, 0.5, 0.44]];
  function brocken(zf, gold, dunkel) {
    var g = new T.IcosahedronGeometry(1, 3), pa = g.attributes.position, v = new T.Vector3(), sd = zf() * 50, schnitte = [], rad = [];
    for (var s = 0; s < 7; s++) { var a = zf() * 6.283, b = (s < 2 ? 0.9 : -0.1) + zf() * 0.8; schnitte.push([Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b), 0.6 + zf() * 0.2]); }
    for (var j = 0; j < pa.count; j++) {
      v.fromBufferAttribute(pa, j);
      v.multiplyScalar(0.76 + 0.38 * fbm(v.x * 1.25 + sd, v.z * 1.25 + v.y * 1.1, 3) + 0.05 * vrausch(v.x * 7 + sd, v.y * 7 + v.z * 3));
      for (var c = 0; c < schnitte.length; c++) { var q = schnitte[c], dd = v.x * q[0] + v.y * q[1] + v.z * q[2]; if (dd > q[3]) { v.x -= q[0] * (dd - q[3]) * 0.96; v.y -= q[1] * (dd - q[3]) * 0.96; v.z -= q[2] * (dd - q[3]) * 0.96; } }   // glatte Bruchflächen
      if (v.y < -0.18) v.y = -0.18 - (v.y + 0.18) * 0.2;
      rad.push(v.length());
      pa.setXYZ(j, v.x, v.y + 0.18, v.z);
    }
    g.computeVertexNormals();
    var na = g.attributes.normal, col = [], gs = GESTEIN[Math.floor(zf() * GESTEIN.length)], rmax = Math.max.apply(null, rad);
    for (j = 0; j < pa.count; j++) {
      var x = pa.getX(j), y = pa.getY(j), z = pa.getZ(j), ny = na.getY(j), oben = glatt(0.55, 0.95, ny);
      var hell = 0.72 + 0.42 * fbm(x * 2.2 + sd, z * 2.2 + y * 1.5, 3) + 0.12 * (vrausch(x * 9 + sd, y * 9 + z * 4) - 0.5);
      hell *= 0.6 + 0.4 * glatt(0.55, 0.95, rad[j] / rmax);                                                     // Mulden und Kerben dunkler
      var riss = glatt(0.05, 0.0, Math.abs(Math.sin(x * 5.5 + y * 2 + 3.5 * fbm(x * 1.8 + sd, z * 1.8, 2)) * Math.sin(z * 4.8 - y * 3 + sd)));
      hell *= 1 - 0.55 * riss;                                                                                    // feine Risse
      var cr = gs[0] * hell, cg = gs[1] * hell, cb = gs[2] * hell;
      if (dunkel) { cr *= 0.5; cg *= 0.47; cb *= 0.58; }
      cr += (0.66 - cr) * oben * 0.16; cg += (0.61 - cg) * oben * 0.16; cb += (0.53 - cb) * oben * 0.16;     // etwas Staub obenauf
      var moos = glatt(0.42, 0.12, y) * glatt(0.3, 0.8, fbm(x * 3 + sd, z * 3, 2)) * (dunkel ? 0 : 0.7);
      cr += (0.26 - cr) * moos; cg += (0.33 - cg) * moos; cb += (0.12 - cb) * moos;                            // Moos unten
      if (gold) { var ader = glatt(0.17, 0.04, Math.abs(Math.sin(x * 6 + y * 4.5 + 2.5 * fbm(x * 2 + sd, z * 2, 2)))); cr += (0.98 - cr) * ader; cg += (0.7 - cg) * ader; cb += (0.18 - cb) * ader; }
      col.push(cr * cr, cg * cg, cb * cb);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    var gr = new T.Group(), m = new T.Mesh(g, mats().fels); m.castShadow = true; m.receiveShadow = true; gr.add(m);
    if (gold) {   // Nuggets stecken im Fels
      for (var n = 0; n < 9; n++) {
        var a2 = zf() * 6.283, h2 = 0.25 + zf() * 0.6, nu = new T.Mesh(new T.IcosahedronGeometry(0.05 + zf() * 0.06, 0), mats().gold);
        nu.position.set(Math.cos(a2) * (0.86 - h2 * 0.35), h2, Math.sin(a2) * (0.86 - h2 * 0.35)); nu.rotation.set(zf() * 3, zf() * 3, 0); nu.castShadow = true; gr.add(nu);
      }
    }
    return gr;
  }
  // Kürbis: acht tiefe Rippen, oben eine Delle mit gebogenem Stiel; der Goldkürbis ist aus purem Gold
  function kuerbis(zf, gold) {
    var g = new T.SphereGeometry(1, 32, 18), pa = g.attributes.position, v = new T.Vector3(), rip = 7 + Math.floor(zf() * 3);
    for (var j = 0; j < pa.count; j++) {
      v.fromBufferAttribute(pa, j);
      var a = Math.atan2(v.z, v.x), r = Math.pow(Math.abs(Math.cos(a * rip / 2)), 0.55), k = 0.88 + 0.12 * r, ry = Math.hypot(v.x, v.z);
      v.x *= k; v.z *= k; v.y *= 0.74;
      v.y -= 0.16 * glatt(0.32, 0.0, ry) * (v.y > 0 ? 1 : -0.6);
      pa.setXYZ(j, v.x, v.y + 0.7, v.z);
    }
    g.computeVertexNormals();
    faerben(g, function (x, y, z) { var a = Math.atan2(z, x), r = Math.pow(Math.abs(Math.cos(a * rip / 2)), 0.55), f = 0.55 + 0.45 * r, gn = glatt(1.25, 1.42, y) * 0.5; return [0.95 * f * (1 - gn) + 0.2 * gn, 0.36 * f * (1 - gn * 0.3), 0.03 * f]; });
    var gr = new T.Group(), m = new T.Mesh(g, gold ? mats().gold : mats().kuerbis); m.castShadow = true; m.receiveShadow = true; gr.add(m);
    var st = new T.CylinderGeometry(0.06, 0.1, 0.32, 7, 3); st.translate(0, 0.16, 0);
    var sp = st.attributes.position; for (j = 0; j < sp.count; j++) { var yy = sp.getY(j); sp.setX(j, sp.getX(j) + yy * yy * 0.9); }
    st.computeVertexNormals();
    var stiel = new T.Mesh(st, gold ? mats().gold : mats().stiel); stiel.position.y = 1.3; stiel.rotation.y = zf() * 6.283; stiel.castShadow = true; gr.add(stiel);
    return gr;
  }
  // Fass: gewölbte Dauben (hell/dunkel im Wechsel), drei Eisenreifen, Deckel
  function fass(zf) {
    var prof = []; for (var i = 0; i <= 12; i++) { var y = i / 12; prof.push(new T.Vector2(0.84 + 0.16 * Math.sin(Math.PI * y), y * 2)); }
    var g = new T.LatheGeometry(prof, 24);
    faerben(g, function (x, y, z) { var a = Math.atan2(z, x), d = Math.floor((a + Math.PI) / (2 * Math.PI) * 14), f = 0.75 + 0.25 * W.hash2(d, 3) ; return [0.42 * f * f, 0.26 * f * f, 0.12 * f * f]; });
    var gr = new T.Group(), m = new T.Mesh(g, mats().holz); m.castShadow = true; m.receiveShadow = true; gr.add(m);
    [0.18, 1.0, 1.82].forEach(function (y) { var r = 0.84 + 0.16 * Math.sin(Math.PI * y / 2) + 0.02, t = new T.Mesh(new T.TorusGeometry(r, 0.035, 6, 32), mats().eisen); t.rotation.x = Math.PI / 2; t.position.y = y; t.castShadow = true; gr.add(t); });
    var deckel = new T.Mesh(faerben(new T.CircleGeometry(0.85, 24), function () { return [0.2, 0.12, 0.05]; }), mats().holz); deckel.rotation.x = -Math.PI / 2; deckel.position.y = 1.97; gr.add(deckel);
    gr.scale.set(0.5, 0.5, 0.5); var aussen = new T.Group(); aussen.add(gr); return aussen;
  }
  // Eisblock: kantig mit weichen Ecken, Schneehaube obendrauf, drin ein Fisch, Taler – oder (Goldeis) eine kleine Schatztruhe
  function eisblock(zf, gold) {
    var g = new T.BoxGeometry(1.7, 1.7, 1.7, 5, 5, 5), pa = g.attributes.position, v = new T.Vector3(), sd = zf() * 30;
    for (var j = 0; j < pa.count; j++) {
      v.fromBufferAttribute(pa, j);
      var k = 1 - 0.12 * (Math.abs(v.x) * Math.abs(v.y) + Math.abs(v.y) * Math.abs(v.z) + Math.abs(v.x) * Math.abs(v.z));   // Ecken abgerundet
      v.multiplyScalar(k * 0.6); v.x += 0.06 * (vrausch(v.y * 3 + sd, v.z * 3) - 0.5); v.z += 0.06 * (vrausch(v.x * 3, v.y * 3 + sd) - 0.5);
      pa.setXYZ(j, v.x, v.y + 0.5, v.z);
    }
    g.computeVertexNormals();
    var gr = new T.Group(), m = new T.Mesh(g, mats().eis); m.renderOrder = 5; m.castShadow = true; gr.add(m);
    var haube = new T.Mesh(new T.SphereGeometry(0.5, 18, 8, 0, 6.283, 0, 1.2), mats().schnee); haube.scale.set(0.62, 0.2, 0.55); haube.position.set(0.12, 0.93, -0.1); haube.castShadow = true; gr.add(haube);   // kleine Schneemütze, das Eis bleibt sichtbar
    if (gold) {
      var truhe = new T.Group(), kasten = new T.Mesh(new T.BoxGeometry(0.42, 0.24, 0.28), mats().holz), deckel = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.42, 12, 1, false, 0, Math.PI), mats().gold);
      faerben(kasten.geometry, function () { return [0.3, 0.16, 0.06]; }); deckel.rotation.z = Math.PI / 2; deckel.position.y = 0.12; truhe.add(kasten, deckel);
      truhe.position.set(0, 0.42, 0); truhe.rotation.y = 0.5; gr.add(truhe);
    } else if (zf() < 0.5) {   // ein eingefrorener Fisch
      var fi = new T.Group(), leib = new T.Mesh(new T.SphereGeometry(0.2, 14, 10), mats().fisch); leib.scale.set(1.2, 0.42, 0.3); fi.add(leib);
      var schwanz = new T.Mesh(new T.ConeGeometry(0.1, 0.16, 4), mats().fisch); schwanz.rotation.z = Math.PI / 2; schwanz.position.x = -0.3; schwanz.scale.z = 0.3; fi.add(schwanz);
      fi.position.set(0, 0.5, 0); fi.rotation.set(0.2, zf() * 6.283, 0.35); gr.add(fi);
    } else {                   // ein Häufchen Taler
      for (var t = 0; t < 4; t++) { var mu = new T.Mesh(new T.CylinderGeometry(0.09, 0.09, 0.025, 14), mats().gold); mu.position.set((zf() - 0.5) * 0.1, 0.3 + t * 0.03, (zf() - 0.5) * 0.1); mu.rotation.set(0.2 + zf() * 0.2, 0, zf() * 0.2); gr.add(mu); }
    }
    return gr;
  }
  // Kristall-Büschel: sechseckige Säulen mit Spitze, schräg aus einem dunklen Stein; leuchtet nachts von selbst
  var KRISTALL_FARBEN = [0xa86aff, 0x4ad8ff, 0xff6ac8, 0x6affc0];
  function kristall(zf, riesig) {
    var hex = riesig ? 0xffe27a : KRISTALL_FARBEN[Math.floor(zf() * KRISTALL_FARBEN.length)], teile = [], E = new T.Euler(), Q = new T.Quaternion(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    var n = riesig ? 7 : 5 + Math.floor(zf() * 3);
    for (var i = 0; i < n; i++) {
      var L = (riesig ? 1.75 : 1.0) * (i === 0 ? 1 : 0.45 + zf() * 0.4), w = L * (riesig ? 0.17 : 0.2);
      var g = new T.LatheGeometry([new T.Vector2(0, -0.05), new T.Vector2(w, 0), new T.Vector2(w * 1.06, L * 0.74), new T.Vector2(0, L)], 6);
      faerben(g, function (x, y) { var f = 0.45 + 0.55 * Math.min(1, Math.max(0, y / L)); return [f, f, f]; });
      var a = i / n * 6.283 + zf() * 0.5;
      E.set(i === 0 ? (zf() - 0.5) * 0.15 : Math.cos(a) * (0.35 + zf() * 0.4), zf() * 6.283, i === 0 ? (zf() - 0.5) * 0.15 : Math.sin(a) * (0.35 + zf() * 0.4)); Q.setFromEuler(E);
      teile.push({ g: g, m: new T.Matrix4().compose(P.set(i === 0 ? 0 : Math.cos(a) * 0.16, 0.08, i === 0 ? 0 : Math.sin(a) * 0.16), Q, S) });
    }
    var gr = new T.Group(), m = new T.Mesh(W.zusammen(teile), kristallMat(hex, riesig)); m.castShadow = true; gr.add(m);
    var fuss = brocken(zf, false, true); fuss.scale.set(0.42, 0.3, 0.42); gr.add(fuss);
    return gr;
  }

  /* ---------- Brunnen: Bruchstein-Mauer, Wasser, Holzgestell mit Satteldach, Kurbel und Eimer ---------- */
  function brunnenBauen(szene, zf, x, z, y0, steinF) {
    var g = new T.Group(), steine = [], holz = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    g.position.set(x, y0, z);
    for (var reihe = 0; reihe < 4; reihe++) {   // Mauerring aus einzelnen Steinen, jede Reihe versetzt
      var n = 13, rr = 0.86 - reihe * 0.01;
      for (var i = 0; i < n; i++) {
        var a = (i + (reihe % 2) * 0.5) / n * 6.283, b = new T.BoxGeometry(0.4, 0.17, 0.2), hell = 0.42 + zf() * 0.18;
        faerben(b, function () { return [hell * hell * steinF[0], hell * hell * steinF[1], hell * hell * steinF[2]]; });
        E.set((zf() - 0.5) * 0.05, -a + Math.PI / 2, (zf() - 0.5) * 0.05); Q.setFromEuler(E);
        M4.compose(P.set(Math.cos(a) * rr, 0.09 + reihe * 0.175, Math.sin(a) * rr), Q, S); steine.push({ g: b, m: M4.clone() });
      }
    }
    for (i = 0; i < 13; i++) {   // flache Deckplatten
      var a2 = i / 13 * 6.283, d = new T.BoxGeometry(0.46, 0.07, 0.3), h2 = 0.5 + zf() * 0.12;
      faerben(d, function () { return [h2 * h2 * steinF[0], h2 * h2 * steinF[1], h2 * h2 * steinF[2]]; });
      E.set(0, -a2 + Math.PI / 2, 0); Q.setFromEuler(E); M4.compose(P.set(Math.cos(a2) * 0.86, 0.74, Math.sin(a2) * 0.86), Q, S); steine.push({ g: d, m: M4.clone() });
    }
    var innen = new T.CylinderGeometry(0.72, 0.72, 0.7, 20, 1, true); faerben(innen, function () { return [0.04, 0.035, 0.03]; }); innen.scale(-1, 1, 1);
    steine.push({ g: innen, m: new T.Matrix4().makeTranslation(0, 0.38, 0) });
    var stein = new T.Mesh(W.zusammen(steine), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), 'grob', 0.003, 0.35, 0.2))); stein.castShadow = true; stein.receiveShadow = true; g.add(stein);
    var wasser = new T.Mesh(new T.CircleGeometry(0.72, 24), new T.MeshStandardMaterial({ color: 0x0c2c36, roughness: 0.04, metalness: 0.35, emissive: 0x031418, emissiveIntensity: 0.5 }));
    wasser.rotation.x = -Math.PI / 2; wasser.position.y = 0.46; g.add(wasser);
    function brett(w, h, l, px, py, pz, rx, rz, f) { var bg = new T.BoxGeometry(w, h, l, f.call ? 12 : 1, 1, f.call ? 6 : 1); faerben(bg, f.call ? f : function () { return f; }); E.set(rx || 0, 0, rz || 0); Q.setFromEuler(E); M4.compose(P.set(px, py, pz), Q, S); holz.push({ g: bg, m: M4.clone() }); }
    function schindeln(x, y, z) {   // Reihen versetzter Holzschindeln, unten an jeder Reihe eine dunkle Kante, hier und da Moos
      var reihe = Math.floor((z + 0.39) / 0.13), sp = Math.floor((x + 1 + reihe * 0.09) / 0.17), kante = glatt(0.025, 0.0, ((z + 0.39) % 0.13)), h = 0.75 + 0.35 * W.hash2(sp, reihe);
      var f = [0.3 * h, 0.17 * h, 0.08 * h]; f = mix(f, [0.06, 0.035, 0.02], kante * 0.8);
      return mix(f, [0.12, 0.16, 0.05], W.hash2(sp + 9, reihe + 3) > 0.85 ? 0.6 : 0);
    }
    var HF = [0.2, 0.12, 0.06], DF = [0.13, 0.07, 0.035];
    brett(0.1, 1.94, 0.1, -0.82, 0.97, 0, 0, 0, HF); brett(0.1, 1.94, 0.1, 0.82, 0.97, 0, 0, 0, HF);   // zwei Pfosten bis unter den First
    var walze = new T.CylinderGeometry(0.07, 0.07, 1.7, 10); faerben(walze, function () { return HF; }); walze.rotateZ(Math.PI / 2); holz.push({ g: walze, m: new T.Matrix4().makeTranslation(0, 1.28, 0) });
    brett(0.05, 0.05, 0.28, 0.92, 1.28, 0.14, 0, 0, DF); brett(0.05, 0.22, 0.05, 0.92, 1.18, 0.28, 0, 0, DF);   // Kurbel (zeigt nach unten)
    [-1, 1].forEach(function (s) { brett(1.95, 0.05, 0.78, 0, 1.72, s * 0.3, s * 0.6, 0, schindeln); });   // Satteldach: First in der Mitte, Traufen außen tiefer
    brett(1.98, 0.09, 0.09, 0, 1.94, 0, 0, 0, HF);   // First
    var seil = new T.CylinderGeometry(0.012, 0.012, 0.42, 5); faerben(seil, function () { return [0.45, 0.38, 0.24]; }); holz.push({ g: seil, m: new T.Matrix4().makeTranslation(0.1, 1.07, 0) });
    var eimerG = new T.CylinderGeometry(0.13, 0.1, 0.2, 12); faerben(eimerG, function () { return HF; }); holz.push({ g: eimerG, m: new T.Matrix4().makeTranslation(0.1, 0.78, 0) });
    var h = new T.Mesh(W.zusammen(holz), W.durchsicht(KK.mitRelief(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), 'holz', 0.0025, 0.5, 0.3))); h.castShadow = true; h.receiveShadow = true; g.add(h);
    szene.add(g); return g;
  }

  /* ---------- die Insel ---------- */
  function BonusInsel(szene, renderer, welt, d, an, alle) {
    T = window.THREE; W = KK.WELT; B = KK.INSELBAU; glatt = W.glatt; fbm = W.fbm; vrausch = W.vrausch;
    var self = this, zf = W.zufall(9100 + d.nr * 17), th = THEMEN[d.art], kueste = d.kueste;
    this.def = d; this.nr = d.nr; this.mx = d.mx; this.mz = d.mz; this.R = d.R; this.randR = d.randR; this.kueste = kueste; this.bonus = true; this.art = d.art;
    this.hindernisse = []; this.reserviert = []; this.baumOrte = []; this.klopf = [];
    // Seegrund: wo eine andere Insel näher ist, weicht er nach unten aus (sonst flimmern zwei Böden übereinander)
    var nachbarn = alle.map(function (h) { return h.kueste; }).concat(DEFS.filter(function (o) { return o !== d; }).map(function (o) { return o.kueste; }));
    function grundEigen(x, z) { var h = th.hoehe(x, z, d), u = glatt(1.8, -1.7, kueste(x, z)); return h * (1 - u) - 1.34 * u; }
    function grund(x, z) {
      var ek = kueste(x, z);
      if (ek < -1) for (var i = 0; i < nachbarn.length; i++) { var nk = nachbarn[i](x, z); if (nk > ek) return grundEigen(x, z) - 0.6 * glatt(0, 1.5, nk - ek); }
      return grundEigen(x, z);
    }
    this.hoehe = grund;
    // Brunnen etwas hinter der Mitte (vom Spieler aus gesehen), davor Platz zum Verschnaufen
    var BX = d.mx + (d.art === 'stein' ? -1.2 : 0), BZ = d.mz - (d.art === 'stein' ? 0.4 : 0.6);
    this.quelle = { x: BX, z: BZ, r: 2.1, heim: [BX + 0.15, BZ + 2.0] };
    // Stege zu den Hauptinseln: die Kette sitzt auf der Seite der Hauptinsel – zu, bis diese Insel offen ist
    this.stege = an.map(function (h) {
      var hb = function (x, z) { return h.kueste(x, z) > kueste(x, z) ? h.hoehe(x, z) : grund(x, z); };
      var st = new B.Steg(szene, zf, h, anker(d, h.nr), hb); st.haupt = h.nr; return st;
    });
    this.platzFrei = function (x, z) {
      for (var i = 0; i < self.stege.length; i++) if (self.stege[i].frisch(x, z)) return false;
      return Math.hypot(x - BX, z - BZ) > 1.4 && Math.hypot(x - self.quelle.heim[0], z - self.quelle.heim[1]) > 1.3;
    };
    this.frei = function (x, z, r) {
      r = r || 0.3;
      if (kueste(x, z) < 0.95 + r) return false;
      var H = self.hindernisse, i;
      for (i = 0; i < H.length; i++) { var o = H[i]; if ((x - o.x) * (x - o.x) + (z - o.z) * (z - o.z) < (o.r + r) * (o.r + r)) return false; }
      var K = self.klopf;
      for (i = 0; i < K.length; i++) { var k = K[i]; if (k.da === false) continue; var kr = k.r * 0.85 + r; if ((x - k.x) * (x - k.x) + (z - k.z) * (z - k.z) < kr * kr) return false; }
      return true;
    };
    this.GROESSE = Math.ceil(d.R * 2 + 4); this.X0 = d.mx - this.GROESSE / 2; this.Z0 = d.mz - this.GROESSE / 2;
    this.boden(szene, renderer, zf, th, grund);
    var y0 = grund(BX, BZ);
    var steinF = d.art === 'eis' ? [0.9, 0.96, 1.08] : d.art === 'kristall' ? [0.72, 0.68, 0.86] : d.art === 'kuerbis' ? [1.05, 0.95, 0.82] : [1, 0.97, 0.9];
    brunnenBauen(szene, zf, BX, BZ, y0 - 0.02, steinF);
    this.hindernisse.push({ x: BX, z: BZ, r: 0.98 });
    this.baumOrte.push({ x: BX, z: BZ, y: 1.2, r: 1.1 });   // steht Grollo hinter dem Brunnen, wird das Dach um ihn herum durchsichtig
    this.wahrzeichen = [{ art: 'ikon', ikon: d.ikon, name: d.name, x: d.mx + (d.art === 'stein' ? 3 : 2.4), z: d.mz - 2.6 }];
    // Schmuck je Thema zuerst (reserviert seinen Platz), dann die Klopf-Dinge dazwischen
    this['deko_' + d.art](szene, zf, grund, kueste);
    this.klopfSetzen(szene, zf, th, grund);
    // für die Karte
    var stegLinien = this.stege.map(function (s) { return { art: 'steg', punkte: s.linie }; });
    this.info = { nr: d.nr, name: d.name, ikon: d.ikon, bonus: true, an: d.an, mx: d.mx, mz: d.mz, randR: d.randR, bild: this.bodenBild, x0: this.X0, z0: this.Z0, groesse: this.GROESSE,
      baeume: this.baumKarte || [], farbeBaum: d.art === 'eis' ? '#2f5a3a' : '#a0501c', orte: [{ art: 'quelle', x: BX, z: BZ }], linien: stegLinien };
    Object.defineProperty(this.info, 'offen', { get: function () { return self.stege.some(function (s) { return !s.gesperrt; }); } });
    Object.defineProperty(this, 'gesperrt', { get: function () { return !self.info.offen; } });
    this.licht = th.licht; this.bodenArt = th.bodenArt;
    this.spiel = { titel: th.titel, klein: th.klein, wort: th.wort, der: d.name, die: d.name.replace(/^Der |^Die |^Das /, function (w) { return w.toLowerCase(); }) };
  }

  /* ---------- Boden: gemaltes Bild + Höhen ---------- */
  BonusInsel.prototype.boden = function (szene, r, zf, th, grund) {
    var d = this.def, kueste = d.kueste, X0 = this.X0, Z0 = this.Z0, G = this.GROESSE, N = Math.min(768, Math.round(G * 24 / 16) * 16);
    var cv = document.createElement('canvas'); cv.width = cv.height = N; var gx = cv.getContext('2d'), bild = gx.createImageData(N, N), px8 = bild.data;
    for (var py = 0; py < N; py++) {
      var z = Z0 + (py + 0.5) / N * G;
      for (var px = 0; px < N; px++) {
        var x = X0 + (px + 0.5) / N * G, k = kueste(x, z), o = (py * N + px) * 4, f;
        if (k < -2.8) f = th.tief;
        else {
          var n1 = fbm(x * 0.28, z * 0.28, 3), n2 = fbm(x * 1.2 + 40, z * 1.2, 2), n3 = vrausch(x * 6, z * 6);
          f = th.farbe(x, z, k, n1, n2, n3, d);
          if (k < 2.0) {
            f = mix(f, th.nass, glatt(1.6, 0.35, k + (n1 - 0.5) * 0.5) * 0.8);
            f = mix(f, mix(th.flach, th.tief, glatt(-0.2, -2.6, k)), glatt(0.25, -0.35, k));
          }
        }
        px8[o] = Math.min(255, Math.pow(Math.max(0, f[0]), 1 / 2.2) * 255); px8[o + 1] = Math.min(255, Math.pow(Math.max(0, f[1]), 1 / 2.2) * 255); px8[o + 2] = Math.min(255, Math.pow(Math.max(0, f[2]), 1 / 2.2) * 255); px8[o + 3] = 255;
      }
    }
    gx.putImageData(bild, 0, 0);
    var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 1024; var g2 = cv2.getContext('2d');
    g2.imageSmoothingEnabled = true; g2.drawImage(cv, 0, 0, 1024, 1024);
    function wp(x, z) { return [(x - X0) / G * 1024, (z - Z0) / G * 1024]; }
    var i, q;
    if (d.art === 'stein') {   // Kiesel und Splitter
      for (i = 0; i < 900; i++) { var x = X0 + zf() * G, z = Z0 + zf() * G; if (kueste(x, z) < 0.8) continue; q = wp(x, z); var hl = 110 + zf() * 90; g2.fillStyle = 'rgba(' + hl + ',' + (hl - 6) + ',' + (hl - 16) + ',0.75)'; g2.beginPath(); g2.ellipse(q[0], q[1], 1.5 + zf() * 2.6, 1.2 + zf() * 1.8, zf() * 3, 0, 7); g2.fill(); }
    } else if (d.art === 'kuerbis') {   // Laub und Halme
      for (i = 0; i < 700; i++) { x = X0 + zf() * G; z = Z0 + zf() * G; if (kueste(x, z) < 0.8) continue; q = wp(x, z); g2.fillStyle = ['#c8641e', '#e0902a', '#b8401c', '#d8a838', '#8a4a18'][i % 5]; g2.globalAlpha = 0.85; g2.beginPath(); g2.ellipse(q[0], q[1], 2.6 + zf() * 2, 1.4 + zf(), zf() * 3, 0, 7); g2.fill(); }
      g2.strokeStyle = 'rgba(200,160,80,0.7)'; g2.lineWidth = 1;
      for (i = 0; i < 500; i++) { x = X0 + zf() * G; z = Z0 + zf() * G; if (kueste(x, z) < 1) continue; q = wp(x, z); var w = zf() * 3; g2.beginPath(); g2.moveTo(q[0], q[1]); g2.lineTo(q[0] + Math.cos(w) * 7, q[1] + Math.sin(w) * 7); g2.stroke(); }
      g2.globalAlpha = 1;
    } else if (d.art === 'eis') {   // Fußspuren im Schnee (Pinguine waren hier)
      g2.fillStyle = 'rgba(120,150,190,0.32)';
      for (i = 0; i < 6; i++) { var lx = d.mx + (zf() - 0.5) * 8, lz = d.mz + (zf() - 0.5) * 6, lw = zf() * 6.283; for (var s = 0; s < 12; s++) { lx += Math.cos(lw) * 0.28; lz += Math.sin(lw) * 0.28; lw += (zf() - 0.5) * 0.4; if (kueste(lx, lz) < 1.2) break; q = wp(lx + Math.cos(lw + 1.57) * (s % 2 ? 0.07 : -0.07), lz + Math.sin(lw + 1.57) * (s % 2 ? 0.07 : -0.07)); g2.beginPath(); g2.ellipse(q[0], q[1], 3, 2.2, lw, 0, 7); g2.fill(); } }
    } else {   // Funkel-Splitter im dunklen Fels
      for (i = 0; i < 260; i++) { x = X0 + zf() * G; z = Z0 + zf() * G; if (kueste(x, z) < 0.8) continue; q = wp(x, z); g2.fillStyle = ['#b890f0', '#7ad0f0', '#f08ac8', '#f0e2b0'][i % 4]; g2.globalAlpha = 0.35 + zf() * 0.35; g2.fillRect(q[0], q[1], 1.2 + zf() * 1.2, 1.2 + zf() * 1.2); }
      g2.globalAlpha = 1;
    }
    this.bodenBild = cv2;
    this.bodenMesh = W.bodenNetz(szene, r, cv2, X0, Z0, G, Math.round(G * 3.4), grund, d.art === 'eis' ? 0.45 : 0.7);
  };

  /* ---------- Klopf-Dinge verteilen: genug Abstand, damit Grollo überall durchkommt ---------- */
  BonusInsel.prototype.klopfSetzen = function (szene, zf, th, grund) {
    var d = this.def, self = this, liste = [], orte = [];
    th.klopf.forEach(function (e) { for (var i = 0; i < e[1]; i++) liste.push(e[0]); });
    function segAbst(x, z) { var m = 1e9; self.reserviert.forEach(function (s) { m = Math.min(m, W.segAbst(x, z, s[0], s[1], s[2], s[3])); }); return m; }
    // jedes Ding bekommt eigene Versuche – passt eins nicht mehr hin, kommt das nächste dran (früher blieb alles am ersten hängen)
    for (var li = 0; li < liste.length; li++) {
      var art = liste[li], K = KLOPF[art];
      for (var v = 0; v < 700; v++) {
        var a = zf() * 6.283, innen = K.glanz && v < 350 ? 0.65 : 1;   // goldene Dinge eher weiter innen
        var rr = Math.sqrt(zf()) * (d.randR(a) - 1.2 - K.r) * innen, x = d.mx + Math.cos(a) * rr, z = d.mz + Math.sin(a) * rr;
        if (d.kueste(x, z) < 1.2 + K.r || !this.platzFrei(x, z) || Math.hypot(x - this.quelle.x, z - this.quelle.z) < 1.9 + K.r) continue;
        if (Math.hypot(x - this.quelle.heim[0], z - this.quelle.heim[1]) < 1.3 + K.r || segAbst(x, z) < 0.8 + K.r) continue;
        if (this.hindernisse.some(function (o) { return Math.hypot(o.x - x, o.z - z) < o.r + K.r + 0.95; })) continue;
        if (orte.some(function (o) { return Math.hypot(o.x - x, o.z - z) < o.r + K.r + 1.0; })) continue;
        orte.push({ x: x, z: z, r: K.r, art: art }); break;
      }
    }
    this.klopf = orte.map(function (o) {
      var K = KLOPF[o.art], gr;
      if (o.art === 'stein' || o.art === 'gold') gr = brocken(zf, o.art === 'gold');
      else if (o.art === 'kuerbis' || o.art === 'goldkuerbis') gr = kuerbis(zf, o.art === 'goldkuerbis');
      else if (o.art === 'fass') gr = fass(zf);
      else if (o.art === 'eis' || o.art === 'goldeis') gr = eisblock(zf, o.art === 'goldeis');
      else gr = kristall(zf, o.art === 'riesenkristall');
      var innen = gr; gr = new T.Group(); gr.add(innen);   // innen wackelt und schrumpft, außen steht fest
      var s = o.art === 'fass' ? K.h / 0.92 : 1;
      if (o.art === 'stein' || o.art === 'gold') innen.scale.set(K.r * 1.08, K.h / 1.05, K.r * 0.96);
      else if (o.art === 'kuerbis' || o.art === 'goldkuerbis') innen.scale.set(K.r, K.r, K.r);
      else if (o.art === 'fass') innen.scale.set(s, s, s);
      innen.rotation.y = zf() * 6.283;
      gr.position.set(o.x, grund(o.x, o.z) - 0.03, o.z); szene.add(gr);
      return { x: o.x, z: o.z, r: K.r, h: K.h, art: o.art, max: K.max, wert: K.wert, splitter: K.splitter, stoff: K.stoff, glanz: !!K.glanz, karte: K.karte, name: K.name,
        insel: d.nr, gruppe: gr, innen: innen, da: true };
    });
  };

  /* ---------- Schmuck je Thema ---------- */
  // Steinbruch: helle Kalksteinwände am Ufer, Gleise mit Lore voller Steine, Quader-Stapel, Laternen
  BonusInsel.prototype.deko_stein = function (szene, zf, grund, kueste) {
    var d = this.def, self = this, H = this.hindernisse, orte = [];
    for (var i = 0; i < 300 && orte.length < 18; i++) {
      var a = zf() * 6.283, R = d.randR(a) - 0.5 - zf() * 1.1, x = d.mx + Math.cos(a) * R, z = d.mz + Math.sin(a) * R;
      if (!this.platzFrei(x, z) || orte.some(function (o) { return Math.hypot(o[0] - x, o[1] - z) < 1.7; })) continue;
      if (z > d.mz + 2 && Math.abs(x - d.mx) < 6) continue;   // vorne (zur Kamera) keine hohen Wände
      orte.push([x, z, 0.5 + zf() * 0.7, i * 5.1]);
    }
    var wand = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.34, 0.36, 0.2], 1.05); farbeMal(wand, [1.04, 1.0, 0.92]);
    // Gleise: vom Brunnen weg in die freieste Richtung, am Ende die Lore
    var best = null;
    for (var t = 0; t < 24; t++) {
      var wa = t / 24 * 6.283, ok = true, x0 = this.quelle.x + Math.cos(wa) * 2.6, z0 = this.quelle.z + Math.sin(wa) * 2.6;
      for (var s = 0; s <= 6; s += 0.5) { var sx = x0 + Math.cos(wa) * s, sz = z0 + Math.sin(wa) * s; if (kueste(sx, sz) < 2.4 || !this.platzFrei(sx, sz) || H.some(function (o) { return Math.hypot(o.x - sx, o.z - sz) < o.r + 0.9; })) { ok = false; break; } }
      if (ok && Math.sin(wa) < 0.5) { best = wa; break; }
    }
    if (best !== null) {
      var gx0 = this.quelle.x + Math.cos(best) * 2.6, gz0 = this.quelle.z + Math.sin(best) * 2.6, gx1 = gx0 + Math.cos(best) * 6, gz1 = gz0 + Math.sin(best) * 6, teile = [], eisenT = [];
      var M4 = new T.Matrix4(), Q = new T.Quaternion().setFromEuler(new T.Euler(0, -best, 0)), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
      for (s = 0.2; s < 6; s += 0.55) {
        var px = gx0 + Math.cos(best) * s, pz = gz0 + Math.sin(best) * s, sw = new T.BoxGeometry(0.16, 0.06, 0.95);
        faerben(sw, function () { return [0.12, 0.07, 0.035]; }); M4.compose(P.set(px, grund(px, pz) + 0.01, pz), Q, S); teile.push({ g: sw, m: M4.clone() });
      }
      [-0.33, 0.33].forEach(function (q) {
        for (var s2 = 0; s2 < 6; s2 += 1.5) {
          var mx = gx0 + Math.cos(best) * (s2 + 0.75) - Math.sin(best) * q, mz = gz0 + Math.sin(best) * (s2 + 0.75) + Math.cos(best) * q, sch = new T.BoxGeometry(1.52, 0.07, 0.06);
          M4.compose(P.set(mx, grund(mx, mz) + 0.07, mz), Q, S); eisenT.push({ g: sch, m: M4.clone() });
        }
      });
      var schw = new T.Mesh(W.zusammen(teile), mats().holz); schw.receiveShadow = true; szene.add(schw);
      var sch2 = new T.Mesh(W.zusammen(eisenT), mats().eisen); sch2.castShadow = true; szene.add(sch2);
      // Lore: Kasten aus vernietetem Blech, oben breiter, vier Räder, voll mit Steinen und etwas Gold
      var lx = gx0 + Math.cos(best) * 5.1, lz = gz0 + Math.sin(best) * 5.1, lore = new T.Group();
      var kg = new T.BoxGeometry(1.0, 0.55, 0.72, 2, 1, 2), kp = kg.attributes.position;
      for (i = 0; i < kp.count; i++) if (kp.getY(i) > 0) { kp.setX(i, kp.getX(i) * 1.15); kp.setZ(i, kp.getZ(i) * 1.15); }
      kg.computeVertexNormals(); faerben(kg, function (x, y) { return y > 0.2 ? [0.2, 0.09, 0.04] : [0.15, 0.07, 0.035]; });
      var kasten = new T.Mesh(kg, new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.6, roughness: 0.55 })); kasten.position.y = 0.52; kasten.castShadow = true; lore.add(kasten);
      [[-0.32, -0.36], [0.32, -0.36], [-0.32, 0.36], [0.32, 0.36]].forEach(function (r) { var rad = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.07, 14), mats().eisen); rad.rotation.x = Math.PI / 2; rad.position.set(r[0], 0.17, r[1]); lore.add(rad); });
      for (i = 0; i < 7; i++) { var st = new T.Mesh(new T.IcosahedronGeometry(0.13 + zf() * 0.07, 0), i < 2 ? mats().gold : new T.MeshStandardMaterial({ color: 0x8a847a, roughness: 0.9, flatShading: true })); st.position.set((zf() - 0.5) * 0.7, 0.82 + zf() * 0.08, (zf() - 0.5) * 0.5); st.rotation.set(zf() * 3, zf() * 3, 0); st.castShadow = true; lore.add(st); }
      lore.position.set(lx, grund(lx, lz) + 0.04, lz); lore.rotation.y = -best; szene.add(lore);
      H.push({ x: lx, z: lz, r: 0.7 });
      this.reserviert.push([gx0, gz0, gx1, gz1]);
      this.lore = { x: lx, z: lz };
    }
    // Quader-Stapel mit angelehnter Spitzhacke (Stiel zum Boden, nichts ragt nach oben)
    for (i = 0; i < 200; i++) {
      var qa = zf() * 6.283, qr = d.randR(qa) - 2.6, qx = d.mx + Math.cos(qa) * qr, qz = d.mz + Math.sin(qa) * qr;
      if (!this.platzFrei(qx, qz) || H.some(function (o) { return Math.hypot(o.x - qx, o.z - qz) < o.r + 1.6; }) || qz > d.mz + 3) continue;
      var stapel = [], M5 = new T.Matrix4(), Q5 = new T.Quaternion(), E5 = new T.Euler(), S5 = new T.Vector3(1, 1, 1), P5 = new T.Vector3();
      [[-0.34, 0.2, 0], [0.34, 0.2, 0.02], [0, 0.2, -0.5], [0, 0.6, -0.12], [-0.3, 0.6, -0.4]].forEach(function (b) {
        var bg = new T.BoxGeometry(0.62, 0.4, 0.46), hl = 0.55 + zf() * 0.12; faerben(bg, function () { return [hl * hl * 1.02, hl * hl * 0.98, hl * hl * 0.88]; });
        E5.set(0, (zf() - 0.5) * 0.2, 0); Q5.setFromEuler(E5); M5.compose(P5.set(b[0], b[1], b[2]), Q5, S5); stapel.push({ g: bg, m: M5.clone() });
      });
      var qm = new T.Mesh(W.zusammen(stapel), mats().fels); qm.position.set(qx, grund(qx, qz) - 0.02, qz); qm.rotation.y = zf() * 6.283; qm.castShadow = true; qm.receiveShadow = true; szene.add(qm);
      var hacke = new T.Group(), stiel = new T.Mesh(faerben(new T.CylinderGeometry(0.025, 0.03, 0.95, 8), function () { return [0.3, 0.18, 0.08]; }), mats().holz);
      stiel.position.y = 0.47; hacke.add(stiel);
      var kopf = new T.Mesh(new T.BoxGeometry(0.5, 0.06, 0.06), mats().eisen); kopf.position.y = 0.92; hacke.add(kopf);
      hacke.position.set(0.68, 0, 0.3); hacke.rotation.z = 0.42; qm.add(hacke);
      H.push({ x: qx, z: qz, r: 0.85 });
      break;
    }
    // Laternen auf Pfählen (leuchten warm, bewegen sich nicht)
    var n = 0;
    for (i = 0; i < 300 && n < 3; i++) {
      var la = zf() * 6.283, lr = d.randR(la) - 1.6, ax = d.mx + Math.cos(la) * lr, az = d.mz + Math.sin(la) * lr;
      if (!this.platzFrei(ax, az) || H.some(function (o) { return Math.hypot(o.x - ax, o.z - az) < o.r + 1.4; })) continue;
      laterne(szene, ax, grund(ax, az), az); H.push({ x: ax, z: az, r: 0.16 }); n++;
    }
  };
  function laterne(szene, x, y, z) {
    var g = new T.Group(), pf = new T.Mesh(faerben(new T.CylinderGeometry(0.05, 0.06, 1.5, 8), function () { return [0.16, 0.09, 0.04]; }), mats().holz); pf.position.y = 0.75; pf.castShadow = true; g.add(pf);
    var glas = new T.Mesh(new T.BoxGeometry(0.17, 0.22, 0.17), mats().licht); glas.position.y = 1.58; g.add(glas);
    var hut = new T.Mesh(new T.ConeGeometry(0.15, 0.12, 4), mats().eisen); hut.position.y = 1.75; hut.rotation.y = Math.PI / 4; g.add(hut);
    var boden = new T.Mesh(new T.BoxGeometry(0.2, 0.03, 0.2), mats().eisen); boden.position.y = 1.46; g.add(boden);
    g.position.set(x, y - 0.02, z); szene.add(g);
  }

  // Kürbisfeld: zwei Herbstbäume, Heuballen, ein Handkarren voller kleiner Kürbisse, Grasbüschel am Rand
  BonusInsel.prototype.deko_kuerbis = function (szene, zf, grund, kueste) {
    var d = this.def, self = this, H = this.hindernisse, baeume = [];
    for (var i = 0; i < 300 && baeume.length < 3; i++) {
      var a = zf() * 6.283, R = d.randR(a) - 1.8, x = d.mx + Math.cos(a) * R, z = d.mz + Math.sin(a) * R;
      if (z > d.mz + 1.5 || !this.platzFrei(x, z) || baeume.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 4; })) continue;   // nur hinten, damit Kronen nicht verdecken
      baeume.push([x, z, 0.85 + zf() * 0.2]);
    }
    W.baeumeBauen(szene, zf, baeume, { seed: 1313, blatt: ['#d8742a', '#e8a23a', '#c4522a', '#f0c048', '#b84a22', '#e07a30'] }, this.baumOrte, H, grund);
    this.baumKarte = baeume.map(function (b) { return [b[0], b[1], 1.6 * b[2]]; });
    // Heuballen (liegend) mit Wickel-Spirale
    var spCv = document.createElement('canvas'); spCv.width = spCv.height = 128; var sg = spCv.getContext('2d');
    sg.fillStyle = '#b39a5e'; sg.fillRect(0, 0, 128, 128);
    for (var rr = 2; rr < 64; rr += 1.6) { sg.strokeStyle = ['#8c7440', '#c9b276', '#a08654', '#d6c08a'][Math.floor(rr) % 4]; sg.lineWidth = 1.2; sg.beginPath(); sg.arc(64, 64, rr, 0, 7); sg.stroke(); }
    var spT = new T.CanvasTexture(spCv); spT.colorSpace = T.SRGBColorSpace;
    var seite = KK.mitRelief(new T.MeshStandardMaterial({ color: 0xc2a96a, roughness: 0.95 }), 'stroh', 0.004, 0.9, 0.3), kopf = new T.MeshStandardMaterial({ map: spT, roughness: 0.95 });
    var n = 0;
    for (i = 0; i < 300 && n < 2; i++) {
      var ha = zf() * 6.283, hr = d.randR(ha) - 2.2, hx = d.mx + Math.cos(ha) * hr, hz = d.mz + Math.sin(ha) * hr;
      if (!this.platzFrei(hx, hz) || H.some(function (o) { return Math.hypot(o.x - hx, o.z - hz) < o.r + 1.4; })) continue;
      var zyl = new T.Mesh(new T.CylinderGeometry(0.44, 0.44, 0.8, 28, 2), [seite, kopf, kopf]); zyl.rotation.z = Math.PI / 2; zyl.castShadow = true; zyl.receiveShadow = true;
      var hb = new T.Group(); hb.add(zyl); hb.position.set(hx, grund(hx, hz) + 0.4, hz); hb.rotation.y = zf() * 6.283; szene.add(hb);
      H.push({ x: hx, z: hz, r: 0.5 }); n++;
    }
    // Handkarren: Kasten auf zwei Rädern, Deichsel liegt auf dem Boden, drin kleine Kürbisse
    for (i = 0; i < 300; i++) {
      var ka = zf() * 6.283, kr = d.randR(ka) - 2.4, kx = d.mx + Math.cos(ka) * kr, kz = d.mz + Math.sin(ka) * kr;
      if (!this.platzFrei(kx, kz) || H.some(function (o) { return Math.hypot(o.x - kx, o.z - kz) < o.r + 1.5; })) continue;
      var karren = new T.Group(), kb = new T.BoxGeometry(1.1, 0.32, 0.72); faerben(kb, function (x, y) { return y > 0.1 ? [0.3, 0.17, 0.07] : [0.2, 0.11, 0.05]; });
      var kasten = new T.Mesh(kb, mats().holz); kasten.position.y = 0.5; kasten.castShadow = true; karren.add(kasten);
      [-0.42, 0.42].forEach(function (s) { var rad = new T.Mesh(new T.TorusGeometry(0.3, 0.04, 6, 18), mats().holz); faerben(rad.geometry, function () { return [0.18, 0.1, 0.04]; }); rad.position.set(0, 0.3, s); rad.castShadow = true; karren.add(rad); });
      var deichsel = new T.Mesh(faerben(new T.BoxGeometry(1.2, 0.05, 0.05), function () { return [0.22, 0.12, 0.05]; }), mats().holz); deichsel.position.set(1.0, 0.22, 0); deichsel.rotation.z = -0.32; karren.add(deichsel);
      for (var k2 = 0; k2 < 4; k2++) { var mk = kuerbis(zf, false); mk.scale.setScalar(0.17 + zf() * 0.04); mk.position.set((k2 % 2 - 0.5) * 0.45, 0.6, (Math.floor(k2 / 2) - 0.5) * 0.3); karren.add(mk); }
      karren.position.set(kx, grund(kx, kz), kz); karren.rotation.y = zf() * 6.283; szene.add(karren);
      H.push({ x: kx, z: kz, r: 0.85 }); break;
    }
    // Grasbüschel am Rand
    var grasGeo = W.bueschel(9, 0.12, 0.32, 0.02, 3131, 0.6, 0.06, [0.12, 0.1, 0.04], [0.34, 0.36, 0.1]);
    var grasMat = W.wind(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: T.DoubleSide }), 0.3, 0.03), gl = [];
    for (i = 0; i < 2000 && gl.length < 220; i++) { var gx = d.mx + (zf() - 0.5) * d.R * 2, gz = d.mz + (zf() - 0.5) * d.R * 2, k = kueste(gx, gz); if (k < 0.9 || k > 2.2 || !self.platzFrei(gx, gz)) continue; gl.push([gx, gz]); }
    var im = new T.InstancedMesh(grasGeo, grasMat, Math.max(1, gl.length)), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(), P = new T.Vector3();
    gl.forEach(function (p, j) { var gr = 0.7 + zf() * 0.6; E.set(0, zf() * 6.283, 0); Q.setFromEuler(E); M4.compose(P.set(p[0], grund(p[0], p[1]) - 0.01, p[1]), Q, S.set(gr, gr, gr)); im.setMatrixAt(j, M4); });
    im.receiveShadow = true; szene.add(im);
  };

  // Eisscholle: ein Iglu, verschneite Tannen am Rand, Schollen im Wasser
  BonusInsel.prototype.deko_eis = function (szene, zf, grund, kueste) {
    var d = this.def, self = this, H = this.hindernisse;
    // Iglu aus Schneeblöcken (Fugen als Eckfarben), Eingang zur Kamera hin
    for (var i = 0; i < 300; i++) {
      var ia = zf() * 6.283, ir = d.randR(ia) - 2.8, ix = d.mx + Math.cos(ia) * ir, iz = d.mz + Math.sin(ia) * ir;
      if (iz > d.mz || !this.platzFrei(ix, iz) || Math.hypot(ix - this.quelle.x, iz - this.quelle.z) < 3.6) continue;
      var ig = new T.SphereGeometry(1.45, 40, 16, 0, 6.283, 0, Math.PI / 2);
      faerben(ig, function (x, y, z) {
        var hy = y / 1.45, reihe = Math.floor(hy * 6), a = Math.atan2(z, x), sp = (a / 6.283 * (16 - reihe * 2)) + reihe * 0.5, fuge = Math.min(Math.abs(hy * 6 - Math.round(hy * 6)), Math.abs(sp - Math.round(sp)) * 1.4);
        var f = fuge < 0.07 ? 0.52 : 0.78 + 0.08 * W.hash2(Math.round(sp), reihe); return [f * 0.95, f * 0.98, f];
      });
      var iglu = new T.Group(), kuppel = new T.Mesh(ig, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 })); kuppel.castShadow = true; kuppel.receiveShadow = true; iglu.add(kuppel);
      var tg = new T.CylinderGeometry(0.55, 0.55, 1.0, 16, 1, false, 0, Math.PI); tg.rotateZ(Math.PI / 2); tg.rotateY(Math.PI / 2);
      faerben(tg, function () { return [0.74, 0.77, 0.8]; });
      var tunnel = new T.Mesh(tg, kuppel.material); tunnel.position.set(0, 0, 1.45); tunnel.castShadow = true; iglu.add(tunnel);
      var loch = new T.Mesh(new T.CircleGeometry(0.42, 16, 0, Math.PI), new T.MeshBasicMaterial({ color: 0x0a1420 })); loch.position.set(0, 0.0, 1.96); iglu.add(loch);
      iglu.position.set(ix, grund(ix, iz) - 0.05, iz); iglu.rotation.y = Math.atan2(d.mx - ix, d.mz + 6 - iz) * 0.3; szene.add(iglu);
      H.push({ x: ix, z: iz, r: 1.5 }); H.push({ x: ix, z: iz + 1.4, r: 0.6 });
      this.baumOrte.push({ x: ix, z: iz, y: 1.0, r: 1.6 });
      this.wahrzeichenIglu = { x: ix, z: iz };
      break;
    }
    var tannen = [];
    for (i = 0; i < 400 && tannen.length < 4; i++) {
      var a = zf() * 6.283, R = d.randR(a) - 1.5, x = d.mx + Math.cos(a) * R, z = d.mz + Math.sin(a) * R;
      if (z > d.mz + 1.5 || !this.platzFrei(x, z) || H.some(function (o) { return Math.hypot(o.x - x, o.z - z) < o.r + 1.4; }) || tannen.some(function (b) { return Math.hypot(b[0] - x, b[1] - z) < 2.4; })) continue;
      tannen.push([x, z, 0.55 + zf() * 0.25]);
    }
    B.tannenBauen(szene, zf, tannen, { gruen: [0.028, 0.07, 0.042], schnee: 1 }, this.baumOrte, H, grund);
    this.baumKarte = tannen.map(function (b) { return [b[0], b[1], 1.3 * b[2]]; });
    B.schollenBauen(szene, zf, d.mx, d.mz, function (a) { var x = d.mx + Math.cos(a) * (d.randR(a) + 2), z = d.mz + Math.sin(a) * (d.randR(a) + 2); return self.platzFrei(x, z) ? d.randR(a) : null; }, 18, W.WASSER);
    // verschneite Steine
    var orte = [];
    for (i = 0; i < 40; i++) { var fa = zf() * 6.283, fr = d.randR(fa) - 0.3 - zf() * 0.8, fx = d.mx + Math.cos(fa) * fr, fz = d.mz + Math.sin(fa) * fr; if (this.platzFrei(fx, fz)) orte.push([fx, fz, 0.18 + zf() * 0.25, i * 3.3]); }
    var st = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.74, 0.78, 0.84], 0.8); farbeMal(st, [0.95, 1.0, 1.1]);
  };

  // Kristallinsel: dunkle Basaltsäulen am Rand, überall kleine Kristall-Splitter im Boden
  BonusInsel.prototype.deko_kristall = function (szene, zf, grund, kueste) {
    var d = this.def, self = this, H = this.hindernisse, saeulen = [], M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S = new T.Vector3(1, 1, 1), P = new T.Vector3();
    for (var gi = 0; gi < 4; gi++) {
      var a = gi / 4 * 6.283 + zf() * 1.2, R = d.randR(a) - 1.0, cx = d.mx + Math.cos(a) * R, cz = d.mz + Math.sin(a) * R;
      if (!this.platzFrei(cx, cz) || (cz > d.mz + 2 && Math.abs(cx - d.mx) < 4)) continue;
      for (var i = 0; i < 7; i++) {
        var x = cx + (zf() - 0.5) * 1.6, z = cz + (zf() - 0.5) * 1.6, h = 0.5 + zf() * (z < d.mz ? 1.9 : 0.8), r = 0.26 + zf() * 0.1;
        if (kueste(x, z) < 0.2 || !this.platzFrei(x, z)) continue;
        var g = new T.CylinderGeometry(r, r * 1.04, h, 6); var hl = 0.16 + zf() * 0.06;
        faerben(g, function (px, py) { var f = hl * (py > h / 2 - 0.02 ? 1.5 : 1); return [f * 0.85, f * 0.85, f * 1.05]; });
        E.set((zf() - 0.5) * 0.06, zf() * 6.283, (zf() - 0.5) * 0.06); Q.setFromEuler(E);
        M4.compose(P.set(x, grund(x, z) + h / 2 - 0.1, z), Q, S); saeulen.push({ g: g, m: M4.clone() });
        if (kueste(x, z) > 0.9) H.push({ x: x, z: z, r: r });
      }
    }
    if (saeulen.length) { var sm = new T.Mesh(W.zusammen(saeulen), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, flatShading: true })); sm.castShadow = true; sm.receiveShadow = true; szene.add(sm); }
    // kleine Splitter (nur Schmuck, man läuft drüber)
    var teile = [];
    for (i = 0; i < 400 && teile.length < 70; i++) {
      var sx = d.mx + (zf() - 0.5) * d.R * 2, sz = d.mz + (zf() - 0.5) * d.R * 2;
      if (kueste(sx, sz) < 0.8 || !self.platzFrei(sx, sz)) continue;
      var L = 0.08 + zf() * 0.14, w = L * 0.22, sg = new T.LatheGeometry([new T.Vector2(0, 0), new T.Vector2(w, 0.01), new T.Vector2(w, L * 0.7), new T.Vector2(0, L)], 6), c = new T.Color(KRISTALL_FARBEN[i % 4]);
      faerben(sg, function () { return [c.r, c.g, c.b]; });
      E.set((zf() - 0.5) * 0.8, zf() * 6, (zf() - 0.5) * 0.8); Q.setFromEuler(E); M4.compose(P.set(sx, grund(sx, sz) - 0.02, sz), Q, S); teile.push({ g: sg, m: M4.clone() });
    }
    if (teile.length) { var km = new T.Mesh(W.zusammen(teile), new T.MeshStandardMaterial({ vertexColors: true, emissive: 0x6a4a9a, emissiveIntensity: 0.6, roughness: 0.15, flatShading: true })); szene.add(km); }
    var orte = [];
    for (i = 0; i < 30; i++) { var fa = zf() * 6.283, fr = d.randR(fa) - 0.3 - zf() * 0.9, fx = d.mx + Math.cos(fa) * fr, fz = d.mz + Math.sin(fa) * fr; if (this.platzFrei(fx, fz) && !H.some(function (o) { return Math.hypot(o.x - fx, o.z - fz) < o.r + 0.6; })) orte.push([fx, fz, 0.16 + zf() * 0.25, i * 4.1]); }
    var st = W.felsenBauen(szene, zf, orte, grund, kueste, H, [0.3, 0.24, 0.42], 0.6); farbeMal(st, [0.78, 0.74, 0.95]);
  };

  KK.BonusInsel = BonusInsel;
})();
/* Kettenkrach – Geräusche (alles selbst erzeugt, keine Dateien, keine Stimme).
   Ketten rasseln, Wucht-Treffer, Säge, Haken, Klirren, Stroh, Mampfen, Stärker-werden, Endgegner, Sieg.
   Viele Treffer auf einmal werden gebündelt (schont Ohren und Akku). KK.Ton -> { an, spiel(art, x), stimmung(an) } */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};
  function Ton() { this.an = true; this.A = null; this.zeit = {}; this.rausch = null; }
  Ton.prototype.ac = function () {
    if (!this.A) {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      var A = this.A = new AC();
      this.komp = A.createDynamicsCompressor(); this.komp.threshold.value = -16; this.komp.ratio.value = 5;
      this.haupt = A.createGain(); this.haupt.gain.value = 0.85;
      this.filter = A.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 20000;   // Zeitlupe: dumpfer
      this.haupt.connect(this.filter); this.filter.connect(this.komp); this.komp.connect(A.destination);
      var n = A.sampleRate, b = A.createBuffer(1, n, n), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      this.rausch = b;
    }
    if (this.A.state === 'suspended') try { this.A.resume(); } catch (e) {}
    return this.A;
  };
  Ton.prototype.darf = function (k, ab) { var t = this.A.currentTime; if (this.zeit[k] && t - this.zeit[k] < ab) return false; this.zeit[k] = t; return true; };
  Ton.prototype.osz = function (typ, f0, f1, t0, dauer, laut) {
    var A = this.A, o = A.createOscillator(), g = A.createGain();
    o.type = typ; o.frequency.setValueAtTime(f0, t0); if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + dauer);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + Math.min(0.01, dauer * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    o.connect(g); g.connect(this.haupt); o.start(t0); o.stop(t0 + dauer + 0.03);
  };
  Ton.prototype.krach = function (t0, dauer, laut, typ, f0, f1, q, anstieg) {
    var A = this.A, s = A.createBufferSource(), fl = A.createBiquadFilter(), g = A.createGain();
    s.buffer = this.rausch; s.loop = true;
    fl.type = typ || 'bandpass'; fl.frequency.setValueAtTime(f0, t0); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t0 + dauer); fl.Q.value = q || 1;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(laut, t0 + (anstieg || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dauer);
    s.connect(fl); fl.connect(g); g.connect(this.haupt); s.start(t0, Math.random() * 0.5); s.stop(t0 + dauer + 0.03);
  };
  Ton.prototype.klingel = function (t, f, laut, dauer) {   // Metall: unharmonische Teiltöne
    var self = this; [1, 2.76, 5.4, 8.9].forEach(function (k, i) { if (f * k > 16000) return; self.osz('sine', f * k, f * k * 0.995, t, dauer / (1 + i * 0.6), laut / (1 + i * 1.4)); });   // über 16 kHz hört man nichts mehr (und der Browser meckert ab 24 kHz)
  };
  Ton.prototype.noten = function (N, typ, laut, t0) {
    var self = this; t0 = t0 || this.A.currentTime;
    N.forEach(function (n) { self.osz(typ || 'triangle', n[0], n[0], t0 + n[1], n[2], laut || 0.08); self.osz('sine', n[0] * 2, n[0] * 2, t0 + n[1], n[2] * 0.7, (laut || 0.08) * 0.25); });
  };
  Ton.prototype.spiel = function (art, x) {
    if (!this.an) return;
    var A = this.ac(); if (!A) return;
    var t = A.currentTime, i;
    try {
      switch (art) {
        case 'kette':   // Winde gibt nach, Kette saust los und rasselt
          if (!this.darf('kette', 0.09)) return;
          this.krach(t, 0.26, 0.05, 'bandpass', 700, 2400, 1.2, 0.05);
          for (i = 0; i < 4; i++) this.klingel(t + 0.02 + i * 0.035 + Math.random() * 0.02, 1700 + Math.random() * 900, 0.018, 0.08);
          break;
        case 'treffer': {   // x = { st: Wucht 0..1.8, stoff: 'stroh'|'fell', waffe } – jede Waffe klingt beim Einschlag anders
          if (!this.darf('treffer', 0.045)) return;
          var st = Math.min(1.8, (x && x.st) || 1), w = (x && x.waffe) || '', stroh = x && x.stoff === 'stroh';
          // Körper des Treffers (dumpfer Schlag), bei allen
          this.osz('sine', 120 + 30 * st, 42, t, 0.2 + 0.08 * st, 0.1 + 0.09 * st);
          this.krach(t, 0.14 + 0.05 * st, 0.1 + 0.09 * st, 'lowpass', 1500, 180, 0.8);
          if (stroh) this.krach(t + 0.01, 0.22, 0.08, 'highpass', 3200, 2000, 0.7);   // Stroh raschelt auseinander
          else this.krach(t, 0.08, 0.06, 'bandpass', 700, 300, 1.5);                 // Fell: dumpf
          if (w === 'stachelkugel') {          // Krachen + Stacheln klirren nach
            this.krach(t, 0.13, 0.13 * st, 'bandpass', 1150, 480, 1.4, 0.002);
            for (i = 0; i < 3; i++) this.klingel(t + 0.015 + i * 0.022, 1250 + Math.random() * 700, 0.016, 0.09);
          } else if (w === 'amboss') {         // schweres KLONG + Bums
            this.klingel(t, 300, 0.075, 0.9); this.klingel(t + 0.004, 860, 0.025, 0.45);
            this.osz('sine', 78, 28, t, 0.55, 0.26 * Math.min(1.3, st));
            this.krach(t, 0.35, 0.12, 'lowpass', 500, 60, 0.7, 0.003);
          } else if (w === 'haken') {          // spitzes Tschank
            this.klingel(t, 1500, 0.05, 0.28); this.krach(t, 0.06, 0.08, 'highpass', 3500, 5000, 0.9, 0.001);
          } else if (w === 'saege') {          // Rratsch: Zähne reißen in schneller Folge
            for (i = 0; i < 6; i++) this.krach(t + i * 0.024, 0.03, 0.07, 'bandpass', 2600 - i * 150, 1700, 2.5, 0.002);
            this.osz('sawtooth', 240, 150, t, 0.2, 0.035);
          } else if (w === 'klopfer') {        // Fleischklopfer: Potsch
            this.krach(t, 0.12, 0.13 * st, 'lowpass', 750, 140, 0.9, 0.002); this.osz('sine', 115, 48, t, 0.16, 0.12);
          } else if (w === 'hackebeil') {      // Hackebeil: Tschack
            this.krach(t, 0.07, 0.11, 'highpass', 2400, 4200, 1, 0.001); this.krach(t, 0.05, 0.06, 'bandpass', 2200, 1400, 3, 0.001);
            this.klingel(t + 0.005, 2600, 0.018, 0.14);
          }
          break;
        }
        case 'zisch': {    // Waffe reißt los: Luft saust – Ton je Waffe (Gewicht, Form)
          if (!this.darf('zisch' + ((x && x.waffe) || ''), 0.08)) return;
          var zw = (x && x.waffe) || '';
          if (zw === 'stachelkugel') { this.krach(t, 0.24, 0.1, 'bandpass', 280, 1300, 1.2, 0.09); this.osz('sine', 140, 85, t + 0.04, 0.16, 0.03); }
          else if (zw === 'haken') { this.krach(t, 0.18, 0.08, 'bandpass', 900, 2800, 2.2, 0.06); for (i = 0; i < 3; i++) this.klingel(t + i * 0.03, 2000 + Math.random() * 800, 0.012, 0.06); }
          else if (zw === 'saege') { this.osz('sawtooth', 170, 430, t, 0.3, 0.03); this.krach(t, 0.3, 0.05, 'bandpass', 2000, 3600, 4, 0.08); }   // Sirren
          else if (zw === 'amboss') { this.krach(t, 0.38, 0.13, 'lowpass', 520, 190, 0.8, 0.12); this.osz('sine', 68, 44, t + 0.05, 0.3, 0.06); }
          else if (zw === 'klopfer') this.krach(t, 0.14, 0.06, 'bandpass', 380, 1000, 1.3, 0.05);
          else if (zw === 'hackebeil') this.krach(t, 0.12, 0.07, 'bandpass', 1400, 4200, 2, 0.04);
          else this.krach(t, 0.2, 0.07, 'bandpass', 400, 1600, 1.2, 0.07);
          break;
        }
        case 'knall': {    // Peitschenknall an der Spitze (Amboss: dumpfe Druckwelle statt Knall)
          if (!this.darf('knall', 0.05)) return;
          var kw = (x && x.waffe) || '', ks = Math.min(1.5, (x && x.st) || 1);
          if (kw === 'amboss') {
            this.osz('sine', 95, 34, t, 0.36, 0.2 * ks); this.krach(t, 0.3, 0.16 * ks, 'lowpass', 650, 80, 0.7, 0.004);
            break;
          }
          var hell = kw === 'haken' ? 1.3 : (kw === 'saege' ? 1.15 : 1), leise = kw === 'saege' ? 0.65 : 1;
          this.krach(t, 0.035, 0.42 * ks * leise, 'highpass', 2200 * hell, 1200, 0.7, 0.0008);   // der eigentliche Knall: winzig kurz, scharf
          this.osz('square', 3200 * hell, 900, t, 0.018, 0.05 * leise);
          this.krach(t + 0.014, 0.24, 0.06 * leise, 'bandpass', 1600, 520, 0.9, 0.01);          // Nachhall über die Weide
          if (kw === 'stachelkugel') this.osz('sine', 260, 120, t, 0.06, 0.07);
          if (kw === 'haken') this.klingel(t + 0.005, 1800, 0.03, 0.14);                         // Kette spannt sich: Tschink
          if (kw === 'saege') this.klingel(t, 2400, 0.022, 0.25);
          break;
        }
        case 'puff': this.krach(t, 0.45, 0.12, 'lowpass', 1800, 200, 0.7, 0.02); this.osz('sine', 220, 90, t, 0.3, 0.05); break;
        case 'klopf': {   // Bonus-Inseln: x = { art: 'stein'|'eis'|'kristall'|'kuerbis'|'holz', st } – jedes Ding klingt beim Draufhauen anders
          if (!this.darf('klopf', 0.05)) return;
          var ka = (x && x.art) || 'stein', kst = Math.min(1.6, (x && x.st) || 1);
          if (ka === 'stein') { this.krach(t, 0.09, 0.16 * kst, 'bandpass', 1900, 900, 1.6, 0.001); this.osz('sine', 260, 110, t, 0.12, 0.1); this.klingel(t, 1250, 0.012, 0.08); }   // Klock
          else if (ka === 'eis') { this.klingel(t, 2300 + Math.random() * 400, 0.03, 0.3); this.krach(t, 0.07, 0.1 * kst, 'highpass', 3200, 5200, 0.8, 0.001); this.osz('sine', 420, 200, t, 0.08, 0.05); }   // Klirr
          else if (ka === 'kristall') { for (i = 0; i < 3; i++) this.klingel(t + i * 0.03, 1600 + i * 700 + Math.random() * 200, 0.022, 0.45); this.krach(t, 0.05, 0.06, 'highpass', 4000, 6000, 0.8, 0.001); }   // Kling
          else if (ka === 'kuerbis') { this.osz('sine', 190, 85, t, 0.16, 0.16 * kst); this.krach(t, 0.11, 0.1, 'lowpass', 900, 200, 0.9, 0.002); }   // Plopp
          else { this.krach(t, 0.08, 0.13 * kst, 'bandpass', 950, 600, 2.2, 0.001); this.osz('sine', 180, 120, t, 0.1, 0.08); }   // Holz: Tock
          break;
        }
        case 'zerbricht': {   // Klopf-Ding geht kaputt: es kracht, dann rieseln Taler
          var za = (x && x.art) || 'stein';
          if (za === 'eis' || za === 'kristall') { for (i = 0; i < 7; i++) this.klingel(t + i * 0.028 + Math.random() * 0.02, 1800 + Math.random() * 2400, 0.02, 0.35); this.krach(t, 0.3, 0.12, 'highpass', 2500, 1200, 0.8, 0.002); }
          else if (za === 'kuerbis') { this.osz('sine', 150, 55, t, 0.3, 0.22); this.krach(t, 0.3, 0.16, 'lowpass', 1100, 150, 0.8, 0.002); }
          else { this.krach(t, 0.4, 0.2, 'lowpass', 1500, 120, 0.8, 0.002); this.osz('sine', 110, 40, t, 0.35, 0.2); for (i = 0; i < 4; i++) this.krach(t + 0.06 + i * 0.05, 0.06, 0.06, 'bandpass', 1400 + Math.random() * 600, 700, 1.5, 0.002); }
          for (i = 0; i < 8; i++) this.klingel(t + 0.16 + i * 0.045 + Math.random() * 0.02, 1700 + Math.random() * 1600, 0.018, 0.15);
          break;
        }
        case 'haken': this.krach(t, 0.3, 0.07, 'bandpass', 500, 2600, 1.5, 0.04); this.klingel(t + 0.25, 900, 0.04, 0.2); break;
        case 'ruck': this.krach(t, 0.18, 0.08, 'bandpass', 1800, 500, 1.4); for (i = 0; i < 3; i++) this.klingel(t + i * 0.03, 1400 + i * 300, 0.02, 0.08); break;
        case 'mampf':
          for (i = 0; i < 4; i++) { this.krach(t + i * 0.13 + Math.random() * 0.03, 0.09, 0.09, 'bandpass', 900 + Math.random() * 900, 400, 1.1); this.osz('sine', 140, 80, t + i * 0.13, 0.08, 0.05); }
          break;
        case 'staerker': this.noten([[523, 0, 0.09], [659, 0.07, 0.09], [784, 0.14, 0.09], [1047, 0.21, 0.28]], 'triangle', 0.07); break;
        case 'aua': if (!this.darf('aua', 0.2)) return; this.osz('sine', 95, 45, t, 0.3, 0.2); this.krach(t, 0.22, 0.14, 'lowpass', 900, 120, 0.8); this.klingel(t, 380, 0.02, 0.25); break;
        case 'heil': if (!this.darf('heil', 0.5)) return; this.noten([[1175, 0, 0.18], [1568, 0.09, 0.3]], 'sine', 0.025); this.krach(t, 0.3, 0.02, 'highpass', 4000, 6000, 0.5, 0.05); break;
        case 'schritt': if (!this.darf('schritt', 0.18)) return; this.osz('sine', 70, 40, t, 0.12, 0.035 * (x || 1)); this.krach(t, 0.06, 0.012 * (x || 1), 'lowpass', 600, 200, 0.7); break;
        case 'grunz': if (!this.darf('grunz', 0.6)) return; this.osz('sawtooth', 95, 70, t, 0.35, 0.03); this.krach(t, 0.3, 0.05, 'bandpass', 380, 250, 2.5, 0.03); break;
        case 'knurr': if (!this.darf('knurr', 0.7)) return; this.osz('sawtooth', 120, 105, t, 0.45, 0.022); this.osz('sawtooth', 123, 100, t, 0.45, 0.018); this.krach(t, 0.42, 0.04, 'bandpass', 300, 220, 3, 0.05); break;   // Wolf: tiefes, rollendes Knurren
        case 'bruell': if (!this.darf('bruell', 0.9)) return; this.osz('sawtooth', 85, 55, t, 0.75, 0.04); this.osz('sawtooth', 88, 52, t + 0.02, 0.75, 0.03); this.krach(t, 0.7, 0.09, 'bandpass', 420, 180, 1.6, 0.08); break;   // Eisbär: kehliges Brüllen
        case 'schnaub': if (!this.darf('schnaub', 0.4)) return; this.krach(t, 0.5, 0.11, 'bandpass', 700, 250, 0.9, 0.04); this.krach(t + 0.18, 0.35, 0.07, 'bandpass', 600, 200, 0.9, 0.03); break;
        case 'rascheln': if (!this.darf('rascheln', 0.25)) return; this.krach(t, 0.14, 0.03, 'highpass', 3500, 2500, 0.6, 0.02); break;
        case 'wirbel': this.krach(t, 1.8, 0.08, 'bandpass', 400, 1600, 1.2, 0.3); for (i = 0; i < 10; i++) this.klingel(t + i * 0.15 + Math.random() * 0.05, 1500 + Math.random() * 1500, 0.015, 0.07); break;
        case 'bossKommt':
          this.osz('sawtooth', 55, 46, t, 1.6, 0.1); this.osz('sawtooth', 82, 68, t + 0.05, 1.4, 0.06); this.osz('sine', 40, 30, t, 1.6, 0.22);
          this.krach(t, 1.3, 0.16, 'lowpass', 300, 80, 1); this.krach(t + 0.6, 0.6, 0.12, 'bandpass', 700, 250, 0.9, 0.05);
          break;
        case 'bossFaellt': this.osz('sine', 70, 28, t, 1.4, 0.35); this.krach(t, 1.2, 0.3, 'lowpass', 900, 60, 0.7, 0.01); break;
        case 'sieg':
          this.noten([[523, 0, 0.16], [659, 0.15, 0.16], [784, 0.3, 0.16], [1047, 0.45, 0.3], [784, 0.75, 0.14], [1047, 0.9, 0.7]], 'triangle', 0.1);
          this.noten([[262, 0, 0.5], [392, 0.45, 0.5], [523, 0.9, 0.8]], 'sine', 0.07);
          break;
        case 'erschoepft': this.noten([[392, 0, 0.25], [330, 0.22, 0.25], [262, 0.44, 0.7]], 'triangle', 0.08); break;
        case 'klick': this.osz('sine', 900, 700, t, 0.04, 0.04); break;
        case 'muenze': if (!this.darf('muenze', 0.06)) return; this.noten([[1319, 0, 0.07], [1976, 0.06, 0.24]], 'sine', 0.045); this.klingel(t, 2400, 0.01, 0.16); break;
        case 'werkstatt':   // Hammer auf Amboss, dann ein fröhliches Hoch
          this.klingel(t, 640, 0.07, 0.5); this.krach(t, 0.05, 0.1, 'highpass', 2000, 3000, 1, 0.001);
          this.klingel(t + 0.16, 700, 0.05, 0.45); this.krach(t + 0.16, 0.04, 0.07, 'highpass', 2200, 3000, 1, 0.001);
          this.noten([[523, 0.32, 0.1], [784, 0.4, 0.1], [1047, 0.48, 0.32]], 'triangle', 0.07);
          break;
        case 'wieder': this.krach(t, 0.6, 0.05, 'lowpass', 300, 1200, 0.8, 0.3); break;
        case 'kombo': {   // x = Stufe 0..3: kurzer Aufstieg, je höher die Stufe, desto höher und länger
          var ks2 = Math.min(3, x || 0), basis = 523 * Math.pow(1.122, ks2 * 2);
          this.noten([[basis, 0, 0.07], [basis * 1.26, 0.06, 0.07], [basis * 1.5, 0.12, 0.09 + ks2 * 0.05]], 'square', 0.035);
          this.krach(t, 0.16, 0.05, 'highpass', 5000, 7000, 0.5, 0.01);
          break;
        }
        case 'raserei':   // Trommelwirbel + aufheulendes Grollen (kein Gesang, keine Stimme)
          for (i = 0; i < 6; i++) { this.osz('sine', 110 - i * 6, 45, t + i * 0.07, 0.14, 0.16); this.krach(t + i * 0.07, 0.07, 0.08, 'lowpass', 900, 200, 0.9, 0.002); }
          this.osz('sawtooth', 70, 140, t + 0.35, 0.7, 0.06); this.osz('sawtooth', 105, 210, t + 0.35, 0.7, 0.035);
          this.krach(t + 0.35, 0.8, 0.09, 'bandpass', 300, 1500, 1.1, 0.15);
          break;
        case 'gold':   // Goldfund: helles Glitzern + Fanfare
          this.noten([[784, 0, 0.1], [988, 0.08, 0.1], [1175, 0.16, 0.1], [1568, 0.24, 0.45]], 'triangle', 0.08);
          for (i = 0; i < 8; i++) this.klingel(t + 0.05 + i * 0.05, 2600 + Math.random() * 1800, 0.012, 0.18);
          break;
        case 'truhe':   // Holz kracht auf, dann rieseln Münzen
          this.krach(t, 0.18, 0.2, 'lowpass', 1200, 160, 0.9, 0.002); this.osz('sine', 150, 60, t, 0.2, 0.15);
          this.krach(t + 0.02, 0.1, 0.1, 'bandpass', 2400, 900, 2, 0.002);
          for (i = 0; i < 10; i++) this.klingel(t + 0.18 + i * 0.045 + Math.random() * 0.02, 1700 + Math.random() * 1600, 0.02, 0.16);
          break;
        case 'trank':   // Blubbern + Schluck
          for (i = 0; i < 5; i++) this.osz('sine', 300 + Math.random() * 300, 700 + Math.random() * 400, t + i * 0.06, 0.06, 0.05);
          this.osz('sine', 180, 120, t + 0.35, 0.12, 0.1); this.noten([[880, 0.5, 0.1], [1320, 0.58, 0.25]], 'sine', 0.05);
          break;
        case 'glueck':   // Glücks-Wicht taucht auf: Zauberglöckchen
          this.noten([[1568, 0, 0.12], [2093, 0.1, 0.12], [2637, 0.2, 0.12], [3136, 0.3, 0.35]], 'sine', 0.05);
          for (i = 0; i < 6; i++) this.klingel(t + i * 0.07, 3000 + Math.random() * 1500, 0.008, 0.2);
          break;
        case 'geschenk': this.noten([[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.12], [1319, 0.42, 0.5]], 'triangle', 0.08); break;
        case 'phase':   // Endgegner wird wütend: tiefes Brüllen + Bodenwumms
          this.osz('sawtooth', 62, 44, t, 1.1, 0.13); this.osz('sawtooth', 93, 60, t + 0.03, 1.0, 0.07);
          this.krach(t, 1.0, 0.14, 'bandpass', 420, 180, 1.4, 0.08); this.osz('sine', 48, 26, t + 0.1, 0.9, 0.3);
          break;
        case 'stampf': this.osz('sine', 60, 24, t, 0.6, 0.32); this.krach(t, 0.5, 0.22, 'lowpass', 700, 60, 0.7, 0.002); break;
        case 'eisspitze':   // Eisbär: ein Eisstachel bricht aus dem Boden – Knacken + helles Klirren
          if (!this.darf('eisspitze', 0.06)) return;
          this.krach(t, 0.16, 0.13, 'highpass', 3200, 1400, 0.9, 0.002); this.osz('sine', 190, 70, t, 0.16, 0.09);
          for (i = 0; i < 3; i++) this.klingel(t + 0.02 + i * 0.03, 2200 + Math.random() * 2600, 0.016, 0.3);
          break;
        case 'schlamm':   // Alter Eber: Schlammbrocken klatscht auf – nass und dumpf
          if (!this.darf('schlamm', 0.07)) return;
          this.krach(t, 0.24, 0.2, 'lowpass', 900, 180, 1.4, 0.003); this.osz('sine', 140, 55, t, 0.18, 0.12); this.krach(t + 0.05, 0.18, 0.06, 'bandpass', 600, 1300, 2.2, 0.01);
          break;
        case 'wuehlen': if (!this.darf('wuehlen', 0.12)) return; this.krach(t, 0.14, 0.07, 'bandpass', 380, 260, 1.2, 0.01); break;   // Eber wühlt im Boden
        case 'sprung': if (!this.darf('sprung', 0.3)) return; this.krach(t, 0.4, 0.09, 'bandpass', 350, 1500, 1.1, 0.12); break;   // Löwe springt ab: Luft rauscht vorbei
        case 'wurf': if (!this.darf('wurf', 0.15)) return; this.krach(t, 0.3, 0.06, 'bandpass', 500, 1600, 1.4, 0.08); break;
        case 'einschlag': if (!this.darf('einschlag', 0.08)) return; this.osz('sine', 120, 40, t, 0.25, 0.18); this.krach(t, 0.22, 0.16, 'lowpass', 1400, 150, 0.8, 0.002); break;
        case 'grollen':   // Magmawurm: tiefes, steiniges Grollen aus dem Bauch (kein Brüllen, keine Stimme)
          if (!this.darf('grollen', 0.9)) return;
          this.osz('sawtooth', 52, 38, t, 1.0, 0.05); this.osz('sawtooth', 55, 36, t + 0.04, 0.95, 0.04);
          this.krach(t, 0.95, 0.12, 'lowpass', 380, 90, 1.1, 0.12);
          for (i = 0; i < 5; i++) this.krach(t + 0.1 + i * 0.13 + Math.random() * 0.05, 0.08, 0.04, 'bandpass', 900 + Math.random() * 700, 500, 1.5, 0.004);   // Steinchen knirschen
          break;
        case 'lava':   // Lavabrocken klatscht auf: dumpfer Plumps, dann zischt es
          if (!this.darf('lava', 0.07)) return;
          this.osz('sine', 120, 45, t, 0.2, 0.13); this.krach(t, 0.2, 0.12, 'lowpass', 1100, 200, 1.2, 0.003);
          this.krach(t + 0.04, 0.55, 0.07, 'highpass', 4200, 2600, 0.7, 0.03);
          break;
        case 'brutzel': if (!this.darf('brutzel', 0.45)) return; this.krach(t, 0.35, 0.06, 'highpass', 3800, 2400, 0.8, 0.02); this.osz('sine', 260, 180, t, 0.12, 0.03); break;   // Grollo steht in der Lava
        case 'ausbruch':   // Magmawurm bricht aus dem Boden: Wumms, Gesteinsbrocken, Zischen
          this.osz('sine', 55, 22, t, 0.8, 0.34); this.krach(t, 0.6, 0.24, 'lowpass', 800, 70, 0.7, 0.002);
          for (i = 0; i < 6; i++) this.krach(t + 0.05 + i * 0.07, 0.1, 0.06, 'bandpass', 700 + Math.random() * 900, 400, 1.4, 0.003);
          this.krach(t + 0.1, 0.7, 0.06, 'highpass', 3600, 2200, 0.7, 0.05);
          break;
        case 'wuehlenTief': if (!this.darf('wuehlenTief', 0.22)) return; this.krach(t, 0.3, 0.07, 'lowpass', 260, 120, 1.0, 0.04); this.osz('sine', 46, 40, t, 0.3, 0.06); break;   // Wurm gräbt sich unter der Erde voran
        case 'quak':   // Moorkröte: kurzes, knarrendes „Ööörp“ (Kehlsack schwingt)
          if (!this.darf('quak', 0.35)) return;
          for (i = 0; i < 5; i++) this.osz('square', 230 - i * 6, 190 - i * 6, t + i * 0.035, 0.032, 0.022);
          this.osz('sine', 150, 120, t, 0.2, 0.05);
          break;
        case 'quakTief':   // Krötenkönig: tiefes, rollendes Knarren aus dem riesigen Kehlsack, darunter ein Brummen
          if (!this.darf('quakTief', 0.9)) return;
          for (i = 0; i < 11; i++) this.osz('square', 96 - i * 2, 84 - i * 2, t + i * 0.05, 0.045, 0.03);
          this.osz('sine', 62, 46, t, 0.6, 0.12); this.krach(t, 0.55, 0.05, 'bandpass', 260, 180, 3, 0.04);
          break;
        case 'zunge':   // Zunge schnellt heraus: scharfes Sausen – und ein klebriges Schlupp
          this.krach(t, 0.16, 0.12, 'bandpass', 900, 3400, 2.2, 0.004); this.osz('sine', 520, 160, t + 0.12, 0.12, 0.06);
          this.krach(t + 0.14, 0.12, 0.08, 'lowpass', 700, 200, 2, 0.003);
          break;
        case 'platsch':   // Bauchklatscher: großes Platschen ins Moor, Wasser spritzt, schmatzt nach
          this.osz('sine', 70, 26, t, 0.6, 0.3); this.krach(t, 0.45, 0.22, 'lowpass', 1200, 120, 0.9, 0.002);
          this.krach(t + 0.03, 0.6, 0.1, 'highpass', 2600, 1200, 0.6, 0.02);
          for (i = 0; i < 4; i++) this.krach(t + 0.25 + i * 0.09 + Math.random() * 0.04, 0.09, 0.05, 'bandpass', 700 + Math.random() * 500, 400, 2, 0.004);
          break;
        case 'klack':   // Krabbe: zwei harte, helle Scheren-Klicks (Schale auf Schale)
          if (!this.darf('klack', 0.3)) return;
          this.krach(t, 0.03, 0.09, 'bandpass', 3200, 2600, 3, 0.001); this.krach(t + 0.09, 0.03, 0.08, 'bandpass', 3600, 3000, 3, 0.001);
          break;
        case 'klackTief':   // Käpt’n Knack: schwere Scheren schlagen zusammen, darunter ein Knirschen aus dem Panzer
          if (!this.darf('klackTief', 0.9)) return;
          for (i = 0; i < 3; i++) this.krach(t + i * 0.12, 0.05, 0.16, 'bandpass', 1500 - i * 150, 1200, 2.4, 0.001);
          this.osz('sine', 90, 60, t, 0.35, 0.1); this.krach(t + 0.05, 0.45, 0.05, 'bandpass', 700, 400, 2, 0.05);
          break;
        case 'trippeln':   // Krabbe rast seitwärts: viele schnelle Beinchen-Klicks
          for (i = 0; i < 14; i++) this.krach(t + i * 0.045 + Math.random() * 0.01, 0.018, 0.045, 'bandpass', 2400 + Math.random() * 1400, 2000, 3, 0.001);
          break;
        case 'kokos':   // Kokosnuss schlägt auf: hohles „Tok“, dann rollt sie kurz
          if (!this.darf('kokos', 0.08)) return;
          this.osz('sine', 340, 260, t, 0.09, 0.16); this.krach(t, 0.08, 0.1, 'bandpass', 900, 600, 3, 0.001); this.krach(t + 0.06, 0.25, 0.03, 'bandpass', 500, 300, 1.5, 0.02);
          break;
        case 'blubb':   // Seifenblase platzt: weiches Plopp und ein Spritzer
          if (!this.darf('blubb', 0.05)) return;
          this.osz('sine', 520, 980, t, 0.07, 0.08); this.krach(t + 0.02, 0.18, 0.05, 'highpass', 2600, 1800, 0.8, 0.005);
          break;
        case 'schaeumen':   // Käpt’n Knack pumpt Schaum: blubbert, gurgelt
          for (i = 0; i < 8; i++) this.osz('sine', 260 + Math.random() * 300, 420 + Math.random() * 400, t + i * 0.08 + Math.random() * 0.03, 0.05, 0.035);
          this.krach(t, 0.7, 0.03, 'bandpass', 900, 600, 1.2, 0.1);
          break;
        case 'heul': if (!this.darf('heul', 0.8)) return; this.osz('triangle', 420, 640, t, 0.5, 0.05); this.osz('triangle', 640, 560, t + 0.5, 0.6, 0.045); break;
      }
    } catch (e) {}
  };
  /* Zeitlupe: Ton wird dumpf */
  Ton.prototype.dumpf = function (an) { if (!this.A) return; var f = this.filter.frequency, t = this.A.currentTime; f.cancelScheduledValues(t); f.setTargetAtTime(an ? 650 : 20000, t, 0.08); };
  KK.Ton = Ton;
})();
/* Kettenkrach – das Spiel. Erste Insel: die saftige Weide.
   Ziehen (oder WASD/Pfeile) bewegt Grollo, er kämpft ganz von selbst: Ketten schlagen zu, wenn ein Gegner nah ist, die Fäuste,
   wenn er ganz nah ist. Besiegte Gegner werden zu Braten (Haxe) oder Rüben, der Haken reißt sie heran, Grollo verputzt sie und
   wird stärker. Endgegner: der Schwarze Stier im Gatter (letzter Treffer in Zeitlupe).
   KK.spielStart(box, { probe, speicher }) – probe = eigener Spielstand zum Testen, speicher = eigener Schlüssel (jede App ihren eigenen),
   heim = Spiele-Seite: es gibt den gemeinsamen Startbildschirm, von dem es zu allen Spielen geht (beimStart: wird jedes Mal gerufen, wenn er kommt).
   Gibt { weiter, back, startDa, zumStart } zurück: ist die Spielfläche nicht mehr im Dokument (App: anderer Bereich offen), schläft das Spiel;
   weiter() weckt es wieder auf, back() schließt ein offenes Fenster bzw. die große Karte (true = etwas geschlossen). */
(function () {
  'use strict';
  var KK = window.KK = window.KK || {};

  var WAFFE_F = { klopfer: 0.9, hackebeil: 1.0, stachelkugel: 1.35, haken: 1.1, saege: 1.25, amboss: 1.7 };
  var KETTE_CD = { stachelkugel: 1.5, haken: 1.7, saege: 1.35, amboss: 2.0 };

  /* Werkstatt: Verbesserungen, die man sich über Tage erkämpft. Taler gibt es für jeden besiegten Gegner,
     jede Stufe kostet 50 % mehr als die vorige – die ersten gehen schnell, die letzten brauchen Tage. */
  /* ⭐ Meister-Sterne (sein Wunsch 13.12.: „Meisterstufen ohne Ende, ich will daddeln“): ist eine Verbesserung ganz oben,
     geht es mit Sternen ohne Ende weiter. Wucht, Fell und Hunger wachsen einfach weiter (kleinere Schritte);
     Füße, Ketten, Haken und Wirbel bekämen sonst Unsinn (Kreisel-Grollo) – sie bringen als Meister etwas Neues (m). */
  /* Sterne wirken mit langsam kleiner werdenden Schritten (Logarithmus). Mit festen Schritten lief die Rechen-Probe davon
     (Sterne wachsen mit den Insel-Stufen mit und hebeln die Stufen-Bremse aus); so: etwa doppelt so weit wie ohne, ohne Ende. */
  function sternWert(S, a, k) { return a * Math.log(1 + S / k); }
  function pz(x) { var r = Math.round(x * 10) / 10; return String(r).replace('.', ','); }   // Prozent mit höchstens einer Nachkommastelle
  var KRIT_MAX = 0.3;   // Volltreffer/Glücksgriff: höchstens 30 % Chance (je Stern +2 %), danach wird der Treffer je Stern etwas stärker
  function kritChance(S) { return Math.min(KRIT_MAX, 0.02 * S); }
  function kritMal(S) { return 2 + sternWert(Math.max(0, S - 15), 0.25, 5); }
  function kritText(wort, S) { return wort + ' ' + Math.round(kritChance(S) * 100) + ' %' + (S > 15 ? ' · ×' + kritMal(S).toFixed(2).replace('.', ',') : ''); }
  function wirbelWucht(S) { return 1 + sternWert(S, 0.3, 10); }
  var VERB = [
    { id: 'lauf',   ico: '👟', name: 'Pies Ligeros',     was: 'Grollo corre más rápido.',                    basis: 12, max: 20,
      wert: function (L) { return 1.2 + 0.04 * L; },             zeig: function (L) { return 'Velocidad ' + Math.round(100 * (1 + 0.04 * L / 1.2)) + ' %'; },
      m: { ico: '🪙', name: 'Suelas de Oro', was: 'Cada estrella: +5 % de monedas por cada enemigo.', zeig: function (S) { return 'Monedas +' + 5 * S + ' %'; } } },
    { id: 'kette',  ico: '⛓️', name: 'Cadenas Rápidas', was: 'Las cadenas golpean más a menudo.',               basis: 18, max: 20,
      wert: function (L) { return 1.18 * Math.pow(0.965, L); },  zeig: function (L) { return 'Ritmo ' + Math.round(100 / Math.pow(0.965, L)) + ' %'; },
      m: { ico: '💥', name: 'Golpe Certero', was: 'Algunos golpes pegan el doble. Cada estrella: más a menudo – y después, aún más fuerte.', zeig: function (S) { return kritText('Golpe Certero', S); } } },
    { id: 'kraft',  ico: '💪', name: 'Golpes Potentes',  was: 'Cada golpe hace más daño – la fuerza sube.', basis: 10, max: 30,
      wert: function (L, S) { return 1 + 0.08 * L + sternWert(S || 0, 0.15, 10); }, zeig: function (L, S) { return 'Potencia ' + pz(100 + 8 * L + 100 * sternWert(S || 0, 0.15, 10)) + ' %'; },
      m: { ico: '💪', name: 'Golpes Maestros', was: 'Cada estrella: más potencia – la fuerza sube.' } },
    { id: 'leben',  ico: '❤️', name: 'Piel Gruesa',     was: 'Más vida.',                           basis: 8,  max: 30,
      wert: function (L, S) { return 1 + 0.1 * L + sternWert(S || 0, 0.4, 10); }, zeig: function (L, S) { return 'Piel ' + pz(100 + 10 * L + 100 * sternWert(S || 0, 0.4, 10)) + ' %'; },
      m: { ico: '❤️', name: 'Piel Maestra', was: 'Cada estrella: más vida.' } },
    { id: 'hunger', ico: '🍖', name: 'Gran Apetito',   was: 'Cada comida lo hace más fuerte que antes.',       basis: 25, max: 25,
      wert: function (L, S) { return 1 + 0.06 * L + sternWert(S || 0, 0.15, 10); }, zeig: function (L, S) { return 'Comida ' + pz(100 + 6 * L + 100 * sternWert(S || 0, 0.15, 10)) + ' %'; },
      m: { ico: '🍖', name: 'Apetito Maestro', was: 'Cada estrella: la comida lo hace aún más fuerte.' } },
    { id: 'haken',  ico: '🪝', name: 'Gancho Largo',    was: 'Atrapa el botín desde más lejos.',                  basis: 15, max: 15,
      wert: function (L) { return 3 + 0.2 * L; },                zeig: function (L) { return (3 + 0.2 * L).toFixed(1).replace('.', ',') + ' m de alcance'; },
      m: { ico: '🍀', name: 'Agarre de Oro', was: 'Algunos botines cuentan doble (comida y cofres). Cada estrella: más a menudo – y después, aún más.', zeig: function (S) { return kritText('Agarre de Oro', S); } } },
    { id: 'wirbel', ico: '🌀', name: 'Giro Salvaje',   was: 'Gira más tiempo y vuelve a estar listo antes.', basis: 30, max: 15,
      wert: function (L) { return { dauer: 3.6 + 0.15 * L, pause: 11 * Math.pow(0.96, L) }; },
      zeig: function (L) { return (3.6 + 0.15 * L).toFixed(1).replace('.', ',') + ' s de giro'; },
      m: { ico: '🌪️', name: 'Potencia de Giro', was: 'Cada estrella: el giro golpea más fuerte.', zeig: function (S) { return 'Potencia de giro +' + pz(100 * (wirbelWucht(S) - 1)) + ' %'; } } }
  ];
  // jede Stufe kostet 50 % mehr (vorher 30 %): Taler wachsen mit den Insel-Stufen mit – so reicht die Werkstatt für viele Stunden.
  // Meister-Sterne: ab der letzten Stufe je Stern nur noch 30 % mehr – damit es oft etwas zu kaufen gibt, ohne Ende (Rechen-Probe kk-sim.js, sf 1,3).
  function verbPreis(v, L) {
    var p = L < v.max ? v.basis * Math.pow(1.5, L) : v.basis * Math.pow(1.5, v.max - 1) * Math.pow(1.3, L - v.max + 1);
    return p < 100 ? Math.round(p) : (p < 1000 ? Math.round(p / 5) * 5 : (p < 1e5 ? Math.round(p / 50) * 50 : Math.round(p / Math.pow(10, Math.floor(Math.log10(p)) - 2)) * Math.pow(10, Math.floor(Math.log10(p)) - 2)));
  }
  /* Fortschritt in Stufen (13.12., nach seinem „ging zu schnell“ – vorher wuchsen die Gegner mit Grollo mit, das lief wie Zinseszins):
     Jeder Sieg über den Endgegner einer Insel hebt ihre Stufe, alles dort wird 12 % stärker. Was ein Gegner beim Essen bringt, steht
     fest (mindestens +1) und wird je Stufe etwas knapper: die ersten Stufen dauern 1–2 Minuten, nach 20 Stunden rund 10, nach
     100 Stunden rund 20. Zahlen bleiben lesbar (nach 100 Stunden einige Billionen). Durchgerechnet mit kk-sim.js. */
  var STUFE_F = 1.12, TOP = { 1: 16, 2: 90 };   // TOP = stärkster gewöhnlicher Gegner je Insel (Endgegner bringt 10 solche Happen)
  KK.STUFE_F = STUFE_F;
  KK.VERB = VERB; KK.verbPreis = verbPreis;

  KK.spielStart = function (box, opts) {
    opts = opts || {};
    var T = window.THREE;
    var SCHLUESSEL = opts.speicher || (opts.probe ? 'kk-spiel-probe-1' : 'kk-spiel-1');
    function laden() {
      try { var s = JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null'); if (s && s.S > 0) return s; } catch (e) {}
      return { S: 5, runde: 0, stierBesiegt: 0, ton: true, neu: true, taler: 0, upg: {} };
    }
    var stand = laden(), werkstattNeu = false;
    if (!stand.upg) {   // alter Spielstand von vor der Werkstatt: Startgeld je nach bisheriger Stärke
      stand.upg = {}; stand.taler = (stand.taler || 0) + Math.round(stand.S * 3); werkstattNeu = !stand.neu;
    }
    function stufe(id) { return stand.upg[id] || 0; }
    function verb(id) { for (var i = 0; i < VERB.length; i++) if (VERB[i].id === id) { var L = stufe(id), v = VERB[i]; return v.wert(Math.min(L, v.max), Math.max(0, L - v.max)); } }
    function sterne(id) { for (var i = 0; i < VERB.length; i++) if (VERB[i].id === id) return Math.max(0, stufe(id) - VERB[i].max); return 0; }   // ⭐ Meister-Sterne über der letzten Stufe
    function kraft() { return Math.round(stand.S * verb('kraft')); }   // gezeigte Stärke = gegessene Stärke × Wucht aus der Werkstatt
    function speichern() { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch (e) {} }
    if (stand.bal !== 2) {   // Spielstand von vor den Stufen: Stufen so setzen, dass beide Endgegner gerade eben zu schaffen sind – die Stärke bleibt
      var kJetzt = Math.max(1, kraft());
      stand.runde = Math.max(0, Math.floor(Math.log(kJetzt / 30) / Math.log(STUFE_F)));
      stand.runde2 = (stand.stierBesiegt || 0) > 0 ? Math.max(0, Math.floor(Math.log(kJetzt / 150) / Math.log(STUFE_F))) : 0;
      stand.bal = 2; speichern();
    }
    /* Viele Inseln (sein Wunsch 13.12.: „mindestens 20, nach und nach“): Stufe und Siege je Insel.
       Insel 1 und 2 behalten ihre alten Felder im Spielstand (runde/stierBesiegt, runde2/eberBesiegt), ab Insel 3 stehen sie in runden/siege. */
    function inselStufe(n) { return n === 1 || !n ? (stand.runde || 0) : n === 2 ? (stand.runde2 || 0) : ((stand.runden || {})[n] || 0); }
    function stufeSetzen(n, v) { if (n === 1) stand.runde = v; else if (n === 2) stand.runde2 = v; else (stand.runden = stand.runden || {})[n] = v; }
    function siege(n) { return n === 1 ? (stand.stierBesiegt || 0) : n === 2 ? (stand.eberBesiegt || 0) : ((stand.siege || {})[n] || 0); }
    function siegZaehlen(n) {
      if (n === 1) stand.stierBesiegt = siege(1) + 1; else if (n === 2) stand.eberBesiegt = siege(2) + 1; else (stand.siege = stand.siege || {})[n] = siege(n) + 1;
      stufeSetzen(n, inselStufe(n) + 1);
    }
    /* Ab Insel 3: wer weit ist, findet keine leichte Insel vor – sie beginnt so, dass ihr Endgegner gut doppelt so stark ist wie der der vorigen */
    function startStufe(n) {
      if (n < 3 || (stand.runden || {})[n] !== undefined) return false;
      stufeSetzen(n, Math.max(0, Math.round(inselStufe(n - 1) - 4.6))); return true;
    }
    function essAnteil(insel) { return 0.0019 / (1 + 0.125 * inselStufe(insel)); }
    /* große Zahlen kurz: 1.234.567 → „1,23 Mio.“ */
    function kurz(n) {
      n = Math.round(n); var a = Math.abs(n); if (a < 1e6) return n.toLocaleString('es-ES');
      var E = [[1e48, 'Oc'], [1e45, 'mil Sp'], [1e42, 'Sp'], [1e39, 'mil Sx'], [1e36, 'Sx'], [1e33, 'mil Qn'], [1e30, 'Qn'], [1e27, 'mil Ct'], [1e24, 'Ct'], [1e21, 'mil T'], [1e18, 'T'], [1e15, 'mil B'], [1e12, 'B'], [1e9, 'mil M'], [1e6, 'M']];   // wer lange daddelt, kommt weit
      for (var i = 0; i < E.length; i++) if (a >= E[i][0]) { var x = n / E[i][0]; return x.toLocaleString('es-ES', { maximumFractionDigits: x < 10 ? 2 : (x < 100 ? 1 : 0) }) + ' ' + E[i][1]; }
    }

    /* ---------- Bühne ---------- */
    var handy = matchMedia('(pointer: coarse)').matches;
    var r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, handy ? 1.75 : 2));
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap;   // (das weiche PCFSoft gibt es in dieser three-Fassung nicht mehr – war schon dasselbe)
    r.shadowMap.autoUpdate = false;   // Akku: die Hauptschleife sagt, wann die Schatten neu gezeichnet werden (schattenNeu)
    r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = 1.06;
    r.domElement.className = 'kk-bild';
    box.appendChild(r.domElement);
    var sz = new T.Scene();
    var kam = new T.PerspectiveCamera(40, 1, 0.1, 140);
    var welt = new KK.Welt(sz, r);
    var ton = new KK.Ton(); ton.an = stand.ton !== false;

    // Licht: Sonne von vorn links oben (Schatten fallen schräg nach hinten), Himmel + Wiese als weiches Umlicht, kühles Gegenlicht als Kontur
    var hemi = new T.HemisphereLight(0xd2e4ff, 0x5e6e38, 0.7); sz.add(hemi);
    var sonne = new T.DirectionalLight(0xfff0d6, 3.2); sonne.castShadow = true;
    sonne.shadow.mapSize.set(handy ? 1536 : 2048, handy ? 1536 : 2048); sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.035;
    var sc = sonne.shadow.camera; sc.left = sc.bottom = -8.5; sc.right = sc.top = 8.5; sc.near = 1; sc.far = 45;
    sz.add(sonne); sz.add(sonne.target);
    var SONNE_V = new T.Vector3(-7, 13, 6);
    var kante = new T.DirectionalLight(0xdce8ff, 2.6); sz.add(kante); sz.add(kante.target);
    var fuell = new T.DirectionalLight(0xfff0dc, 0.55); sz.add(fuell); sz.add(fuell.target);

    /* ---------- Grollo ---------- */
    var held = new KK.Held(KK_MODELLE.held, {});
    sz.add(held.gruppe);
    var hp = held.gruppe.position;
    hp.set(welt.start.x, welt.hoehe(welt.start.x, welt.start.z), welt.start.z); held.gruppe.rotation.y = Math.PI;   // schaut zu Beginn nach Norden (ins Bild)
    var schattenTex = (function () {
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      var v = g.createRadialGradient(64, 64, 0, 64, 64, 64); v.addColorStop(0, 'rgba(10,14,4,0.62)'); v.addColorStop(0.5, 'rgba(10,14,4,0.32)'); v.addColorStop(1, 'rgba(10,14,4,0)');
      g.fillStyle = v; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
    })();
    function kontaktSchatten(b, t, eltern, y) {
      var m = new T.Mesh(new T.PlaneGeometry(b, t), new T.MeshBasicMaterial({ map: schattenTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.rotation.x = -Math.PI / 2; m.position.y = y || 0.012; m.renderOrder = 1; eltern.add(m); return m;
    }
    kontaktSchatten(1.1, 0.9, held.gruppe, 0.01);
    (function () {   // Fußschatten wandern mit den Füßen
      var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
      var v = g.createRadialGradient(32, 32, 0, 32, 32, 32); v.addColorStop(0, 'rgba(6,8,2,0.85)'); v.addColorStop(0.45, 'rgba(8,10,3,0.5)'); v.addColorStop(1, 'rgba(10,12,4,0)');
      g.fillStyle = v; g.fillRect(0, 0, 64, 64); var tx = new T.CanvasTexture(c);
      ['beinL', 'beinR'].forEach(function (b) {
        var m = new T.Mesh(new T.PlaneGeometry(0.3, 0.38), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
        m.renderOrder = 2; sz.add(m); var p = new T.Vector3();
        m.onBeforeRender = function () {
          p.set(0, -0.35, 0); held.knochen[b].localToWorld(p);
          var boden = hp.y, hoch = Math.max(0, p.y - boden);
          m.position.set(p.x, boden + 0.012, p.z); m.rotation.set(-Math.PI / 2, 0, held.gruppe.rotation.y);
          m.material.opacity = Math.max(0, 1 - hoch * 7); m.updateMatrixWorld();
        };
      });
    })();

    var wackel = 0, stopp = 0, stoppSperre = 0;
    var offen = null;   // Treffer an einem Gegner, dessen Waffe gleich danach gemeldet wird
    var ausr = new KK.Ausruestung(held, sz, { boden: welt.hoehe, beiAufprall: function (p, st, name) {
      wackel = Math.max(wackel, 0.03 * st);
      if (offen && offen.wo.distanceToSquared(p) < 1e-8) { schadenGeben(offen, name); offen = null; }
      else if (st > 0.9) ton.spiel('schritt', 1.4);
    }, beiPeitsche: function (name) { ton.spiel('zisch', { waffe: name }); },
    beiKnall: function (name, p, wucht) { ton.spiel('knall', { waffe: name, st: wucht }); wackel = Math.max(wackel, (name === 'amboss' ? 0.02 : 0.012) * wucht); } });
    ausr.kamera = kam; ausr.standardZiele = null;

    /* Aufheller nur für Grollo (wie beim Film): etwas eigenes Umlicht auf Haut und Ausrüstung – auf hellem Gras ging er sonst als
       dunkler Fleck unter (sein Eindruck am Handy 13.12.). Wirkt wie mehr Licht von allen Seiten, die Welt bleibt, wie sie ist. */
    var HELD_HELL = { value: 0.8 };   // gemessen: Grollo-Fläche 92 → 124 (Helligkeit 0–255), Boden unverändert
    held.gruppe.traverse(function (o) {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (!m || !m.isMeshStandardMaterial || m.userData.kkHell) return;
        m.userData.kkHell = true;
        var alt = m.onBeforeCompile, eigenerKey = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey.bind(m) : null;
        var altText = alt ? alt.toString() : '';
        m.onBeforeCompile = function (sh, rr) {
          if (alt) alt.call(this, sh, rr);
          sh.uniforms.uHeldHell = HELD_HELL;
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uHeldHell;')
            // steht vor der Lichtberechnung: hellere Grundfarbe (Sonne zeichnet weiter Form und Schatten) + etwas eigenes Leuchten in den Schattenseiten
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb *= 1.0 + uHeldHell * 0.8;\ntotalEmissiveRadiance += diffuseColor.rgb * uHeldHell * 0.45;');
        };
        // eigener Schlüssel je Ursprungs-Shader, sonst würden Teile mit verschiedenen Einschüben dasselbe Programm teilen
        m.customProgramCacheKey = function () { return (eigenerKey ? eigenerKey() : altText) + '-hell'; };
        m.needsUpdate = true;
      });
    });
    var fussPos = new T.Vector3();
    held.beiSchritt = function (sei, staerke) {
      held.knochen['bein' + sei].getWorldPosition(fussPos); fussPos.y = hp.y + 0.03;
      ausr.effekte.aufprall(fussPos, 0.22 * staerke, false, true);
      ton.spiel('schritt', 0.8);
    };

    /* Kontur: dünner dunkler Rand um Grollo und seine großen Waffen – am Handy klein noch klar lesbar */
    var konturU = { uDicke: { value: 0 }, uAufl: { value: new T.Vector2(1, 1) } }, konturTeile = [];
    var konturMat = new T.MeshBasicMaterial({ color: 0x0d0907, side: T.BackSide });
    konturMat.onBeforeCompile = function (s) {
      s.uniforms.uDicke = konturU.uDicke; s.uniforms.uAufl = konturU.uAufl;
      s.vertexShader = 'uniform float uDicke;\nuniform vec2 uAufl;\n' + s.vertexShader.replace('#include <project_vertex>', [
        '#include <project_vertex>',
        '#ifdef USE_SKINNING', 'vec3 kkKN = objectNormal;', '#else', 'vec3 kkKN = normal;', '#endif',
        'vec2 kkKS = ( projectionMatrix * vec4( normalize( normalMatrix * kkKN ), 0.0 ) ).xy;',
        'kkKS = kkKS / max( length( kkKS ), 1e-5 );',
        'vec4 kkMv = mvPosition; kkMv.xyz *= 1.0 + 0.14 / max( 0.5, length( kkMv.xyz ) );',
        'gl_Position = projectionMatrix * kkMv;',
        'gl_Position.xy += kkKS * uDicke * gl_Position.w * 2.0 / uAufl;'].join('\n'));
    };
    konturMat.customProgramCacheKey = function () { return 'kk-kontur2'; };
    var KONTUR_GRUPPEN = { klopfer: 1, hackklotz: 1, hackebeil: 1, eisenschild: 1, holzschild: 1, armL: 1, armR: 1, brust: 1, stachelkugel: 1, haken: 1, saege: 1, amboss: 1 };
    function konturFuer(wurzel) {
      var liste = [], groesstes = new Map();
      wurzel.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.normal || !o.visible || (o.material && (o.material.transparent || o.material.type === 'MeshBasicMaterial'))) return;
        var g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
        if (o.isSkinnedMesh) { liste.push(o); return; }
        var p = o.parent; if (!p || !KONTUR_GRUPPEN[p.name]) return;
        var alt = groesstes.get(p); if (!alt || alt.geometry.boundingSphere.radius < g.boundingSphere.radius) groesstes.set(p, o);
      });
      groesstes.forEach(function (o) { liste.push(o); });
      liste.forEach(function (o) {
        var k = o.isSkinnedMesh ? new T.SkinnedMesh(o.geometry, konturMat) : new T.Mesh(o.geometry, konturMat);
        if (o.isSkinnedMesh) k.bind(o.skeleton, o.bindMatrix);
        k.frustumCulled = false; k.castShadow = false; k.receiveShadow = false; k.renderOrder = -1;
        o.add(k); konturTeile.push(k);
      });
    }
    konturFuer(held.gruppe); konturFuer(ausr.welt);

    /* ---------- Gegner ---------- */
    var gegner = [], bosse = [];
    // Endgegner-Texte je Insel
    var BOSS = {
      stier: { schild: 'Toro Negro', den: 'al <b>Toro Negro</b>', zum: 'el <b>Toro Negro</b>', der: 'El Toro Negro', wo: 'espera en el corral, arriba del todo.', ort: 'Corral de arriba', ikon: '🐂' },
      eber: { schild: 'El Viejo Jabalí', den: 'al <b>Viejo Jabalí</b>', zum: 'el <b>Viejo Jabalí</b>', der: 'El Viejo Jabalí', wo: 'se revuelca en su charca de barro, al este del todo.', ort: 'Charca del este', ikon: '🐗' }
    };
    var INSEL = {
      1: { titel: 'Isla 1: El Prado Jugoso', klein: 'Duendes de paja, jabalíes – y arriba, en el corral, el Toro Negro.' },
      2: { titel: 'Isla 2: El Bosque Otoñal', klein: 'Duendes seta, jabalíes rojos – y al este del todo, el Viejo Jabalí en su charca.' }
    };
    var ANZ = welt.anzahl ? welt.anzahl() : (welt.insel2 ? 2 : 1), NRN = [];
    for (var ni = 1; ni <= ANZ; ni++) NRN.push(ni);
    var SAUBER = { 1: { der: 'El Prado', die: 'el Prado', hin: 'al Prado' }, 2: { der: 'El Bosque Otoñal', die: 'el Bosque Otoñal', hin: 'al Bosque Otoñal', hinB: 'al <b>Bosque Otoñal</b>' } };
    NRN.forEach(function (n) {   // ab Insel 3 bringt jede Insel ihre Texte selbst mit (kette-insel3.js …)
      var w = n >= 3 && welt.insel(n); if (!w) return;
      INSEL[n] = { titel: w.spiel.titel, klein: w.spiel.klein };
      SAUBER[n] = { der: w.spiel.der, die: w.spiel.die, hin: w.spiel.hin, hinB: w.spiel.hinB };
      BOSS[w.spiel.boss.art] = w.spiel.boss.texte;
      TOP[n] = w.spiel.top;
    });
    // Bonus-Inseln (kette-bonus.js): eigene Texte; ihre Stege sind offen, sobald die Hauptinsel am anderen Ende offen ist
    var BONUS = welt.bonusInseln || [];
    BONUS.forEach(function (b) { INSEL[b.nr] = { titel: b.spiel.titel, klein: b.spiel.klein }; });
    function hauptOffen(n) { return n === 1 || siege(n - 1) > 0; }
    function bonusStege() { BONUS.forEach(function (b) { b.stege.forEach(function (s) { var o = hauptOffen(s.haupt); if (o === s.gesperrt) s.oeffnen(o); }); }); }
    bonusStege();
    function stegVon(n) { return n === 2 ? welt.insel2 : (n >= 3 ? welt.insel(n) : null); }   // Insel n hat einen Steg von Insel n-1 (gesperrt bis zum ersten Sieg dort)
    function inselOffen(n) { if (n === 1) return true; var w = stegVon(n); return !!w && !w.gesperrt; }
    function offeneInseln() { return NRN.filter(inselOffen); }
    NRN.forEach(function (n) { if (n >= 3 && siege(n - 1) > 0 && startStufe(n)) speichern(); });   // Insel ist schon offen (alter Spielstand), war aber noch nie da
    // Grollo wacht auf der Insel auf, auf der er zuletzt war (an ihrer Quelle) – bei vielen Inseln sonst ein weiter Weg
    (function () {
      var n = stand.insel, w = n >= 100 ? welt.insel(n) : n > 1 && siege(n - 1) > 0 && (n === 2 ? welt.insel2 : welt.insel(n));
      if (!w || !w.quelle || !w.quelle.heim || (w.bonus && w.gesperrt)) return;
      hp.set(w.quelle.heim[0], welt.hoehe(w.quelle.heim[0], w.quelle.heim[1]), w.quelle.heim[1]);
      if (ausr.zuruecksetzen) ausr.zuruecksetzen();
    })();
    /* Licht je Insel: auf dem Frostgipfel kühler Dunst und helles Schnee-Licht von unten – weich überblendet beim Wechsel */
    var LICHT = {}, lichtVon = null, lichtNach = null, lichtT = 1;
    function lichtFarben(n) {
      if (!LICHT[n]) { var w = n >= 3 && welt.insel(n), l = (w && w.licht) || {}; LICHT[n] = { nebel: new T.Color(l.nebel !== undefined ? l.nebel : 0xcfe4f2), oben: new T.Color(l.oben !== undefined ? l.oben : 0xd2e4ff), unten: new T.Color(l.unten !== undefined ? l.unten : 0x5e6e38) }; }
      return LICHT[n];
    }
    function inselLicht(n, sofort) {
      if (!sz.fog) return;
      lichtVon = { nebel: sz.fog.color.clone(), oben: hemi.color.clone(), unten: hemi.groundColor.clone() }; lichtNach = lichtFarben(n); lichtT = sofort ? 0.9999 : 0;
      lichtTick(sofort ? 1 : 0);
    }
    function lichtTick(dt) {
      if (!lichtNach || lichtT >= 1) return;
      lichtT = Math.min(1, lichtT + dt / 2.5); var f = lichtT * lichtT * (3 - 2 * lichtT);
      sz.fog.color.copy(lichtVon.nebel).lerp(lichtNach.nebel, f); hemi.color.copy(lichtVon.oben).lerp(lichtNach.oben, f); hemi.groundColor.copy(lichtVon.unten).lerp(lichtNach.unten, f);
    }
    inselLicht(welt.inselBei(hp.x, hp.z), true);
    ausr.effekte.bodenArt = function (x, z) { var n = welt.inselBei(x, z), w = n >= 3 && welt.insel(n); return (w && w.bodenArt) || null; };
    function gegnerStaerke(s, insel) { return Math.max(1, Math.round(s * Math.pow(STUFE_F, inselStufe(insel)))); }

    /* ---------- Insel säubern (sein Wunsch 13.12.: „dann ist die Insel mal 15–20 Minuten sauber“) ----------
       Je nach Insel-Stufe 1–5 Durchgänge (jeder gewöhnliche Gegner der Insel einmal besiegt). Ist das geschafft, kommt keiner
       mehr nach; sind auch die letzten besiegt, ist die Insel sauber und hat 15 Minuten Ruhe – Zeit für die andere Insel.
       Endgegner sind davon frei (über sie steigt die Stufe). Damit nie beide Inseln leer sind, wacht die andere auf, sobald
       eine sauber wird. Erst wenn der Steg offen ist – vorher gäbe es nichts anderes zu tun. */
    if (!stand.saeubern) stand.saeubern = {};
    if (!stand.ruhe) stand.ruhe = {};
    if (!stand.lage) stand.lage = {};
    /* Abwechslung (sein Wunsch 13.12.: „mehr Unterschiede, mal mehr schwere Gegner, nicht immer 85 pro Insel, Welten, die schwer
       sind“): Jedes Mal, wenn eine Insel aufwacht, ist dort eine andere Lage. st = Stärke der gewöhnlichen Gegner, ziel = Anteil am
       Säuber-Ziel, anf = Anführer-Chance, warte = Wiederkehr-Zeit. Unterm Strich bringt jede Lage etwa gleich viel – die schweren etwas mehr. */
    var LAGEN = {
      normal: { ikon: '⚔️', name: 'Mezcla', st: 1, ziel: 1, anf: 0.07, warte: 1, text: 'fuertes y débiles mezclados' },
      gewimmel: { ikon: '🐜', name: 'Enjambre', st: 0.7, ziel: 1.6, anf: 0.03, warte: 0.7, text: 'muchos débiles – vuelven rápido' },
      brocken: { ikon: '💪', name: 'Tipos Duros', st: 1.8, ziel: 0.6, anf: 0.2, warte: 1.2, text: 'pocos enemigos, pero fuertes – a menudo con un líder' },
      gefahr: { ikon: '⚡', name: 'Peligroso', st: 3, ziel: 0.4, anf: 0.25, warte: 1.3, text: 'enemigos muy fuertes – casi imposible sin el taller, pero da mucho' }
    };
    function lageVon(n) { return LAGEN[stand.lage[n]] ? stand.lage[n] : 'normal'; }
    function lage(n) { return LAGEN[lageVon(n)]; }
    function lageWuerfeln(n) {   // nie zweimal hintereinander dieselbe (außer „gemischt“); „gefährlich“ erst ab Stufe 3
      var alt = lageVon(n), topf = [['normal', 35], ['gewimmel', 25], ['brocken', 25], ['gefahr', inselStufe(n) >= 2 ? 15 : 0]].filter(function (l) { return l[0] === 'normal' || l[0] !== alt; });
      var summe = topf.reduce(function (a, l) { return a + l[1]; }, 0), z = Math.random() * summe;
      for (var i = 0; i < topf.length; i++) { z -= topf[i][1]; if (z <= 0) { stand.lage[n] = topf[i][0]; return; } }
      stand.lage[n] = 'normal';
    }
    function normalStaerke(g, mal) { return Math.max(1, Math.round(gegnerStaerke(g.grund, g.insel) * lage(g.insel).st * (mal || 1))); }
    /* Ruhe nach dem Säubern (sein Wunsch 13.12.: „Zeiten ausgewogen gestalten“): je mehr Inseln offen sind, desto länger, damit man
       die anderen in Ruhe abarbeiten kann, bevor die erste wieder wach wird – 2 Inseln 14 Min., 5 Inseln 23 Min., höchstens 30 Min. */
    function ruheMs() { return Math.min(30, 8 + 3 * offeneInseln().length) * 60000; }
    function ruheText() { return Math.round(ruheMs() / 60000) + ' min'; }
    function saeuberGegner(n) { return gegner.filter(function (g) { return g.insel === n && !g.boss && !g.gold && !g.helferVon; }); }
    function saeuberDurch(n) { return Math.min(5, 1 + Math.floor(inselStufe(n) / 8)); }
    // Ziel: wächst mit der Stufe nur noch halb so schnell wie früher (Gemischt: 17 → höchstens 51 statt 85), je nach Lage mehr oder weniger
    function saeuberZiel(n) { var c = saeuberGegner(n).length; return Math.max(Math.ceil(c * 0.35), Math.round(c * lage(n).ziel * (1 + 0.5 * (saeuberDurch(n) - 1)))); }
    function saeubernAn() { return offeneInseln().length >= 2; }
    function inselRuht(n) { return (stand.ruhe[n] || 0) > Date.now(); }
    /* Die Zahl muss stimmen (sein Wunsch 13.12.: „es dürfen nicht mehr als Rest spawnen“): besiegte + lebende Gegner reichen nie
       über das Ziel hinaus – wer die Zahl erreicht, hat die Insel sauber. */
    function nochFrei(n) { return saeuberZiel(n) - (stand.saeubern[n] || 0) - lebendeAuf(n); }
    function inselEndspurt(n) { return saeubernAn() && !inselRuht(n) && nochFrei(n) <= 0; }
    function keinerNach(n) { return inselRuht(n) || inselEndspurt(n); }
    function saeuberRest(n, ohne) { return saeuberGegner(n).filter(function (g) { return g !== ohne && g.lebt(); }).length; }
    var endspurtGemeldet = {};
    /* Ampel je Insel (sein Wunsch 13.12.: „machbare, halb machbare und nicht machbare Inseln auf der Karte erkennen“) – wie die
       Gegner-Punkte: grün = alle gewöhnlichen Gegner schaffst du, rot = mehr als die Hälfte ist zu stark, sonst gelb.
       ⭐ = die schwerste Insel, die gerade noch geht: dort bringt jeder Gegner am meisten. */
    var AMPEL = { gruen: { farbe: '#59d63a', ikon: '🟢', wort: 'fácil' }, gelb: { farbe: '#ffc533', ikon: '🟡', wort: 'difícil' }, rot: { farbe: '#ff5238', ikon: '🔴', wort: 'demasiado fuerte' } };
    function inselAmpel(n) {
      var kr = kraft(), gs = saeuberGegner(n), f = lage(n).st, gruen = 0, rot = 0;
      if (!gs.length) return 'gruen';
      gs.forEach(function (g) { var s = gegnerStaerke(g.grund, n) * f; if (kr >= s) gruen++; else if (kr < s * 0.65) rot++; });
      return gruen === gs.length ? 'gruen' : (rot * 2 > gs.length ? 'rot' : 'gelb');
    }
    function inselWert(n) { var gs = saeuberGegner(n); return gs.length ? gs.reduce(function (a, g) { return a + gegnerStaerke(g.grund, n); }, 0) / gs.length * lage(n).st : 0; }
    function lohntInsel() {   // die schwerste offene, wache Insel, die nicht rot ist
      var best = null, bw = -1;
      offeneInseln().forEach(function (n) { if (inselRuht(n) || inselAmpel(n) === 'rot') return; var w = inselWert(n); if (w > bw) { bw = w; best = n; } });
      return best;
    }
    function inselKurz(n) {   // „Stufe 4 · 💪 Starke Brocken · 🟡 halb machbar“
      var a = AMPEL[inselAmpel(n)], l = lage(n);
      return 'Nivel ' + (inselStufe(n) + 1) + (saeubernAn() ? ' · ' + l.ikon + ' ' + l.name : '') + ' · ' + a.ikon + ' ' + a.wort + (lohntInsel() === n && offeneInseln().length > 1 ? ' · ⭐ vale la pena' : '');
    }
    function saeuberZaehlen(g) {
      var n = g.insel; if (!saeubernAn() || inselRuht(n)) return;
      var ziel = saeuberZiel(n), rest = saeuberRest(n, g);
      stand.saeubern[n] = Math.min(ziel, (stand.saeubern[n] || 0) + 1);
      if (stand.saeubern[n] >= ziel && rest === 0) { inselSauber(n); return; }
      if (stand.saeubern[n] + rest >= ziel && rest > 0 && !endspurtGemeldet[n]) {
        endspurtGemeldet[n] = true;
        banner('<b>🧹 ¡Casi lo tienes!</b><small>Ya no vienen más: vence a los últimos <b>' + rest + '</b> y ' + SAUBER[n].die + ' quedará limpio.</small>', 3.4);
      }
    }
    function andereInsel(n) {   // wohin, wenn Insel n ruht: die neueste offene Insel, die nicht ruht (sonst die, deren Ruhe am ehesten endet)
      var offen = offeneInseln().filter(function (m) { return m !== n; }), wach = offen.filter(function (m) { return !inselRuht(m); });
      var lo = lohntInsel(); if (lo !== null && lo !== n && wach.indexOf(lo) >= 0) return lo;   // am liebsten die ⭐-Insel (schwerste, die noch geht)
      if (wach.length) return wach[wach.length - 1];
      return offen.reduce(function (a, m) { return a === null || (stand.ruhe[m] || 0) < (stand.ruhe[a] || 0) ? m : a; }, null) || (n === 1 ? 2 : 1);
    }
    function inselSauber(n) {
      var min = ruheText();
      stand.ruhe[n] = Date.now() + ruheMs(); stand.saeubern[n] = 0; endspurtGemeldet[n] = false;
      var andere = andereInsel(n), weckt = inselRuht(andere);   // damit nie alle Inseln leer sind, wacht eine andere auf
      if (weckt) inselWach(andere, true);
      speichern(); ton.spiel('sieg'); tagZaehlen('sauber', 1);
      var m = new T.Vector3(hp.x, hp.y + 1.4, hp.z);
      konfetti.spruehen(m, 110, { farben: KONFETTI, tempo: 3, hoch: 4, schwer: 3, dauer: 3, gr: 0.1, flatter: 1, streu: 1 });
      banner('<b>🧹 ' + SAUBER[n].der + ' está limpio</b><small>Aquí hay calma durante ' + min + ' – ' + (weckt ? SAUBER[andere].die + ' vuelve a estar despierto, ' : '') + '¡vamos ' + SAUBER[andere].hin + '! (Toca una isla en el mapa = viajar allí)</small>', 5);
    }
    function inselWach(n, still) {   // Ruhe vorbei: die Gegner kommen nach und nach zurück (nicht alle auf einen Schlag) – mit neuer Lage
      stand.ruhe[n] = 0; stand.saeubern[n] = 0; endspurtGemeldet[n] = false;
      lageWuerfeln(n);
      saeuberGegner(n).forEach(function (g) { if (g.zustand === 'weg') g.wegT = Math.max(0, (g.wegWarte || 54) - 2 - Math.random() * 12); });
      var l = lage(n);
      if (!still) banner('<b>🐗 ' + SAUBER[n].der + ' vuelve a despertar</b><small>Esta vez: ' + l.ikon + ' <b>' + l.name + '</b> – ' + l.text + '.</small>', 3.6);
    }
    function ruheMinuten(n) { return Math.max(1, Math.ceil(((stand.ruhe[n] || 0) - Date.now()) / 60000)); }
    /* Nachschub (sein Wunsch 13.12.: „Insel eben schnell leer gemacht und dann steht man da“): sind kaum noch Gegner da,
       kommen sie schneller zurück – Insel ganz leer: 6× so schnell (alle in gut 9 s wieder da), nur noch 1–2 übrig: doppelt so schnell.
       Gilt nicht, solange die Insel ruht oder im Endspurt ist (dort soll ja keiner mehr kommen). */
    function lebendeAuf(n) { return saeuberGegner(n).filter(function (g) { return g.lebt(); }).length; }
    function eilTempo(n) { var l = lebendeAuf(n); return l === 0 ? 6 : (l <= 2 ? 2 : 1); }
    function naechsterIn(n) {   // Sekunden bis zum nächsten Gegner (im jetzigen Tempo)
      var best = Infinity, e = eilTempo(n);
      saeuberGegner(n).forEach(function (g) { if (g.zustand === 'weg') best = Math.min(best, Math.max(0, (g.wegWarte || 54) - g.wegT) / e); });
      return best;
    }
    var ruheTakt = 1;
    NRN.forEach(function (n) { if (stand.ruhe[n] && !inselRuht(n)) { stand.ruhe[n] = 0; stand.saeubern[n] = 0; lageWuerfeln(n); } });   // Ruhe lief ab, während das Spiel zu war
    var gopts = {
      getroffen: function (g, st, richtung, wo) { offen = { g: g, st: st, r: richtung, wo: wo }; },
      schlaegt: heldGetroffen,
      stirbt: gegnerWeg,
      staub: function (p, st) { ausr.effekte.aufprall(new T.Vector3(p.x, welt.hoehe(p.x, p.z) + 0.03, p.z), st, false, true); if (st > 0.6) ton.spiel('schnaub'); }
    };
    function neuerGegner(art, p, insel) {
      var istBoss = !!(KK.GEGNER_ARTEN[art] || {}).boss;   // gewöhnliche Gegner: Stärke auch nach der Lage der Insel (Gewimmel, Starke Brocken …)
      var g = new KK.Gegner(sz, art, p[0], p[1], Math.max(1, Math.round(gegnerStaerke(p[2], insel) * (istBoss ? 1 : lage(insel).st))), gopts); g.insel = insel; g.grund = p[2]; gegner.push(g);   // grund = Stärke auf Stufe 1
      if (g.boss) { bosse.push(g); g.texte = BOSS[art]; g.gesehen = false; }
      return g;
    }
    welt.plaetze.wichte.forEach(function (p) { neuerGegner('strohwicht', p, 1); });
    welt.plaetze.keiler.forEach(function (p) { neuerGegner('keiler', p, 1); });
    var stier = neuerGegner('stier', welt.plaetze.stier, 1); stier.gruppe.rotation.y = 0; stier.arena = welt.gatter;
    var eber = null, insel2 = welt.insel2 || null, stegFrischOffen = false;
    if (insel2) {
      insel2.plaetze.pilzwichte.forEach(function (p) { neuerGegner('pilzwicht', p, 2); });
      insel2.plaetze.rotkeiler.forEach(function (p) { neuerGegner('rotkeiler', p, 2); });
      eber = neuerGegner('eber', insel2.plaetze.eber, 2); eber.gruppe.rotation.y = -Math.PI / 2; eber.arena = insel2.arena;
      insel2.oeffnen((stand.stierBesiegt || 0) > 0);
    }
    // Glücks-Wicht: wartet unsichtbar, taucht alle paar Minuten irgendwo in Grollos Nähe auf
    // neue Arten: Rübenwerfer hinter dem Zaun der Weide, im Herbstwald Zapfenwerfer und eine Frischlings-Rotte
    [[-4.5, -4.6, 9], [4.8, -4.4, 11]].forEach(function (p) { neuerGegner('ruebenwerfer', p, 1); });
    if (insel2) {
      [[29, -0.2, 48], [33.5, -12.5, 78]].forEach(function (p) { neuerGegner('zapfenwerfer', p, 2); });
      [[34, -2.5, 54], [33, -3.2, 54], [35.4, -2.1, 56], [34.4, -1.4, 56]].forEach(function (p) { neuerGegner('frischling', p, 2); });
    }
    // Endgegner je Insel; ab Insel 3 bringt jede Insel ihre Gegner selbst mit
    var BOSS_VON = { 1: stier }, HELFER_ART = { stier: 'keiler', eber: 'rotkeiler' };
    if (eber) BOSS_VON[2] = eber;
    NRN.forEach(function (n) {
      var w = n >= 3 && welt.insel(n); if (!w) return;
      w.spiel.gegner.forEach(function (e) { neuerGegner(e[0], e[1], n); });
      var bo = w.spiel.boss, b = neuerGegner(bo.art, bo.p, n); b.gruppe.rotation.y = bo.dreh || 0; b.arena = w.arena;
      BOSS_VON[n] = b; HELFER_ART[bo.art] = bo.helfer;
      w.oeffnen(siege(n - 1) > 0);
    });
    var glueck = neuerGegner('gluecksWicht', [0, 0, 5], 1); glueck.gold = true;
    // Helfer der Endgegner (je zwei, warten unsichtbar, bis der Endgegner sie ruft)
    bosse.slice().forEach(function (b) {
      b.phase = 1; b.stampfT = 4; b.helfer = [];
      for (var hi = 0; hi < 2; hi++) { var hg = neuerGegner(HELFER_ART[b.art], [b.arena.x, b.arena.z, 5], b.insel); hg.helferVon = b; b.helfer.push(hg); }
    });
    gegner.forEach(function (g) {
      g.gruppe.position.y = welt.hoehe(g.gruppe.position.x, g.gruppe.position.z); g.wegT = -1; g.basis = g.staerke;
      kontaktSchatten(g.puppe ? 0.75 : g.radius * 3.4, g.puppe ? 0.75 : g.radius * 2.15, g.gruppe, 0.012);
    });
    gegner.forEach(function (g) { if (g.gold || g.helferVon) { g.zustand = 'weg'; g.gruppe.visible = false; g.ziel.aktiv = false; } });
    NRN.forEach(function (n) {   // Insel hat noch Ruhe (Spiel war kurz zu): ihre Gegner bleiben weg
      if (inselRuht(n)) saeuberGegner(n).forEach(function (g) { g.zustand = 'weg'; g.gruppe.visible = false; g.ziel.aktiv = false; g.wegT = 0; g.wegWarte = 54; });
      else if (saeubernAn()) {   // mehr da, als bis zum Ziel fehlen (z. B. „Starke Brocken“: nur wenige)? Dann bleiben die übrigen weg
        var zuViel = -nochFrei(n);
        saeuberGegner(n).sort(function () { return Math.random() - 0.5; }).forEach(function (g) {
          if (zuViel <= 0 || !g.lebt()) return;
          g.zustand = 'weg'; g.gruppe.visible = false; g.ziel.aktiv = false; g.wegT = 0; g.wegWarte = 54; zuViel--;
        });
      }
    });
    var glueckT = 75 + Math.random() * 30, glueckLebT = 0, glueckSpurT = 0;
    function bossHier() { return BOSS_VON[welt.inselBei(hp.x, hp.z)] || stier; }
    ausr.ziele = gegner.map(function (g) { return g.ziel; });

    /* ---------- Bonus-Inseln: Klopf-Dinge (sein Wunsch 13.12.) – keine Gegner, jeder Schlag bringt Taler, kaputt gibt's extra,
       nach anderthalb bis zweieinhalb Minuten wächst es nach. Grollo haut von selbst drauf, wie bei Gegnern. ---------- */
    var klopf = [];
    BONUS.forEach(function (b) {
      b.klopf.forEach(function (k) {
        k.klopf = true; k.radius = k.r; k.erscheinT = 1; k.wegT = 0; k.warte = 0; k.schlaege = 0; k.wackelT = 0; k.wachsT = 1; k.s0 = k.innen.scale.clone();
        k.lebt = function () { return k.da; };
        k.ziel = { p: new T.Vector3(k.x, k.gruppe.position.y + k.h * 0.5, k.z), r: k.r * 0.9, halb: [k.h * 0.45, k.h * 0.45], aktiv: true, stoff: k.stoff,
          treffer: function (dir, st, wo) { offen = { g: k, st: st, r: dir, wo: wo }; k.wackelT = 0.3; } };
        klopf.push(k);
      });
    });
    ausr.ziele = ausr.ziele.concat(klopf.map(function (k) { return k.ziel; }));
    function klopfTaler(k) {   // Grundbetrag: wie ein halb so starker Gegner der neuesten offenen Insel – wächst also mit
      var t = 1; NRN.forEach(function (n) { if (inselOffen(n)) t = n; });
      var b = 2 + gegnerStaerke((TOP[t] || 16) * 0.5, t) * 0.35;
      return Math.max(1, Math.round(b * 0.4 * k.wert * (1 + komboBonus()) * (wirkt.goldregen > 0 ? 2 : 1)));
    }
    function klopfTreffer(h) {
      var k = h.g; if (!k.da) return;
      var st = Math.min(1.6, h.st || 1), kaputt = ++k.schlaege >= k.max, plus = klopfTaler(k) * (kaputt ? 4 : 1);
      komboTreffer(); k.wackelT = 0.3;
      stand.taler = (stand.taler || 0) + plus; speichern(); anzeige();
      zahl(h.wo.clone().add(new T.Vector3(0, 0.25, 0)), '+' + kurz(plus) + ' 🪙', kaputt ? 'gold' : 'taler');
      ausr.effekte.splitterWerfen(h.wo, st, k.splitter, null, 5 + Math.round(st * 4));
      ton.spiel('klopf', { art: k.stoff, st: st });
      setTimeout(function () { ton.spiel('muenze'); }, 90);
      if (st > 1.0 && stoppSperre <= 0) { stopp = 0.04; stoppSperre = 0.3; }
      if (kaputt) klopfKaputt(k);
      else k.innen.scale.multiplyScalar(0.95);   // abgeschlagen: jedes Mal ein Stück kleiner
    }
    function klopfKaputt(k) {
      k.da = false; k.ziel.aktiv = false; k.gruppe.visible = false; k.wegT = 0; k.warte = 90 + Math.random() * 60; k.schlaege = 0;
      var m = new T.Vector3(k.x, k.gruppe.position.y + k.h * 0.5, k.z);
      ausr.effekte.splitterWerfen(m, 1.5, k.splitter, null, 28);
      ausr.effekte.aufprall(new T.Vector3(k.x, k.gruppe.position.y + 0.05, k.z), 1.2, false, true);
      glanz.spruehen(m, k.glanz ? 64 : 26, { farben: GOLD, tempo: k.glanz ? 2.2 : 1.5, hoch: 3, schwer: 4, dauer: 1.1, gr: 0.1 });
      ton.spiel('zerbricht', { art: k.stoff });
      if (k.glanz) { ton.spiel('gold'); banner('<b>✨ ' + k.name + ' – ¡conseguido!</b><small>Eso da muchísimas monedas.</small>', 2.4); }
      tagZaehlen('klopf', 1);
    }
    function klopfTick(dt) {
      for (var i = 0; i < klopf.length; i++) {
        var k = klopf[i];
        if (!k.da) {
          k.wegT += dt;
          if (k.wegT > k.warte && Math.hypot(hp.x - k.x, hp.z - k.z) > 3.5) {   // wächst nach – nie direkt neben Grollo
            k.da = true; k.ziel.aktiv = true; k.gruppe.visible = true; k.wachsT = 0; k.gruppe.scale.setScalar(0.05);
            k.innen.scale.copy(k.s0); k.innen.position.x = 0; k.innen.rotation.z = 0;
            if (Math.hypot(hp.x - k.x, hp.z - k.z) < 14) ton.spiel('wieder');
          }
          continue;
        }
        if (k.wachsT < 1) { k.wachsT = Math.min(1, k.wachsT + dt / 0.7); var e = 1 - Math.pow(1 - k.wachsT, 3); k.gruppe.scale.setScalar(0.05 + 0.95 * e); }
        if (k.wackelT > 0) {
          k.wackelT = Math.max(0, k.wackelT - dt); var w = k.wackelT / 0.3;
          k.innen.position.x = Math.sin(k.wackelT * 70) * 0.05 * w; k.innen.rotation.z = Math.sin(k.wackelT * 55) * 0.07 * w;
        }
      }
    }
    function bonusZeile(nr) {
      var w = welt.insel(nr), ks = klopf.filter(function (k) { return k.insel === nr; }), da = ks.filter(function (k) { return k.da; }).length;
      var html = w.def.ikon + ' <b>Isla extra</b> – cada golpe da 🪙';
      if (da > 0) html += '<small class="kk-saeub">Quedan <b>' + da + '</b> ' + w.spiel.wort + ' por romper</small>';
      else {
        var t = Math.min.apply(null, ks.map(function (k) { return Math.max(0, k.warte - k.wegT); }));
        html += '<small class="kk-saeub">⏳ Todo vuelve a crecer – lo primero en <b>' + Math.max(1, Math.ceil(t)) + ' s</b></small>';
      }
      return html;
    }

    /* ---------- Beute: Haxe (Tiere) und Futterrübe (Strohwichte) ---------- */
    var HAXE = (function () {
      var haxe = new T.Group(), innen = new T.Group(); innen.position.y = -0.055; haxe.add(innen);
      var profil = [];
      for (var i = 0; i <= 16; i++) { var u = i / 16; profil.push(new T.Vector2(0.007 + 0.038 * Math.pow(Math.sin(u * Math.PI), 0.75) * (1 - 0.4 * u), u * 0.105)); }
      var geo = new T.LatheGeometry(profil, 20), pos = geo.attributes.position;
      for (i = 0; i < pos.count; i++) { var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), b = 1 + 0.09 * Math.sin(x * 140 + y * 55) * Math.sin(z * 120 - y * 70) + 0.05 * Math.sin(y * 210 + x * 60); pos.setXYZ(i, x * b, y, z * b); }
      geo.computeVertexNormals();
      var fleisch = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x7a3816, roughness: 0.32 }));
      var km = new T.MeshStandardMaterial({ color: 0xd6c8a8, roughness: 0.62 });
      var stiel = new T.Mesh(new T.CylinderGeometry(0.0085, 0.0095, 0.06, 10), km); stiel.position.y = 0.118;
      var k1 = new T.Mesh(new T.SphereGeometry(0.0125, 10, 8), km); k1.position.set(0.008, 0.15, 0); var k2 = k1.clone(); k2.position.x = -0.008;
      [fleisch, stiel, k1, k2].forEach(function (o) { o.castShadow = true; innen.add(o); });
      return haxe;
    })();
    var RUEBE = (function () {
      var g = new T.Group(), innen = new T.Group(); innen.position.y = -0.05; g.add(innen);
      var profil = [];
      for (var i = 0; i <= 18; i++) { var u = i / 18; profil.push(new T.Vector2(0.002 + 0.05 * Math.pow(Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62 + 0.2), 1.2) * (u > 0.85 ? 1 - (u - 0.85) * 4 : 1), u * 0.11)); }
      var geo = new T.LatheGeometry(profil, 22), pos = geo.attributes.position, col = [];
      for (i = 0; i < pos.count; i++) { var y = pos.getY(i) / 0.11, c = y > 0.55 ? [0.36, 0.06, 0.2] : [0.85, 0.8, 0.66]; var t = Math.max(0, Math.min(1, (y - 0.45) / 0.2)); col.push(0.85 + (0.36 - 0.85) * t, 0.8 + (0.06 - 0.8) * t, 0.66 + (0.2 - 0.66) * t); }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      var k = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45 })); k.castShadow = true; innen.add(k);
      var lm = new T.MeshStandardMaterial({ color: 0x3f7a26, roughness: 0.6, side: T.DoubleSide });
      for (i = 0; i < 5; i++) { var b = new T.Mesh(new T.PlaneGeometry(0.035, 0.09), lm); b.position.set(0, 0.15, 0); b.rotation.set(0.35, i * 1.26, 0); b.translateY(0.035); b.castShadow = true; innen.add(b); }
      return g;
    })();
    /* Überraschungs-Beute: goldene Haxe (4× Stärke), Schatztruhe (viele Taler), Zaubertrank (15 s Vorteil) */
    var GOLDMAT = new T.MeshStandardMaterial({ color: 0xffc640, metalness: 1, roughness: 0.22, emissive: 0x4a2a00, emissiveIntensity: 0.6 });
    function vergolden(o) { o.traverse(function (q) { if (q.isMesh) q.material = GOLDMAT; }); return o; }
    var GOLDHAXE = vergolden(HAXE.clone()), GOLDRUEBE = vergolden(RUEBE.clone());
    var TRUHE = (function () {   // Holztruhe mit Eisenbändern und goldenem Schloss (Maße in Metern, ohne Skalierung)
      var g = new T.Group(), innen = new T.Group(); g.add(innen);
      var holz = new T.MeshStandardMaterial({ color: 0x7a4a24, roughness: 0.8 }), dunkel = new T.MeshStandardMaterial({ color: 0x4a2a12, roughness: 0.85 });
      var eisen = new T.MeshStandardMaterial({ color: 0x3a3a40, metalness: 0.8, roughness: 0.4 });
      var koerper = new T.Mesh(new T.BoxGeometry(0.42, 0.24, 0.28), holz); koerper.position.y = 0.12; innen.add(koerper);
      var deckel = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.42, 16, 1, false, 0, Math.PI), dunkel); deckel.rotation.z = Math.PI / 2; deckel.position.y = 0.24; innen.add(deckel);
      [-0.13, 0.13].forEach(function (x) {
        var band = new T.Mesh(new T.BoxGeometry(0.035, 0.25, 0.29), eisen); band.position.set(x, 0.125, 0); innen.add(band);
        var bb = new T.Mesh(new T.CylinderGeometry(0.146, 0.146, 0.035, 16, 1, false, 0, Math.PI), eisen); bb.rotation.z = Math.PI / 2; bb.position.set(x, 0.24, 0); innen.add(bb);
      });
      var schloss = new T.Mesh(new T.BoxGeometry(0.07, 0.08, 0.03), GOLDMAT); schloss.position.set(0, 0.22, 0.15); innen.add(schloss);
      innen.traverse(function (q) { if (q.isMesh) q.castShadow = true; });
      return g;
    })();
    var TRAENKE = {
      flink:  { ico: '👟', name: '¡Poción de rapidez',  farbe: 0x3a9ae8, was: 'Corre más rápido durante 15 segundos', dauer: 15 },
      magnet: { ico: '🧲', name: '¡Poción imán', farbe: 0xc04ae8, was: 'Durante 15 segundos el gancho atrapa botín desde muy lejos', dauer: 15 },
      wirbel: { ico: '🌀', name: '¡Poción de giro', farbe: 0x3ad87a, was: 'El giro vuelve a estar listo al instante', dauer: 0 },
      // neu (sein Wunsch 13.12.: „andere Bonussachen“)
      feuer:  { ico: '🔥', name: '¡Poción de fuego', farbe: 0xff5a14, was: 'Durante 15 segundos las cadenas arden – cada golpe, 1,5 veces más fuerte', dauer: 15 },
      frost:  { ico: '❄️', name: '¡Poción de escarcha', farbe: 0x7ad8ff, was: 'Durante 10 segundos todos los enemigos cercanos van muy lentos', dauer: 10 },
      goldregen: { ico: '💰', name: '¡Poción lluvia de oro', farbe: 0xffc23a, was: 'Durante 20 segundos ganas el doble de monedas – también al romper cosas', dauer: 20 }
    };
    function trankModell(art) {   // bauchige Flasche mit leuchtendem Saft und Korken
      var g = new T.Group(), f = TRAENKE[art].farbe;
      var saft = new T.Mesh(new T.SphereGeometry(0.048, 16, 12), new T.MeshStandardMaterial({ color: f, emissive: f, emissiveIntensity: 0.55, roughness: 0.15 })); saft.position.y = 0.05; g.add(saft);
      var glasM = new T.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.38, depthWrite: false });
      var glas = new T.Mesh(new T.SphereGeometry(0.056, 18, 12), glasM); glas.position.y = 0.05; g.add(glas);
      var hals = new T.Mesh(new T.CylinderGeometry(0.017, 0.022, 0.06, 12), new T.MeshPhysicalMaterial({ color: 0xe8f4ff, roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.6 })); hals.position.y = 0.12; g.add(hals);
      var korken = new T.Mesh(new T.CylinderGeometry(0.021, 0.017, 0.03, 10), new T.MeshStandardMaterial({ color: 0x9a7040, roughness: 0.9 })); korken.position.y = 0.162; g.add(korken);
      var band = new T.Mesh(new T.TorusGeometry(0.02, 0.004, 6, 16), new T.MeshStandardMaterial({ color: 0xc8302a, roughness: 0.6 })); band.rotation.x = Math.PI / 2; band.position.y = 0.1; g.add(band);   // rotes Bändchen am Hals
      saft.castShadow = true; return g;
    }
    /* 🗺️ Schatzkarte (sein Wunsch 13.12.: „andere Bonussachen“): selten von Gegnern. Grollo hakt sie sich, dann liegt irgendwo
       auf einer offenen Insel – gern auf einer anderen – ein Schatz vergraben, mit rotem ✖ auf dem Boden und auf der Karte.
       Wer draufsteht, gräbt ihn aus: eine große Truhe. Bleibt gespeichert, bis er gefunden ist. */
    function karteModell() {   // halb aufgerollte Pergament-Karte mit rotem ✖, Siegelband
      var g = new T.Group(), cv = document.createElement('canvas'); cv.width = 128; cv.height = 96; var c = cv.getContext('2d');
      c.fillStyle = '#e6cf96'; c.fillRect(0, 0, 128, 96);
      for (var i = 0; i < 60; i++) { c.fillStyle = 'rgba(150,110,50,' + (0.05 + Math.random() * 0.1) + ')'; c.beginPath(); c.arc(Math.random() * 128, Math.random() * 96, 2 + Math.random() * 9, 0, 7); c.fill(); }
      c.fillStyle = '#b8a468'; c.strokeStyle = '#6a4a22'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(18, 52); c.bezierCurveTo(20, 18, 64, 10, 92, 24); c.bezierCurveTo(118, 36, 112, 74, 80, 80); c.bezierCurveTo(50, 88, 16, 80, 18, 52); c.fill(); c.stroke();
      c.setLineDash([4, 4]); c.strokeStyle = '#7a3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(30, 66); c.bezierCurveTo(44, 40, 60, 70, 82, 42); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#c0141a'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(76, 34); c.lineTo(90, 50); c.moveTo(90, 34); c.lineTo(76, 50); c.stroke();
      var tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace;
      var blatt = new T.PlaneGeometry(0.26, 0.19, 8, 1), bp = blatt.attributes.position;
      for (i = 0; i < bp.count; i++) { var x = bp.getX(i); bp.setZ(i, 0.025 * Math.sin((x + 0.13) / 0.26 * Math.PI)); }   // leicht gewellt
      blatt.computeVertexNormals();
      var b = new T.Mesh(blatt, new T.MeshStandardMaterial({ map: tex, roughness: 0.9, side: T.DoubleSide })); b.rotation.x = -Math.PI / 2 + 0.25; b.position.set(0, 0.035, 0.02); b.castShadow = true; g.add(b);
      var papier = new T.MeshStandardMaterial({ color: 0xdcc48a, roughness: 0.85 });
      var rolle = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 0.27, 14), papier); rolle.rotation.z = Math.PI / 2; rolle.position.set(0, 0.03, -0.09); rolle.castShadow = true; g.add(rolle);
      var band = new T.Mesh(new T.TorusGeometry(0.032, 0.007, 6, 16), new T.MeshStandardMaterial({ color: 0xb01818, roughness: 0.5 })); band.rotation.y = Math.PI / 2; band.position.set(0.05, 0.03, -0.09); g.add(band);
      var siegel = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.008, 12), new T.MeshStandardMaterial({ color: 0x9a1010, roughness: 0.4 })); siegel.position.set(0.05, 0.065, -0.09); g.add(siegel);
      return g;
    }
    var schatzMarke = null, schatzGrabT = 0, schatzGlT = 0;
    function schatzMarkeBauen() {   // rotes ✖ aus zwei bemalten Brettern, daneben ein Erdhügel mit Schaufel
      if (schatzMarke) { sz.remove(schatzMarke); schatzMarke = null; }
      var s = stand.schatz; if (!s) return;
      var g = new T.Group(), rot = new T.MeshStandardMaterial({ color: 0xc81e16, roughness: 0.55, emissive: 0x4a0604, emissiveIntensity: 0.5 });
      [Math.PI / 4, -Math.PI / 4].forEach(function (a, i) { var b = new T.Mesh(new T.BoxGeometry(1.15, 0.045, 0.22), rot); b.rotation.y = a; b.position.y = 0.035 + i * 0.012; b.receiveShadow = true; b.castShadow = true; g.add(b); });
      var erde = new T.Mesh(new T.SphereGeometry(0.42, 16, 8, 0, 6.283, 0, 1.25), new T.MeshStandardMaterial({ color: 0x4e321a, roughness: 0.95 })); erde.scale.set(1, 0.32, 0.8); erde.position.set(0.95, -0.02, -0.45); erde.castShadow = true; erde.receiveShadow = true; g.add(erde);
      var schaufel = new T.Group(), stiel = new T.Mesh(new T.CylinderGeometry(0.022, 0.026, 0.9, 8), new T.MeshStandardMaterial({ color: 0x7a4e26, roughness: 0.8 })); stiel.position.y = 0.45; schaufel.add(stiel);
      var blatt = new T.Mesh(new T.BoxGeometry(0.2, 0.24, 0.02), new T.MeshStandardMaterial({ color: 0x5a5a62, metalness: 0.7, roughness: 0.45 })); blatt.position.y = -0.02; schaufel.add(blatt);
      var griff = new T.Mesh(new T.BoxGeometry(0.16, 0.03, 0.03), stiel.material); griff.position.y = 0.9; schaufel.add(griff);
      schaufel.position.set(0.95, 0.05, -0.45); schaufel.rotation.set(0.1, 0.5, 0.18); schaufel.traverse(function (q) { if (q.isMesh) q.castShadow = true; }); g.add(schaufel);
      g.position.set(s.x, welt.hoehe(s.x, s.z), s.z); sz.add(g); schatzMarke = g;
    }
    function inselName(n) { var w = n >= 2 ? welt.insel(n) : null; return w && w.info ? w.info.name : (n === 1 ? 'El Prado Jugoso' : ''); }
    function schatzLegen() {
      var offen = NRN.filter(function (n) { return inselOffen(n); }), hier = welt.inselBei(hp.x, hp.z);
      var wahl = offen.length > 1 ? offen.filter(function (n) { return n !== hier; }) : offen;   // lieber auf einer anderen Insel – dann lohnt sich der Weg
      for (var v = 0; v < 400; v++) {
        var n = wahl[Math.floor(Math.random() * wahl.length)], ins = welt.inseln.filter(function (i) { return i.nr === n; })[0]; if (!ins) continue;
        var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * ins.randR(a) * 0.72, x = ins.mx + Math.cos(a) * r, z = ins.mz + Math.sin(a) * r;
        if (welt.inselBei(x, z) !== n || !welt.frei(x, z, 0.9) || inArena(x, z) || Math.hypot(x - hp.x, z - hp.z) < 8) continue;
        if (welt.heilOrte.some(function (o) { return Math.hypot(o.x - x, o.z - z) < 3; })) continue;
        stand.schatz = { x: x, z: z, n: n }; speichern(); schatzMarkeBauen(); anzeige();
        banner('<b>🗺️ ¡Un mapa del tesoro!</b><small>Hay un tesoro enterrado – ' + (n === hier ? 'aquí, en esta isla' : 'en la isla ' + n + ' „' + inselName(n) + '“') + '. ¡Busca la ✖ roja (también en el mapa) y ponte encima!</small>', 4);
        return true;
      }
      return false;
    }
    function schatzTick(dt, lebt) {
      var s = stand.schatz; if (!s || !schatzMarke) return;
      schatzGlT -= dt; if (schatzGlT <= 0) { schatzGlT = 0.5; glanz.spruehen(hv.set(s.x, schatzMarke.position.y + 0.15, s.z), 2, { farben: GOLD, tempo: 0.4, hoch: 1.2, schwer: 0.6, dauer: 0.9, gr: 0.08, streu: 0.5 }); }   // funkelt ein wenig, damit man es findet
      var d = Math.hypot(hp.x - s.x, hp.z - s.z);
      if (!lebt || d > 0.95) { schatzGrabT = Math.max(0, schatzGrabT - dt); return; }
      schatzGrabT += dt;   // Grollo steht drauf: er gräbt (Erde fliegt)
      if (Math.floor(schatzGrabT / 0.16) !== Math.floor((schatzGrabT - dt) / 0.16)) { ausr.effekte.splitterWerfen(hv.set(s.x, schatzMarke.position.y + 0.1, s.z), 0.9, 'erde', null, 6); ton.spiel('schritt', 1.2); wackel = Math.max(wackel, 0.012); }
      if (schatzGrabT < 1.3) return;
      var n = s.n, wo = new T.Vector3(s.x + 0.2, 0, s.z + 0.9);
      sz.remove(schatzMarke); schatzMarke = null; stand.schatz = null; schatzGrabT = 0; speichern();
      ausr.effekte.aufprall(new T.Vector3(s.x, welt.hoehe(s.x, s.z) + 0.05, s.z), 1.3, false, true);
      beuteDazu('truhe', wo, { boss: true, gold: true, staerke: gegnerStaerke(TOP[n] || 16, n), insel: n });   // Truhe wie vom Endgegner – und dreifach
      ton.spiel('gold'); banner('<b>🎉 ¡Tesoro desenterrado!</b><small>Un cofre enorme lleno de monedas – Grollo se lo queda.</small>', 2.6);
      anzeige();
    }
    schatzMarkeBauen();   // ein noch nicht gefundener Schatz liegt nach dem Neustart wieder da
    var beute = [], hakenBeute = null, hakenT = 0, wirkt = {};   // wirkt = laufende Tränke { flink: Restzeit, … }
    function beuteLegen(g) {
      var p = g.gruppe.position, wo = new T.Vector3(p.x, welt.hoehe(p.x, p.z) + 0.1, p.z), z = Math.random();
      var typ = g.boss ? 'haxe' : (z < 0.06 ? 'gold' : (z < 0.12 ? 'truhe' : (z < 0.18 ? 'trank' : 'haxe')));
      if (typ === 'haxe' && !g.boss && z < 0.2 && !stand.schatz && !beute.some(function (b) { return b.typ === 'karte'; })) typ = 'karte';   // 🗺️ selten eine Schatzkarte (nie zwei auf einmal)
      if (g.gold) typ = 'truhe';   // der Glücks-Wicht hat immer eine Truhe dabei
      if (g.anfuehrer && typ !== 'haxe' && typ !== 'gold') typ = 'haxe';   // Anführer: immer etwas zu essen …
      beuteDazu(typ, wo, g);
      if (g.boss || g.anfuehrer) beuteDazu('truhe', wo.clone().add(new T.Vector3(0.9, 0, 0.5)), g);   // … und wie der Endgegner zusätzlich eine Truhe
    }
    function beuteDazu(typ, wo, g) {
      var m, gr0 = 2.2, b = { p: wo.clone(), t: 0, zustand: 'liegt', gewinn: gewinnFuer(g), mal: (typ === 'gold' ? 4 : 1) * (g.anfuehrer ? 5 : 1), boss: g.boss && typ === 'haxe', bossTaler: g.zuletztTaler || 0, art: g.art, insel: g.insel || 1, typ: typ, von: new T.Vector3() };
      wo.y = welt.hoehe(wo.x, wo.z) + 0.1; b.p.copy(wo);
      if (typ === 'gold') { m = (g.puppe ? GOLDRUEBE : GOLDHAXE).clone(); }
      else if (typ === 'truhe') { m = TRUHE.clone(); gr0 = g.boss || g.anfuehrer ? 1.5 : 1.1; b.p.y -= 0.1; b.taler = Math.round((g.boss ? 40 + g.staerke * 1.5 : 8 + g.staerke * 0.8) * (1 + Math.random()) * (g.gold ? 3 : 1)); }
      else if (typ === 'trank') { var arten = Object.keys(TRAENKE); b.trank = arten[Math.floor(Math.random() * arten.length)]; m = trankModell(b.trank); gr0 = 3.1; b.p.y -= 0.08; }
      else if (typ === 'karte') { m = karteModell(); gr0 = 2.6; b.p.y -= 0.09; }
      else { m = (g.puppe ? RUEBE : HAXE).clone(); if (g.art === 'stier' || (g.boss && typ === 'haxe')) gr0 = 3.4; }
      b.o = m; b.gr0 = gr0; m.scale.setScalar(gr0); m.position.copy(b.p); sz.add(m); beute.push(b);
      if (typ !== 'haxe') {   // Sonderbeute macht auf sich aufmerksam
        glanz.spruehen(b.p.clone().add(new T.Vector3(0, 0.3, 0)), 22, { farben: typ === 'trank' ? [TRAENKE[b.trank].farbe, 0xffffff] : GOLD, tempo: 1.2, hoch: 2.4, schwer: 3, dauer: 0.9, gr: 0.1 });
        if (typ === 'gold' || typ === 'truhe') ton.spiel('glueck');
      }
    }
    /* Was das Essen bringt (vor „Großer Hunger“, beim Essen mindestens +1): fest je Gegner und Insel-Stufe, nicht nach Grollos Stärke.
       Endgegner = 10 Happen des stärksten gewöhnlichen Gegners seiner Insel. */
    function gewinnFuer(g) {
      var a = essAnteil(g.insel || 1);
      if (g.boss) return 10 * Math.max(1, gegnerStaerke(TOP[g.insel] || 16, g.insel) * a);
      return (g.anfuehrer ? g.staerke / 2.5 : g.staerke) * a;
    }
    /* 👑 Anführer: kommt ab und zu statt eines gewöhnlichen Gegners zurück – 2,5× so stark, größer, bringt 5× so viel + eine Truhe */
    function anfuehrer(g, an) {
      if (g.radius0 === undefined) { g.radius0 = g.radius; g.zielR0 = g.ziel.r; g.halb0 = g.ziel.halb.slice(); }
      var f = an ? 1.28 : 1; g.anfuehrer = !!an; g.gruppe.scale.setScalar(f);
      g.radius = g.radius0 * f; g.ziel.r = g.zielR0 * f; g.ziel.halb[0] = g.halb0[0] * f; g.ziel.halb[1] = g.halb0[1] * f;
    }

    /* ---------- Zahlen, Schilder, Anzeige ---------- */
    var hud = document.createElement('div'); hud.className = 'kk-hud';
    hud.innerHTML =
      '<div class="kk-links"><div class="kk-tafel"><div class="kk-staerke" title="Fuerza: lo fuerte que golpea Grollo. Vence fácilmente a los enemigos con un número menor.">💪 <b id="kkS">5</b><small>Fuerza</small></div>' +
      '<div class="kk-leben" title="Vida: baja con los golpes y se recupera descansando, en el abrevadero y comiendo."><i id="kkL"></i><span id="kkLT">80</span></div>' +
      '<div class="kk-taler" title="Monedas: las ganas por cada enemigo vencido. En el taller hacen a Grollo más rápido y más fuerte.">🪙 <b id="kkTaler">0</b><small>Monedas</small></div></div>' +
      '<div class="kk-wirkt" id="kkWirkt"></div></div>' +
      // Kombo: schmale, halb durchsichtige Leiste senkrecht am linken Rand (sein Wunsch 13.12.: mehr Platz)
      '<div class="kk-kombo" id="kkKombo" title="Combo: golpes seguidos. A partir de 10 ganas más monedas. Cuando la barra de furia se llena, Grollo entra en frenesí."><span>🔥<b id="kkKomboZ">–</b></span><small>Combo</small><i><u id="kkWut"></u></i></div>' +
      '<div class="kk-ziel" id="kkZiel"></div>' +
      '<button class="kk-minikarte" id="kkKarte" title="Mapa: toca = grande, otra vez = pequeño (tecla M)"><canvas id="kkKarteBild"></canvas><em id="kkKarteText">⤢ Mapa</em></button>' +
      // alle kleinen Knöpfe unten in einer Reihe links neben dem Wirbel (sein Wunsch 13.12.: oben störten sie)
      '<div class="kk-unten"><button class="kk-knopf kk-werk" id="kkWerk" title="Taller: haz a Grollo más rápido y fuerte con monedas"><b>🔨</b>Taller<em id="kkWerkZ"></em></button>' +
      '<button class="kk-knopf kk-werk kk-aufg" id="kkAufg" title="Tareas diarias: tres tareas nuevas cada día con premio en monedas"><b>📜</b>Tareas<em id="kkAufgZ"></em></button>' +
      // Ton, Tag/Nacht und „Ich hänge fest“ wohnen in den Einstellungen (sein Wunsch 13.12.: Loskomm-Knopf in die Einstellungen)
      '<button class="kk-knopf kk-mehr" id="kkMehr" title="Ajustes: sonido, día o noche – y ayuda si Grollo se queda atascado"><b>⚙️</b>Ajustes</button></div>' +
      '<button class="kk-wirbel" id="kkWirbel" title="Grollo gira – todas las cadenas vuelan en círculo y golpean todo alrededor"><b>🌀</b>Giro<i id="kkWirbelUhr"></i></button>' +
      '<div class="kk-stick" id="kkStick"><i></i></div>' +
      '<div class="kk-hinweis" id="kkHinweis"></div>' +
      '<div class="kk-banner" id="kkBanner"></div>' +
      '<div class="kk-rot" id="kkRot"></div><div class="kk-glut"></div><div class="kk-dunkel" id="kkDunkel"></div>' +
      '<div class="kk-fenster" id="kkWerkFenster"><div class="kk-brett">' +
        '<div class="kk-brett-kopf"><h2>🔨 Taller</h2><div class="kk-geld">🪙 <b id="kkWerkGeld">0</b> monedas</div></div>' +
        '<p class="kk-brett-tipp">Ganas monedas por cada enemigo vencido. Cada nivel mejora un poco a Grollo. ¿Al máximo? Entonces hay ⭐ estrellas maestras, sin fin.</p>' +
        '<div class="kk-karten" id="kkKarten"></div>' +
        '<button class="kk-zu" id="kkWerkZu">⚔️ Seguir luchando</button></div></div>' +
      '<div class="kk-fenster" id="kkAufgFenster"><div class="kk-brett">' +
        '<div class="kk-brett-kopf"><h2>📜 Tareas diarias</h2><div class="kk-geld" id="kkSerie"></div></div>' +
        '<p class="kk-brett-tipp">Cada día hay tres tareas nuevas. Si completas las tres, te espera un cofre extra. ¡Vuelve cada día y el regalo diario será cada vez mayor!</p>' +
        '<div class="kk-karten" id="kkAufgKarten"></div>' +
        '<button class="kk-zu" id="kkAufgZu">⚔️ Seguir luchando</button></div></div>' +
      '<div class="kk-fenster" id="kkMehrFenster"><div class="kk-brett kk-schmal">' +
        '<div class="kk-brett-kopf"><h2>⚙️ Ajustes</h2></div>' +
        '<div class="kk-einst">' +
          '<button id="kkTon" title="Sonido sí o no"><b>🔊</b><span>Sonido activado<small>Toca: quitar sonido</small></span></button>' +
          '<button id="kkNacht" title="Día o noche: de noche el suelo está oscuro y Grollo, los enemigos y todo lo demás brillan"><b>🌙</b><span>Vista nocturna<small>Toca: vista de día</small></span></button>' +
          '<button id="kkLos" class="kk-los" title="¿Grollo no puede seguir? Este botón lo pone junto al pozo (💧) de la isla donde está."><b>🆘</b><span>¡Me he atascado!<small>Grollo vuelve al pozo 💧 de esta isla</small></span></button>' +
          // Spiele-Seite: von hier zurück zum Startbildschirm (dort geht es zu allen Spielen)
          (startDa() ? '<button id="kkStart" title="Pausa el juego y vuelve a la pantalla de inicio – desde allí llegas a todos los juegos"><b>🏠</b><span>Pantalla de inicio<small>Pausa – y todos los juegos</small></span></button>' : '') +
        '</div>' +
        '<button class="kk-zu" id="kkMehrZu">⚔️ Seguir luchando</button></div></div>';
    box.appendChild(hud);
    // eigene Ebene ganz unten im HUD: Gegner-Schilder und Zahlen liegen nie über Knöpfen, Tafel oder dem Abblenden
    var ebene = document.createElement('div'); ebene.className = 'kk-hud'; hud.insertBefore(ebene, hud.firstChild);
    var $ = function (id) { return document.getElementById(id); };
    var schilder = gegner.map(function (g) {
      var d = document.createElement('div'); d.className = 'kk-schild' + (g.boss ? ' boss' : '') + (g.gold ? ' gold' : '');
      d.innerHTML = (g.boss ? '<em>' + g.texte.schild + '</em>' : (g.gold ? '<em>✨ Duende Dorado</em>' : '<em class="kk-anf">👑 Líder</em>')) + '<span>💪 <b></b></span><i><u></u></i>'; d.style.display = 'none'; ebene.appendChild(d);
      g.schildSpan = d.querySelector('span');
      return { d: d, b: d.querySelector('b'), u: d.querySelector('u'), em: d.querySelector('em'), alt: '', altL: -1, an: false };
    });
    var zahlen = [];
    for (var zi = 0; zi < 14; zi++) { var zd = document.createElement('div'); zd.className = 'kk-zahl'; ebene.appendChild(zd); zahlen.push({ d: zd, t: 9, p: new T.Vector3(), dauer: 1 }); }
    function zahl(pos, text, art) {
      var z = zahlen.reduce(function (a, b) { return a.t / a.dauer > b.t / b.dauer ? a : b; });
      z.p.copy(pos); z.t = 0; z.dauer = art === 'gewinn' || art === 'gold' ? 1.8 : (art === 'taler' ? 1.3 : (art === 'kombo' ? 1.4 : 0.9)); z.d.textContent = text; z.d.className = 'kk-zahl ' + (art || ''); z.dx = (Math.random() - 0.5) * 30;
    }
    var bannerT = 0, bannerWichtig = false, bannerNach = [];
    // wichtig = Erklärung eines neuen Angriffs: wird nicht von der nächsten Meldung verdrängt, die wartet kurz
    // Meldung = kleines Schildchen oben (sein Wunsch 14.12.: nichts mehr mitten über Grollo). Das Zeichen vorn im Titel wandert
    // ins runde Medaillon links; Belohnungen bekommen einen goldenen Rand, Warnungen einen roten.
    var BANNER_GOLD = ['🏆', '🎉', '✨', '💰'], BANNER_WARN = ['😠'];
    function banner(html, sek, wichtig) {
      if (bannerT > 0.3 && bannerWichtig && !wichtig) { if (bannerNach.length < 2) bannerNach.push([html, sek]); return; }
      var b = $('kkBanner'); b.innerHTML = '<span class="kk-btext">' + html + '</span>';
      var tb = b.querySelector('.kk-btext > b'), tn = tb && tb.firstChild, ico = '';
      if (tn && tn.nodeType === 3) {
        var m = /^\s*(\S+)\s+/.exec(tn.nodeValue);
        if (m && !/[0-9A-Za-zÀ-ÿ]/.test(m[1])) { ico = m[1]; tn.nodeValue = tn.nodeValue.slice(m[0].length); }
      }
      if (ico) { var ic = document.createElement('span'); ic.className = 'kk-bico'; ic.textContent = ico; b.insertBefore(ic, b.firstChild); }
      b.className = 'kk-banner an' + (ico ? '' : ' ohne') + (wichtig || BANNER_WARN.indexOf(ico) >= 0 ? ' warn' : (BANNER_GOLD.indexOf(ico) >= 0 ? ' gold' : ''));
      bannerT = sek || 2.6; bannerWichtig = !!wichtig;
      // hochkant rutscht der Hinweis unter die Meldung
      hud.style.setProperty('--kk-bannerH', (b.offsetHeight + 8) + 'px');
    }
    function hinweis(text) { var h = $('kkHinweis'); h.textContent = text; h.classList.toggle('an', !!text); }

    /* ---------- Werte ---------- */
    function lebenMax() { return Math.round((40 + 8 * stand.S) * verb('leben')); }
    var leben = lebenMax(), heldLebt = true, ruheT = 9, rotT = 0, pauseT = -1, unverwundbar = 2, anzeigeAlt = {};
    function anzeige() {
      var kr = kraft(); if (kr !== anzeigeAlt.S) { anzeigeAlt.S = kr; $('kkS').textContent = kurz(kr); }
      // Akku: nur anfassen, was sich geändert hat (jedes Anfassen lässt das Handy die Anzeige neu setzen und malen)
      var lm = lebenMax(), lw = (100 * Math.max(0, leben) / lm).toFixed(1) + '%', lt = kurz(Math.ceil(Math.max(0, leben))) + ' / ' + kurz(lm), lk = leben < lm * 0.3 ? 'knapp' : '';
      if (lw !== anzeigeAlt.lw) { anzeigeAlt.lw = lw; $('kkL').style.width = lw; }
      if (lt !== anzeigeAlt.lt) { anzeigeAlt.lt = lt; $('kkLT').textContent = lt; }
      if (lk !== anzeigeAlt.lk) { anzeigeAlt.lk = lk; $('kkL').className = lk; }
      if (stand.taler !== anzeigeAlt.taler) { anzeigeAlt.taler = stand.taler; $('kkTaler').textContent = kurz(stand.taler); werkstattZeichen(); }
      var z = $('kkZiel'), hier = welt.inselBei(hp.x, hp.z), b = bossHier(), tx = b.texte, html;
      // kurz und knapp (sein Wunsch 13.12.: die Zeile soll nichts verdecken)
      if (hier >= 100) html = bonusZeile(hier);
      else if (!b.lebt() && b.wegT >= 0) html = '🏆 ' + tx.der + ' está vencido – volverá más fuerte';
      else if (inselOffen(b.insel + 1) && siege(b.insel + 1) === 0 && siege(b.insel) > 0) html = '🌉 Puente abierto – ¡vamos ' + (SAUBER[b.insel + 1].hinB || SAUBER[b.insel + 1].hin) + '!';
      else if (kr < b.staerke) html = '🎯 Meta: <span style="white-space:nowrap">💪 <b>' + kurz(b.staerke) + '</b></span> para vencer ' + tx.den;
      else html = '💪 ¡A por ' + tx.zum + '! <span style="white-space:nowrap">(' + tx.ort + ')</span>';
      // zweite Zeile: wie weit die Insel, auf der Grollo steht, vom Säubern ist (oder wie lange sie noch ruht)
      var n = b.insel, andere = andereInsel(n);
      // Insel leer gemacht? Dann sieht man, wann die nächsten kommen (sein Wunsch 13.12.)
      var nachT = !keinerNach(n) && lebendeAuf(n) === 0 ? naechsterIn(n) : Infinity;
      var warte = nachT < Infinity ? '⏳ Nuevos enemigos ' + (nachT < 1 ? '<b>enseguida</b>' : 'en <b>' + Math.ceil(nachT) + ' s</b>') : '';
      if (hier >= 100) { /* Bonus-Insel: nichts zu säubern */ }
      else if (saeubernAn()) {
        if (inselRuht(n)) html += '<small class="kk-saeub">😴 Calma durante <b>' + ruheMinuten(n) + ' min</b> – ¡vamos ' + SAUBER[andere].hin + '!</small>';
        else if (inselEndspurt(n)) html += '<small class="kk-saeub">🧹 Quedan <b>' + saeuberRest(n) + '</b> enemigos, ¡y luego habrá calma!</small>';
        else if (warte) html += '<small class="kk-saeub">' + warte + ' · 🧹 <b>' + (stand.saeubern[n] || 0) + ' / ' + saeuberZiel(n) + '</b></small>';
        else html += '<small class="kk-saeub">🧹 ' + lage(n).ikon + ' Limpiar <b>' + (stand.saeubern[n] || 0) + ' / ' + saeuberZiel(n) + '</b> → ' + ruheText() + ' de calma</small>';
      } else if (warte) html += '<small class="kk-saeub">' + warte + '</small>';
      if (stand.schatz) html += '<small class="kk-saeub">🗺️ Tesoro enterrado ' + (stand.schatz.n === hier ? '<b>aquí, en esta isla</b>' : 'en la <b>isla ' + stand.schatz.n + '</b>') + ' – ✖ roja</small>';
      var neu = html !== anzeigeAlt.ziel; if (neu) { anzeigeAlt.ziel = html; z.innerHTML = html; }
      anzeigeAlt.messT = (anzeigeAlt.messT || 0) - 1;
      if (neu || anzeigeAlt.messT <= 0) {   // Höhe nur nach einer Änderung messen (und zur Sicherheit alle 2 s, z. B. nach dem Drehen)
        anzeigeAlt.messT = 16;
        var zh = z.offsetHeight; if (zh !== anzeigeAlt.zh) { anzeigeAlt.zh = zh; hud.style.setProperty('--kk-zielH', zh + 'px'); }   // hochkant hängen Trank-Schildchen + Hinweis darunter
      }
    }
    anzeige();

    function schadenGeben(h, name) {
      var g = h.g; if (g.klopf) { klopfTreffer(h); return; }
      if (!g.lebt()) return;
      var st = Math.min(1.6, h.st || 1), dmg = Math.max(1, Math.round(kraft() * (WAFFE_F[name] || 1) * (0.7 + 0.35 * st) * (0.9 + Math.random() * 0.2) * (raserei() ? 1.25 : 1)));
      var vS = sterne('kette'), voll = vS > 0 && Math.random() < kritChance(vS);   // ⭐ Volltreffer (Meister der Schnellen Ketten)
      if (voll) dmg = Math.round(dmg * kritMal(vS));
      if (wirbelT > 0 && sterne('wirbel')) dmg = Math.round(dmg * wirbelWucht(sterne('wirbel')));   // ⭐ Wirbel-Wucht
      if (wirkt.feuer > 0) { dmg = Math.round(dmg * 1.5); glanz.spruehen(h.wo, 10, { farben: GLUT, tempo: 1.6, hoch: 1.8, schwer: 2, dauer: 0.6, gr: 0.08 }); }   // 🔥 Feuer-Ketten: Glut sprüht
      komboTreffer();
      var flach = new T.Vector3(h.r.x, 0, h.r.z); if (flach.lengthSq() < 1e-6) flach.set(g.gruppe.position.x - hp.x, 0, g.gruppe.position.z - hp.z); flach.normalize();
      var war = g.leben, tot = g.schaden(dmg, flach, 0.6 + 0.5 * st);
      zahl(h.wo, (voll ? '💥 ' : '') + '-' + kurz(Math.min(dmg, war)), voll || dmg >= g.lebenMax * 0.4 ? 'gross' : (raserei() ? 'wut' : ''));
      if (voll && stoppSperre <= 0) { stopp = 0.06; stoppSperre = 0.3; }
      // Treffer-Blitz am Einschlag + das Schild über dem Gegner hüpft kurz
      glanz.spruehen(h.wo, 1, { farben: [raserei() ? 0xffa050 : 0xfff4e0], tempo: 0, hoch: 0, schwer: 0, dauer: 0.11, gr: 0.45 + 0.25 * st });
      if (g.schildSpan) { g.schildSpan.classList.remove('hops'); void g.schildSpan.offsetWidth; g.schildSpan.classList.add('hops'); }
      ton.spiel('treffer', { st: st, stoff: g.A.stoff, waffe: name });
      if ((g.art === 'keiler' || g.A.modell === 'keiler') && Math.random() < 0.5) ton.spiel('grunz');
      else if (g.A.laut && Math.random() < 0.45) ton.spiel(g.A.laut);   // Wölfe knurren, der Eisbär brüllt
      if (st > 1.0 && stoppSperre <= 0) { stopp = st > 1.4 ? 0.08 : 0.045; stoppSperre = 0.3; }
      if (tot && g.boss) zeitlupeStart(g);
      else if (tot) ton.spiel('puff');
    }
    function heldGetroffen(g, schaden, richtung, wucht) {
      if (!heldLebt || unverwundbar > 0 || zeitlupe > 0) return;
      leben -= schaden; ruheT = 0; rotT = 1;
      if (kombo >= 3) { kombo = Math.max(0, kombo - 2); komboZeigen(); }   // getroffen: Kombo schrumpft etwas (ausweichen lohnt sich, bestraft aber nicht hart)
      held.treffer(); wackel = Math.max(wackel, 0.05 * wucht); ton.spiel('aua');
      held.knochen.brust.getWorldPosition(fussPos);
      ausr.effekte.aufprall(fussPos, 0.8 * wucht, false, false, 'leder', richtung.clone().negate());
      stoss.addScaledVector(richtung, 1.1 * wucht);
      zahl(fussPos.clone().add(new T.Vector3(0, 0.35, 0)), '-' + schaden, 'aua');
      if (leben <= 0) heldPause();
    }
    function heldPause() {   // kein Sterben: Grollo braucht eine Verschnaufpause und wacht an der Tränke wieder auf
      heldLebt = false; leben = 0; pauseT = 0; ausr.wirbel(false); wirbelT = 0;
      ton.spiel('erschoepft'); hinweis(''); banner('<b>Uf… ¡Grollo necesita un descanso!</b><small>Recupera el aliento en el ' + (welt.inselBei(hp.x, hp.z) === 1 ? 'abrevadero' : 'manantial') + '. ¡Come más y podrás con ellos!</small>', 3.2);
    }
    function gegnerWeg(g) {
      var p = g.gruppe.position;
      ausr.effekte.aufprall(new T.Vector3(p.x, p.y + 0.05, p.z), g.boss ? 1.6 : 1.0, false, true);
      var taler = Math.round((g.boss ? 25 + g.staerke * 1.2 : 2 + g.staerke * 0.35) * (1 + komboBonus()) * (1 + 0.05 * sterne('lauf')) * (wirkt.goldregen > 0 ? 2 : 1));   // Taler für die Werkstatt (+ Kombo-Bonus, + ⭐ Goldene Sohlen, 💰 Goldregen-Trank; ein Anführer bringt durch seine Stärke von selbst mehr)
      g.zuletztTaler = taler;
      beuteLegen(g); g.wegT = 0;
      // Wiederkehr (seine Wünsche 13.12.: erst „ein Tick länger“, dann „doppelt so lange“): normale Gegner 48–60 s, Endgegner 60 s – leicht gestreut, damit nicht alle auf einmal auftauchen
      g.wegWarte = g.boss ? 60 : (48 + Math.random() * 12) * (g.insel ? lage(g.insel).warte : 1);
      if (!g.boss && !g.gold && !g.helferVon) saeuberZaehlen(g);
      stand.taler = (stand.taler || 0) + taler; speichern();
      zahl(new T.Vector3(p.x, p.y + (g.boss ? 1.6 : 0.9), p.z), '+' + kurz(taler) + ' 🪙', 'taler');
      setTimeout(function () { ton.spiel('muenze'); }, 120);
      tagZaehlen('gegner', 1);
      if (g.boss) {   // Sieg über einen Endgegner: Konfetti-Regen und ein Kranz aus Goldfunken
        tagZaehlen('boss', 1);
        var mitte = new T.Vector3(p.x, p.y + 1.2, p.z);
        konfetti.spruehen(mitte, 140, { farben: KONFETTI, tempo: 3.2, hoch: 4.5, schwer: 3, dauer: 3.2, gr: 0.1, flatter: 1, streu: 1 });
        glanz.spruehen(mitte, 70, { farben: GOLD, tempo: 3.5, hoch: 2.5, schwer: 3, dauer: 1.3, gr: 0.13 });
      }
      if (g.gold) glueckWeg(g);
      if (g.boss && BOSS_VON[g.insel] === g) {
        var bn = g.insel, nw = stegVon(bn + 1);
        siegZaehlen(bn); speichern();
        if (nw && nw.gesperrt) {   // erster Sieg: die Kette am Steg zur nächsten Insel fällt sofort (Banner kommt beim Fressen)
          if (startStufe(bn + 1)) stufeNeu(bn + 1);
          nw.oeffnen(true); stegFrischOffen = bn + 1; speichern();
          var kp = bn + 1 === 2 ? { x: nw.steg.ketteX, z: nw.steg.z } : nw.steg.kettePunkt;
          ausr.effekte.aufprall(new T.Vector3(kp.x, welt.hoehe(kp.x, kp.z) + 0.05, kp.z), 1.0, false, true);
        }
      }
    }
    function stufeNeu(n) {   // Insel n hat eine neue Start-Stufe bekommen: wer dort steht, kommt gleich in passender Stärke wieder
      gegner.forEach(function (g) { if (g.insel === n && !g.gold && !g.helferVon && g.zustand !== 'weg') { g.wiederkommen(g.boss ? gegnerStaerke(g.grund, n) : normalStaerke(g)); g.basis = g.staerke; } });
    }

    /* ---------- Endgegner-Phasen: ab 2/3 bäumt er sich auf und stampft + ruft zwei Helfer, ab 1/3 stürmt er doppelt ----------
       Jede Gefahr wird vorher am Boden angezeigt: roter Kreis (Stampfen), roter Pfeil-Streifen (Ansturm). */
    function stampfR(b) { return b.radius * 2 + 1.5; }
    var warn = (function () {
      var gr = new T.Group(); gr.visible = false; sz.add(gr);
      var M = function (o) { return new T.MeshBasicMaterial(Object.assign({ color: 0xff2a10, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }, o)); };
      var flaeche = new T.Mesh(new T.CircleGeometry(1, 56), M({ opacity: 0.28 })); flaeche.rotation.x = -Math.PI / 2; flaeche.renderOrder = 2; gr.add(flaeche);
      var rand = new T.Mesh(new T.RingGeometry(0.93, 1, 72), M({ opacity: 0.85 })); rand.rotation.x = -Math.PI / 2; rand.renderOrder = 2; gr.add(rand);
      // Ansturm-Streifen mit Pfeilen, wird nach vorn hin blasser
      var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g = c.getContext('2d');
      // oben im Bild = beim Endgegner, unten = Ende des Ansturms; Pfeile zeigen in Laufrichtung
      var v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, 'rgba(255,34,12,0.85)'); v.addColorStop(1, 'rgba(255,34,12,0.18)'); g.fillStyle = v; g.fillRect(0, 0, 64, 256);
      g.fillStyle = 'rgba(120,0,0,0.5)'; g.fillRect(0, 0, 5, 256); g.fillRect(59, 0, 5, 256);   // dunkle Ränder: hebt sich auch auf hellem Sand ab
      g.strokeStyle = 'rgba(255,240,210,1)'; g.lineWidth = 8; g.lineJoin = 'round'; g.lineCap = 'round';
      for (var y = 40; y < 240; y += 52) { g.globalAlpha = 1 - y / 420; g.beginPath(); g.moveTo(12, y); g.lineTo(32, y + 22); g.lineTo(52, y); g.stroke(); }
      var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      var sg = new T.PlaneGeometry(1, 1); sg.translate(0, -0.5, 0); sg.rotateX(-Math.PI / 2);
      var streifen = new T.Mesh(sg, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); streifen.renderOrder = 2; streifen.visible = false; sz.add(streifen);
      return { gr: gr, flaeche: flaeche, rand: rand, streifen: streifen };
    })();
    function warnTick() {
      var kreis = null, strf = null;
      bosse.forEach(function (b) { if (!b.lebt()) return; if (b.zustand === 'stampf') kreis = b; if (b.zustand === 'sturmVor' || b.zustand === 'sturm') strf = b; });
      warn.gr.visible = !!kreis;
      if (kreis) {
        var p = kreis.gruppe.position, R = stampfR(kreis), f = 1 - kreis.zT / kreis.stampfDauer;
        warn.gr.position.set(p.x, welt.hoehe(p.x, p.z) + 0.05, p.z);
        warn.rand.scale.setScalar(R); warn.flaeche.scale.setScalar(R * Math.min(1, 0.15 + f));
        warn.rand.material.opacity = 0.55 + 0.4 * Math.abs(Math.sin(zeit * 12));
      }
      warn.streifen.visible = !!strf;
      if (strf) {
        var q = strf.gruppe.position, L = (strf.A.sturm || 3) * 1.25;
        warn.streifen.position.set(q.x, welt.hoehe(q.x, q.z) + 0.05, q.z);
        warn.streifen.rotation.y = strf.zustand === 'sturm' ? strf.sturmR : Math.atan2(hp.x - q.x, hp.z - q.z);
        warn.streifen.scale.set(strf.radius * 2.2, 1, L);
        warn.streifen.material.opacity = strf.zustand === 'sturm' ? Math.max(0, strf.zT / 1.25) : Math.min(1, 0.6 + 0.4 * (1 - strf.zT / (strf.boss ? 1.1 : 0.75)));
      }
    }
    function phaseLos(b, n) {
      b.phase = n; ton.spiel('phase'); wackel = Math.max(wackel, 0.08);
      b.stampfen(1.15); b.stampfT = 6;
      if (n === 2) {
        banner('<b>😠 ' + b.texte.der + ' se enfada</b><small>Se encabrita y ' + (b.wurm ? 'se estrella contra el suelo' : b.A.modell === 'kroete' ? 'se tira de panza contra el suelo' : b.A.modell === 'krabbe' ? 'golpea el suelo con las pinzas' : 'pisotea con fuerza') + ' – ¡sal del círculo rojo! Y pide ayuda …</small>', 3.2);
        var p = b.gruppe.position;
        b.helfer.forEach(function (h, i) {
          if (h.lebt()) return;
          var a = Math.atan2(hp.x - p.x, hp.z - p.z) + (i ? 1.6 : -1.6), x = p.x + Math.sin(a) * 1.9, z = p.z + Math.cos(a) * 1.9;
          if (!welt.frei(x, z, 0.4)) { x = p.x + Math.sin(a + Math.PI) * 1.9; z = p.z + Math.cos(a + Math.PI) * 1.9; }
          h.heim.set(x, 0, z); h.wiederkommen(Math.max(1, Math.round(b.staerke * 0.3))); h.gruppe.position.y = welt.hoehe(x, z); h.wegT = -1;
          ausr.effekte.aufprall(new T.Vector3(x, welt.hoehe(x, z) + 0.03, z), 1.1, false, true);
        });
        setTimeout(function () { ton.spiel('grunz'); }, 500);
      } else banner('<b>🔥 ' + b.texte.der + ' está furioso</b><small>Ahora embiste ' + (b.art === 'stier' ? 'tres veces' : 'dos veces') + ' seguidas – ¡atento a la flecha roja en el suelo!</small>', 3.2);
    }
    function bossTick(dt) {
      bosse.forEach(function (b) {
        if (!b.lebt()) { b.phase = 1; b.stampfT = 4; b.sturmN = 0; b.zAlt = b.zustand; spezAufraeumen(b); b.spezCD = undefined; b.spezZwei = false; return; }
        spezTick(b, dt);
        var l = b.leben / b.lebenMax;
        if (b.phase === 1 && l < 0.66) phaseLos(b, 2);
        else if (b.phase === 2 && l < 0.33) phaseLos(b, 3);
        if (b.phase >= 2) {
          b.stampfT -= dt;
          var d = Math.hypot(hp.x - b.gruppe.position.x, hp.z - b.gruppe.position.z);
          if (b.stampfT <= 0 && d < 4.2 && heldLebt && b.stampfen(b.phase === 3 ? 0.9 : 1.1)) { b.stampfT = b.phase === 3 ? 5 : 7; ton.spiel('schnaub'); }
        }
        if (b.phase === 3) {
          // Ansturm-Serie: der Stier rast dreimal hintereinander los, die anderen zweimal
          if (b.zAlt === 'sturm' && b.zustand !== 'sturm') { b.sturmN = (b.sturmN || 0) + 1; if (b.sturmN < (b.art === 'stier' ? 3 : 2)) b.sturmCD = 0.35; else b.sturmN = 0; }
          b.wutT = (b.wutT || 0) - dt;   // Wutdampf aus den Nüstern
          if (b.wutT <= 0) { b.wutT = 0.16; var kp = b.ziel.p; glanz.spruehen(hv.set(kp.x, kp.y + 0.25, kp.z), 2, { farben: GLUT, tempo: 0.5, hoch: 1.2, schwer: -0.4, dauer: 0.7, gr: 0.1, streu: b.radius }); }
        }
        b.zAlt = b.zustand;
      });
      warnTick(); stachelTick(dt); pfuetzenTick(dt); lavaTick(dt);
    }
    gopts.stampf = function (b) {   // die Hufe krachen herunter: Druckwelle im roten Kreis
      var p = b.gruppe.position, R = stampfR(b), y = welt.hoehe(p.x, p.z) + 0.03, d = Math.hypot(hp.x - p.x, hp.z - p.z);
      ton.spiel('stampf'); wackel = Math.max(wackel, 0.15);
      ausr.effekte.aufprall(new T.Vector3(p.x, y, p.z), 1.8, false, true);
      for (var i = 0; i < 8; i++) { var a = i / 8 * 6.283; ausr.effekte.aufprall(new T.Vector3(p.x + Math.cos(a) * R * 0.85, y, p.z + Math.sin(a) * R * 0.85), 0.8, false, true); }
      if (d < R + 0.25) heldGetroffen(b, Math.round(b.schlagWert * 1.3), new T.Vector3(hp.x - p.x, 0, hp.z - p.z).normalize(), 1.5);
    };

    /* ---------- Wurfgeschosse der Werfer: fliegen im Bogen, der rote Kreis zeigt vorher, wo sie einschlagen ---------- */
    var ZAPFEN = (function () {
      var pr = []; for (var i = 0; i <= 12; i++) { var f = i / 12; pr.push(new T.Vector2(Math.max(0.002, 0.042 * Math.pow(Math.sin(Math.PI * Math.pow(f, 0.75)), 0.8) * (i % 2 ? 0.78 : 1)), f * 0.13 - 0.065)); }
      var m = new T.Mesh(new T.LatheGeometry(pr, 9), new T.MeshStandardMaterial({ color: 0x6a4222, roughness: 0.85, flatShading: true })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    var SCHNEEBALL = (function () {   // fest gedrückter Schneeball: leicht kantig, matt, mit bläulichen Schatten in den Dellen
      var geo = new T.IcosahedronGeometry(0.05, 2), pa = geo.attributes.position, col = [], v = new T.Vector3();
      for (var i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); var k = 1 + 0.12 * Math.sin(v.x * 140 + v.y * 60) * Math.sin(v.z * 120); v.multiplyScalar(k); pa.setXYZ(i, v.x, v.y, v.z); var c = 0.74 + 0.18 * (k - 0.88) / 0.24; col.push(c * 0.94, c * 0.97, c); }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, emissive: 0x1a2028, emissiveIntensity: 0.4 })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    var KRUG = (function () {   // kleiner Tonkrug (Wüsten-Oase): zerspringt beim Aufprall in Scherben
      var pr = [[0, 0], [0.03, 0.004], [0.05, 0.03], [0.055, 0.07], [0.04, 0.11], [0.02, 0.135], [0.024, 0.15]].map(function (p) { return new T.Vector2(p[0], p[1] - 0.075); });
      var m = new T.Mesh(new T.LatheGeometry(pr, 12), new T.MeshStandardMaterial({ color: 0xa8582c, roughness: 0.75 })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    var KOKOS = (function () {   // Kokosnuss (Piratenbucht): faserig-braun, etwas länglich, drei dunkle „Augen“ an einem Ende
      var geo = new T.SphereGeometry(0.06, 14, 10), pa = geo.attributes.position, col = [], v = new T.Vector3();
      for (var i = 0; i < pa.count; i++) {
        v.fromBufferAttribute(pa, i); var fa = 1 + 0.06 * Math.sin(v.x * 260 + v.z * 90) * Math.sin(v.y * 200); v.set(v.x * fa, v.y * fa * 1.18, v.z * fa); pa.setXYZ(i, v.x, v.y, v.z);
        var auge = v.y > 0.058 && Math.abs(Math.sin(Math.atan2(v.z, v.x) * 1.5)) > 0.9 ? 0.4 : 1, h = (0.12 + 0.05 * Math.sin(v.y * 300)) * auge; col.push(h * 1.45, h, h * 0.55);
      }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    var BLASE = (function () {   // Schaumblase von Käpt’n Knack: durchsichtig, schimmert bläulich, heller Lichtpunkt
      var g = new T.Group();
      g.add(new T.Mesh(new T.SphereGeometry(0.11, 18, 12), new T.MeshStandardMaterial({ color: 0xd8f6ff, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.45, emissive: 0x2a5a6a, emissiveIntensity: 0.5, depthWrite: false })));
      var p = new T.Mesh(new T.SphereGeometry(0.025, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff })); p.position.set(-0.04, 0.05, 0.07); g.add(p);
      return g;
    })();
    var WURF_KREIS_M = [new T.MeshBasicMaterial({ color: 0xff2a10, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }),
      new T.MeshBasicMaterial({ color: 0xff2a10, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })];
    var WURF_R = 0.62, wuerfe = [];
    function wurfKreis() {
      var gr = new T.Group(), f = new T.Mesh(new T.CircleGeometry(1, 32), WURF_KREIS_M[0]), r_ = new T.Mesh(new T.RingGeometry(0.88, 1, 40), WURF_KREIS_M[1]);
      f.rotation.x = r_.rotation.x = -Math.PI / 2; f.renderOrder = r_.renderOrder = 2; gr.add(f); gr.add(r_); gr.f = f; return gr;
    }
    gopts.wirft = function (g) {
      var von = g.ziel.p.clone(); von.y += 0.2;
      var nach = new T.Vector3(hp.x + heldV.x * 0.5, 0, hp.z + heldV.z * 0.5); nach.y = welt.hoehe(nach.x, nach.z);   // etwas vorausgeworfen – wer die Richtung wechselt, weicht aus
      var korb = g.A.korb, m = (korb === 'zapfen' ? ZAPFEN : korb === 'schneeball' ? SCHNEEBALL : korb === 'krug' ? KRUG : korb === 'glut' ? GLUT_STEIN : korb === 'schlamm' ? SCHLAMM_BROCKEN : korb === 'kokos' ? KOKOS : RUEBE).clone(); m.scale.setScalar(korb === 'zapfen' ? 1.6 : korb === 'schneeball' ? 1.7 : korb === 'krug' ? 1.5 : korb === 'glut' ? 1.7 : korb === 'schlamm' ? 2.1 : korb === 'kokos' ? 1.5 : 1.8); m.position.copy(von); sz.add(m);
      var k = wurfKreis(); k.position.set(nach.x, nach.y + 0.04, nach.z); k.scale.setScalar(WURF_R); sz.add(k);
      wuerfe.push({ g: g, m: m, k: k, von: von, nach: nach, t: 0, dauer: 0.75 + von.distanceTo(nach) * 0.06, schaden: g.schlagWert, schnee: korb === 'schneeball', krug: korb === 'krug', glut: korb === 'glut', schlamm: korb === 'schlamm', kokos: korb === 'kokos' });   // Moor-Schlamm hinterlässt eine Pfütze wie beim Eber
      ton.spiel('wurf');
    };
    function wurfTick(dt) {
      for (var i = wuerfe.length - 1; i >= 0; i--) {
        var w = wuerfe[i]; w.t += dt; var f = Math.min(1, w.t / w.dauer);
        w.m.position.lerpVectors(w.von, w.nach, f); w.m.position.y += 1.5 * 4 * f * (1 - f);
        w.m.rotation.set(w.t * 9, w.t * 4, 0);
        if (w.lava && Math.random() < dt * 22) glanz.spruehen(w.m.position.clone(), 1, { farben: GLUT, tempo: 0.4, hoch: 0.3, schwer: 1.5, dauer: 0.45, gr: 0.07 });   // Lava zieht eine Funkenspur
        w.k.f.scale.setScalar(0.25 + 0.75 * f);
        if (f >= 1) {
          sz.remove(w.m); if (w.kreisPool) kreisWeg(w.k); else sz.remove(w.k); wuerfe.splice(i, 1);
          if (w.schlamm) {   // Schlammbrocken vom Eber: klatscht auf und hinterlässt eine Pfütze
            ton.spiel('schlamm'); ausr.effekte.splitterWerfen(w.nach.clone().setY(w.nach.y + 0.1), 0.8, 'erde', null, 10);
            pfuetzeLegen(w.nach.x, w.nach.z);
          } else if (w.lava) {   // Lava vom Magmawurm: spritzt auf und hinterlässt einen glühenden Fleck
            ton.spiel('lava'); ausr.effekte.aufprall(w.nach.clone().setY(w.nach.y + 0.04), 0.8, false, true);
            ausr.effekte.splitterWerfen(w.nach.clone().setY(w.nach.y + 0.1), 0.9, 'glut', null, 12);
            lavaFleckLegen(w.nach.x, w.nach.z, w.g);
          } else if (w.blase) {   // Schaumblase von Käpt’n Knack: platzt mit einem Spritzer
            ton.spiel('blubb'); ausr.effekte.aufprall(w.nach.clone().setY(w.nach.y + 0.04), 0.6, false, true);
            ausr.effekte.splitterWerfen(w.nach.clone().setY(w.nach.y + 0.12), 0.9, 'gischt', null, 14);
          } else if (w.kokos) {   // Kokosnuss: hohles Tok, Schale und Fruchtfleisch fliegen
            ton.spiel('kokos'); ausr.effekte.aufprall(w.nach.clone().setY(w.nach.y + 0.04), 0.8, false, true);
            ausr.effekte.splitterWerfen(w.nach.clone().setY(w.nach.y + 0.1), 0.9, 'kokos', null, 12);
          } else {
          ausr.effekte.aufprall(w.nach.clone().setY(w.nach.y + 0.04), 0.9, false, true); ton.spiel('einschlag');
          ausr.effekte.splitterWerfen(w.nach.clone().setY(w.nach.y + 0.1), w.schnee || w.krug || w.glut ? 0.9 : 0.6, w.schnee ? 'schnee' : (w.krug ? 'scherbe' : (w.glut ? 'glut' : 'erde')), null, w.schnee || w.krug || w.glut ? 12 : 6);   // Schneeball zerplatzt in weiße Brocken, Krug in Scherben
          }
          var d = Math.hypot(hp.x - w.nach.x, hp.z - w.nach.z);
          if (d < WURF_R + 0.3) heldGetroffen(w.g, w.schaden, new T.Vector3(hp.x - w.nach.x + 0.01, 0, hp.z - w.nach.z).normalize(), 0.8);
        }
      }
    }

    /* ---------- Spezial-Angriffe: jeder Endgegner hat seinen eigenen (sein Wunsch 13.12.: „der Endgegner anders – geb dir Mühe“) ----------
       🐂 Schwarzer Stier: rast vor Wut dreimal hintereinander los (Ansturm-Serie, siehe bossTick)
       🐗 Alter Eber: wühlt im Boden und schleudert Schlammbrocken – wo sie landen, bleibt eine Pfütze, darin wird Grollo langsam
       🐻‍❄️ Eisbär: kracht mit den Tatzen auf den Boden – eine Spur aus Eisstacheln schießt auf Grollo zu (ab Wut 2 bzw. 3 Spuren)
       🦁 Löwe: duckt sich und springt mit einem Satz in den roten Kreis (vor Wut zweimal hintereinander)
       Jede Gefahr steht vorher als roter Kreis am Boden – wer aufpasst, weicht aus. */
    var SPEZ = {
      eber: { cd: [7, 5.5, 4.5], weit: 7, nah: 1.2, text: '<b>🟤 ¡El Viejo Jabalí escarba!</b><small>Va a volar barro – ¡sal de los círculos rojos! En el charco Grollo va más lento.</small>' },
      eisbaer: { cd: [7.5, 6, 5], weit: 8, nah: 1.4, text: '<b>🧊 ¡El Oso Polar golpea el suelo!</b><small>Salen púas de hielo por la línea roja – ¡apártate!</small>' },
      loewe: { cd: [7, 5.5, 4.5], weit: 6.8, nah: 2.0, text: '<b>🦁 ¡El León se agazapa!</b><small>Va a saltar al círculo rojo – ¡sal de ahí rápido!</small>' },
      // 🪱 Magmawurm (Insel 5): abwechselnd Lava spucken und abtauchen – jedes erklärt sich beim ersten Mal selbst
      magmawurm: { cd: [6.5, 5.5, 4.5], weit: 8, nah: 0, text: {
        lava: '<b>🔥 ¡El Gusano de Magma escupe lava!</b><small>Sal de los círculos rojos – donde cae la lava, el suelo arde un buen rato.</small>',
        abtauchen: '<b>🪱 ¡El Gusano de Magma se sumerge!</b><small>Excava hasta llegar a ti – ¡corre cuando crezca el círculo rojo bajo tus pies!</small>' } },
      // 🐸 Krötenkönig (Insel 6): abwechselnd die Zunge schleudern (zieht Grollo heran) und mit dem Bauch voran springen (Schlamm)
      kroetenkoenig: { cd: [6, 5, 4.2], weit: 8, nah: 0, text: {
        zunge: '<b>👅 ¡El Rey Sapo apunta con la lengua!</b><small>Sale disparada por la línea roja y te arrastra hacia él – ¡apártate!</small>',
        sprung: '<b>🐸 ¡El Rey Sapo salta!</b><small>Va a caer de panza en el círculo rojo – ¡sal rápido! Después queda barro.</small>' } },
      // 🦀 Käpt’n Knack (Insel 7): abwechselnd seitwärts über eine rote Spur rasen und Schaumblasen spucken
      kaeptnKnack: { cd: [5.8, 4.8, 4.0], weit: 8.5, nah: 0, text: {
        seitwaerts: '<b>🦀 ¡El Capitán Tenaza se pone en posición!</b><small>Va a correr de lado por la línea roja – ¡apártate!</small>',
        blasen: '<b>🫧 ¡El Capitán Tenaza echa espuma!</b><small>Van a volar burbujas de espuma a los círculos rojos – ¡sal de ahí!</small>' } }
    };
    var kreisVorrat = [];
    function kreisHer() { var k = kreisVorrat.pop() || wurfKreis(); k.f.scale.setScalar(0.3); sz.add(k); return k; }
    function kreisWeg(k) { if (!k || !k.parent) return; sz.remove(k); kreisVorrat.push(k); }
    function spezialLos(b) {
      var p = b.gruppe.position, ph = b.phase || 1;
      if (b.art === 'eber') {
        if (!b.spezial('schlamm', 1.55)) return false;
        b.spez = { geworfen: false, wuehlT: 0 }; ton.spiel('grunz'); return true;
      }
      if (b.art === 'eisbaer') {
        var punkte = eisSpuren(b, ph); if (!punkte.length) return false;
        var letzte = 0; punkte.forEach(function (q) { letzte = Math.max(letzte, q.tE); });
        if (!b.spezial('eis', Math.max(1.8, letzte + 0.15))) { punkte.forEach(function (q) { kreisWeg(q.k); }); return false; }
        b.spez = { punkte: punkte, zeit: 0, traf: false }; ton.spiel('bruell'); return true;
      }
      if (b.art === 'magmawurm') {   // abwechselnd: Lava spucken, abtauchen
        var tauchen = (b.spezNr || 0) % 2 === 1;
        if (tauchen) {
          if (!b.spezial('abtauchen', 3.4)) return false;
          b.spez = { buddelT: 0, unten: false, raus: false, spurT: 0, tonT: 0 };
        } else {
          var lz = lavaZiele(b, ph); if (!lz.length) return false;
          if (!b.spezial('lava', 1.9)) { lz.forEach(function (q) { kreisWeg(q.k); }); return false; }
          b.spez = { punkte: lz, gespuckt: false, funkT: 0 };
        }
        b.spezNr = (b.spezNr || 0) + 1; ton.spiel('grollen'); return true;
      }
      if (b.art === 'kroetenkoenig') {   // abwechselnd: Zunge (nur mit etwas Abstand), Bauchplatscher-Sprung
        var dK = Math.hypot(hp.x - p.x, hp.z - p.z);
        if ((b.spezNr || 0) % 2 === 0 && dK > 2.4) {
          var zs = zungenSpur(b); if (!zs) return false;
          if (!b.spezial('zunge', 1.75)) { zs.punkte.forEach(function (q) { kreisWeg(q.k); }); return false; }
          b.spez = zs; b.spezR = zs.r; b.zungeLen = zs.len;
        } else if (!kroetenSprung(b)) return false;
        b.spezNr = (b.spezNr || 0) + 1; ton.spiel('quakTief'); return true;
      }
      if (b.art === 'kaeptnKnack') {   // abwechselnd: seitwärts über die rote Spur rasen, Schaumblasen spucken
        if ((b.spezNr || 0) % 2 === 0) {
          var sw = seitSpur(b); if (!sw) return false;
          if (!b.spezial('seitwaerts', 2.1)) { sw.punkte.forEach(function (q) { kreisWeg(q.k); }); return false; }
          b.spez = sw; b.spezR = sw.r - Math.PI / 2;   // dreht sich quer: Krabben laufen seitwärts
        } else {
          var bl = lavaZiele(b, ph); if (!bl.length) return false;
          if (!b.spezial('blasen', 1.9)) { bl.forEach(function (q) { kreisWeg(q.k); }); return false; }
          b.spez = { punkte: bl, gespuckt: false, schaumT: 0 }; ton.spiel('schaeumen');
        }
        b.spezNr = (b.spezNr || 0) + 1; ton.spiel('klackTief'); return true;
      }
      if (b.art === 'loewe' && Math.hypot(hp.x - p.x, hp.z - p.z) < SPEZ.loewe.nah) {   // zu nah: mit einem Satz zurück – gleich danach kommt der Angriffssprung
        var ra = Math.atan2(p.x - hp.x, p.z - hp.z);
        for (var v = 0; v < 7; v++) {
          var rw = ra + (v % 2 ? 1 : -1) * Math.ceil(v / 2) * 0.45, zx = p.x + Math.sin(rw) * 3.4, zz = p.z + Math.cos(rw) * 3.4, frei = welt.inselBei(zx, zz) === b.insel && welt.frei(zx, zz, b.radius);
          for (var s0 = 0.6; frei && s0 < 3.4; s0 += 0.5) frei = welt.frei(p.x + Math.sin(rw) * s0, p.z + Math.cos(rw) * s0, 0.3);
          if (!frei || !b.spezial('satz', 0.95)) continue;
          b.spez = { von: [p.x, p.z], nach: [zx, zz], R: 0, k: null, ab: false, gelandet: false, hub: 0.7, zurueck: true };
          b.spezR = Math.atan2(hp.x - p.x, hp.z - p.z); b.spezCD = 0.9; ton.spiel('knurr'); return true;
        }
        return false;
      }
      if (b.art === 'loewe') {
        var x = hp.x + heldV.x * 0.35, z = hp.z + heldV.z * 0.35, d = Math.hypot(x - p.x, z - p.z);
        if (d > 6.5) { x = p.x + (x - p.x) / d * 6.5; z = p.z + (z - p.z) / d * 6.5; }
        if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, b.radius)) { x = hp.x; z = hp.z; if (!welt.frei(x, z, b.radius * 0.8)) return false; }
        var L = Math.hypot(x - p.x, z - p.z);   // nie durch Säulen, Palmen oder Zelt springen: der Weg muss frei sein
        for (var s = 0.6; s < L; s += 0.5) if (!welt.frei(p.x + (x - p.x) * s / L, p.z + (z - p.z) * s / L, 0.3)) return false;
        if (!b.spezial('sprung', 1.35)) return false;
        var R = b.radius + 0.75, k = kreisHer(); k.position.set(x, welt.hoehe(x, z) + 0.04, z); k.scale.setScalar(R);
        b.spez = { von: [p.x, p.z], nach: [x, z], R: R, k: k, ab: false, gelandet: false, hub: 0.55 + 0.17 * Math.hypot(x - p.x, z - p.z) };
        b.spezR = Math.atan2(x - p.x, z - p.z); ton.spiel('bruell'); return true;
      }
      return false;
    }
    /* 🐸 Krötenkönig: rote Spur vom Maul bis kurz hinter Grollo – dort schnellt gleich die Zunge entlang. Sie endet an Bäumen,
       Tümpeln und der Hütte (die Zunge fliegt nicht hindurch). */
    function zungenSpur(b) {
      var p = b.gruppe.position, zx = hp.x + heldV.x * 0.3, zz = hp.z + heldV.z * 0.3, r = Math.atan2(zx - p.x, zz - p.z), d = Math.hypot(zx - p.x, zz - p.z);
      var len = Math.min(7.5, d + 0.9), mund = b.radius * 0.9, punkte = [], ende = 0;
      for (var s = mund + 0.35; s <= len; s += 0.6) {
        var x = p.x + Math.sin(r) * s, z = p.z + Math.cos(r) * s;
        if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, 0.08)) break;
        var k = kreisHer(); k.position.set(x, welt.hoehe(x, z) + 0.04, z); k.scale.setScalar(0.42);
        punkte.push({ x: x, z: z, k: k, da: false }); ende = s;
      }
      if (punkte.length < 3) { punkte.forEach(function (q) { kreisWeg(q.k); }); return null; }
      var sk = b.A.skala || 1;
      return { punkte: punkte, r: r, ende: ende + 0.3, len: Math.max(0.5, ende + 0.25 - 1.14 * sk), geschnellt: false, traf: false };
    }
    function kroetenSprung(b) {   // wie der Löwe: in den roten Kreis dort, wo Grollo gleich ist – nur weiter und mit Bauchklatscher
      var p = b.gruppe.position, x = hp.x + heldV.x * 0.35, z = hp.z + heldV.z * 0.35, d = Math.hypot(x - p.x, z - p.z);
      if (d > 7) { x = p.x + (x - p.x) / d * 7; z = p.z + (z - p.z) / d * 7; }
      var ok = function (qx, qz) { return welt.inselBei(qx, qz) === b.insel && welt.frei(qx, qz, b.radius * 0.8); };
      if (!ok(x, z)) {   // Grollo steht am Rand (Bulten, Ufer): dann landet sie ein Stück davor – der rote Kreis erwischt ihn trotzdem
        var gx = x, gz = z, gd = Math.hypot(gx - p.x, gz - p.z), gef = false;
        for (var t = 0.4; t < gd - 1.2 && !gef; t += 0.35) { x = gx + (p.x - gx) * t / gd; z = gz + (p.z - gz) * t / gd; gef = ok(x, z); }
        if (!gef) return false;
      }
      var L = Math.hypot(x - p.x, z - p.z);   // nie durch Bäume oder die Hütte springen
      for (var s = 0.6; s < L; s += 0.5) { var sx = p.x + (x - p.x) * s / L, sz_ = p.z + (z - p.z) * s / L; if (!welt.frei(sx, sz_, 0.3) && !tuempelBei(sx, sz_)) return false; }
      if (!b.spezial('sprung', 1.5)) return false;
      var R = b.radius + 0.95, k = kreisHer(); k.position.set(x, welt.hoehe(x, z) + 0.04, z); k.scale.setScalar(R);
      b.spez = { von: [p.x, p.z], nach: [x, z], R: R, k: k, ab: false, gelandet: false, hub: 0.7 + 0.2 * L, platsch: true };
      b.spezR = Math.atan2(x - p.x, z - p.z); return true;
    }
    /* 🦀 Käpt’n Knack: rote Spur von der Krabbe durch Grollo hindurch (etwas darüber hinaus) – dort rast sie gleich seitwärts
       entlang. Die Spur endet an Felsen, Palmen, Wasser und Lager: die Krabbe muss überall durchpassen. */
    function seitSpur(b) {
      var p = b.gruppe.position, zx = hp.x + heldV.x * 0.3, zz = hp.z + heldV.z * 0.3, r = Math.atan2(zx - p.x, zz - p.z), d = Math.hypot(zx - p.x, zz - p.z);
      var len = Math.min(8.5, d + 2.4), punkte = [], ende = 0;
      for (var s = 0.6; s <= len; s += 0.6) {
        var x = p.x + Math.sin(r) * s, z = p.z + Math.cos(r) * s;
        if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, b.radius * 0.7)) break;
        var k = kreisHer(); k.position.set(x, welt.hoehe(x, z) + 0.04, z); k.scale.setScalar(0.55);
        punkte.push({ x: x, z: z, k: k, da: false }); ende = s;
      }
      if (punkte.length < 3) { punkte.forEach(function (q) { kreisWeg(q.k); }); return null; }
      return { punkte: punkte, r: r, von: [p.x, p.z], nach: [p.x + Math.sin(r) * ende, p.z + Math.cos(r) * ende], traf: false, los: false, staubT: 0 };
    }
    function blasenSpucken(b, sp) {   // eine Salve Schaumblasen in die roten Kreise
      var von = b.ziel.p.clone(); von.y += 0.25;
      sp.punkte.forEach(function (q) {
        var nach = new T.Vector3(q.x, welt.hoehe(q.x, q.z), q.z), m = BLASE.clone(); m.scale.setScalar(1.3 + Math.random() * 0.4); m.position.copy(von); sz.add(m);
        wuerfe.push({ g: b, m: m, k: q.k, kreisPool: true, von: von.clone(), nach: nach, t: 0, dauer: 0.75 + von.distanceTo(nach) * 0.06, schaden: Math.round(b.schlagWert * 0.9), blase: true });
        q.da = true;
      });
      ton.spiel('wurf'); ausr.effekte.splitterWerfen(von, 0.6, 'gischt', null, 10);
    }
    function tuempelBei(x, z) {   // über Tümpel darf die Kröte hinwegspringen
      var ins = welt.mehrInseln && welt.mehrInseln.filter(function (e) { return e.tuempelBei; });
      for (var i = 0; ins && i < ins.length; i++) if (ins[i].tuempelBei(x, z)) return true;
      return false;
    }
    function eisSpuren(b, ph) {   // Reihe(n) roter Kreise vom Bären zu Grollo – dort brechen gleich nacheinander Eisstacheln heraus
      var p = b.gruppe.position, rh = Math.atan2(hp.x - p.x, hp.z - p.z), d = Math.hypot(hp.x - p.x, hp.z - p.z), punkte = [];
      var winkel = ph >= 3 ? [-0.45, 0, 0.45] : (ph === 2 ? [0, (Math.random() < 0.5 ? -1 : 1) * 0.5] : [0]);
      winkel.forEach(function (dw) {
        var r = rh + dw, len = Math.min(9, d + 2.2);
        for (var s = b.radius + 0.55, i = 0; s <= len; s += 0.72, i++) {
          var x = p.x + Math.sin(r) * s, z = p.z + Math.cos(r) * s;
          if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, 0.12)) break;   // die Spur endet an Wasser, Fels oder Hütte
          var k = kreisHer(); k.position.set(x, welt.hoehe(x, z) + 0.04, z); k.scale.setScalar(0.5);
          punkte.push({ x: x, z: z, k: k, tE: 0.8 + i * 0.065, da: false });
        }
      });
      return punkte;
    }
    /* Eisstacheln: 3 Kegel aus klarem Eis, schießen in 0,1 s heraus, stehen kurz, versinken wieder */
    var EIS_STACHEL_M = null, EIS_STACHEL_G = null, stachelVorrat = [], stacheln = [];
    function stachelHer() {
      if (!EIS_STACHEL_M) {
        EIS_STACHEL_M = new T.MeshStandardMaterial({ color: 0xaee0ff, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.9, emissive: 0x1d4660, emissiveIntensity: 0.55 });
        EIS_STACHEL_G = [[0.17, 1.0, 6], [0.1, 0.62, 5], [0.08, 0.45, 5]].map(function (a) { var g = new T.ConeGeometry(a[0], a[1], a[2]); g.translate(0, a[1] / 2, 0); return g; });
      }
      var g = stachelVorrat.pop();
      if (!g) {
        g = new T.Group();
        var a = new T.Mesh(EIS_STACHEL_G[0], EIS_STACHEL_M); a.castShadow = true; a.rotation.set(0.08, 0, -0.06); g.add(a);
        var b_ = new T.Mesh(EIS_STACHEL_G[1], EIS_STACHEL_M); b_.position.set(0.13, 0, 0.05); b_.rotation.set(0.15, 0, -0.5); g.add(b_);
        var c = new T.Mesh(EIS_STACHEL_G[2], EIS_STACHEL_M); c.position.set(-0.1, 0, -0.08); c.rotation.set(-0.35, 0, 0.55); g.add(c);
      }
      g.rotation.y = Math.random() * 6.283; g.scale.set(1, 0.01, 1); sz.add(g); return g;
    }
    function stachelTick(dt) {
      for (var i = stacheln.length - 1; i >= 0; i--) {
        var s = stacheln[i]; s.t += dt;
        var hoch = s.t < 0.1 ? 1 - Math.pow(1 - s.t / 0.1, 3) : (s.t < 1.0 ? 1 : Math.max(0, 1 - (s.t - 1.0) / 0.35));
        s.g.scale.set(0.9 + 0.1 * hoch, Math.max(0.01, hoch), 0.9 + 0.1 * hoch); s.g.position.y = s.y - 0.06 - (s.t > 1.0 ? 0.25 * (1 - hoch) : 0);
        if (s.t > 1.35) { sz.remove(s.g); stachelVorrat.push(s.g); stacheln.splice(i, 1); }
      }
    }
    /* Schlammpfützen: dunkelbraun, nass glänzend, weicher Rand; nach 8 s trocknen sie weg */
    var pfuetzen = [], schlammZahlT = 0;
    function pfuetzeLegen(x, z) {
      if (welt.inselBei(x, z) < 1 || !welt.frei(x, z, 0.1)) return;
      // Farben sind linear (0,2 ist schon hell): Mitte nass und glänzend wie Himmel im Schlammwasser, dann satt braun, außen ein heller,
      // angetrockneter Rand – so hebt sich die Pfütze auch vom dunklen Waldboden ab
      var N = 26, pos = [0, 0, 0], col = [0.1, 0.068, 0.04, 0.96], idx = [], r0 = 0.85 + Math.random() * 0.25, ph = Math.random() * 6;
      var RINGE = [[0.45, 0.07, 0.042, 0.02, 0.96], [0.84, 0.042, 0.022, 0.009, 0.96], [1.0, 0.15, 0.085, 0.03, 0.93], [1.2, 0.16, 0.1, 0.04, 0]];
      for (var i = 0; i < N; i++) {
        var a = i / N * 6.283, r = r0 * (1 + 0.16 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 7 + ph * 2));
        RINGE.forEach(function (q) { pos.push(Math.cos(a) * r * q[0], 0, Math.sin(a) * r * q[0]); col.push(q[1], q[2], q[3], q[4]); });
      }
      var NR = RINGE.length;
      for (i = 0; i < N; i++) {
        var a0 = 1 + i * NR, b0 = 1 + ((i + 1) % N) * NR;
        idx.push(0, b0, a0);
        for (var j = 0; j < NR - 1; j++) idx.push(a0 + j, b0 + j, b0 + j + 1, a0 + j, b0 + j + 1, a0 + j + 1);
      }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeVertexNormals();
      var m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 0.14, metalness: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, welt.hoehe(x, z) + 0.025, z); m.renderOrder = 1; m.receiveShadow = true; sz.add(m);
      pfuetzen.push({ m: m, x: x, z: z, r: r0, t: 0 });
      if (pfuetzen.length > 10) pfuetzeWeg(0);
    }
    function pfuetzeWeg(i) { var p = pfuetzen[i]; sz.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); pfuetzen.splice(i, 1); }
    function pfuetzenTick(dt) {
      for (var i = pfuetzen.length - 1; i >= 0; i--) {
        var p = pfuetzen[i]; p.t += dt;
        p.m.material.opacity = Math.min(1, Math.max(0, (8 - p.t) / 1.5));
        if (p.t > 8) pfuetzeWeg(i);
      }
      schlammZahlT -= dt;
    }
    function imSchlamm() {
      for (var i = 0; i < pfuetzen.length; i++) { var p = pfuetzen[i]; if (p.t < 7.5 && Math.hypot(hp.x - p.x, hp.z - p.z) < p.r * 0.9) return true; }
      return false;
    }
    function schlammWerfen(b) {   // 3 Brocken (vor Wut 4 bzw. 6): einer dorthin, wo Grollo gleich ist, die anderen drum herum
      var von = b.ziel.p.clone(); von.y += 0.25;
      var n = b.phase >= 3 ? 6 : (b.phase === 2 ? 4 : 3), ziele = [[hp.x + heldV.x * 0.45, hp.z + heldV.z * 0.45]];
      for (var v = 0; v < 40 && ziele.length < n; v++) {
        var a = Math.random() * 6.283, r = 1.3 + Math.random() * 1.3, x = ziele[0][0] + Math.cos(a) * r, z = ziele[0][1] + Math.sin(a) * r;
        if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, 0.1)) continue;
        if (ziele.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 1.1; })) continue;
        ziele.push([x, z]);
      }
      ziele.forEach(function (q) {
        var nach = new T.Vector3(q[0], welt.hoehe(q[0], q[1]), q[1]), m = SCHLAMM_BROCKEN.clone(); m.scale.setScalar(2.2); m.position.copy(von); sz.add(m);
        var k = kreisHer(); k.position.set(nach.x, nach.y + 0.04, nach.z); k.scale.setScalar(WURF_R);
        wuerfe.push({ g: b, m: m, k: k, kreisPool: true, von: von.clone(), nach: nach, t: 0, dauer: 0.7 + von.distanceTo(nach) * 0.06, schaden: Math.round(b.schlagWert * 0.9), schlamm: true });
      });
      ton.spiel('wurf');
    }
    var SCHLAMM_BROCKEN = (function () {   // nasser, klumpiger Schlammbrocken
      var geo = new T.IcosahedronGeometry(0.09, 1), pa = geo.attributes.position, v = new T.Vector3();
      for (var i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); v.multiplyScalar(1 + 0.2 * Math.sin(v.x * 90 + v.z * 40) * Math.cos(v.y * 70)); pa.setXYZ(i, v.x, v.y, v.z); }
      geo.computeVertexNormals();
      var m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.3, metalness: 0.02 })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    /* ---------- 🪱 Magmawurm: Lava-Brocken und glühende Lava-Flecken ----------
       Die roten Kreise stehen schon, während er Luft holt (gut 1 s Vorwarnung). Wo ein Brocken landet, bleibt ein Lava-Fleck:
       6 s heiß – darin brennt es Grollo alle 0,7 s ein bisschen –, dann kühlt er zu schwarzer Kruste ab und verschwindet. */
    var LAVA_BROCKEN = (function () {
      var geo = new T.IcosahedronGeometry(0.1, 1), pa = geo.attributes.position, v = new T.Vector3(), col = [];
      for (var i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); var k = 1 + 0.22 * Math.sin(v.x * 80 + v.z * 50) * Math.cos(v.y * 60); v.multiplyScalar(k); pa.setXYZ(i, v.x, v.y, v.z); var h = k > 1.05 ? 0.25 : 1; col.push(1 * h, 0.42 * h, 0.06 * h); }
      geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
      var g = new T.Group(); g.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true }))); return g;
    })();
    var GLUT_STEIN = (function () {   // Glut-Werfer: glimmender Brocken aus der Esse
      var m = new T.Mesh(new T.DodecahedronGeometry(0.06, 0), new T.MeshStandardMaterial({ color: 0x2a0a02, emissive: 0xff6a10, emissiveIntensity: 1.6, roughness: 0.7 })); m.castShadow = true;
      var g = new T.Group(); g.add(m); return g;
    })();
    function lavaZiele(b, ph) {   // 3 Brocken (vor Wut 4 bzw. 6): einer dorthin, wo Grollo gleich ist, die anderen drum herum
      var n = ph >= 3 ? 6 : (ph === 2 ? 4 : 3), ziele = [], x0 = hp.x + heldV.x * 0.6, z0 = hp.z + heldV.z * 0.6;
      if (welt.inselBei(x0, z0) !== b.insel || !welt.frei(x0, z0, 0.1)) { x0 = hp.x; z0 = hp.z; }
      ziele.push([x0, z0]);
      for (var v = 0; v < 50 && ziele.length < n; v++) {
        var a = Math.random() * 6.283, r = 1.4 + Math.random() * 1.6, x = x0 + Math.cos(a) * r, z = z0 + Math.sin(a) * r;
        if (welt.inselBei(x, z) !== b.insel || !welt.frei(x, z, 0.1)) continue;
        if (ziele.some(function (q) { return Math.hypot(q[0] - x, q[1] - z) < 1.2; })) continue;
        ziele.push([x, z]);
      }
      return ziele.map(function (q) { var k = kreisHer(); k.position.set(q[0], welt.hoehe(q[0], q[1]) + 0.04, q[1]); k.scale.setScalar(WURF_R); return { x: q[0], z: q[1], k: k, da: false }; });
    }
    function lavaSpucken(b, sp) {
      var von = b.ziel.p.clone(); von.y += 0.3;
      sp.punkte.forEach(function (q) {
        var nach = new T.Vector3(q.x, welt.hoehe(q.x, q.z), q.z), m = LAVA_BROCKEN.clone(); m.scale.setScalar(1.8); m.position.copy(von); sz.add(m);
        wuerfe.push({ g: b, m: m, k: q.k, kreisPool: true, von: von.clone(), nach: nach, t: 0, dauer: 0.6 + von.distanceTo(nach) * 0.05, schaden: Math.round(b.schlagWert * 0.9), lava: true });
        q.da = true;
      });
      ton.spiel('lava'); glanz.spruehen(von, 14, { farben: GLUT, tempo: 1.4, hoch: 1.6, schwer: 2.5, dauer: 0.6, gr: 0.09 });
    }
    var lavaFlecken = [], heissT = 0, heissZahlT = 0;
    function lavaFleckLegen(x, z, quelle) {
      if (welt.inselBei(x, z) < 1 || !welt.frei(x, z, 0.1)) return;
      // Mitte gelb-orange, dann tiefrot, außen schwarze Kruste mit weichem Rand (Farben linear, leuchtet von selbst)
      var N = 24, pos = [0, 0, 0], col = [1.0, 0.62, 0.14, 1], idx = [], r0 = 0.7 + Math.random() * 0.2, ph = Math.random() * 6;
      var RINGE = [[0.4, 1.0, 0.36, 0.03, 1], [0.75, 0.75, 0.1, 0.01, 1], [0.92, 0.12, 0.025, 0.01, 1], [1.12, 0.05, 0.03, 0.025, 0]];
      for (var i = 0; i < N; i++) {
        var a = i / N * 6.283, r = r0 * (1 + 0.18 * Math.sin(a * 3 + ph) + 0.08 * Math.sin(a * 7 + ph * 2));
        RINGE.forEach(function (q) { pos.push(Math.cos(a) * r * q[0], 0, Math.sin(a) * r * q[0]); col.push(q[1], q[2], q[3], q[4]); });
      }
      var NR = RINGE.length;
      for (i = 0; i < N; i++) {
        var a0 = 1 + i * NR, b0 = 1 + ((i + 1) % N) * NR;
        idx.push(0, b0, a0);
        for (var j = 0; j < NR - 1; j++) idx.push(a0 + j, b0 + j, b0 + j + 1, a0 + j, b0 + j + 1, a0 + j + 1);
      }
      var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 4)); geo.setIndex(idx);
      var m = new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
      m.position.set(x, welt.hoehe(x, z) + 0.025, z); m.rotation.y = Math.random() * 6.283; m.renderOrder = 1; sz.add(m);
      lavaFlecken.push({ m: m, x: x, z: z, r: r0, t: 0, b: quelle });
      if (lavaFlecken.length > 10) lavaFleckWeg(0);
    }
    function lavaFleckWeg(i) { var p = lavaFlecken[i]; sz.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); lavaFlecken.splice(i, 1); }
    function lavaTick(dt) {
      var drin = null;
      for (var i = lavaFlecken.length - 1; i >= 0; i--) {
        var p = lavaFlecken[i]; p.t += dt;
        var kalt = Math.min(1, Math.max(0, (p.t - 4.5) / 2.5));   // ab 4,5 s kühlt er ab: wird dunkel, dann blass
        p.m.material.color.setRGB(1 - 0.8 * kalt, 1 - 0.85 * kalt, 1 - 0.85 * kalt);
        p.m.material.opacity = Math.min(1, Math.max(0, (8 - p.t) / 1.2));
        if (p.t > 8) { lavaFleckWeg(i); continue; }
        if (p.t < 6 && Math.hypot(hp.x - p.x, hp.z - p.z) < p.r * 0.85) drin = p;
      }
      heissT -= dt; heissZahlT -= dt;
      if (drin && heldLebt) {
        if (Math.random() < dt * 10) glanz.spruehen(new T.Vector3(hp.x, hp.y + 0.1, hp.z), 2, { farben: GLUT, tempo: 0.6, hoch: 1.4, schwer: -0.3, dauer: 0.6, gr: 0.07, streu: 0.3 });
        if (heissT <= 0) {
          heissT = 0.7; var q = drin.b && drin.b.lebt() ? drin.b : null;
          ton.spiel('brutzel');
          if (q) heldGetroffen(q, Math.max(1, Math.round(q.schlagWert * 0.35)), new T.Vector3(hp.x - drin.x + 0.01, 0, hp.z - drin.z).normalize(), 0.25);
        }
        if (heissZahlT <= 0) { heissZahlT = 4; zahl(new T.Vector3(hp.x, hp.y + 2.1, hp.z), '🔥 ¡Quema! ¡Sal de la lava!', 'aua'); }
      }
    }
    gopts.spezialTick = function (b, dt, f) {
      var sp = b.spez, p = b.gruppe.position; if (!sp) return;
      if (b.spezArt === 'zunge') {   // zielen: die Spur wird kräftiger – dann schnellt die Zunge heraus; wen sie trifft, den zieht sie heran
        if (f < 0.45) { sp.punkte.forEach(function (q) { q.k.f.scale.setScalar(0.3 + 0.7 * f / 0.45); }); return; }
        if (!sp.geschnellt) { sp.geschnellt = true; ton.spiel('zunge'); }
        if (!sp.traf && f >= 0.5 && f < 0.62 && heldLebt) {
          var ux = Math.sin(sp.r), uz = Math.cos(sp.r), hx = hp.x - p.x, hz = hp.z - p.z, s = hx * ux + hz * uz, quer = Math.abs(hx * uz - hz * ux);
          if (s > b.radius * 0.5 && s < sp.ende + 0.3 && quer < 0.6) {
            sp.traf = true;
            var zu = new T.Vector3(-hx, 0, -hz).normalize();
            heldGetroffen(b, Math.round(b.schlagWert * 1.1), zu, 1.3);
            stoss.addScaledVector(zu, Math.min(10, Math.max(0, s - b.radius - 0.9) * 7));   // klebt fest und wird ein Stück zur Kröte gezogen
            zahl(new T.Vector3(hp.x, hp.y + 2.1, hp.z), '👅 ¡Te pilló!', 'aua');
          }
        }
        if (f >= 0.62) sp.punkte.forEach(function (q) { if (!q.da) { q.da = true; kreisWeg(q.k); } });
        return;
      }
      if (b.spezArt === 'seitwaerts') {   // zielen: die Spur wird kräftiger – dann rast die Krabbe quer die Spur entlang; wen sie erwischt, den rennt sie um
        if (f < 0.4) { sp.punkte.forEach(function (q) { q.k.f.scale.setScalar(0.3 + 0.7 * f / 0.4); }); return; }
        if (f < 0.82) {
          if (!sp.los) { sp.los = true; ton.spiel('trippeln'); }
          var tS = (f - 0.4) / 0.42, eS = tS < 0.5 ? 2 * tS * tS : 1 - 2 * (1 - tS) * (1 - tS);
          p.x = sp.von[0] + (sp.nach[0] - sp.von[0]) * eS; p.z = sp.von[1] + (sp.nach[1] - sp.von[1]) * eS;
          sp.staubT -= dt;
          if (sp.staubT <= 0) { sp.staubT = 0.07; ausr.effekte.splitterWerfen(new T.Vector3(p.x, welt.hoehe(p.x, p.z) + 0.05, p.z), 0.4, 'strand', null, 3); }
          sp.punkte.forEach(function (q) { if (!q.da && Math.hypot(q.x - p.x, q.z - p.z) < 0.45) { q.da = true; kreisWeg(q.k); } });
          if (!sp.traf && heldLebt && Math.hypot(hp.x - p.x, hp.z - p.z) < b.radius + 0.35) {
            sp.traf = true;
            var qx = Math.cos(sp.r), qz = -Math.sin(sp.r), sd = (hp.x - p.x) * qx + (hp.z - p.z) * qz >= 0 ? 1 : -1;
            heldGetroffen(b, Math.round(b.schlagWert * 1.35), new T.Vector3(qx * sd + Math.sin(sp.r) * 0.6, 0, qz * sd + Math.cos(sp.r) * 0.6).normalize(), 1.6);
            zahl(new T.Vector3(hp.x, hp.y + 2.1, hp.z), '🦀 ¡Arrollado!', 'aua');
          }
          return;
        }
        sp.punkte.forEach(function (q) { if (!q.da) { q.da = true; kreisWeg(q.k); } });
        return;
      }
      if (b.spezArt === 'blasen') {   // Schaum pumpen (Bläschen steigen auf) – dann eine Salve Blasen in die roten Kreise
        sp.punkte.forEach(function (q) { if (!q.da) q.k.f.scale.setScalar(0.3 + 0.7 * Math.min(1, f / 0.55)); });
        if (f < 0.55) {
          sp.schaumT -= dt;
          if (sp.schaumT <= 0) { sp.schaumT = 0.1; var mp = b.ziel.p.clone(); mp.y += 0.15; ausr.effekte.splitterWerfen(mp, 0.35, 'gischt', null, 3); }
        } else if (!sp.gespuckt) { sp.gespuckt = true; blasenSpucken(b, sp); }
        return;
      }
      if (b.spezArt === 'lava') {   // Luft holen (die Glut steigt, Funken aus dem Maul) – dann ausspucken
        sp.punkte.forEach(function (q) { if (!q.da) q.k.f.scale.setScalar(0.3 + 0.7 * Math.min(1, f / 0.55)); });
        if (f < 0.55) {
          sp.funkT -= dt;
          if (sp.funkT <= 0) { sp.funkT = 0.12; glanz.spruehen(b.ziel.p.clone(), 2, { farben: GLUT, tempo: 0.5, hoch: 1.0, schwer: -0.5, dauer: 0.5, gr: 0.07, streu: 0.25 }); }
        } else if (!sp.gespuckt) { sp.gespuckt = true; lavaSpucken(b, sp); }
        return;
      }
      if (b.spezArt === 'abtauchen') {
        if (f < 0.22) {   // Kopf voran in die Erde: Asche und Erde fliegen
          sp.buddelT -= dt;
          if (sp.buddelT <= 0) { sp.buddelT = 0.1; ausr.effekte.splitterWerfen(new T.Vector3(p.x, welt.hoehe(p.x, p.z) + 0.08, p.z), 0.6, 'asche', null, 4); ton.spiel('wuehlenTief'); }
          return;
        }
        if (!sp.unten) {   // jetzt ist er weg: das Ziel steht fest (dort, wo Grollo gleich ist) – der rote Kreis wächst
          sp.unten = true; b.hubY = 1;
          var zx = hp.x + heldV.x * 0.5, zz = hp.z + heldV.z * 0.5;
          if (b.arena) { var ad = Math.hypot(zx - b.arena.x, zz - b.arena.z), mr = b.arena.r + 2.5; if (ad > mr) { zx = b.arena.x + (zx - b.arena.x) / ad * mr; zz = b.arena.z + (zz - b.arena.z) / ad * mr; } }
          if (welt.inselBei(zx, zz) !== b.insel || !welt.frei(zx, zz, 0.5)) { zx = hp.x; zz = hp.z; }
          if (welt.inselBei(zx, zz) !== b.insel || !welt.frei(zx, zz, 0.5)) { zx = p.x; zz = p.z; }
          sp.von = [p.x, p.z]; sp.nach = [zx, zz]; sp.R = 1.5;
          sp.k = kreisHer(); sp.k.position.set(zx, welt.hoehe(zx, zz) + 0.04, zz); sp.k.scale.setScalar(sp.R);
        }
        if (f < 0.74) {   // unter der Erde: eine Spur aus Asche wandert auf Grollo zu, der Boden grollt
          var t = (f - 0.22) / 0.52, e = t * t * (3 - 2 * t);
          p.x = sp.von[0] + (sp.nach[0] - sp.von[0]) * e; p.z = sp.von[1] + (sp.nach[1] - sp.von[1]) * e;
          sp.k.f.scale.setScalar(0.3 + 0.7 * t);
          sp.spurT -= dt; sp.tonT -= dt;
          if (sp.spurT <= 0) { sp.spurT = 0.09; ausr.effekte.splitterWerfen(new T.Vector3(p.x, welt.hoehe(p.x, p.z) + 0.05, p.z), 0.35, 'asche', null, 3); }
          if (sp.tonT <= 0) { sp.tonT = 0.45; ton.spiel('wuehlenTief'); wackel = Math.max(wackel, 0.03); }
          return;
        }
        if (!sp.raus) {   // er bricht heraus: Druckwelle im roten Kreis
          sp.raus = true; b.hubY = 0; p.x = sp.nach[0]; p.z = sp.nach[1]; kreisWeg(sp.k); sp.k = null;
          var y = welt.hoehe(p.x, p.z) + 0.03;
          ton.spiel('ausbruch'); wackel = Math.max(wackel, 0.16);
          ausr.effekte.aufprall(new T.Vector3(p.x, y, p.z), 1.8, false, true);
          for (var i2 = 0; i2 < 7; i2++) { var a2 = i2 / 7 * 6.283; ausr.effekte.aufprall(new T.Vector3(p.x + Math.cos(a2) * sp.R * 0.8, y, p.z + Math.sin(a2) * sp.R * 0.8), 0.7, false, true); }
          ausr.effekte.splitterWerfen(new T.Vector3(p.x, y + 0.1, p.z), 1.2, 'asche', null, 14);
          ausr.effekte.splitterWerfen(new T.Vector3(p.x, y + 0.15, p.z), 1.0, 'glut', null, 10);
          if (heldLebt && Math.hypot(hp.x - p.x, hp.z - p.z) < sp.R + 0.2) heldGetroffen(b, Math.round(b.schlagWert * 1.5), new T.Vector3(hp.x - p.x + 0.01, 0, hp.z - p.z).normalize(), 1.8);
        }
        return;
      }
      if (b.spezArt === 'schlamm') {
        if (f < 0.6) {
          sp.wuehlT -= dt;
          if (sp.wuehlT <= 0) {
            sp.wuehlT = 0.11; var vr = b.gruppe.rotation.y, x = p.x + Math.sin(vr) * b.radius * 0.95, z = p.z + Math.cos(vr) * b.radius * 0.95;
            ausr.effekte.splitterWerfen(new T.Vector3(x, welt.hoehe(x, z) + 0.05, z), 0.4, 'erde', null, 3); ton.spiel('wuehlen');
          }
        } else if (!sp.geworfen) { sp.geworfen = true; schlammWerfen(b); }
      } else if (b.spezArt === 'eis') {
        sp.zeit += dt;
        if (!sp.gehauen && sp.zeit >= 0.8) {   // die Tatzen krachen auf den Boden
          sp.gehauen = true; ton.spiel('stampf'); wackel = Math.max(wackel, 0.1);
          var vr2 = b.gruppe.rotation.y, tx = p.x + Math.sin(vr2) * b.radius, tz = p.z + Math.cos(vr2) * b.radius;
          ausr.effekte.aufprall(new T.Vector3(tx, welt.hoehe(tx, tz) + 0.03, tz), 1.2, false, true);
          ausr.effekte.splitterWerfen(new T.Vector3(tx, welt.hoehe(tx, tz) + 0.08, tz), 0.9, 'schnee', null, 10);
        }
        sp.punkte.forEach(function (q) {
          if (q.da) return;
          if (sp.zeit < q.tE) { q.k.f.scale.setScalar(0.3 + 0.7 * sp.zeit / q.tE); return; }
          q.da = true; kreisWeg(q.k);
          var y = welt.hoehe(q.x, q.z), s = stachelHer(); s.position.set(q.x, y - 0.06, q.z); stacheln.push({ g: s, t: 0, y: y });
          ton.spiel('eisspitze'); ausr.effekte.splitterWerfen(new T.Vector3(q.x, y + 0.1, q.z), 0.6, 'eis', null, 4);
          if (!sp.traf && heldLebt && Math.hypot(hp.x - q.x, hp.z - q.z) < 0.6) {
            sp.traf = true; heldGetroffen(b, Math.round(b.schlagWert * 1.25), new T.Vector3(hp.x - q.x + 0.01, 0, hp.z - q.z).normalize(), 1.4);
          }
        });
      } else if (b.spezArt === 'sprung' || b.spezArt === 'satz') {   // satz = kurzer Sprung zurück (kein Kreis, kein Schaden)
        var F0 = sp.zurueck ? 0.25 : 0.45, F1 = sp.zurueck ? 0.7 : 0.8;
        if (f < F0) { if (sp.k) sp.k.f.scale.setScalar(0.3 + 0.7 * f / F0); return; }
        if (f < F1) {
          if (!sp.ab) { sp.ab = true; ton.spiel('sprung'); ausr.effekte.aufprall(new T.Vector3(p.x, p.y + 0.03, p.z), sp.zurueck ? 0.6 : 0.9, false, true); }
          var t = (f - F0) / (F1 - F0), e = t * t * (3 - 2 * t);
          p.x = sp.von[0] + (sp.nach[0] - sp.von[0]) * e; p.z = sp.von[1] + (sp.nach[1] - sp.von[1]) * e;
          b.hubY = sp.hub * 4 * t * (1 - t); if (sp.k) sp.k.f.scale.setScalar(1);
          return;
        }
        if (!sp.gelandet) {   // Landung: Druckwelle im roten Kreis
          sp.gelandet = true; b.hubY = 0; p.x = sp.nach[0]; p.z = sp.nach[1]; kreisWeg(sp.k);
          var y2 = welt.hoehe(p.x, p.z) + 0.03;
          if (sp.zurueck) { ausr.effekte.aufprall(new T.Vector3(p.x, y2, p.z), 0.8, false, true); ton.spiel('einschlag'); return; }
          ton.spiel(sp.platsch ? 'platsch' : 'stampf'); wackel = Math.max(wackel, 0.13);
          ausr.effekte.aufprall(new T.Vector3(p.x, y2, p.z), 1.6, false, true);
          for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283; ausr.effekte.aufprall(new T.Vector3(p.x + Math.cos(a) * sp.R * 0.8, y2, p.z + Math.sin(a) * sp.R * 0.8), 0.7, false, true); }
          if (sp.platsch) {   // Bauchklatscher: Schlamm spritzt nach allen Seiten, ringsum bleiben Pfützen (darin wird Grollo langsam)
            ausr.effekte.splitterWerfen(new T.Vector3(p.x, y2 + 0.1, p.z), 1.3, 'erde', null, 16);
            var a0 = Math.random() * 6.283, np = b.phase >= 3 ? 4 : 3;
            for (var pi = 0; pi < np; pi++) { var pa = a0 + pi / np * 6.283; pfuetzeLegen(p.x + Math.cos(pa) * sp.R * 0.95, p.z + Math.sin(pa) * sp.R * 0.95); }
          }
          if (heldLebt && Math.hypot(hp.x - p.x, hp.z - p.z) < sp.R + 0.2) heldGetroffen(b, Math.round(b.schlagWert * 1.4), new T.Vector3(hp.x - p.x + 0.01, 0, hp.z - p.z).normalize(), 1.7);
        }
      }
    };
    gopts.spezialEnde = function (b) {
      spezAufraeumen(b);
      if (b.art === 'loewe' && b.phase >= 3 && !b.spezZwei && heldLebt) { b.spezZwei = true; if (spezialLos(b)) return; }   // vor Wut: gleich noch ein Satz
      if (b.art === 'kaeptnKnack' && b.phase >= 3 && b.spezArt === 'seitwaerts' && !b.spezZwei && heldLebt) {   // vor Wut: gleich noch einmal seitwärts zurück
        b.spezZwei = true; b.spezNr--; if (spezialLos(b)) return; b.spezNr++;
      }
      b.spezZwei = false;
    };
    function spezAufraeumen(b) {
      var sp = b.spez; if (!sp) return;
      if (sp.k) kreisWeg(sp.k);
      if (sp.punkte) sp.punkte.forEach(function (q) { if (!q.da) kreisWeg(q.k); });
      b.spez = null; b.hubY = 0;
    }
    function spezTick(b, dt) {   // aus bossTick: Abklingzeit, und los, wenn Grollo in Reichweite ist
      var S = SPEZ[b.art]; if (!S) return;
      if (b.spez && b.zustand !== 'spezial') spezAufraeumen(b);   // unterbrochen (Grollo braucht Pause, Endgegner umgefallen …)
      if (b.spezCD === undefined) b.spezCD = 2.5;
      if (!b.gesehen || !heldLebt) return;
      if (b.zustand !== 'spezial') b.spezCD -= dt;   // läuft auch während Nahkampf, Ansturm und Stampfen weiter
      if (b.zustand !== 'jagen' || b.spezCD > 0 || welt.inselBei(hp.x, hp.z) !== b.insel) return;
      var d = Math.hypot(hp.x - b.gruppe.position.x, hp.z - b.gruppe.position.z);
      if (d > S.weit || (d < S.nah && b.art !== 'loewe')) return;   // der Löwe springt bei zu viel Nähe erst zurück
      if (spezialLos(b)) {
        if (b.spez && b.spez.zurueck) return;   // Rücksprung: der Angriffssprung kommt gleich danach (spezCD steht schon)
        b.spezCD = S.cd[(b.phase || 1) - 1];
        var etxt = typeof S.text === 'string' ? S.text : S.text[b.spezArt], ekey = typeof S.text === 'string' ? 'alle' : b.spezArt;
        if (!b.spezErklaert) b.spezErklaert = {};
        if (etxt && !b.spezErklaert[ekey]) { b.spezErklaert[ekey] = true; banner(etxt, 2.8, true); }
      } else b.spezCD = 1;
    }

    /* ---------- Glücks-Wicht: auftauchen, flüchten, nach 24 s wieder verschwinden ---------- */
    function inArena(x, z) { return bosse.some(function (b) { return b.arena && Math.hypot(x - b.arena.x, z - b.arena.z) < b.arena.r + 1.5; }); }
    function glueckLos() {
      var insel = welt.inselBei(hp.x, hp.z);
      if (insel >= 100) return false;   // auf Bonus-Inseln gibt es keine Gegner – auch keinen Glücks-Wicht
      for (var v = 0; v < 40; v++) {
        var a = Math.random() * 6.283, d = 6 + Math.random() * 3.5, x = hp.x + Math.cos(a) * d, z = hp.z + Math.sin(a) * d;
        if (welt.inselBei(x, z) !== insel || !welt.frei(x, z, 0.45) || inArena(x, z)) continue;
        if (!inselOffen(welt.inselBei(x, z))) continue;
        glueck.heim.set(x, 0, z); glueck.insel = insel;
        glueck.wiederkommen(Math.max(1, Math.round(kraft() * 0.55)));
        glueck.gruppe.position.y = welt.hoehe(x, z); glueck.zT = 0;
        glueckLebT = 24; ton.spiel('glueck');
        glanz.spruehen(new T.Vector3(x, glueck.gruppe.position.y + 0.5, z), 40, { farben: GOLD, tempo: 1.6, hoch: 2.6, schwer: 3, dauer: 1.1, gr: 0.11 });
        banner('<b>✨ ¡Un Duende Dorado!</b><small>¡Rápido, atrápalo antes de que desaparezca – lleva un cofre del tesoro! (En el mapa: la estrella dorada)</small>', 3.4);
        return true;
      }
      return false;
    }
    function glueckTick(dt, u) {
      if (!glueck.lebt()) {
        if (glueck.zustand === 'tot') { glueck.tick(dt, u); return; }   // fällt gerade um
        glueckT -= dt;
        if (glueckT <= 0) { if (heldLebt && !inArena(hp.x, hp.z) && glueckLos()) glueckT = 180 + Math.random() * 80; else glueckT = 10; }
        return;
      }
      glueck.tick(dt, u);
      glueckLebT -= dt; glueckSpurT -= dt;
      var p = glueck.gruppe.position;
      if (glueckSpurT <= 0) { glueckSpurT = 0.1; glanz.spruehen(hv.set(p.x, p.y + 0.55, p.z), 2, { farben: GOLD, tempo: 0.3, hoch: 0.8, schwer: 0.4, dauer: 0.8, gr: 0.07, streu: 0.25 }); }
      if (glueckLebT <= 0) {   // zu langsam: puff, weg
        glanz.spruehen(hv.set(p.x, p.y + 0.5, p.z), 40, { farben: GOLD, tempo: 1.8, hoch: 2, schwer: 1, dauer: 0.9, gr: 0.1, streu: 0.4 });
        ausr.effekte.aufprall(new T.Vector3(p.x, p.y + 0.05, p.z), 0.8, false, true); ton.spiel('puff');
        glueck.zustand = 'weg'; glueck.gruppe.visible = false; glueck.ziel.aktiv = false;
        zahl(hv.set(p.x, p.y + 1, p.z), '💨 ¡Se escapó!', 'aua');
      }
    }
    function glueckWeg(g) {
      var plus = Math.round(einheit() * 10);
      stand.taler += plus; speichern(); anzeige(); glueckLebT = 0;
      ton.spiel('gold');
      banner('<b>✨ ¡Duende Dorado atrapado!</b><small>+' + zahlText(plus) + ' 🪙 – y su cofre del tesoro está ahí. ¡Atrápalo con el gancho!</small>', 3.4);
      konfetti.spruehen(g.gruppe.position.clone().setY(g.gruppe.position.y + 1), 70, { farben: KONFETTI, tempo: 2.6, hoch: 3.8, schwer: 3, dauer: 2.6, gr: 0.09, flatter: 0.9 });
    }

    /* ---------- Zeitlupe (nur beim letzten Treffer gegen den Endgegner) ---------- */
    var zeitlupe = 0;
    function zeitlupeStart(g) { zeitlupe = 2.2; ton.dumpf(true); wackel = 0.12; }

    /* ---------- Funkeln: Glitzer, Glut und Konfetti (nur bei Ereignissen, danach ist das Feld wieder ruhig) ---------- */
    function funkelSystem(additiv, N) {
      var pos = new Float32Array(N * 3), farbe = new Float32Array(N * 3), gr = new Float32Array(N), alpha = new Float32Array(N), teile = [];
      for (var i = 0; i < N; i++) { teile.push({ t: 1, dauer: 1, p: new T.Vector3(0, -50, 0), v: new T.Vector3(), c: new T.Color(), gr: 0.1, schwer: 0, flatter: 0 }); pos[i * 3 + 1] = -50; }
      var geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('farbe', new T.BufferAttribute(farbe, 3));
      geo.setAttribute('gr', new T.BufferAttribute(gr, 1)); geo.setAttribute('alpha', new T.BufferAttribute(alpha, 1));
      var U = { uSkala: { value: 600 } };
      var mat = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: additiv ? T.AdditiveBlending : T.NormalBlending,
        vertexShader: 'uniform float uSkala; attribute vec3 farbe; attribute float gr; attribute float alpha; varying vec3 vF; varying float vA;\n' +
          'void main() { vF = farbe; vA = alpha; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = gr * uSkala / max(0.5, -mv.z); }',
        fragmentShader: 'varying vec3 vF; varying float vA;\nvoid main() { vec2 d = gl_PointCoord - 0.5; float r = length(d); ' +
          (additiv ? 'float a = smoothstep(0.5, 0.0, r); a = a * a; gl_FragColor = vec4(vF * a * vA, a * vA);' : 'if (max(abs(d.x), abs(d.y * 1.6)) > 0.45) discard; gl_FragColor = vec4(vF, vA);') + ' }' });
      var pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 5; sz.add(pts);
      var aktiv = 0;
      return {
        u: U,
        spruehen: function (p, n, o) {   // o: farben[], tempo, hoch, schwer, dauer, gr, flatter
          o = o || {};
          for (var i = 0, k = 0; i < N && k < n; i++) {
            var e = teile[i]; if (e.t < e.dauer) continue; k++;
            var a = Math.random() * 6.283, s = (o.tempo || 1.5) * (0.4 + Math.random() * 0.8);
            e.t = 0; e.dauer = (o.dauer || 0.9) * (0.7 + Math.random() * 0.6); e.p.copy(p);
            if (o.streu) e.p.add(new T.Vector3((Math.random() - 0.5) * o.streu, (Math.random() - 0.5) * o.streu * 0.6, (Math.random() - 0.5) * o.streu));
            e.v.set(Math.cos(a) * s, (o.hoch || 2) * (0.5 + Math.random() * 0.8), Math.sin(a) * s);
            e.c.set(o.farben ? o.farben[Math.floor(Math.random() * o.farben.length)] : 0xffd23c);
            e.gr = (o.gr || 0.09) * (0.7 + Math.random() * 0.6); e.schwer = o.schwer === undefined ? 4 : o.schwer; e.flatter = o.flatter || 0;
          }
          aktiv = 1;
        },
        tick: function (dt) {
          if (!aktiv) return;
          var lebt = 0;
          for (var i = 0; i < N; i++) {
            var e = teile[i];
            if (e.t >= e.dauer) { if (alpha[i] !== 0) { alpha[i] = 0; pos[i * 3 + 1] = -50; } continue; }
            lebt++; e.t += dt; var k = e.t / e.dauer;
            e.v.y -= e.schwer * dt;
            if (e.flatter) { e.v.x *= 1 - dt * 2.5; e.v.z *= 1 - dt * 2.5; e.v.y = Math.max(e.v.y, -0.7); e.p.x += Math.sin(e.t * 9 + i) * e.flatter * dt; }
            e.p.addScaledVector(e.v, dt);
            pos[i * 3] = e.p.x; pos[i * 3 + 1] = e.p.y; pos[i * 3 + 2] = e.p.z;
            farbe[i * 3] = e.c.r; farbe[i * 3 + 1] = e.c.g; farbe[i * 3 + 2] = e.c.b;
            gr[i] = e.gr * (k < 0.15 ? 0.5 + k / 0.3 : 1); alpha[i] = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
          }
          geo.attributes.position.needsUpdate = geo.attributes.farbe.needsUpdate = geo.attributes.gr.needsUpdate = geo.attributes.alpha.needsUpdate = true;
          if (!lebt) aktiv = 0;
        }
      };
    }
    var glanz = funkelSystem(true, 320), konfetti = funkelSystem(false, 220);
    var GOLD = [0xffe27a, 0xffc533, 0xfff6c8, 0xffb020], GLUT = [0xff7a20, 0xff4a10, 0xffb040, 0xffd060];
    var KONFETTI = [0xe8402a, 0xffc533, 0x59d63a, 0x3a9ae8, 0xd84ae8, 0xffffff];
    function kopfPos(v) { held.punkte.mund.getWorldPosition(v || (v = new T.Vector3())); v.y += 0.55; return v; }

    /* ---------- Kombo + Raserei: Treffer in Folge zählen; volle Wut-Leiste = 8 s Raserei ---------- */
    var kombo = 0, komboT = 0, wut = 0, wutRuheT = 0, raserT = 0, RASER_DAUER = 8, glutT = 0;
    var KOMBO_STUFEN = [[10, 0.1], [25, 0.25], [50, 0.5], [100, 1]];
    function komboBonus() { var b = 0; KOMBO_STUFEN.forEach(function (s) { if (kombo >= s[0]) b = s[1]; }); return b; }
    var aura = (function () {   // glühender Kreis unter Grollo, nur während der Raserei
      var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
      // deckendes Orange statt „heller machen“: auf hellem Gras sah ein additiver Schein nur weißlich aus
      var v = g.createRadialGradient(64, 64, 16, 64, 64, 64); v.addColorStop(0, 'rgba(255,120,20,0)'); v.addColorStop(0.5, 'rgba(255,100,10,0.75)'); v.addColorStop(0.72, 'rgba(220,40,0,0.55)'); v.addColorStop(1, 'rgba(200,30,0,0)');
      g.fillStyle = v; g.fillRect(0, 0, 128, 128);
      var tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace;
      var m = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 }));
      m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.renderOrder = 2; m.visible = false; held.gruppe.add(m); return m;
    })();
    function komboTreffer() {
      kombo++; komboT = 4; wutRuheT = 0;   // 4 s Zeit bis zum nächsten Treffer: reicht, um zum nächsten Gegner zu laufen
      if (raserT <= 0) { wut = Math.min(1, wut + 1 / 24); if (wut >= 1) raserLos(); }
      wirbelCD = Math.max(0, wirbelCD - 0.12);   // Kombos laden auch den Wirbel
      for (var i = 0; i < KOMBO_STUFEN.length; i++) if (kombo === KOMBO_STUFEN[i][0]) {
        var kp = kopfPos(); zahl(kp, '🔥 Combo ' + kombo + '!  🪙 +' + Math.round(KOMBO_STUFEN[i][1] * 100) + ' %', 'kombo');
        glanz.spruehen(kp, 18 + 8 * i, { farben: GOLD, tempo: 1.6, hoch: 2.2, schwer: 3, dauer: 0.9, gr: 0.1 });
        ton.spiel('kombo', i);
      }
      if (kombo >= 10 && kombo % 5 === 0) tagZaehlen('kombo', kombo);
      komboZeigen(true);
    }
    function raserLos() {
      raserT = RASER_DAUER; wut = 1; ton.spiel('raserei'); wackel = Math.max(wackel, 0.05); tagZaehlen('raserei', 1);
      banner('<b>🔥 ¡Frenesí!</b><small>Más rápido y contundente durante 8 segundos</small>', 1.8);
      glanz.spruehen(kopfPos().setY(hp.y + 0.6), 40, { farben: GLUT, tempo: 2.6, hoch: 2.4, schwer: 2, dauer: 1, gr: 0.12 });
      aura.visible = true; box.classList.add('kk-wut');
    }
    function raserEnde() { raserT = 0; wut = 0; aura.visible = false; box.classList.remove('kk-wut'); komboZeigen(); }
    function raserei() { return raserT > 0; }
    var komboAlt = '';
    function komboZeigen(pop) {
      var el = $('kkKombo'), an = kombo >= 3 || wut > 0.04 || raserT > 0, txt = kombo + '|' + Math.round(wut * 40) + '|' + (raserT > 0);
      if (txt === komboAlt && !pop) return; komboAlt = txt;
      el.classList.toggle('an', an); el.classList.toggle('raserei', raserT > 0);
      $('kkKomboZ').textContent = kombo >= 3 ? '×' + kombo : '–';
      $('kkWut').style.height = (wut * 100).toFixed(0) + '%';   // senkrechte Leiste füllt sich von unten
      if (pop && kombo >= 3) { var b = $('kkKomboZ'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    }
    var wirktAlt = '';
    function wirktZeigen() {   // laufende Tränke als kleine Schildchen mit Sekunden
      var h = '';
      Object.keys(wirkt).forEach(function (k) { if (wirkt[k] > 0) h += '<span style="--f:#' + TRAENKE[k].farbe.toString(16).padStart(6, '0') + '">' + TRAENKE[k].ico + ' ' + Math.ceil(wirkt[k]) + ' s</span>'; });
      if (h !== wirktAlt) { wirktAlt = h; $('kkWirkt').innerHTML = h; hud.style.setProperty('--kk-wirktH', (h ? $('kkWirkt').offsetHeight + 8 : 0) + 'px'); }   // hochkant: Hinweis rutscht darunter
    }
    function komboTick(dt) {
      var lief = false;
      for (var k in wirkt) if (wirkt[k] > 0) { wirkt[k] -= dt; lief = true; if (wirkt[k] <= 0) wirkt[k] = 0; }
      if (lief) wirktZeigen();
      if (hinweisKurzT > 0) { hinweisKurzT -= dt; if (hinweisKurzT <= 0) hinweis(''); }
      if (komboT > 0) { komboT -= dt; if (komboT <= 0) { kombo = 0; komboZeigen(); } }
      wutRuheT += dt;
      if (raserT <= 0 && wutRuheT > 4 && wut > 0) { wut = Math.max(0, wut - dt * 0.04); komboZeigen(); }
      if (raserT > 0) {
        raserT -= dt; wut = Math.max(0, raserT / RASER_DAUER);
        aura.material.opacity = Math.min(1, raserT * 2) * (0.75 + 0.2 * Math.sin(zeit * 8)); aura.scale.setScalar(1 + 0.05 * Math.sin(zeit * 8));
        glutT -= dt; if (glutT <= 0) { glutT = 0.07; glanz.spruehen(fussPos.set(hp.x, hp.y + 0.5, hp.z), 2, { farben: GLUT, tempo: 0.5, hoch: 1.3, schwer: -0.5, dauer: 0.8, gr: 0.07, streu: 0.6 }); }
        komboZeigen();
        if (raserT <= 0) raserEnde();
      }
    }

    /* ---------- Steuerung: irgendwo ziehen = Stick; WASD/Pfeile ---------- */
    var eingabe = new T.Vector2(), stick = null, tasten = {};
    var stickEl = $('kkStick'), stickKnopf = stickEl.querySelector('i');
    function erstesAnfassen() { ton.ac && ton.an && ton.ac(); }
    r.domElement.addEventListener('pointerdown', function (e) {
      erstesAnfassen(); wach();
      if (stick) return;
      stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      try { r.domElement.setPointerCapture(e.pointerId); } catch (f) {}
      var br = box.getBoundingClientRect();
      stickEl.style.left = (e.clientX - br.left) + 'px'; stickEl.style.top = (e.clientY - br.top) + 'px'; stickEl.classList.add('an'); stickKnopf.style.transform = '';
    });
    r.domElement.addEventListener('pointermove', function (e) {
      if (!stick || e.pointerId !== stick.id) return;
      var R = handy ? 56 : 70, dx = e.clientX - stick.x, dy = e.clientY - stick.y, l = Math.hypot(dx, dy);
      if (l > R) { stick.x += dx / l * (l - R); stick.y += dy / l * (l - R); dx = dx / l * R; dy = dy / l * R;   // Stick wandert mit: man muss nie zurück
        var br = box.getBoundingClientRect(); stickEl.style.left = (stick.x - br.left) + 'px'; stickEl.style.top = (stick.y - br.top) + 'px'; }
      stick.dx = dx / R; stick.dy = dy / R; stickKnopf.style.transform = 'translate(' + dx.toFixed(0) + 'px,' + dy.toFixed(0) + 'px)'; wach();
    });
    function stickWeg(e) { if (stick && e.pointerId === stick.id) { stick = null; stickEl.classList.remove('an'); } }
    r.domElement.addEventListener('pointerup', stickWeg); r.domElement.addEventListener('pointercancel', stickWeg);
    // Tasten nur, wenn das Spiel zu sehen ist und niemand in ein Eingabefeld tippt (App: Eingabefelder anderer Bereiche bleiben unberührt)
    function tastenFrei(e) { var z = e.target; return box.isConnected && !startBild && !(z && (z.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(z.tagName))); }
    addEventListener('keydown', function (e) { if (!tastenFrei(e) || !e.key) return; tasten[e.key.toLowerCase()] = true; erstesAnfassen(); wach(); if (e.key === ' ') { wirbelLos(); e.preventDefault(); } });
    addEventListener('keyup', function (e) { if (e.key) tasten[e.key.toLowerCase()] = false; });
    addEventListener('blur', function () { tasten = {}; stick = null; stickEl.classList.remove('an'); });
    function eingabeLesen() {
      var x = 0, y = 0;
      if (stick) { x = stick.dx; y = stick.dy; var l = Math.hypot(x, y); if (l < 0.18) { x = 0; y = 0; } }
      if (tasten.a || tasten.arrowleft) x -= 1; if (tasten.d || tasten.arrowright) x += 1;
      if (tasten.w || tasten.arrowup) y -= 1; if (tasten.s || tasten.arrowdown) y += 1;
      eingabe.set(x, y); if (eingabe.length() > 1) eingabe.normalize();
    }

    /* ---------- Wirbel ---------- */
    var wirbelT = 0, wirbelCD = 0, wDreh = 0, wirbelVoll = 11, offenesFenster = null;
    function wirbelLos() {
      if (wirbelT > 0 || wirbelCD > 0 || !heldLebt || offenesFenster) return;
      var w = verb('wirbel'); wirbelT = w.dauer; wirbelCD = wirbelVoll = w.pause; ausr.wirbel(true); ton.spiel('wirbel'); wach(); tagZaehlen('wirbel', 1);
    }
    $('kkWirbel').addEventListener('click', function () { erstesAnfassen(); wirbelLos(); });
    function tonZeigen() {
      $('kkTon').querySelector('b').textContent = ton.an ? '🔊' : '🔇';
      $('kkTon').querySelector('span').innerHTML = ton.an ? 'Sonido activado<small>Toca: quitar sonido</small>' : 'Sonido desactivado<small>Toca: poner sonido</small>';
    }
    $('kkTon').addEventListener('click', function () {
      ton.an = !ton.an; stand.ton = ton.an; speichern(); tonZeigen(); if (ton.an) { ton.ac(); ton.spiel('klick'); }
    });
    tonZeigen();
    // Tag/Nacht: Nacht ist Standard (sein Wunsch 13.12.: „lass das so“), der Knopf zeigt, was gerade gilt
    function nachtZeigen() {
      var n = stand.nacht !== false; KK.WELT.U.uNacht.value = n ? 1 : 0;
      $('kkNacht').querySelector('b').textContent = n ? '🌙' : '☀️';
      $('kkNacht').querySelector('span').innerHTML = n ? 'Vista nocturna<small>Toca: vista de día</small>' : 'Vista de día<small>Toca: vista nocturna</small>';
    }
    $('kkNacht').addEventListener('click', function () { stand.nacht = !(stand.nacht !== false); nachtZeigen(); speichern(); ton.spiel('klick'); wach(); });
    nachtZeigen();

    /* ---------- Werkstatt: mit Talern Grollo verbessern (Spiel steht still, solange sie offen ist) ---------- */
    var karten = $('kkKarten'), fensterGemalt = false;
    function verbVon(id) { return VERB.filter(function (q) { return q.id === id; })[0]; }
    function werkstattZeichen() {
      var n = VERB.filter(function (v) { return stand.taler >= verbPreis(v, stufe(v.id)); }).length;   // mit ⭐ Meister-Sternen gibt es immer etwas
      var z = $('kkWerkZ'); z.textContent = n || ''; z.style.display = n ? '' : 'none';
      $('kkWerk').classList.toggle('lockt', n > 0);
    }
    function besterKauf() {   // das Günstigste – Wucht und Fell zählen etwas mehr, weil sie am meisten bringen
      var best = null, bp = 1e18;
      VERB.forEach(function (v) { var L = stufe(v.id), p = verbPreis(v, L) * (v.id === 'kraft' || v.id === 'leben' ? 0.75 : 1); if (p < bp) { bp = p; best = v.id; } });
      return best;
    }
    function zahlText(n) { return kurz(n); }
    function werkstattZeigen() {
      var best = besterKauf();
      $('kkWerkGeld').textContent = zahlText(stand.taler);
      karten.innerHTML = VERB.map(function (v) {
        var L = stufe(v.id), meister = L >= v.max, S = L - v.max, p = verbPreis(v, L), kann = stand.taler >= p;
        var knopf = '<button class="kk-kauf' + (kann ? '' : ' fehlt') + '" data-id="' + v.id + '" title="' + (kann ? 'Por ' + zahlText(p) + ' monedas: ' + (meister ? 'compra una estrella maestra' : 'mejora') : 'Aún te faltan ' + zahlText(p - stand.taler) + ' monedas') + '"><b>🪙 ' + zahlText(p) + '</b>' + (kann ? (meister ? '⭐ Estrella' : 'Mejorar') : 'faltan ' + zahlText(p - stand.taler)) + '</button>';
        var kopf, zeile;
        if (!meister) {
          kopf = '<div class="kk-ico">' + v.ico + '</div><div class="kk-ktext"><b>' + v.name + '</b><small>' + v.was + '</small>';
          zeile = '<span class="kk-stufe">Nivel ' + L + ' de ' + v.max + ' · ' + v.zeig(L) + ' <i>→ ' + v.zeig(L + 1).replace(/^[^0-9]*/, '') + '</i></span>' +
            '<span class="kk-balken"><u style="width:' + (100 * L / v.max).toFixed(0) + '%"></u></span>';
        } else {   // ⭐ Meister: goldene Karte, eigene Wirkung, Sterne ohne Ende
          var jetzt = v.m.zeig ? v.m.zeig(S) : v.zeig(v.max, S), dann = v.m.zeig ? v.m.zeig(S + 1) : v.zeig(v.max, S + 1);
          kopf = '<div class="kk-ico">' + v.m.ico + '<i class="kk-stern">⭐</i></div><div class="kk-ktext"><b>' + v.m.name + '</b><small>' + v.ico + ' ' + v.name + ' está al máximo. ' + v.m.was + '</small>';
          zeile = '<span class="kk-stufe">⭐ ' + S + ' · ' + jetzt + ' <i>→ ' + dann.replace(/^[^0-9]*/, '') + '</i></span>';
        }
        return '<div class="kk-karte' + (kann ? ' kann' : '') + (meister ? ' meister' : '') + (v.id === best ? ' bester' : '') + '" data-karte="' + v.id + '">' +
          (v.id === best ? '<span class="kk-bester">💡 Mejor compra</span>' : '') + kopf + zeile + '</div>' + knopf + '</div>';
      }).join('');
    }
    karten.addEventListener('click', function (e) {
      var k = e.target.closest('.kk-kauf'); if (!k || !k.dataset.id) return;
      var v = verbVon(k.dataset.id), L = stufe(v.id), p = verbPreis(v, L);
      if (stand.taler < p) { ton.spiel('klick'); k.classList.remove('wackelt'); void k.offsetWidth; k.classList.add('wackelt'); return; }
      var lmVor = lebenMax();
      stand.taler -= p; stand.upg[v.id] = L + 1; speichern();
      if (v.id === 'leben') leben += lebenMax() - lmVor;   // neues Fell gibt gleich die zusätzliche Lebenskraft
      ton.spiel(L + 1 >= v.max ? 'glueck' : 'werkstatt'); werkstattZeigen(); anzeige(); werkstattZeichen();
      var neu = karten.querySelector('[data-karte="' + v.id + '"]'); if (neu) neu.classList.add('blitzt');
    });
    function fensterAuf(id) { offenesFenster = id; fensterGemalt = false; $(id).classList.add('an'); stick = null; stickEl.classList.remove('an'); tasten = {}; ton.spiel('klick'); wach(); }
    function fensterZu() { if (!offenesFenster) return; $(offenesFenster).classList.remove('an'); offenesFenster = null; wach(); }
    $('kkMehr').addEventListener('click', function () { erstesAnfassen(); fensterAuf('kkMehrFenster'); });
    $('kkMehrZu').addEventListener('click', fensterZu);
    $('kkMehrFenster').addEventListener('click', function (e) { if (e.target === this) fensterZu(); });
    $('kkLos').addEventListener('click', function () { fensterZu(); loskommen(); });
    if ($('kkStart')) $('kkStart').addEventListener('click', function () { fensterZu(); zumStart(); });
    $('kkWerk').addEventListener('click', function () { erstesAnfassen(); werkstattZeigen(); fensterAuf('kkWerkFenster'); });
    $('kkWerkZu').addEventListener('click', fensterZu);
    $('kkWerkFenster').addEventListener('click', function (e) { if (e.target === this) fensterZu(); });
    // Esc: erst ein offenes Fenster bzw. die große Karte zu – sonst (Spiele-Seite) zurück zum Startbildschirm
    addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !tastenFrei(e)) return;
      if (offenesFenster) fensterZu(); else if (karte.istGross()) karte.umschalten(); else zumStart();
    });
    werkstattZeichen();

    /* ---------- Tagesaufgaben + Tagesgeschenk (Serie: jeden Tag wiederkommen lohnt sich) ---------- */
    function heute(v) { var d = new Date(Date.now() - (v || 0) * 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function einheit() { return 2 + kraft() * 0.35; }   // so viele Taler bringt ein gleich starker Gegner etwa
    var AUFG = [
      { art: 'gegner', ico: '⚔️', text: function (z) { return 'Derrota a ' + z + ' enemigos'; }, ziel: [30, 45, 60], lohn: 25 },
      { art: 'haxe',   ico: '🍖', text: function (z) { return 'Come ' + z + ' muslos o nabos'; }, ziel: [20, 30, 40], lohn: 20 },
      { art: 'kombo',  ico: '🔥', text: function (z) { return 'Logra un combo de ' + z; }, ziel: [20, 30, 45], lohn: 20, hoechst: true },
      { art: 'raserei', ico: '😤', text: function (z) { return 'Entra ' + z + '× en frenesí'; }, ziel: [2, 3, 4], lohn: 20 },
      { art: 'wirbel', ico: '🌀', text: function (z) { return 'Gira ' + z + '×'; }, ziel: [5, 8, 10], lohn: 15 },
      { art: 'truhe',  ico: '🧰', text: function (z) { return 'Abre ' + z + (z > 1 ? ' cofres del tesoro' : ' cofre del tesoro'); }, ziel: [1, 2, 3], lohn: 25 },
      { art: 'boss',   ico: '👑', text: function () { return 'Derrota a un jefe'; }, ziel: [1, 1, 1], lohn: 35 },
      { art: 'trank',  ico: '🧪', text: function (z) { return 'Bebe ' + z + (z > 1 ? ' pociones mágicas' : ' poción mágica'); }, ziel: [1, 2, 2], lohn: 20 },
      { art: 'sauber', ico: '🧹', text: function () { return 'Limpia una isla'; }, ziel: [1, 1, 1], lohn: 45 },
      { art: 'klopf', ico: '⛏️', text: function (z) { return 'Rompe ' + z + ' rocas, calabazas, bloques de hielo o cristales'; }, ziel: [6, 10, 14], lohn: 20 }
    ];
    function aufgabeVon(art) { return AUFG.filter(function (a) { return a.art === art; })[0]; }
    function tagNeu() {
      var t = stand.tag || {}, h = heute();
      if (t.datum === h) return false;
      var pool = AUFG.slice(), wahl = [];
      if (!stand.stierBesiegt) pool = pool.filter(function (a) { return a.art !== 'boss' && a.art !== 'sauber'; });   // erst wenn man einen Endgegner schaffen kann (Säubern gibt es erst mit offenem Steg)
      while (wahl.length < 3 && pool.length) wahl.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      var stufe = Math.min(2, Math.floor(kraft() / 60));
      var serie = t.geschenk === heute(1) ? Math.min(99, (t.serie || 0) + 1) : 1;
      stand.tag = { datum: h, serie: t.serie || 0, geschenk: t.geschenk, bonus: false,
        aufgaben: wahl.map(function (a) { return { art: a.art, ziel: a.ziel[stufe], ist: 0, lohn: Math.round(a.lohn * einheit() * (1 + stufe * 0.3)), fertig: false }; }) };
      stand.tag.neuSerie = serie;
      speichern(); return true;
    }
    function tagesGeschenk() {   // einmal am Tag, beim ersten Start: Serie zählt hoch, wer einen Tag auslässt, fängt bei 1 an
      var t = stand.tag; if (!t || t.geschenk === heute()) return;
      t.serie = t.neuSerie || 1; t.geschenk = heute(); delete t.neuSerie;
      var plus = Math.round(einheit() * (8 + 6 * Math.min(7, t.serie)));
      stand.taler += plus; speichern(); anzeige();
      return { plus: plus, serie: t.serie };
    }
    function tagZaehlen(art, n) {
      var t = stand.tag; if (!t || !t.aufgaben) return;
      t.aufgaben.forEach(function (a) {
        if (a.art !== art || a.ist >= a.ziel) return;
        var A = aufgabeVon(art); a.ist = A.hoechst ? Math.max(a.ist, n) : a.ist + n;
        if (a.ist >= a.ziel) { a.ist = a.ziel; ton.spiel('geschenk'); hinweisKurz('📜 Tarea cumplida: ' + A.text(a.ziel) + ' – ¡recógela en «Tareas»!'); }
      });
      speichern(); aufgabenZeichen();
    }
    var hinweisKurzT = 0;
    function hinweisKurz(text) { hinweis(text); hinweisKurzT = 3.5; }
    function aufgabenZeichen() {
      var t = stand.tag, n = 0;
      if (t && t.aufgaben) { t.aufgaben.forEach(function (a) { if (a.ist >= a.ziel && !a.fertig) n++; }); if (!t.bonus && t.aufgaben.every(function (a) { return a.fertig; })) n++; }
      var z = $('kkAufgZ'); z.textContent = n || ''; z.style.display = n ? '' : 'none';
      $('kkAufg').classList.toggle('lockt', n > 0);
    }
    function aufgabenMalen() {
      var t = stand.tag;
      $('kkSerie').innerHTML = '🔥 <b>' + (t.serie || 1) + '</b> ' + ((t.serie || 1) === 1 ? 'día' : 'días seguidos');
      var alle = t.aufgaben.every(function (a) { return a.fertig; });
      var h = t.aufgaben.map(function (a, i) {
        var A = aufgabeVon(a.art), kann = a.ist >= a.ziel && !a.fertig;
        var knopf = a.fertig ? '<button class="kk-kauf" disabled><b>✅</b>Hecho</button>'
          : '<button class="kk-kauf' + (kann ? '' : ' fehlt') + '" data-nr="' + i + '"><b>🪙 ' + zahlText(a.lohn) + '</b>' + (kann ? 'Recoger' : 'faltan ' + (a.ziel - a.ist)) + '</button>';
        return '<div class="kk-karte' + (kann ? ' kann bester' : '') + (a.fertig ? ' voll' : '') + '"><div class="kk-ico">' + A.ico + '</div>' +
          '<div class="kk-ktext"><b>' + A.text(a.ziel) + '</b><span class="kk-stufe">' + Math.min(a.ist, a.ziel) + ' de ' + a.ziel + '</span>' +
          '<span class="kk-balken"><u style="width:' + (100 * Math.min(1, a.ist / a.ziel)).toFixed(0) + '%"></u></span></div>' + knopf + '</div>';
      });
      var bl = Math.round(einheit() * 60);
      h.push('<div class="kk-karte' + (alle && !t.bonus ? ' kann bester' : '') + (t.bonus ? ' voll' : '') + '"><div class="kk-ico">🧰</div>' +
        '<div class="kk-ktext"><b>Cofre extra</b><small>Por las tres tareas de hoy</small></div>' +
        (t.bonus ? '<button class="kk-kauf" disabled><b>✅</b>Hecho</button>' : '<button class="kk-kauf' + (alle ? '' : ' fehlt') + '" data-nr="bonus"><b>🪙 ' + zahlText(bl) + '</b>' + (alle ? 'Abrir' : 'primero las 3') + '</button>') + '</div>');
      $('kkAufgKarten').innerHTML = h.join('');
    }
    $('kkAufgKarten').addEventListener('click', function (e) {
      var k = e.target.closest('.kk-kauf'); if (!k || !k.dataset.nr) return;
      var t = stand.tag, plus = 0;
      if (k.dataset.nr === 'bonus') {
        if (t.bonus || !t.aufgaben.every(function (a) { return a.fertig; })) { k.classList.remove('wackelt'); void k.offsetWidth; k.classList.add('wackelt'); ton.spiel('klick'); return; }
        t.bonus = true; plus = Math.round(einheit() * 60); ton.spiel('truhe');
      } else {
        var a = t.aufgaben[+k.dataset.nr];
        if (a.fertig || a.ist < a.ziel) { k.classList.remove('wackelt'); void k.offsetWidth; k.classList.add('wackelt'); ton.spiel('klick'); return; }
        a.fertig = true; plus = a.lohn; ton.spiel('werkstatt');
      }
      stand.taler += plus; speichern(); anzeige(); aufgabenMalen(); aufgabenZeichen(); werkstattZeichen();
      for (var mz = 0; mz < 4; mz++) setTimeout(function () { ton.spiel('muenze'); }, 250 + mz * 100);
      konfetti.spruehen(kopfPos(), 50, { farben: KONFETTI, tempo: 2.2, hoch: 3.4, schwer: 3, dauer: 2.2, gr: 0.09, flatter: 0.8 });
    });
    $('kkAufg').addEventListener('click', function () { erstesAnfassen(); tagNeu(); aufgabenMalen(); fensterAuf('kkAufgFenster'); });
    $('kkAufgZu').addEventListener('click', fensterZu);
    $('kkAufgFenster').addEventListener('click', function (e) { if (e.target === this) fensterZu(); });

    /* ---------- Karte: klein oben rechts (Umgebung), angetippt groß (alle Inseln) ---------- */
    var karte = (function () {
      var kbox = $('kkKarte'), cv = $('kkKarteBild'), cx = cv.getContext('2d'), gross = false, tickT = 0, auswahl = null, letzt = null, namenOrte = [];
      var B = { x0: 1e9, z0: 1e9, x1: -1e9, z1: -1e9 };
      welt.inseln.forEach(function (i) { B.x0 = Math.min(B.x0, i.x0); B.z0 = Math.min(B.z0, i.z0); B.x1 = Math.max(B.x1, i.x0 + i.groesse); B.z1 = Math.max(B.z1, i.z0 + i.groesse); });
      B.x0 += 1; B.x1 -= 1; B.z0 += 1; B.z1 += 1.5;   // unten etwas mehr Wasser: Name und Stufe der untersten Insel stehen unter ihr und dürfen nicht unter der Legende verschwinden
      var PPM = Math.min(12, 2400 / Math.max(B.x1 - B.x0, B.z1 - B.z0)), bg = document.createElement('canvas'); bg.width = Math.round((B.x1 - B.x0) * PPM); bg.height = Math.round((B.z1 - B.z0) * PPM);   // bei vielen Inseln etwas gröber (Speicher am Handy)
      var g = bg.getContext('2d');
      function bx(x) { return (x - B.x0) * PPM; } function bz(z) { return (z - B.z0) * PPM; }
      var EMOJI = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
      (function hintergrund() {   // einmal malen: Wasser, Inseln aus dem echten Bodenbild, Bäume, Steg, Brücke, Gatter, Suhle
        var wg = g.createLinearGradient(0, 0, 0, bg.height); wg.addColorStop(0, '#3592a8'); wg.addColorStop(1, '#246f84'); g.fillStyle = wg; g.fillRect(0, 0, bg.width, bg.height);
        g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 1.5;
        for (var i = 0; i < 110; i++) { var wx = (i * 137.5) % bg.width, wy = (i * 71.3 + (i % 7) * 13) % bg.height; g.beginPath(); g.arc(wx, wy, 6, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
        welt.inseln.forEach(function (ins) {
          var pfad = new Path2D();
          for (var k = 0; k <= 120; k++) { var a = k / 120 * Math.PI * 2, R = ins.randR(a) + 0.4, X = bx(ins.mx + Math.cos(a) * R), Z = bz(ins.mz + Math.sin(a) * R); if (k) pfad.lineTo(X, Z); else pfad.moveTo(X, Z); }
          g.save(); g.translate(2, 4); g.fillStyle = 'rgba(0,25,35,0.35)'; g.fill(pfad); g.restore();
          g.save(); g.clip(pfad); g.drawImage(ins.bild, bx(ins.x0), bz(ins.z0), ins.groesse * PPM, ins.groesse * PPM);
          ins.baeume.forEach(function (b) {
            // Bäume gedämpft (dunkler, halb durchsichtig), damit sie nie mit den bunten Gegner-Punkten verwechselt werden
            var X = bx(b[0]), Z = bz(b[1]), R = b[2] * 0.62 * PPM;
            g.beginPath(); g.arc(X + 2, Z + 3, R, 0, 7); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fill();
            g.globalAlpha = 0.55; g.beginPath(); g.arc(X, Z, R, 0, 7); g.fillStyle = ins.farbeBaum; g.fill();
            g.fillStyle = 'rgba(30,20,8,0.45)'; g.fill(); g.globalAlpha = 1;
            g.beginPath(); g.arc(X - R * 0.3, Z - R * 0.3, R * 0.4, 0, 7); g.fillStyle = 'rgba(255,240,200,0.12)'; g.fill();
          });
          g.restore();
          g.lineWidth = 3; g.strokeStyle = 'rgba(250,236,190,0.9)'; g.stroke(pfad);
          ins.kartenPfad = pfad;
        });
        welt.inseln.forEach(function (ins) {   // Steg und Brücke obendrauf (über Wasser und Ufer beider Inseln)
          ins.linien.forEach(function (l) {
            if (l.art !== 'steg' && l.art !== 'bruecke') return;
            var a = l.punkte[0], b = l.punkte[1], quer = l.art === 'steg' ? 1.6 : 1.9;
            g.lineCap = 'butt'; g.strokeStyle = '#4e3218'; g.lineWidth = (quer + 0.3) * PPM; g.beginPath(); g.moveTo(bx(a[0]), bz(a[1])); g.lineTo(bx(b[0]), bz(b[1])); g.stroke();
            g.strokeStyle = '#c99d66'; g.lineWidth = quer * PPM; g.stroke();
            var len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / 0.5);
            g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 1;
            for (var j = 1; j < n; j++) { var t = j / n, mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t, qx = -(b[1] - a[1]) / len * quer / 2, qz = (b[0] - a[0]) / len * quer / 2;
              g.beginPath(); g.moveTo(bx(mx - qx), bz(mz - qz)); g.lineTo(bx(mx + qx), bz(mz + qz)); g.stroke(); }
          });
          ins.orte.forEach(function (o) {
            if (o.r) { g.beginPath(); g.arc(bx(o.x), bz(o.z), o.r * PPM, 0, 7); g.lineWidth = o.art === 'suhle' || o.art === 'hoehle' || o.art === 'ruine' || o.art === 'kessel' || o.art === 'lichtung' || o.art === 'riff' ? 5 : 3; g.strokeStyle = o.art === 'suhle' ? '#5a3a1e' : o.art === 'hoehle' ? '#8fd0ea' : o.art === 'ruine' ? '#e6c48a' : o.art === 'kessel' ? '#ff7a2a' : o.art === 'lichtung' ? '#9ad04e' : o.art === 'riff' ? '#ff8a7a' : '#8a6a44'; g.stroke(); }
          });
        });
      })();
      function malen() {
        var w = kbox.clientWidth, h = kbox.clientHeight; if (!w || !h) return;
        var dpr = Math.min(2, devicePixelRatio || 1);
        if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var s, ox, oz, unten = gross ? $('kkKarteText').offsetHeight + 8 : 0;
        if (gross) { s = Math.min(w / (B.x1 - B.x0), (h - unten) / (B.z1 - B.z0)); ox = (w - (B.x1 - B.x0) * s) / 2 - B.x0 * s; oz = (h - unten - (B.z1 - B.z0) * s) / 2 - B.z0 * s; }
        else { s = w / 26; ox = w / 2 - hp.x * s; oz = h / 2 - hp.z * s; }
        function X(x) { return ox + x * s; } function Z(z) { return oz + z * s; }
        cx.fillStyle = '#246f84'; cx.fillRect(0, 0, w, h);
        cx.imageSmoothingEnabled = true; cx.drawImage(bg, X(B.x0), Z(B.z0), (B.x1 - B.x0) * s, (B.z1 - B.z0) * s);
        // Schriften auf der großen Karte dürfen sich nicht überdecken: jede belegt ein Kästchen, die nächste weicht aus
        var belegt = [];
        function platzFrei(x0, y0, x1, y1) { return !belegt.some(function (b) { return x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]; }); }
        function inBreite(x, tw) { return Math.max(tw / 2 + 4, Math.min(w - tw / 2 - 4, x)); }
        // noch gesperrte Insel: grau mit Schloss (Bonus-Inseln nur das Schloss – ihr Steg zeigt, zu welcher Insel sie gehören)
        welt.inseln.forEach(function (ins) {
          if (ins.offen) return;
          cx.save(); cx.translate(X(B.x0), Z(B.z0)); cx.scale(s / PPM, s / PPM); cx.fillStyle = 'rgba(40,40,48,0.62)'; cx.fill(ins.kartenPfad); cx.restore();
          cx.font = (gross ? (ins.bonus ? 22 : 30) : 24) + 'px ' + EMOJI; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('🔒', X(ins.mx), Z(ins.mz));
          if (gross && !ins.bonus) { cx.font = '800 12px "Segoe UI", sans-serif'; cx.lineWidth = 3; cx.strokeStyle = 'rgba(0,0,0,0.7)'; cx.fillStyle = '#fff';
            var vb = BOSS_VON[ins.nr - 1], gt = 'Vence ' + (vb ? vb.texte.den.replace(/<\/?b>/g, '') : 'al jefe') + ' antes';
            var gw = cx.measureText(gt).width, gx = inBreite(X(ins.mx), gw), gz = Z(ins.mz) + 26;
            cx.strokeText(gt, gx, gz); cx.fillText(gt, gx, gz); belegt.push([gx - gw / 2, gz - 8, gx + gw / 2, gz + 8]); }
        });
        // große Karte: Rand jeder offenen Insel in ihrer Ampel-Farbe, die angetippte Insel leuchtet hell
        if (gross) welt.inseln.forEach(function (ins) {
          if (!ins.offen || ins.bonus) { if (ins.offen && auswahl === ins.nr) markieren(ins, '#fff7d0'); return; }
          markieren(ins, inselRuht(ins.nr) ? '#9fc8e8' : AMPEL[inselAmpel(ins.nr)].farbe);
          if (auswahl === ins.nr) markieren(ins, '#fff7d0', true);
        });
        function markieren(ins, farbe, dick) {
          cx.save(); cx.translate(X(B.x0), Z(B.z0)); cx.scale(s / PPM, s / PPM);
          if (dick) { cx.fillStyle = 'rgba(255,247,208,0.22)'; cx.fill(ins.kartenPfad); }
          cx.lineJoin = 'round'; cx.lineWidth = (dick ? 7 : 5) * PPM / s; cx.strokeStyle = 'rgba(20,12,4,0.75)'; cx.stroke(ins.kartenPfad);
          cx.lineWidth = (dick ? 4.5 : 3) * PPM / s; cx.strokeStyle = farbe; cx.stroke(ins.kartenPfad); cx.restore();
        }
        letzt = { ox: ox, oz: oz, s: s };
        // Heil-Orte
        cx.textAlign = 'center'; cx.textBaseline = 'middle';
        welt.heilOrte.forEach(function (o) { cx.font = (gross ? 15 : 17) + 'px ' + EMOJI; cx.fillText('💧', X(o.x), Z(o.z)); });
        // Wahrzeichen (Windmühle, Hochsitz): helfen beim Zurechtfinden
        (welt.wahrzeichen || []).forEach(function (o) {
          var wx = X(o.x), wz = Z(o.z), r = gross ? 6 : 7;
          if (o.art === 'muehle') {   // kleine gezeichnete Mühle: Steinturm von oben + vier helle Flügel
            cx.save(); cx.translate(wx, wz); cx.rotate(0.35);
            cx.lineCap = 'round'; cx.strokeStyle = '#3a220e'; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(-r * 1.9, 0); cx.lineTo(r * 1.9, 0); cx.moveTo(0, -r * 1.9); cx.lineTo(0, r * 1.9); cx.stroke();
            cx.strokeStyle = '#f4e8c8'; cx.lineWidth = 3; cx.stroke(); cx.restore();
            cx.beginPath(); cx.arc(wx, wz, r * 0.8, 0, 7); cx.fillStyle = '#8a3a24'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#2c1a0c'; cx.stroke();
          } else if (o.art === 'hochsitz') {   // Hochsitz: kleines Holzhäuschen
            cx.fillStyle = '#6a4222'; cx.strokeStyle = '#2c1a0c'; cx.lineWidth = 1.5; cx.fillRect(wx - r, wz - r * 0.6, r * 2, r * 1.5); cx.strokeRect(wx - r, wz - r * 0.6, r * 2, r * 1.5);
            cx.beginPath(); cx.moveTo(wx - r * 1.3, wz - r * 0.5); cx.lineTo(wx, wz - r * 1.5); cx.lineTo(wx + r * 1.3, wz - r * 0.5); cx.closePath(); cx.fillStyle = '#3a5a22'; cx.fill(); cx.stroke();
          } else if (o.art === 'huette') {   // Berghütte: Blockhaus mit Schneedach und gelbem Fenster
            cx.fillStyle = '#5a3418'; cx.strokeStyle = '#24140a'; cx.lineWidth = 1.5; cx.fillRect(wx - r, wz - r * 0.5, r * 2, r * 1.4); cx.strokeRect(wx - r, wz - r * 0.5, r * 2, r * 1.4);
            cx.fillStyle = '#ffc04a'; cx.fillRect(wx + r * 0.2, wz - r * 0.1, r * 0.55, r * 0.5);
            cx.beginPath(); cx.moveTo(wx - r * 1.4, wz - r * 0.4); cx.lineTo(wx, wz - r * 1.5); cx.lineTo(wx + r * 1.4, wz - r * 0.4); cx.closePath(); cx.fillStyle = '#f2f6fb'; cx.fill(); cx.stroke();
          } else if (o.art === 'gipfel') {   // Berg mit Schneekappe
            var R2 = r * 1.9;
            cx.beginPath(); cx.moveTo(wx - R2, wz + R2 * 0.6); cx.lineTo(wx, wz - R2 * 0.9); cx.lineTo(wx + R2, wz + R2 * 0.6); cx.closePath(); cx.fillStyle = '#6a6e78'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#24262c'; cx.stroke();
            cx.beginPath(); cx.moveTo(wx - R2 * 0.42, wz - R2 * 0.1); cx.lineTo(wx, wz - R2 * 0.9); cx.lineTo(wx + R2 * 0.42, wz - R2 * 0.1); cx.lineTo(wx + R2 * 0.15, wz + R2 * 0.05); cx.lineTo(wx - R2 * 0.1, wz - R2 * 0.12); cx.closePath(); cx.fillStyle = '#f4f8fc'; cx.fill();
          } else if (o.art === 'zelt') {   // Wüstenzelt: dunkles Dach mit hellem Streifen
            cx.beginPath(); cx.moveTo(wx - r * 1.4, wz + r * 0.7); cx.lineTo(wx - r * 0.9, wz - r * 0.6); cx.lineTo(wx + r * 0.9, wz - r * 0.6); cx.lineTo(wx + r * 1.4, wz + r * 0.7); cx.closePath();
            cx.fillStyle = '#3a2416'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#140a04'; cx.stroke();
            cx.fillStyle = '#c8a070'; cx.fillRect(wx - r * 1.1, wz - r * 0.05, r * 2.2, r * 0.3);
          } else if (o.art === 'pyramide') {   // Stufenpyramide von oben: drei helle Stufen-Quadrate
            var R3 = r * 1.9;
            [[1, '#b0864e'], [0.66, '#c89a5e'], [0.34, '#dcb478']].forEach(function (q) { cx.fillStyle = q[1]; cx.fillRect(wx - R3 * q[0], wz - R3 * q[0], R3 * 2 * q[0], R3 * 2 * q[0]); });
            cx.lineWidth = 1.5; cx.strokeStyle = '#4a3018'; cx.strokeRect(wx - R3, wz - R3, R3 * 2, R3 * 2);
          } else if (o.art === 'vulkan') {   // Feuerberg: dunkler Kegel mit glühendem Krater und Lavastrom
            var R4 = r * 2.1;
            cx.beginPath(); cx.moveTo(wx - R4, wz + R4 * 0.6); cx.lineTo(wx - R4 * 0.28, wz - R4 * 0.7); cx.lineTo(wx + R4 * 0.28, wz - R4 * 0.7); cx.lineTo(wx + R4, wz + R4 * 0.6); cx.closePath();
            cx.fillStyle = '#3a302c'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#140c08'; cx.stroke();
            cx.beginPath(); cx.ellipse(wx, wz - R4 * 0.7, R4 * 0.3, R4 * 0.12, 0, 0, 7); cx.fillStyle = '#ff6a1a'; cx.fill();
            cx.strokeStyle = '#ff8a2a'; cx.lineWidth = 2.5; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(wx + R4 * 0.08, wz - R4 * 0.62); cx.quadraticCurveTo(wx + R4 * 0.3, wz, wx + R4 * 0.55, wz + R4 * 0.45); cx.stroke();
          } else if (o.art === 'schmiede') {   // Schmiede: Steinhaus mit Schieferdach, Glut in der Esse
            cx.fillStyle = '#5a524c'; cx.strokeStyle = '#1e1814'; cx.lineWidth = 1.5; cx.fillRect(wx - r, wz - r * 0.5, r * 2, r * 1.4); cx.strokeRect(wx - r, wz - r * 0.5, r * 2, r * 1.4);
            cx.fillStyle = '#ff7a20'; cx.fillRect(wx - r * 0.6, wz + r * 0.1, r * 0.6, r * 0.45);
            cx.beginPath(); cx.moveTo(wx - r * 1.35, wz - r * 0.4); cx.lineTo(wx, wz - r * 1.4); cx.lineTo(wx + r * 1.35, wz - r * 0.4); cx.closePath(); cx.fillStyle = '#2c2e34'; cx.fill(); cx.stroke();
          } else if (o.art === 'stelzenhuette') {   // Hexenhütte: Pfähle im Wasser, dunkle Bretter, spitzes Schilfdach, grünes Fenster
            cx.strokeStyle = '#2a1a0c'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(wx - r * 0.8, wz + r * 0.9); cx.lineTo(wx - r * 0.8, wz + r * 1.5); cx.moveTo(wx + r * 0.8, wz + r * 0.9); cx.lineTo(wx + r * 0.8, wz + r * 1.5); cx.stroke();
            cx.fillStyle = '#3a2614'; cx.strokeStyle = '#140c04'; cx.lineWidth = 1.5; cx.fillRect(wx - r, wz - r * 0.3, r * 2, r * 1.2); cx.strokeRect(wx - r, wz - r * 0.3, r * 2, r * 1.2);
            cx.fillStyle = '#b4ff5a'; cx.fillRect(wx - r * 0.5, wz, r * 0.55, r * 0.5);
            cx.beginPath(); cx.moveTo(wx - r * 1.3, wz - r * 0.2); cx.lineTo(wx, wz - r * 1.9); cx.lineTo(wx + r * 1.3, wz - r * 0.2); cx.closePath(); cx.fillStyle = '#6a5a2a'; cx.fill(); cx.stroke();
          } else if (o.art === 'wrack') {   // Schiffswrack: schräger Rumpf von oben, Planken, abgebrochener Mast mit schwarzer Fahne
            cx.save(); cx.translate(wx, wz); cx.rotate(-0.7);
            cx.beginPath(); cx.moveTo(-r * 2.1, -r * 0.7); cx.lineTo(r * 1.2, -r * 0.75); cx.quadraticCurveTo(r * 2.4, 0, r * 1.2, r * 0.75); cx.lineTo(-r * 2.1, r * 0.7); cx.closePath();
            cx.fillStyle = '#6a4424'; cx.fill(); cx.lineWidth = 1.5; cx.strokeStyle = '#24140a'; cx.stroke();
            cx.strokeStyle = 'rgba(36,20,10,0.7)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(-r * 2, -r * 0.25); cx.lineTo(r * 1.5, -r * 0.25); cx.moveTo(-r * 2, r * 0.25); cx.lineTo(r * 1.5, r * 0.25); cx.stroke();
            cx.beginPath(); cx.arc(-r * 0.3, 0, r * 0.28, 0, 7); cx.fillStyle = '#2a1a0c'; cx.fill();
            cx.fillStyle = '#111'; cx.beginPath(); cx.moveTo(-r * 0.3, 0); cx.lineTo(-r * 0.3, -r * 1.5); cx.lineTo(r * 0.7, -r * 1.25); cx.lineTo(r * 0.25, -r * 1.05); cx.lineTo(r * 0.55, -r * 0.85); cx.lineTo(-r * 0.3, -r * 0.8); cx.closePath(); cx.fill();
            cx.restore();
          } else if (o.art === 'leuchtturm') {   // Leuchtturm: rot-weißer Turm, oben das gelbe Licht
            cx.fillStyle = '#f4f0e6'; cx.strokeStyle = '#2a1a14'; cx.lineWidth = 1.5;
            cx.beginPath(); cx.moveTo(wx - r * 0.75, wz + r * 1.3); cx.lineTo(wx - r * 0.5, wz - r * 0.9); cx.lineTo(wx + r * 0.5, wz - r * 0.9); cx.lineTo(wx + r * 0.75, wz + r * 1.3); cx.closePath(); cx.fill(); cx.stroke();
            cx.fillStyle = '#c8281c'; cx.fillRect(wx - r * 0.66, wz + r * 0.15, r * 1.32, r * 0.42); cx.fillRect(wx - r * 0.56, wz - r * 0.6, r * 1.12, r * 0.38);
            cx.beginPath(); cx.arc(wx, wz - r * 1.25, r * 0.5, 0, 7); cx.fillStyle = '#ffd84a'; cx.fill(); cx.stroke();
          } else if (o.art === 'ikon') {   // Bonus-Insel: ihr Bild (⛏️ 🎃 🧊 💎)
            cx.font = (gross ? 16 : 19) + 'px ' + EMOJI; cx.fillText(o.ikon, wx, wz);
          }
        });
        // Klopf-Dinge der Bonus-Inseln: kleine Rauten in ihrer Farbe (gold = besonders wertvoll)
        klopf.forEach(function (k) {
          if (!k.da) return;
          var x = X(k.x), z = Z(k.z), r = gross ? 3.4 : 4.4; if (x < -8 || z < -8 || x > w + 8 || z > h + 8) return;
          cx.beginPath(); cx.moveTo(x, z - r - 1); cx.lineTo(x + r, z); cx.lineTo(x, z + r + 1); cx.lineTo(x - r, z); cx.closePath();
          cx.fillStyle = k.karte; cx.fill(); cx.lineWidth = 1.3; cx.strokeStyle = 'rgba(20,12,4,0.85)'; cx.stroke();
        });
        // 🗺️ vergrabener Schatz: dickes rotes ✖ mit hellem Rand
        if (stand.schatz) {
          var sx = X(stand.schatz.x), szz = Z(stand.schatz.z), sr = gross ? 7 : 8;
          cx.lineCap = 'round';
          [['#fff3c8', 7], ['#c81e16', 4]].forEach(function (st) { cx.strokeStyle = st[0]; cx.lineWidth = st[1]; cx.beginPath(); cx.moveTo(sx - sr, szz - sr); cx.lineTo(sx + sr, szz + sr); cx.moveTo(sx + sr, szz - sr); cx.lineTo(sx - sr, szz + sr); cx.stroke(); });
        }
        // Inselnamen (nur groß)
        function namenMalen() {   // erst nach den Gegner-Punkten: Schrift liegt immer obenauf
        var lohnt = gross ? lohntInsel() : null; namenOrte = [];
        if (gross) welt.inseln.forEach(function (ins) {
          // zweite Zeile unter dem Namen offener Hauptinseln: Stufe + Lage (+ ⭐, wo es sich gerade am meisten lohnt)
          var zeile2 = ins.offen && !ins.bonus ? 'Nivel ' + (inselStufe(ins.nr) + 1) + (saeubernAn() ? ' ' + lage(ins.nr).ikon : '') + (lohnt === ins.nr && offeneInseln().length > 1 ? ' ⭐' : '') : '';
          cx.font = '800 12px "Segoe UI", ' + EMOJI; var tw2 = zeile2 ? cx.measureText(zeile2).width + 16 : 0;
          cx.font = ins.bonus ? '800 12px "Segoe UI", ' + EMOJI : '900 ' + (w < 520 ? 13 : 14) + 'px "Segoe UI", sans-serif'; cx.lineWidth = 4; cx.strokeStyle = 'rgba(30,18,6,0.85)'; cx.fillStyle = ins.bonus ? '#ffe9a8' : '#fff3c8';
          var nt = (ins.bonus ? ins.ikon : ins.nr) + ' · ' + ins.name, tw = Math.max(cx.measureText(nt).width, tw2), tx = null, tz = null, hu = zeile2 ? 22 : 8;
          // oben über der Insel – ist da schon Schrift, dann etwas zur Seite, unten drunter oder ein Stück höher
          var oben = Z(ins.mz - ins.randR(-Math.PI / 2) - 0.2), drunter = Z(ins.mz + ins.randR(Math.PI / 2) + 0.2) + 6;
          [oben, drunter, oben - 15].some(function (k) {
            k = Math.max(12, Math.min(h - unten - hu - 4, k));   // auch die Stufen-Zeile muss über der Legende bleiben
            return [0, 0.4, -0.4, 0.75, -0.75].some(function (v) {
              var x = inBreite(X(ins.mx) + v * tw, tw);
              if (platzFrei(x - tw / 2, k - 8, x + tw / 2, k + hu)) { tx = x; tz = k; return true; }
              return false;
            });
          });
          if (tz === null) { tx = inBreite(X(ins.mx), tw); tz = Math.max(12, oben); }
          belegt.push([tx - tw / 2, tz - 8, tx + tw / 2, tz + hu]); namenOrte.push([tx - tw / 2 - 4, tz - 11, tx + tw / 2 + 4, tz + hu + 3, ins]);
          if (auswahl === ins.nr) cx.fillStyle = '#ffe36a';
          cx.strokeText(nt, tx, tz); cx.fillText(nt, tx, tz);
          if (zeile2) {   // dunkles Schildchen mit Ampel-Punkt
            var aF = inselRuht(ins.nr) ? '#9fc8e8' : AMPEL[inselAmpel(ins.nr)].farbe, y2 = tz + 15;
            cx.font = '800 12px "Segoe UI", ' + EMOJI; var w2 = cx.measureText(zeile2).width + 16;
            cx.fillStyle = 'rgba(30,18,6,0.72)'; cx.beginPath(); cx.roundRect ? cx.roundRect(tx - w2 / 2 - 2, y2 - 8, w2 + 4, 16, 8) : cx.rect(tx - w2 / 2 - 2, y2 - 8, w2 + 4, 16); cx.fill();
            cx.beginPath(); cx.arc(tx - w2 / 2 + 6, y2, 4.2, 0, 7); cx.fillStyle = aF; cx.fill(); cx.lineWidth = 1.2; cx.strokeStyle = 'rgba(0,0,0,0.6)'; cx.stroke();
            cx.fillStyle = '#fff3c8'; cx.textAlign = 'left'; cx.fillText(zeile2, tx - w2 / 2 + 13, y2 + 0.5); cx.textAlign = 'center';
          }
          if (ins.offen && inselRuht(ins.nr)) {   // gesäuberte Insel: Ruhe-Zeit mitten drauf
            var rt = '😴 Calma: ' + ruheMinuten(ins.nr) + ' min';
            cx.font = '800 13px "Segoe UI", ' + EMOJI; cx.lineWidth = 4; cx.strokeStyle = 'rgba(30,18,6,0.85)'; cx.fillStyle = '#d8f0ff';
            cx.strokeText(rt, X(ins.mx), Z(ins.mz)); cx.fillText(rt, X(ins.mx), Z(ins.mz));
          }
        });
        }
        // Gegner: Punkte in der Farbe ihres Schilds; Endgegner mit Bild, besiegte Endgegner blass an ihrem Platz
        var kr = kraft();
        gegner.forEach(function (gg) {
          var p = gg.gruppe.position, x = X(p.x), z = Z(p.z);
          if (gg.boss) {
            var ax = X(gg.arena.x), az = Z(gg.arena.z);
            if (!gg.lebt()) { cx.globalAlpha = 0.45; cx.font = (gross ? 17 : 20) + 'px ' + EMOJI; cx.fillText(gg.texte.ikon, ax, az); cx.globalAlpha = 1; return; }
            var bf = kr >= gg.staerke ? '#59d63a' : (kr >= gg.staerke * 0.65 ? '#ffc533' : '#ff5238');
            cx.beginPath(); cx.arc(x, z, gross ? 12 : 14, 0, 7); cx.fillStyle = '#fff6dc'; cx.fill(); cx.lineWidth = 3.5; cx.strokeStyle = bf; cx.stroke();
            cx.beginPath(); cx.arc(x, z, (gross ? 12 : 14) + 2.5, 0, 7); cx.lineWidth = 1.5; cx.strokeStyle = 'rgba(20,12,4,0.8)'; cx.stroke();
            cx.font = (gross ? 15 : 17) + 'px ' + EMOJI; cx.fillText(gg.texte.ikon, x, z + 1);
            return;
          }
          if (gg.gold && gg.lebt()) {   // Glücks-Wicht: goldener Stern mit dunklem Rand (am Kartenrand festgehalten, damit man die Richtung sieht)
            var sx = Math.max(12, Math.min(w - 12, x)), sy = Math.max(12, Math.min(h - 12, z)), sr = gross ? 9 : 11;
            cx.beginPath();
            for (var si = 0; si < 10; si++) { var sa = -Math.PI / 2 + si * Math.PI / 5, rr2 = si % 2 ? sr * 0.45 : sr; cx.lineTo(sx + Math.cos(sa) * rr2, sy + Math.sin(sa) * rr2); }
            cx.closePath(); cx.fillStyle = '#ffd23c'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#6a3a00'; cx.stroke();
            return;
          }
          if (!gg.lebt() || gg.erscheinT < 0.5 || x < -8 || z < -8 || x > w + 8 || z > h + 8) return;
          var f = kr >= gg.staerke ? '#59d63a' : (kr >= gg.staerke * 0.65 ? '#ffc533' : '#ff5238'), rp = gross ? 4.2 : 5.2;
          cx.beginPath(); cx.arc(x, z, rp + 1.6, 0, 7); cx.fillStyle = 'rgba(20,12,4,0.85)'; cx.fill();
          cx.beginPath(); cx.arc(x, z, rp, 0, 7); cx.fillStyle = '#fff'; cx.fill();
          cx.beginPath(); cx.arc(x, z, rp - 1.5, 0, 7); cx.fillStyle = f; cx.fill();
        });
        namenMalen();
        // Grollo: goldener Pfeil in Blickrichtung
        var yaw = held.gruppe.rotation.y, L = gross ? 11 : 11;
        cx.beginPath(); cx.arc(X(hp.x), Z(hp.z), L + 3, 0, 7); cx.fillStyle = 'rgba(255,250,220,0.55)'; cx.fill();
        cx.save(); cx.translate(X(hp.x), Z(hp.z)); cx.rotate(Math.atan2(Math.cos(yaw), Math.sin(yaw)));
        cx.beginPath(); cx.moveTo(L, 0); cx.lineTo(-L * 0.65, L * 0.62); cx.lineTo(-L * 0.3, 0); cx.lineTo(-L * 0.65, -L * 0.62); cx.closePath();
        cx.fillStyle = '#ffd23c'; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#3a2208'; cx.stroke(); cx.restore();
      }
      var LEGENDE = '<i>🟢</i> fácil <i>🟡</i> difícil <i>🔴</i> demasiado fuerte <i>⭐</i> vale la pena <i>💧</i> curar<br><b>Toca una isla = viajar allí</b> · Toca el agua = cerrar mapa';
      function textSetzen() {
        var t = $('kkKarteText');
        if (!gross) { t.innerHTML = '⤢ Mapa'; t.classList.remove('reise'); return; }
        if (auswahl === null) { t.innerHTML = LEGENDE; t.classList.remove('reise'); return; }
        var ins = inselInfo(auswahl), hier = welt.inselBei(hp.x, hp.z) === auswahl;
        t.innerHTML = '🧭 <b>' + (hier ? 'Volver al pozo' : 'Viajar: ' + ins.name) + '</b> – toca aquí' + (auswahl < 100 ? '<br><small>' + inselKurz(auswahl) + '</small>' : '');
        t.classList.add('reise');
      }
      function inselInfo(n) { for (var i = 0; i < welt.inseln.length; i++) if (welt.inseln[i].nr === n) return welt.inseln[i]; return null; }
      function umschalten(an) {
        gross = an === undefined ? !gross : an; kbox.classList.toggle('gross', gross); auswahl = null;
        textSetzen();
        ton.spiel('klick'); malen(); setTimeout(malen, 140); setTimeout(malen, 300);
      }
      /* 🧭 Reisen (sein Wunsch 13.12.: „doof, wenn man über eine erledigte Insel läuft, die wieder wach ist“): auf der großen
         Karte eine offene Insel antippen → unten erscheint „Hinreisen“ → antippen, Grollo steht an ihrem Brunnen. */
      function inselUnter(e) {
        var r0 = cv.getBoundingClientRect(), px = e.clientX - r0.left, py = e.clientY - r0.top, i;
        for (i = 0; i < namenOrte.length; i++) { var q = namenOrte[i]; if (px >= q[0] && px <= q[2] && py >= q[1] && py <= q[3]) return q[4]; }
        if (!letzt) return null;
        var wx = (px - letzt.ox) / letzt.s, wz = (py - letzt.oz) / letzt.s;
        for (i = 0; i < welt.inseln.length; i++) { var ins = welt.inseln[i], d = Math.hypot(wx - ins.mx, wz - ins.mz); if (d <= ins.randR(Math.atan2(wz - ins.mz, wx - ins.mx)) + 0.8) return ins; }
        return null;
      }
      kbox.style.setProperty('--kk-seite', ((B.z1 - B.z0) / (B.x1 - B.x0)).toFixed(3));
      kbox.addEventListener('click', function (e) {
        erstesAnfassen();
        if (!gross) { umschalten(); return; }
        if (auswahl !== null && e.target && e.target.closest && e.target.closest('#kkKarteText')) { var ziel = auswahl; umschalten(false); reisen(ziel); return; }
        var ins = e.clientX !== undefined ? inselUnter(e) : null;
        if (!ins || !ins.offen) { umschalten(false); return; }   // Wasser oder gesperrte Insel: Karte zu
        if (auswahl === ins.nr) { umschalten(false); reisen(ins.nr); return; }   // zweimal dieselbe Insel = los
        auswahl = ins.nr; ton.spiel('klick'); textSetzen(); malen();
      });
      addEventListener('keydown', function (e) { if ((e.key === 'm' || e.key === 'M') && tastenFrei(e)) umschalten(); });
      malen();
      return { tick: function (dt) { tickT -= dt; if (tickT <= 0) { tickT = 0.1; malen(); } }, umschalten: umschalten, malen: malen, istGross: function () { return gross; }, bg: bg };
    })();

    /* ---------- Akku: 60 Bilder/s nur, wenn etwas los ist ---------- */
    var aktivBis = 0, akkuT = 0;
    function wach() { aktivBis = performance.now() + 4000; }
    function akkuRuhe(t, los) {
      var fps = (t < aktivBis || los) ? 60 : 30;
      if (akkuT && t - akkuT < 1000 / fps - 4) return true;
      akkuT = t; return false;
    }

    /* ---------- Ruckel-Wächter: schafft das Gerät keine ~40 Bilder/s, Bild stufenweise leichter machen ----------
       Stufe 1: etwas weniger Bildschärfe · 2: normale Schärfe + kleinere Schattenkarte · 3: Gras lichter · 4: noch etwas weicher */
    var guete = { stufe: 0, summe: 0, n: 0, warte: 3 };
    function rueckelWaechter(abstand, volleRate) {
      if (window.__halt || document.visibilityState !== 'visible') return;
      if (guete.warte > 0) { guete.warte -= abstand; return; }
      if (!volleRate || abstand > 0.1 || guete.stufe >= 4) { guete.summe = guete.n = 0; return; }   // Stocker (Wechsel, Laden) nicht zählen
      guete.summe += abstand; guete.n++;
      if (guete.n < 90) return;
      var mittel = guete.summe / guete.n; guete.summe = guete.n = 0;
      if (mittel < 1 / 40) return;
      guete.stufe++; guete.warte = 3;
      var pr = r.getPixelRatio();
      if (guete.stufe === 1) r.setPixelRatio(Math.min(pr, 1.25));
      if (guete.stufe === 2) {
        r.setPixelRatio(Math.min(pr, 1));
        sonne.shadow.mapSize.set(1024, 1024); if (sonne.shadow.map) { sonne.shadow.map.dispose(); sonne.shadow.map = null; }
      }
      if (guete.stufe === 3) sz.traverse(function (o) { if (o.isInstancedMesh && o.count > 300) o.count = Math.floor(o.count * 0.55); });
      if (guete.stufe === 4) r.setPixelRatio(Math.min(r.getPixelRatio(), 0.8));
      groesse();
    }

    /* ---------- Akku: Gegner weit weg schlafen ----------
       Wer mehr als 12 m von Grollo weg ist (weiter als jeder Gegner sieht) und auch mit Rand nicht im Bild steht, wird nicht gerechnet:
       kein Laufen, kein Wippen, und seine Teile werden nicht jedes Bild neu ausgerichtet. Sobald er ins Bild kommt, geht es weiter.
       Nie bei Kampf, Umfallen, Erscheinen oder Rückstoß. Mit 3 Inseln schlafen so meist zwei Drittel der Gegner. */
    var kamFr = new T.Frustum(), kamPM = new T.Matrix4(), schlafK = new T.Sphere();
    function gegnerSchlaeft(g) {
      var gp = g.gruppe.position, dx = gp.x - hp.x, dz = gp.z - hp.z;
      var schlaf = (g.zustand === 'ruhe' || g.zustand === 'wandern') && g.erscheinT >= 1 && g.kv.lengthSq() < 1e-4 && dx * dx + dz * dz > 144 &&
        !kamFr.intersectsSphere(schlafK.set(gp, 3 + (g.boss ? 1.5 : 0)));
      if (schlaf) {
        if (g.gruppe.matrixWorldAutoUpdate) { g.gruppe.updateMatrixWorld(true); g.gruppe.matrixWorldAutoUpdate = false; }
        return true;
      }
      if (!g.gruppe.matrixWorldAutoUpdate) g.gruppe.matrixWorldAutoUpdate = true;
      return false;
    }

    /* ---------- Spiel-Schritt ---------- */
    var heldV = new T.Vector3(), stoss = new T.Vector3(), kettenCD = [0, 0, 0, 0], kettenPause = 0.5, faustCD = { L: 0, R: 0 }, naechsterFaust = 'R';
    var u = { held: hp, heldR: 0.5, heldLebt: true, hoehe: welt.hoehe, frei: welt.frei, andere: gegner, zeit: 0 };
    var heim = welt.traenke.clone().add(new T.Vector3(-0.9, 0, 0.5));
    var traenkeFunkelT = 0, erstBewegt = !stand.neu, zeit = 0, wiederT = 0, inselAlt = welt.inselBei(hp.x, hp.z), kettenHinweisT = 0;
    function naechsteHeilung() {
      var best = welt.heilOrte[0], bd = 1e9;
      welt.heilOrte.forEach(function (o) { var d = Math.hypot(hp.x - o.x, hp.z - o.z); if (d < bd) { bd = d; best = o; } });
      return best;
    }
    /* 🆘 Loskommen (sein Wunsch 13.12.: „wenn man irgendwo hängen bleibt“): kurz abblenden, Grollo an die Quelle der Insel
       setzen, auf der er gerade steht, Ketten mitnehmen (nie sichtbar springen lassen), wieder aufblenden. */
    var losT = -1;
    function heilOrtAuf(n) {
      var best = null, bd = 1e9;
      welt.heilOrte.forEach(function (o) { if (welt.inselBei(o.x, o.z) !== n) return; var d = Math.hypot(hp.x - o.x, hp.z - o.z); if (d < bd) { bd = d; best = o; } });
      return best || naechsteHeilung();
    }
    var losZiel = null;
    function loskommen() { if (pauseT >= 0 || losT >= 0 || zeitlupe > 0) return; losT = 0; losZiel = null; ton.spiel('klick'); wach(); }
    function reisen(n) {   // 🧭 von der großen Karte aus: wie Loskommen, nur zum Brunnen der gewählten Insel
      if (pauseT >= 0 || losT >= 0 || zeitlupe > 0) return;
      losT = 0; losZiel = n; ausr.wirbel(false); wirbelT = 0; ton.spiel('klick'); wach();
    }
    function losTick(dt) {
      if (losT < 0) return;
      losT += dt;
      $('kkDunkel').style.opacity = Math.min(1, losT < 0.45 ? losT / 0.45 : Math.max(0, 1 - (losT - 0.65) / 0.5)).toFixed(3);
      if (losT >= 0.5 && losT - dt < 0.5) {
        var reise = losZiel !== null && losZiel !== welt.inselBei(hp.x, hp.z), ho = heilOrtAuf(losZiel !== null ? losZiel : welt.inselBei(hp.x, hp.z));
        hp.set(ho.heim[0], welt.hoehe(ho.heim[0], ho.heim[1]), ho.heim[1]); held.gruppe.rotation.y = Math.PI; heldV.set(0, 0, 0); stoss.set(0, 0, 0);
        ausr.zuruecksetzen(); unverwundbar = Math.max(unverwundbar, 2.5);
        kamZiel.set(hp.x, hp.y + 0.5, hp.z - 0.9);
        if (!reise) banner('<b>' + (losZiel !== null ? '🧭' : '🆘') + ' ¡Listo!</b><small>Grollo vuelve a estar junto al pozo – ¡a seguir!</small>', 2.4);   // nach einer Reise kommt das Insel-Schild von selbst
        losZiel = null;
      }
      if (losT > 1.2) { losT = -1; $('kkDunkel').style.opacity = 0; }
    }
    var hv = new T.Vector3(), hv2 = new T.Vector3();
    var KETTEN_REIHE = [0, 2, 3, 1];

    function naechsterGegner() {
      var best = null, bd = 1e9;
      for (var i = 0; i < gegner.length; i++) {
        var g = gegner[i]; if (!g.lebt() || g.erscheinT < 1) continue;
        var d = Math.hypot(g.gruppe.position.x - hp.x, g.gruppe.position.z - hp.z) - g.radius;
        if (d < bd) { bd = d; best = g; }
      }
      for (i = 0; i < klopf.length; i++) {   // auf Bonus-Inseln: Felsen, Eis, Kürbisse … wie Gegner von selbst angreifen
        var k = klopf[i]; if (!k.da || k.wachsT < 1) continue;
        var dk = Math.hypot(k.x - hp.x, k.z - hp.z) - k.r;
        if (dk < bd) { bd = dk; best = k; }
      }
      return best ? { g: best, rand: bd } : null;
    }

    function schritt(dt) {
      zeit += dt; u.zeit = zeit; u.heldLebt = heldLebt && pauseT < 0;
      unverwundbar = Math.max(0, unverwundbar - dt);
      eingabeLesen();
      if (eingabe.lengthSq() > 0.01 && !erstBewegt) { erstBewegt = true; stand.neu = false; speichern(); hinweis(''); }
      // --- Pause (umgehauen): ausblenden, an der Tränke wieder aufwachen ---
      if (pauseT >= 0) {
        pauseT += dt; held.laufen(false);
        $('kkDunkel').style.opacity = Math.min(1, pauseT / 1.2) * (pauseT < 2.2 ? 1 : Math.max(0, 1 - (pauseT - 2.2) / 0.8));
        if (pauseT > 1.6 && pauseT - dt <= 1.6) {
          var ho = naechsteHeilung(); heim.set(ho.heim[0], 0, ho.heim[1]);   // wacht an der nächsten Tränke/Quelle auf
          hp.set(heim.x, welt.hoehe(heim.x, heim.z), heim.z); held.gruppe.rotation.y = Math.PI; heldV.set(0, 0, 0); stoss.set(0, 0, 0);
          ausr.zuruecksetzen(); leben = lebenMax(); unverwundbar = 3;
          gegner.forEach(function (g) { if (g.lebt()) { g.leben = g.lebenMax; g.gruppe.position.copy(g.heim); g.zustand = 'ruhe'; g.zT = 2; } });
        }
        if (pauseT > 3) { pauseT = -1; heldLebt = true; $('kkDunkel').style.opacity = 0; }
      }
      losTick(dt);
      // --- Bewegung ---
      komboTick(dt);
      var schlamm = pfuetzen.length && imSchlamm();   // 🟤 in der Schlammpfütze vom Eber: Grollo kommt nur langsam vorwärts
      var tempoMax = verb('lauf') * (wirbelT > 0 ? 0.55 : 1) * (raserei() ? 1.15 : 1) * (wirkt.flink > 0 ? 1.35 : 1) * (schlamm ? 0.5 : 1), lebt = heldLebt && pauseT < 0 && losT < 0;
      if (schlamm && Math.hypot(heldV.x, heldV.z) > 0.3 && Math.random() < dt * 7) ausr.effekte.splitterWerfen(new T.Vector3(hp.x, hp.y + 0.08, hp.z), 0.3, 'erde', null, 2);
      if (schlamm && schlammZahlT <= 0) { schlammZahlT = 5; zahl(new T.Vector3(hp.x, hp.y + 2.1, hp.z), '🟤 Barro – ¡lento!', 'aua'); }
      var soll = hv.set(eingabe.x, 0, eingabe.y).multiplyScalar(lebt ? tempoMax : 0);
      heldV.lerp(soll, Math.min(1, dt * 9));
      var bx = hp.x + (heldV.x + stoss.x) * dt, bz = hp.z + (heldV.z + stoss.z) * dt;
      stoss.multiplyScalar(Math.max(0, 1 - dt * 7));
      if (welt.frei(bx, bz, 0.36)) { hp.x = bx; hp.z = bz; }
      else if (welt.frei(bx, hp.z, 0.36)) { hp.x = bx; heldV.z *= 0.5; }
      else if (welt.frei(hp.x, bz, 0.36)) { hp.z = bz; heldV.x *= 0.5; }
      for (var i = 0; i < gegner.length; i++) {   // Grollo schiebt sich nicht durch Gegner
        var g = gegner[i]; if (!g.lebt() || g.hubY > 0.3) continue;   // springender Löwe fliegt über Grollo hinweg
        var ox = hp.x - g.gruppe.position.x, oz = hp.z - g.gruppe.position.z, ol = Math.hypot(ox, oz), mn = g.radius + 0.46;
        if (ol < mn && ol > 1e-4 && welt.frei(g.gruppe.position.x + ox / ol * mn, g.gruppe.position.z + oz / ol * mn, 0.3)) { hp.x = g.gruppe.position.x + ox / ol * mn; hp.z = g.gruppe.position.z + oz / ol * mn; }
      }
      hp.y += (welt.hoehe(hp.x, hp.z) - hp.y) * Math.min(1, dt * 20);
      var tempo = Math.hypot(heldV.x, heldV.z);
      held.laufen(tempo > 0.12 && lebt, 2.5 + 5.5 * tempo / 1.45);
      // --- Blickrichtung / Wirbel ---
      var ng = naechsterGegner(), yaw = held.gruppe.rotation.y;
      if (wirbelT > 0) {
        wirbelT -= dt; wDreh += (-7.2 - wDreh) * Math.min(1, dt * 1.6); yaw += wDreh * dt;
        if (wirbelT <= 0) ausr.wirbel(false);
      } else if (Math.abs(wDreh) > 0.3) { wDreh *= Math.max(0, 1 - dt * 2.4); yaw += wDreh * dt; }
      else {
        wDreh = 0; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
        var zielYaw = null;
        if (tempo > 0.25) zielYaw = Math.atan2(heldV.x, heldV.z);
        else if (ng && ng.rand < 2.4 && lebt) {
          var phi = Math.atan2(ng.g.gruppe.position.x - hp.x, ng.g.gruppe.position.z - hp.z);
          zielYaw = ng.rand < 0.9 ? phi + (naechsterFaust === 'L' ? -0.55 : 0.55) : phi;   // ganz nah: Gegner seitlich vor die schlagende Faust nehmen
        }
        if (zielYaw !== null) { var dw = Math.atan2(Math.sin(zielYaw - yaw), Math.cos(zielYaw - yaw)); yaw += Math.max(-9 * dt, Math.min(9 * dt, dw * Math.min(1, dt * 10))); }
      }
      held.gruppe.rotation.y = yaw;
      if (wirbelCD > 0) wirbelCD -= dt;
      // --- Kampf: Ketten und Fäuste von selbst ---
      for (i = 0; i < 4; i++) kettenCD[i] -= dt;
      kettenPause -= dt; faustCD.L -= dt; faustCD.R -= dt;
      if (lebt && wirbelT <= 0 && ng) {
        var gp = ng.g.gruppe.position;
        if (ng.rand < 1.45 && kettenPause <= 0) {
          held.gruppe.updateMatrixWorld(true);
          var lokal = held.gruppe.worldToLocal(hv2.copy(gp)), seite = lokal.x >= 0 ? 1 : -1, wahl = -1;
          for (var k = 0; k < 4 && wahl < 0; k++) {
            var ki = KETTEN_REIHE[k]; if (kettenCD[ki] > 0 || (ki === 1 && hakenBeute)) continue;
            var kt = ausr.ketten.filter(function (q) { return q.i === ki; })[0]; if (!kt) continue;
            var ax = held.gruppe.worldToLocal(kt.anker.getWorldPosition(hv)).x;
            if ((ax >= 0 ? 1 : -1) === seite || ng.rand < 0.7) wahl = ki;
          }
          if (wahl >= 0) {
            var zp = ng.g.ziel.p.clone(); zp.y += 0.06;
            var rf = raserei() ? 0.65 : 1;   // Raserei: Ketten schlagen deutlich öfter
            ausr.angriff(wahl, zp); kettenCD[wahl] = (KETTE_CD[ausr.ketten.filter(function (q) { return q.i === wahl; })[0].name] || 1.5) * verb('kette') * rf;
            kettenPause = 0.42 * verb('kette') * rf; ton.spiel('kette');
          }
        }
        if (ng.rand < 0.75) {
          held.gruppe.updateMatrixWorld(true);
          var lk = held.gruppe.worldToLocal(hv2.copy(gp)), fs = lk.x >= 0 ? 'L' : 'R';
          if (lk.z > 0.05 && faustCD[fs] <= 0 && held.schlagT[fs] < 0 && held.ziehT < 0 && held.trefferT < 0 && !(hakenBeute && hakenBeute.zustand === 'haken')) { held.schlag(fs); ton.spiel('zisch', { waffe: fs === 'L' ? 'klopfer' : 'hackebeil' }); faustCD[fs] = raserei() ? 0.6 : 0.8; naechsterFaust = fs === 'L' ? 'R' : 'L'; }   // nie zwei Armbewegungen übereinander
        }
      }
      // --- Beute: Haken reißt sie heran, Grollo verputzt sie ---
      beuteTick(dt, lebt);
      klopfTick(dt);
      schatzTick(dt, lebt);
      // --- Gegner ---
      var eil = {}, frei = {}, saeubAn = saeubernAn();
      for (i = 0; i < NRN.length; i++) { eil[NRN[i]] = eilTempo(NRN[i]); if (saeubAn) frei[NRN[i]] = nochFrei(NRN[i]); }   // Nachschub schneller, wenn eine Insel (fast) leer ist; nie mehr als das Ziel
      kamPM.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); kamFr.setFromProjectionMatrix(kamPM);
      for (i = 0; i < gegner.length; i++) {
        g = gegner[i];
        if (g.gold) continue;   // der Glücks-Wicht hat seine eigenen Regeln (glueckTick)
        if (g.helferVon && g.zustand === 'weg') continue;   // Helfer kommen nur, wenn ihr Endgegner sie ruft
        if (g.zustand === 'weg') {
          if (g.boss) {   // Stier kommt erst nach einer Weile zurück – stärker
            g.wegT += dt;
            if (g.wegT > (g.wegWarte || 60) && Math.hypot(hp.x - g.heim.x, hp.z - g.heim.z) > 7) { g.wiederkommen(gegnerStaerke(g.grund, g.insel)); g.wegT = -1; g.gesehen = false; }
          } else {
            if (inselRuht(g.insel) || (frei[g.insel] !== undefined && frei[g.insel] <= 0)) continue;   // Insel hat Ruhe oder das Ziel ist voll (besiegte + lebende): keiner kommt nach
            g.wegT += dt * (eil[g.insel] || 1);
            if (g.wegT > (g.wegWarte || 54) && Math.hypot(hp.x - g.heim.x, hp.z - g.heim.z) > 4.5) {
              // fest nach Insel-Stufe (wächst nicht mehr mit Grollo mit); ab und zu kommt einer als 👑 Anführer zurück
              var anf = !g.A.rudel && Math.random() < lage(g.insel).anf;
              g.wiederkommen(normalStaerke(g, anf ? 2.5 : 1)); anfuehrer(g, anf); g.wegT = -1; ton.spiel('wieder');
              if (frei[g.insel] !== undefined) frei[g.insel]--;
              if (anf && Math.hypot(hp.x - g.heim.x, hp.z - g.heim.z) < 12) zahl(new T.Vector3(g.heim.x, welt.hoehe(g.heim.x, g.heim.z) + 1.2, g.heim.z), '👑 ¡Un líder!', 'gold');
              ausr.effekte.aufprall(new T.Vector3(g.heim.x, welt.hoehe(g.heim.x, g.heim.z) + 0.03, g.heim.z), 0.9, false, true);
            }
          }
          continue;
        }
        if (gegnerSchlaeft(g)) continue;   // Akku: weit weg und außer Sicht → nicht rechnen
        // ❄️ Frost-Trank: alle Gegner im Umkreis von 9 m bewegen sich (und schlagen) nur noch mit 40 % Tempo
        var frostHier = wirkt.frost > 0 && Math.hypot(g.gruppe.position.x - hp.x, g.gruppe.position.z - hp.z) < 9;
        g.tick(frostHier ? dt * 0.4 : dt, u);
        if (frostHier && Math.random() < dt * 2.5) glanz.spruehen(hv.set(g.gruppe.position.x, g.gruppe.position.y + 0.6 + Math.random() * 0.5, g.gruppe.position.z), 1, { farben: [0xbfe8ff, 0xffffff], tempo: 0.3, hoch: 0.5, schwer: 0.2, dauer: 0.9, gr: 0.07, streu: 0.4 });   // Eiskristalle glitzern am Gegner
        if (g.puppe && g.zustand === 'jagen' && Math.random() < dt * 0.6) ton.spiel('rascheln');
      }
      glueckTick(dt, u);
      bossTick(dt);
      wurfTick(dt);
      // Endgegner: Auftritt, sobald Grollo an sein Gatter / seine Suhle kommt
      bosse.forEach(function (b) {
        if (b.gesehen || !b.lebt() || Math.hypot(hp.x - b.arena.x, hp.z - b.arena.z) > b.arena.r + 3.2) return;
        b.gesehen = true; ton.spiel('bossKommt'); wackel = 0.06;
        banner('<b>' + b.texte.der + '</b><small>Nivel ' + (inselStufe(b.insel) + 1) + ' · 💪 ' + kurz(b.staerke) + (kraft() >= b.staerke ? ' – ¡eres lo bastante fuerte!' : ' – aún eres demasiado débil (💪 ' + kurz(kraft()) + '). ¡Come más o ve al taller!') + '</small>', 3.2);
      });
      // Ruhezeit einer Insel vorbei: sie wacht auf
      ruheTakt -= dt;
      if (ruheTakt <= 0) { ruheTakt = 1; bonusStege(); NRN.forEach(function (n) { if (stand.ruhe[n] && !inselRuht(n)) { inselWach(n); speichern(); } }); }
      // Inselwechsel: Name der Insel zeigen (und merken: beim nächsten Start wacht Grollo hier auf)
      var inselJetzt = welt.inselBei(hp.x, hp.z);
      if (inselJetzt !== inselAlt) {
        inselAlt = inselJetzt; banner('<b>' + INSEL[inselJetzt].titel + '</b><small>' + (inselJetzt < 100 ? inselKurz(inselJetzt) + '<br>' : '') + INSEL[inselJetzt].klein + '</small>', 3.6); anzeige();
        if (stand.insel !== inselJetzt) { stand.insel = inselJetzt; speichern(); }
        inselLicht(inselJetzt);
      }
      lichtTick(dt);
      // Steg noch zu: an der Kette freundlich sagen, was fehlt
      for (var kn = 2; kn <= ANZ; kn++) {
        var sw = stegVon(kn); if (!sw || !sw.gesperrt) continue;
        var nahK = kn === 2 ? (Math.abs(hp.z - sw.steg.z) < 1.6 && hp.x > sw.steg.ketteX - 1.3 && hp.x < sw.steg.ketteX + 0.5) : sw.steg.nahKette(hp.x, hp.z);
        if (nahK && zeit > kettenHinweisT) {
          kettenHinweisT = zeit + 7;
          var vb2 = BOSS_VON[kn - 1];
          banner('<b>🔒 El puente sigue cerrado</b><small>Primero vence ' + (kn === 2 ? 'al Toro Negro (en el corral de arriba)' : vb2.texte.den.replace(/<\/?b>/g, '') + ' (' + vb2.texte.ort + ')') + ' – y caerá la cadena.</small>', 3);
        }
      }
      // --- Heilen: in Ruhe langsam, an der Tränke / Quelle schnell ---
      ruheT += dt;
      var lm = lebenMax(), hn = naechsteHeilung(), anTraenke = Math.hypot(hp.x - hn.x, hp.z - hn.z) < hn.r;
      if (lebt && leben < lm) {
        if (anTraenke) { leben = Math.min(lm, leben + lm * 0.25 * dt); traenkeFunkelT -= dt; if (traenkeFunkelT <= 0) { traenkeFunkelT = 0.5; ton.spiel('heil'); } }
        else if (ruheT > 3.5) leben = Math.min(lm, leben + lm * 0.035 * dt);
      }
      rotT = Math.max(0, rotT - dt * 2.2);
      $('kkRot').style.opacity = (rotT * 0.7 + (leben < lm * 0.25 && lebt ? 0.25 + 0.12 * Math.sin(zeit * 6) : 0)).toFixed(3);
      held.tick(dt); armeSichern(); ausr.tick(dt);
    }

    /* Sicherheitsgurt (Regel: nie ein erhobener Arm): Im Spiel überlagern sich Bewegungen (Laufen + Schlag + Haken + Treffer).
       Nach jeder Pose nachmessen: Faust mindestens 42 cm unter der Schulter, Oberarm nach vorn höchstens 34° –
       sonst Ellbogen strecken bzw. Arm zurücknehmen, bis es passt. */
    var gA = new T.Vector3(), gB = new T.Vector3(), gC = new T.Vector3(), gV = new T.Vector3();
    var gurt = { faust: 9, ober: 0, eingriffe: 0 };
    function armeSichern() {
      held.gruppe.updateMatrixWorld(true);
      var yaw = held.gruppe.rotation.y; gV.set(Math.sin(yaw), 0, Math.cos(yaw));
      ['L', 'R'].forEach(function (sd) {
        var arm = held.knochen['arm' + sd], ua = held.knochen['unterarm' + sd], fp = held.punkte['faust' + sd];
        function messen() {
          arm.getWorldPosition(gA); ua.getWorldPosition(gB); fp.getWorldPosition(gC);
          var drop = gA.y - gC.y; gB.sub(gA).normalize();
          var w = Math.acos(Math.max(-1, Math.min(1, -gB.y)));
          return { drop: drop, w: w, vorn: gB.dot(gV) > 0.05 };
        }
        // stufenlos: genau so weit zurücknehmen wie nötig (halbieren statt in Sprüngen), damit nichts ruckelt
        function sichern(kn, ok) {
          if (ok(messen())) return;
          gurt.eingriffe++;
          var orig = kn.rotation.x, lo = 0, hi = 1;
          for (var i = 0; i < 8; i++) { var m = (lo + hi) / 2; kn.rotation.x = orig * m; arm.updateMatrixWorld(true); if (ok(messen())) lo = m; else hi = m; }
          kn.rotation.x = orig * lo; arm.updateMatrixWorld(true);
        }
        var m0 = messen(); gurt.faust = Math.min(gurt.faust, m0.drop); if (m0.vorn) gurt.ober = Math.max(gurt.ober, m0.w);
        sichern(arm, function (m) { return !(m.vorn && m.w > 0.59); });   // Oberarm nach vorn höchstens 34°
        sichern(ua, function (m) { return m.drop >= 0.42; });             // Faust mindestens 42 cm unter der Schulter
        sichern(arm, function (m) { return m.drop >= 0.42; });            // reicht das Strecken nicht: Oberarm weiter senken
      });
    }

    function beuteTick(dt, lebt) {
      for (var i = beute.length - 1; i >= 0; i--) {
        var b = beute[i]; b.t += dt;
        if (b.zustand === 'liegt') {   // hüpft kurz, dreht sich und funkelt ein wenig
          b.o.position.set(b.p.x, b.p.y + Math.abs(Math.sin(b.t * 4)) * 0.08 * Math.max(0, 1 - b.t * 0.4) + 0.02 * Math.sin(b.t * 2), b.p.z);
          if (b.typ === 'truhe' || b.typ === 'trank' || b.typ === 'karte') b.o.rotation.set(0, b.t * 0.9, 0);   // Truhe, Flasche und Karte liegen/stehen richtig herum
          else b.o.rotation.set(Math.PI / 2 - 0.2, b.t * 1.2, 0);
          if (b.typ !== 'haxe') { b.glT = (b.glT || 0) - dt; if (b.glT <= 0) { b.glT = 0.35; glanz.spruehen(hv.set(b.p.x, b.p.y + 0.25, b.p.z), 2, { farben: b.typ === 'trank' ? [TRAENKE[b.trank].farbe, 0xffffff] : GOLD, tempo: 0.4, hoch: 1.1, schwer: 0.6, dauer: 0.9, gr: 0.08, streu: 0.4 }); } }
          var d = Math.hypot(b.p.x - hp.x, b.p.z - hp.z);
          if (!hakenBeute && lebt && d < verb('haken') * (wirkt.magnet > 0 ? 2.6 : 1) && b.t > 0.5 && kettenCD[1] <= 0.6 && held.schlagT.L < 0 && held.schlagT.R < 0) {   // Haken los! (nicht mitten im Faustschlag)
            hakenBeute = b; b.zustand = 'haken'; b.t = 0; kettenCD[1] = 1.2;
            ausr.angriff(1, b.p.clone().add(new T.Vector3(0, 0.08, 0))); ton.spiel('haken');
          } else if (b.t > 30) { sz.remove(b.o); beute.splice(i, 1); }
        } else if (b.zustand === 'haken') {
          var hAus = (KK.KETTEN_STIL && KK.KETTEN_STIL.haken.aus) || 0;   // der Haken holt erst aus, dann fliegt er
          if (b.t > 0.26 + hAus && b.t - dt <= 0.26 + hAus) { held.ziehen(); ton.spiel('ruck'); }
          if (b.t > 0.3 + hAus) { b.zustand = 'fliegt'; b.t = 0; b.von.copy(b.o.position); }
        } else if (b.zustand === 'fliegt') {
          if (b.t >= 0.3 && b.t - dt < 0.3 && b.typ !== 'truhe' && b.typ !== 'karte') held.mampfen();
          var f = Math.min(1, b.t / 0.62);
          held.punkte.mund.getWorldPosition(hv); hv.add(hv2.set(0, -0.04, -0.02).applyQuaternion(held.gruppe.quaternion));
          if (b.typ === 'truhe' || b.typ === 'karte') hv.add(hv2.set(0, -0.55, 0.5).applyQuaternion(held.gruppe.quaternion));   // Truhe und Karte landen vor Grollos Bauch, nicht im Mund
          b.o.position.lerpVectors(b.von, hv, f); b.o.position.y += 0.5 * 4 * f * (1 - f);
          if (b.typ === 'truhe' || b.typ === 'karte') b.o.rotation.set(0, b.t * 5, 0); else b.o.rotation.set(b.t * 8, b.t * 3, 0.5);
          if (f >= 1 && b.typ === 'karte') {   // Schatzkarte: ein Schatz wird vergraben
            sz.remove(b.o); beute.splice(i, 1); hakenBeute = null; ton.spiel('glueck');
            glanz.spruehen(hv, 30, { farben: [0xc81e16, 0xffe27a, 0xffffff], tempo: 1.4, hoch: 2, schwer: 2, dauer: 1, gr: 0.1 });
            if (!schatzLegen()) { stand.taler += 50; speichern(); anzeige(); }
            continue;
          }
          b.o.scale.setScalar(b.gr0 * (1 - 0.5 * Math.max(0, (f - 0.85) / 0.15)) * (b.boss ? 0.75 : 1));
          if (f >= 1 && b.typ === 'truhe') {   // Truhe springt auf: Taler-Regen
            sz.remove(b.o); beute.splice(i, 1); hakenBeute = null;
            var gS = sterne('haken'), griff = gS > 0 && Math.random() < kritChance(gS);   // ⭐ Glücksgriff: Truhe zählt doppelt (und mehr)
            if (griff) b.taler = Math.round(b.taler * kritMal(gS));
            stand.taler += b.taler; speichern(); anzeige(); ton.spiel('truhe');
            glanz.spruehen(hv, griff ? 80 : 46, { farben: GOLD, tempo: 2.2, hoch: 3.2, schwer: 6, dauer: 1.1, gr: 0.11 });
            zahl(hv.clone().add(new T.Vector3(0, 0.8, 0)), (griff ? '🍀 ' : '🧰 ') + '+' + zahlText(b.taler) + ' 🪙', 'gold');
            for (var mz = 0; mz < 5; mz++) setTimeout(function () { ton.spiel('muenze'); }, 180 + mz * 90);
            tagZaehlen('truhe', 1);
            continue;
          }
          if (f >= 1 && b.typ === 'trank') {   // Trank: in einem Zug runter
            sz.remove(b.o); beute.splice(i, 1); hakenBeute = null;
            var TR = TRAENKE[b.trank]; ton.spiel('trank');
            if (b.trank === 'wirbel') wirbelCD = 0; else wirkt[b.trank] = TR.dauer;
            if (b.trank === 'frost') { ausr.effekte.splitterWerfen(hv, 1.6, 'schnee', null, 34); ton.spiel('zerbricht', { art: 'eis' }); }
            if (b.trank === 'goldregen') glanz.spruehen(hv.clone().add(new T.Vector3(0, 1.2, 0)), 60, { farben: GOLD, tempo: 1.2, hoch: 1.5, schwer: 3, dauer: 1.6, gr: 0.1, streu: 1 });
            glanz.spruehen(hv, 30, { farben: [TR.farbe, 0xffffff], tempo: 1.4, hoch: 2, schwer: 2, dauer: 1, gr: 0.1 });
            zahl(hv.clone().add(new T.Vector3(0, 0.5, 0)), TR.ico + ' ' + TR.name + '!', 'kombo');
            banner('<b>' + TR.ico + ' ' + TR.name + '!</b><small>' + TR.was + '</small>', 2.2);
            tagZaehlen('trank', 1); wirktZeigen(); continue;
          }
          if (f >= 1) {
            sz.remove(b.o); beute.splice(i, 1); hakenBeute = null;
            if (b.typ === 'gold') { ton.spiel('gold'); glanz.spruehen(hv, 40, { farben: GOLD, tempo: 1.8, hoch: 2.6, schwer: 4, dauer: 1.1, gr: 0.11 }); tagZaehlen('gold', 1); }
            ausr.effekte.splitterWerfen(hv, 0.35, 'erde', new T.Vector3(0, 0, 0.6).applyQuaternion(held.gruppe.quaternion), 6);
            ton.spiel('mampf');
            // mindestens 1 Happen, dann „Großer Hunger“ (und Goldhaxe/Anführer) obendrauf; Bruchteile zählen per Zufall (1,5 = mal +1, mal +2)
            var gS2 = sterne('haken'), griff2 = gS2 > 0 && Math.random() < kritChance(gS2);   // ⭐ Glücksgriff: dieses Essen zählt doppelt (und mehr)
            var vorher = kraft(), roh = Math.max(1, b.gewinn) * verb('hunger') * (b.mal || 1) * (griff2 ? kritMal(gS2) : 1), plus = Math.floor(roh) + (Math.random() < roh % 1 ? 1 : 0);
            stand.S += plus; leben = Math.min(lebenMax(), leben + 8 * plus + lebenMax() * 0.15); speichern(); tagZaehlen('haxe', 1);
            var kPlus = Math.max(1, kraft() - vorher);   // was man sieht: Zuwachs der gezeigten Stärke (mit Wucht aus der Werkstatt)
            zahl(hv.clone().add(new T.Vector3(0, 0.45, 0)), (b.typ === 'gold' ? '✨ ¡Muslo de oro! ' : '') + (b.mal >= 5 ? '👑 ' : '') + (griff2 ? '🍀 ' : '') + '+' + kurz(kPlus) + ' 💪', b.typ === 'gold' || b.mal >= 5 || griff2 ? 'gold' : 'gewinn');
            setTimeout(function () { ton.spiel('staerker'); }, 350);
            var bh = bossHier();
            if (vorher < bh.staerke && kraft() >= bh.staerke && bh.lebt()) banner('<b>💪 ' + kurz(kraft()) + ' – ¡bastante fuerte!</b><small>Ahora Grollo se atreve a enfrentarse ' + bh.texte.den.replace(/<\/?b>/g, '') + ' – ' + bh.texte.wo + '</small>', 3.2);
            if (b.boss) {
              ton.spiel('sieg');
              if (stegFrischOffen && stegFrischOffen === b.insel + 1) {   // erster Sieg über diesen Endgegner: die Kette am Steg ist gefallen
                var nn = stegFrischOffen; stegFrischOffen = false;
                banner('<b>🏆 ' + BOSS[b.art].der + ' está vencido</b><small>+' + kurz(kPlus) + ' de fuerza. La cadena del puente' + (nn === 2 ? ' del este' : '') + ' ha caído – ¡ahora ' + SAUBER[nn].die + ' te espera!</small>', 5);
              } else banner('<b>🏆 ' + BOSS[b.art].der + ' está vencido</b><small>+' + kurz(kPlus) + ' de fuerza y ' + kurz(b.bossTaler) + ' 🪙 para el taller. ' + SAUBER[b.insel || 1].der + ' sube al <b>nivel ' + (inselStufe(b.insel || 1) + 1) + '</b> – ¡todos vuelven más fuertes!</small>', 4.5);
            }
            anzeige();
          }
        }
      }
    }

    /* ---------- Kamera ---------- */
    var kamZiel = new T.Vector3(hp.x, hp.y, hp.z), kamAbst = 9, kamNeig = 0.95, zoom = 1;
    var hochkant = 1;
    function groesse() {
      var w = box.clientWidth || innerWidth, h = box.clientHeight || innerHeight; r.setSize(w, h); kam.aspect = w / h;
      hochkant = Math.min(1.75, Math.max(1, 1.05 / kam.aspect));   // schmales Handy: etwas weiter weg, damit Gegner rechtzeitig ins Bild kommen
      kam.fov = kam.aspect < 0.8 ? 46 : 40; kam.updateProjectionMatrix();
    }
    addEventListener('resize', groesse); groesse();
    r.domElement.addEventListener('wheel', function (e) { zoom = Math.max(0.6, Math.min(1.5, zoom * (1 + e.deltaY * 0.001))); e.preventDefault(); }, { passive: false });
    function kameraTick(dt) {
      var vor = 0.9;   // etwas Blick nach vorn (Norden): Gegner tauchen früher auf
      kamZiel.x += (hp.x - kamZiel.x) * Math.min(1, dt * 5); kamZiel.z += (hp.z - vor - kamZiel.z) * Math.min(1, dt * 5); kamZiel.y += (hp.y + 0.5 - kamZiel.y) * Math.min(1, dt * 4);
      var ab = kamAbst * hochkant * zoom * (zeitlupe > 0 ? 0.78 + 0.22 * (1 - Math.min(1, zeitlupe / 2.2) * Math.min(1, (2.2 - zeitlupe) * 3)) : 1);
      kam.position.set(kamZiel.x, kamZiel.y + Math.sin(kamNeig) * ab, kamZiel.z + Math.cos(kamNeig) * ab);
      kam.lookAt(kamZiel);
      if (wackel > 0.0005) { kam.position.x += (Math.random() - 0.5) * wackel; kam.position.y += (Math.random() - 0.5) * wackel; wackel *= Math.max(0, 1 - dt * 9); }
      kam.updateMatrixWorld();
      // Licht wandert mit Grollo (Schattenkarte immer scharf um ihn herum, ruckelfrei auf ein Raster gelegt)
      var rx = Math.round(hp.x / 0.1) * 0.1, rz = Math.round(hp.z / 0.1) * 0.1;
      sonne.target.position.set(rx, hp.y, rz); sonne.position.set(rx + SONNE_V.x, hp.y + SONNE_V.y, rz + SONNE_V.z);
      kante.target.position.copy(hp); kante.position.set(hp.x + 2, hp.y + 7, hp.z - 6);
      fuell.target.position.copy(hp); fuell.position.copy(kam.position);
    }

    /* ---------- Schilder und Zahlen an die richtige Bildstelle ---------- */
    var proj = new T.Vector3();
    function aufBild(p) { proj.copy(p).project(kam); return { x: (proj.x * 0.5 + 0.5) * box.clientWidth, y: (-proj.y * 0.5 + 0.5) * box.clientHeight, vor: proj.z < 1 }; }
    function schilderTick(dt) {
      for (var i = 0; i < gegner.length; i++) {
        var g = gegner[i], s = schilder[i], zeigen = g.lebt() && g.erscheinT > 0.6 && Math.hypot(g.gruppe.position.x - hp.x, g.gruppe.position.z - hp.z) < 10;
        if (zeigen !== s.an) { s.an = zeigen; s.d.style.display = zeigen ? '' : 'none'; }
        if (!zeigen) continue;
        var oben = g.ziel.p.clone(); oben.y += g.boss ? 0.95 : (g.puppe ? 0.62 : 0.5);
        var b = aufBild(oben), tr = 'translate(' + b.x.toFixed(0) + 'px,' + b.y.toFixed(0) + 'px) translate(-50%,-100%)';
        if (tr !== s.tr) { s.tr = tr; s.d.style.transform = tr; }   // Akku: nur bei Bewegung neu setzen (ganze Pixel reichen)
        var kr = kraft(), klasse = kr >= g.staerke ? 'locker' : (kr >= g.staerke * 0.65 ? 'knapp' : 'stark');
        if (s.alt !== g.staerke + klasse + g.anfuehrer) {
          s.alt = g.staerke + klasse + g.anfuehrer; s.b.textContent = kurz(g.staerke); s.altL = -1;
          s.d.className = 'kk-schild ' + klasse + (g.boss ? ' boss' : '') + (g.gold ? ' gold' : '') + (g.anfuehrer ? ' anf' : '');
          if (g.boss) s.em.textContent = g.texte.schild + ' · Nivel ' + (inselStufe(g.insel) + 1);
        }
        var l = g.leben / g.lebenMax; if (Math.abs(l - s.altL) > 0.004) { s.altL = l; s.u.style.width = (l * 100).toFixed(1) + '%'; s.d.classList.toggle('verletzt', l < 0.999); }
      }
      for (i = 0; i < zahlen.length; i++) {
        var z = zahlen[i]; if (z.t >= z.dauer) { if (z.d.style.opacity !== '0') z.d.style.opacity = '0'; continue; }
        z.t += dt; var k = z.t / z.dauer, bb = aufBild(z.p);
        z.d.style.opacity = (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3).toFixed(2);
        z.d.style.transform = 'translate(' + (bb.x + z.dx * k).toFixed(1) + 'px,' + (bb.y - 70 * Math.sqrt(k) * (z.d.classList.contains('gewinn') ? 1.4 : 1)).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (k < 0.12 ? 0.6 + k / 0.12 * 0.5 : 1.1 - Math.min(0.1, (k - 0.12))).toFixed(2) + ')';
      }
      if (bannerT > 0) {
        bannerT -= dt;
        if (bannerT <= 0) {
          $('kkBanner').classList.remove('an'); bannerWichtig = false; hud.style.setProperty('--kk-bannerH', '0px');
          var bw = bannerNach.shift(); if (bw) banner(bw[0], bw[1]);
        }
      }
      // Wirbel-Knopf: Ladekreis
      var wk = $('kkWirbel'), bereit = wirbelCD <= 0 && wirbelT <= 0 && heldLebt;
      wk.classList.toggle('bereit', bereit);
      $('kkWirbelUhr').style.setProperty('--w', (bereit ? 360 : 360 * (1 - Math.max(0, wirbelCD) / wirbelVoll)).toFixed(0) + 'deg');
    }

    function funkelTick(dt) {
      glanz.u.uSkala.value = konfetti.u.uSkala.value = r.domElement.height / (2 * Math.tan(kam.fov * Math.PI / 360));
      glanz.tick(dt); konfetti.tick(dt);
    }

    /* ---------- Gemalte Bilder sichern ----------
       Android wirft große gemalte Bilder (Boden, Steine, das Kartenbild …) weg, wenn die App im Hintergrund liegt: danach war der
       Boden schwarz und die Karte leer (sein Handy 13.12.). Darum gleich zu Beginn eine Kopie jedes großen Bildes anlegen und
       sie zurückmalen, sobald das Bild wieder da ist bzw. das 3D-Bild neu aufgebaut wurde. */
    var gesichert = [];
    (function () {
      var gesehen = new Map();
      function merke(c, t) {
        if (!(c instanceof HTMLCanvasElement) || c.width * c.height < 256 * 256) return;
        var e = gesehen.get(c); if (!e) { e = { c: c, texs: [], blob: null, mitteA: 0 }; gesehen.set(c, e); gesichert.push(e); }
        if (t && e.texs.indexOf(t) < 0) e.texs.push(t);
      }
      sz.traverse(function (o) {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
          for (var k in m) { var v = m[k]; if (v && v.isTexture) merke(v.image, v); }
          if (m.uniforms) for (var u in m.uniforms) { var w = m.uniforms[u] && m.uniforms[u].value; if (w && w.isTexture) merke(w.image, w); }
        });
      });
      welt.inseln.forEach(function (i) { merke(i.bild); }); merke(karte.bg);
      gesichert.forEach(function (e) {
        var g = e.c.getContext('2d'); if (!g) return;
        try { e.mitteA = g.getImageData(e.c.width >> 1, e.c.height >> 1, 1, 1).data[3]; } catch (x) {}
        try { e.c.toBlob(function (b) { e.blob = b; }, 'image/webp', 0.9); } catch (x) {}
        e.c.addEventListener('contextrestored', function () { zurueckholen(e); });
      });
    })();
    function zurueckholen(e) {
      if (!e.blob || e.holt) return; e.holt = true;
      createImageBitmap(e.blob).then(function (bm) {
        e.holt = false; var g = e.c.getContext('2d');
        if (!g || (g.isContextLost && g.isContextLost())) { bm.close(); return; }   // das Bild kommt gleich zurück ('contextrestored'), dann nochmal
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.globalAlpha = 1; g.drawImage(bm, 0, 0, e.c.width, e.c.height); g.restore(); bm.close();
        e.texs.forEach(function (t) { t.needsUpdate = true; }); wach();
      }).catch(function () { e.holt = false; });
    }
    function bilderPruefen(alle) {
      gesichert.forEach(function (e) {
        var g = e.c.getContext('2d'); if (!g || (g.isContextLost && g.isContextLost())) return;
        if (alle) { zurueckholen(e); return; }
        try { if (e.mitteA > 0 && g.getImageData(e.c.width >> 1, e.c.height >> 1, 1, 1).data[3] === 0) zurueckholen(e); } catch (x) {}
      });
    }
    r.domElement.addEventListener('webglcontextrestored', function () { setTimeout(function () { bilderPruefen(true); }, 50); });
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && box.isConnected) setTimeout(function () { bilderPruefen(false); }, 300); });

    /* ---------- Hauptschleife ---------- */
    var vor = performance.now(), anzeigeT = 0, schlaeft = false;
    function bild(jetzt) {
      if (!box.isConnected) {   // Spielfläche ist weg (App: anderer Bereich offen) → Spiel schläft, kein Bild, kein Ton – schont den Akku
        schlaeft = true; stick = null; stickEl.classList.remove('an'); tasten = {};
        try { if (ton.A && ton.A.state === 'running') ton.A.suspend(); } catch (e) {}
        return;
      }
      requestAnimationFrame(bild);
      var los = stick || eingabe.lengthSq() > 0 || wirbelT > 0 || zeitlupe > 0 || pauseT >= 0 || beute.length || gegner.some(function (g) { return g.zustand === 'jagen' || g.zustand === 'angriff' || g.zustand === 'sturm' || g.zustand === 'sturmVor' || g.zustand === 'tot'; });
      if (offenesFenster || startBild) { vor = jetzt; if (fensterGemalt) return; fensterGemalt = true; }   // Fenster/Startbildschirm offen: Spiel steht, Bild einmal malen, dann Akku schonen
      if (akkuRuhe(jetzt, los)) return;
      rueckelWaechter((jetzt - vor) / 1000, jetzt < aktivBis || los);
      var echt = Math.min(0.05, (jetzt - vor) / 1000); vor = jetzt;
      var dt = echt;
      if (window.__halt || offenesFenster || startBild) dt = 0;
      stoppSperre -= dt;
      if (stopp > 0) { stopp -= dt; dt *= 0.08; }
      if (zeitlupe > 0) {   // letzter Treffer am Stier: alles fast still, dann langsam wieder Tempo
        zeitlupe -= echt; var zl = zeitlupe > 0.8 ? 0.14 : 0.14 + 0.86 * (1 - zeitlupe / 0.8); dt *= zl;
        if (zeitlupe <= 0) { ton.dumpf(false); ton.spiel('bossFaellt'); wackel = 0.1; }
      }
      if (dt > 0) schritt(dt);
      welt.tick(dt, hp, kam, r);
      funkelTick(dt);
      kameraTick(echt);
      schilderTick(echt);
      anzeigeT -= echt; if (anzeigeT <= 0) { anzeigeT = 0.12; anzeige(); }
      karte.tick(echt);
      r.getDrawingBufferSize(konturU.uAufl.value); konturU.uDicke.value = 1.15 * r.getPixelRatio();
      schattenNeu(jetzt < aktivBis || los);
      r.render(sz, kam);
    }
    /* Akku: bei 60 Bildern/s die Schatten nur jedes 2. Bild neu zeichnen (= 30-mal je Sekunde, so oft wie im ruhigen Gang).
       Das Schattenzeichnen ist ein ganzer zweiter Durchgang über Grollo, Gegner, Bäume (am PC gemessen: mehr Arbeit als alle Gegner zusammen).
       Alles bewegt sich weiter mit 60 Bildern/s, nur ein Schatten folgt höchstens 1/60 s später – das sieht man nicht. */
    var schattenTakt = false;
    function schattenNeu(volleRate) {
      schattenTakt = !schattenTakt || !volleRate;
      r.shadowMap.needsUpdate = schattenTakt || !sonne.shadow.map;   // ohne Schattenkarte (Start, Ruckel-Wächter hat sie verkleinert): sofort zeichnen
    }
    requestAnimationFrame(bild);
    // Begrüßungs-Meldungen nacheinander (nie zwei Banner übereinander) – auf der Spiele-Seite erst nach „Spielen“ auf dem Startbildschirm
    var startReihe = [];
    function startMeldung(html, sek, dazu) { startReihe.push({ html: html, sek: sek, dazu: dazu }); }
    if (werkstattNeu) { speichern(); startMeldung('<b>🔨 ¡Nuevo: el taller!</b><small>Tienes ' + zahlText(stand.taler) + ' 🪙 para empezar. Haz a Grollo más rápido y fuerte – abajo, junto al giro.</small>', 4.5); }
    // Rückkehr-Verdienst: war man mind. 10 Minuten weg, haben Grollos Fallen ein paar Taler gefangen (höchstens 8 Stunden zählen)
    (function () {
      var weg = stand.zuletzt ? (Date.now() - stand.zuletzt) / 60000 : 0;
      stand.zuletzt = Date.now(); speichern();
      if (weg < 10 || stand.neu || werkstattNeu) return;
      var min = Math.min(480, weg), plus = Math.round(min * (1 + kraft() * 0.05));
      stand.taler += plus; speichern(); anzeige();
      var std = Math.floor(min / 60), mn = Math.round(min % 60), dauer = (std ? std + ' h ' : '') + (mn ? mn + ' min' : '');
      startMeldung('<b>🌙 ¡Hola de nuevo!</b><small>En ' + dauer + (weg > 480 ? ' (más no cuenta)' : '') + ' <b>' + zahlText(plus) + ' 🪙</b> cayeron en las trampas de Grollo.</small>', 4.5,
        function () { ton.spiel('muenze'); setTimeout(function () { ton.spiel('muenze'); }, 180); setTimeout(function () { ton.spiel('muenze'); }, 360); });
    })();
    // Tagesgeschenk (nicht beim allerersten Start – da gibt es genug Neues)
    tagNeu();
    if (!stand.neu) {
      var gs = tagesGeschenk();
      if (gs) startMeldung('<b>🎁 Regalo diario: ' + zahlText(gs.plus) + ' 🪙</b><small>' + (gs.serie > 1 ? '🔥 ' + gs.serie + ' días seguidos – ¡mañana habrá aún más!' : 'Vuelve mañana – ¡habrá más!') + ' Nuevas tareas diarias te esperan en «Tareas».</small>', 4.5,
        function () { ton.spiel('geschenk'); konfetti.spruehen(kopfPos(), 60, { farben: KONFETTI, tempo: 2.2, hoch: 3.4, schwer: 3, dauer: 2.2, gr: 0.09, flatter: 0.8 }); });
    }
    aufgabenZeichen();
    var startFolgeLief = false;
    function startFolge() {
      if (startFolgeLief) return; startFolgeLief = true;
      if (stand.neu) hinweis(handy ? '👆 Desliza el dedo donde quieras para mover a Grollo – ¡lucha él solo!' : '🖱️ Arrastra con el ratón (o WASD) para mover a Grollo – ¡lucha él solo!');
      banner('<b>' + INSEL[inselAlt].titel + '</b><small>' + INSEL[inselAlt].klein + '</small>', 3.4);
      (function weiter(i, warte) {
        if (i >= startReihe.length) return;
        setTimeout(function () { var m = startReihe[i]; banner(m.html, m.sek); if (m.dazu) m.dazu(); weiter(i + 1, (m.sek + 0.5) * 1000); }, warte);
      })(0, 3800);
    }
    setInterval(function () { if (!window.__halt && !schlaeft) { stand.zuletzt = Date.now(); speichern(); } }, 30000);
    addEventListener('pagehide', function () { if (!window.__halt) { stand.zuletzt = Date.now(); speichern(); } });

    /* ---------- Startbildschirm (nur auf der Spiele-Seite: opts.heim + gemeinsamer Baukasten SpielStartbild) ----------
       Wie bei allen Spielen dort: Start mit „Spielen“/„Weiterspielen“, Zurück-Taste und 🏠 in den Einstellungen führen hierher,
       von hier geht es zu allen Spielen. Das Spiel steht still dahinter (ein Bild, dann Ruhe – schont den Akku). */
    var FIGUR = '<svg viewBox="0 0 100 100" aria-hidden="true"><defs><radialGradient id="kkfK" cx=".38" cy=".34" r=".7"><stop offset="0" stop-color="#eef0f4"/><stop offset=".45" stop-color="#8a8f98"/><stop offset="1" stop-color="#34373e"/></radialGradient>' +
      '<radialGradient id="kkfF" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#f4a868"/><stop offset=".55" stop-color="#b85a24"/><stop offset="1" stop-color="#5a260c"/></radialGradient></defs>' +
      '<g fill="none" stroke="#6a6e78" stroke-width="3"><ellipse cx="22" cy="12" rx="4.6" ry="2.8" transform="rotate(40 22 12)"/><ellipse cx="28" cy="19.5" rx="4.6" ry="2.8" transform="rotate(-50 28 19.5)"/>' +
      '<ellipse cx="34" cy="27" rx="4.6" ry="2.8" transform="rotate(40 34 27)"/><ellipse cx="40" cy="34.5" rx="4.6" ry="2.8" transform="rotate(-50 40 34.5)"/></g>' +
      '<g transform="translate(58 52)"><g fill="#4a4e56" stroke="#24262c" stroke-width="1"><path d="M0-27 L4-14 H-4z"/><path d="M0 27 L4 14 H-4z"/><path d="M-27 0 L-14 4 V-4z"/><path d="M27 0 L14 4 V-4z"/>' +
      '<path d="M-19-19 L-8.5-13 L-13-8.5z"/><path d="M19 19 L8.5 13 L13 8.5z"/><path d="M19-19 L13-8.5 L8.5-13z"/><path d="M-19 19 L-13 8.5 L-8.5 13z"/></g>' +
      '<circle r="17" fill="url(#kkfK)" stroke="#24262c" stroke-width="1.2"/><circle cx="-6" cy="-6.5" r="4" fill="#fff" opacity=".6"/></g>' +
      '<g transform="rotate(-14 30 84)"><path d="M10 84 Q12 73 26 73 Q42 73 45 83 Q42 94 26 94 Q12 94 10 84z" fill="url(#kkfF)" stroke="#3a1606" stroke-width="1.3"/>' +
      '<path d="M17 79 Q24 76.5 32 78.5" stroke="#ffd6aa" stroke-width="2" fill="none" opacity=".75"/><path d="M44.5 82.5 h10" stroke="#f3ead6" stroke-width="4.4" stroke-linecap="round"/>' +
      '<circle cx="56" cy="80" r="3.2" fill="#f3ead6"/><circle cx="56" cy="85" r="3.2" fill="#f3ead6"/></g></svg>';
    var startBild = null;
    function startDa() { return !!(opts.heim && window.SpielStartbild); }
    function startKacheln() {
      var werkN = VERB.filter(function (v) { return stand.taler >= verbPreis(v, stufe(v.id)); }).length;
      return [
        { sym: '🔨', text: 'Taller', unter: werkN ? werkN + ' listas para comprar' : 'Mejora a Grollo', punkt: werkN > 0, farbe: ['#ffd36a', '#e6a21c', '#9a6508'],
          titel: 'Haz a Grollo más rápido y fuerte con monedas', fn: function () { werkstattZeigen(); fensterAuf('kkWerkFenster'); } },
        { sym: '📜', text: 'Tareas', unter: 'nuevas cada día', farbe: ['#8fe0a0', '#36ac57', '#1d6e34'],
          titel: 'Tres tareas nuevas cada día con premio en monedas', fn: function () { tagNeu(); aufgabenMalen(); fensterAuf('kkAufgFenster'); } },
        { sym: '🗺️', text: 'Mapa', unter: 'todas las islas', farbe: ['#7ab8ff', '#2e72d0', '#174a8e'],
          titel: 'El mapa grande: qué islas puedes superar y adónde puedes viajar', fn: function () { if (!karte.istGross()) karte.umschalten(); } },
        { sym: '⚙️', text: 'Ajustes', unter: 'Sonido, día y noche', farbe: ['#ffb08a', '#e0663a', '#9a3a16'],
          titel: 'Sonido, día o noche – y ayuda si Grollo se atasca', fn: function () { fensterAuf('kkMehrFenster'); } }
      ];
    }
    function zeigeStartbild() {
      if (!startDa() || startBild) return;
      fensterZu(); if (karte.istGross()) karte.umschalten();
      stick = null; stickEl.classList.remove('an'); tasten = {}; hinweis('');
      box.classList.add('kk-imstart'); fensterGemalt = false;
      var ins = INSEL[welt.inselBei(hp.x, hp.z)] || INSEL[1];
      startBild = window.SpielStartbild.zeige(box, {
        hintergrund: 'demo', z: 30, klasse: 'sb-kette',
        welt: { a: '#6a3c18', b: '#1e1006', c: '#ffb347', h: '#ffe2a8', g: ['#fff1b8', '#ffc94a'], l: ['#ffb070', '#d8641c', '#8a3a0c'] },
        titel: 'El|Cadenazo'.split('|'), titelGroesse: [56, 76],
        figurHtml: FIGUR, deko: ['⛓️', '🍖', '🪙'],
        unter: 'Grollo, el carnicero ogro: blande cadenas, devora el botín, hazte más fuerte.',
        pillen: [{ sym: '💪', wert: kurz(kraft()), titel: 'Fuerza de Grollo' }, { sym: '🪙', wert: kurz(stand.taler), titel: 'Tus monedas' }],
        heim: function () { stand.zuletzt = Date.now(); speichern(); opts.heim(); },
        haupt: { text: stand.neu ? 'Jugar' : 'Continuar', unter: ins.titel, fn: function () { erstesAnfassen(); } },
        kacheln: startKacheln(),
        beimZu: function () { startBild = null; box.classList.remove('kk-imstart'); vor = performance.now(); akkuT = 0; erstesAnfassen(); wach(); startFolge(); }
      });
      if (opts.beimStart) { try { opts.beimStart(); } catch (e) {} }
    }
    /* zurück zum Startbildschirm: sichert, hält das Spiel an, schließt Fenster – false, wenn er schon offen ist (oder es keinen gibt) */
    function zumStart() {
      if (!startDa() || startBild) return false;
      stand.zuletzt = Date.now(); speichern(); zeigeStartbild(); return !!startBild;
    }
    if (startDa()) zeigeStartbild(); else startFolge();

    // Prüf-Zugang (nur zum Testen)
    window.__kk = { held: held, ausr: ausr, welt: welt, gegner: gegner, stier: stier, stand: stand, kam: kam, r: r, sz: sz, ton: ton, gurt: gurt, guete: guete, rueckel: rueckelWaechter,
      setze: function (x, z) { hp.set(x, welt.hoehe(x, z), z); kamZiel.set(x, hp.y + 0.5, z - 0.9); ausr.zuruecksetzen(); },
      staerke: function (s) { stand.S = s; leben = lebenMax(); anzeige(); }, leben: function () { return leben; },
      schritt: function (n, d) {
        for (var i = 0; i < n; i++) { schritt(d || 1 / 60); welt.tick(d || 1 / 60, hp, kam, r); funkelTick(d || 1 / 60); kameraTick(d || 1 / 60); schilderTick(d || 1 / 60); }
        r.getDrawingBufferSize(konturU.uAufl.value); konturU.uDicke.value = 1.15 * r.getPixelRatio(); anzeige(); karte.malen(); r.shadowMap.needsUpdate = true; r.render(sz, kam);
      }, karte: karte, insel2: insel2, eber: eber, bossVon: BOSS_VON, siege: siege, inselStufe: inselStufe, stufeSetzen: stufeSetzen, inselOffen: inselOffen, glanz: glanz, konfetti: konfetti, hell: HELD_HELL, fuell: fuell,
      test: { raserLos: raserLos, komboTreffer: komboTreffer, kombo: function () { return kombo; }, beuteDazu: beuteDazu, beute: beute, wirkt: wirkt, glueck: glueck, glueckLos: glueckLos,
        glueckT: function (t) { if (t !== undefined) glueckT = t; return glueckT; }, tagZaehlen: tagZaehlen,
        spezialLos: spezialLos, pfuetzen: pfuetzen, stacheln: stacheln, imSchlamm: imSchlamm, lavaFlecken: lavaFlecken, wuerfe: wuerfe, leben: function (x) { if (x !== undefined) leben = x; return leben; },
        nochFrei: nochFrei, saeuberZiel: saeuberZiel, lebendeAuf: lebendeAuf, lage: lageVon, inselAmpel: inselAmpel, lohntInsel: lohntInsel, inselKurz: inselKurz, inselWach: inselWach, inselSauber: inselSauber, reisen: reisen, ruheText: ruheText, banner: banner },
      eingabe: function (x, z) { tasten = {}; stick = (x || z) ? { id: -1, dx: x, dy: z } : null; },
      kamera: function (a, n, h) { if (a) kamAbst = a; if (n) kamNeig = n; if (h) hochkant = h; },
      werkstatt: function (auf) { if (auf) { werkstattZeigen(); fensterAuf('kkWerkFenster'); } else fensterZu(); }, verb: verb, kraft: kraft };

    return {
      weiter: function () {   // zurück ins Spiel (App): Uhr neu stellen, damit die Pause nicht als ein Riesenschritt zählt
        if (!box.isConnected) return;
        bilderPruefen(false);   // war die App im Hintergrund, können gemalte Bilder fehlen
        if (!schlaeft) return;
        schlaeft = false; vor = performance.now(); akkuT = 0; groesse(); wach(); requestAnimationFrame(bild);
      },
      back: function () {   // Zurück-Taste am Handy: erst Fenster bzw. große Karte schließen, dann (Spiele-Seite) zum Startbildschirm
        if (startBild) return false;
        if (offenesFenster) { fensterZu(); return true; }
        if (karte.istGross()) { karte.umschalten(); return true; }
        return zumStart();
      },
      startDa: startDa, zumStart: zumStart
    };
  };
})();
