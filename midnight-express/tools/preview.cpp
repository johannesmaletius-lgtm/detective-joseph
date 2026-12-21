#define NATIVE 1
#include "../src/core.h"
#include "../src/meshgen.h"
#include "../src/scene.h"
#include "../src/raster.h"
#include <math.h>
int main(int argc, char** argv) {
  buildScene();
  fprintf(stderr, "verts %u tris %u objs %u\n", S.v.n, S.nTri(), S.obj.n);
  int W = 960, H = 540;
  Camera cam; f32 px = argc > 1 ? atof(argv[1]) : 0, py = argc > 2 ? atof(argv[2]) : 1.5f, pz = argc > 3 ? atof(argv[3]) : -7.5f;
  f32 tx = argc > 4 ? atof(argv[4]) : 0, ty = argc > 5 ? atof(argv[5]) : 1.4f, tz = argc > 6 ? atof(argv[6]) : 0;
  f32 fov = argc > 7 ? atof(argv[7]) : 60;
  camLook(cam, v3(px, py, pz), v3(tx, ty, tz), 0, fov, (f32)W / H);
  Frame F; F.W = W; F.H = H; frameSetup(F, cam, 0, 0);
  F.z = aalloc<f32>(W * H); F.id = aalloc<u32>(W * H);
  Raster R; R.F = &F; R.C = &cam; R.wp = aalloc<V3>(S.v.n); for (u32 i = 0; i < S.v.n; i++) R.wp[i] = S.v[i].p;
  R.tris = 0; R.clearLayer(F.z, F.id);
  f32 tanX = cam.tanY * cam.aspect;
  for (u32 o = 0; o < S.obj.n; o++) {
    Obj& ob = S.obj[o]; if (!objVisible(cam, ob.bmin, ob.bmax, tanX, cam.tanY)) continue;
    for (u32 t = ob.t0; t < ob.t1; t++) R.drawTri(&S.idx[t * 3], t, getenv("DBL") != 0 || (ob.flags & OF_DOUBLE) != 0, F.z, F.id, 0);
  }
  static const V3 pal[MAT_COUNT] = {};
  FILE* f = fopen("out/preview.ppm", "wb"); fprintf(f, "P6\n%d %d\n255\n", W, H);
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    u32 id = F.id[y * W + x]; V3 c = v3(0.02f, 0.02f, 0.05f);
    if (id) {
      u32 t = id - 1; Vtx &a = S.v[S.idx[t * 3]], &b = S.v[S.idx[t * 3 + 1]], &cc = S.v[S.idx[t * 3 + 2]];
      V3 d = norm(cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy));
      V3 e1 = b.p - a.p, e2 = cc.p - a.p, pv = cross(d, e2); f32 det = dot(e1, pv); f32 id_ = 1 / det;
      V3 tv = cam.pos - a.p; f32 u = dot(tv, pv) * id_; V3 qv = cross(tv, e1); f32 v = dot(d, qv) * id_;
      u = sat(u); v = sat(v); f32 w = sat(1 - u - v);
      V3 n = norm(a.n * w + b.n * u + cc.n * v);
      f32 l = max_(0.f, -dot(n, d)); l = 0.15f + 0.85f * l; bool badN = dot(n, d) > 0.02f && getenv("DBL");
      u32 m = S.tmat[t]; V3 al = v3(0.5f, 0.5f, 0.5f);
      switch (m) { case MAT_WOOD: al = v3(0.35f, 0.12f, 0.06f); break; case MAT_WOOD_DARK: al = v3(0.15f, 0.06f, 0.03f); break; case MAT_CARPET: al = v3(0.4f, 0.05f, 0.08f); break;
        case MAT_PARQUET: al = v3(0.25f, 0.15f, 0.08f); break; case MAT_CEILING: al = v3(0.05f, 0.08f, 0.22f); break; case MAT_BRASS: case MAT_GOLD: al = v3(0.8f, 0.6f, 0.2f); break;
        case MAT_WINDOW: al = v3(0.1f, 0.2f, 0.4f); break; case MAT_STAINED: al = v3(0.2f, 0.6f, 0.5f); break; case MAT_WALL: al = v3(0.2f, 0.4f, 0.3f); break; case MAT_MIRROR: al = v3(0.6f, 0.7f, 0.8f); break; default: break; }
      c = al * l; if (badN && !(S.obj[S.tobj[t]].flags & OF_DOUBLE)) c = v3(1, 0, 1);
    }
    u8 px3[3] = {(u8)(255 * sat(fpow(c.x, 0.45f))), (u8)(255 * sat(fpow(c.y, 0.45f))), (u8)(255 * sat(fpow(c.z, 0.45f)))};
    fwrite(px3, 1, 3, f);
  }
  fclose(f); fprintf(stderr, "tris drawn %u\n", R.tris);
}
