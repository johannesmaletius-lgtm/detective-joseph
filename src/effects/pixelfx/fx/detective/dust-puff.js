// Detective Joseph, Wagen 15: Daneben geraten bei „Ich sehe was, was du nicht siehst“. Nach dem pixelfx-Vertrag
// gebaut (docs/AUTHORING.md im pixelfx-Repo): ein kleines, weiches Staubwölkchen pufft seitlich auf, ein paar
// Körnchen rieseln, nach gut einer Sekunde ist alles weg. Kein Knall, kein Rot – nur „nein, das nicht“.
import { Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Dust puff",
  desc: "A small soft puff of dust: a few beige-grey clouds bloom sideways and up from a point, a handful of grains trickle down, all gone in about a second.",
  tags: ["dust", "puff", "miss", "one-shot"],
  size: [72, 56],
  origin: [36, 40],
  duration: 1.3,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#6e6258", "#9a8c7c", "#c2b4a0", "#e2d6c0"], width: 20, seed: 5 },
};

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R, ground: () => 12 });
  for (let i = 0; i < 9; i++) {
    const side = i % 2 ? 1 : -1;
    ps.spawn(P.DUST, R.range(-W / 2, W / 2), R.range(-4, 2), side * R.range(10, 34), R.range(-22, -6), R.range(0.6, 1.05), C[1 + (i % 3)], R.range(3, 5.5), R.range(0, 0.12));
  }
  for (let i = 0; i < 6; i++) ps.spawn(P.DUST, R.range(-W / 2, W / 2), R.range(-6, 0), R.range(-14, 14), R.range(-30, -10), R.range(0.5, 0.9), C[0], 1);
  return {
    update(dt) {
      ps.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      ps.draw(p, "front");
    },
  };
}
