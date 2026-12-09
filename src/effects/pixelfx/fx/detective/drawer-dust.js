// Detective Joseph, Wagen 14: Eine alte Archivschublade wird aufgezogen – Staub quillt aus der Ritze,
// rollt nach vorn, steigt im Lampenlicht auf und verzieht sich; ein paar Körnchen glitzern.
// Nach dem pixelfx-Vertrag gebaut (docs/AUTHORING.md im pixelfx-Repo).
import { Particles, P, PF, Rng, fit, smooth } from "../../core/index.js";

export const meta = {
  name: "Drawer dust",
  desc: "An old drawer is pulled open: grey-brown dust rolls out of the gap, drifts forward and up, glints in the lamplight and clears.",
  tags: ["dust", "smoke", "one-shot"],
  size: [180, 120],
  origin: [90, 90],
  duration: 3.2,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#5a4c3e", "#7d6d5c", "#a3937e", "#c9bca4", "#f4ead2"], width: 70, seed: 5 },
};

export function create(o) {
  const C = fit(o.palette, 5), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R });
  let t = 0, next = 0;
  return {
    update(dt) {
      t += dt;
      // Staub quillt in der ersten Sekunde aus der ganzen Schubladenritze, dann immer weniger
      if (t < 1.1 && t >= next) {
        next = t + 0.035 + t * 0.06;
        const fade = 1 - t / 1.6, big = R.chance(0.35) ? PF.BIG : 0;
        ps.spawn(P.SMOKE, R.range(-W / 2, W / 2), R.range(-2, 2), R.range(-14, 14), R.range(-26, -8), R.range(1.4, 2.2) * fade, R.pick([C[1], C[2], C[3]]), R.range(4, 8) * fade, 0, big);
      }
      // ein paar Körnchen, die im Licht aufblitzen
      if (t < 1.6 && R.chance(0.08)) ps.spawn(P.MOTE, R.range(-W / 2, W / 2), R.range(-30, 0), R.range(-6, 6), R.range(-14, -4), R.range(0.6, 1.2), C[4], 1);
      ps.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      if (t < 0.5) p.glow(0, -6, W * 0.6, C[3], 0.12 * (1 - smooth(0, 0.5, t)));
      ps.draw(p, "front");
    },
  };
}
