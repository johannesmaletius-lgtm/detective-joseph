// Seitentest für den 3D-Ausgang: lädt die Seite eingebettet (iframe) über einen lokalen Server in Chromium,
// wartet auf "bereit", sendet "start", läuft mit W bis zur Tür und erwartet "fertig" (≤ 90 s).
// Aufruf: node tools/ausgang_page.cjs   (aus midnight-express/)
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
const fail = (m) => { console.error('FEHLER:', m); process.exitCode = 1; };
(async () => {
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  const browser = await chromium.launch(); const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
    page.on('requestfailed', (r) => errors.push('request: ' + r.url()));
    await page.goto(`http://localhost:${port}/host.html`);
    const frame = () => page.frames().find((f) => f.url().endsWith('/index.html'));
    const msgs = () => page.evaluate(() => window.__msgs.map((m) => m.ausgang));
    const t0 = Date.now();
    await page.waitForFunction(() => window.__msgs.some((m) => m.ausgang === 'bereit' || m.ausgang === 'fehler'), null, { timeout: 120000 });
    const first = await msgs(); console.log('nach', ((Date.now() - t0) / 1000).toFixed(1), 's:', first.join(','));
    if (!first.includes('bereit')) return fail('keine Nachricht "bereit": ' + first.join(','));
    if (first.includes('fertig')) return fail('"fertig" kam vor "start"');
    await page.evaluate(() => document.getElementById('f').contentWindow.postMessage({ ausgang: 'start' }, '*'));
    await page.waitForTimeout(10500);                                   // die beiden Einleitungszeilen (2,6 s und 6,6 s) sind vorbei
    // Umschauen: nach links und rechts drehen, bis ein Erinnerungsstück im Blick ist; die Zeile dazu muss erscheinen
    const caps = new Set();
    const gefunden = await frame().evaluate(async () => {
      const ex = window.__ausgang.ex, cap = document.getElementById('cap'); const got = [];
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 70; i++) {
          ex.me_look(dir * 0.02, 0); const id = ex.me_look_at();
          if (id) {
            await new Promise((r) => setTimeout(r, 2500));
            if (cap.classList.contains('on') && cap.textContent) got.push([id, cap.textContent]);
            break;
          }
        }
        ex.me_mode(0); ex.me_mode(1);                           // zurück an den Start, Blick zur Tür (das Anschlagen der Blickgrenze ist nicht umkehrbar)
      }
      return got;
    });
    gefunden.forEach(([id, t]) => caps.add(t)); console.log('Blick auf Stücke:', JSON.stringify(gefunden));
    if (!gefunden.length) return fail('beim Umschauen erschien keine Zeile zu einem Erinnerungsstück');
    await frame().evaluate(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true })));
    const t1 = Date.now(); let shots = 0, dbg = 0; const samples = [];
    for (;;) {
      const m = await msgs(); if (m.includes('fertig') || m.includes('fehler')) break;
      if (Date.now() - t1 > 90000) return fail('"fertig" blieb nach 90 s aus');
      const c = await frame().evaluate(() => { const e = document.getElementById('cap'); return e.classList.contains('on') ? e.textContent : ''; });
      if (c) caps.add(c);
      const lum = await frame().evaluate(() => { const cv = document.getElementById('c'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let t = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 97) { t += d[i] + d[i + 1] + d[i + 2]; n += 3; } return t / n; });
      samples.push(lum);
      if (shots < 3 && Date.now() - t1 > 8000 * (shots + 1)) { await page.screenshot({ path: path.join(__dirname, '..', 'out', `ausgang_seite_${shots++}.png`) }); }
      if (process.env.DBG && Date.now() - t1 > 3000 * (dbg + 1) && ++dbg) console.log('Abstand cm', await frame().evaluate(() => window.__ausgang.ex.me_get(8)), JSON.stringify(await frame().evaluate(() => window.__ausgang.state)));
      await page.waitForTimeout(400);
    }
    const all = await msgs(); console.log('Nachrichten:', all.join(','), '· gehen bis fertig', ((Date.now() - t1) / 1000).toFixed(1), 's');
    console.log('Untertitel:', [...caps].join(' | '));
    const st = await frame().evaluate(() => window.__ausgang.state); console.log('Zustand:', JSON.stringify(st));
    if (!all.includes('fertig')) fail('Ergebnis: ' + all.join(','));
    if (all.filter((x) => x === 'fertig').length !== 1) fail('"fertig" nicht genau einmal');
    if (!st.doorOpen) fail('Tür wurde nie geöffnet');
    const dunkel = samples.filter((v) => v < 4).length; console.log('Bildhelligkeit:', samples.map((v) => v.toFixed(0)).join(' '));
    if (samples.length >= 5 && dunkel > samples.length * 0.2) fail('Bild war zu oft schwarz: ' + dunkel + '/' + samples.length);
    if (caps.size < 1) fail('kein Untertitel erschienen');
    if (errors.length) fail('Konsolenfehler:\n  ' + errors.join('\n  '));
    if (!process.exitCode) console.log('OK');
  } finally { await browser.close(); server.close(); }
})().catch((e) => { fail(e.stack || e); server.close(); });
