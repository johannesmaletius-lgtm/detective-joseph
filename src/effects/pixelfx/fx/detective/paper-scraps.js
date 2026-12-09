// Detective Joseph, Wagen 14: ausgeschnittene Zeitungswörter flattern aus dem Papierkorb. Nach dem
// pixelfx-Vertrag gebaut (docs/AUTHORING.md im pixelfx-Repo): ein kleiner Staubstoß, dann fliegen ein paar
// Papierschnipsel mit Druckzeilen hoch, bremsen, schaukeln beim Sinken hin und her und verblassen.
import { Particles, P, Rng, fit, clamp, smooth, TAU } from "../../core/index.js";

export const meta = {
  name: "Paper scraps",
  desc: "A puff of dust, then little cut-out newspaper scraps with printed lines flutter up, brake, rock from side to side as they sink and fade.",
  tags: ["paper", "dust", "burst", "one-shot"],
  size: [140, 150],
  origin: [70, 120],
  duration: 2.8,
  loop: false,
  fps: 30,
  bg: "dark",
  // dunkel … hell: Schatten, Papier, Papier hell, Druckerschwärze
  options: { palette: ["#6e624c", "#b9ab8a", "#e6dcc2", "#fbf5e4"], ink: "#2a221a", count: 9, seed: 3 },
};

export function create(o) {
  const C = fit(o.palette, 4), INK = fit([o.ink], 1)[0], R = new Rng(o.seed);
  const ps = new Particles({ rng: R });
  const scraps = Array.from({ length: o.count }, (_, i) => {
    const a = -Math.PI / 2 + R.range(-0.9, 0.9), sp = R.range(120, 210);
    return {
      x: R.range(-6, 6), y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      w: R.range(7, 12), h: R.range(3.5, 5.5), rot: R.range(0, TAU), spin: R.range(-7, 7),
      phase: R.range(0, TAU), sway: R.range(10, 18), life: R.range(1.8, 2.6), delay: i * 0.025, big: R.chance(0.35),
    };
  });
  for (let i = 0; i < 12; i++) {
    const a = -Math.PI / 2 + R.range(-1.2, 1.2), sp = R.range(20, 60);
    ps.spawn(P.DUST, R.range(-8, 8), -2, Math.cos(a) * sp, Math.sin(a) * sp, R.range(0.7, 1.3), C[1], R.range(3, 6));
  }
  let t = 0;

  function scrap(p, s, a) {
    const c = Math.cos(s.rot), n = Math.sin(s.rot);
    // die Schnipsel kippen beim Schaukeln: ihre Höhe schrumpft mit der Neigung (dünne Kante = dunkler)
    const tilt = Math.abs(Math.cos(s.rot * 0.5 + s.phase));
    const w = s.w / 2, h = Math.max(0.8, (s.h / 2) * (0.35 + 0.65 * tilt));
    const pt = (u, v) => [s.x + u * c - v * n, s.y + u * n + v * c];
    p.poly([pt(-w, -h), pt(w, -h), pt(w, h), pt(-w, h)], tilt > 0.5 ? C[2] : C[1], a);
    if (tilt > 0.45) {
      // gedruckte Zeilen
      const rows = s.big ? 1 : 2;
      for (let r = 0; r < rows; r++) {
        const v = rows === 1 ? 0 : (r ? 0.4 : -0.4) * h;
        const [x0, y0] = pt(-w + 1.5, v), [x1, y1] = pt(w - (r ? 3 : 1.5), v);
        p.line(x0, y0, x1, y1, INK, a * 0.85);
      }
    }
  }

  return {
    update(dt) {
      t += dt;
      for (const s of scraps) {
        if (s.delay > 0) { s.delay -= dt; continue; }
        s.life -= dt;
        // Luftwiderstand: schnell gebremst, dann sinken sie schaukelnd
        const drag = Math.exp(-dt * 4.2);
        s.vx *= drag;
        s.vy = s.vy * drag + 70 * dt;
        s.vy = Math.min(s.vy, 26);
        s.phase += dt * 4.5;
        s.x += (s.vx + Math.cos(s.phase) * s.sway) * dt;
        s.y += s.vy * dt;
        s.rot += s.spin * dt * (0.4 + 0.6 * Math.abs(Math.sin(s.phase)));
      }
      ps.update(dt);
    },
    drawBack(p) {
      ps.draw(p, "back");
    },
    draw(p) {
      if (t < 0.18) p.glow(0, -4, 22, C[3], 0.25 * (1 - t / 0.18));
      for (const s of scraps) {
        if (s.delay > 0 || s.life <= 0) continue;
        scrap(p, s, clamp(s.life / 0.5) * (1 - smooth(2.4, 2.8, t)));
      }
    },
  };
}
