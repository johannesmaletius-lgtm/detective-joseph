#define NATIVE 1
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include "../src/core.h"
#include "../src/meshgen.h"
#include "../src/scene.h"
#include "../src/post.h"
static double now() { timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
int main(int argc, char** argv) {
  // still name px py pz tx ty tz fov W H frames [S] [time]
  const char* name = argc > 1 ? argv[1] : "still";
  f32 px = argc > 2 ? atof(argv[2]) : 0, py = argc > 3 ? atof(argv[3]) : 1.5f, pz = argc > 4 ? atof(argv[4]) : -7.5f;
  f32 tx = argc > 5 ? atof(argv[5]) : 0, ty = argc > 6 ? atof(argv[6]) : 1.4f, tz = argc > 7 ? atof(argv[7]) : 0;
  f32 fov = argc > 8 ? atof(argv[8]) : 60; int W = argc > 9 ? atoi(argv[9]) : 960, H = argc > 10 ? atoi(argv[10]) : 540; int frames = argc > 11 ? atoi(argv[11]) : 4;
  g_ws.S = argc > 12 ? atof(argv[12]) : 1300; g_ws.time = argc > 13 ? atof(argv[13]) : 20;
  double t0 = now();
  buildScene(); texInit(); worldInit(); animInit();
  const char* bk = getenv("BAKE") ? getenv("BAKE") : "out/bake_fast.bin";
  if (!bakeLoadFile(bk)) { fprintf(stderr, "bake load failed (%s)\n", bk); return 1; }
  fprintf(stderr, "init %.2fs\n", now() - t0); t0 = now();
#ifdef SCENE_AUSGANG
  g_hideV[4] = 1; if (getenv("DOOR")) { g_doorT = g_doorV = 1; g_hideV[4] = 0; }
#endif
  g_ws.time = g_ws.time; animate(g_ws.time);
  probesBuild(getenv("PROBE") ? atoi(getenv("PROBE")) : 96);
  fprintf(stderr, "probes %.2fs\n", now() - t0); t0 = now();
  if (getenv("KA")) g_look.kA = atof(getenv("KA")); if (getenv("KB")) g_look.kB = atof(getenv("KB")); if (getenv("KC")) g_look.kC = atof(getenv("KC"));
  if (getenv("FIXEXPO")) g_look.fixedExposure = atof(getenv("FIXEXPO"));
  if (getenv("EXPO")) g_look.exposure = atof(getenv("EXPO")); if (getenv("MOON")) g_look.moonGain = atof(getenv("MOON"));
  Targets T; targetsInit(T, W, H); Post P; postInit(P, W, H);
  Camera cam; u32* out = aalloc<u32>(W * H);
  static const f32 hal2[8] = {0.5f, 0.25f, 0.75f, 0.125f, 0.625f, 0.375f, 0.875f, 0.0625f}, hal3[8] = {0.333f, 0.667f, 0.111f, 0.444f, 0.778f, 0.222f, 0.556f, 0.889f};
  for (int f = 0; f < frames; f++) {
    camLook(cam, v3(px, py, pz), v3(tx, ty, tz), 0, fov, (f32)W / H);
    f32 jx = hal2[f & 7] - 0.5f, jy = hal3[f & 7] - 0.5f; if (frames == 1) { jx = jy = 0; }
    double a = now(); rasterScene(T, cam, jx, jy, true); double b = now(); shadeFrame(T, cam); double c = now();
    drawParticles(T, cam, g_ws.time); double d = now(); moonShafts(T, cam, g_ws.time); double e = now();
    taaResolve(P, T, cam, jx, jy, 0.18f); double g = now(); if (f == frames - 1) fprintf(stderr, "raster %.0fms shade %.0fms part %.0fms shafts %.0fms taa %.0fms (tris %u)\n", (b - a) * 1e3, (c - b) * 1e3, (d - c) * 1e3, (e - d) * 1e3, (g - e) * 1e3, T.R.tris);
    double h0 = now(); double h1 = h0; finishFrame(P, P.cur, out, g_ws.time, f); double h2 = now(); if (f == frames - 1) fprintf(stderr, "dof %.0fms finish %.0fms\n", (h1 - h0) * 1e3, (h2 - h1) * 1e3);
  }
  fprintf(stderr, "exposure %.3f\n", P.exposure);
  fprintf(stderr, "window px %ld, %.0f ms total (%.2f us/px)\n", g_nWindow, g_tWindow*1e3, g_tWindow/(g_nWindow?g_nWindow:1)*1e6);
  char fn[256]; snprintf(fn, 256, "out/%s.ppm", name); FILE* fo = fopen(fn, "wb"); fprintf(fo, "P6\n%d %d\n255\n", W, H);
  for (int i = 0; i < W * H; i++) { u8 p[3] = {(u8)(out[i] & 255), (u8)((out[i] >> 8) & 255), (u8)((out[i] >> 16) & 255)}; fwrite(p, 1, 3, fo); }
  fclose(fo);
  return 0;
}
