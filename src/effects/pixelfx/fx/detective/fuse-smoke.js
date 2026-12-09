// Detective Joseph, Wagen 10: Kurzschluss im Sicherungskasten. Nach dem pixelfx-Vertrag gebaut
// (docs/AUTHORING.md im pixelfx-Repo): ein greller Knall mit Funken, danach steigt grau-violetter
// Rauch aus den Fassungen, kringelt sich, wird dünner und ist am Ende ganz weg.
import { Particles, Lights, P, PF, Rng, fit, sparkle, WHITE } from "../../core/index.js";

export const meta = {
  name: "Fuse smoke",
  desc: "A fuse box shorts out: a white pop with a spray of hot sparks, then grey-violet smoke curls up out of the sockets, thins and clears.",
  tags: ["smoke", "spark", "electric", "one-shot"],
  size: [96, 120],
  origin: [48, 100],
  duration: 3.6,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#3a1a10", "#a8401c", "#f07a28", "#ffc65a", "#fff2b0", "#ffffff"], width: 26, seed: 7 },
};

const SMOKE = ["#a69ba3", "#8d828c", "#b3a9ad"];

export function create(o) {
  const C = fit(o.palette, 6), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R, ground: () => 8, sparks: [C[5], C[4], C[3], C[1]] });
  const lights = new Lights();
  lights.add(0, -4, 34, C[3], 0.55, 0.22);
  lights.add(0, -4, 12, WHITE, 0.5, 0.08);
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + R.range(-1.3, 1.3), v = R.range(90, 230);
    ps.spawn(P.SPARK, R.range(-W / 2, W / 2), -2, Math.cos(a) * v, Math.sin(a) * v, R.range(0.2, 0.5), WHITE, 1, i > 9 ? R.range(0.02, 0.08) : 0);
  }
  for (let i = 0; i < 4; i++) ps.spawn(P.EMBER, R.range(-W / 3, W / 3), -4, R.range(-12, 12), R.range(-30, -10), R.range(0.6, 1.1), C[3], 1);
  let t = 0, next = 0.05;
  return {
    update(dt) {
      t += dt;
      // Rauch quillt nach, solange es glimmt (erste 1,8 s), immer dünner
      if (t < 1.8 && t >= next) {
        next = t + 0.05 + t * 0.05;
        const big = R.chance(0.4) ? PF.BIG : 0, fade = 1 - t / 3;
        ps.spawn(P.SMOKE, R.range(-W / 2, W / 2), -3, R.range(-10, 10), R.range(-52, -30), R.range(1.5, 2.3) * fade, R.pick(SMOKE), R.range(4.5, 8) * fade, 0, big);
      }
      ps.update(dt);
      lights.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      if (t < 0.09) sparkle(p, 0, -4, Math.round(10 * (1 - t / 0.09)) + 2, WHITE, C[3], 0.8);
      ps.draw(p, "front");
      lights.draw(p);
    },
  };
}
