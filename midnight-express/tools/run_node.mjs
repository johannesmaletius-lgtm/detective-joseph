import fs from 'fs';
const wasm = fs.readFileSync(process.env.WASM || 'web/midnight.wasm');
const bake = fs.readFileSync(process.argv[2] || 'out/bake_fast.bin');
const W = +(process.argv[3] || 320), H = +(process.argv[4] || 180), frames = +(process.argv[5] || 3);
const { instance } = await WebAssembly.instantiate(wasm, {});
const e = instance.exports;
e.me_init(W, H, +(process.env.MW || 640), +(process.env.MH || 360));
let t0 = performance.now();
const stepNames = [];
// scene must exist before baking can be validated: run steps 0..4, then load bake
let n = 0;
while (n < 5) { e.me_step(); n++; }
const bp = e.me_alloc(bake.length);
new Uint8Array(e.memory.buffer, bp, bake.length).set(bake);
console.log('bake load result', e.me_bake(bp, bake.length), 'init so far', (performance.now() - t0).toFixed(0), 'ms');
while (e.me_step()) {}
console.log('init total', (performance.now() - t0).toFixed(0), 'ms, ready', e.me_get(2), 'mem MB', e.memory.buffer.byteLength / 1048576);
for (let f = 0; f < frames; f++) {
  const a = performance.now(); e.me_frame(1 / 30); const b = performance.now();
  console.log('frame', f, (b - a).toFixed(1), 'ms');
}
const fb = new Uint8Array(e.memory.buffer, e.me_fb(), W * H * 4);
const out = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i++) { out[i * 3] = fb[i * 4]; out[i * 3 + 1] = fb[i * 4 + 1]; out[i * 3 + 2] = fb[i * 4 + 2]; }
fs.writeFileSync('out/node.ppm', Buffer.concat([Buffer.from(`P6\n${W} ${H}\n255\n`), out]));
