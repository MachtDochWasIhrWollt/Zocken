/* Spiele-Ecke – „Boxen-Regler“ (unter „🧰 Nützliches“): zwei JBL-PartyBoxen mit einem Regler.
   Kleine Helfer, die der Regler braucht (h, toast, store …). Der Regler selbst steht danach in derselben Datei.
   Alles bleibt auf dem Gerät: Es geht nur Bluetooth zwischen Handy und Boxen, nichts ins Internet. */
"use strict";
const $ = id => document.getElementById(id);
function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (k === "style") el.style.cssText = v;
    else el.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c !== null && c !== undefined && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}
let toastTimer;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.style.display = "block";
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.display = "none", 3200);
}
function store(key, value) { try { if (value === undefined) return localStorage.getItem("spiele-ecke-" + key); localStorage.setItem("spiele-ecke-" + key, value); } catch { return null; } }
const FEATURES = {};
function feature(id, def) { FEATURES[id] = def; }
function featureChanged() {}
(() => {
  const SVC = "65786365-6c70-6f69-6e74-2e636f6d0000";
  const RX = "65786365-6c70-6f69-6e74-2e636f6d0001";
  const TX = "65786365-6c70-6f69-6e74-2e636f6d0002";
  const FUNK = [0xfddf, 0xdffd, 0xfc69];
  const DIENSTE = [SVC, ...FUNK];
  const MAX = 32;
  const MUSTER = [[0x01, "Rock"], [0x02, "Neón"], [0x03, "Club"], [0x04, "Fluir"], [0x05, "Olas"], [0x06, "Cruz"], [0x07, "Destellos"],
                  [0x09, "Giros"], [0x0A, "Saltos"], [0x0B, "Franjas"], [0x0C, "Cambio"], [0x0D, "Quieto"]];
  const FARBEN = [["Rojo", 255, 0, 0], ["Naranja", 255, 100, 0], ["Amarillo", 255, 210, 0], ["Verde", 0, 230, 60],
                  ["Turquesa", 0, 210, 220], ["Azul", 0, 70, 255], ["Morado", 170, 0, 255], ["Blanco", 255, 255, 255]];
  const frisch = i => ({ i, dev: null, name: "", tx: null, rx: null, status: "leer", vol: null, stumm: false, akku: null, produkt: "",
    ziel: null, gesendet: null, kuerzlich: [], sendetLaut: false, kette: Promise.resolve(), puffer: [], pufferT: 0, roh: "",
    lauscht: false, lesbar: false, leseFehler: false, gelesen: false, stumpf: false, letzteAntwort: 0, fehler: "", versuche: 0, selbstT: 0,
    gewollt: false, verbindet: false, verbindetGen: -1, gen: 0,
    spielt: null, lied: "", kuenstler: "", quelle: null, party: null, partner: "", mac: "", schreibArt: "ohne", lokal: null, spieltT: 0 });
  const boxen = [frisch(0), frisch(1)];
  for (const b of boxen) { b.wegH = () => weg(b); b.wertH = e => empfang(b, e.target.value); }
  const gemerkt = (k, d) => { const s = store(k); const v = Number(s); return s !== null && s !== "" && Number.isFinite(v) ? v : d; };
  let gemeinsam = Math.max(0, Math.min(MAX, Math.round(gemerkt("boxenM", 12))));
  const ausgleich = [0, 1].map(i => Math.max(-12, Math.min(12, Math.round(gemerkt("boxenAus" + i, 0)))));
  const mitziehen = () => store("boxenMitziehen") !== "0";
  let ui = null, gesucht = false, letzterBlick = "", takt = 0;
  let suchFehler = null, btStand = null, erlaubnisStand = "";
  const warte = ms => new Promise(r => setTimeout(r, ms));
  const klemm = v => Math.max(0, Math.min(MAX, Math.round(v)));
  const prozent = v => Math.round(v / MAX * 100);
  const bereit = b => b.status === "bereit" && !!b.tx && !!b.dev?.gatt?.connected;
  const fertig = () => boxen.filter(bereit);
  const andere = b => boxen[1 - b.i];
  const hex = a => Array.from(a, x => x.toString(16).padStart(2, "0").toUpperCase()).join(" ");
  const kurz = u => /^0000[0-9a-f]{4}-0000-1000-8000-00805f9b34fb$/.test(u) ? "0x" + u.slice(4, 8)
    : u.startsWith("65786365-6c70-6f69-6e74-2e636f6d") ? "JBL-" + u.slice(-4) : u;
  const mitFrist = (p, ms, text) => Promise.race([p, new Promise((_, nein) => setTimeout(() => nein(new Error(text)), ms))]);
  const protokoll = [];
  function log(b, text) {
    const d = new Date();
    protokoll.push(d.toTimeString().slice(0, 8) + "." + String(d.getMilliseconds()).padStart(3, "0") + " " + (b ? "B" + (b.i + 1) + " " : "") + text);
    if (protokoll.length > 500) protokoll.splice(0, protokoll.length - 500);
    zeigeLog();
  }
  function inChrome() {
    if (/; wv\)/.test(navigator.userAgent)) return false;
    const marken = navigator.userAgentData?.brands;
    return marken ? marken.some(m => m.brand === "Google Chrome") : null;
  }
  const eigeneSeite = true;
  const chromeAdresse = () => location.href.split("#")[0];
  let installieren = null;
  const seiteRev = 0;
  let pcRev = 0, ohneFrage = false;
  if (eigeneSeite && seiteRev) {
    const kopf = document.querySelector("header small");
    if (kopf && seiteRev) kopf.textContent = "Rev " + seiteRev;
    const nachsehen = async () => {
      if (document.hidden) return;
      try {
        const j = await (await Promise.reject(new Error("aus"))).json();
        if (typeof j?.rev === "number" && j.rev !== pcRev) { pcRev = j.rev; zeichneNeu(); }
      } catch {}
    };
    setInterval(nachsehen, 120000);
    document.addEventListener("visibilitychange", nachsehen);
    setTimeout(nachsehen, 1500);
  }
  function zeichneNeu() {
    if (!ui?.neu) return;
    const neu = eigeneSeite && seiteRev > 0 && pcRev > seiteRev;
    const sig = [neu, pcRev, boxen.some(bereit), merkStand].join();
    if (ui.neu.dataset.sig === sig) return;
    ui.neu.dataset.sig = sig;
    ui.neu.replaceChildren(...(neu ? [h("div", { class: "jbx-karte jbx-neu" },
      h("b", {}, `🔄 Nueva versión disponible (Rev ${pcRev})`),
      h("div", { class: "jbx-zeile" }, `Aquí todavía tienes la Rev ${seiteRev}. ` + (boxen.some(bereit) && merkStand === "an"
        ? "Al tocar se recarga la página; los altavoces se vuelven a conectar solos."
        : boxen.some(bereit)
        ? "Al tocar se recarga la página; luego toca una vez «🔄 … reconectar» en cada altavoz."
        : "Al tocar se recarga la página; solo tarda un momento.")),
      h("button", { type: "button", class: "accent jbx-gross", onclick: () => { ohneFrage = true; location.reload(); } },
        "🔄 Actualizar ahora"))] : []));
  }
  if (eigeneSeite) {
    try { document.documentElement.style.overscrollBehaviorY = "contain"; if (document.body) document.body.style.overscrollBehaviorY = "contain"; } catch {}
    addEventListener("beforeunload", e => { if (!ohneFrage && boxen.some(bereit)) { e.preventDefault(); e.returnValue = ""; } });
    addEventListener("beforeinstallprompt", e => { e.preventDefault(); installieren = e; zeichneApp(); });
    addEventListener("appinstalled", () => { installieren = null; zeichneApp(); toast("✅ «Altavoces» ya está como app en tu pantalla de inicio"); });
  }
  function zeichneApp() {
    if (!ui?.app) return;
    const zeigen = !!installieren && store("boxenAppNein") !== "1";
    ui.app.replaceChildren(...(zeigen ? [h("div", { class: "jbx-karte" },
      h("b", {}, "📲 Altavoces como app propia"),
      h("div", { class: "jbx-zeile" }, "Tendrás un icono dorado de altavoz en tu pantalla de inicio: un toque y estás aquí. Sin barra de direcciones, sin copiar nada."),
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "accent jbx-gross", onclick: async () => {
          const e = installieren; if (!e) return;
          try { await e.prompt(); const w = await e.userChoice; log(null, "App anlegen: " + w?.outcome); } catch (x) { log(null, "App anlegen ging nicht: " + x.message); }
          installieren = null; zeichneApp();
        } }, "📲 Añadir como app"),
        h("button", { type: "button", class: "jbx-knopf", onclick: () => { store("boxenAppNein", "1"); zeichneApp(); } }, "No, gracias")))] : []));
  }
  async function adresseKopieren() {
    try { await navigator.clipboard.writeText(chromeAdresse()); toast("📋 Dirección copiada: abre Chrome, toca la barra de direcciones arriba y pega"); }
    catch { toast("Dirección: " + chromeAdresse()); }
  }
  const APFEL = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const seitenAdresse = () => eigeneSeite ? location.href.split("#")[0] : chromeAdresse();
  function apfelKarte() {
    return h("div", { class: "jbx-karte fehler" },
      h("b", {}, "🍎 iPhone / iPad: el Bluetooth solo funciona con una app aparte"),
      h("div", { class: "jbx-zeile" }, "Apple no permite el Bluetooth en el navegador, ni en Safari ni en Chrome. Así funciona de todos modos:"),
      h("ol", { class: "jbx-schritte" },
        h("li", {}, "Descarga en la App Store la app gratuita «Bluefy – Web BLE Browser» (botón de abajo)."),
        h("li", {}, "Toca aquí «📋 Copiar dirección»."),
        h("li", {}, "Abre Bluefy, pega la dirección en la barra de arriba y ábrela."),
        h("li", {}, "Allí toca «➕ Conectar altavoz»; a partir de ahí todo funciona como se explica aquí.")),
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "accent jbx-gross", onclick: () => { location.href = "https://apps.apple.com/app/id1492822055"; } }, "🍎 Bluefy en la App Store"),
        h("button", { type: "button", class: "jbx-knopf jbx-breit", onclick: async () => {
          try { await navigator.clipboard.writeText(seitenAdresse()); toast("📋 Copiado: ahora pégalo arriba en Bluefy"); }
          catch { prompt("Copia esta dirección y pégala arriba en Bluefy:", seitenAdresse()); }
        } }, "📋 Copiar dirección")),
      h("p", { class: "jbx-klein" }, "Bluefy es un navegador gratuito de terceros de la App Store, no es nuestro. No podemos asegurar que todos los altavoces funcionen al cien por cien allí."));
  }
  function btFehlt() {
    if (!window.isSecureContext) return "El Bluetooth solo funciona con una dirección segura (https://…).";
    if (!navigator.bluetooth) return /iPhone|iPad/.test(navigator.userAgent)
      ? "En el iPhone el navegador no puede controlar altavoces Bluetooth; eso solo funciona con Chrome en Android."
      : "Este navegador no puede controlar altavoces Bluetooth. Abre esta página en Google Chrome (Android).";
    return "";
  }
  async function waehlen(b, alle, nurName) {
    const fehlt = btFehlt();
    if (fehlt) { toast(fehlt); return; }
    const bt = navigator.bluetooth;
    const filter = [{ services: [SVC] }, { namePrefix: "JBL" }, { namePrefix: "PartyBox" }];
    const extra = FUNK.map(s => ({ serviceData: [{ service: s }] })).concat([{ manufacturerData: [{ companyIdentifier: 0x0057 }] }]);
    let dev = null;
    const t0 = Date.now();
    log(b, nurName ? "Suche: nur „" + nurName + "“" : alle ? "Suche: alle Geräte" : "Suche: JBL-Boxen");
    try {
      try {
        dev = await bt.requestDevice(nurName ? { filters: [{ name: nurName }], optionalServices: DIENSTE }
          : alle ? { acceptAllDevices: true, optionalServices: DIENSTE }
          : { filters: filter.concat(extra), optionalServices: DIENSTE });
      } catch (e) {
        if (alle || e.name !== "TypeError") throw e;
        log(b, "Suche ohne Funk-Kennung (dieses Chrome kennt sie nicht): " + e.message);
        dev = await bt.requestDevice({ filters: filter, optionalServices: DIENSTE });
      }
    } catch (e) {
      if (e.name === "NotFoundError" && /cancel/i.test(e.message)) {
        log(b, `Liste ohne Auswahl zugemacht (nach ${Math.round((Date.now() - t0) / 1000)} s)`);
        if (Date.now() - t0 > 2500) { suchFehler = { art: "leer", text: "", i: b.i, alle: !!alle }; zeichne(); }
        return;
      }
      log(b, "Suche: " + e.name + " – " + e.message);
      const art = /globally disabled|not supported/i.test(e.message) ? "browser"
        : /adapter|not available|turned off|ausgeschaltet/i.test(e.message) ? "bt"
        : e.name === "SecurityError" || /permission|denied|disabled|blocked|not allowed/i.test(e.message) ? "erlaubnis"
        : e.name === "NotFoundError" ? "keine" : "sonst";
      suchFehler = { art, text: e.name + " – " + e.message };
      toast(art === "keine" ? "No se encontró ningún altavoz; arriba tienes consejos" : "No ha funcionado; arriba tienes lo que ayuda");
      zeichne();
      try { ui?.root.scrollIntoView({ block: "start", behavior: "smooth" }); } catch {}
      return;
    }
    if (!dev) return;
    suchFehler = null;
    const doppelt = boxen.find(x => x !== b && x.dev && x.dev.id === dev.id);
    if (doppelt) { toast(`Ese ya es el «Altavoz ${doppelt.i + 1}»; elige el otro`); return; }
    anmelden(b, dev);
    merken();
    await verbinden(b);
  }
  function anmelden(b, dev) {
    if (b.dev && b.dev !== dev) {
      try { b.dev.removeEventListener("gattserverdisconnected", b.wegH); } catch {}
      try { if (b.dev.gatt?.connected) b.dev.gatt.disconnect(); } catch {}
    }
    b.gen++;
    b.dev = dev; b.name = dev.name || "Altavoz " + (b.i + 1); b.gewollt = true; b.versuche = 0; b.status = "weg";
    b.vol = null; b.akku = null; b.produkt = ""; b.lesbar = false; b.leseFehler = false; b.schreibArt = "ohne";
    b.spielt = null; b.lied = ""; b.kuenstler = ""; b.quelle = null; b.party = null; b.partner = ""; b.mac = ""; b.lokal = null; b.spieltT = 0;
    dev.removeEventListener("gattserverdisconnected", b.wegH);
    dev.addEventListener("gattserverdisconnected", b.wegH);
  }
  function trennen(b) {
    const gen = b.gen + 1;
    try { b.dev?.removeEventListener("gattserverdisconnected", b.wegH); } catch {}
    try { if (b.dev?.gatt?.connected) b.dev.gatt.disconnect(); } catch {}
    log(b, "Getrennt (von Hand)");
    Object.assign(b, frisch(b.i));
    b.gen = gen;
    vergessen(b.i);
    zeichne();
  }
  const lesen = k => { try { const a = JSON.parse(store(k) || "[]"); return [0, 1].map(i => Array.isArray(a) && typeof a[i] === "string" ? a[i] : null); } catch { return [null, null]; } };
  const altIds = lesen("boxenIds"), altNamen = lesen("boxenNamen");
  function merken() {
    for (const b of boxen) {
      if (!b.dev) continue;
      const o = 1 - b.i;
      if (altIds[o] === b.dev.id) { altIds[o] = null; altNamen[o] = null; }
      altIds[b.i] = b.dev.id; altNamen[b.i] = b.dev.name || b.name || null;
    }
    store("boxenIds", JSON.stringify(altIds));
    store("boxenNamen", JSON.stringify(altNamen));
  }
  function vergessen(i) { altIds[i] = null; altNamen[i] = null; merken(); }
  let merkStand = "?";
  async function wiederfinden() {
    const bt = navigator.bluetooth;
    if (btFehlt()) return;
    if (typeof bt.getDevices !== "function") { merkStand = "aus"; zeichneMerk(); return; }
    let geraete = [];
    try { geraete = await bt.getDevices(); }
    catch (e) { log(null, "Gemerkte Boxen: " + e.message); merkStand = "aus"; zeichneMerk(); return; }
    merkStand = geraete.length ? "an" : "leer";
    log(null, geraete.length ? `Chrome hat sich ${geraete.length} Box(en) gemerkt` : "Chrome hat sich noch keine Boxen gemerkt – einmal verbinden, dann kommen sie von selbst");
    zeichneMerk();
    const ids = altIds;
    if (!ids.some(Boolean)) return;
    let selbst = 0;
    for (const b of boxen) {
      const dev = !b.dev && ids[b.i] ? geraete.find(g => g.id === ids[b.i]) : null;
      if (!dev) continue;
      anmelden(b, dev);
      log(b, "Gemerkt: „" + b.name + "“ – verbinde von selbst");
      selbstVerbinden(b);
      selbst++;
    }
    if (selbst) toast(selbst === 2 ? "🔄 Reconectando ambos altavoces…" : "🔄 Reconectando el altavoz…");
    zeichne();
  }
  async function selbstVerbinden(b) {
    const dev = b.dev, gen = b.gen;
    await verbinden(b);
    if (gen !== b.gen || bereit(b) || typeof dev?.watchAdvertisements !== "function") return;
    log(b, "Warte, bis sich die Box meldet …");
    const ac = new AbortController();
    const ende = setTimeout(() => ac.abort(), 30000);
    dev.addEventListener("advertisementreceived", () => {
      clearTimeout(ende); ac.abort();
      if (gen === b.gen && !bereit(b) && !b.verbindet) { b.gewollt = true; b.versuche = 0; verbinden(b); }
    }, { once: true });
    try { await dev.watchAdvertisements({ signal: ac.signal }); } catch (e) { log(b, "Lauschen: " + e.message); }
  }
  function zeichneMerk() {
    if (!ui?.merk) return;
    const zeigen = eigeneSeite && merkStand === "aus";
    const sig = String(zeigen);
    if (ui.merk.dataset.sig === sig) return;
    ui.merk.dataset.sig = sig;
    const flag = "chrome://flags/#enable-web-bluetooth-new-permissions-backend";
    ui.merk.replaceChildren(...(zeigen ? [h("details", { class: "jbx-karte jbx-koppel" },
      h("summary", {}, h("b", {}, "🔁 Reconectar los altavoces solos: ajuste único")),
      h("div", { class: "jbx-zeile" }, "Chrome olvida los altavoces en cuanto cierras la app. Con un interruptor en Chrome los recuerda y se conectan solos al abrirla, sin tocar nada."),
      h("ol", { class: "jbx-schritte" },
        h("li", {}, "Toca aquí «📋 Copiar dirección»."),
        h("li", {}, "Abre Chrome, toca la barra de direcciones arriba, pega y pulsa Intro."),
        h("li", {}, "Aparece resaltado en amarillo «Use the new permissions backend for Web Bluetooth». Toca «Default» debajo y elige «Enabled»."),
        h("li", {}, "Toca «Relaunch» (Reiniciar) abajo; Chrome se reinicia un momento."),
        h("li", {}, "Vuelve a abrir esta app y conecta ambos altavoces UNA vez más. A partir de ahí se conectan solos.")),
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "accent jbx-gross", onclick: async () => {
          try { await navigator.clipboard.writeText(flag); toast("📋 Copiado: ahora pégalo arriba en Chrome"); }
          catch { prompt("Copia esta dirección y pégala arriba en Chrome:", flag); }
        } }, "📋 Copiar dirección")),
      h("p", { class: "jbx-klein" }, "Es un interruptor de prueba oficial de Google. Solo hace que Chrome recuerde los altavoces que tú mismo elegiste. Para deshacerlo, vuelve a poner «Default»."))] : []));
  }
  async function verbinden(b) {
    if (!b.dev || (b.verbindet && b.verbindetGen === b.gen)) return;
    const gen = b.gen, alt = () => gen !== b.gen;
    Object.assign(b, { verbindet: true, verbindetGen: gen, status: "verbindet", fehler: "", tx: null, rx: null, lauscht: false,
      stumpf: false, gesendet: null, ziel: null, puffer: [], kette: Promise.resolve(), sendetLaut: false });
    zeichne();
    try {
      log(b, "Verbinde mit „" + b.name + "“ …");
      const server = await mitFrist(b.dev.gatt.connect(), 20000, "Die Box meldet sich nicht");
      if (alt()) return;
      let dienste = [];
      try { dienste = await server.getPrimaryServices(); } catch (e) { log(b, "Dienste: " + e.message); }
      log(b, "Dienste: " + (dienste.map(d => kurz(d.uuid)).join(", ") || "keine passenden"));
      let tx = null, rx = null;
      const hoeren = [];
      for (const d of dienste) {
        let chs = [];
        try { chs = await d.getCharacteristics(); } catch (e) { log(b, "  " + kurz(d.uuid) + ": " + e.message); }
        for (const c of chs) {
          const p = c.properties;
          log(b, "  " + kurz(d.uuid) + " › " + kurz(c.uuid) + ": " + ["read", "write", "writeWithoutResponse", "notify", "indicate"].filter(k => p[k]).join(" "));
          if (c.uuid === TX && !tx) tx = c;
          if (c.uuid === RX && !rx) rx = c;
          if ((c.uuid === RX || c.uuid === TX) && (p.notify || p.indicate)) hoeren.push(c);
        }
      }
      if (alt()) return;
      if (!tx) throw Object.assign(new Error("ninguna entrada de control conocida"), { art: "unbekannt" });
      b.tx = tx; b.rx = rx;
      for (const c of new Set([rx, ...hoeren].filter(Boolean))) {
        c.removeEventListener("characteristicvaluechanged", b.wertH);
        c.addEventListener("characteristicvaluechanged", b.wertH);
      }
      for (const c of hoeren) {
        try { await c.startNotifications(); b.lauscht = true; log(b, "Höre mit auf " + kurz(c.uuid)); }
        catch (e) { log(b, "Mithören auf " + kurz(c.uuid) + " geht nicht: " + e.name + " – " + e.message); }
      }
      if (alt()) return;
      b.status = "wartet";
      zeichne();
      await warte(2300);
      if (alt()) return;
      if (!b.dev.gatt.connected) throw new Error("la conexión se cortó enseguida");
      b.status = "bereit"; b.versuche = 0;
      log(b, "Bereit" + (b.lauscht ? "" : " (nur senden)"));
      zeichne();
      const vorher = b.letzteAntwort;
      b.schreibArt = "ohne";
      senden(b, 0x11, 0x00).catch(() => {});
      senden(b, 0x41, 0x00).catch(() => {});
      if (!b.lauscht) nachlesen(b);
      setTimeout(() => {
        if (alt() || !bereit(b) || b.letzteAntwort !== vorher) return;
        b.schreibArt = "mit";
        log(b, "Keine Antwort „ohne Rückmeldung“ – probiere „mit Rückmeldung“");
        if (b.ziel !== null) { b.gesendet = null; lautSetzen(b, b.ziel); }
        senden(b, 0x11, 0x00).catch(() => {});
        senden(b, 0x41, 0x00).catch(() => {});
        if (!b.lauscht) nachlesen(b);
      }, 1800);
      setTimeout(() => {
        if (alt() || !bereit(b) || b.letzteAntwort !== vorher) return;
        b.stumpf = true;
        b.schreibArt = "beide";
        log(b, "Keine Antwort von der Box – schicke ab jetzt jeden Befehl auf beide Arten");
        if (b.lauscht) { b.lauscht = false; nachlesen(b); }
        if (b.ziel !== null) { b.gesendet = null; lautSetzen(b, b.ziel); }
        zeichne();
      }, 4500);
      setTimeout(() => { if (!alt()) angleichen(b); }, 1500);
    } catch (e) {
      if (alt()) return;
      log(b, "✗ " + (e.name && e.name !== "Error" ? e.name + ": " : "") + e.message);
      b.status = "fehler";
      b.fehler = fehlerText(e);
      try { if (b.dev?.gatt?.connected) b.dev.gatt.disconnect(); } catch {}
    } finally {
      if (!alt()) b.verbindet = false;
      zeichne();
    }
  }
  function fehlerText(e) {
    const m = String(e?.message || e);
    if (e?.art === "unbekannt") return "Este altavoz no entiende las órdenes que conoce esta página. Envía el registro (en «Más…») a quien te pasó esta página.";
    if (/meldet sich nicht|timed? ?out/i.test(m)) return "El altavoz no responde. ¿Está encendido y cerca, y JBL One totalmente cerrada? Entonces toca «↻ Conectar otra vez».";
    return "No se pudo conectar (" + m + "). Suele ayudar: cerrar JBL One por completo y luego tocar «↻ Conectar otra vez».";
  }
  function weg(b) {
    log(b, "Verbindung getrennt");
    b.tx = null; b.rx = null; b.lauscht = false; b.sendetLaut = false;
    if (b.verbindet) return;
    if (b.status === "fehler" || !b.gewollt) { zeichne(); return; }
    b.status = "weg";
    zeichne();
    if (b.versuche < 3 && document.visibilityState === "visible") {
      b.versuche++;
      const gen = b.gen;
      setTimeout(() => { if (gen === b.gen && b.status === "weg" && b.gewollt) verbinden(b); }, 1500 * b.versuche);
    }
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    for (const b of boxen) if (b.dev && b.gewollt && b.status === "weg" && !b.verbindet) { b.versuche = 0; verbinden(b); }
    btPruefen();
  });
  function inKette(b, fn) { const job = b.kette.catch(() => {}).then(fn); b.kette = job; return job; }
  const senden = (b, ...daten) => inKette(b, () => schreiben(b, Uint8Array.of(0xAA, ...daten), false, false));
  const sendenStill = (b, ...daten) => inKette(b, () => schreiben(b, Uint8Array.of(0xAA, ...daten), true, false));
  const sendenEinmal = (b, ...daten) => inKette(b, () => schreiben(b, Uint8Array.of(0xAA, ...daten), false, true));
  async function schreiben(b, bytes, still, einmal) {
    const c = b.tx;
    if (!c || !b.dev?.gatt?.connected) throw new Error("no conectado");
    const ohneGeht = !!(c.properties.writeWithoutResponse && c.writeValueWithoutResponse);
    const mitGeht = !!(c.properties.write && c.writeValueWithResponse);
    const art = b.schreibArt;
    if (!still) log(b, "→ " + hex(bytes) + (art === "ohne" ? "" : " (" + art + ")"));
    const ohne = async () => { await c.writeValueWithoutResponse(bytes); await warte(40); };
    try {
      if (art === "beide" && ohneGeht && mitGeht && !einmal) { await ohne(); await c.writeValueWithResponse(bytes); }
      else if (art !== "mit" && ohneGeht) await ohne();
      else if (mitGeht) await c.writeValueWithResponse(bytes);
      else if (ohneGeht) await ohne();
      else await c.writeValue(bytes);
    } catch (e) { log(b, "✗ Senden " + hex(bytes) + ": " + e.message); throw e; }
  }
  function nachlesen(b) {
    const c = b.rx;
    if (!c || !c.properties.read || b.leseFehler) return Promise.resolve();
    return inKette(b, async () => {
      await warte(300);
      b.gelesen = false;
      try {
        const dv = await c.readValue();
        if (!b.gelesen && dv?.byteLength) empfang(b, dv);
      } catch (e) { b.leseFehler = true; log(b, "Auslesen geht nicht: " + e.message); }
    });
  }
  function empfang(b, dv) {
    b.gelesen = true;
    const neu = Array.from(new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength));
    const roh = hex(neu);
    if (roh !== b.roh) log(b, "← " + roh);
    b.roh = roh;
    b.letzteAntwort = Date.now();
    if (b.stumpf) b.stumpf = false;
    let buf = Date.now() - b.pufferT > 1500 ? [] : b.puffer;
    buf = buf.concat(neu);
    b.pufferT = Date.now();
    for (;;) {
      const s = buf.indexOf(0xAA);
      if (s < 0) { buf = []; break; }
      if (s) buf = buf.slice(s);
      if (buf.length < 3) break;
      const cmd = buf[1], lang = cmd >= 0xE1 && cmd <= 0xE3, kopf = lang ? 4 : 3;
      if (buf.length < kopf) break;
      const len = lang ? (buf[2] << 8) | buf[3] : buf[2];
      if (buf.length < kopf + len) break;
      try { rahmen(b, cmd, buf.slice(kopf, kopf + len)); } catch (e) { log(b, "Lesefehler: " + e.message); }
      buf = buf.slice(kopf + len);
    }
    b.puffer = buf.length > 600 ? [] : buf;
    zeichne();
  }
  function felder(d) {
    for (const ab of [1, 0]) {
      const m = new Map();
      let i = ab, ok = true;
      while (i < d.length) {
        if (i + 2 > d.length || i + 2 + d[i + 1] > d.length) { ok = false; break; }
        m.set(d[i], d.slice(i + 2, i + 2 + d[i + 1]));
        i += 2 + d[i + 1];
      }
      if (ok && m.size) return m;
    }
    return new Map();
  }
  function rahmen(b, cmd, d) {
    if (cmd === 0x00) { if (d.length >= 2 && d[1] !== 0) log(b, "Box lehnt Befehl " + hex([d[0]]) + " ab (" + hex([d[1]]) + ")"); return; }
    const text = v => { try { return new TextDecoder().decode(new Uint8Array(v)).replace(/\0/g, "").trim(); } catch { return ""; } };
    if (cmd === 0x42) {
      const f = felder(d);
      if (f.has(0x41) && f.get(0x41).length) {
        b.spielt = f.get(0x41)[0]; b.lokal = null;
        if (b.spielt === 2) b.spieltT = Date.now();
      }
      if (f.has(0x44)) b.lied = text(f.get(0x44));
      if (f.has(0x45)) b.kuenstler = text(f.get(0x45));
      if (f.has(0x43) && f.get(0x43).length) b.stumm = f.get(0x43)[0] === 1;
      if (f.has(0x42) && f.get(0x42).length) lautVonBox(b, f.get(0x42)[0]);
      return;
    }
    if (cmd === 0x12) {
      const f = felder(d);
      const a = f.get(0x33)?.[0];
      if (a !== undefined) b.akku = a === 0xF0 ? { netz: true } : { prozent: Math.min(100, a & 0x7F), strom: !!(a & 0x80) };
      if (f.has(0x31)) b.produkt = hex(f.get(0x31)).replace(/ /g, "");
      if (f.has(0x36) && f.get(0x36).length) b.quelle = f.get(0x36)[0];
      if (f.has(0x37) && f.get(0x37).length === 6) b.mac = hex(f.get(0x37)).replace(/ /g, ":");
      if (f.has(0x39) && f.get(0x39).length) {
        const p = f.get(0x39)[0];
        if (p !== b.party) log(b, "Kopplung mit der anderen Box: " + (["aus", "koppelt …", "gekoppelt"][p] || p));
        b.party = p;
      }
      if (f.has(0xC1)) { const n = text(f.get(0xC1)); if (n) b.name = n; }
      return;
    }
    if (cmd === 0x85 && d.length === 6) {
      b.partner = hex(d).replace(/ /g, ":");
      log(b, "Gemerkter Partner: " + (b.partner === "FF:FF:FF:FF:FF:FF" ? "keiner" : b.partner));
    }
  }
  function lautVonBox(b, v) {
    if (v > MAX) return;
    if (!b.lauscht && !b.lesbar) { b.lesbar = true; log(b, "Auslesen klappt – die Seite fragt den Stand alle 2,5 s selbst ab"); }
    const t = Date.now();
    if (b.sendetLaut || t - b.selbstT < 2000) return;
    b.kuerzlich = b.kuerzlich.filter(k => t - k.t < 4000);
    const echo = b.kuerzlich.some(k => k.v === v);
    const vorher = b.vol;
    b.vol = v;
    if (!b.sendetLaut) b.gesendet = v;
    if (echo || vorher === v) return;
    if (vorher === null) {
      const o = andere(b);
      if (!bereit(o) || o.vol === null) { gemeinsam = klemm(v - ausgleich[b.i]); store("boxenM", String(gemeinsam)); }
      return;
    }
    log(b, "An der Box verstellt auf " + v);
    b.ziel = null;
    gemeinsam = klemm(v - ausgleich[b.i]);
    store("boxenM", String(gemeinsam));
    const o = andere(b);
    if (mitziehen() && bereit(o)) { log(o, "🔗 zieht mit"); lautSetzen(o, gemeinsam + ausgleich[o.i]); }
  }
  function lautSetzen(b, v) {
    v = klemm(v);
    b.ziel = v; b.vol = v; b.selbstT = Date.now();
    b.kuerzlich.push({ v, t: Date.now() });
    if (b.kuerzlich.length > 60) b.kuerzlich.splice(0, b.kuerzlich.length - 60);
    if (b.sendetLaut || !bereit(b)) return;
    b.sendetLaut = true;
    (async () => {
      try {
        while (bereit(b) && b.ziel !== null && b.ziel !== b.gesendet) {
          const w = b.ziel;
          await senden(b, 0x43, 0x04, 0x00, 0x42, 0x01, w);
          b.gesendet = w; b.selbstT = Date.now();
        }
      } catch { b.gesendet = null; }
      finally { b.sendetLaut = false; }
    })();
  }
  function alleSetzen(m) {
    gemeinsam = klemm(m);
    store("boxenM", String(gemeinsam));
    for (const b of fertig()) lautSetzen(b, gemeinsam + ausgleich[b.i]);
    zeichne();
  }
  function angleichen(b) {
    const o = andere(b);
    if (!mitziehen() || !bereit(b) || !bereit(o)) return;
    const quelle = o.vol !== null && b.vol !== null ? (o.vol - ausgleich[o.i] <= b.vol - ausgleich[b.i] ? o : b)
      : o.vol !== null ? o : b.vol !== null ? b : null;
    if (!quelle) return;
    const ziel = andere(quelle);
    gemeinsam = klemm(quelle.vol - ausgleich[quelle.i]);
    store("boxenM", String(gemeinsam));
    const soll = klemm(gemeinsam + ausgleich[ziel.i]);
    if (ziel.vol === soll) return;
    lautSetzen(ziel, soll);
    log(ziel, "Angeglichen an Box " + (quelle.i + 1) + ": " + soll);
    toast(`🔗 Altavoz ${ziel.i + 1} puesto al mismo volumen (${prozent(soll)} %)`);
    zeichne();
  }
  function stummSchalten() {
    const da = fertig();
    const an = !da.some(b => b.stumm);
    for (const b of da) { b.stumm = an; senden(b, 0x43, 0x04, 0x00, 0x43, 0x01, an ? 1 : 0).catch(() => {}); }
    zeichne();
  }
  function ausgleichen(b, d) {
    ausgleich[b.i] = Math.max(-12, Math.min(12, ausgleich[b.i] + d));
    store("boxenAus" + b.i, String(ausgleich[b.i]));
    if (bereit(b)) lautSetzen(b, gemeinsam + ausgleich[b.i]);
    zeichne();
  }
  function anAlle(text, ...befehle) {
    const da = fertig();
    if (!da.length) { toast("Primero conecta un altavoz arriba"); return; }
    for (const b of da) for (const bef of befehle) senden(b, ...bef).catch(() => {});
    toast(text + (da.length === 2 ? " – enviado a ambos altavoces" : " – enviado al altavoz " + (da[0].i + 1) + ""));
  }
  const LICHT_AN = [0x33, 0x04, 0x00, 0x99, 0x01, 0x01];
  const licht = an => an ? anAlle("💡 Luces encendidas", LICHT_AN)
    : anAlle("🌑 Luces apagadas", [0x33, 0x04, 0x00, 0x99, 0x01, 0x00], [0x33, 0x04, 0x00, 0x31, 0x01, 0x00]);
  const muster = (m, name) => anAlle("✨ Efecto «" + name + "“", LICHT_AN, [0x33, 0x04, 0x00, 0x31, 0x01, m]);
  const farbe = (r, g, bl, name) => anAlle("🎨 " + name, LICHT_AN, [0x33, 0x09, 0x00, 0x36, 0x01, 0x01, 0x32, 0x03, r, g, bl]);
  let liedWahl = null;
  function musikBox() {
    const da = fertig();
    if (!da.length) return null;
    const gewaehlt = liedWahl !== null ? da.find(b => b.i === liedWahl) : null;
    if (gewaehlt) return gewaehlt;
    const wert = b => (b.spielt === 2 ? 40 : b.spielt === null ? 20 : b.spielt === 1 ? 10 : 0) + (b.quelle === 1 ? 5 : 0);
    return da.slice().sort((x, y) => wert(y) - wert(x) || (y.spieltT || 0) - (x.spieltT || 0) || x.i - y.i)[0];
  }
  function liedUmschalten() {
    const da = fertig();
    if (da.length < 2) return;
    const jetzt = musikBox();
    liedWahl = andere(jetzt).i;
    const z = boxen[liedWahl];
    toast(`Los botones de canción van ahora al altavoz ${z.i + 1} (${z.name})`);
    log(null, "Lieder-Tasten von Hand an Box " + (z.i + 1));
    zeichneLaut();
  }
  function lied(code, text) {
    const b = musikBox();
    if (!b) { toast("Primero conecta un altavoz arriba"); return; }
    sendenEinmal(b, 0x43, 0x04, 0x00, 0x41, 0x01, code).catch(() => {});
    if (code === 1) b.lokal = 1; else if (code === 2) b.lokal = 2;
    toast(text + " – enviado al altavoz " + (b.i + 1));
    setTimeout(() => { if (bereit(b)) { sendenStill(b, 0x41, 0x00).catch(() => {}); if (!b.lauscht) nachlesen(b); } }, 900);
    zeichneLaut();
  }
  const liedStand = b => b ? (b.lokal ?? b.spielt ?? 2) : 2;
  function liedPause() {
    const s = liedStand(musikBox());
    if (s === 0 || s === 1) lied(2, "▶ Sigue sonando");
    else lied(1, "⏸ Pausa");
  }
  setInterval(() => {
    takt++;
    for (const b of boxen) {
      if (!bereit(b) || b.sendetLaut) continue;
      if (!b.lauscht && b.lesbar && document.visibilityState === "visible") { sendenStill(b, 0x41, 0x00).catch(() => {}); nachlesen(b); }
      else if (takt % 2 === 0) sendenStill(b, 0xEA, 0x00).catch(() => {});
    }
  }, 2500);
  function btPruefen() {
    try {
      navigator.bluetooth?.getAvailability?.().then(da => {
        if (btStand !== da) { btStand = da; log(null, "Chrome: Bluetooth erreichbar = " + (da ? "ja" : "nein")); }
        const nein = !da;
        if (ui && ui.btNichtDa !== nein) { ui.btNichtDa = nein; zeichne(); }
      }).catch(e => log(null, "Chrome: Bluetooth-Abfrage ging nicht – " + e.message));
    } catch {}
    try {
      navigator.permissions?.query?.({ name: "bluetooth" })
        .then(p => { if (p.state !== erlaubnisStand) { erlaubnisStand = p.state; log(null, "Chrome-Erlaubnis Bluetooth: " + p.state); } })
        .catch(() => {});
    } catch {}
  }
  try { navigator.bluetooth?.addEventListener?.("availabilitychanged", btPruefen); } catch {}
  async function kopieren() {
    const kopf = ["Boxen-Protokoll " + new Date().toLocaleString("es-ES") + (eigeneSeite ? " (eigene Seite)" : ""), navigator.userAgent,
      "Browser: " + (navigator.userAgentData?.brands?.map(m => m.brand + " " + m.version).join(", ") || "?") + " · echtes Chrome: " + inChrome(),
      `Offen ${matchMedia("(display-mode: standalone)").matches ? "als App" : "im Browser"} · Bluetooth erreichbar laut Chrome: ${btStand === null ? "?" : btStand ? "ja" : "nein"}`
        + ` · Erlaubnis: ${erlaubnisStand || "?"}${suchFehler ? " · Letzter Fehler: " + suchFehler.text : ""}`,
      ...boxen.map(b => `Box ${b.i + 1}: ${b.dev ? b.name : "–"} · ${b.status}${b.produkt ? " · Produkt " + b.produkt : ""}`
        + `${b.vol !== null ? " · Lautstärke " + b.vol : ""}${b.lauscht ? " · hört mit" : ""}${b.lesbar ? " · auslesbar" : ""}`
        + `${b.dev ? " · schreibt " + b.schreibArt : ""}${b.quelle !== null ? " · Quelle " + b.quelle : ""}${b.spielt !== null ? " · spielt " + b.spielt : ""}`
        + `${b.party !== null ? " · Kopplung " + b.party : ""}${b.partner ? " · Partner " + b.partner : ""}`),
      `Gemeinsam ${gemeinsam} · Ausgleich ${ausgleich.join("/")} · Mitziehen ${mitziehen() ? "an" : "aus"}`];
    const text = kopf.concat("", protokoll).join("\n");
    try { await navigator.clipboard.writeText(text); toast("📋 Copiado: ahora pégalo en un mensaje"); }
    catch {
      if (ui) { ui.mehr.open = true; ui.log.hidden = false; ui.log.textContent = text; getSelection()?.selectAllChildren(ui.log); ui.log.scrollIntoView({ block: "center" }); }
      toast("Selecciona y copia el texto de abajo");
    }
  }
  function zeigeLog() {
    if (!ui || ui.log.hidden || !ui.root.isConnected) return;
    ui.log.textContent = protokoll.slice(-120).join("\n") || "(todavía vacío)";
    ui.log.scrollTop = ui.log.scrollHeight;
  }
  function render(view) {
    stil();
    ui = { root: h("div", { class: "jbx" }), zieht: false, btNichtDa: false };
    view.replaceChildren(ui.root);
    ui.hilfe = h("div", { class: "jbx-hilfe" });
    ui.karten = h("div");
    ui.titel = h("div", { class: "jbx-titel" });
    ui.zahl = h("div", { class: "jbx-zahl" });
    ui.regler = h("input", { type: "range", min: "0", max: String(MAX), step: "1", class: "jbx-regler", "aria-label": "Volumen de ambos altavoces" });
    const los = () => { ui.zieht = false; zeichneLaut(); };
    ui.regler.addEventListener("pointerdown", () => { ui.zieht = true; });
    for (const ev of ["pointerup", "pointercancel", "change"]) ui.regler.addEventListener(ev, los);
    ui.regler.addEventListener("input", () => alleSetzen(Number(ui.regler.value)));
    ui.leiser = h("button", { class: "jbx-gross", type: "button", onclick: () => alleSetzen(gemeinsam - 1) }, "🔉 Bajar");
    ui.lauter = h("button", { class: "jbx-gross", type: "button", onclick: () => alleSetzen(gemeinsam + 1) }, "🔊 Subir");
    ui.stumm = h("button", { class: "jbx-stumm", type: "button", onclick: stummSchalten }, "🔇 Silencio");
    ui.mitz = h("input", { type: "checkbox" });
    ui.mitz.checked = mitziehen();
    ui.mitz.addEventListener("change", () => {
      store("boxenMitziehen", ui.mitz.checked ? "1" : "0");
      toast(ui.mitz.checked ? "🔗 Sincronizar activado" : "Sincronizar desactivado: cada altavoz se queda como lo pongas en su botón");
    });
    ui.lautHinweis = h("p", { class: "jbx-klein" });
    ui.liedZeile = h("div", { class: "jbx-lied" });
    ui.zurueck = h("button", { class: "jbx-knopf", type: "button", onclick: () => lied(3, "⏮ Canción anterior") }, "⏮ Atrás");
    ui.pause = h("button", { class: "jbx-knopf", type: "button", onclick: liedPause }, "⏸ Pausa");
    ui.weiter = h("button", { class: "jbx-knopf", type: "button", onclick: () => lied(4, "⏭ Siguiente canción") }, "⏭ Siguiente");
    const laut = h("section", { class: "jbx-laut" }, ui.titel, ui.zahl, ui.regler,
      h("div", { class: "jbx-reihe" }, ui.leiser, ui.lauter), ui.stumm,
      ui.liedZeile, h("div", { class: "jbx-reihe jbx-medien" }, ui.zurueck, ui.pause, ui.weiter),
      ui.liedZiel = h("div", { class: "jbx-liedziel" },
        ui.liedZielText = h("span", {}),
        ui.liedZielKnopf = h("button", { type: "button", class: "jbx-knopf", onclick: liedUmschalten }, "")),
      h("label", { class: "jbx-mitz" }, ui.mitz, h("span", {}, h("b", {}, "🔗 Sincronizar"),
        " – si giras el botón de un altavoz (o pulsas los botones de volumen del móvil), el otro lo sigue.")),
      ui.lautHinweis);
    ui.koppel = h("details", { class: "jbx-karte jbx-koppel" },
      h("summary", {}, h("b", {}, "🎶 Sonar en ambos altavoces a la vez: así se hace")),
      h("div", { class: "jbx-zeile" }, "El móvil siempre envía la música a un solo altavoz; ninguna app puede cambiarlo. Los altavoces iguales suelen poder emparejarse con un botón (en JBL, p. ej., «Party Boost», «TWS» o «Auracast», pero solo dentro del mismo tipo). Si no son compatibles, ayuda un cable."),
      h("div", { class: "jbx-zeile" }, h("b", {}, "Así sale por los dos:"), " un cable de audio de 3,5 mm con clavija en ambos extremos (p. ej., de 3 a 5 m)."),
      h("ol", { class: "jbx-schritte" },
        h("li", {}, "Un extremo en el altavoz que tiene salida (la toma para pasar el sonido, a menudo «OUT» o «IN/OUT»; viene en el manual)."),
        h("li", {}, "El otro extremo en el segundo altavoz, toma «AUX» o «AUX IN»."),
        h("li", {}, "En el móvil, envía la música al primer altavoz (el de la salida): desliza el menú rápido → toca el icono de altavoz del reproductor → elige ese altavoz."),
        h("li", {}, "Sube y baja el volumen como siempre con el control grande de arriba: ajusta los dos. Si el segundo altavoz suena más bajo: «Más…» → Equilibrio → «+» en él.")),
      h("div", { class: "jbx-klein" }, "Siguiente / anterior / pausa van entonces al primer altavoz, que se lo pasa al móvil."));
    ui.ausgleich = h("div");
    ui.verb = h("div");
    ui.log = h("pre", { class: "jbx-log", hidden: "" });
    const mehr = ui.mehr = h("details", { class: "jbx-mehr" }, h("summary", {}, "Más…"),
      h("h4", {}, "⚖️ Equilibrio"),
      h("p", { class: "jbx-klein" }, "¿Un altavoz suena más fuerte que el otro? Ajusta aquí uno un poco más bajo o más alto; el control grande moverá los dos manteniendo esa diferencia."),
      ui.ausgleich,
      h("h4", {}, "💡 Luces (para probar)"), lichtTeil(),
      h("h4", {}, "🔌 Conexión"), ui.verb,
      h("h4", {}, "📋 Registro"),
      h("p", { class: "jbx-klein" }, "¿Algo no funciona? Copia el registro y envíaselo a quien te pasó esta página: ahí pone lo que respondieron los altavoces."),
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "jbx-knopf", onclick: kopieren }, "📋 Copiar"),
        h("button", { type: "button", class: "jbx-knopf", onclick: () => { ui.log.hidden = !ui.log.hidden; zeigeLog(); } }, "👁 Mostrar")),
      ui.log);
    ui.app = h("div");
    ui.neu = h("div", { class: "jbx-neubox" });
    ui.merk = h("div");
    ui.root.append(ui.neu, ui.app, ui.hilfe, ui.karten, ui.merk, laut, ui.koppel, mehr);
    zeichneNeu();
    zeichneApp();
    zeichne();
    btPruefen();
    if (!gesucht) { gesucht = true; wiederfinden(); }
  }
  function lichtTeil() {
    return h("div", {},
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "jbx-knopf", onclick: () => licht(true) }, "💡 Luces encendidas"),
        h("button", { type: "button", class: "jbx-knopf", onclick: () => licht(false) }, "🌑 Luces apagadas")),
      h("p", { class: "jbx-klein" }, "Efectos (no todos los altavoces conocen todos; si uno se queda a oscuras, prueba otro):"),
      h("div", { class: "jbx-muster" }, ...MUSTER.map(([m, name]) => h("button", { type: "button", onclick: () => muster(m, name) }, name))),
      h("p", { class: "jbx-klein" }, "Color:"),
      h("div", { class: "jbx-farben" }, ...FARBEN.map(([name, r, g, bl]) => h("button", {
        type: "button", class: "jbx-farbe", title: name, "aria-label": "Color " + name, style: `background:rgb(${r},${g},${bl})`,
        onclick: () => farbe(r, g, bl, name) }))));
  }
  function karte(b) {
    const zust = { leer: ["⚪", "Ningún altavoz conectado todavía"], verbindet: ["🟡", "Conectando…"], wartet: ["🟡", "Casi listo…"],
                   bereit: ["🟢", "Conectado"], weg: ["🟠", "Conexión perdida"], fehler: ["🔴", "Ahora mismo no funciona"] }[b.status] || ["⚪", ""];
    const teile = [];
    if (b.status === "bereit") {
      const info = [b.vol !== null ? "Volumen " + prozent(b.vol) + " %" : "Volumen aún desconocido"];
      if (b.stumm) info.push("🔇 silenciado");
      if (b.spielt === 2) info.push("🎵 Suena música");
      else if ((b.spielt === 1 || b.spielt === 0) && fertig().length === 2 && musikBox() !== b) info.push("🔇 no recibe música del móvil");
      else if (b.spielt === 1) info.push("⏸ Pausa");
      if (b.party === 2) info.push("🔗 emparejado");
      if (b.akku) info.push(b.akku.netz ? "🔌 enchufado" : "🔋 " + b.akku.prozent + " %" + (b.akku.strom ? " ⚡" : ""));
      teile.push(h("div", { class: "jbx-zeile" }, info.join(" · ")));
      if (b.stumpf) teile.push(h("div", { class: "jbx-warn" }, "⚠ El altavoz no responde; la página le envía ahora cada orden de dos formas. Si el control sigue sin hacer nada, seguramente JBL One aún lo tiene ocupado: Ajustes del móvil → Aplicaciones → Administrar aplicaciones → JBL One → «Forzar detención», y luego «↻ Conectar otra vez»."));
    }
    if (b.status === "fehler") teile.push(h("div", { class: "jbx-warn" }, b.fehler));
    if (b.status === "weg") teile.push(h("div", { class: "jbx-zeile" }, "Lo vuelvo a intentar enseguida, o toca «↻ Conectar otra vez»."));
    const knoepfe = [];
    const alt = b.status === "leer" ? altNamen[b.i] : null;
    if (alt) {
      teile.push(h("div", { class: "jbx-zeile" }, "Toca una vez: en la lista de Chrome solo aparecerá este altavoz; tócalo."));
      knoepfe.push(h("button", { class: "accent jbx-gross", type: "button", onclick: () => waehlen(b, false, alt) }, "🔄 „" + alt + "» reconectar"),
        h("button", { class: "jbx-knopf jbx-breit", type: "button", onclick: () => waehlen(b) }, "🔍 Elegir otro altavoz"));
    }
    else if (b.status === "leer") knoepfe.push(h("button", { class: "accent jbx-gross", type: "button", onclick: () => waehlen(b) }, "➕ Conectar altavoz"),
      h("button", { class: "jbx-knopf jbx-breit", type: "button", onclick: () => waehlen(b, true) }, "📋 ¿No aparece el altavoz? Mostrar todos los dispositivos"));
    else if (b.status === "weg" || b.status === "fehler" || b.stumpf)
      knoepfe.push(h("button", { class: "jbx-knopf", type: "button", onclick: () => { b.gewollt = true; b.versuche = 0; b.verbindet = false; b.gen++; verbinden(b); } }, "↻ Conectar otra vez"),
                   h("button", { class: "jbx-knopf", type: "button", onclick: () => waehlen(b) }, "🔍 Buscar de nuevo"));
    else if (b.status === "verbindet") knoepfe.push(h("button", { class: "jbx-knopf", type: "button", onclick: () => waehlen(b) }, "🔍 Buscar de nuevo"));
    return h("div", { class: "jbx-karte " + b.status },
      h("div", { class: "jbx-kopf" }, h("span", {}, alt ? "🟠" : zust[0]), h("b", {}, "Altavoz " + (b.i + 1) + (b.dev ? ": " + b.name : alt ? ": " + alt : ""))),
      h("div", { class: "jbx-zust" }, alt ? "Ahora no está conectado (p. ej., tras recargar)" : zust[1]),
      ...teile,
      knoepfe.length ? h("div", { class: "jbx-reihe" }, ...knoepfe) : null);
  }
  function fehlerKarte(f) {
    const genau = f.text ? h("div", { class: "jbx-klein" }, "Mensaje exacto: " + f.text) : null;
    const fehlertext = h("button", { type: "button", class: "jbx-knopf", onclick: kopieren }, "📋 Copiar texto del error");
    if (f.art === "browser" && inChrome() === true) return h("div", { class: "jbx-karte fehler" },
      h("b", {}, "⚠ Chrome ha desactivado el Bluetooth aquí"),
      h("div", { class: "jbx-zeile" }, "Aquí no se puede activar. Lo mejor es abrir esta página en Google Chrome."),
      genau, h("div", { class: "jbx-reihe" }, fehlertext));
    if (f.art === "browser") return h("div", { class: "jbx-karte fehler" },
      h("b", {}, "⚠ Aquí dentro no funciona el Bluetooth"),
      h("div", { class: "jbx-zeile" }, eigeneSeite ? "Este navegador tiene el Bluetooth desactivado. En Google Chrome sí funciona:"
        : "Este navegador tiene el Bluetooth desactivado. En Google Chrome sí funciona:"),
      h("div", { class: "jbx-reihe" }, h("button", { type: "button", class: "accent jbx-gross", onclick: adresseKopieren }, "📋 Copiar dirección para Chrome")),
      h("ol", { class: "jbx-schritte" },
        h("li", {}, "Toca el botón grande: la dirección queda copiada."),
        h("li", {}, "Abre la app Google Chrome (el icono de colores de Chrome)."),
        h("li", {}, "Toca la barra de direcciones arriba, mantén pulsado → «Pegar» → en el teclado, «Ir» o ➜."),
        h("li", {}, "Se abre la misma página en Chrome. Allí toca «➕ Conectar altavoz».")),
      h("div", { class: "jbx-klein" }, "Consejo: en esta página en Chrome toca «📲 Añadir como app» (o ⋮ → «Instalar app»); así tendrás tu propio icono dorado y no tendrás que copiar nunca más."),
      h("div", { class: "jbx-reihe" }, fehlertext),
      genau);
    if (f.art === "leer") {
      const b = boxen[f.i] || boxen[0];
      return h("div", { class: "jbx-karte fehler" }, h("b", {}, f.alle ? "🔍 ¿Tampoco aparece en «Todos los dispositivos»?" : "🔍 ¿No hay ningún altavoz en la lista?"),
        h("ol", { class: "jbx-schritte" },
          h("li", {}, "Cierra JBL One del todo; deslizarla a menudo no basta, la app retiene los altavoces en segundo plano: Ajustes del móvil → Aplicaciones → Administrar aplicaciones → JBL One → «Forzar detención»."),
          h("li", {}, f.alle ? "Luego toca otra vez «Mostrar todos los dispositivos» y espera unos segundos a que se llene la lista."
            : "Luego toca «📋 Mostrar todos los dispositivos» y espera unos segundos. Puede que el altavoz tenga otro nombre (p. ej., «JBL PartyBox…» o solo un número)."),
          h("li", {}, "¿Sigue sin aparecer? Apaga y enciende el altavoz y vuelve a buscar. La conexión de música con el móvil puede quedarse.")),
        h("div", { class: "jbx-reihe" },
          h("button", { type: "button", class: "accent jbx-gross", onclick: () => { suchFehler = null; waehlen(b, true); } }, `📋 Mostrar todos los dispositivos (altavoz ${b.i + 1})`),
          fehlertext,
          h("button", { type: "button", class: "jbx-knopf", onclick: () => { suchFehler = null; zeichne(); } }, "✕ Ocultar")));
    }
    const kopf = { bt: "⚠ Chrome no llega al Bluetooth ahora mismo", erlaubnis: "⚠ Chrome aún no tiene permiso para usar el Bluetooth aquí",
                   keine: "🔍 No se encontró ningún altavoz", sonst: "⚠ La búsqueda no funcionó" }[f.art] || "⚠ La búsqueda no funcionó";
    const schritte = f.art === "keine" ? [
      "¿Están los dos altavoces encendidos y cerca?",
      "Cierra JBL One del todo: Ajustes del móvil → Aplicaciones → Administrar aplicaciones → JBL One → «Forzar detención» (deslizarla a menudo no basta).",
      "Busca de nuevo, mejor con «📋 Mostrar todos los dispositivos» (debajo de «➕ Conectar altavoz»).",
    ] : [
      "Toca «➕ Conectar altavoz» en «Altavoz 1». Si Chrome pregunta por «Dispositivos cercanos» o «Ubicación»: toca «Permitir».",
      "Si no pregunta: Ajustes del móvil → Aplicaciones → Administrar aplicaciones → Chrome → Permisos → «Dispositivos cercanos» en «Permitir». (Si no existe: «Ubicación» en «Permitir» y activa la ubicación en el menú rápido.)",
      "Si aún no funciona: en Chrome ⋮ arriba a la derecha → Configuración → Configuración de sitios → Todos los sitios → toca este sitio. Si pone «Bluetooth: Bloqueado», cámbialo a «Permitir» o «Preguntar». (No uses «Borrar y restablecer»: también se borraría tu progreso del Rincón de Juegos.)",
      eigeneSeite ? "Recarga esta página y vuelve a tocar «➕ Conectar altavoz»." : "Recarga esta página y vuelve a tocar «➕ Conectar altavoz».",
    ];
    return h("div", { class: "jbx-karte fehler" }, h("b", {}, kopf),
      f.art === "bt" ? h("div", { class: "jbx-zeile" }, "¿El Bluetooth está activado (símbolo ✱ arriba)? Entonces a Chrome suele faltarle solo el permiso. Así se hace:") : null,
      h("ol", { class: "jbx-schritte" }, ...schritte.map(s => h("li", {}, s))),
      genau,
      h("div", { class: "jbx-reihe" }, fehlertext,
        f.text ? h("button", { type: "button", class: "jbx-knopf", onclick: () => { suchFehler = null; zeichne(); } }, "✕ Ocultar") : null));
  }
  function zeichne() {
    menueAuffrischen();
    if (!ui || !ui.root.isConnected) return;
    const fehlt = btFehlt();
    const verbunden = boxen.some(bereit);
    zeichneMerk();
    zeichneNeu();
    const sig = JSON.stringify([fehlt, ui.btNichtDa, suchFehler, verbunden, ausgleich, altNamen, liedWahl, musikBox()?.i, boxen.map(b => [b.status, b.name, b.dev ? 1 : 0, b.vol, b.stumm, b.akku, b.stumpf, b.fehler, b.spielt, b.party])]);
    if (sig === ui.sig) { zeichneLaut(); return; }
    ui.sig = sig;
    let hilfe = null;
    if (fehlt && APFEL && !navigator.bluetooth) hilfe = apfelKarte();
    else if (fehlt && !navigator.bluetooth && window.isSecureContext) hilfe = fehlerKarte({ art: "browser", text: "" });
    else if (fehlt) hilfe = h("div", { class: "jbx-karte fehler" }, h("b", {}, "⚠ " + fehlt));
    else if (suchFehler) hilfe = fehlerKarte(suchFehler);
    else if (ui.btNichtDa && !verbunden) hilfe = fehlerKarte({ art: inChrome() === false ? "browser" : "bt", text: "" });
    else if (!boxen.some(b => b.dev) && !altNamen.some(Boolean)) hilfe = h("div", { class: "jbx-karte" }, h("b", {}, "Cómo funciona"),
      h("ol", { class: "jbx-schritte" },
        h("li", {}, "Pon música en el móvil como siempre (para que suene en ambos altavoces a la vez: abajo, «🎶 Sonar en ambos altavoces a la vez»)."),
        h("li", {}, "Cierra JBL One del todo: Ajustes del móvil → Aplicaciones → Administrar aplicaciones → JBL One → «Forzar detención». (Cada altavoz admite un solo control; deslizarla a menudo no basta.)"),
        h("li", {}, "Toca «➕ Conectar altavoz» en «Altavoz 1» y elige uno de la lista; luego haz lo mismo en «Altavoz 2»."),
        h("li", {}, "Si Chrome pregunta por «Dispositivos cercanos» (o «Ubicación»): toca «Permitir»; si no, Chrome no encontrará ningún altavoz.")),
      h("div", { class: "jbx-zeile" }, "Después, el control grande maneja los dos altavoces a la vez."));
    ui.hilfe.replaceChildren(...(hilfe ? [hilfe] : []));
    ui.root.classList.toggle("jbx-ohne-bt", !!fehlt && !navigator.bluetooth);
    ui.karten.replaceChildren(...boxen.map(karte));
    zeichneLaut();
    ui.ausgleich.replaceChildren(...boxen.map(b => h("div", { class: "jbx-ausreihe" },
      h("span", { class: "jbx-ausname" }, "Altavoz " + (b.i + 1) + (b.dev ? " (" + b.name + ")" : "")),
      h("button", { type: "button", class: "jbx-mini", "aria-label": "Altavoz " + (b.i + 1) + " más bajo", onclick: () => ausgleichen(b, -1) }, "−"),
      h("span", { class: "jbx-auswert" }, ausgleich[b.i] === 0 ? "gleich" : (ausgleich[b.i] > 0 ? "+" : "−") + Math.abs(ausgleich[b.i])),
      h("button", { type: "button", class: "jbx-mini", "aria-label": "Altavoz " + (b.i + 1) + " más alto", onclick: () => ausgleichen(b, 1) }, "+"))));
    ui.verb.replaceChildren(...boxen.map(b => h("div", { class: "jbx-verbbox" },
      h("b", {}, "Altavoz " + (b.i + 1) + ": " + (b.dev ? b.name : "keine")),
      h("div", { class: "jbx-reihe" },
        h("button", { type: "button", class: "jbx-knopf", onclick: () => waehlen(b) }, "🔍 Buscar de nuevo"),
        h("button", { type: "button", class: "jbx-knopf", onclick: () => waehlen(b, true) }, "📋 Mostrar todos los dispositivos"),
        b.dev ? h("button", { type: "button", class: "jbx-knopf", onclick: () => { trennen(b); toast("Altavoz " + (b.i + 1) + " desconectado: la app de JBL puede volver a usarlo"); } }, "✕ Desconectar") : null))),
      h("p", { class: "jbx-klein" }, "«Mostrar todos los dispositivos» ayuda si falta un altavoz en la lista. «Desconectar» deja el altavoz libre para la app de JBL."));
    zeigeLog();
  }
  function zeichneLaut() {
    if (!ui) return;
    const da = fertig(), n = da.length;
    ui.titel.textContent = n === 2 ? "Ambos altavoces a la vez" : n === 1 ? `Solo el altavoz ${da[0].i + 1}; el otro aún no está conectado` : "Volumen";
    const unbekannt = n > 0 && da.every(b => b.vol === null);
    ui.zahl.textContent = !n ? "–" : unbekannt ? "?" : prozent(gemeinsam) + " %";
    if (!ui.zieht) ui.regler.value = String(gemeinsam);
    ui.regler.style.setProperty("--p", (Number(ui.regler.value) / MAX * 100) + "%");
    ui.regler.disabled = !n;
    ui.leiser.disabled = !n || gemeinsam <= 0;
    ui.lauter.disabled = !n || gemeinsam >= MAX;
    ui.stumm.disabled = !n;
    const stumm = da.some(b => b.stumm);
    ui.stumm.textContent = stumm ? "🔈 Volver a activar el sonido" : "🔇 Silencio";
    ui.stumm.classList.toggle("an", stumm);
    const taub = da.filter(b => !b.lauscht && !b.lesbar);
    ui.lautHinweis.textContent = !n ? "Primero conecta un altavoz arriba."
      : unbekannt ? "El altavoz no dice qué volumen tiene; mueve una vez el control y la página lo ajustará."
      : taub.length ? `ℹ El altavoz ${taub.map(b => b.i + 1).join(" y ")} no informa de su volumen. El control lo ajusta igualmente; solo que la página no se entera si giras su botón.`
      : "";
    const mb = musikBox();
    for (const k of [ui.zurueck, ui.pause, ui.weiter]) k.disabled = !n;
    const st = liedStand(mb);
    ui.pause.textContent = st === 0 || st === 1 ? "▶ Reproducir" : "⏸ Pausa";
    ui.liedZiel.hidden = n < 2 || !mb;
    if (n === 2 && mb) {
      ui.liedZielText.textContent = `Los botones de canción van al altavoz ${mb.i + 1} (${mb.name}). ¿No pasa nada?`;
      ui.liedZielKnopf.textContent = `Enviar al altavoz ${andere(mb).i + 1}`;
    }
    const titel = mb && mb.lied && !/not playing/i.test(mb.lied) ? mb.lied + (mb.kuenstler && !/not playing/i.test(mb.kuenstler) ? " – " + mb.kuenstler : "") : "";
    ui.liedZeile.textContent = titel ? "🎵 " + titel : "";
    ui.liedZeile.hidden = !titel;
  }
  function peek() {
    const da = fertig();
    if (!da.length) return { text: boxen.some(b => b.dev) ? "Altavoces sin conectar ahora mismo: toca" : "Dos altavoces JBL, más alto o más bajo con un solo control" };
    const t = (da.length === 2 ? "Ambos altavoces conectados" : "Altavoz " + (da[0].i + 1) + " conectado") + " · " + prozent(gemeinsam) + " %";
    return { text: t, lines: [t] };
  }
  function menueAuffrischen() {
    const t = JSON.stringify(peek());
    if (t === letzterBlick) return;
    letzterBlick = t;
    featureChanged();
  }
  function stil() {
    if ($("jbx-style")) return;
    document.head.append(h("style", { id: "jbx-style" }, `
  .jbx { padding-bottom: 18px; scroll-margin-top: 90px; }
  .jbx-ohne-bt > :not(.jbx-hilfe):not(.jbx-neubox) { display: none; }
  .jbx-karte { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 14px 15px; margin: 0 0 12px; line-height: 1.45; }
  .jbx-karte.bereit { border-color: color-mix(in srgb, var(--accent) 60%, var(--line)); }
  .jbx-karte.fehler, .jbx-karte.weg { border-color: var(--warn); }
  .jbx-kopf { display: flex; align-items: center; gap: 9px; font-size: 17px; }
  .jbx-kopf b { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .jbx-zust { color: var(--dim); font-size: 14px; margin-top: 3px; }
  .jbx-zeile { font-size: 15px; margin-top: 6px; }
  .jbx-warn { color: var(--warn); font-size: 14.5px; margin-top: 8px; }
  .jbx-schritte { margin: 8px 0 4px; padding-left: 22px; }
  .jbx-schritte li { margin: 5px 0; }
  .jbx-reihe { display: flex; gap: 10px; margin-top: 10px; flex-wrap: wrap; }
  .jbx-reihe > button { flex: 1 1 0; min-width: 120px; }
  .jbx-gross { min-height: 62px; font-size: 19px; font-weight: 700; }
  .jbx-knopf { min-height: 48px; font-size: 15.5px; }
  .jbx-reihe > .jbx-gross, .jbx-reihe > .jbx-breit { flex-basis: 100%; }
  .jbx-breit { background: transparent; border: 1px solid var(--line); color: var(--dim); }
  .jbx-laut { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px 16px 12px; margin: 4px 0 14px; text-align: center; }
  .jbx-titel { font-size: 15.5px; color: var(--dim); font-weight: 600; }
  .jbx-zahl { font-size: 48px; font-weight: 800; line-height: 1.1; margin: 4px 0 4px; color: var(--accent); }
  input[type=range].jbx-regler { -webkit-appearance: none; appearance: none; height: 52px; background: transparent; margin: 4px 0; touch-action: none; }
  .jbx-regler::-webkit-slider-runnable-track { height: 14px; border-radius: 7px;
    background: linear-gradient(to right, var(--accent) var(--p, 50%), var(--card2) var(--p, 50%)); }
  .jbx-regler::-webkit-slider-thumb { -webkit-appearance: none; width: 38px; height: 38px; margin-top: -12px; border-radius: 50%;
    background: var(--accent); border: 4px solid var(--text); box-shadow: 0 2px 8px rgba(0,0,0,.45); }
  .jbx-regler:disabled::-webkit-slider-thumb { background: var(--card2); border-color: var(--line); }
  .jbx-stumm { width: 100%; min-height: 52px; margin-top: 10px; font-size: 17px; }
  .jbx-stumm.an { background: var(--warn); color: #0f1318; font-weight: 700; }
  .jbx button:disabled { opacity: .45; }
  .jbx-mitz { display: flex; gap: 12px; align-items: flex-start; text-align: left; margin-top: 14px; font-size: 14.5px; line-height: 1.4; color: var(--dim); }
  .jbx-mitz input { width: 26px; height: 26px; flex: none; accent-color: var(--accent); margin: 0; }
  .jbx-mitz b { color: var(--text); }
  .jbx-klein { color: var(--dim); font-size: 14px; line-height: 1.45; margin: 8px 2px; }
  .jbx-laut .jbx-klein { text-align: left; }
  .jbx-mehr { background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 2px 15px 10px; }
  .jbx-mehr summary { font-size: 17px; font-weight: 600; padding: 13px 0; cursor: pointer; }
  .jbx-mehr h4 { margin: 18px 0 4px; font-size: 16px; }
  .jbx-medien { gap: 8px; }
  .jbx-medien > button { min-width: 0; padding: 10px 4px; min-height: 54px; font-size: 16px; font-weight: 600; }
  .jbx-lied { margin-top: 14px; font-size: 15px; color: var(--text); overflow-wrap: anywhere; }
  .jbx-liedziel { display: flex; align-items: center; gap: 10px; margin-top: 8px; text-align: left; font-size: 14px; color: var(--dim); line-height: 1.35; }
  .jbx-liedziel span { flex: 1; min-width: 0; overflow-wrap: anywhere; }
  .jbx-liedziel button { flex: none; min-height: 44px; font-size: 14.5px; padding: 8px 12px; }
  .jbx-liedziel[hidden] { display: none; }
  .jbx-neu { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent) inset; }
  .jbx-koppel summary { cursor: pointer; font-size: 16.5px; padding: 2px 0; list-style-position: outside; }
  .jbx-koppel[open] summary { margin-bottom: 4px; }
  .jbx-ausreihe { display: flex; align-items: center; gap: 10px; margin: 8px 0; }
  .jbx-ausname { flex: 1; min-width: 0; font-size: 15px; overflow-wrap: anywhere; }
  .jbx-mini { width: 50px; height: 50px; padding: 0; font-size: 26px; font-weight: 700; flex: none; }
  .jbx-auswert { width: 62px; text-align: center; font-weight: 700; flex: none; }
  .jbx-muster { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .jbx-muster button { min-height: 46px; padding: 8px 4px; font-size: 15px; }
  .jbx-farben { display: flex; flex-wrap: wrap; gap: 10px; }
  .jbx-farbe { width: 48px; height: 48px; border-radius: 50%; padding: 0; border: 2px solid var(--line); }
  .jbx-verbbox { margin: 10px 0 14px; }
  .jbx-verbbox b { overflow-wrap: anywhere; }
  .jbx-log { max-height: 300px; overflow: auto; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 10px;
             font-size: 11.5px; line-height: 1.35; white-space: pre-wrap; word-break: break-all; margin: 10px 0 4px; user-select: text; }`));
  }
  feature("boxen", { title: "🔊 Altavoces", render, peek });
})();
FEATURES.boxen.render($("view"));
