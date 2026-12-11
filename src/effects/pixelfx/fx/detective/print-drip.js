// Detective Joseph, Wagen 19: Ein Tropfen Fixierer an einem nassen Abzug auf der Leine. Nach dem pixelfx-Vertrag
// gebaut (docs/AUTHORING.md im pixelfx-Repo): Am unteren Rand sammelt sich ein Tropfen, wird schwerer, reißt ab,
// fällt (fall = Fallhöhe in Effekt-Pixeln) und zerspringt unten in drei, vier winzige Spritzer.
import { Particles, P, Rng, fit, GRAVITY } from "../../core/index.js";

export const meta = {
  name: "Print drip",
  desc: "A drop gathers at the bottom edge of a wet print, swells, lets go, falls and breaks into a few tiny splashes below.",
  tags: ["drip", "water", "ambient", "one-shot"],
  size: [24, 44],
  origin: [12, 2],
  duration: 1.9,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#4a5a62", "#8aa2aa", "#d6e6ea", "#ffffff"], fall: 30, seed: 2 },
};

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), FALL = Math.min(o.fall, 40);
  const SWELL = R.range(0.7, 1.0);
  const ps = new Particles({ rng: R, ground: () => FALL });
  let t = 0, y = 0, vy = 0, landed = false;
  return {
    update(dt) {
      t += dt;
      ps.update(dt);
      if (t < SWELL || landed) return;
      vy += GRAVITY * 0.4 * dt;
      y += vy * dt;
      if (y >= FALL) {
        landed = true;
        for (let i = 0; i < 4; i++) ps.spawn(P.GRIT, R.range(-1, 1), FALL - 0.5, R.range(-28, 28), R.range(-70, -35), R.range(0.25, 0.45), C[1 + (i % 3)], 1);
      }
    },
    draw(p) {
      ps.draw(p, "front");
      if (landed) return;
      if (t < SWELL) {
        // der Tropfen hängt am Rand und wird dicker
        const k = t / SWELL;
        p.dot(0, 0, C[1], 0.6 + 0.4 * k);
        if (k > 0.45) p.dot(0, 1, C[0], 0.5 + 0.5 * k);
        if (k > 0.8) p.dot(0, 2, C[3], 1);
        return;
      }
      // fallend: heller Kern, kurzer Schweif
      p.dot(0, y, C[3]);
      p.dot(0, y + 1, C[1], 0.8);
      p.dot(0, y - 1, C[2], 0.8);
      if (vy > 60) p.dot(0, y - 2, C[1], 0.5);
    },
  };
}
