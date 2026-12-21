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
EXPORT(me_set) void me_set(int kind, int idx, f32 v) {
  switch (kind) {
    case 0: if (idx >= 0 && idx < 32) g_swT[idx] = v; break;       // switch lever up / down
    case 1: if (idx >= 0 && idx < 32) g_lampT[idx] = v; break;     // pult lamp
    case 2: if (idx >= 0 && idx < 8) g_hideV[idx] = v; break;      // hidden props
    case 3: g_runSpeed = v; break;                                  // train speed override (m/s), 0 = default
    case 4: g_ws.S = v; break;                                      // journey distance (jump)
#ifdef SCENE_AUSGANG
    case 6: g_doorT = v; g_hideV[4] = v > 0.5f ? 0.f : 1.f; break;   // Tür auf/zu (Licht dahinter erscheint mit)
#endif
    case 5: g_shakeAmp = v; g_shakeT = (f32)idx * 0.1f; break;     // derailment shake: amplitude, duration in 0.1 s
  }
}
EXPORT(me_sget) f32 me_sget(int k) { return k == 0 ? g_ws.S : (k == 1 ? g_speedNow : 0.f); }
#ifdef SCENE_W24
EXPORT(me_inter) f32 me_inter(int i, int k) { if (i < 0 || i >= g_ninter) return -1e9f; const Inter& n = g_inter[i]; return k == 0 ? n.p.x : k == 1 ? n.p.y : k == 2 ? n.p.z : k == 3 ? n.r : (f32)n.id; }
EXPORT(me_ninter) int me_ninter() { return g_ninter; }
// what the player is aiming at, if it is within about a metre (horizontal) of the eye: id from scene_w24.h, 0 = nothing
EXPORT(me_target) int me_target() {
  if (A.mode != 1) return 0;
  V3 o = A.cam.pos, d = A.cam.fwd; int best = 0; f32 bt = 1e9f;
  for (int i = 0; i < g_ninter; i++) {
    const Inter& n = g_inter[i]; f32 dx = n.p.x - o.x, dz = n.p.z - o.z; if (dx * dx + dz * dz > 1.12f * 1.12f) continue;
    V3 c = n.p - o; f32 t = dot(c, d); if (t < 0.05f) continue; V3 q = c - d * t; if (dot(q, q) > n.r * n.r) continue;
    if (t < bt) { bt = t; best = n.id; }
  }
  return best;
}
#endif
EXPORT(me_fb) u32* me_fb() { return A.out; }
EXPORT(me_res) void me_res(int W, int H) { if (W > A.maxW) W = A.maxW; if (H > A.maxH) H = A.maxH; A.cam.aspect = (f32)W / H; appSetRes(W, H); }
EXPORT(me_key) void me_key(int k, int down) { if (k >= 0 && k < 8) A.keys[k] = down != 0; }
EXPORT(me_tp) void me_tp(f32 x, f32 z, f32 yaw, f32 pitch) { A.fx = x; A.fz = z; A.yaw = yaw; A.pitch = pitch; }   // debug: put the player somewhere
#ifdef SCENE_AUSGANG
// Erinnerungsstück in Blickrichtung (nur die Peilung zählt, die Neigung nicht): Id aus scene_ausgang_props.h, 0 = keines
EXPORT(me_look_at) int me_look_at() {
  int best = 0; f32 ba = 0.16f;
  for (int i = 0; i < g_ninter; i++) {
    const Inter& n = g_inter[i]; f32 dx = n.p.x - A.fx, dz = n.p.z - A.fz, d2 = dx * dx + dz * dz; if (d2 > 25.0f || d2 < 0.04f) continue;
    f32 d = fatan2(dx, dz) - A.yaw; while (d > PI_F) d -= 2 * PI_F; while (d < -PI_F) d += 2 * PI_F; d = fabs_(d);
    if (d < ba) { ba = d; best = n.id; }
  }
  return best;
}
// nur nach links/rechts schauen, ungefähr zur Tür (yaw = π ist die Blickrichtung -z), kaum nach oben/unten
EXPORT(me_look) void me_look(f32 dx, f32 dy) { A.yaw = clamp_(A.yaw + dx, PI_F - 1.15f, PI_F + 1.15f); A.pitch = clamp_(A.pitch - dy, -0.35f, 0.30f); }
#else
EXPORT(me_look) void me_look(f32 dx, f32 dy) { A.yaw += dx; A.pitch = clamp_(A.pitch - dy, -1.2f, 1.2f); }
#endif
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
#ifdef SCENE_AUSGANG
  if (m == 1) { A.fx = 0; A.fz = AUSG_START_Z; A.fy = 1.55f; A.yaw = PI_F; A.pitch = -0.03f; }   // am Pult, Blick zur Tür
#endif
  A.P.haveHist = false;
}
EXPORT(me_pause) void me_pause(int p) { A.paused = p != 0; }
EXPORT(me_get) int me_get(int what) { switch (what) { case 0: return A.W; case 1: return A.H; case 2: return A.ready; case 3: return A.mode; case 4: return A.step; case 5: return (int)(A.T.R.tris); case 6: return A.shot;
#ifdef SCENE_W24
#ifdef SCENE_AUSGANG
    case 8: return (int)((A.fz - AUSG_DOOR_Z) * 100.0f);   // Abstand zur Tür in cm
    case 9: return (int)(g_doorV * 100.0f + 0.5f);          // Türöffnung 0..100
    case 10: return (int)(A.fx * 100.0f);                   // Querlage in cm (Prüfung der Gehbahn)
#endif
    case 7: return (A.mode == 1 && (A.fx - g_leverPos.x) * (A.fx - g_leverPos.x) + (A.fz - g_leverPos.z) * (A.fz - g_leverPos.z) < 1.1f * 1.1f) ? 1 : 0;   // near the red lever
#endif
  } return 0; }
EXPORT(me_dbg) u32 me_dbg(int w) { return w == 0 ? S.v.n : (w == 1 ? meshHashRT() : S.nTri()); }
EXPORT(me_obj) u32 me_obj(int o, int w) { const Obj& ob = S.obj[o]; return w == 0 ? ob.t1 - ob.t0 : ob.v1 - ob.v0; }
EXPORT(me_nobj) u32 me_nobj() { return S.obj.n; }
EXPORT(me_pos) f32 me_pos(int w) { return w == 0 ? A.cam.pos.x : (w == 1 ? A.cam.pos.y : (w == 2 ? A.cam.pos.z : A.yaw)); }
