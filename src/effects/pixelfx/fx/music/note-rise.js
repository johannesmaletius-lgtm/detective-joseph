// A piano note that floats up from a key: original effect for Detective Joseph (Wagen 12), built with pixelfx.
import { Lights, Rng, fit, ease, TAU, WHITE } from "../../core/index.js";
import { glint } from "../pickups/_lib.js";

export const meta = {
  name: "Note rise",
  desc: "A key is struck: a warm pop of light, then a gold eighth note lifts off, swaying as it climbs, shedding twinkles, and thins into motes.",
  tags: ["music", "note", "piano", "sparkle", "one-shot"],
  size: [64, 150],
  origin: [32, 140],
  duration: 2.2,
  loop: false,
  fps: 30,
  bg: "ground",
  options: { palette: ["#1e1206", "#4a2c08", "#86520c", "#c48412", "#f0b424", "#ffe066", "#fff6c4", "#ffffff"], seed: 1, sway: 1, kind: 0, height: 118 },
};

// two note shapes, 9 x 14: an eighth note and a pair of beamed sixteenths ("x" = body, "o" = lit edge)
const SHAPES = [
  [
    "....ox...",
    "....xox..",
    "....x.ox.",
    "....x..ox",
    "....x...x",
    "....x...o",
    "....x....",
    "....x....",
    "....x....",
    ".oxxx....",
    "oxxxx....",
    "xxxxx....",
    "xxxx.....",
    ".xx......",
  ],
  [
    "..oxxxxxx",
    "..xxxxxxx",
    "..x....x.",
    "..x....x.",
    "..x....x.",
    "..x....x.",
    "..x....x.",
    "..x....x.",
    ".ox...ox.",
    "oxx..oxx.",
    "xxx..xxx.",
    "xx...xx..",
    "..........",
    "..........",
  ],
];

export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), lights = new Lights();
  lights.add(0, -4, 22, C[5], 0.7, 0.25);
  lights.add(0, -4, 8, WHITE, 0.6, 0.07);
  const shape = SHAPES[o.kind % SHAPES.length];
  const side = R.range(0, 1) < 0.5 ? -1 : 1, phase = R.range(0, TAU);
  const trail = [];
  const motes = Array.from({ length: 8 }, () => ({ d: R.range(1.3, 1.8), x: R.range(-5, 5), y: R.range(-6, 6), vx: R.range(-10, 10), vy: -R.range(10, 26), life: R.range(0.4, 0.7) }));
  let t = 0, lastDrop = 0;
  const pos = (tt) => {
    const u = Math.min(1, tt / 1.7);
    return { x: side * Math.sin(u * 5 + phase) * 6 * o.sway * u, y: -6 - o.height * ease.outCubic(u) };
  };
  return {
    update(dt) {
      t += dt;
      lights.update(dt);
      if (t < 1.5 && t - lastDrop > 0.07) {
        lastDrop = t;
        const q = pos(t);
        trail.push({ x: q.x + R.range(-2, 2), y: q.y + R.range(4, 9), born: t, life: R.range(0.35, 0.7), s: R.range(0, 1) < 0.25 ? 2 : 1 });
      }
    },
    draw(p) {
      // the pop where the key was struck
      if (t < 0.05) p.circle(0, -4, 3, WHITE);
      const u0 = t / 0.28;
      if (u0 < 1) {
        const r = 4 + 14 * ease.outExpo(u0);
        for (let g = 0; g < TAU; g += 0.04) p.blend(Math.cos(g) * r, -2 + Math.sin(g) * r * 0.25, u0 < 0.3 ? WHITE : C[6], (1 - u0) * 0.9);
        p.glow(0, -4, 12, C[5], 0.5 * (1 - u0));
      }
      // twinkles left behind
      for (const s of trail) {
        const a = t - s.born;
        if (a > s.life) continue;
        const k = 1 - a / s.life;
        if (k < 0.35 && Math.sin(a * 45) < 0) continue;
        if (s.s > 1) glint(p, s.x, s.y + a * 6, 2, k > 0.6 ? WHITE : C[6], 0.35 * k);
        else p.dot(s.x, s.y + a * 6, k > 0.5 ? C[6] : C[5], k * 1.4);
      }
      // the note itself: fades in fast, holds, thins out at the top
      if (t < 1.65) {
        const q = pos(t);
        const a = Math.min(1, t / 0.08) * (t > 1.3 ? 1 - (t - 1.3) / 0.35 : 1);
        const tilt = Math.round(Math.sin(t * 5 + phase) * 1.2);
        const x0 = Math.round(q.x - 4), y0 = Math.round(q.y - 7);
        shape.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) {
            const ch = row[i];
            if (ch === ".") continue;
            const lit = ch === "o" || j < 2;
            p.blend(x0 + i + (j < 7 ? tilt : 0), y0 + j, lit ? C[6] : C[4], a);
          }
        });
        p.glow(q.x, q.y + 2, 12, C[5], 0.35 * a);
        p.glow(q.x - 2, q.y + 4, 4, WHITE, 0.25 * a);
      }
      // it breaks into motes at the top
      for (const m of motes) {
        const a = t - m.d;
        if (a < 0 || a > m.life) continue;
        const q = pos(1.7), k = 1 - a / m.life;
        const x = q.x + m.x + m.vx * a, y = q.y + m.y + m.vy * a;
        p.dot(x, y, k > 0.5 ? C[6] : C[5], k * 1.3);
        p.glow(x, y, 3, C[5], 0.25 * k);
      }
      lights.draw(p);
    },
  };
}
