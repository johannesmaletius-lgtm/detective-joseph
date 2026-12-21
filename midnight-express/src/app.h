// Application layer: staged init, camera director (cinematic shots + free walking), frame loop.
#pragma once
#include "post.h"

struct Shot { f32 dur; V3 p0, t0, p1, t1; f32 fov0, fov1; f32 focus; f32 coc; f32 S0; f32 roll; };

static f32 BZ(int i) { return bayZ(i); }
static Shot g_shots[16]; static int g_nshots = 0;
#ifdef SCENE_W24
static void shotsInit() {
  g_nshots = 0;
  auto add = [&](f32 dur, V3 p0, V3 t0, V3 p1, V3 t1, f32 f0, f32 f1, f32 focus, f32 coc) { Shot s; s.dur = dur; s.p0 = p0; s.t0 = t0; s.p1 = p1; s.t1 = t1; s.fov0 = f0; s.fov1 = f1; s.focus = focus; s.coc = coc; s.S0 = 0; s.roll = 0; g_shots[g_nshots++] = s; };
  // 1. in through the door: slow dolly toward the console
  add(20, v3(0.0f, 1.58f, -4.2f), v3(0.0f, 1.45f, 4.7f), v3(0.0f, 1.55f, -0.6f), v3(0.0f, 1.50f, 4.7f), 64, 56, 8.0f, 0.0f);
  // 2. the announcement console: switches, red button, microphone
  add(16, v3(0.35f, 1.56f, 2.55f), v3(-0.05f, 1.52f, 4.7f), v3(-0.05f, 1.54f, 3.25f), v3(0.0f, 1.50f, 4.7f), 48, 40, 1.7f, 1.6f);
  // 3. the desk: green lamp, service book, punch, the plush rabbit
  add(18, v3(0.05f, 1.36f, -0.55f), v3(-1.25f, 0.92f, -2.05f), v3(-0.18f, 1.28f, -1.15f), v3(-1.25f, 0.90f, -2.10f), 46, 40, 1.6f, 2.0f);
  // 4. the uniform and the cap
  add(16, v3(0.10f, 1.52f, -2.30f), v3(1.40f, 1.38f, -4.00f), v3(0.55f, 1.48f, -3.00f), v3(1.40f, 1.40f, -4.00f), 54, 46, 1.9f, 1.2f);
  // 5. the red lever and its seal
  add(18, v3(-0.15f, 1.30f, 2.05f), v3(1.0f, 0.85f, 3.95f), v3(0.35f, 1.20f, 3.00f), v3(1.0f, 0.95f, 3.95f), 56, 44, 1.2f, 1.6f);
  // 6. the night through the glass
  add(20, v3(-0.35f, 1.40f, 0.20f), v3(1.6f, 1.62f, 0.95f), v3(0.05f, 1.42f, -0.30f), v3(1.6f, 1.76f, 0.55f), 64, 52, 1.8f, 1.0f);
  // 7. the length of the compartment, back toward the door
  add(20, v3(0.0f, 1.62f, 4.0f), v3(0.0f, 1.40f, -4.7f), v3(0.0f, 1.50f, 2.2f), v3(0.0f, 1.40f, -4.7f), 66, 60, 8.0f, 0.0f);
}
#else
static void shotsInit() {
  g_nshots = 0;
  auto add = [&](f32 dur, V3 p0, V3 t0, V3 p1, V3 t1, f32 f0, f32 f1, f32 focus, f32 coc) { Shot s; s.dur = dur; s.p0 = p0; s.t0 = t0; s.p1 = p1; s.t1 = t1; s.fov0 = f0; s.fov1 = f1; s.focus = focus; s.coc = coc; s.S0 = 0; s.roll = 0; g_shots[g_nshots++] = s; };
  // 1. grand entrance: slow dolly down the aisle beneath the pendants
  add(20, v3(0.0f, 1.55f, -7.3f), v3(0.0f, 1.35f, 0.5f), v3(0.0f, 1.50f, -2.2f), v3(0.0f, 1.30f, 3.5f), 66, 58, 9.0f, 0.0f);
  // 2. the table: low and close, candle, steam, tea, an open book
  add(16, v3(-0.05f, 1.02f, BZ(3) - 0.95f), v3(0.95f, 0.86f, BZ(3) + 0.05f), v3(0.18f, 1.05f, BZ(3) - 0.62f), v3(0.95f, 0.86f, BZ(3) + 0.12f), 44, 38, 1.1f, 2.4f);
  // 3. the window: moon, snow and the frozen lake rushing past
  add(22, v3(-0.15f, 1.38f, BZ(2) + 0.2f), v3(1.6f, 1.72f, BZ(2) + 1.2f), v3(0.42f, 1.40f, BZ(2) + 0.05f), v3(1.6f, 1.86f, BZ(2) + 0.55f), 64, 52, 1.7f, 1.2f);
  // 4. across the aisle, moonlight patches on the floor
  add(18, v3(-1.0f, 1.20f, BZ(4) + 0.8f), v3(0.3f, 0.75f, BZ(4) - 1.4f), v3(-0.75f, 1.22f, BZ(4) - 0.4f), v3(0.3f, 0.8f, BZ(4) - 1.6f), 60, 52, 1.8f, 0.8f);
  // 5. details: letters, ink and the pocket watch
  add(16, v3(0.12f, 1.18f, BZ(0) + 0.65f), v3(0.95f, 0.80f, BZ(0) - 0.02f), v3(0.30f, 1.12f, BZ(0) + 0.45f), v3(0.95f, 0.80f, BZ(0) - 0.12f), 42, 36, 1.0f, 2.8f);
  // 6. the whole car from the far end, breathing
  add(20, v3(0.0f, 1.62f, 7.3f), v3(0.0f, 1.35f, -1.0f), v3(0.0f, 1.45f, 3.0f), v3(0.0f, 1.40f, -3.5f), 70, 62, 8.0f, 0.0f);
  // 7. lamps and curtains, looking along the window wall
  add(16, v3(-1.25f, 1.45f, -5.9f), v3(1.45f, 1.55f, -3.2f), v3(-1.2f, 1.42f, -4.1f), v3(1.45f, 1.5f, -1.5f), 62, 54, 3.2f, 0.8f);
  // 8. the night, once more, through the glass
  add(20, v3(0.3f, 1.30f, BZ(5) + 0.2f), v3(1.6f, 1.62f, BZ(5) + 1.3f), v3(0.55f, 1.34f, BZ(5) + 0.0f), v3(1.6f, 1.72f, BZ(5) + 0.9f), 62, 50, 1.9f, 1.0f);
}
#endif

struct AppState {
  int W, H, maxW, maxH; Targets T; Post P; u32* out; Camera cam;
  f32 time; int frameNo; int mode; bool paused;     // 0 cinematic, 1 free
  f32 fx, fy, fz, yaw, pitch; bool keys[8];          // free camera: x,z, eye height
  f32 shotT; int shot; f32 tourTime;
  f32 focus, coc;
  int step; bool ready;
  f32 speedScale;
};
static AppState A;

static f32 ease(f32 t) { t = clamp_(t, 0.f, 1.f); return t * t * (3 - 2 * t); }
static f32 easeSoft(f32 t) { t = clamp_(t, 0.f, 1.f); return t * t * t * (t * (t * 6 - 15) + 10); }

static void appSetRes(int W, int H) {
  A.W = W; A.H = H; A.T.W = W; A.T.H = H; A.T.F.W = W; A.T.F.H = H; A.P.W = W; A.P.H = H;
  int w = W, h = H; for (int i = 0; i < 4; i++) { w = (w + 1) / 2; h = (h + 1) / 2; A.P.bw[i] = w; A.P.bh[i] = h; }
  A.P.haveHist = false;
}

// staged initialisation so the page can show progress; returns 1 while more steps remain
static int appStep() {
  switch (A.step) {
    case 0: buildScene(); break;
    case 1: gfxInit(); matInit(); genWood(); genVelvet(); genCarpet(); genCloth(); break;
    case 2: genParquet(); genBrass(); genWall(); genLeather(); genBook(); genLetter(); genStained(); genMirror(); genBoard(); genWatch(); genFrost(); genPlan(); break;
    case 3: genCeiling(); break;
    case 4: texFinish(); worldInit(); shotsInit(); break;
    case 5: animInit(); updateFlicker(0); animate(0); break;
    case 6: targetsInit(A.T, A.maxW, A.maxH); postInit(A.P, A.maxW, A.maxH); A.out = aalloc<u32>(A.maxW * A.maxH); appSetRes(A.W, A.H); break;
    default: {
      int pi = A.step - 7;
      if (pi < NPROBE) {
        if (pi == 0) { g_boxMin = v3(-HW, 0.0f, -ZEND); g_boxMax = v3(HW, APEX, ZEND); g_nprobe = NPROBE; }
        f32 z = -ZEND + 1.0f + (2 * ZEND - 2.0f) * (f32)pi / (f32)(NPROBE - 1); probeBuild(pi, v3(0, 1.35f, z), 80);
        // the probe pass used the shared scratch of its own; restore the frame targets' size after use
        break;
      }
      A.ready = true; A.step++; return 0;
    }
  }
  A.step++; return 1;
}

static void appInitState(int W, int H, int maxW, int maxH) {
#ifdef SCENE_AUSGANG
  g_hideV[4] = 1; g_doorT = g_doorV = 0;                         // Licht hinter der Tür erst beim Öffnen
#endif
  mzero(&A, sizeof A); A.W = W; A.H = H; A.maxW = maxW; A.maxH = maxH; A.mode = 0; A.time = 0; A.speedScale = 1.0f;
#ifdef SCENE_W24
  A.fx = 0.1f; A.fz = -3.9f; A.fy = 1.62f; A.yaw = 0; A.pitch = -0.02f; g_ws.S = 0; g_ws.time = 0;
#else
  A.fx = 0; A.fz = -6.5f; A.fy = 1.58f; A.yaw = 0; A.pitch = 0.0f; g_ws.S = 0; g_ws.time = 0;
#endif
}

static void cinematicCam(f32 tour, Camera& cam, f32& fovOut) {
  f32 total = 0; for (int i = 0; i < g_nshots; i++) total += g_shots[i].dur;
  f32 t = mod_(tour, total); int k = 0; while (k < g_nshots - 1 && t >= g_shots[k].dur) { t -= g_shots[k].dur; k++; }
  const Shot& s = g_shots[k]; f32 u = t / s.dur; f32 e = easeSoft(u * 0.8f + 0.1f * 0.0f);
  f32 e2 = u;   // constant-speed move with soft in/out at the ends
  e2 = u * u * (3 - 2 * u) * 0.55f + u * 0.45f;
  V3 p = lerp(s.p0, s.p1, e2), tg = lerp(s.t0, s.t1, e2); f32 fov = lerp(s.fov0, s.fov1, e2); (void)e;
  // gentle handheld drift + the rhythm of the rails
  f32 tt = A.time;
  V3 drift = v3(0.012f * fsin(tt * 0.31f + k) + 0.006f * fsin(tt * 0.83f), 0.008f * fsin(tt * 0.27f + 1.f), 0.010f * fsin(tt * 0.23f + 2.f));
  p += drift; tg += drift * 0.5f;
  camLook(cam, p, tg, 0, fov, (f32)A.W / A.H); fovOut = fov;
  A.focus = s.focus; A.coc = s.coc;
  // fade at shot boundaries is done in the post (brightness)
  A.shotT = u; A.shot = k;
}

static void railMotion(Camera& cam, f32 t) {
  // slow body sway + two-beat rail joint rhythm (joints every ~12 m at ~16 m/s)
  f32 sway = 0.0035f * fsin(t * 1.35f) + 0.0018f * fsin(t * 3.1f + 1.f);
  f32 jolt = 0.0016f * fpow(max_(0.f, fsin(t * 6.7f)), 6.0f) + 0.0010f * fpow(max_(0.f, fsin(t * 6.7f + 0.9f)), 8.0f);
  cam.pos.y += jolt - 0.0008f; cam.pos.x += sway;
  f32 roll = 0.0016f * fsin(t * 1.35f + 0.6f);
  f32 c = fcos(roll), s = fsin(roll); V3 r = cam.right * c + cam.up * s; cam.up = cam.up * c - cam.right * s; cam.right = r;
}

static void freeCam(f32 dt, Camera& cam) {
#ifdef SCENE_AUSGANG
  f32 sp = 0.9f * dt;                           // benommen, langsam: der Gang soll Zeit zum Schauen lassen
#else
  f32 sp = 1.55f * dt;
#endif
  V3 fw = v3(fsin(A.yaw), 0, fcos(A.yaw)), rt = v3(fcos(A.yaw), 0, -fsin(A.yaw));
  V3 mv = v3(0, 0, 0); if (A.keys[0]) mv += fw; if (A.keys[1]) mv -= fw; if (A.keys[2]) mv -= rt; if (A.keys[3]) mv += rt;
  if (len2(mv) > 0) mv = norm(mv) * sp; if (A.keys[4]) mv = mv * 0.4f;     // shift = slower
  f32 nx = A.fx + mv.x, nz = A.fz + mv.z;
#ifdef SCENE_W24
  { const f32 rad = 0.18f;                      // slide along furniture: axis by axis
    f32 tx = clamp_(nx, g_walkMin.x, g_walkMax.x), tz = clamp_(nz, g_walkMin.z, g_walkMax.z);
    if (!colBlocked(tx, A.fz, rad)) A.fx = tx;
    if (!colBlocked(A.fx, tz, rad)) A.fz = tz; }
#else
  f32 lim = (fabs_(nz) < 6.9f) ? 0.46f : HW - 0.3f;
  // aisle only (tables and seats on both sides); the vestibules at the ends are wide
  if (fabs_(A.fz) >= 6.9f && fabs_(nz) < 6.9f) lim = 0.46f;
  nx = clamp_(nx, -lim, lim); nz = clamp_(nz, -ZEND + 0.45f, ZEND - 0.45f);
  A.fx = nx; A.fz = nz;
#endif
  f32 bob = 0.004f * fsin(A.time * 6.0f) * (len2(mv) > 0 ? 1.f : 0.f);
  V3 pos = v3(A.fx, A.fy + bob, A.fz); f32 cp = fcos(A.pitch), sp2 = fsin(A.pitch);
  V3 tg = pos + v3(fsin(A.yaw) * cp, sp2, fcos(A.yaw) * cp);
  camLook(cam, pos, tg, 0, 68.f, (f32)A.W / A.H); A.focus = 3.0f; A.coc = 0.0f;
#ifdef SCENE_AUSGANG
  { f32 roll = 0.07f, c = fcos(roll), sn = fsin(roll); V3 r = cam.right * c + cam.up * sn; cam.up = cam.up * c - cam.right * sn; cam.right = r; }   // der Wagen liegt schief
#endif
}

static const f32 hal2t[16] = {0.5f, 0.25f, 0.75f, 0.125f, 0.625f, 0.375f, 0.875f, 0.0625f, 0.5625f, 0.3125f, 0.8125f, 0.1875f, 0.6875f, 0.4375f, 0.9375f, 0.03125f};
static const f32 hal3t[16] = {0.333f, 0.667f, 0.111f, 0.444f, 0.778f, 0.222f, 0.556f, 0.889f, 0.037f, 0.370f, 0.704f, 0.148f, 0.481f, 0.815f, 0.259f, 0.593f};

// depth-of-field: a gentle disc gather driven by the z-buffer (applied to the resolved HDR)
static void depthOfField(Post& P, Targets& T, V3* hdr, V3* tmp, f32 focus, f32 coc, int W, int H) {
  if (coc < 0.05f) return;
  static const f32 ox[12] = {1, 0.866f, 0.5f, 0, -0.5f, -0.866f, -1, -0.866f, -0.5f, 0, 0.5f, 0.866f};
  static const f32 oy[12] = {0, 0.5f, 0.866f, 1, 0.866f, 0.5f, 0, -0.5f, -0.866f, -1, -0.866f, -0.5f};
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int i = y * W + x; f32 w = T.id[i] ? T.z[i] : (T.id2[i] ? T.z2[i] : 0.f);
    f32 depth = w > 1e-6f ? 1.0f / w : 40.0f;
    f32 c = coc * fabs_(1.0f - focus / depth) * (f32)W * (1.0f / 480.f); c = min_(c, 4.5f * (f32)W / 480.f);
    if (c < 0.6f) { tmp[i] = hdr[i]; continue; }
    V3 acc = hdr[i]; f32 ws = 1.0f;
    for (int k = 0; k < 12; k++) {
      int xx = iclamp((int)(x + ox[k] * c + 0.5f), 0, W - 1), yy = iclamp((int)(y + oy[k] * c + 0.5f), 0, H - 1); int j = yy * W + xx;
      f32 w2 = T.id[j] ? T.z[j] : (T.id2[j] ? T.z2[j] : 0.f); f32 d2 = w2 > 1e-6f ? 1.0f / w2 : 40.0f;
      f32 wt = (d2 > depth * 0.85f) ? 1.0f : 0.15f;           // foreground doesn't bleed over sharp background
      V3 s = hdr[j]; f32 lm = luma(s); wt *= 1.0f + 2.0f * smoothstep(1.5f, 8.0f, lm);   // bokeh highlights
      acc += s * wt; ws += wt;
    }
    tmp[i] = acc * (1.0f / ws);
  }
  for (int i = 0; i < W * H; i++) hdr[i] = tmp[i];
}

// ---- one frame = prep (state + camera) -> raster + shade (optionally split over worker instances) -> post
static f32 g_hp[96];      // frame parameters handed to shading helpers (see appHelperFrame)
// ---- puzzle state driven by the page (Wagen 24)
static f32 g_swT[32], g_lampT[32];          // targets: switch up (1) / down (0), lamp on / off
static f32 g_shakeAmp = 0, g_shakeT = 0;      // derailment shake
static f32 g_runSpeed = 0;                    // > 0: train speed in m/s (page controls it while the kilometre boards are counted)
static f32 g_speedNow = 15.5f;
static void stepPuzzleState(f32 dt) {
  f32 k = 1.0f - fexp2(-dt * 11.0f);
  g_doorV += (g_doorT - g_doorV) * (1.0f - fexp2(-dt * 2.4f));
  for (int i = 0; i < 32; i++) { g_swV[i] += (g_swT[i] - g_swV[i]) * k; g_lampV[i] += (g_lampT[i] - g_lampV[i]) * (1.0f - fexp2(-dt * 6.0f)); }
  if (g_shakeT > 0) { g_shakeT -= dt; if (g_shakeT < 0) g_shakeT = 0; }
}
static f32 g_jx = 0, g_jy = 0;
static_assert(sizeof(V3) == 12, "V3 must be 3 floats");
static void appPrep(f32 dt) {
  dt = clamp_(dt, 0.001f, 0.1f);
  if (!A.paused) { A.time += dt; A.tourTime += dt; }
  g_ws.time = A.time; g_cloudT = A.time;
  // the train eases through a slow speed pattern; the world is driven by journey distance
  f32 speed = 15.5f + 2.5f * fsin(A.time * 0.07f) + 1.0f * fsin(A.time * 0.31f);
#ifdef SCENE_AUSGANG
  speed = 0;                                                       // der Zug steht still im Tunnel
#endif
  f32 want = g_runSpeed > 0 ? g_runSpeed : speed * A.speedScale; g_speedNow += (want - g_speedNow) * (1.0f - fexp2(-dt * 1.5f));
  if (!A.paused) g_ws.S += g_speedNow * dt;
  stepPuzzleState(dt);
  animate(A.time);
  f32 fov = 62;
  if (A.mode == 0) cinematicCam(A.tourTime, A.cam, fov); else freeCam(dt, A.cam);
#ifndef SCENE_AUSGANG
  railMotion(A.cam, A.time);                                       // (im Ausgang steht der Zug: kein Schaukeln)
#endif
  if (g_shakeT > 0) {                            // derailment: hard, fading jolts
    f32 e = g_shakeAmp * smoothstep(0.0f, 0.35f, g_shakeT) * (0.4f + 0.6f * fsin(A.time * 19.0f) * fsin(A.time * 19.0f)); f32 tt = A.time;
    A.cam.pos = A.cam.pos + A.cam.right * (e * 0.05f * fsin(tt * 43.0f)) + A.cam.up * (e * 0.04f * fsin(tt * 37.0f + 1.f));
    f32 roll = e * 0.05f * fsin(tt * 23.0f), c = fcos(roll), s = fsin(roll); V3 r = A.cam.right * c + A.cam.up * s; A.cam.up = A.cam.up * c - A.cam.right * s; A.cam.right = r;
  }
  g_jx = hal2t[A.frameNo & 15] - 0.5f; g_jy = hal3t[A.frameNo & 15] - 0.5f;
  const Camera& c = A.cam;
  f32* p = g_hp; p[0] = c.pos.x; p[1] = c.pos.y; p[2] = c.pos.z; p[3] = c.fwd.x; p[4] = c.fwd.y; p[5] = c.fwd.z; p[6] = c.right.x; p[7] = c.right.y; p[8] = c.right.z;
  p[9] = c.up.x; p[10] = c.up.y; p[11] = c.up.z; p[12] = c.tanY; p[13] = c.aspect; p[14] = c.znear; p[15] = g_jx; p[16] = g_jy; p[17] = A.time; p[18] = g_ws.S; p[19] = (f32)A.W; p[20] = (f32)A.H;
  for (int i = 0; i < 32; i++) { p[32 + i] = g_swV[i]; p[64 + i] = g_lampV[i]; }
  for (int i = 0; i < 6; i++) p[22 + i] = g_hideV[i + 1];      // hide flags 1..6 travel in slots 22..27
  p[28] = g_doorV;                                              // Ausgang: Türöffnung
}
static void appPost() {
  drawParticles(A.T, A.cam, A.time);
  moonShafts(A.T, A.cam, A.time);
  taaResolve(A.P, A.T, A.cam, g_jx, g_jy, 0.2f);
  depthOfField(A.P, A.T, A.P.cur, A.P.tmp, A.focus, A.coc, A.W, A.H);
  // fade through black at the cut between shots
  f32 fade = 1.0f; if (A.mode == 0) { const Shot& s = g_shots[A.shot]; f32 a = A.shotT * s.dur; fade = smoothstep(0.0f, 1.2f, a) * smoothstep(0.0f, 1.2f, s.dur - a); }
  f32 ex = g_look.exposure; g_look.exposure *= (0.02f + 0.98f * fade);
  finishFrame(A.P, A.P.cur, A.out, A.time, A.frameNo);
  g_look.exposure = ex;
  A.frameNo++;
}
static void appFrame(f32 dt) {
  if (!A.ready) return;
  appPrep(dt);
  rasterScene(A.T, A.cam, g_jx, g_jy, true);
  shadeFrame(A.T, A.cam);
  appPost();
}
// main instance, parallel mode: raster the whole frame, shade only its own strips
static void appShadeStrips(int k, int K) { rasterScene(A.T, A.cam, g_jx, g_jy, true); shadeFrame(A.T, A.cam, k, K); }
// helper instance: takes the frame parameters from g_hp (filled by the page), shades strips k of K, the page collects T.col
static void appHelperFrame(int k, int K) {
  const f32* p = g_hp; Camera& c = A.cam;
  c.pos = v3(p[0], p[1], p[2]); c.fwd = v3(p[3], p[4], p[5]); c.right = v3(p[6], p[7], p[8]); c.up = v3(p[9], p[10], p[11]); c.tanY = p[12]; c.aspect = p[13]; c.znear = p[14];
  f32 jx = p[15], jy = p[16], t = p[17]; g_ws.S = p[18]; g_ws.time = t; g_cloudT = t;
  int W = (int)p[19], H = (int)p[20]; if (W != A.W || H != A.H) appSetRes(W, H);
  for (int i = 0; i < 32; i++) { g_swV[i] = p[32 + i]; g_lampV[i] = p[64 + i]; }
  for (int i = 0; i < 6; i++) g_hideV[i + 1] = p[22 + i];
  g_doorV = p[28];
  animate(t);
  rasterScene(A.T, A.cam, jx, jy, true); shadeFrame(A.T, A.cam, k, K);
}
