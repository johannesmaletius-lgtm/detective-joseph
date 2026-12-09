// Detective Joseph, Wagen 13: Eine Kerze wird ausgeblasen (Luftzug am Adventskranz). Nach dem
// pixelfx-Vertrag gebaut (docs/AUTHORING.md im pixelfx-Repo): ein letztes Glimmen am Docht, dann
// steigt ein dünner, hellgrauer Rauchfaden auf, kringelt sich zur Seite (Luftzug) und ist weg.
import { Particles, Lights, P, Rng, fit } from "../../core/index.js";

export const meta = {
  name: "Candle smoke",
  desc: "A candle blown out by a draught: the wick glows once, then a thin pale thread of smoke rises, curls sideways and fades.",
  tags: ["smoke", "candle", "one-shot"],
  size: [72, 150],
  origin: [36, 142],
  duration: 3.4,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#3a1a10", "#a8401c", "#ffb64a", "#fff0c0"], drift: 14, seed: 5 },
};

const SMOKE = ["#d8d2cc", "#bdb6b2", "#e6e1dc"];

export function create(o) {
  const C = fit(o.palette, 4), R = new Rng(o.seed), drift = o.drift;
  const ps = new Particles({ rng: R });
  const lights = new Lights();
  lights.add(0, -1, 9, C[2], 0.5, 0.25);
  let t = 0, next = 0;
  return {
    update(dt) {
      t += dt;
      // ein Faden aus vielen kleinen Wölkchen, die ersten 1,1 s, immer dünner
      if (t < 1.4 && t >= next) {
        next = t + 0.03;
        const fade = 1 - t / 1.8;
        ps.spawn(P.SMOKE, R.range(-0.6, 0.6), -2, drift * (0.2 + t * 0.8) + R.range(-2, 2), R.range(-46, -36), R.range(1.7, 2.3), R.pick(SMOKE), R.range(2, 3) * fade);
      }
      ps.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      if (t < 0.35) { p.px(0, -1, C[t < 0.15 ? 3 : 2]); p.px(0, -2, C[1]); }
      ps.draw(p, "front");
      lights.draw(p);
    },
  };
}
