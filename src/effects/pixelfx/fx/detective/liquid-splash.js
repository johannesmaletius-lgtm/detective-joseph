// Detective Joseph, Wagen 19: Flüssigkeit klatscht in eine Entwicklerschale. Nach dem pixelfx-Vertrag gebaut
// (docs/AUTHORING.md im pixelfx-Repo): ein flacher Schwall Tröpfchen springt auf (in der Farbe der Flüssigkeit,
// palette), fällt zurück auf die Oberfläche; dazu ein heller Spritzring, der kurz aufreißt.
import { Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Liquid splash",
  desc: "Liquid poured into a tray: a low crown of droplets in the liquid's colour jumps up and falls back onto the surface, with a pale ring flashing open where it hit.",
  tags: ["liquid", "splash", "water", "one-shot"],
  size: [96, 64],
  origin: [48, 52],
  duration: 0.9,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#3a2a1a", "#7a5a34", "#c9a46a", "#f4ead0"], width: 22, seed: 7 },
};

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R, ground: () => 2 });
  for (let i = 0; i < 20; i++) {
    const side = R.range(-1, 1);
    ps.spawn(P.GRIT, side * W * 0.3, 0, side * R.range(14, 46), R.range(-175, -95), R.range(0.5, 0.85), C[1 + (i % 3)], R.chance(0.35) ? 2 : 1, R.range(0, 0.08));
  }
  let t = 0;
  return {
    update(dt) {
      t += dt;
      ps.update(dt);
    },
    draw(p) {
      // Spritzring: flache Ellipse, die aufgeht und vergeht
      if (t < 0.45) {
        const k = t / 0.45;
        p.ellipse(0, 1, W * (0.4 + k * 0.7), 2 + k * 3, C[3], (d) => (d > 0.7 ? 0.8 * (1 - k) : 0));
      }
      ps.draw(p, "front");
    },
  };
}
