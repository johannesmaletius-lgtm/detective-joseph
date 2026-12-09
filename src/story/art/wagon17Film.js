// Wagen 17: kurze Zwischensequenz beim Betreten – im Stil „Thermal Camera“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/thermal-camera/STYLE.md), passend zum Gewächshaus, in dem
// jemand wohnt: Eine Wärmebildkamera sieht, was das Auge nicht sieht – „Ghosts“, die Wärme, die einer
// hinterlässt, der eben noch da war (Schlafsack, Fußspuren, Türgriff). Verrät kein Rätsel (die Heizung
// ist aus und bleibt kalt, die Rose ist nur eine kühle Knospe).
//
// Regeln aus dem Stil, hier übernommen:
// - Temperatur ist das Bild: jedes Pixel ist eine Temperatur, eine Palette (Iron), eine Skala; heller = wärmer.
// - Es sieht aus wie ein Sensor: grobes Raster (320 × 180), weich hochgezogen, Rauschen in jedem Bild,
//   Spaltenstreifen, dunklere Ecken – nie ein sauberer Verlauf.
// - Glas ist nicht durchsichtig: Die Scheiben spiegeln den kalten Himmel und sind die kältesten Flächen.
// - Anzeigen gehören zur Kamera: Farbskala rechts, Zeitstempel unten links, Messpunkt mit Fadenkreuz und
//   Wert daneben (Zahlen rollen vom Umgebungswert hoch, letzte Stelle flackert mit ~6 Hz).
// - Übergänge nur als Kamera-Aktion: Scanlinie hinein (sichtbar → Wärme), Verschluss-Klacken (NUC),
//   der Hot-Spot-Tracker springt zum nächsten warmen Ding, Scanlinie zurück ins normale Bild.
// Gerechnet wird in Echtzeit auf dem Canvas (≈ 57.600 Pixel je Bild, ohne Filter – iPad).

import { picture } from './common.js';

export const FILM_LENGTH = 10.6;

// Zeitpunkte (Sekunden), an denen das Drehbuch Geräusche spielt
export const FILM_CUES = [
  { at: 0.1, sound: 'static' },
  { at: 0.95, sound: 'hiss' },
  { at: 2.65, sound: 'shutter' },
  { at: 3.7, sound: 'beep' },
  { at: 5.35, sound: 'beep' },
  { at: 6.55, sound: 'beep' },
  { at: 7.6, sound: 'dread' },
  { at: 8.3, sound: 'hiss' },
];

const BG = 'assets/scenes/wagon-17/background.webp';
picture(BG);

const W = 320, H = 180, K = 4; // Sensorraster, 1 Sensorpixel = 4 × 4 Spielpixel
const T_MIN = -6, T_MAX = 34;   // Skala in °C
const MONO = '"Courier New", Courier, monospace';
const SANS = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

// Iron-Palette (Stops aus STYLE.md § 3)
const STOPS = ['#000008', '#120554', '#4d0894', '#991294', '#db3352', '#fa7812', '#ffbf21', '#fffadb'];
const LUT = (() => {
  const rgb = STOPS.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  const lut = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const p = (i / 255) * (rgb.length - 1), a = Math.floor(p), b = Math.min(rgb.length - 1, a + 1), f = p - a;
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = rgb[a][c] + (rgb[b][c] - rgb[a][c]) * f;
  }
  return lut;
})();

// Wärmequellen (Spielkoordinaten)
const BAG = { x: 205, y: 642, rx: 92, ry: 36 };
const PILLOW = { x: 262, y: 600, r: 22 };
const STEPS = Array.from({ length: 9 }, (_, i) => {
  const u = i / 8;
  const x = 340 + (618 - 340) * u, y = 690 + (438 - 690) * Math.pow(u, 0.8);
  const side = i % 2 ? 1 : -1, size = 1 - u * 0.55;
  return { x: x + side * 11 * size, y, rx: 10 * size, ry: 5 * size, warm: 5.5 + 7 * u };
});
const HANDLE = { x: 707, y: 279, r: 9 };
const LAMPS = [{ x: 500, y: 6, r: 52, d: 34 }, { x: 775, y: 6, r: 52, d: 34 }, { x: 637, y: 80, r: 20, d: 26 }];

// Was der Tracker misst (Zeit, Ort, Name, Wert)
const MARKS = [
  { from: 3.3, to: 5.35, x: BAG.x, y: BAG.y - 6, label: 'SCHLAFSACK', value: 31.4 },
  { from: 5.35, to: 6.55, x: STEPS[8].x, y: STEPS[8].y, label: 'SPUR', value: 21.8 },
  { from: 6.55, to: 8.3, x: HANDLE.x, y: HANDLE.y, label: 'TÜRGRIFF', value: 24.6 },
];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);

let base = null;   // Grundtemperatur je Sensorpixel (aus dem Hintergrundbild, einmal berechnet)
let sensor = null; // { canvas, ctx, image }
let visible = null;

// ---------------------------------------------------------------- Grundbild

function buildBase() {
  const img = picture(BG);
  if (!img.complete || !img.naturalWidth) return false;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, -40 / K, 1280 / K, 853 / K);
  const px = g.getImageData(0, 0, W, H).data;
  base = new Float32Array(W * H);
  const cols = Array.from({ length: W }, (_, i) => Math.sin(i * 12.9898) * 0.35); // feste Spaltenstreifen
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x, r = px[i * 4], gr = px[i * 4 + 1], b = px[i * 4 + 2], a = px[i * 4 + 3];
      const lum = (0.3 * r + 0.55 * gr + 0.15 * b) / 255;
      let t;
      if (a < 110) t = -4.5 - (1 - y / H) * 1.5;            // Glas spiegelt den kalten Nachthimmel
      else {
        t = 8.5 + lum * 6.5;
        if (gr > r * 1.08 && gr > b) t -= 1.6;               // Blätter verdunsten: kühler
        if (r > 150 && gr < 90 && b < 90) t -= 0.8;          // Tontöpfe und Rose: feucht, kühl
      }
      const dx = (x / W - 0.5) * 2, dy = (y / H - 0.5) * 2;
      t -= (dx * dx + dy * dy) * 0.9;                        // dunklere Ecken (Linse)
      for (const l of LAMPS) t += l.d * Math.exp(-((x * K - l.x) ** 2 + (y * K - l.y) ** 2) / (l.r * l.r));
      base[i] = t + cols[x];
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  sensor = { canvas, ctx, image: ctx.createImageData(W, H), temp: new Float32Array(W * H) };
  return true;
}

function buildVisible() {
  const img = picture(BG);
  const c = document.createElement('canvas');
  c.width = 1280;
  c.height = 720;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0e22';
  g.fillRect(0, 0, 1280, 720);
  g.drawImage(img, 0, -40, 1280, 853);
  g.fillStyle = 'rgba(6, 10, 30, 0.55)'; // Nacht, nur die Lampen
  g.fillRect(0, 0, 1280, 720);
  visible = c;
}

// Elliptischer Wärmefleck ins Sensorbild
function blob(temp, cx, cy, rx, ry, add) {
  const x0 = Math.max(0, Math.floor((cx - rx * 2.2) / K)), x1 = Math.min(W - 1, Math.ceil((cx + rx * 2.2) / K));
  const y0 = Math.max(0, Math.floor((cy - ry * 2.2) / K)), y1 = Math.min(H - 1, Math.ceil((cy + ry * 2.2) / K));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const u = (x * K + 2 - cx) / rx, v = (y * K + 2 - cy) / ry;
      const d = u * u + v * v;
      if (d < 4.8) temp[y * W + x] += add * Math.exp(-d * 1.1);
    }
  }
}

// Temperatur zum Zeitpunkt t (Spielkoordinaten), auch für die Messwerte
function heat(t) {
  const temp = sensor.temp;
  temp.set(base);
  const cool = span(t, 7.2, 10.6) * 2.5;                      // der Schlafsack kühlt langsam aus
  blob(temp, BAG.x, BAG.y, BAG.rx, BAG.ry, 21 - cool);
  blob(temp, BAG.x - 40, BAG.y + 4, 34, 18, 3);               // Hüfte
  blob(temp, PILLOW.x, PILLOW.y, PILLOW.r, PILLOW.r * 0.8, 17 - cool);
  for (const s of STEPS) blob(temp, s.x, s.y, s.rx, s.ry, s.warm - cool * 0.6);
  blob(temp, HANDLE.x, HANDLE.y, HANDLE.r, HANDLE.r * 1.3, 13 - cool * 0.5);
  return temp;
}

function paintSensor(t) {
  const temp = heat(t);
  const d = sensor.image.data;
  for (let i = 0; i < W * H; i++) {
    const v = temp[i] + (Math.random() - 0.5) * 0.5;          // Rauschen, jedes Bild neu
    const k = Math.round(clamp((v - T_MIN) / (T_MAX - T_MIN)) * 255) * 3;
    d[i * 4] = LUT[k];
    d[i * 4 + 1] = LUT[k + 1];
    d[i * 4 + 2] = LUT[k + 2];
    d[i * 4 + 3] = 255;
  }
  sensor.ctx.putImageData(sensor.image, 0, 0);
}

// ---------------------------------------------------------------- Kamera

// Zoom und Blickpunkt: Totale → ran an den Schlafsack → Spur entlang → zurück
function camera(t) {
  const shots = [
    [0, 2.9, { z: 1, x: 640, y: 360 }],
    [2.9, 4.3, { z: 1.85, x: 250, y: 590 }],
    [4.6, 5.8, { z: 1.35, x: 520, y: 500 }],
    [7.3, 8.1, { z: 1, x: 640, y: 360 }],
  ];
  let cam = shots[0][2];
  for (const [a, b, target] of shots) {
    if (t < a) break;
    const u = ease(span(t, a, b));
    cam = { z: cam.z + (target.z - cam.z) * u, x: cam.x + (target.x - cam.x) * u, y: cam.y + (target.y - cam.y) * u };
  }
  // Bildrand nicht verlassen
  const hw = 640 / cam.z, hh = 360 / cam.z;
  return { z: cam.z, x: clamp(cam.x, hw, 1280 - hw), y: clamp(cam.y, hh, 720 - hh) };
}

const toScreen = (cam, x, y) => [(x - cam.x) * cam.z + 640, (y - cam.y) * cam.z + 360];

function scene(ctx, cam, draw) {
  ctx.save();
  ctx.translate(640, 360);
  ctx.scale(cam.z, cam.z);
  ctx.translate(-cam.x, -cam.y);
  draw();
  ctx.restore();
}

// ---------------------------------------------------------------- Anzeigen

function label(ctx, text, x, y, { font = `bold 20px ${MONO}`, align = 'left', color = '#fff' } = {}) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function scaleBar(ctx, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a;
  const x = 1222, y = 150, h = 400;
  for (let i = 0; i < h; i += 2) {
    const k = Math.round((1 - i / h) * 255) * 3;
    ctx.fillStyle = `rgb(${LUT[k]}, ${LUT[k + 1]}, ${LUT[k + 2]})`;
    ctx.fillRect(x, y + i, 22, 2);
  }
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, 22, h);
  label(ctx, `${T_MAX},0`, x + 11, y - 12, { align: 'center', font: `bold 18px ${MONO}` });
  label(ctx, `${T_MIN},0`, x + 11, y + h + 26, { align: 'center', font: `bold 18px ${MONO}` });
  label(ctx, '°C', x + 11, y + h + 50, { align: 'center', font: `16px ${MONO}` });
  ctx.restore();
}

// Fadenkreuz mit Wert; Zahl rollt vom Umgebungswert hoch, letzte Stelle flackert
function meter(ctx, cam, mark, t) {
  const age = t - mark.from;
  if (age < 0 || t > mark.to + 0.15) return;
  const [sx, sy] = toScreen(cam, mark.x, mark.y);
  const snap = ease(span(age, 0, 0.25));
  const r = 60 - 42 * snap;
  ctx.save();
  ctx.strokeStyle = '#fff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
  ctx.shadowBlur = 0;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    ctx.moveTo(sx + dx * r * 0.45, sy + dy * r * 0.45);
    ctx.lineTo(sx + dx * r, sy + dy * r);
  }
  ctx.stroke();
  ctx.strokeRect(sx - 3, sy - 3, 6, 6);
  ctx.restore();
  if (snap < 1) return;
  const roll = ease(span(age, 0.25, 0.9));
  const tick = Math.floor(t * 6);
  const jitter = roll < 1 ? 0 : ((tick * 7) % 3 - 1) * 0.1;
  const value = 11.5 + (mark.value - 11.5) * roll + jitter - span(t, 7.2, 10.6) * 1.2;
  const txt = `${value.toFixed(1).replace('.', ',')} °C`;
  const right = sx < 900;
  label(ctx, mark.label, sx + (right ? 30 : -30), sy - 14, { align: right ? 'left' : 'right', font: `bold 18px ${SANS}` });
  label(ctx, txt, sx + (right ? 30 : -30), sy + 12, { align: right ? 'left' : 'right', font: `bold 24px ${MONO}`, color: '#fffadb' });
}

function stamp(ctx, t) {
  const s = 7 + Math.floor(t);
  label(ctx, `23:41:${String(s).padStart(2, '0')}`, 34, 690, { font: `bold 22px ${MONO}` });
  if (Math.floor(t * 1.6) % 2 === 0) {
    ctx.fillStyle = '#e8383a';
    ctx.beginPath();
    ctx.arc(1066, 46, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, 'IR', 1084, 53, { font: `bold 20px ${MONO}` });
}

// ---------------------------------------------------------------- Bild

export function drawFilm(ctx, t) {
  if (!base && !buildBase()) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 720);
    return;
  }
  if (!visible) buildVisible();
  const cam = camera(t);
  paintSensor(t);

  // Scanlinie: 0,95–2,6 s sichtbar → Wärme (von links), 8,3–9,7 s Wärme → sichtbar (von rechts)
  const scanIn = span(t, 0.95, 2.6) * 1280;
  const scanOut = 1280 - span(t, 8.3, 9.7) * 1280;
  const thermalTo = Math.min(scanIn, scanOut);
  const freeze = t >= 2.65 && t < 2.8; // Verschluss (NUC): Bild steht kurz grau

  scene(ctx, cam, () => {
    ctx.drawImage(visible, 0, 0);
  });
  if (thermalTo > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, thermalTo, 720);
    ctx.clip();
    scene(ctx, cam, () => {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(sensor.canvas, 0, 0, 1280, 720);
    });
    if (freeze) {
      ctx.fillStyle = 'rgba(70, 60, 90, 0.85)';
      ctx.fillRect(0, 0, 1280, 720);
    }
    ctx.restore();
  }
  for (const [at, x] of [[[0.95, 2.6], scanIn], [[8.3, 9.7], scanOut]]) {
    if (t < at[0] || t > at[1]) continue;
    const glow = ctx.createLinearGradient(x - 40, 0, x, 0);
    glow.addColorStop(0, 'rgba(250, 120, 18, 0)');
    glow.addColorStop(1, 'rgba(250, 160, 60, 0.35)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 40, 0, 40, 720);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x - 1, 0, 2, 720);
  }

  // Anzeigen der Kamera
  const hud = span(t, 2.6, 3.0) * (1 - span(t, 8.3, 8.8));
  scaleBar(ctx, hud);
  if (hud > 0.5) for (const mark of MARKS) meter(ctx, cam, mark, t);
  stamp(ctx, t);

  // Abblende
  const out = span(t, 9.8, 10.6);
  if (out > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${out})`;
    ctx.fillRect(0, 0, 1280, 720);
  }
}
