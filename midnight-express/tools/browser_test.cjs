const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (m) => console.log('console:', m.text()));
  page.on('pageerror', (e) => console.log('pageerror:', e.message));
  await page.goto('http://localhost:8765/index.html');
  await page.waitForTimeout(12000);
  await page.screenshot({ path: 'out/browser1.png' });
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); function f() { n++; if (performance.now() - t0 > 4000) res(n / 4); else requestAnimationFrame(f); } requestAnimationFrame(f); }));
  console.log('rAF fps', fps, 'canvas', await page.evaluate(() => [document.getElementById('c').width, document.getElementById('c').height]));
  await page.waitForTimeout(8000);
  await page.screenshot({ path: 'out/browser2.png' });
  await browser.close();
})();
