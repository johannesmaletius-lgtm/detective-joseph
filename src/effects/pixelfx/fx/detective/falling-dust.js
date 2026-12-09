// Detective Joseph, Wagen 13: Staub, der von einem Balken rieselt (wenn eine Glocke läutet), oder
// Krümel, die beim Abreiben vom Papier fallen. Nach dem pixelfx-Vertrag gebaut (docs/AUTHORING.md im
// pixelfx-Repo): feine Flocken lösen sich auf einer Breite (width) nacheinander, taumeln langsam nach
// unten und verblassen; dazu ein paar weiche Staubwölkchen an der Stelle, an der es rieselt.
import { Particles, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Falling dust",
  desc: "Fine dust shaken loose from a beam: specks let go one after another along a width, tumble slowly down and fade, with a soft puff where they came from.",
  tags: ["dust", "ambient", "one-shot"],
  size: [120, 150],
  origin: [60, 8],
  duration: 3.2,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#6b5d4c", "#9c8a72", "#c9b79a", "#e8dcc4"], width: 60, count: 22, puff: true, rise: false, seed: 9 },
};

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R });
  for (let i = 0; i < o.count; i++) {
    ps.spawn(P.FLAKE, R.range(-W / 2, W / 2), R.range(-1, 2), R.range(-4, 4), R.range(4, 16), R.range(1.6, 2.8), C[1 + (i % 3)], 1, R.range(0, 0.7));
  }
  // rise: das Wölkchen steigt (z. B. aus einem Schlitz), sonst sinkt es mit dem Staub
  if (o.puff) for (let i = 0; i < 3; i++) ps.spawn(P.DUST, R.range(-W / 3, W / 3), 2, R.range(-6, 6), o.rise ? R.range(-22, -12) : R.range(3, 9), R.range(0.9, 1.4), C[o.rise ? 3 : 2], R.range(3, 5), R.range(0, 0.2));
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
