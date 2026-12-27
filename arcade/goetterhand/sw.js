/* Götterhand ohne Netz: Seite, Schriften und kleine Kartenbilder werden beim ersten Besuch abgelegt.
   Die Seite selbst kommt immer zuerst aus dem Netz, damit Neuerungen sofort ankommen.
   Wird ein vorhandenes Bild oder eine Schrift ausgetauscht, hier die Nummer erhöhen. */
const LAGER = 'goetterhand-1';
const FEST = ['manifest.webmanifest', 'symbole/symbol-180.png', 'symbole/symbol-192.png', 'symbole/symbol-512.png', 'fonts/alegreya.woff2', 'fonts/alegreya-kursiv.woff2', 'fonts/marcellus.woff2', 'fonts/marcellus-sc.woff2'];
self.addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(LAGER), seite = await fetch('./', { cache: 'no-cache' });
  await c.put('./', seite.clone());
  const ids = [...(await seite.text()).matchAll(/\{ id: '(\w+)', name:/g)].map(m => m[1]); // Kartenliste steht nur in index.html
  await Promise.allSettled([...FEST, ...ids.map(id => `bilder-klein/${id}.webp`)].map(u => c.add(u)));
  self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('goetterhand-') && k !== LAGER) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(LAGER);
      const netz = fetch(r).then(a => { if (a.ok) c.put('./', a.clone()); return a; });
      netz.catch(() => {});
      const alt = await c.match('./');
      if (!alt) return netz;
      return Promise.race([netz.catch(() => alt), new Promise(ok => setTimeout(ok, 3000, alt))]); // lahmes Café-WLAN: nach drei Sekunden die letzte Fassung
    })());
    return;
  }
  e.respondWith((async () => {
    const c = await caches.open(LAGER), da = await c.match(r); if (da) return da;
    const a = await fetch(r); if (a.ok && a.status === 200) c.put(r, a.clone()); return a;
  })());
});
