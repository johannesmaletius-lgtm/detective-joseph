import { background, box, perspective, train } from './wagonKit.js';
import { drawSymbol } from '../ui/symbols.js';
import { cachedLayer, picture } from '../story/art/common.js';
import { drawObstacle } from '../story/art/wagon23Views.js';
import { drawAxle, drawBarrier, drawDeadLamp, drawSideCarts, drawTrolley } from '../story/art/wagon23Tunnel.js';
import * as waterDrip from '../effects/pixelfx/fx/detective/water-drip.js';

// Wagen 23 (Tür 23): der Wartungsgang im Tunnel. Nur DATEN – was passiert, steht in src/story/wagon23.js.
// Links und rechts zweigen Gänge ab, hinten das Gittertor mit dem Zahnradmechanismus.
// Kreidezeichen an der Wand (wechseln an jeder Abzweigung) und die leere Achse im Tor sind gemalt (props).

// Ein Zeichen pro Abzweigung (muss zu PATH in src/story/wagon23.js passen), am Ende der Turm = das Tor.
const SIGNS = ['lanternLeft', 'tunnel', 'lanternRight', 'tunnel', 'lanternLeft', 'lanternRight', 'tower'];
export const DARK_JUNCTION = 3; // hier ist die Lampe kaputt: das Zeichen sieht man nur mit der Taschenlampe
// Hier ist Herr Tick mit der Schulter an der Wand entlanggestreift: Das Zeichen ist verwischt.
// 'all' = ganz weg, 'arrow' = nur die Laterne ist noch zu sehen (links oder rechts?).
// Dann zeigen nur noch die Lampen den Weg: Im richtigen Gang hängen sie in festen Abständen.
export const SMUDGED = { 1: 'all', 4: 'arrow' };
const WAY = { lanternLeft: 'left', tunnel: 'ahead', lanternRight: 'right' };
const NEAR_LAMP = { x: 236, y: 143, r: 36, spread: 118 }, FAR_LAMP = { x: 849, y: 254, r: 23, spread: 74 }; // Laternen, die ausgehen können
export const TICK_SPOT = { x: 730, y: 490, water: 474, bridge: 466 }; // y je nach Gang: Am Wasser und am Schacht steht er auf der Kante drüben

const FLOOR = [[500, 470], [780, 470], [1060, 640], [1100, 712], [180, 712], [220, 640]];
// So weit nach hinten kann Joseph gehen, solange etwas im Weg ist (an den Bildern abgemessen: Wasser und Schacht
// reichen bis y 648). Der begehbare Boden endet dort, sonst läuft er übers Wasser.
const FRONT = { water: 654, bridge: 654, turntable: 644, barrier: 588 };
export function floorFor(block) {
  const y = FRONT[block];
  if (!y) return FLOOR;
  const side = y < 640 ? 220 + ((640 - y) * 280) / 170 : 220 - ((y - 640) * 40) / 72;
  const shore = [[side, y], [1280 - side, y]];
  return y < 640 ? [...shore, [1060, 640], [1100, 712], [180, 712], [220, 640]] : [...shore, [1100, 712], [180, 712]];
}

// Drei gemalte Wartungskammern ersetzen die flachen Hindernis-Overlays. Kamera, Besuchsweg
// und alle anklickbaren Stellen bleiben unverändert. Die Kreide und die Hinweis-Lampen
// liegen weiterhin als dynamische Ebenen darüber; die Bilder enthalten keine Rätselzeichen.
const SECTION_ART = {
  water: 'assets/scenes/wagon-23/tunnel-flood.webp',
  bridge: 'assets/scenes/wagon-23/tunnel-bridge.webp',
  turntable: 'assets/scenes/wagon-23/tunnel-turntable.webp',
};

function sectionImage(scene) {
  const src = SECTION_ART[scene.flags.block];
  if (!src) return null;
  const image = picture(src);
  // Bei langsamer Verbindung/fehlenden Dateien bleibt der ursprüngliche Gang spielbar.
  return image.complete && image.naturalWidth ? image : null;
}

// Gleiche Bildkoordinaten wie der Originalhintergrund. Nur die aktive Variante
// in Bildschirmgröße puffern, nicht drei hochauflösende Zeichenflächen gleichzeitig.
let sectionCache = null;
function paintSection(ctx, scene) {
  // Schon beim Betreten vorladen. Fehler sind unkritisch; sectionImage nutzt den Fallback.
  for (const src of Object.values(SECTION_ART)) picture(src);
  const image = sectionImage(scene);
  if (!image) return;
  const { x, y, width, height } = scene.data.background;
  const { a, d } = ctx.getTransform(), w = Math.round(width * a), h = Math.round(height * d);
  if (w <= 0 || h <= 0) return;
  if (sectionCache?.image !== image || sectionCache.w !== w || sectionCache.h !== h) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const c = canvas.getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(image, 0, 0, w, h);
    sectionCache = { image, w, h, canvas };
  }
  ctx.drawImage(sectionCache.canvas, x, y, width, height);
}

export const serviceTunnel = {
  id: 'serviceTunnel',
  name: 'Wartungsgang',
  background: background('assets/scenes/wagon-23/background.webp'),

  characters: [
    {
      id: 'tick', name: 'Herr Tick', poses: 'assets/characters/tick',
      x: TICK_SPOT.x, y: TICK_SPOT.y, pose: 'front', size: 0.8, when: 'tickHere',
      walkTo: [640, 560], facing: 'back', color: '#f3d9a0', idle: ['blink', 'busy'],
    },
  ],

  // Schallringe der Stimme malt src/story/wagon23.js (paintSpot 'voice')
  animations: [
    { id: 'voice', layer: 'front', x: 0, y: 0, width: 1280, height: 720 },
    { id: 'dark', layer: 'over', x: 0, y: 0, width: 1280, height: 720 }, // Stromausfall, auch über den Figuren
  ],

  // Wasser tropft von der Gewölbedecke in die Pfützen – an jeder Abzweigung gleich und weit weg von den
  // Lampen (die sind ein Hinweis). fall = Höhe bis zum Boden in Effekt-Pixeln (scale 2). Nicht über dem Schacht.
  ambience: [
    { kind: 'pixelfx', fx: waterDrip, x: 548, y: 172, when: 'puddles', scale: 2, every: [2.5, 5.5], options: { fall: 158 } },
    { kind: 'pixelfx', fx: waterDrip, x: 736, y: 176, when: 'puddles', scale: 2, every: [3, 6.5], options: { fall: 182 } },
    { kind: 'pixelfx', fx: waterDrip, x: 712, y: 122, when: 'puddles', scale: 2, every: [4, 8], options: { fall: 240 } },
  ],

  props: [
    // Vor allen Hinweisen und Figuren, wie der ursprüngliche Hintergrund.
    { paint: paintSection },
    {
      // Kreidezeichen auf dem hellen Putz links
      paint: (ctx, scene) => {
        const junction = scene.flags.junction ?? 0;
        const sign = SIGNS[junction];
        if (!sign) return;
        const dark = junction === DARK_JUNCTION;
        ctx.save();
        if (dark) {
          // kaputte Lampe: Sie ist aus, und die linke Wand liegt im Dunkeln
          drawDeadLamp(ctx, sectionImage(scene) ?? scene.background, scene.data.background, NEAR_LAMP);
          const shadow = ctx.createRadialGradient(280, 300, 60, 280, 300, 460);
          shadow.addColorStop(0, 'rgba(4, 3, 2, 0.94)');
          shadow.addColorStop(0.6, 'rgba(4, 3, 2, 0.7)');
          shadow.addColorStop(1, 'rgba(4, 3, 2, 0)');
          ctx.fillStyle = shadow;
          ctx.fillRect(0, 0, 760, 720);
        }
        if (!dark || scene.flags.chalkLit === junction) {
          // Zeichen und Verwischtes ändern sich nicht – einmal gemalt (die Weichzeichner kosten sonst jedes Bild)
          ctx.drawImage(cachedLayer(`w23-chalk-${junction}-${sign}`, (c) => {
            c.globalAlpha = 0.85;
            drawSymbol(c, sign, 300, 320, 90, '#f4f1e8');
            if (SMUDGED[junction]) smear(c, SMUDGED[junction]);
          }), 0, 0, 1280, 720);
          ctx.globalAlpha = 0.85;
          if (dark) {
            ctx.globalCompositeOperation = 'screen';
            const beam = ctx.createRadialGradient(300, 320, 10, 300, 320, 130);
            beam.addColorStop(0, 'rgba(255, 240, 200, 0.35)');
            beam.addColorStop(1, 'rgba(255, 240, 200, 0)');
            ctx.fillStyle = beam;
            ctx.fillRect(170, 190, 260, 260);
          }
        }
        ctx.restore();
      },
    },
    {
      // Lampen: im richtigen Weg in festen Abständen, in den falschen unregelmäßig (oder kaputt)
      paint: (ctx, scene) => {
        const sign = SIGNS[scene.flags.junction ?? 0];
        if (!sign || sign === 'tower') return;
        const way = WAY[sign];
        sideLamps(ctx, 'left', way === 'left');
        sideLamps(ctx, 'right', way === 'right');
        // Geht es nicht geradeaus, ist im Hauptgang rechts eine Laterne ausgegangen – die übrigen hängen unregelmäßig.
        if (way !== 'ahead') drawDeadLamp(ctx, sectionImage(scene) ?? scene.background, scene.data.background, FAR_LAMP);
      },
    },
    {
      // Hindernis im Gang
      paint: (ctx, scene) => {
        if (scene.flags.block !== 'barrier' && !sectionImage(scene)) drawObstacle(ctx, scene.flags.block);
      },
    },
    {
      // Die Schranke steht vor Herrn Tick und hinter Joseph (depth). barrierLift 0 … 1: Sie geht hoch.
      when: 'atBarrier', depth: 572,
      paint: (ctx, scene) => drawBarrier(ctx, scene.flags.barrierLift),
    },
    {
      // Drehscheibe: Loren in den Seitengängen, Herr Tick schläft auf der Draisine
      when: 'atTurntable',
      paint: (ctx, scene) => {
        drawSideCarts(ctx);
        drawTrolley(ctx, scene.flags.trolleyRoll);
      },
    },
    {
      // die leere Achse im Tor – oder Herrn Ticks Zahnrad darin
      paint: (ctx, scene) => {
        // Die gemalten Kammern haben vor dem eigentlichen Ausgang kein Zahnradtor.
        if (sectionImage(scene)) return;
        drawAxle(ctx, 580, 300, scene.flags.gearIn ? scene.flags.gearTurn ?? 0 : null);
      },
    },
  ],

  hotspots: [
    // Was gerade im Weg ist (BLOCKS in src/story/wagon23.js setzt die Merker at…)
    { id: 'water', name: 'Überfluteter Gang', when: 'atWater', area: box(370, 496, 910, 612), walkTo: [480, 664], facing: 'back' },
    { id: 'barrier', name: 'Schranke mit Rillenschloss', when: 'atBarrier', area: box(410, 416, 872, 574), walkTo: [480, 664], facing: 'back' },
    { id: 'box', name: 'Verteilerkasten', when: 'atBox', area: box(918, 256, 1050, 424), walkTo: [900, 600], facing: 'right' },
    { id: 'bridge', name: 'Morscher Steg', when: 'atBridge', area: box(370, 496, 910, 612), walkTo: [480, 664], facing: 'back' },
    { id: 'turntable', name: 'Drehscheibe', when: 'atTurntable', area: box(390, 440, 890, 612), walkTo: [480, 664], facing: 'back' },
    { id: 'turntable', name: 'Herr Tick auf der Draisine', when: 'atTurntable', area: box(232, 384, 376, 562), walkTo: [480, 664], facing: 'left' },
    { id: 'gearGap', name: 'Leere Achse', when: 'gateVisible', area: box(546, 266, 614, 334), walkTo: [500, 540], facing: 'back' },
    { id: 'gate', name: 'Gittertor', when: 'gateVisible', area: box(500, 180, 770, 462), walkTo: [640, 500], facing: 'back' },
    { id: 'chalk', name: 'Kreidezeichen', area: box(240, 260, 360, 380), walkTo: [400, 560], facing: 'left' },
    { id: 'archLeft', name: 'Gang nach links', area: box(20, 160, 200, 640), walkTo: [260, 640], facing: 'left' },
    { id: 'archRight', name: 'Gang nach rechts', area: box(1080, 160, 1260, 640), walkTo: [1020, 640], facing: 'right' },
    { id: 'ahead', name: 'Geradeaus weiter', area: box(420, 380, 860, 470), walkTo: [640, 500], facing: 'back' },
    { id: 'lamps', name: 'Tunnellampen', cursor: 'look', area: box(200, 70, 270, 190) },
    { id: 'lamps', name: 'Tunnellampen', cursor: 'look', area: box(1010, 70, 1080, 190) },
  ],

  train: train({ lightsOutInTunnel: false }),
  playerStart: { x: 640, y: 680, facing: 'back' },
  perspective: perspective(),

  walkArea: {
    outline: FLOOR,
    holes: [],
  },
};

// ---------------------------------------------------------------- verwischte Kreide und Lampen

// Verwischt: Putzfarbe über das Zeichen, dazu waagerechte Kreideschlieren (eine Schulter hat es abgewischt)
function smear(ctx, how) {
  const blobs = how === 'all'
    ? [[300, 300, 66, 42], [292, 342, 62, 36], [312, 320, 46, 46]]
    : [[272, 333, 34, 26], [352, 333, 26, 24]]; // nur links und rechts der Laterne – wohin zeigte der Pfeil?
  ctx.save();
  ctx.globalAlpha = 1;
  // erst deckend, dann weich auslaufend – sonst schimmert das Zeichen durch
  for (const [blur, grow, alpha] of [[3, 0.75, 1], [9, 1.15, 0.85]]) {
    ctx.filter = `blur(${blur}px)`;
    ctx.fillStyle = `rgba(200, 130, 70, ${alpha})`;
    for (const [x, y, rx, ry] of blobs) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx * grow, ry * grow, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = 'rgba(244, 241, 232, 0.2)';
  ctx.lineCap = 'round';
  const streaks = how === 'all' ? [[232, 298, 378, 290], [236, 324, 372, 318], [244, 350, 364, 346]] : [[244, 328, 296, 324], [332, 334, 372, 330]];
  streaks.forEach(([x0, y0, x1, y1], i) => {
    ctx.lineWidth = 9 - i * 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  });
  ctx.restore();
}

// Lampen tief im Seitengang (links; rechts gespiegelt). Fest = gleiche Abstände (in Perspektive),
// unregelmäßig = zwei dicht beieinander, dann eine große Lücke.
const REGULAR = [0, 0.45, 0.72, 0.88];
const IRREGULAR = [0, 0.14, 0.82];
function sideLamps(ctx, side, regular) {
  const near = { x: 58, y: 252 }, far = { x: 128, y: 334 };
  ctx.save();
  if (side === 'right') {
    ctx.translate(1280, 0);
    ctx.scale(-1, 1);
  }
  for (const u of regular ? REGULAR : IRREGULAR) {
    const x = near.x + (far.x - near.x) * u, y = near.y + (far.y - near.y) * u;
    const size = 1 - u * 0.78;
    const halo = ctx.createRadialGradient(x, y, 1, x, y, 26 * size);
    halo.addColorStop(0, 'rgba(255, 196, 110, 0.55)');
    halo.addColorStop(1, 'rgba(255, 160, 60, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(x - 30 * size, y - 30 * size, 60 * size, 60 * size);
    ctx.strokeStyle = 'rgba(30, 20, 12, 0.9)';
    ctx.lineWidth = Math.max(1, 2 * size);
    ctx.beginPath();
    ctx.moveTo(x - 7 * size, y - 9 * size);
    ctx.lineTo(x, y - 6 * size);
    ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.6 * size + 0.8, 4.6 * size + 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
