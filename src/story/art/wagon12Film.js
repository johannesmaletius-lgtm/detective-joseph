import { loadImage } from '../../core/assets.js';

// Wagen 12: Herrn Molls Erinnerung als kurzer Film – im Stil „Double Exposure“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/double-exposure/STYLE.md). Läuft, während Moll erzählt.
//
// Regeln aus dem Stil, hier übernommen:
// - Eine Silhouette ist ein Fenster: Molls Umriss trägt den Salon jener Nacht, der Umriss der Kleinen mit
//   dem Stoffhasen trägt ihre Mutter und den Weihnachtsbaum (Familienfoto, ohne den Schaffner – der
//   kommt erst in Tür 13).
// - Schwarz-weiße Bilder, nur Lampenlicht ist warm. Draußen (aus Code: Schneenacht) ist heller und
//   einfacher als drinnen, damit die Umrisse stehen. Innenrand dunkler, außen ein feiner Schein.
// - Zwei Geschwindigkeiten: das Bild im Umriss wandert langsamer als der Umriss.
// - Anfang: eine Lampe im Dunkeln, die sich als Lampe IM Umriss herausstellt; das Bild „entwickelt“ sich
//   von unten in den dunklen Umriss (Verschlussklicken). Lampen gehen eine nach der anderen an, jede mit
//   einem Ton aus Molls Lied. Superimpose statt Morph: der zweite Umriss blendet ganz ein.
// - Ende: der Tunnel schiebt sich darüber, die Lampen gehen aus, eine bleibt – dann Dunkel.
// Alles auf dem Canvas ohne Weichzeichner (iPad): Rand und Schein sind einmal vorberechnet.
//
// Der Film folgt Molls Sätzen: film.stage(n) beim n-ten Satz (0–5), film.end() nach dem letzten.

const W = 1280;
const H = 720;
const LAMP = '255, 161, 82';
const CORE = '255, 219, 158';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (v) => { const x = clamp(v); return x * x * (3 - 2 * x); };
const span = (t, a, b) => smooth((t - a) / (b - a));

const images = {};
for (const [key, src] of Object.entries({
  moll: 'assets/characters/moll/right.webp',
  mira: 'assets/characters/mira/left.webp',
  salon: 'assets/scenes/wagon-12/background.webp',
  family: 'assets/photos/familienfoto.webp',
})) loadImage(src).then((image) => { images[key] = image; });

export function filmReady() {
  return Boolean(images.moll && images.mira && images.salon && images.family);
}

// ---------------------------------------------------------------- einmal vorberechnet

const prepared = {};
function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Schwarz-Weiß mit kühlen Schatten und warmen Lichtern, etwas dunkler als draußen.
// crop = Ausschnitt [x, y, w, h] im Bild; fillWindows: durchsichtige Stellen (Fenster) hell füllen.
function monochrome(image, crop, { gain = 0.82, lift = 0, behind = '#55595f' } = {}) {
  const [x, y, w, h] = crop;
  const c = canvas(w, h);
  const g = c.getContext('2d');
  g.fillStyle = behind; // hinter durchsichtigen Stellen (Fenster im Salonbild)
  g.fillRect(0, 0, w, h);
  g.drawImage(image, x, y, w, h, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h);
  const p = data.data;
  for (let i = 0; i < p.length; i += 4) {
    let l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
    l = clamp(l * 1.15 - 0.05);
    l = l * l * (3 - 2 * l) * 0.6 + l * 0.4; // weiche S-Kurve
    l = clamp(l * gain + lift * (1 - i / p.length));
    p[i] = 255 * clamp(l * 1.02 + 0.01);
    p[i + 1] = 255 * clamp(l * 1.0 + 0.005);
    p[i + 2] = 255 * clamp(l * 0.96 + 0.035 * (1 - l));
  }
  g.putImageData(data, 0, 0);
  return c;
}

// Umriss: Maske, dunkler Innenrand und heller Schein außen (aus einer weich vergrößerten Kopie)
function outline(image) {
  const h = 320;
  const w = Math.round((image.width / image.height) * h);
  const pad = 24;
  const cw = w + pad * 2;
  const ch = h + pad * 2;
  const mask = canvas(cw, ch);
  mask.getContext('2d').drawImage(image, pad, pad, w, h);
  // „Weichzeichnen“ ohne Filter: klein rechnen, wieder groß
  const small = canvas(Math.ceil(cw / 7), Math.ceil(ch / 7));
  const sg = small.getContext('2d');
  sg.drawImage(mask, 0, 0, small.width, small.height);
  const soft = canvas(cw, ch);
  const fg = soft.getContext('2d');
  fg.imageSmoothingQuality = 'high';
  fg.drawImage(small, 0, 0, cw, ch);
  const A = mask.getContext('2d').getImageData(0, 0, cw, ch).data;
  const B = fg.getImageData(0, 0, cw, ch).data;
  const rim = canvas(cw, ch);
  const halo = canvas(cw, ch);
  const rg = rim.getContext('2d');
  const hg = halo.getContext('2d');
  const R = rg.createImageData(cw, ch);
  const L = hg.createImageData(cw, ch);
  for (let i = 3; i < A.length; i += 4) {
    const a = A[i] / 255;
    const b = B[i] / 255;
    R.data[i] = 255 * a * clamp((1 - b) * 2.4) * 0.75;       // innen am Rand dunkler
    L.data[i - 3] = 236; L.data[i - 2] = 238; L.data[i - 1] = 242;
    L.data[i] = 255 * (1 - a) * clamp(b * 1.6) * 0.32;          // außen ein feiner Schein
  }
  rg.putImageData(R, 0, 0);
  hg.putImageData(L, 0, 0);
  return { mask, rim, halo, pad, w, h };
}

function prepare() {
  if (prepared.done || !filmReady()) return prepared.done;
  prepared.moll = outline(images.moll);
  prepared.mira = outline(images.mira);
  // Salon: nur der Teil mit Klavier, Tischlampe und Deckenlampe (Vorschau-Koordinaten 1024 × 683)
  const k = images.salon.width / 1024;
  prepared.salon = monochrome(images.salon, SALON_CROP.map((v) => Math.round(v * k)), { gain: 0.78 });
  // Familienfoto: nur die Mutter und der Baum (rechts), der Schaffner bleibt draußen
  const f = images.family;
  const sx = f.width / 620;
  const sy = f.height / 827;
  prepared.familyCrop = [Math.round(318 * sx), Math.round(40 * sy), Math.round(272 * sx), Math.round(740 * sy)];
  prepared.family = monochrome(f, prepared.familyCrop, { gain: 0.8 });
  prepared.layer = canvas(W, H);
  prepared.snow = snowLayer();
  prepared.grain = grainTile();
  prepared.vignette = vignette();
  prepared.snowLayers = [0.5, 1].map((size) => {
    const c = canvas(W, H);
    const g = c.getContext('2d');
    const tile = 512 * size;
    for (let x = 0; x < W; x += tile) for (let y = 0; y < H; y += tile) g.drawImage(prepared.snow, x, y, tile, tile);
    return c;
  });
  prepared.grainPattern = prepared.layer.getContext('2d').createPattern(prepared.grain, 'repeat');
  // unten etwas dunkler (in der Vignette), damit die Untertitel auf dem hellen Schneehimmel lesbar bleiben
  const sb = prepared.vignette.getContext('2d');
  const band = sb.createLinearGradient(0, H - 200, 0, H);
  band.addColorStop(0, 'rgba(0, 0, 0, 0)');
  band.addColorStop(0.6, 'rgba(0, 0, 0, 0.32)');
  band.addColorStop(1, 'rgba(0, 0, 0, 0.42)');
  sb.fillStyle = band;
  sb.fillRect(0, H - 200, W, 200);
  prepared.done = true;
  return true;
}

function snowLayer() {
  // Ein Schneetuch, das gekachelt nach unten wandert (zwei Ebenen, verschieden schnell)
  const c = canvas(512, 512);
  const g = c.getContext('2d');
  let s = 7;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 140; i++) {
    const r = 0.8 + rnd() * 1.6;
    g.fillStyle = `rgba(250, 251, 252, ${0.35 + rnd() * 0.5})`;
    g.beginPath();
    g.arc(rnd() * 512, rnd() * 512, r, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function grainTile() {
  const c = canvas(256, 256);
  const g = c.getContext('2d');
  const d = g.createImageData(256, 256);
  let s = 3;
  for (let i = 0; i < d.data.length; i += 4) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const v = s >>> 24;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 18;
  }
  g.putImageData(d, 0, 0);
  return c;
}

function vignette() {
  const c = canvas(W, H);
  const g = c.getContext('2d');
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0, 0, 0, 0)');
  v.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
  return c;
}

// Ein bildschirmgroßes Bild um (dx, dy) verschoben zeichnen, was rechts/unten hinausläuft, kommt links/oben wieder
function wrapped(ctx, image, dx, dy) {
  const x = Math.round(dx);
  const y = Math.round(dy);
  for (const [sx, sy, w, h, tx, ty] of [
    [0, 0, W - x, H - y, x, y],
    [W - x, 0, x, H - y, 0, y],
    [0, H - y, W - x, y, x, 0],
    [W - x, H - y, x, y, 0, 0],
  ]) if (w > 0 && h > 0) ctx.drawImage(image, sx, sy, w, h, tx, ty, w, h);
}

// ---------------------------------------------------------------- die beiden Fenster

// Lampen in Bildkoordinaten (0–1) der Füllung
const SALON_CROP = [0, 0, 470, 683];
const SALON_LAMPS = [
  [178, 212, 0.9],  // Tischlampe am Klavier – mit ihr beginnt der Film
  [405, 28, 0.7],   // Deckenlampe
  [118, 232, 0.45], // Rosen im Lampenlicht
  [300, 186, 0.5],  // Messinglampe an der Wand
].map(([x, y, r]) => ({ u: (x - SALON_CROP[0]) / SALON_CROP[2], v: y / SALON_CROP[3], r }));
// Familienfoto (Koordinaten im Ausschnitt): Kerzen am Baum, die oberste zuletzt – sie bleibt am längsten
const FAMILY_LAMPS = [
  [492, 312], [565, 270], [428, 212], [548, 172], [442, 128],
].map(([x, y], i) => ({ u: (x - 318) / 272, v: (y - 40) / 740, r: i === 4 ? 0.8 : 0.55 }));

// Wo die Umrisse stehen (Bildschirm) und wie groß: Brustbild, die Füße weit unter dem Bildrand
const MOLL = { x: 300, y: 30, h: 2300 };
const MIRA = { x: 930, y: 70, h: 900 };

function figureBox(fig, shape, drift) {
  const scale = fig.h / shape.h;
  const w = shape.w * scale;
  return { x: fig.x - w / 2 + drift, y: fig.y, w, h: fig.h, scale };
}

// Ein Fenster zeichnen: Füllung + Lampen, „entwickelt“ von unten, in den dunklen Umriss gesetzt
function drawWindow(ctx, shape, box, fill, fillRect, lamps, { alpha, develop, lampLevel, dark = 0 }) {
  if (alpha <= 0) return;
  const L = prepared.layer;
  const g = L.getContext('2d');
  const s = box.scale;
  const mx = box.x - shape.pad * s;
  const my = box.y - shape.pad * s;
  const mw = shape.mask.width * s;
  const mh = shape.mask.height * s;
  // nur im Bereich des Umrisses arbeiten (spart viel)
  const bx = Math.max(0, Math.floor(mx));
  const by = Math.max(0, Math.floor(my));
  const bw = Math.min(W, Math.ceil(mx + mw)) - bx;
  const bh = Math.min(H, Math.ceil(my + mh)) - by;
  if (bw <= 0 || bh <= 0) return;
  g.save();
  g.beginPath();
  g.rect(bx, by, bw, bh);
  g.clip();
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  g.clearRect(bx, by, bw, bh);
  // Füllung
  g.drawImage(fill, fillRect.x, fillRect.y, fillRect.w, fillRect.h);
  if (dark > 0) {
    g.fillStyle = `rgba(4, 4, 6, ${dark})`;
    g.fillRect(bx, by, bw, bh);
  }
  // Lampen: warmer Schein + heißer Kern
  g.globalCompositeOperation = 'lighter';
  lamps.forEach((lamp, i) => {
    const k = lampLevel(i);
    if (k <= 0) return;
    const x = fillRect.x + lamp.u * fillRect.w;
    const y = fillRect.y + lamp.v * fillRect.h;
    const r = 90 * lamp.r;
    const glow = g.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, `rgba(${CORE}, ${0.9 * k})`);
    glow.addColorStop(0.12, `rgba(${LAMP}, ${0.7 * k})`);
    glow.addColorStop(0.45, `rgba(${LAMP}, ${0.22 * k})`);
    glow.addColorStop(1, `rgba(${LAMP}, 0)`);
    g.fillStyle = glow;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  });
  // Entwickeln: von unten nach oben, weiche Kante (fertig entwickelt: nichts mehr zu tun)
  if (develop < 1) {
    g.globalCompositeOperation = 'destination-in';
    const edge = H + 120 - develop * (H + 240);
    const dev = g.createLinearGradient(0, edge - 120, 0, edge + 120);
    dev.addColorStop(0, 'rgba(0, 0, 0, 0)');
    dev.addColorStop(1, 'rgba(0, 0, 0, 1)');
    g.fillStyle = dev;
    g.fillRect(bx, by, bw, bh);
  }
  // darunter der dunkle Umriss (erste Belichtung)
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = '#121315';
  g.fillRect(bx, by, bw, bh);
  // nur im Umriss
  g.globalCompositeOperation = 'destination-in';
  g.drawImage(shape.mask, mx, my, mw, mh);
  g.globalCompositeOperation = 'source-atop';
  g.drawImage(shape.rim, mx, my, mw, mh);
  g.restore();

  ctx.save();
  ctx.globalAlpha = alpha * 0.9;
  ctx.drawImage(shape.halo, mx, my, mw, mh);
  ctx.globalAlpha = alpha;
  ctx.drawImage(L, bx, by, bw, bh, bx, by, bw, bh);
  ctx.restore();
}

// ---------------------------------------------------------------- der Film

export function createMemoryFilm({ onLamp = () => {}, onShutter = () => {} } = {}) {
  let t = 0;
  const at = [0, Infinity, Infinity, Infinity, Infinity, Infinity, Infinity]; // Beginn der Abschnitte 0–5, Ende
  let current = 0;
  const salonLit = [];   // wann welche Lampe angegangen ist
  const familyLit = [];
  const out = [];        // wann welche Lampe im Tunnel ausgeht
  let shutters = 0;

  // Zeitpunkt im Abschnitt (oder vorher: negativ)
  const local = (n) => t - at[n];

  return {
    get finished() {
      return t - at[6] > 2.6;
    },
    stage(n) {
      if (n > current) {
        for (let i = current + 1; i <= n; i++) at[i] = Math.max(t, at[i - 1] + 0.01);
        current = n;
      }
    },
    end() {
      this.stage(6);
    },
    update(dt) {
      if (!prepare()) return;
      t += dt;
      // Abschnitt 0: eine Lampe im Dunkeln, dann entwickelt sich Moll (Klick), dann die anderen Lampen
      if (salonLit.length === 0 && local(0) > 0.4) { salonLit.push(t); onLamp(0); }
      if (shutters === 0 && local(0) > 1.5) { shutters = 1; onShutter(); }
      if (salonLit.length > 0 && salonLit.length < SALON_LAMPS.length && local(0) > 2.6 + (salonLit.length - 1) * 0.55) {
        onLamp(salonLit.length);
        salonLit.push(t);
      }
      // Abschnitt 1: die Kleine entwickelt sich (Klick), die Kerzen am Baum gehen an
      if (shutters === 1 && local(1) > 0.6) { shutters = 2; onShutter(); }
      const candleStart = Math.min(at[1] + 1.8, at[2]);
      if (t > candleStart && familyLit.length < FAMILY_LAMPS.length && t - candleStart > familyLit.length * 0.6) {
        onLamp(SALON_LAMPS.length + familyLit.length);
        familyLit.push(t);
      }
      // Abschnitt 4: Tunnel – die Lampen gehen von vorn nach hinten aus (die Sternspitze bleibt)
      const tunnel = local(4);
      const order = SALON_LAMPS.length + FAMILY_LAMPS.length - 1;
      if (tunnel > 1.0 && out.length < order && tunnel - 1.0 > out.length * 0.32) out.push(t);
    },
    draw(ctx) {
      ctx.save();
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      if (!prepared.done) return ctx.restore();

      const tunnel = span(local(4), 0, 3.2);
      const night = span(local(5), 0.6, 3.5);
      const black = span(t - at[6], 0, 2.4);
      const open = span(local(0), 1.0, 3.2); // der Blick weitet sich: aus dem Dunkel in die Welt

      // Kamera: zieht aus der ersten Lampe zurück, dann eine langsame Fahrt nach links
      const pull = 1 + 0.9 * (1 - smooth(clamp((local(0) - 0.8) / 3.2)));
      const drift = -0.9 * t;
      const lampX = MOLL.x + 40;
      const lampY = 230;
      ctx.save();
      ctx.translate(lampX, lampY);
      ctx.scale(pull, pull);
      ctx.translate(-lampX, -lampY);

      // draußen: helle Schneenacht, ganz einfach (Himmel, Dunst, fallender Schnee)
      if (open > 0) {
        ctx.globalAlpha = open;
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#5c6169');
        sky.addColorStop(0.55, '#a9aeb5');
        sky.addColorStop(1, '#d9dce0');
        ctx.fillStyle = sky;
        ctx.fillRect(-200, -200, W + 400, H + 400);
        // Dunstbänder
        for (let i = 0; i < 3; i++) {
          const y = 430 + i * 90 + Math.sin(t * 0.2 + i) * 12;
          const mist = ctx.createLinearGradient(0, y - 60, 0, y + 60);
          mist.addColorStop(0, 'rgba(235, 238, 242, 0)');
          mist.addColorStop(0.5, `rgba(235, 238, 242, ${0.18 + i * 0.05})`);
          mist.addColorStop(1, 'rgba(235, 238, 242, 0)');
          ctx.fillStyle = mist;
          ctx.fillRect(-200, y - 60, W + 400, 120);
        }
        // Schnee: zwei Ebenen, die hintere langsamer und kleiner
        // (je Ebene ein bildschirmgroßes Schneetuch, umlaufend verschoben: zusammen nur ein Bildschirm voll)
        prepared.snowLayers.forEach((layer, i) => {
          const speed = i ? 48 : 22;
          ctx.globalAlpha = open * (i ? 0.85 : 0.55) * (1 - tunnel);
          wrapped(ctx, layer, (t * speed * 0.18) % W, (t * speed) % H);
        });
        ctx.globalAlpha = 1;
      }

      // der Tunnel: Dunkel schiebt sich von rechts über die Welt draußen, mit einem hellen Steinrand
      if (tunnel > 0) {
        const x = W + 200 - tunnel * (W + 700);
        ctx.save();
        const edge = ctx.createLinearGradient(x - 140, 0, x + 40, 0);
        edge.addColorStop(0, 'rgba(3, 3, 4, 0)');
        edge.addColorStop(0.55, 'rgba(120, 124, 130, 0.35)');
        edge.addColorStop(0.7, 'rgba(3, 3, 4, 0.9)');
        edge.addColorStop(1, 'rgba(3, 3, 4, 0.97)');
        ctx.fillStyle = edge;
        ctx.fillRect(x - 140, -200, 180, H + 400);
        ctx.fillStyle = 'rgba(3, 3, 4, 0.97)';
        ctx.fillRect(x + 40, -200, W + 800, H + 400);
        ctx.restore();
      }

      // Moll: der Salon jener Nacht in seinem Umriss
      const mollBox = figureBox(MOLL, prepared.moll, drift);
      const salonH = 800;
      const salonW = salonH * (prepared.salon.width / prepared.salon.height);
      // die erste Lampe (Tischlampe) sitzt genau dort, wo der Film beginnt: im Hinterkopf
      const salonRect = { x: lampX - SALON_LAMPS[0].u * salonW + drift * -0.3, y: lampY - SALON_LAMPS[0].v * salonH, w: salonW, h: salonH };
      const lampFade = (lit, i, base) => {
        if (i >= lit.length) return 0;
        let k = span(t - lit[i], 0, 0.5);
        const gone = out[base + i];
        if (gone !== undefined) k *= 1 - span(t - gone, 0, 0.35);
        if (base + i === SALON_LAMPS.length + FAMILY_LAMPS.length - 1) k *= 1 + 0.8 * night; // der Stern bleibt am längsten
        return k * (1 + 0.12 * Math.sin(t * 3.1 + i * 1.7) * span(local(3), 0, 1) * (1 - tunnel)); // die Kleine singt
      };
      const mollAlpha = (1 - span(local(2), 0.2, 2.4) * 0.7) * (1 - night);
      if (local(0) > 0) {
        // vor dem Entwickeln: nur die erste Lampe im Dunkeln
        const firstOnly = 1 - open;
        if (firstOnly > 0 && salonLit.length) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const k = span(t - salonLit[0], 0, 0.5) * firstOnly;
          const g = ctx.createRadialGradient(lampX, lampY, 0, lampX, lampY, 90);
          g.addColorStop(0, `rgba(${CORE}, ${0.95 * k})`);
          g.addColorStop(0.15, `rgba(${LAMP}, ${0.6 * k})`);
          g.addColorStop(1, `rgba(${LAMP}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(lampX - 90, lampY - 90, 180, 180);
          ctx.restore();
        }
        drawWindow(ctx, prepared.moll, mollBox, prepared.salon, salonRect, SALON_LAMPS, {
          alpha: open * mollAlpha,
          develop: span(local(0), 1.5, 3.4),
          lampLevel: (i) => lampFade(salonLit, i, 0),
          dark: Math.max(tunnel * 0.6, night * 0.95),
        });
      }

      // die Kleine mit dem Stoffhasen: Mutter und Weihnachtsbaum in ihrem Umriss
      if (local(1) > 0) {
        const miraBox = figureBox(MIRA, prepared.mira, drift * 1.2 - 40 * span(local(3), 0, 4));
        const famH = 860;
        const famW = famH * (prepared.family.width / prepared.family.height);
        // die Baumspitze (x ≈ 497 im Foto) über den Kopf der Kleinen
        const famRect = { x: miraBox.x + miraBox.w * 0.66 - ((497 - 318) / 272) * famW + drift * -0.25, y: 10 - 30 * span(local(3), 0, 5), w: famW, h: famH };
        drawWindow(ctx, prepared.mira, miraBox, prepared.family, famRect, FAMILY_LAMPS, {
          alpha: span(local(1), 0, 0.8),
          develop: span(local(1), 0.6, 2.6),
          lampLevel: (i) => lampFade(familyLit, i, SALON_LAMPS.length),
          dark: Math.max(tunnel * 0.6, night * 0.92),
        });
      }

      ctx.restore(); // Kamera

      // Korn und Vignette fest auf dem Bild
      ctx.globalAlpha = 1;
      const gx = (Math.floor(t * 24) * 73) % 256;
      const gy = (Math.floor(t * 24) * 151) % 256;
      ctx.save();
      ctx.translate(-gx, -gy);
      ctx.fillStyle = prepared.grainPattern;
      ctx.fillRect(0, 0, W + 256, H + 256);
      ctx.restore();
      ctx.drawImage(prepared.vignette, 0, 0);
      if (black > 0) {
        ctx.fillStyle = `rgba(0, 0, 0, ${black})`;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();
    },
  };
}
