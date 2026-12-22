import { loadImage } from '../../core/assets.js';

// ============================================================================================
//  Wagen 23 – der Ausgang lebt, während Joseph erzählt
// ============================================================================================
// Das gemalte Bild assets/photos/ausgang.webp, darüber:
//   - das Gittertor hebt sich aus dem Bild,
//   - Schnee weht in drei Schichten herein (die nahen Flocken sinken langsam herab),
//   - Herr Tick geht als kleine Gestalt (Gegenlicht-Silhouette seiner Laufbilder) die Spur entlang, wird
//     krummer, bekommt einen Stock und weiße Haare und verschwindet zwischen den Flocken,
//   - die Bahnhofsuhr (23:47) glimmt auf, die Fenster im Dorf flackern leise.
// Die gemalte Figur im Bild wird einmal herausgeflickt (Schnee von links darüber kopiert).
// Gesteuert über stage(n): Satz n der Erzählung (src/story/wagon23.js) = Abschnitt n.
// iPad: Silhouetten, Gitter, Flocken und Lichtpunkte werden einmal vorbereitet; pro Bild nur drawImage.

const W = 1280, H = 720;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (v) => v * v * (3 - 2 * v);

// Die gemalte Gestalt im Bild (Kasten) und die Fußspur (Punkte von vorne nach hinten)
const FIGURE = { x: 650, y: 344, w: 40, h: 58 };
const TRACK = [[455, 760], [462, 700], [520, 640], [552, 600], [590, 512], [630, 452], [670, 398], [686, 380], [700, 368]];
const HORIZON = 350; // so hoch liegt der Fluchtpunkt der Schneefläche
const SIZE_AT = (y) => 52 * (y - HORIZON) / 49; // Höhe der Gestalt (Füße bei y)
const CLOCK = { x: 944, y: 296, r: 8.5 };

// Wie weit Herr Tick in jedem Abschnitt kommt (u: 0 vorne … 1 hinten), und ob er noch zu sehen ist
const WALK = [null, 0.34, 0.52, 0.63, 0.71, 0.8, 0.9, 0.95, 0.95];
const START = 0.24; // da steht er schon ein paar Schritte draußen

let ready = null;
let parts = null;

export function prepareExit() {
  ready ??= Promise.all([
    loadImage('assets/photos/ausgang.webp'),
    loadImage('assets/characters/tick/front.webp'),
    ...[1, 2, 3, 4, 5, 6, 7, 8].map((i) => loadImage(`assets/characters/tick/walk-front/frame_00${i}.webp`)),
  ]).then(([photo, stand, ...walk]) => {
    parts = {
      base: patched(photo),
      lights: windowLights(photo),
      stand: silhouette(stand),
      walk: walk.map(silhouette),
      grille: grille(),
      flakes: [1.2, 2, 3, 4.5, 7].map(flake),
      glow: glowDot(),
    };
  }).catch(() => {});
  return ready;
}

const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

// Gemalte Gestalt weg: dieselben Zeilen weiter links (gleicher Horizont) darüberkopieren, mit
// elliptisch weich auslaufendem Rand, damit keine Kante zu sehen ist
function patched(photo) {
  const c = canvas(W, H), g = c.getContext('2d');
  g.drawImage(photo, 0, 0, W, H);
  const { x, y, w, h } = FIGURE;
  const pad = 22, pw = w + pad * 2, ph = h + pad * 2, shift = 74;
  const patch = canvas(pw, ph), pg = patch.getContext('2d');
  pg.drawImage(c, x - pad - shift, y - pad, pw, ph, 0, 0, pw, ph);
  pg.globalCompositeOperation = 'destination-in';
  pg.translate(pw / 2, ph / 2);
  pg.scale(pw / ph, 1);
  const fade = pg.createRadialGradient(0, 0, ph * 0.3, 0, 0, ph / 2);
  fade.addColorStop(0, 'rgba(0,0,0,1)');
  fade.addColorStop(1, 'rgba(0,0,0,0)');
  pg.fillStyle = fade;
  pg.fillRect(-ph / 2, -ph / 2, ph, ph);
  g.drawImage(patch, x - pad, y - pad);
  return c;
}

// Helle, warme Punkte im Dorf und am Bahnhof (Fenster, Laternen): einmal aus dem Bild gesucht
function windowLights(photo) {
  const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(photo, 0, 0, W, H);
  const area = { x: 300, y: 225, w: 800, h: 140 };
  const data = g.getImageData(area.x, area.y, area.w, area.h).data;
  const found = [];
  for (let yy = 2; yy < area.h - 2; yy += 3) {
    for (let xx = 2; xx < area.w - 2; xx += 3) {
      const i = (yy * area.w + xx) * 4, r = data[i], gg = data[i + 1], b = data[i + 2];
      if (r > 225 && gg > 160 && b < 140) {
        const px = area.x + xx, py = area.y + yy;
        if (found.every((p) => Math.abs(p.x - px) + Math.abs(p.y - py) > 14)) found.push({ x: px, y: py, phase: Math.random() * 6.28, speed: 0.7 + Math.random() * 1.6 });
      }
    }
  }
  return found.slice(0, 60);
}

// Laufbild als Gegenlicht-Silhouette: warmer Saum rechts (Bahnhof), dunkler Körper; dazu die Haare extra
function silhouette(image) {
  const w = image.naturalWidth || image.width, h = image.naturalHeight || image.height;
  const body = canvas(w + 6, h), bg = body.getContext('2d');
  // warmer Saum
  bg.drawImage(image, 4, 0);
  bg.globalCompositeOperation = 'source-in';
  bg.fillStyle = '#ffcf86';
  bg.fillRect(0, 0, w + 6, h);
  bg.globalCompositeOperation = 'source-over';
  const dark = canvas(w + 6, h), dg = dark.getContext('2d');
  dg.drawImage(image, 1, 0);
  dg.globalCompositeOperation = 'source-in';
  dg.fillStyle = '#3a2c26';
  dg.fillRect(0, 0, w + 6, h);
  bg.drawImage(dark, 0, 0);
  // Haare: helle, graue Pixel oben am Kopf → als weiße Haarbüschel nachzeichnen
  const hair = canvas(w + 6, 150), hg = hair.getContext('2d', { willReadFrequently: true });
  hg.drawImage(image, 1, 0);
  const img = hg.getImageData(0, 0, w + 6, 150), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], a = d[i + 3];
    // von hinten sieht man kein Gesicht: in der Mitte nur ganz oben (Haarkranz), sonst nur an den Seiten
    const px = (i / 4) % (w + 6), py = Math.floor(i / 4 / (w + 6));
    const face = px > (w + 6) * 0.3 && px < (w + 6) * 0.7 && py > 40;
    const light = !face && a > 100 && r > 165 && Math.abs(r - b) < 40 && Math.abs(r - g) < 35;
    d[i] = d[i + 1] = d[i + 2] = 246;
    d[i + 3] = light ? 255 : 0;
  }
  hg.putImageData(img, 0, 0);
  return { body, hair, w: w + 6, h };
}

// Das Gittertor (wie im Tunnel: Eisenstäbe, zwei Querbänder, Nieten), warm angestrahlt von hinten
function grille() {
  const c = canvas(W, H + 60), g = c.getContext('2d');
  // nur in der Bogenöffnung des Tunnels
  g.beginPath();
  g.ellipse(640, 640, 500, 630, 0, 0, Math.PI * 2);
  g.clip();
  const bars = 15;
  for (let i = 0; i < bars; i++) {
    const x = 40 + (i * (W - 80)) / (bars - 1);
    const bar = g.createLinearGradient(x - 9, 0, x + 9, 0);
    bar.addColorStop(0, '#1a110b');
    bar.addColorStop(0.35, '#6b4a2e');
    bar.addColorStop(0.55, '#a8774a');
    bar.addColorStop(1, '#22150d');
    g.fillStyle = bar;
    g.fillRect(x - 9, 0, 18, H + 60);
  }
  for (const y of [150, 520]) {
    const band = g.createLinearGradient(0, y - 16, 0, y + 16);
    band.addColorStop(0, '#24170e');
    band.addColorStop(0.4, '#8a6038');
    band.addColorStop(1, '#1b110a');
    g.fillStyle = band;
    g.fillRect(0, y - 16, W, 32);
    for (let i = 0; i < bars; i++) {
      const x = 40 + (i * (W - 80)) / (bars - 1);
      g.fillStyle = '#c99a62';
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2a1a10';
      g.beginPath();
      g.arc(x + 1, y + 1.5, 3, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Spitzen unten
  g.fillStyle = '#3a2615';
  for (let i = 0; i < bars; i++) {
    const x = 40 + (i * (W - 80)) / (bars - 1);
    g.beginPath();
    g.moveTo(x - 9, H + 40);
    g.lineTo(x, H + 60);
    g.lineTo(x + 9, H + 40);
    g.fill();
  }
  return c;
}

function flake(r) {
  const s = Math.ceil(r * 2 + 4), c = canvas(s, s), g = c.getContext('2d');
  const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, r + 1.5);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(240,246,255,0.85)');
  grad.addColorStop(1, 'rgba(230,240,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, s, s);
  return c;
}

function glowDot() {
  const c = canvas(48, 48), g = c.getContext('2d');
  const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  grad.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  grad.addColorStop(0.25, 'rgba(255, 196, 100, 0.45)');
  grad.addColorStop(1, 'rgba(255, 150, 60, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 48, 48);
  return c;
}

// Punkt auf der Spur bei u (0 vorne … 1 hinten): gleichmäßig in der Tiefe, nicht auf dem Bildschirm
function trackAt(u) {
  const near = 1 / (TRACK[0][1] - HORIZON), far = 1 / (TRACK.at(-1)[1] - HORIZON);
  const y = HORIZON + 1 / (near + (far - near) * u);
  for (let i = 1; i < TRACK.length; i++) {
    const [x0, y0] = TRACK[i - 1], [x1, y1] = TRACK[i];
    if (y <= y0 && y >= y1) return { x: x0 + ((x1 - x0) * (y0 - y)) / (y0 - y1 || 1), y };
  }
  return { x: TRACK.at(-1)[0], y };
}

// Die Erzählung: stage(n) wechselt den Abschnitt, update(dt) läuft weiter, draw(ctx) malt
export function createExit() {
  let t = 0, stage = 0, vanishAt = null;
  let u = START, walking = false, stride = 0, shown = 0, clock = 0;
  const flakes = [];
  // Schichten: fern (klein, langsam fallend), mittel, nah (mit leichter Tiefenbewegung)
  for (let i = 0; i < 150; i++) {
    const layer = i < 70 ? 0 : i < 115 ? 1 : 2;
    flakes.push(layer < 2
      ? { layer, x: Math.random() * W, y: Math.random() * H, v: layer ? 70 : 34, size: layer ? 2 : Math.random() < 0.5 ? 0 : 1, phase: Math.random() * 6.28 }
      : { layer, ...nearFlake(Math.random() * 3) });
  }
  return {
    stage(n) {
      stage = n;
      if (stage >= 6 && vanishAt === null) vanishAt = t;
      // Klick zum Überspringen: Nach dem Abschied darf Tick nicht durch den nächsten Satz wiederkehren.
      if (stage >= 7) vanishAt = Math.min(vanishAt, t - 2.4);
    },
    update(dt) {
      t += dt;
      const target = WALK[Math.min(stage, WALK.length - 1)];
      if (target != null) {
        shown = Math.min(1, shown + dt / 1.2);
        // gleichmäßig in der Tiefe weiter, solange das Ziel des Abschnitts noch nicht erreicht ist
        walking = u < target - 0.002;
        if (walking) {
          u = Math.min(target, u + dt * 0.035);
          stride += dt * 6.5;
        }
      }
      if (stage >= 4) clock = Math.min(1, clock + dt / 1.6);
      const wind = 5 + 6 * Math.sin(t * 0.7);
      for (const f of flakes) {
        if (f.layer < 2) {
          f.y += f.v * dt;
          f.x += (wind * (f.layer ? 1 : 0.5) + Math.sin(t * 1.3 + f.phase) * 12) * dt;
          if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; }
          if (f.x > W + 6) f.x = -6;
        } else {
          f.y += dt * 58 * f.z;
          f.z -= dt * 0.12;
          if (f.z < 0.14 || f.y > 380 * f.z) {
            Object.assign(f, nearFlake(2));
            f.y = -380 * f.z;
          }
        }
      }
    },
    get vanished() {
      return vanishAt !== null && t - vanishAt >= 2.4;
    },
    draw(ctx) {
      if (!parts) {
        ctx.fillStyle = '#0d1424';
        ctx.fillRect(0, 0, W, H);
        return;
      }
      ctx.drawImage(parts.base, 0, 0);
      // Lichter im Dorf flackern leise, die Uhr glimmt
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts.lights) {
        const a = 0.12 + 0.12 * Math.sin(t * p.speed + p.phase) + (Math.sin(t * 7.3 + p.phase * 3) > 0.96 ? 0.15 : 0);
        if (a <= 0.02) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(parts.glow, p.x - 9, p.y - 9, 18, 18);
      }
      ctx.restore();
      drawClock(ctx, clock, t);
      // ferne Flocken hinter Herrn Tick
      drawFar(ctx, flakes, 0);
      drawTick(ctx, { u, walking, stride, shown, t, gone: vanishAt !== null ? clamp((t - vanishAt - 0.4) / 2) : 0 });
      drawFar(ctx, flakes, 1);
      drawNear(ctx, flakes);
      // das Gitter hebt sich (in den ersten 2,6 s)
      const lift = ease(clamp((t - 0.3) / 2.6));
      if (lift < 1) {
        ctx.drawImage(parts.grille, 0, -lift * (H + 80));
        if (lift < 0.15) {
          ctx.fillStyle = `rgba(6, 4, 2, ${0.35 * (1 - lift / 0.15)})`;
          ctx.fillRect(0, 0, W, H);
        }
      }
    },
  };
}

function nearFlake(z = 3) {
  const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 520;
  return { z: 0.6 + Math.random() * z, x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7 - 60, spin: Math.random() * 6.28 };
}

function drawFar(ctx, flakes, layer) {
  const sprite = parts.flakes;
  for (const f of flakes) {
    if (f.layer !== layer) continue;
    const s = sprite[f.size];
    ctx.globalAlpha = layer ? 0.85 : 0.6;
    ctx.drawImage(s, f.x - s.width / 2, f.y - s.height / 2);
  }
  ctx.globalAlpha = 1;
}

// Nahe Flocken: sinken im Vordergrund und werden dabei etwas größer
function drawNear(ctx, flakes) {
  const cx = 640, cy = 360;
  for (const f of flakes) {
    if (f.layer !== 2) continue;
    const k = 1 / f.z;
    const x = cx + f.x * k, y = cy + f.y * k;
    if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
    const s = parts.flakes[k > 3.5 ? 4 : k > 2 ? 3 : 2];
    const size = s.width * Math.min(2.2, 0.5 + k * 0.4);
    ctx.globalAlpha = clamp((3.6 - f.z) / 1.2) * clamp((f.z - 0.14) / 0.25) * 0.85;
    ctx.drawImage(s, x - size / 2, y - size / 2, size, size);
  }
  ctx.globalAlpha = 1;
}

function drawClock(ctx, k, t) {
  const { x, y, r } = CLOCK;
  ctx.save();
  if (k > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = k * (0.55 + 0.1 * Math.sin(t * 2.1));
    ctx.drawImage(parts.glow, x - 26, y - 26, 52, 52);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#2b1d12';
  ctx.beginPath();
  ctx.arc(x, y, r + 1.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgb(${Math.round(150 + 105 * k)}, ${Math.round(132 + 100 * k)}, ${Math.round(100 + 80 * k)})`;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // 23:47
  ctx.strokeStyle = '#2b1d12';
  ctx.lineCap = 'round';
  const hand = (turn, len, width) => {
    const a = turn * Math.PI * 2 - Math.PI / 2;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  };
  hand((11 + 47 / 60) / 12, r * 0.55, 1.6);
  hand(47 / 60, r * 0.85, 1.1);
  ctx.restore();
}

// Herr Tick von hinten im Gegenlicht: je weiter er geht, desto krummer, mit Stock und weißen Haaren
function drawTick(ctx, { u, walking, stride, shown, t, gone }) {
  if (shown <= 0 || gone >= 1) return;
  const { x, y } = trackAt(u);
  const age = ease(clamp((u - START - 0.025) / 0.31));
  const frame = walking ? parts.walk[Math.floor(stride) % 8] : parts.stand;
  const height = SIZE_AT(y) * (1 - 0.1 * age);
  const k = height / frame.h;
  const w = frame.w * k;
  ctx.save();
  ctx.globalAlpha = shown * (1 - gone) * (u > 0.85 ? 1 - (u - 0.85) * 2.5 : 1);
  ctx.translate(x, y);
  // Rumpf und Beine, dann Kopf und Schultern etwas tiefer (der Rücken krümmt sich)
  const neck = 200, drop = 34 * age, lean = Math.sin(stride * Math.PI) * 0.02 * (walking ? 1 : 0);
  ctx.rotate(lean);
  ctx.drawImage(frame.body, 0, neck - 20, frame.w, frame.h - neck + 20, -w / 2, -height + (neck - 20) * k, w, (frame.h - neck + 20) * k);
  ctx.drawImage(frame.body, 0, 0, frame.w, neck, -w / 2 + 6 * age * k, -height + drop * k, w, neck * k);
  if (age > 0) {
    ctx.globalAlpha *= age;
    ctx.drawImage(frame.hair, 0, 0, frame.w, 150, -w / 2 + 6 * age * k, -height + drop * k, w, 150 * k);
    // der Stock
    ctx.strokeStyle = '#1d1712';
    ctx.lineWidth = Math.max(1.2, 9 * k);
    ctx.beginPath();
    ctx.moveTo(w * 0.36, -height * 0.5);
    ctx.lineTo(w * 0.42 + Math.sin(stride * Math.PI) * 3 * k, 0);
    ctx.stroke();
  }
  ctx.restore();
  // ein Hauch Atem in der kalten Luft
  if (shown > 0.5 && gone < 0.5) {
    const breath = (t * 0.6) % 1;
    ctx.save();
    ctx.globalAlpha = 0.18 * (1 - breath) * (1 - gone * 2);
    ctx.drawImage(parts.flakes[3], x + w * 0.1 + breath * 8, y - height * 0.95 - breath * 10, 6 + breath * 10, 6 + breath * 10);
    ctx.restore();
  }
}
