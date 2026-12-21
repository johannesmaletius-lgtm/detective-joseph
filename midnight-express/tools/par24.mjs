import fs from 'fs';
const wasm = fs.readFileSync('web24/wagen24.wasm'); const bake = fs.readFileSync('out/w24_final.bin');
const W = 320, H = 180, K = +(process.env.K || 3);
async function mk() {
  const { instance } = await WebAssembly.instantiate(wasm, {}); const e = instance.exports; e.me_init(W, H, 640, 360);
  for (let n = 0; n < 5; n++) e.me_step();
  const bp = e.me_alloc(bake.length); new Uint8Array(e.memory.buffer, bp, bake.length).set(bake);
  if (e.me_bake(bp, bake.length) !== 0) throw new Error('bake'); while (e.me_step()) {}
  return e;
}
const S = await mk(), M = await mk(); const helpers = []; for (let i = 1; i < K; i++) helpers.push(await mk());
S.me_mode(1); M.me_mode(1); helpers.forEach(h => h.me_mode(1));
let worst = 0;
for (const e of [S, M]) { e.me_set(0, 4, 1); e.me_set(0, 5, 1); e.me_set(1, 4, 1); e.me_set(2, 1, 1); e.me_set(2, 3, 1); e.me_set(2, 2, 1); e.me_tp(0, 3.4, 0, 0.1); }   // puzzle state: levers, lamp, hidden props
for (let f = 0; f < 6; f++) {
  if (f > 1) { S.me_key(0, 0); M.me_key(0, 0); } else { S.me_key(0, 1); M.me_key(0, 1); }
  S.me_frame(1 / 30);
  M.me_prep(1 / 30);
  const hp = new Float32Array(M.memory.buffer, M.me_hp(), 96).slice();
  helpers.forEach(h => new Float32Array(h.memory.buffer, h.me_hp(), 96).set(hp));
  M.me_shade(0, K); helpers.forEach((h, i) => h.me_hframe(i + 1, K));
  const mcol = new Float32Array(M.memory.buffer, M.me_col(), W * H * 3);
  helpers.forEach((h, i) => { const hc = new Float32Array(h.memory.buffer, h.me_col(), W * H * 3); for (let y = 0; y < H; y++) if (((y >> 3) % K) === i + 1) mcol.set(hc.subarray(y * W * 3, (y + 1) * W * 3), y * W * 3); });
  M.me_post(1);
  const a = new Uint8Array(S.memory.buffer, S.me_fb(), W * H * 4), b = new Uint8Array(M.memory.buffer, M.me_fb(), W * H * 4);
  let diff = 0, maxd = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) diff++; if (d > maxd) maxd = d; }
  console.log('frame', f, 'differing bytes', diff, 'max', maxd); worst = Math.max(worst, maxd);
}
console.log(worst === 0 ? 'IDENTICAL' : 'DIFFERENT');
