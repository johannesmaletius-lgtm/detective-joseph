// Takt- und Ton-Prüfung für Wagen 12 (Musiksalon): nimmt den echten Spielton auf und schreibt
// eine WAV-Datei + ein Protokoll, das tools/takt-check.py mit librosa auswertet.
//
//   node tools/takt-check.mjs [AUSGABEORDNER]     (Standard: /tmp/takt-check)
//   python3 tools/takt-check.py [AUSGABEORDNER]
//
// Aufgenommen wird hinter dem Hauptregler (alles, was man hört). Protokolliert wird für jeden
// Schienenstoß die Spielzeit (motion.time – danach richtet sich das Wasserglas und die Prüfung
// beim Klopfen) und die Tonzeit (AudioContext). Danach spielt das Skript Molls Lied (Takt 1–3)
// und den Schluss D H A G genau so, wie wagon12.js es tut.

import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const OUT = process.argv[2] ?? '/tmp/takt-check';
const ORIGIN = 'http://takt.local';
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('pageerror', (e) => console.error('Seitenfehler:', e.message));
await page.route(`${ORIGIN}/**`, (route) => {
  const url = new URL(route.request().url());
  let file = join(ROOT, decodeURIComponent(url.pathname));
  if (url.pathname.endsWith('/')) file = join(file, 'index.html');
  if (!existsSync(file)) return route.fulfill({ status: 404, body: '' });
  return route.fulfill({ body: readFileSync(file), contentType: TYPES[extname(file)] ?? 'application/octet-stream' });
});
await page.route((url) => !url.href.startsWith(ORIGIN), (route) => route.abort());
await page.goto(`${ORIGIN}/?test&tuer=12&skipintro`);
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

const result = await page.evaluate(async () => {
  const g = window.game;
  g.frameMonitor.enabled = false;
  g.sound.start();
  const ctx = g.sound.context;
  await ctx.resume();
  g.music.stop(0); // Musik aus, damit nur Zug und Töne zu hören sind
  const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
  await wait(0.5);

  // Aufnahme hinter dem Hauptregler
  const tap = ctx.createScriptProcessor(4096, 2, 1);
  const chunks = [];
  let startTime = null;
  tap.onaudioprocess = (e) => {
    if (startTime === null) startTime = e.playbackTime;
    const l = e.inputBuffer.getChannelData(0);
    const r = e.inputBuffer.getChannelData(1);
    const mono = new Float32Array(l.length);
    for (let i = 0; i < l.length; i++) mono[i] = (l[i] + r[i]) / 2;
    chunks.push(mono);
  };
  const silent = ctx.createGain();
  silent.gain.value = 0;
  g.sound.master.connect(tap);
  tap.connect(silent).connect(ctx.destination);

  // Schienenstöße protokollieren
  const motion = g.scene.motion;
  const bumps = [];
  const original = motion.onBump;
  motion.onBump = (strength) => {
    bumps.push({ strength, motion: motion.time, audio: ctx.currentTime });
    original?.(strength);
  };
  await wait(14);

  // Molls Lied (Takt 1–3) wie in mollPlays(), danach der Schluss wie am Klavier
  const { NOTES, SONG, ENDING } = await import('/src/story/art/wagon12.js');
  const tones = [];
  let delay = 0;
  const base = ctx.currentTime + 0.3;
  for (const bar of SONG.slice(0, 3)) {
    for (const note of bar) {
      tones.push({ part: 'moll', name: note.n, freq: NOTES[note.n].freq, audio: base + delay });
      delay += 0.5;
    }
    delay += 0.15;
  }
  delay += 1.0;
  for (const n of ENDING) {
    tones.push({ part: 'schluss', name: n, freq: NOTES[n].freq, audio: base + delay });
    delay += 0.8;
  }
  for (const t of tones) g.effects.note(t.freq, { duration: 0.55, delay: t.audio - ctx.currentTime, gain: 0.13 });
  await wait(delay + 1.5);

  motion.onBump = original;
  g.sound.master.disconnect(tap);
  const length = chunks.reduce((s, c) => s + c.length, 0);
  const all = new Float32Array(length);
  let o = 0;
  for (const c of chunks) { all.set(c, o); o += c.length; }
  // als Base64 zurückgeben
  const bytes = new Uint8Array(all.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return {
    sampleRate: ctx.sampleRate, startTime, baseLatency: ctx.baseLatency ?? null, outputLatency: ctx.outputLatency ?? null,
    railJointInterval: motion.settings.railJointInterval, bumps, tones, pcm: btoa(bin),
  };
});
await browser.close();

const pcm = Buffer.from(result.pcm, 'base64');
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8);
header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(3, 20); header.writeUInt16LE(1, 22);
header.writeUInt32LE(result.sampleRate, 24); header.writeUInt32LE(result.sampleRate * 4, 28); header.writeUInt16LE(4, 32); header.writeUInt16LE(32, 34);
header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
writeFileSync(join(OUT, 'wagen12.wav'), Buffer.concat([header, pcm]));
delete result.pcm;
writeFileSync(join(OUT, 'wagen12.json'), JSON.stringify(result, null, 2));
console.log(`Aufnahme: ${join(OUT, 'wagen12.wav')} (${(pcm.length / 4 / result.sampleRate).toFixed(1)} s), ${result.bumps.length} Stöße, ${result.tones.length} Töne`);
