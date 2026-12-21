// WebAssembly entry points (freestanding; no libc).
#include "core.h"
#include "meshgen.h"
#include "scene.h"
#include "app.h"
#define EXPORT(n) extern "C" __attribute__((used, export_name(#n)))

EXPORT(me_alloc) void* me_alloc(u32 n) { return amalloc(n); }
EXPORT(me_init) void me_init(int W, int H, int maxW, int maxH) { appInitState(W, H, maxW, maxH); }
EXPORT(me_bake) int me_bake(u8* p, u32 n) { return bakeLoadMem(p, n); }
EXPORT(me_step) int me_step() { return appStep(); }
EXPORT(me_frame) void me_frame(f32 dt) { appFrame(dt); }
EXPORT(me_prep) void me_prep(f32 dt) { if (A.ready) appPrep(dt); }
EXPORT(me_hp) f32* me_hp() { return g_hp; }
EXPORT(me_shade) void me_shade(int k, int K) { if (A.ready) appShadeStrips(k, K); }
EXPORT(me_hframe) void me_hframe(int k, int K) { if (A.ready) appHelperFrame(k, K); }
EXPORT(me_col) f32* me_col() { return (f32*)A.T.col; }
EXPORT(me_post) void me_post(int merged) { if (!A.ready) return; if (merged) shadeGlassPass(A.T, A.cam); appPost(); }
EXPORT(me_fb) u32* me_fb() { return A.out; }
EXPORT(me_res) void me_res(int W, int H) { if (W > A.maxW) W = A.maxW; if (H > A.maxH) H = A.maxH; A.cam.aspect = (f32)W / H; appSetRes(W, H); }
EXPORT(me_key) void me_key(int k, int down) { if (k >= 0 && k < 8) A.keys[k] = down != 0; }
EXPORT(me_look) void me_look(f32 dx, f32 dy) { A.yaw += dx; A.pitch = clamp_(A.pitch - dy, -1.2f, 1.2f); }
EXPORT(me_mode) void me_mode(int m) {
  if (m == A.mode) return; A.mode = m;
  if (m == 1) { A.yaw = fatan2(A.cam.fwd.x, A.cam.fwd.z); A.pitch = fasin(clamp_(A.cam.fwd.y, -1.f, 1.f)); 
#ifdef SCENE_W24
    A.fx = clamp_(A.cam.pos.x, g_walkMin.x, g_walkMax.x); A.fz = clamp_(A.cam.pos.z, g_walkMin.z, g_walkMax.z);
    for (int k = 0; k < 40 && colBlocked(A.fx, A.fz, 0.18f); k++) A.fx += (A.fx > 0 ? -0.06f : 0.06f);   // step out of furniture
#else
    A.fx = clamp_(A.cam.pos.x, -0.4f, 0.4f); A.fz = clamp_(A.cam.pos.z, -ZEND + 0.5f, ZEND - 0.5f);
#endif
  }
  A.P.haveHist = false;
}
EXPORT(me_pause) void me_pause(int p) { A.paused = p != 0; }
EXPORT(me_get) int me_get(int what) { switch (what) { case 0: return A.W; case 1: return A.H; case 2: return A.ready; case 3: return A.mode; case 4: return A.step; case 5: return (int)(A.T.R.tris); case 6: return A.shot;
#ifdef SCENE_W24
    case 7: return (A.mode == 1 && (A.fx - g_leverPos.x) * (A.fx - g_leverPos.x) + (A.fz - g_leverPos.z) * (A.fz - g_leverPos.z) < 1.1f * 1.1f) ? 1 : 0;   // near the red lever
#endif
  } return 0; }
EXPORT(me_dbg) u32 me_dbg(int w) { return w == 0 ? S.v.n : (w == 1 ? meshHashRT() : S.nTri()); }
EXPORT(me_obj) u32 me_obj(int o, int w) { const Obj& ob = S.obj[o]; return w == 0 ? ob.t1 - ob.t0 : ob.v1 - ob.v0; }
EXPORT(me_nobj) u32 me_nobj() { return S.obj.n; }
EXPORT(me_pos) f32 me_pos(int w) { return w == 0 ? A.cam.pos.x : (w == 1 ? A.cam.pos.y : (w == 2 ? A.cam.pos.z : A.yaw)); }
