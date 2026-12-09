// Detective Joseph, Wagen 21: ein Dampfstoß – aus einem Rohr, einem Ventil oder dem Kessel zischt ein
// heller Strahl, der sich sofort zu weichen Wölkchen aufbläht, aufsteigt und verweht. Nach dem pixelfx-Vertrag
// gebaut (docs/AUTHORING.md im pixelfx-Repo): dichter Kern als P.DUST, Wölkchen als P.VAPOUR, ein paar
// feine Tröpfchen (P.MOTE) am Anfang. aim = Richtung des Strahls (Bogenmaß, −π/2 = nach oben).
import { Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Steam puff",
  desc: "A short blast of steam from a pipe or valve: a bright jet that blooms into soft billows, rises and drifts away.",
  tags: ["steam", "smoke", "one-shot"],
  size: [140, 140],
  origin: [70, 100],
  duration: 2.2,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#8f8a86", "#bdb8b2", "#e4e0da", "#fbf8f2"], aim: -1.5708, power: 1, seed: 7 },
};

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), A = o.aim, F = o.power;
  const ps = new Particles({ rng: R });
  const c = Math.cos(A), s = Math.sin(A);
  let t = 0, next = 0;
  return {
    update(dt) {
      t += dt;
      // 0,35 s lang zischt der Strahl, dann bläht er sich nur noch auf
      if (t < 0.35 && t >= next) {
        next = t + 0.025;
        const sp = R.range(70, 110) * F, side = R.range(-0.25, 0.25);
        const vx = (c - s * side) * sp, vy = (s + c * side) * sp - 8;
        ps.spawn(P.DUST, R.range(-1, 1), R.range(-1, 1), vx, vy, R.range(0.5, 0.9), R.pick([C[2], C[3]]), R.range(1.6, 2.6) * F);
        ps.spawn(P.VAPOUR, R.range(-1, 1), R.range(-1, 1), vx * 0.8, vy * 0.8 - 6, R.range(1.0, 1.8), R.pick([C[1], C[2], C[3]]), R.range(4, 6.5) * F);
        if (R.chance(0.5)) ps.spawn(P.MOTE, 0, 0, vx * 1.2, vy * 1.2, R.range(0.2, 0.4), C[3], 1);
      }
      ps.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      if (t < 0.3) p.px(0, 0, C[3]);
      ps.draw(p, "front");
    },
  };
}
