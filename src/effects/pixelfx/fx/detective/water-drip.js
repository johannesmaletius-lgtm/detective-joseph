// Detective Joseph, Wagen 23: ein Wassertropfen im Tunnel. Nach dem pixelfx-Vertrag gebaut
// (docs/AUTHORING.md im pixelfx-Repo): Der Tropfen schwillt an der Decke an, löst sich, fällt (fall = Höhe
// bis zum Boden, in Effekt-Pixeln), zerspritzt in drei, vier Tröpfchen und zieht einen flachen Ring in der Pfütze.
import { Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Water drip",
  desc: "A drop swells on a damp ceiling, lets go, falls, splashes into a puddle with a few droplets and spreads a flat ring.",
  tags: ["water", "drip", "ambient", "one-shot"],
  size: [44, 300],
  origin: [22, 2],
  duration: 3,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#3d4a52", "#7f97a3", "#c4dde6", "#f4fbff"], fall: 150, seed: 5 },
};

const SWELL = 0.7;

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed);
  const H = Math.min(o.fall, meta.size[1] - 8);
  const g = 2 * H / 0.62 ** 2; // in 0,62 s unten
  const landAt = SWELL + Math.sqrt((2 * H) / g);
  const drops = [];
  for (let i = 0, n = 3 + (R.chance(0.5) ? 1 : 0); i < n; i++) drops.push({ vx: R.range(-26, 26), vy: R.range(-46, -24) });
  let t = 0;
  return {
    update(dt) {
      t += dt;
    },
    draw(p) {
      if (t < SWELL) {
        // der Tropfen schwillt an
        const k = t / SWELL;
        p.dot(0, 0, C[2], 0.5 + 0.5 * k);
        if (k > 0.5) p.dot(0, 1, C[3], k);
        return;
      }
      if (t < landAt) {
        const f = t - SWELL, y = 0.5 * g * f * f, v = g * f;
        const len = Math.min(4, 1 + v / 120);
        for (let d = 0; d < len; d++) p.dot(0, y - d, d === 0 ? C[3] : C[2], 1 - d / (len + 1));
        return;
      }
      const s = t - landAt;
      // Spritzer
      for (const d of drops) {
        const x = d.vx * s, y = H + d.vy * s + 70 * s * s;
        if (y <= H + 0.5 || s > 0.6) continue;
        p.dot(x, y, C[3], 1 - s / 0.6);
      }
      // Ring auf dem Wasser (flach: der Boden liegt schräg vor dem Betrachter)
      if (s < 1.5) {
        const r = 2 + s * 9, a = 0.75 * (1 - s / 1.5);
        p.ellipse(0, H, r, r * 0.28, C[2], (dd) => (dd > 0.72 ? a : 0));
        if (s > 0.25) p.ellipse(0, H, r * 0.55, r * 0.16, C[1], (dd) => (dd > 0.6 ? a * 0.7 : 0));
      }
    },
  };
}
