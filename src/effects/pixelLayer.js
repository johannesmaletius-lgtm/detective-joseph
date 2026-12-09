import { createFrame, clearFrame, createFx, composite } from './pixelfx/core/index.js';

// Brücke zu pixelfx (src/effects/pixelfx, MIT, github.com/patch-gg/pixelfx): Pixel-Effekte (Funken, Rauch,
// Glitzern …) im 1280 × 720-Spielbild.
//
//   import * as hitSpark from './pixelfx/fx/impacts/hit-spark.js';
//   const fx = new PixelLayer();
//   fx.spawn(hitSpark, { x: 120, y: 300, scale: 2, palette, … });   // x/y = Ankerpunkt des Effekts im Spielbild
//   fx.update(dt);  fx.draw(ctx);                                     // in jedem Bild
//
// Jeder Effekt bekommt eine eigene kleine Zeichenfläche in seiner Größe (meta.size), einmal angelegt und
// wiederverwendet. Pro Bild wird nur gezeichnet, was gerade läuft – ohne Effekte kostet die Ebene nichts.
// scale: wie groß ein Effekt-Pixel im Spielbild ist (2 = fein, 3 = gröber).

const MAX = 12;

export class PixelLayer {
  constructor() {
    this.items = [];
  }

  get busy() {
    return this.items.length > 0;
  }

  spawn(module, { x, y, scale = 2, alpha = 1, ...options } = {}) {
    if (this.items.length >= MAX) this.items.shift();
    const [w, h] = module.meta.size;
    const [ox, oy] = module.meta.origin ?? [w / 2, h / 2];
    const frame = createFrame(w, h);
    const fx = createFx(module, { ...options, x: ox, y: oy });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const item = { fx, frame, canvas, ctx, image: ctx.createImageData(w, h), x, y, ox, oy, scale, alpha };
    this.items.push(item);
    return item;
  }

  // Lässt einen Effekt ausklingen (Schleifen blenden aus)
  stop(item) {
    item?.fx.stop();
  }

  clear() {
    this.items = [];
  }

  update(dt) {
    for (const item of this.items) item.fx.update(dt);
    this.items = this.items.filter((item) => !item.fx.done());
  }

  draw(ctx) {
    if (!this.items.length) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    for (const item of this.items) {
      clearFrame(item.frame);
      item.fx.draw(item.frame);
      composite(item.frame, item.image.data, null);
      item.ctx.putImageData(item.image, 0, 0);
      const s = item.scale;
      ctx.globalAlpha = item.alpha;
      ctx.drawImage(item.canvas, Math.round(item.x - item.ox * s), Math.round(item.y - item.oy * s), item.canvas.width * s, item.canvas.height * s);
    }
    ctx.restore();
  }
}
