// Detective Joseph, Wagen 16: Störknistern am Funkgerät. Eigener Effekt nach dem pixelfx-Vertrag
// (docs/AUTHORING.md im pixelfx-Repo): zwei, drei winzige bläuliche Zickzack-Blitze springen über das
// Lautsprechergitter, ein kurzer Lichtpunkt, ein paar kalte Funken fallen und verglühen.
import { Particles, Lights, P, Rng, fit, WHITE } from "../../core/index.js";

export const meta = {
  name: "Radio static",
  desc: "Static crackles over a radio speaker: two or three tiny blue-white zigzag arcs flick across the grille, a short cold glint, a few sparks drop and die.",
  tags: ["electric", "static", "radio", "spark", "one-shot"],
  size: [64, 64],
  origin: [32, 32],
  duration: 0.7,
  loop: false,
  fps: 30,
  bg: "dark",
  options: { palette: ["#0d1a33", "#2f5ea8", "#6fa8ff", "#b8dcff", "#ffffff"], width: 22, seed: 3 },
};

export function create(o) {
  const C = fit(o.palette, 5), R = new Rng(o.seed), W = o.width;
  const ps = new Particles({ rng: R, ground: () => 26, sparks: [C[4], C[3], C[2], C[1]] });
  const lights = new Lights();
  // Blitze: Startzeit, Punkte eines Zickzacks
  const arcs = [];
  const count = R.chance(0.5) ? 3 : 2;
  for (let i = 0; i < count; i++) {
    const x0 = R.range(-W / 2, W / 2), y0 = R.range(-W / 2, W / 3);
    const pts = [[x0, y0]];
    let x = x0, y = y0;
    const steps = 3 + Math.floor(R.range(0, 3));
    for (let s = 0; s < steps; s++) {
      x += R.range(-5, 5);
      y += R.range(2, 5);
      pts.push([x, y]);
    }
    arcs.push({ at: i * R.range(0.06, 0.16), pts });
  }
  lights.add(0, 0, 20, C[2], 0.35, 0.16);
  let t = 0;
  let sparked = 0;
  return {
    update(dt) {
      t += dt;
      for (; sparked < arcs.length && t >= arcs[sparked].at; sparked++) {
        const [x, y] = arcs[sparked].pts.at(-1);
        for (let k = 0; k < 3; k++) ps.spawn(P.SPARK, x, y, R.range(-40, 40), R.range(-30, 20), R.range(0.15, 0.35), WHITE, 1);
      }
      ps.update(dt);
      lights.update(dt);
    },
    draw(p) {
      for (const arc of arcs) {
        const age = t - arc.at;
        if (age < 0 || age > 0.12) continue;
        const col = age < 0.05 ? WHITE : C[3];
        for (let s = 1; s < arc.pts.length; s++) {
          const [ax, ay] = arc.pts[s - 1], [bx, by] = arc.pts[s];
          const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
          for (let k = 0; k <= n; k++) {
            const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
            p.px(x, y, col);
            if (age < 0.05) p.px(x + 1, y, C[2]);
          }
        }
      }
      ps.draw(p, "front");
      lights.draw(p);
    },
  };
}
