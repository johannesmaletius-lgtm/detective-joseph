// Helper instance: the same scene as the page, shades its share of 8-row strips per frame and hands the HDR rows back.
let ex = null, mem = null, hpPtr = 0;
onmessage = (e) => {
  const m = e.data;
  try {
    if (m.type === 'init') {
      WebAssembly.instantiate(m.wasm, {}).then(({ instance }) => {
        ex = instance.exports; mem = ex.memory;
        ex.me_init(m.W, m.H, m.MAXW, m.MAXH);
        for (let n = 0; n < 5; n++) ex.me_step();
        const bytes = new Uint8Array(m.bake), p = ex.me_alloc(bytes.length);
        new Uint8Array(mem.buffer, p, bytes.length).set(bytes);
        if (ex.me_bake(p, bytes.length) !== 0) { postMessage({ type: 'fail' }); return; }
        while (ex.me_step()) { /* scene, probes */ }
        ex.me_res(m.W, m.H); hpPtr = ex.me_hp();
        postMessage({ type: 'ready' });
      }).catch(() => postMessage({ type: 'fail' }));
    } else if (m.type === 'frame') {
      new Float32Array(mem.buffer, hpPtr, 32).set(m.hp);
      ex.me_hframe(m.k, m.K);
      const W = m.hp[19] | 0, H = m.hp[20] | 0, K = m.K, k = m.k, row = W * 3;
      let rows = 0; for (let y = 0; y < H; y++) if (((y >> 3) % K) === k) rows++;
      const out = new Float32Array(rows * row), col = new Float32Array(mem.buffer, ex.me_col(), W * H * 3);
      let o = 0; for (let y = 0; y < H; y++) if (((y >> 3) % K) === k) { out.set(col.subarray(y * row, (y + 1) * row), o); o += row; }
      postMessage({ type: 'rows', id: m.id, data: out.buffer }, [out.buffer]);
    }
  } catch (err) { postMessage({ type: 'fail' }); }
};
