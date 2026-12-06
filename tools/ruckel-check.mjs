// Ruckel-Prüfung: findet Abteile, Nahansichten und Karten, die pro Bild zu viel zeichnen –
// bevor sie beim Spielen ruckeln.
//
//   node tools/ruckel-check.mjs            alle Wagen (schreibt docs/ruckel-check.md)
//   node tools/ruckel-check.mjs 5 7 12     nur diese Wagen
//   node tools/ruckel-check.mjs 5 --genau  zusätzlich: welcher Teil des Abteils wie viel Zeit kostet
//   node tools/ruckel-check.mjs 5 --fotos=ORDNER   von jeder gemessenen Stelle ein Bildschirmfoto
//
// Was passiert:
// - Jeder Wagen wird mit ?test&tuer=N&skipintro geladen („Ohne Konto spielen“, nichts wird gespeichert,
//   keine Verbindung nach draußen).
// - Gemessen wird das Abteil, danach wird jede Klickfläche einmal benutzt (Joseph läuft nicht hin, Sätze
//   werden übersprungen). Geht dabei eine Nahansicht oder Karte auf, wird auch sie gemessen.
// - Gezählt wird pro Bild, was auf echten Geräten Zeit kostet – unabhängig davon, wie schnell dieser Rechner ist:
//     Weichz.   Zeichenbefehle mit Weichzeichner (shadowBlur) – teuer, besonders auf dem iPad
//     Filter    Zeichenbefehle mit ctx.filter (blur, sepia …) – sehr teuer
//     Flächen   neu angelegte Zeichenflächen (canvas) – sollten einmal angelegt und wiederverwendet werden
//     Lesen     getImageData (Pixel zurücklesen) – bremst die Grafikkarte aus
//     Bilder    wie viele Bildschirme voll Bild pro Bild gemalt werden (große drawImage)
//     Befehle   Zeichenbefehle insgesamt
//   Die Zeit (ms) ist nur ein Anhaltspunkt: Dieser Rechner hat keine Grafikkarte, große Bilder kosten hier viel mehr.
//
// Ampel: rot = Flächen, Lesen oder Filter in jedem Bild, mehr als 8 Weichzeichner oder mehr als 10 Bildschirme
// voll Bild; gelb = 5–8 Weichzeichner (2 hat jedes Bild: Inventar und Knöpfe), mehr als 6 Bildschirme (Ausschnitte zählen ganz) oder mehr als 1000 Befehle. Ergebnis: Tabelle in der
// Konsole und docs/ruckel-check.md (nur rote und gelbe Stellen, mit Hinweis, was zu tun ist).
//
// Was gegen Ruckeln hilft, steht in docs/ruckeln.md.

import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const ORIGIN = 'http://ruckel.local';
const FRAMES = 20;
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

const wagons = process.argv.slice(2).map(Number).filter(Boolean);
const DETAIL = process.argv.includes('--genau');
const PHOTOS = process.argv.find((a) => a.startsWith('--fotos='))?.slice(8);
const list = wagons.length ? wagons : Array.from({ length: 24 }, (_, i) => i + 1);

// Zählt teure Zeichenbefehle (läuft im Browser, vor dem Spiel)
function instrument() {
  const ops = { calls: 0, blur: 0, filter: 0, canvases: 0, reads: 0, area: 0 };
  window.__ops = ops;
  const P = CanvasRenderingContext2D.prototype;
  for (const name of ['fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText', 'drawImage', 'putImageData']) {
    const original = P[name];
    P[name] = function (...args) {
      ops.calls++;
      if (this.shadowBlur > 0 && this.shadowColor !== 'rgba(0, 0, 0, 0)') ops.blur++;
      if (this.filter && this.filter !== 'none') ops.filter++;
      if (name === 'drawImage' && this.canvas?.isConnected) {
        // nur was direkt auf den Bildschirm geht: sichtbare Fläche in Bildschirmen (was über den Rand ragt, zählt nicht)
        const m = this.getTransform();
        const [img] = args;
        const [x, y, w, h] = args.length === 3 ? [args[1], args[2], img.width, img.height]
          : args.length === 5 ? args.slice(1, 5) : args.slice(5, 9);
        const xs = [m.a * x + m.c * y + m.e, m.a * (x + w) + m.c * (y + h) + m.e];
        const ys = [m.b * x + m.d * y + m.f, m.b * (x + w) + m.d * (y + h) + m.f];
        const W = this.canvas.width, H = this.canvas.height;
        const vw = Math.max(0, Math.min(W, Math.max(...xs)) - Math.max(0, Math.min(...xs)));
        const vh = Math.max(0, Math.min(H, Math.max(...ys)) - Math.max(0, Math.min(...ys)));
        ops.area += (vw * vh) / (W * H);
      }
      return original.apply(this, args);
    };
  }
  const read = P.getImageData;
  P.getImageData = function (...args) {
    if (!window.__flushing) ops.reads++;
    return read.apply(this, args);
  };
  const create = Document.prototype.createElement;
  Document.prototype.createElement = function (tag, ...rest) {
    if (String(tag).toLowerCase() === 'canvas') ops.canvases++;
    return create.call(this, tag, ...rest);
  };
  if (window.OffscreenCanvas) {
    const Original = window.OffscreenCanvas;
    window.OffscreenCanvas = class extends Original { constructor(...a) { super(...a); ops.canvases++; } };
  }
}

// Misst FRAMES Bilder: Zeichenzeit und teure Befehle pro Bild
async function measure(page) {
  return page.evaluate((frames) => {
    const g = window.game;
    const ops = window.__ops;
    const ctx = g.screen.beginFrame();
    const flush = () => { window.__flushing = true; ctx.getImageData(0, 0, 1, 1); window.__flushing = false; };
    g.draw(); flush(); // einmal vorweg (Zwischenspeicher füllen)
    const times = [];
    const start = { ...ops };
    for (let i = 0; i < frames; i++) {
      const t = performance.now();
      g.draw();
      flush();
      times.push(performance.now() - t);
    }
    times.sort((a, b) => a - b);
    const per = (key) => Math.round(((ops[key] - start[key]) / frames) * 10) / 10;
    return {
      ms: Math.round(times[Math.floor(frames / 2)] * 10) / 10,
      calls: Math.round(per('calls')), blur: per('blur'), filter: per('filter'), canvases: per('canvases'), reads: per('reads'), area: per('area'),
      live: Boolean(g.view) && !(g.view.covers || g.view.dimsScene) && !g.overlay.card,
    };
  }, FRAMES);
}

// Zeit der einzelnen Teile beim Zeichnen des Abteils (src/scene/scene.js → draw)
async function profileScene(page) {
  return page.evaluate((frames) => {
    const g = window.game;
    const ctx = g.screen.beginFrame();
    const flush = () => ctx.getImageData(0, 0, 1, 1);
    const totals = {};
    const wrap = (owner, name, label) => {
      const original = owner?.[name];
      if (typeof original !== 'function') return () => {};
      owner[name] = function (...args) {
        flush();
        const t = performance.now();
        const result = original.apply(this, args);
        flush();
        totals[label] = (totals[label] ?? 0) + performance.now() - t;
        return result;
      };
      return () => { owner[name] = original; };
    };
    const s = g.scene;
    const undo = [
      wrap(s.outside, 'draw', 'Außenwelt'), wrap(s.outside, 'drawLight', 'Licht von draußen'),
      wrap(s.ambience, 'drawBehind', 'Effekte hinten'), wrap(s.ambience, 'draw', 'Effekte (Staub, Schein)'),
      wrap(s, 'drawAnimations', 'Animationen'), wrap(s, 'drawBackground', 'Hintergrundbild'), wrap(s, 'drawProps', 'kleine Bilder'),
      wrap(s, 'drawGlows', 'Lichtschein'), wrap(s, 'drawInDepth', 'Joseph und Figuren'), wrap(s.motion, 'drawLamps', 'Tunnellampen'),
      wrap(s.darkness, 'draw', 'Dunkelheit'), wrap(s.motion, 'drawSweeps', 'Lichtstreifen'),
      wrap(g.hints, 'draw', 'Hinweise'), wrap(g.inventory, 'draw', 'Inventar'), wrap(g.speech, 'draw', 'Sprechblase'),
      wrap(g.overlay, 'draw', 'Überblendung'), wrap(g.cursor, 'draw', 'Mauszeiger'),
    ];
    for (let i = 0; i < frames; i++) { g.draw(); flush(); }
    undo.forEach((u) => u());
    return Object.fromEntries(Object.entries(totals).map(([k, v]) => [k, Math.round((v / frames) * 10) / 10]).sort((a, b) => b[1] - a[1]));
  }, 10);
}

function rating(m) {
  if (m.canvases >= 1 || m.reads >= 1 || m.filter >= 1 || m.blur > 8 || m.area > 10) return 'rot';
  if (m.blur >= 5 || m.area > 6 || m.calls > 1000) return 'gelb';
  return 'grün';
}

function advice(m) {
  const tips = [];
  if (m.canvases >= 1) tips.push('legt in jedem Bild neue Zeichenflächen an → einmal anlegen (cachedLayer/cached)');
  if (m.reads >= 1) tips.push('liest in jedem Bild Pixel zurück (getImageData) → Ergebnis merken');
  if (m.filter >= 1) tips.push(`${m.filter}× Filter pro Bild → Ergebnis zwischenspeichern`);
  if (m.blur >= 5) tips.push(`${m.blur}× Weichzeichner pro Bild → Unbewegtes mit cachedLayer einmal malen`);
  if (m.area > 6) tips.push(`${m.area} Bildschirme voll Bild pro Bild → Ebenen zusammenfassen${m.live ? ', Abteil läuft dahinter mit (backdrop ≥ 0,7 oder opaque: true?)' : ''}`);
  if (m.calls > 1000) tips.push(`${m.calls} Zeichenbefehle pro Bild → Unbewegtes mit cachedLayer einmal malen`);
  return tips.join('; ');
}

async function checkWagon(browser, n) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(`${ORIGIN}/**`, (route) => {
    const url = new URL(route.request().url());
    let file = join(ROOT, decodeURIComponent(url.pathname));
    if (url.pathname.endsWith('/')) file = join(file, 'index.html');
    if (!existsSync(file)) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'application/octet-stream' });
  });
  await page.route((url) => !url.href.startsWith(ORIGIN), (route) => route.abort()); // kein Server, kein Konto
  await page.addInitScript(instrument);
  await page.goto(`${ORIGIN}/?test&mute&tuer=${n}&skipintro`);
  // „Wer spielt?“ → ohne Konto (Einloggen schlägt ohne Verbindung fehl, dann erscheint der Knopf)
  await page.waitForSelector('input', { timeout: 20000 });
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.fill('input >> nth=0', 'pruefung');
    await page.fill('input >> nth=1', 'pruefung1');
    await page.click('text=Einloggen');
    try {
      await page.click('.login-offline', { timeout: 8000 });
      break;
    } catch {
      if (await page.evaluate(() => Boolean(window.game?.scene))) break;
    }
  }
  await page.waitForFunction(() => window.game?.scene && window.game.story && window.game.overlay.fade < 0.05, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  await page.evaluate(() => { window.game.frameMonitor.enabled = false; }); // die Messung selbst hält das Spiel an – kein rotes Schild

  const rows = [];
  rows.push({ wagon: n, what: 'Abteil', ...(await measure(page)) });
  if (PHOTOS) await page.screenshot({ path: join(PHOTOS, `w${n}-abteil.png`) });
  if (DETAIL) console.log(`Wagen ${n}, Abteil im Einzelnen (ms pro Bild):`, await profileScene(page));

  // Klickflächen einmal benutzen; Joseph läuft nicht hin
  const spots = await page.evaluate(() => {
    const g = window.game;
    g.story.approach = async () => true;
    const seen = new Set();
    return g.scene.hotspots.filter((h) => !seen.has(h.id) && seen.add(h.id)).map((h) => ({ id: h.id, name: h.name }));
  });
  const measured = new Set();
  for (const spot of spots) {
    // benutzen, Sätze überspringen, bis eine Nahansicht oder Karte aufgeht (oder nichts mehr passiert)
    const opened = await page.evaluate(async (id) => {
      const g = window.game;
      const hotspot = g.scene.hotspots.find((h) => h.id === id);
      g.story.use(hotspot);
      for (let t = 0; t < 40; t++) {
        await new Promise((r) => setTimeout(r, 100));
        const view = g.view;
        if (view) return Object.entries(g.views).find(([, v]) => v === view)?.[0] ?? 'Ansicht';
        if (g.overlay.card) return g.overlay.card.kind === 'end' ? 'Endkarte' : 'Karte';
        g.speech.skip();
        if (!g.story.isBusy && t > 3) return null;
      }
      return null;
    }, spot.id);
    if (opened === 'Endkarte') break; // Wagen zu Ende
    if (opened) {
      await page.waitForTimeout(800); // einblenden
      const key = `${opened}:${spot.id}`;
      if (!measured.has(key)) {
        measured.add(key);
        rows.push({ wagon: n, what: `${spot.name} → ${opened}`, view: true, ...(await measure(page)) });
        if (PHOTOS) await page.screenshot({ path: join(PHOTOS, `w${n}-${rows.length}-${spot.id}.png`) });
      }
    }
    // alles wieder schließen
    const ended = await page.evaluate(async () => {
      const g = window.game;
      for (let t = 0; t < 60; t++) {
        if (g.overlay.card?.kind === 'end' || g.inCalendar) return true;
        g.view?.close();
        if (g.overlay.card) { g.overlay.card.age = 1; g.overlay.handleClick(g.overlay.card.options ? g.overlay.buttons()[0] : { x: 640, y: 360 }); }
        g.speech.skip();
        if (!g.story.isBusy && !g.view && !g.overlay.card) return false;
        await new Promise((r) => setTimeout(r, 100));
      }
      return false;
    });
    if (ended) break;
  }
  await page.close();
  return { rows, errors };
}

const browser = await chromium.launch();
const all = [];
const allErrors = [];
for (const n of list) {
  try {
    const { rows, errors } = await checkWagon(browser, n);
    for (const row of rows) {
      row.rating = rating(row);
      all.push(row);
      const mark = { rot: '🔴', gelb: '🟡', grün: '🟢' }[row.rating];
      console.log(`${mark} Wagen ${String(n).padStart(2)}  ${row.what.padEnd(46)} Weichz. ${String(row.blur).padStart(4)}  Filter ${row.filter}  Flächen ${row.canvases}  Lesen ${row.reads}  Bilder ${String(row.area).padStart(4)}  Befehle ${String(row.calls).padStart(4)}  ${row.ms} ms${row.live ? '  (Abteil läuft dahinter)' : ''}`);
    }
    for (const e of errors) {
      allErrors.push(`Wagen ${n}: ${e}`);
      console.log(`⚠ Wagen ${n}: Fehler im Spiel – ${e}`);
    }
  } catch (error) {
    console.log(`⚠ Wagen ${n}: ${error.message.split('\n')[0]}`);
    allErrors.push(`Wagen ${n}: Prüfung abgebrochen – ${error.message.split('\n')[0]}`);
  }
}
await browser.close();

const bad = all.filter((r) => r.rating !== 'grün').sort((a, b) => (a.rating === b.rating ? b.area + b.blur - a.area - a.blur : a.rating === 'rot' ? -1 : 1));
const date = new Date().toISOString().slice(0, 10);
const md = [
  `# Ruckel-Prüfung (${date})`,
  '',
  `Gemessen mit \`node tools/ruckel-check.mjs\`. ${all.length} Stellen geprüft, ${bad.filter((r) => r.rating === 'rot').length} rot, ${bad.filter((r) => r.rating === 'gelb').length} gelb.`,
  'Was hilft: `docs/ruckeln.md`.',
  '',
  '| | Wagen | Stelle | Weichz. | Filter | Flächen | Lesen | Bilder | Befehle | Was tun |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
  ...bad.map((r) => `| ${r.rating === 'rot' ? '🔴' : '🟡'} | ${r.wagon} | ${r.what} | ${r.blur} | ${r.filter} | ${r.canvases} | ${r.reads} | ${r.area} | ${r.calls} | ${advice(r)} |`),
  ...(allErrors.length ? ['', '## Fehler', '', ...allErrors.map((e) => `- ${e}`)] : []),
  '',
].join('\n');
if (!wagons.length) writeFileSync(join(ROOT, 'docs/ruckel-check.md'), md);
console.log(`\n${bad.length} von ${all.length} Stellen gelb oder rot.${wagons.length ? '' : ' → docs/ruckel-check.md'}`);
