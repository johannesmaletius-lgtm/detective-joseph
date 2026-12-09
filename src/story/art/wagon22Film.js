import { loadImage } from '../../core/assets.js';

// Wagen 22: kurze Zwischensequenz, wenn er die Mütze abnimmt – im Stil „Double Exposure“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/double-exposure/STYLE.md; Code des Stils MIT,
// Copyright (c) 2026 SecondFirst Pty Ltd, trading as LemoLab). Hier ohne WebGL, nur mit Canvas.
//
// Ein Umriss ist ein Fenster: Der Mann mit Josephs Mütze steht als dunkle Büste im Schneedunst, in ihm entwickelt
// sich das Pressefoto (der Bahnsteig in der Nacht, als der Zug nicht kam), die Lampen darin gehen an. Die Mütze
// hebt sich ab – über den Umriss legt sich ein zweiter, ganzer Umriss (der Schaffner, ohne Mütze), in ihm das
// Familienfoto, die Kerzen am Baum gehen eine nach der anderen an. Dann geht er aus dem Bild und lässt sein
// Inneres zurück, bis die Lichter verlöschen.
//
// Regeln aus dem Stil, hier übernommen:
// - Schwarzweiß-Fotos, die einzige Farbe ist warmes Lampenlicht (nur in den Fenstern der Umrisse).
// - Zwei Geschwindigkeiten: das Foto im Umriss wandert langsamer als der Umriss.
// - Umrisse haben einen dunklen Innenrand und einen hellen Hof (sonst wirken sie wie Aufkleber).
// - Überlagern statt verwandeln: der zweite Umriss blendet ganz über den ersten, nie ein Zwischending.
// - „Develop the second exposure“: auf ein Klicken druckt sich das Foto von unten in den dunklen Umriss.
// - Keine Wischblenden, keine Weißblitze; am Ende verlässt der Umriss das Bild und lässt seinen Ort zurück.
// iPad: Masken, Ränder und Graufotos werden einmal vorbereitet (prepareCapFilm), pro Bild nur Bilder übereinander.

export const FILM_LENGTH = 10.6;

export const FILM_CUES = [
  { at: 1.4, sound: 'click' },
  { at: 2.7, sound: 'chime' },
  { at: 4.0, sound: 'paper' },
  { at: 5.5, sound: 'click' },
  { at: 6.0, sound: 'chime' },
  { at: 7.7, sound: 'footsteps' },
];

const W = 1280, H = 720;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
const ei = (v) => clamp(v) ** 2.2;

// Büste: obere Zeilen der Figurenbilder (Kopf, Schal, Brust), groß, läuft unten aus dem Bild
const CROP = 330;           // Zeilen des Figurenbilds
const BUST = { x: 470, y: 92, h: 640 };
const SCALE = BUST.h / CROP;
const CAP = [[7, 30], [10, 10], [75, 0], [130, 10], [166, 52], [150, 60], [100, 56], [45, 76], [20, 96], [6, 76]]; // Mütze im Figurenbild

// Lampen in den Fotos (Anteil von Breite/Höhe; mit tools-freiem Blick und Helligkeitsflecken bestimmt)
const PRESS_LAMPS = [[0.51, 0.365, 1], [0.6, 0.49, 0.8], [0.07, 0.36, 0.6], [0.2, 0.37, 0.6]];
const FAMILY_LAMPS = [[0.69, 0.24, 0.7], [0.716, 0.15, 0.7], [0.885, 0.193, 0.7], [0.909, 0.318, 0.7], [0.954, 0.412, 0.7], [0.093, 0.434, 1]];

let ready = null;
let parts = null;

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Schwarzweiß mit kühlen Schatten und warmen Lichtern (ganz leicht), einmal gerechnet
function monochrome(image) {
  const c = canvas(image.naturalWidth, image.naturalHeight);
  const g = c.getContext('2d');
  g.drawImage(image, 0, 0);
  const data = g.getImageData(0, 0, c.width, c.height);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    let y = (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
    y = y * y * (3 - 2 * y) * 0.9 + y * 0.1; // weiche S-Kurve
    const v = y * 235;
    d[i] = v + (y - 0.5) * 10;
    d[i + 1] = v + (y - 0.5) * 3;
    d[i + 2] = v - (y - 0.5) * 8 + 4;
  }
  g.putImageData(data, 0, 0);
  return c;
}

// Maske (schwarz), Innenrand und Hof aus dem Alphakanal einer Figur
function silhouette(image, { capOnly = false, withoutCap = false } = {}) {
  const w = Math.round(image.naturalWidth * SCALE), h = BUST.h;
  const mask = canvas(w + 80, h + 40); // Rand für den Hof
  const g = mask.getContext('2d');
  const clipCap = () => {
    g.beginPath();
    CAP.forEach(([x, y], i) => (i ? g.lineTo(40 + x * SCALE, 20 + y * SCALE) : g.moveTo(40 + x * SCALE, 20 + y * SCALE)));
    g.closePath();
  };
  g.save();
  if (capOnly) { clipCap(); g.clip(); }
  g.drawImage(image, 0, 0, image.naturalWidth, CROP, 40, 20, w, h);
  g.restore();
  if (withoutCap) { g.save(); g.globalCompositeOperation = 'destination-out'; clipCap(); g.fill(); g.restore(); }
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#000';
  g.fillRect(0, 0, mask.width, mask.height);
  g.globalCompositeOperation = 'source-over';
  // weiche Fassung über Verkleinern/Vergrößern (kein Weichzeichner)
  const small = canvas(Math.ceil(mask.width / 10), Math.ceil(mask.height / 10));
  const s = small.getContext('2d');
  s.imageSmoothingQuality = 'high';
  s.drawImage(mask, 0, 0, small.width, small.height);
  const soft = canvas(mask.width, mask.height);
  const sg = soft.getContext('2d');
  sg.imageSmoothingQuality = 'high';
  sg.drawImage(small, 0, 0, soft.width, soft.height);
  const m = g.getImageData(0, 0, mask.width, mask.height).data;
  const b = sg.getImageData(0, 0, mask.width, mask.height).data;
  const rim = canvas(mask.width, mask.height), halo = canvas(mask.width, mask.height);
  const rd = rim.getContext('2d').createImageData(mask.width, mask.height);
  const hd = halo.getContext('2d').createImageData(mask.width, mask.height);
  for (let i = 3; i < m.length; i += 4) {
    const inside = m[i] / 255, blur = b[i] / 255;
    rd.data[i] = 255 * clamp(inside * (1 - blur) * 2.2) * 0.85; // dunkler Innenrand
    hd.data[i - 3] = 230; hd.data[i - 2] = 232; hd.data[i - 1] = 236;
    hd.data[i] = 255 * clamp((1 - inside) * blur * 1.6) * 0.5; // heller Hof außen
  }
  rim.getContext('2d').putImageData(rd, 0, 0);
  halo.getContext('2d').putImageData(hd, 0, 0);
  return { mask, rim, halo, w: mask.width, h: mask.height, layer: canvas(mask.width, mask.height) };
}

// Draußen: kühler Dunst über Schnee, heller als das Innere der Umrisse (sonst verschwimmt alles)
function paintOutside() {
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#1c1f24');
  sky.addColorStop(0.55, '#5d6168');
  sky.addColorStop(0.75, '#7a7d82');
  sky.addColorStop(1, '#3a3c40');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);
  // ferne Bäume am Horizont, ganz blass
  g.fillStyle = 'rgba(40, 44, 50, 0.45)';
  for (let x = 0; x < W; x += 18) {
    const h = 30 + ((x * 7919) % 47);
    g.beginPath();
    g.moveTo(x - 12, 520);
    g.lineTo(x, 520 - h);
    g.lineTo(x + 12, 520);
    g.fill();
  }
  g.fillStyle = 'rgba(0, 0, 0, 0.0)';
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.6)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  return c;
}

// Feines Korn, vier Platten
function paintGrain(seed) {
  const c = canvas(320, 180);
  const g = c.getContext('2d');
  const d = g.createImageData(320, 180);
  let a = seed;
  for (let i = 0; i < d.data.length; i += 4) {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    const v = a % 255;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 18;
  }
  g.putImageData(d, 0, 0);
  return c;
}

export function prepareCapFilm() {
  ready ??= Promise.all([
    loadImage('assets/characters/anderer-joseph/right.webp'),
    loadImage('assets/characters/schaffner/right.webp'),
    loadImage('assets/photos/pressefoto.webp'),
    loadImage('assets/photos/familienfoto.webp'),
  ]).then(([capped, bare, press, family]) => {
    parts = {
      capped: silhouette(capped, { withoutCap: true }),
      cap: silhouette(capped, { capOnly: true }),
      bare: silhouette(bare),
      press: monochrome(press),
      family: monochrome(family),
      outside: paintOutside(),
      grain: [1, 2, 3, 4].map((k) => paintGrain(k * 7777)),
    };
  }).catch(() => {});
  return ready;
}

// Lampe: warmer Schein um einen hellen Kern
function lamp(g, x, y, r, k) {
  if (k <= 0.01) return;
  const grad = g.createRadialGradient(x, y, 0, x, y, r);
  grad.addColorStop(0, `rgba(255, 219, 158, ${0.95 * k})`);
  grad.addColorStop(0.18, `rgba(255, 161, 82, ${0.55 * k})`);
  grad.addColorStop(1, 'rgba(255, 161, 82, 0)');
  g.fillStyle = grad;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

// Ein Umriss mit Foto darin. photo: { image, x, y, w, h, lamps, lit(i) }, develop: 0 … 1 (von unten)
function window_(ctx, sil, x, y, alpha, photo, develop) {
  if (alpha <= 0.01) return;
  const g = sil.layer.getContext('2d');
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(0, 0, sil.w, sil.h);
  g.fillStyle = '#121316';
  g.fillRect(0, 0, sil.w, sil.h);
  if (photo && develop > 0) {
    // Foto im Fenster (in Bildschirmkoordinaten gedacht, hier relativ zur Ebene)
    const top = sil.h * (1 - develop);
    g.save();
    g.beginPath();
    g.rect(0, top, sil.w, sil.h - top);
    g.clip();
    g.drawImage(photo.image, photo.x - x, photo.y - y, photo.w, photo.h);
    g.fillStyle = 'rgba(10, 10, 12, 0.28)'; // Inneres dunkler als draußen
    g.fillRect(0, 0, sil.w, sil.h);
    g.globalCompositeOperation = 'lighter';
    photo.lamps.forEach(([u, v, size], i) => lamp(g, photo.x - x + u * photo.w, photo.y - y + v * photo.h, 46 * size, photo.lit(i)));
    g.restore();
    // weiche Entwicklungskante
    if (develop < 1) {
      const edge = g.createLinearGradient(0, top - 40, 0, top + 30);
      edge.addColorStop(0, 'rgba(18, 19, 22, 0)');
      edge.addColorStop(0.6, 'rgba(18, 19, 22, 0.9)');
      edge.addColorStop(1, 'rgba(18, 19, 22, 0)');
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = edge;
      g.fillRect(0, top - 40, sil.w, 70);
    }
  }
  g.globalCompositeOperation = 'source-over';
  g.drawImage(sil.rim, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(sil.mask, 0, 0);
  g.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = alpha * 0.9;
  ctx.drawImage(sil.halo, x, y);
  ctx.globalAlpha = alpha;
  ctx.drawImage(sil.layer, x, y);
  ctx.globalAlpha = 1;
}

// Schnee draußen
function snow(ctx, t) {
  ctx.fillStyle = 'rgba(235, 238, 244, 0.7)';
  for (let i = 0; i < 70; i++) {
    const sx = (i * 173.3) % W, speed = 18 + (i % 7) * 6;
    const x = (sx + Math.sin(t * 0.7 + i) * 14 + t * 10) % W;
    const y = ((i * 97.1) % H + t * speed) % H;
    const s = 1 + (i % 3) * 0.7;
    ctx.fillRect(x, y, s, s);
  }
}

// Ein Bild der Zwischensequenz zur Zeit t (Sekunden)
export function drawCapFilm(ctx, t) {
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  if (!parts) {
    prepareCapFilm();
    ctx.restore();
    return;
  }
  const fadeIn = span(t, 0, 0.7), fadeOut = 1 - span(t, 9.9, 10.6);
  ctx.globalAlpha = fadeIn * fadeOut;
  ctx.drawImage(parts.outside, 0, 0);
  snow(ctx, t);
  ctx.globalAlpha = 1;

  const drift = t * 3; // der Umriss atmet und wandert kaum, das Foto darin langsamer
  const breathe = Math.sin(t * 1.6) * 2;
  const bx = BUST.x - 40 + drift * 0.6, by = BUST.y - 20 + breathe;

  // 1) Der Mann mit der Mütze, darin der Bahnsteig in jener Nacht
  const a1 = span(t, 0.6, 1.3) * (1 - ease(span(t, 4.4, 5.6)));
  const press = {
    image: parts.press, x: 30 + drift * 0.25, y: 40, w: 1050, h: 700, lamps: PRESS_LAMPS,
    lit: (i) => ease(span(t, 2.6 + i * 0.35, 3.0 + i * 0.35)) * (0.85 + 0.15 * Math.sin(t * 5 + i)),
  };
  window_(ctx, parts.capped, bx, by, a1 * fadeOut, press, ease(span(t, 1.4, 2.7)));
  // die Mütze: gehört zum ersten Umriss, hebt sich dann ab und verweht
  const lift = ease(span(t, 4.0, 5.4));
  const capAlpha = span(t, 0.6, 1.3) * (1 - span(t, 4.6, 5.5));
  if (capAlpha > 0.01) {
    ctx.save();
    ctx.translate(bx + 40 + 80 * SCALE, by + 20 + 40 * SCALE);
    ctx.translate(lift * 60, -lift * 170);
    ctx.rotate(-lift * 0.35);
    ctx.translate(-(bx + 40 + 80 * SCALE), -(by + 20 + 40 * SCALE));
    window_(ctx, parts.cap, bx, by, capAlpha * fadeOut, press, ease(span(t, 1.4, 2.7)));
    ctx.restore();
  }

  // 2) Darüber der ganze zweite Umriss: der Schaffner, darin das Familienfoto; er geht am Ende hinaus
  const walk = ei(span(t, 7.7, 9.6));
  const sx = bx - walk * 820;
  const a2 = ease(span(t, 4.4, 5.6));
  const family = {
    image: parts.family, x: 380 + drift * 0.3, y: -20, w: 570, h: 760, lamps: FAMILY_LAMPS,
    lit: (i) => ease(span(t, 5.9 + i * 0.3, 6.3 + i * 0.3)) * (1 - span(t, 9.4 + i * 0.12, 9.9 + i * 0.12)) * (0.85 + 0.15 * Math.sin(t * 6 + i * 2)),
  };
  // Was er zurücklässt: sein Inneres bleibt als blasser Umriss stehen, wo er war
  const left = span(t, 8.0, 9.2) * fadeOut;
  if (left > 0.01) window_(ctx, parts.bare, bx, by, left * 0.55, family, 1);
  window_(ctx, parts.bare, sx, by, a2 * fadeOut, family, ease(span(t, 5.5, 6.4)));

  // Korn über allem
  ctx.globalAlpha = 1;
  const grain = parts.grain[Math.floor(t * 24) % 4];
  ctx.drawImage(grain, 0, 0, W, H);
  ctx.restore();
}
