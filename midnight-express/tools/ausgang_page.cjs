// Seitentest für den 3D-Ausgang: lädt die Seite eingebettet (iframe) über einen lokalen Server in Chromium.
// Aufruf (aus midnight-express/):  node tools/ausgang_page.cjs [gehen|esc|rechtsklick|touch|langsam|alle]
//   gehen       umschauen (Zeilen zu Erinnerungsstücken), mit W bis zur Tür, "fertig" genau einmal, Bild nie schwarz
//   esc         Esc mitten im Gang → schnell genau ein "fertig" (übersprungen), weiteres Esc/Rechtsklick ändert nichts
//   rechtsklick Rechtsklick (Maus) mitten im Gang → ebenso
//   selbst      eingebettet ohne Spiel: ein Klick startet die Seite
//   touch       Finger ruhig halten = gehen, Seite scrollt/zoomt nicht, langes Drücken öffnet kein Menü
//   langsam     ein Kern, 6× gedrosselt: Auflösung sinkt, "Weiter" wird deutlich, Überspringen klappt
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const root = path.join(__dirname, '..', 'ausgang');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.wasm': 'application/wasm' };
const HOST = `<!doctype html><meta charset=utf-8><iframe id=f src="/index.html" style="width:960px;height:540px;border:0"></iframe>
<script>window.__msgs=[];addEventListener('message',e=>{if(e.data&&e.data.ausgang)window.__msgs.push({t:performance.now(),...e.data})});</script>`;
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/host.html') { res.setHeader('content-type', 'text/html'); return res.end(HOST); }
  const f = path.join(root, u === '/' ? 'index.html' : u);
  if (!f.startsWith(root) || !fs.existsSync(f)) { res.statusCode = 404; return res.end('nicht da'); }
  res.setHeader('content-type', types[path.extname(f)] || 'application/octet-stream'); res.end(fs.readFileSync(f));
});
let failed = false;
const fail = (m) => { console.error('FEHLER:', m); failed = true; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(browser, name, { touch = false, throttle = 0, einKern = false } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(); const errors = [];
  if (einKern) await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 1 }));   // keine Helfer: alles auf einem Kern, wie auf einem schwachen Gerät
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (r) => errors.push('request: ' + r.url()));
  const cdp = await ctx.newCDPSession(page);
  if (throttle) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.goto(`http://localhost:${server.address().port}/host.html`);
  const frame = () => page.frames().find((f) => f.url().endsWith('/index.html'));
  const msgs = () => page.evaluate(() => window.__msgs.map((m) => ({ a: m.ausgang, u: !!m.uebersprungen })));
  await page.waitForFunction(() => window.__msgs.some((m) => m.ausgang === 'bereit' || m.ausgang === 'fehler'), null, { timeout: 180000 });
  const first = (await msgs()).map((m) => m.a);
  if (!first.includes('bereit')) throw new Error(`[${name}] keine Nachricht "bereit": ${first.join(',')}`);
  if (first.includes('fertig')) throw new Error(`[${name}] "fertig" kam vor "start"`);
  const start = async () => { await page.evaluate(() => document.getElementById('f').contentWindow.postMessage({ ausgang: 'start' }, '*')); await wait(1500); };
  const state = () => frame().evaluate(() => ({ ...window.__ausgang.state, abstand: window.__ausgang.ex.me_get(8), x: window.__ausgang.ex.me_get(10), skip: document.getElementById('skip').className }));
  const press = (code) => frame().evaluate((c) => dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true })), code);
  return { page, ctx, cdp, frame, msgs, start, state, press, errors };
}
const fertigCount = async (t) => (await t.msgs()).filter((m) => m.a === 'fertig').length;
const checkErrors = (t, name) => { if (t.errors.length) fail(`[${name}] Konsolenfehler:\n  ` + t.errors.join('\n  ')); };

const scenarios = {
  async gehen(browser) {
    const t = await open(browser, 'gehen'); const { page, frame } = t;
    await t.start(); await wait(9000);                                    // die beiden Einleitungszeilen (2,6 s und 6,6 s) sind vorbei
    const caps = new Set();
    const gefunden = await frame().evaluate(async () => {                 // umschauen, bis ein Erinnerungsstück im Blick ist; die Zeile dazu muss erscheinen
      const ex = window.__ausgang.ex, cap = document.getElementById('cap'); const got = [];
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 70; i++) {
          ex.me_look(dir * 0.02, 0);
          const id = ex.me_look_at();
          if (id) { await new Promise((r) => setTimeout(r, 2500)); if (cap.classList.contains('on') && cap.textContent) got.push([id, cap.textContent]); break; }
        }
        ex.me_mode(0); ex.me_mode(1);                                     // zurück an den Start, Blick zur Tür (das Anschlagen der Blickgrenze ist nicht umkehrbar)
      }
      return got;
    });
    gefunden.forEach(([, text]) => caps.add(text)); console.log('Blick auf Stücke:', JSON.stringify(gefunden));
    if (!gefunden.length) fail('beim Umschauen erschien keine Zeile zu einem Erinnerungsstück');
    await t.press('KeyW');
    const t1 = Date.now(); const samples = [];
    for (;;) {
      const m = (await t.msgs()).map((x) => x.a); if (m.includes('fertig') || m.includes('fehler')) break;
      if (Date.now() - t1 > 90000) return fail('"fertig" blieb nach 90 s aus');
      samples.push(await frame().evaluate(() => { const cv = document.getElementById('c'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { s += d[i] + d[i + 1] + d[i + 2]; n += 3; } return s / n; }));
      await wait(400);
    }
    const all = (await t.msgs()).map((x) => x.a); const st = await frame().evaluate(() => window.__ausgang.state);
    console.log('Nachrichten:', all.join(','), '· gehen bis fertig', ((Date.now() - t1) / 1000).toFixed(1), 's · Zustand', JSON.stringify(st));
    console.log('Bildhelligkeit:', samples.map((v) => v.toFixed(0)).join(' '));
    if (all.filter((x) => x === 'fertig').length !== 1) fail('"fertig" nicht genau einmal: ' + all.join(','));
    if (!st.doorOpen) fail('Tür wurde nie geöffnet');
    const dunkel = samples.filter((v) => v < 4).length;
    if (samples.length >= 5 && dunkel > samples.length * 0.2) fail(`Bild war zu oft schwarz: ${dunkel}/${samples.length}`);
    checkErrors(t, 'gehen'); await t.ctx.close();
  },

  async esc(browser, how = 'esc') {
    const t = await open(browser, how); const { page, frame } = t;
    await t.start(); await t.press('KeyW'); await wait(2500);
    const t0 = Date.now();
    if (how === 'esc') { await t.press('Escape'); await t.press('Escape'); }
    else { await page.mouse.click(480, 270, { button: 'right' }); await page.mouse.click(480, 270, { button: 'right' }); }
    await page.waitForFunction(() => window.__msgs.some((m) => m.ausgang === 'fertig'), null, { timeout: 8000 }).catch(() => fail(`[${how}] kein "fertig" nach dem Überspringen`));
    const dt = (Date.now() - t0) / 1000; console.log(`[${how}] "fertig" nach`, dt.toFixed(1), 's');
    if (dt > 3) fail(`[${how}] Überspringen dauerte ${dt.toFixed(1)} s`);
    await t.press('Escape'); await page.mouse.click(480, 270, { button: 'right' }); await wait(3500);   // weiteres Überspringen und die ablaufenden Zeitgeber dürfen nichts doppeln
    const m = await t.msgs(); console.log(`[${how}] Nachrichten:`, m.map((x) => x.a + (x.u ? '(übersprungen)' : '')).join(','));
    if (m.filter((x) => x.a === 'fertig').length !== 1) fail(`[${how}] "fertig" nicht genau einmal`);
    if (!m.find((x) => x.a === 'fertig')?.u) fail(`[${how}] "fertig" ohne Kennzeichen "übersprungen"`);
    checkErrors(t, how); await t.ctx.close();
  },
  rechtsklick: (browser) => scenarios.esc(browser, 'rechtsklick'),

  async selbst(browser) {                                                 // eingebettet, aber ohne Spiel: ein Klick startet
    const t = await open(browser, 'selbst'); const { page } = t;
    await page.mouse.click(480, 270); await wait(2000);
    const st = await t.state(); console.log('Zustand nach Klick:', JSON.stringify(st));
    if (!st.started) fail('ein Klick startet die eingebettete Seite nicht');
    checkErrors(t, 'selbst'); await t.ctx.close();
  },

  async touch(browser) {
    const t = await open(browser, 'touch', { touch: true }); const { page, cdp, frame } = t;
    await t.start();
    const s0 = await t.state();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 480, y: 300 }] });
    await wait(6000);                                                     // Finger ruhig halten: nach 0,26 s geht es los
    const s1 = await t.state();
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(1200); const s2 = await t.state(); await wait(1500); const s3 = await t.state();
    console.log('Abstand zur Tür: Start', s0.abstand, '→ nach 6 s Halten', s1.abstand, '→ losgelassen', s2.abstand, s3.abstand);
    if (s0.abstand - s1.abstand < 150) fail('Finger halten: der Spieler ging kaum los (' + (s0.abstand - s1.abstand) + ' cm)');
    if (Math.abs(s3.abstand - s2.abstand) > 6) fail('nach dem Loslassen läuft er weiter');
    // ziehen = umschauen, kein Gehen, keine Seitenbewegung
    const x0 = s3.x;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 300 }] });
    for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300 + i * 20, y: 300 }] }); await wait(30); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await wait(400);
    const s4 = await t.state(); if (Math.abs(s4.abstand - s3.abstand) > 6) fail('Ziehen hat den Spieler laufen lassen');
    const sc = await page.evaluate(() => ({ y: document.scrollingElement.scrollTop, z: window.visualViewport?.scale })); const fr = await frame().evaluate(() => ({ y: document.scrollingElement.scrollTop, ta: getComputedStyle(document.body).touchAction, sel: getComputedStyle(document.body).userSelect }));
    console.log('Seite scrollt/zoomt nicht:', JSON.stringify(sc), JSON.stringify(fr));
    if (sc.y !== 0 || fr.y !== 0 || fr.ta !== 'none') fail('Seite scrollt oder erlaubt Gesten');
    checkErrors(t, 'touch'); await t.ctx.close();
  },

  async langsam(browser) {
    const t = await open(browser, 'langsam', { throttle: 6, einKern: true }); const { frame } = t;
    await t.start(); await t.press('KeyW');
    let st; const t0 = Date.now();
    for (let i = 0; i < 60; i++) { await wait(1000); st = await t.state(); if (st.finished || st.skip.includes('big')) break; }
    console.log('Zustand nach', ((Date.now() - t0) / 1000).toFixed(0), 's:', JSON.stringify(st));
    if (!st.finished && !st.skip.includes('big')) fail('bei einem Kern und 6× Drosselung weder fertig noch ein deutliches "Weiter"');
    if (!st.finished) { await frame().evaluate(() => document.getElementById('skip').click()); await t.page.waitForFunction(() => window.__msgs.some((m) => m.ausgang === 'fertig'), null, { timeout: 15000 }).catch(() => fail('Überspringen klappt auf dem langsamen Rechner nicht')); }
    const sc = await frame().evaluate(() => window.__ausgang.state.scale); console.log('Auflösungsfaktor am Ende:', sc.toFixed(2));
    if (sc > 0.34) fail('Auflösung ist nicht gesunken: ' + sc);
    checkErrors(t, 'langsam'); await t.ctx.close();
  },
};

(async () => {
  await new Promise((r) => server.listen(0, r));
  const arg = process.argv[2] || 'gehen'; const list = arg === 'alle' ? ['gehen', 'esc', 'rechtsklick', 'selbst', 'touch', 'langsam'] : [arg];
  const browser = await chromium.launch();
  try {
    for (const name of list) {
      if (!scenarios[name]) { fail('unbekanntes Szenario ' + name); continue; }
      console.log(`\n== ${name} ==`); const before = failed;
      await scenarios[name](browser).catch((e) => fail(`[${name}] ${e.stack || e}`));
      console.log(failed === before ? `OK ${name}` : `FEHLGESCHLAGEN ${name}`);
    }
  } finally { await browser.close(); server.close(); }
  process.exitCode = failed ? 1 : 0;
})();
