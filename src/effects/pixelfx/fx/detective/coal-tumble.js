// Detective Joseph, Wagen 21: Bergab rutschen die Kohlen im Bunker nach vorne – ein paar Brocken kullern
// über die Bunkerkante, springen einmal auf und bleiben liegen, dazu Kohlenstaub. Nach dem pixelfx-Vertrag
// gebaut (docs/AUTHORING.md im pixelfx-Repo): Brocken als schattierte Bits (B.CHUNK), Staub als P.DUST.
import { Bits, B, Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Coal tumble",
  desc: "Lumps of coal slide over the lip of a bunker one after another, tumble, bounce once and settle, with a puff of black dust.",
  tags: ["coal", "debris", "one-shot"],
  size: [160, 120],
  origin: [80, 10],
  duration: 2.4,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#120a08", "#2e1c15", "#4e3024", "#764a36", "#a26e55"], width: 40, count: 6, drop: 48, push: 20, seed: 3 },
};

export function create(o) {
  const C = fit(o.palette, 5), R = new Rng(o.seed), W = o.width;
  const floor = () => o.drop;
  const bits = new Bits({ ground: floor });
  const dust = new Particles({ rng: R });
  const waiting = [];
  for (let i = 0; i < o.count; i++) waiting.push({ at: R.range(0, 1.0) + i * 0.06, x: R.range(-W / 2, W / 2) });
  waiting.sort((a, b) => a.at - b.at);
  let t = 0;
  return {
    update(dt) {
      t += dt;
      while (waiting.length && waiting[0].at <= t) {
        const w = waiting.shift();
        // Brocken: rollt mit etwas Schwung über die Kante (nach vorne = zum Betrachter, leicht zur Seite)
        bits.add({ kind: B.CHUNK, x: w.x, y: 0, vx: R.range(-8, 8) + o.push * 0.3, vy: R.range(10, 40), a: R.range(0, 6), va: R.range(-9, 9), s: R.range(3.2, 5.5), ramp: C, g: 0.22, bounce: 0.35, life: 2.2 - Math.min(1.2, t * 0.5) });
        for (let k = 0; k < 3; k++) dust.spawn(P.DUST, w.x + R.range(-3, 3), 1, R.range(-10, 10), R.range(-14, -4), R.range(0.5, 0.9), C[2], R.range(2.5, 4.5));
      }
      bits.update(dt);
      dust.update(dt);
    },
    drawBack(p) {
      dust.draw(p, "back");
    },
    draw(p) {
      bits.draw(p);
      dust.draw(p, "front");
    },
  };
}
