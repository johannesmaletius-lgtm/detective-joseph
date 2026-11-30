import { View } from './view.js';
import { drawMarks } from '../ui/cards.js';
import { roundedRect } from '../ui/text.js';
import { paintCanvas } from '../core/paint.js';

// Nahansicht "Fernglas": Joseph beobachtet den Turm in der Mitte des Gleiskreises.
// Das rote Licht blinkt eine Ziffer im Morsecode (siehe src/effects/morse.js) – unten schreibt
// Joseph mit, was er sieht: Punkt = kurz, Strich = lang.
//
//   const watched = await binoculars.open({ signal, clock: () => scene.outside.time });
//   // true, wenn Joseph das Signal einmal von Anfang bis Ende gesehen hat
//
// signal = morseSignal(…), clock liefert die Zeit, nach der auch das Licht im Abteilfenster blinkt.

const LENSES = [{ x: 510, y: 330 }, { x: 770, y: 330 }];
const LENS_RADIUS = 262;
const HORIZON = 430;
const TOWER = { x: 640, base: 478, top: 214 };   // Fuß im Schnee, Plattform oben
const LAMP = { x: 640, y: TOWER.top - 50 };       // das rote Licht
const MOON = { x: 905, y: 150, r: 30 };
const SKY = { top: '#06071c', middle: '#17194a', low: '#363c7c' };
const INK = '#08071a';                            // Silhouetten
const RIM = 'rgba(150, 165, 235, 0.55)';          // Mondlicht auf den Kanten (der Mond steht rechts)
const SNOW = '#c9d1f2';

export class Binoculars extends View {
  constructor() {
    super();
    this.signal = null;
    this.clock = () => 0;
    this.time = 0;
    this.lastPhase = 0;
    this.started = false;   // ein Signal hat von vorn begonnen, während Joseph hinsah
    this.watched = false;   // … und er hat es bis zum Ende gesehen
    this.trunks = [];       // Baumstämme, die nah am Zug durchs Bild wischen
    this.nextTrunk = 0.6;
    this.stars = makeStars();
    this.help = 'Punkt = kurzes Licht, Strich = langes Licht  ·  Rechtsklick oder Esc: zurück';
  }

  result() {
    return this.watched;
  }

  onOpen({ signal, clock }) {
    this.signal = signal;
    this.clock = clock;
    this.lastPhase = signal.phase(clock());
    this.started = false;
    this.watched = false;
    this.trunks = [];
  }

  update(dt) {
    super.update(dt);
    if (!this.isOpen) return;
    this.time += dt;
    const phase = this.signal.phase(this.clock());
    if (phase < this.lastPhase) this.started = true; // das Signal beginnt von vorn
    this.lastPhase = phase;
    const end = this.signal.flashes[this.signal.flashes.length - 1].end;
    if (this.started && phase >= end) this.watched = true;

    // Stämme rauschen vorbei (der Zug fährt ja)
    this.nextTrunk -= dt;
    if (this.nextTrunk <= 0) {
      this.trunks.push({ x: -160, width: 50 + Math.random() * 90, speed: 2300 + Math.random() * 900 });
      this.nextTrunk = 0.9 + Math.random() * 2.2;
    }
    for (const trunk of this.trunks) trunk.x += trunk.speed * dt;
    this.trunks = this.trunks.filter((trunk) => trunk.x < 1500);
  }

  draw(ctx) {
    if (!this.isOpen) return;
    const level = this.signal.level(this.clock());
    ctx.save();
    ctx.globalAlpha = this.fadeIn;
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 720);
    this.drawEyecups(ctx); // vor dem Bild: wo sich die Gläser überschneiden, malt das Bild darüber

    // Blick durch die beiden Gläser
    ctx.save();
    ctx.beginPath();
    for (const lens of LENSES) {
      ctx.moveTo(lens.x + LENS_RADIUS, lens.y);
      ctx.arc(lens.x, lens.y, LENS_RADIUS, 0, Math.PI * 2);
    }
    ctx.clip();
    // Die Hand zittert, der Wagen schaukelt
    const swayX = Math.sin(this.time * 1.3) * 5 + Math.sin(this.time * 9.7) * 1.2;
    const swayY = Math.sin(this.time * 1.9 + 1) * 4 + Math.sin(this.time * 12.3) * 1;
    ctx.translate(swayX, swayY);
    this.drawLandscape(ctx, level);
    ctx.restore();

    // Rand der Gläser: weicher Schatten nach innen, dunkler Ring
    for (const lens of LENSES) {
      const shade = ctx.createRadialGradient(lens.x, lens.y, LENS_RADIUS * 0.72, lens.x, lens.y, LENS_RADIUS);
      shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
      ctx.save();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, LENS_RADIUS, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = shade;
      ctx.fillRect(lens.x - LENS_RADIUS, lens.y - LENS_RADIUS, LENS_RADIUS * 2, LENS_RADIUS * 2);
      ctx.restore();
    }

    this.drawReflections(ctx);
    this.drawNotes(ctx);
    ctx.restore();
    this.drawHelp(ctx);
  }

  drawLandscape(ctx, level) {
    // Himmel mit Mond und Wolken (einmal gemalt), davor funkelnde Sterne
    ctx.drawImage(skyLayer(), 0, 0, 1280, 720);
    for (const star of this.stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(this.time * star.speed + star.phase);
      ctx.fillStyle = `rgba(230, 235, 255, ${star.brightness * twinkle})`;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    // Berge, Wald, Schneefeld, Häuschen und Turm (einmal gemalt)
    ctx.drawImage(landLayer(), 0, 0, 1280, 720);

    if (level > 0) this.drawRedLight(ctx, level);
    this.drawLamp(ctx, level);
    this.drawSnowfall(ctx);

    // Stämme direkt am Gleis: unscharf und schnell
    for (const trunk of this.trunks) {
      const blur = ctx.createLinearGradient(trunk.x, 0, trunk.x + trunk.width, 0);
      blur.addColorStop(0, 'rgba(5, 4, 14, 0)');
      blur.addColorStop(0.5, 'rgba(5, 4, 14, 0.78)');
      blur.addColorStop(1, 'rgba(5, 4, 14, 0)');
      ctx.fillStyle = blur;
      ctx.fillRect(trunk.x, 0, trunk.width, 720);
    }
  }

  // Roter Schein: auf dem Schnee und an den oberen Streben des Turms
  drawRedLight(ctx, level) {
    const { x } = TOWER;
    ctx.save();
    const snow = ctx.createRadialGradient(x, TOWER.base + 10, 0, x, TOWER.base + 10, 300);
    snow.addColorStop(0, `rgba(255, 70, 55, ${0.22 * level})`);
    snow.addColorStop(1, 'rgba(255, 70, 55, 0)');
    ctx.fillStyle = snow;
    ctx.fillRect(x - 300, HORIZON - 20, 600, 260);
    ctx.globalCompositeOperation = 'lighter';
    const rim = ctx.createRadialGradient(x, LAMP.y, 0, x, LAMP.y, 150);
    rim.addColorStop(0, `rgba(255, 60, 45, ${0.32 * level})`);
    rim.addColorStop(1, 'rgba(255, 60, 45, 0)');
    ctx.fillStyle = rim;
    ctx.fillRect(x - 150, LAMP.y - 150, 300, 300);
    ctx.restore();
  }

  // Die Laterne oben auf dem Turm
  drawLamp(ctx, level) {
    const { x, y } = LAMP;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fillStyle = level > 0 ? `rgb(255, ${Math.round(90 + 90 * level)}, ${Math.round(75 + 75 * level)})` : '#4a141a';
    ctx.fill();
    ctx.strokeStyle = '#05040c';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (level <= 0) {
      ctx.fillStyle = 'rgba(255, 140, 140, 0.25)'; // Spiegelung im kalten Glas
      ctx.fillRect(x - 5, y - 6, 3, 3);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      for (const [radius, alpha] of [[190, 0.34], [80, 0.6], [26, 0.95]]) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
        glow.addColorStop(0, `rgba(255, 60, 45, ${alpha * level})`);
        glow.addColorStop(1, 'rgba(255, 60, 45, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      // Strahlen, die im Fernglas leicht flirren
      ctx.strokeStyle = `rgba(255, 120, 100, ${0.3 * level})`;
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const angle = (i / 10) * Math.PI * 2 + 0.15 + Math.sin(this.time * 2 + i) * 0.03;
        const length = 54 + 10 * Math.sin(this.time * 3 + i * 1.7);
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(angle) * 22, y + Math.sin(angle) * 22);
        ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Schneeflocken: kleine ferne, dazu ein paar große, unscharfe ganz nah vor dem Fernglas
  drawSnowfall(ctx) {
    ctx.save();
    for (const flake of FLAKES) {
      const y = (flake.y + this.time * flake.speed) % 680;
      const x = 100 + ((((flake.x + this.time * flake.drift + Math.sin(this.time * 0.8 + flake.phase) * 12) % 1080) + 1080) % 1080);
      if (flake.near) {
        const blob = ctx.createRadialGradient(x, y, 0, x, y, flake.size);
        blob.addColorStop(0, 'rgba(220, 228, 255, 0.22)');
        blob.addColorStop(1, 'rgba(220, 228, 255, 0)');
        ctx.fillStyle = blob;
        ctx.fillRect(x - flake.size, y - flake.size, flake.size * 2, flake.size * 2);
      } else {
        ctx.fillStyle = `rgba(225, 232, 255, ${flake.alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, flake.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Gummirand der Okulare
  drawEyecups(ctx) {
    ctx.save();
    for (const lens of LENSES) {
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, LENS_RADIUS + 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#141419';
      ctx.lineWidth = 14;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, LENS_RADIUS + 12, Math.PI * 1.1, Math.PI * 1.45);
      ctx.strokeStyle = 'rgba(120, 125, 150, 0.25)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Ein schwacher Lichtreflex oben links in jedem Glas
  drawReflections(ctx) {
    ctx.save();
    for (const lens of LENSES) {
      ctx.beginPath();
      ctx.arc(lens.x, lens.y, LENS_RADIUS - 26, Math.PI * 1.12, Math.PI * 1.32);
      ctx.strokeStyle = 'rgba(190, 205, 255, 0.07)';
      ctx.lineWidth = 16;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Zettel am oberen Rand: Joseph schreibt mit
  drawNotes(ctx) {
    const marks = this.signal.marksUntil(this.clock());
    const width = 500, height = 50, x = 640 - width / 2, y = 8;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
    ctx.shadowBlur = 16;
    ctx.translate(640, y + height / 2);
    ctx.rotate(-0.008);
    ctx.translate(-640, -(y + height / 2));
    const paper = ctx.createLinearGradient(0, y, 0, y + height);
    paper.addColorStop(0, '#f4e9cc');
    paper.addColorStop(1, '#e4d3a8');
    roundedRect(ctx, x, y, width, height, 5);
    ctx.fillStyle = paper;
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#33261a';
    ctx.font = '20px "Noteworthy", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ich schreibe mit:', x + 18, y + height / 2);
    const left = x + 190;
    if (marks.length > 0) {
      drawMarks(ctx, marks.map((mark) => (mark === 'lang' ? '-' : '.')).join(''), left, y + height / 2, '#27408f', 1.5);
    } else {
      ctx.fillStyle = 'rgba(51, 38, 26, 0.5)';
      ctx.fillText(this.signal.phase(this.clock()) < 0.4 ? '…' : '(Pause – gleich von vorn)', left, y + height / 2);
    }
    ctx.restore();
  }
}

// Sterne: zufällig verteilt, aber jedes Mal gleich
function makeStars() {
  const stars = [];
  let seed = 5;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  for (let i = 0; i < 150; i++) {
    stars.push({
      x: 100 + random() * 1080,
      y: 40 + random() * 360,
      size: random() < 0.15 ? 3 : 2,
      brightness: 0.35 + random() * 0.65,
      speed: 1 + random() * 3,
      phase: random() * 6.28,
    });
  }
  return stars.filter((star) => Math.hypot(star.x - MOON.x, star.y - MOON.y) > MOON.r + 12); // nicht vor dem Mond
}

// ============================================================================================
//  Die gemalte Landschaft (wird nur einmal gezeichnet und dann als Bild wiederverwendet)
// ============================================================================================

function random(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Schneeflocken: Startpunkt, Fallgeschwindigkeit, Abdrift (die ersten sind ganz nah und unscharf)
const FLAKES = (() => {
  const rnd = random(41);
  const list = [];
  for (let i = 0; i < 90; i++) {
    const near = i < 7;
    list.push({
      x: rnd() * 1080, y: rnd() * 680, phase: rnd() * 6, near,
      size: near ? 18 + rnd() * 22 : 0.8 + rnd() * 1.6,
      speed: near ? 140 + rnd() * 80 : 14 + rnd() * 26,
      drift: near ? 60 + rnd() * 40 : 6 + rnd() * 10,
      alpha: 0.35 + rnd() * 0.45,
    });
  }
  return list;
})();

let sky = null, land = null;
const skyLayer = () => (sky ??= paintCanvas(1280, 720, paintSky));
const landLayer = () => (land ??= paintCanvas(1280, 720, paintLand));

function paintSky(ctx) {
  const gradient = ctx.createLinearGradient(0, 40, 0, HORIZON);
  gradient.addColorStop(0, SKY.top);
  gradient.addColorStop(0.6, SKY.middle);
  gradient.addColorStop(1, SKY.low);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);
  // Mondschein im Dunst
  const halo = ctx.createRadialGradient(MOON.x, MOON.y, 0, MOON.x, MOON.y, 260);
  halo.addColorStop(0, 'rgba(190, 200, 255, 0.28)');
  halo.addColorStop(0.3, 'rgba(150, 160, 240, 0.10)');
  halo.addColorStop(1, 'rgba(150, 160, 240, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(MOON.x - 260, MOON.y - 260, 520, 520);
  // Mond mit Kratern
  ctx.beginPath();
  ctx.arc(MOON.x, MOON.y, MOON.r, 0, Math.PI * 2);
  const face = ctx.createRadialGradient(MOON.x - 8, MOON.y - 10, 4, MOON.x, MOON.y, MOON.r);
  face.addColorStop(0, '#fbfaf0');
  face.addColorStop(1, '#cfd2e6');
  ctx.fillStyle = face;
  ctx.fill();
  ctx.fillStyle = 'rgba(150, 155, 190, 0.35)';
  for (const [dx, dy, r] of [[-9, -6, 6], [8, 9, 8], [11, -12, 4], [-12, 12, 3.5], [2, -1, 3]]) {
    ctx.beginPath();
    ctx.arc(MOON.x + dx, MOON.y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Lange, dünne Wolken – zum Mond hin hell
  const rnd = random(9);
  for (const [cx, cy, w] of [[380, 150, 300], [760, 205, 360], [1010, 120, 220], [560, 95, 240], [930, 270, 260]]) {
    for (let i = 0; i < 9; i++) {
      const x = cx + (rnd() - 0.5) * w, y = cy + (rnd() - 0.5) * 16, rx = 40 + rnd() * 70, ry = 6 + rnd() * 6;
      const lit = Math.max(0, 1 - Math.hypot(x - MOON.x, y - MOON.y) / 420);
      ctx.fillStyle = `rgba(${Math.round(40 + 120 * lit)}, ${Math.round(42 + 120 * lit)}, ${Math.round(90 + 130 * lit)}, ${0.22 + 0.2 * lit})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Ein Hügelzug aus Sinuswellen
function ridge(ctx, base, waves, fill) {
  ctx.beginPath();
  ctx.moveTo(0, 720);
  for (let x = 0; x <= 1280; x += 8) {
    let y = base;
    for (const [amplitude, frequency, phase] of waves) y -= (amplitude * (1 + Math.sin(x * frequency + phase))) / 2;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(1280, 720);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Eine verschneite Tanne: gestaffelte, gezackte Etagen mit Schnee auf jeder Etage
function fir(ctx, x, base, height, { color = INK, snow = 'rgba(200, 210, 245, 0.75)' } = {}) {
  const tiers = 5, width = height * 0.42;
  ctx.fillStyle = color;
  ctx.fillRect(x - height * 0.025, base - height * 0.12, height * 0.05, height * 0.12);
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const top = base - height + t * height * 0.78;
    const bottom = top + height * 0.34;
    const half = width * (0.32 + t * 0.68);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + half * 0.55, bottom - height * 0.08);
    ctx.lineTo(x + half * 0.42, bottom - height * 0.06);
    ctx.lineTo(x + half, bottom);
    ctx.lineTo(x - half, bottom);
    ctx.lineTo(x - half * 0.42, bottom - height * 0.06);
    ctx.lineTo(x - half * 0.55, bottom - height * 0.08);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.beginPath(); // Schnee auf den Zweigen
    ctx.moveTo(x - half * 0.9, bottom - 1);
    ctx.quadraticCurveTo(x - half * 0.4, bottom - height * 0.05, x, bottom - height * 0.035);
    ctx.quadraticCurveTo(x + half * 0.4, bottom - height * 0.05, x + half * 0.9, bottom - 1);
    ctx.lineTo(x + half * 0.7, bottom - height * 0.025);
    ctx.quadraticCurveTo(x, bottom - height * 0.065, x - half * 0.7, bottom - height * 0.025);
    ctx.closePath();
    ctx.fillStyle = snow;
    ctx.fill();
  }
}

function paintLand(ctx) {
  // Ferne Berge mit Schneekuppen, davor ein dunklerer Hügelzug
  ridge(ctx, HORIZON - 60, [[90, 0.004, 1.2], [34, 0.013, 0.3], [12, 0.04, 2]], '#2a2d63');
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const caps = ctx.createLinearGradient(0, HORIZON - 175, 0, HORIZON - 85);
  caps.addColorStop(0, 'rgba(175, 185, 240, 0.6)');
  caps.addColorStop(1, 'rgba(175, 185, 240, 0)');
  ctx.fillStyle = caps;
  ctx.fillRect(0, HORIZON - 175, 1280, 90);
  ctx.restore();
  ridge(ctx, HORIZON - 4, [[70, 0.005, 4], [18, 0.017, 1]], '#1c1d4b');

  // Ferner Waldsaum: viele kleine Tannen
  let rnd = random(23);
  for (let x = 90; x < 1200; x += 7 + rnd() * 9) fir(ctx, x, HORIZON + 4, 22 + rnd() * 26, { color: '#100f2c', snow: 'rgba(150, 160, 220, 0.35)' });

  // Schneefeld mit Verwehungen
  const field = ctx.createLinearGradient(0, HORIZON, 0, 680);
  field.addColorStop(0, '#454a8e');
  field.addColorStop(0.5, '#6a70b4');
  field.addColorStop(1, '#8a90cc');
  ctx.fillStyle = field;
  ctx.fillRect(0, HORIZON + 2, 1280, 720);
  rnd = random(5);
  for (let i = 0; i < 9; i++) {
    const y = HORIZON + 30 + i * 26 + rnd() * 10;
    const wave = () => {
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= 1280; x += 16) ctx.lineTo(x, y + 6 * Math.sin(x * (0.004 + i * 0.0007) + i * 1.7));
    };
    wave();
    ctx.strokeStyle = `rgba(30, 32, 90, ${0.12 + i * 0.012})`; // Schatten unter der Kante
    ctx.lineWidth = 4 + i;
    ctx.stroke();
    ctx.save();
    ctx.translate(0, -3);
    wave();
    ctx.strokeStyle = `rgba(200, 208, 250, ${0.1 + i * 0.01})`; // helle Kante
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // Ein Trampelpfad zum Häuschen, mit Fußspuren
  ctx.fillStyle = 'rgba(40, 44, 100, 0.35)';
  ctx.beginPath();
  ctx.moveTo(300, 700);
  ctx.quadraticCurveTo(560, 560, 712, TOWER.base + 4);
  ctx.lineTo(728, TOWER.base + 6);
  ctx.quadraticCurveTo(600, 580, 420, 700);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 18; i++) {
    const t = i / 18;
    const x = 360 + (720 - 360) * t + (1 - t) * (1 - t) * 40, y = 690 - (690 - (TOWER.base + 8)) * Math.sqrt(t);
    const size = 5.5 * (1 - t) + 1.2, side = i % 2 ? 1 : -1;
    ctx.fillStyle = 'rgba(28, 30, 80, 0.55)';
    ctx.beginPath();
    ctx.ellipse(x + side * size * 1.1, y, size, size * 0.45, -0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Zaunpfähle, halb eingeschneit
  ctx.strokeStyle = 'rgba(8, 7, 26, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(300, 506); ctx.lineTo(345, 499); ctx.lineTo(392, 494);
  ctx.moveTo(880, 495); ctx.lineTo(930, 501); ctx.lineTo(985, 508);
  ctx.stroke();
  for (const [x, y, h] of [[300, 520, 22], [345, 512, 20], [392, 505, 18], [880, 506, 18], [930, 513, 20], [985, 521, 22]]) {
    ctx.fillStyle = INK;
    ctx.fillRect(x - 2, y - h, 4, h);
    ctx.fillStyle = SNOW;
    ctx.fillRect(x - 3, y - h - 2, 6, 3);
  }

  // Tannen um den Turm
  for (const [x, h] of [[470, 92], [505, 70], [820, 84], [790, 62], [395, 120], [1010, 130], [1060, 98]]) {
    fir(ctx, x, HORIZON + 18 + h * 0.35, h, { color: '#0c0b24' });
  }

  paintHut(ctx);
  paintTower(ctx);

  // Funkeln im Schnee
  rnd = random(77);
  for (let i = 0; i < 260; i++) {
    const y = HORIZON + 10 + rnd() * 260;
    ctx.fillStyle = `rgba(235, 240, 255, ${0.15 + rnd() * 0.5})`;
    ctx.fillRect(rnd() * 1280, y, 1.4, 1.4);
  }
  // Vorne eine helle, unscharfe Schneewehe
  const drift = ctx.createLinearGradient(0, 600, 0, 720);
  drift.addColorStop(0, 'rgba(150, 156, 215, 0)');
  drift.addColorStop(1, 'rgba(150, 156, 215, 0.55)');
  ctx.fillStyle = drift;
  ctx.fillRect(0, 600, 1280, 120);
}

// Das Wärterhäuschen am Fuß des Turms: verschneites Dach, Schornstein, dunkles Fenster
function paintHut(ctx) {
  const x = 700, base = TOWER.base + 4, w = 70, h = 42;
  ctx.fillStyle = INK;
  ctx.fillRect(x, base - h, w, h);
  ctx.fillRect(x + w - 18, base - h - 30, 9, 22); // Schornstein
  ctx.beginPath(); // Dach
  ctx.moveTo(x - 8, base - h + 2);
  ctx.lineTo(x + w / 2, base - h - 26);
  ctx.lineTo(x + w + 8, base - h + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = SNOW; // Schnee auf Dach und Schornstein
  ctx.beginPath();
  ctx.moveTo(x - 9, base - h + 1);
  ctx.lineTo(x + w / 2, base - h - 28);
  ctx.lineTo(x + w + 9, base - h + 1);
  ctx.quadraticCurveTo(x + w * 0.8, base - h - 4, x + w / 2, base - h - 20);
  ctx.quadraticCurveTo(x + w * 0.2, base - h - 6, x - 9, base - h + 1);
  ctx.fill();
  ctx.fillRect(x + w - 19, base - h - 32, 11, 4);
  // Fenster: dunkel, mit Sprossenkreuz
  ctx.fillStyle = '#1d1e4c';
  ctx.fillRect(x + 12, base - h + 12, 18, 15);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 21, base - h + 12); ctx.lineTo(x + 21, base - h + 27);
  ctx.moveTo(x + 12, base - h + 19.5); ctx.lineTo(x + 30, base - h + 19.5);
  ctx.stroke();
  ctx.fillStyle = SNOW;
  ctx.fillRect(x + 10, base - h + 27, 22, 3);
  ctx.fillStyle = '#12123a'; // Tür
  ctx.fillRect(x + 42, base - 30, 16, 30);
  ctx.fillStyle = RIM; // Mondlicht an der rechten Kante
  ctx.fillRect(x + w - 2, base - h, 2, h);
  ctx.fillStyle = '#7076b8'; // Schneewehe davor
  ctx.beginPath();
  ctx.ellipse(x + w / 2, base + 2, w * 0.75, 7, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Gitterturm in leichter Perspektive: hintere Beine heller, Leiter in der Mitte, Plattform mit Geländer,
// Lampenhaus mit Dach und Antenne. Schnee auf den Querträgern, Mondlicht rechts an den Kanten.
function paintTower(ctx) {
  const { x, base, top } = TOWER;
  const frontBase = 56, frontTop = 13, backBase = 38, backTop = 9;
  const levels = 8;
  const at = (y, b, t, bottom = base) => t + ((y - top) / (bottom - top)) * (b - t);
  ctx.save();
  ctx.lineCap = 'round';

  // Hintere Beine und Streben (weiter weg: heller und dünner)
  const backBottom = base - 10;
  ctx.strokeStyle = '#1b1c48';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - backBase, backBottom); ctx.lineTo(x - backTop, top);
  ctx.moveTo(x + backBase, backBottom); ctx.lineTo(x + backTop, top);
  for (let i = 0; i < levels; i++) {
    const y0 = top + ((backBottom - top) * i) / levels, y1 = top + ((backBottom - top) * (i + 1)) / levels;
    const h0 = at(y0, backBase, backTop, backBottom), h1 = at(y1, backBase, backTop, backBottom);
    ctx.moveTo(x - h0, y0); ctx.lineTo(x + h1, y1);
    ctx.moveTo(x + h0, y0); ctx.lineTo(x - h1, y1);
  }
  ctx.stroke();

  // Leiter in der Mitte
  ctx.strokeStyle = '#121236';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 5, base - 4); ctx.lineTo(x - 4, top);
  ctx.moveTo(x + 5, base - 4); ctx.lineTo(x + 4, top);
  for (let y = base - 10; y > top + 4; y -= 9) { ctx.moveTo(x - 4.5, y); ctx.lineTo(x + 4.5, y); }
  ctx.stroke();

  // Vordere Kreuzstreben und Querträger mit Schnee
  for (let i = 0; i < levels; i++) {
    const y0 = top + ((base - top) * i) / levels, y1 = top + ((base - top) * (i + 1)) / levels;
    const h0 = at(y0, frontBase, frontTop), h1 = at(y1, frontBase, frontTop);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - h0, y0); ctx.lineTo(x + h1, y1);
    ctx.moveTo(x + h0, y0); ctx.lineTo(x - h1, y1);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x - h1, y1); ctx.lineTo(x + h1, y1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(205, 213, 248, 0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - h1 + 3, y1 - 2.2); ctx.lineTo(x + h1 - 3, y1 - 2.2);
    ctx.stroke();
  }
  // Vordere Beine
  ctx.strokeStyle = INK;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - frontBase, base); ctx.lineTo(x - frontTop, top);
  ctx.moveTo(x + frontBase, base); ctx.lineTo(x + frontTop, top);
  ctx.stroke();
  ctx.strokeStyle = RIM; // Mondlicht auf dem rechten Bein
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + frontBase + 2.5, base - 2); ctx.lineTo(x + frontTop + 2.5, top + 2);
  ctx.stroke();
  // Fundamente, eingeschneit
  ctx.fillStyle = INK;
  for (const dx of [-frontBase, frontBase]) ctx.fillRect(x + dx - 7, base - 4, 14, 8);
  ctx.fillStyle = '#7a80c0';
  ctx.beginPath();
  ctx.ellipse(x, base + 5, frontBase + 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Plattform mit Geländer
  const py = top - 4;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 32, py, 64, 7);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 30, py); ctx.lineTo(x - 30, py - 16); ctx.lineTo(x + 30, py - 16); ctx.lineTo(x + 30, py);
  for (const dx of [-18, -6, 6, 18]) { ctx.moveTo(x + dx, py); ctx.lineTo(x + dx, py - 16); }
  ctx.moveTo(x - 30, py - 8); ctx.lineTo(x + 30, py - 8);
  ctx.stroke();
  ctx.fillStyle = SNOW;
  ctx.fillRect(x - 33, py - 2, 66, 3);
  ctx.fillRect(x - 31, py - 18, 62, 2.5);

  // Lampenhaus: Sockel, Käfig um das Glas, Dach mit Schnee, Antenne
  const ly = LAMP.y;
  ctx.fillStyle = INK;
  ctx.fillRect(x - 4, ly + 16, 8, py - 16 - (ly + 16));
  ctx.fillRect(x - 16, ly + 13, 32, 6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (const dx of [-14, 14]) { ctx.moveTo(x + dx, ly + 14); ctx.lineTo(x + dx, ly - 14); }
  ctx.moveTo(x - 14, ly); ctx.lineTo(x - 10, ly);
  ctx.moveTo(x + 10, ly); ctx.lineTo(x + 14, ly);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 20, ly - 13);
  ctx.lineTo(x, ly - 28);
  ctx.lineTo(x + 20, ly - 13);
  ctx.closePath();
  ctx.fillStyle = INK;
  ctx.fill();
  ctx.fillStyle = SNOW;
  ctx.beginPath();
  ctx.moveTo(x - 21, ly - 13);
  ctx.lineTo(x, ly - 30);
  ctx.lineTo(x + 21, ly - 13);
  ctx.quadraticCurveTo(x + 8, ly - 19, x, ly - 24);
  ctx.quadraticCurveTo(x - 8, ly - 19, x - 21, ly - 13);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, ly - 28); ctx.lineTo(x, ly - 52);
  ctx.moveTo(x - 7, ly - 44); ctx.lineTo(x + 7, ly - 44);
  ctx.stroke();
  ctx.restore();
}
