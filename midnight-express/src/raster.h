// Visibility-buffer software rasterizer (triangle id + 1/w per pixel). Shading happens afterwards.
#pragma once
#include "core.h"
#include "meshgen.h"

struct Camera {
  V3 pos, fwd, right, up;
  f32 tanY;         // tan(fovY/2)
  f32 aspect, znear;
};
static void camLook(Camera& c, V3 pos, V3 target, f32 roll, f32 fovYdeg, f32 aspect) {
  c.pos = pos; c.fwd = norm(target - pos);
  V3 up0 = v3(0, 1, 0);
  if (fabs_(c.fwd.y) > 0.999f) up0 = v3(0, 0, 1);
  c.right = norm(cross(up0, c.fwd)); c.up = cross(c.fwd, c.right);
  if (roll != 0) { f32 cr = fcos(roll), sr = fsin(roll); V3 r = c.right * cr + c.up * sr; c.up = c.up * cr - c.right * sr; c.right = r; }
  f32 h = fovYdeg * (PI_F / 180.f) * 0.5f; c.tanY = fsin(h) / fcos(h); c.aspect = aspect; c.znear = 0.04f;
}

struct Frame {
  int W, H; f32 cx, cy, fx, fy;     // pixel-space principal point & focal (pixels)
  f32* z; u32* id;                  // opaque layer
  f32* z2; u32* id2;                // glass layer
};
static void frameSetup(Frame& F, const Camera& c, f32 jx, f32 jy) {
  F.cx = F.W * 0.5f + jx; F.cy = F.H * 0.5f + jy;
  F.fy = F.H * 0.5f / c.tanY; F.fx = F.fy;   // square pixels
}

struct SV { f32 x, y, iw; };   // screen position & 1/w

struct Raster {
  Frame* F; const Camera* C;
  V3* wp;           // world positions per vertex (animated copy)
  SV* sv; u8* svOK; // projected vertex cache; svOK: 0 not computed, 1 ok, 2 behind near
  f32* sz;          // view z per vertex
  u32 tris, pixelsWritten;

  void clearLayer(f32* z, u32* id) { int n = F->W * F->H; for (int i = 0; i < n; i++) { z[i] = 0; id[i] = 0; } }

  // rasterize a screen-space triangle (pixel coords, inverse w)
  void rasterTri(f32* zb, u32* ib, const f32* zOcc, f32 x0, f32 y0, f32 w0, f32 x1, f32 y1, f32 w1, f32 x2, f32 y2, f32 w2, u32 tid) {
    f32 area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
    if (fabs_(area) < 1e-6f) return;
    f32 minx = min_(x0, min_(x1, x2)), maxx = max_(x0, max_(x1, x2));
    f32 miny = min_(y0, min_(y1, y2)), maxy = max_(y0, max_(y1, y2));
    int ix0 = (int)__builtin_ceilf(minx - 0.5f), ix1 = (int)floor_(maxx - 0.5f);
    int iy0 = (int)__builtin_ceilf(miny - 0.5f), iy1 = (int)floor_(maxy - 0.5f);
    if (ix0 < 0) ix0 = 0; if (iy0 < 0) iy0 = 0; if (ix1 >= F->W) ix1 = F->W - 1; if (iy1 >= F->H) iy1 = F->H - 1;
    if (ix0 > ix1 || iy0 > iy1) return;
    f32 ia = 1.0f / area;
    // barycentric lambdas as linear functions: l_i(x,y) = a_i + bx_i * x + by_i * y
    // l0 = ((x2-x1)*(y-y1) - (y2-y1)*(x-x1)) * ia
    f32 bx0 = -(y2 - y1) * ia, by0 = (x2 - x1) * ia;
    f32 c0 = ((y2 - y1) * x1 - (x2 - x1) * y1) * ia;      // l0 = bx0*x + by0*y + c0
    f32 bx1 = -(y0 - y2) * ia, by1 = (x0 - x2) * ia, c1 = ((y0 - y2) * x2 - (x0 - x2) * y2) * ia;
    f32 bx2 = -(y1 - y0) * ia, by2 = (x1 - x0) * ia, c2 = ((y1 - y0) * x0 - (x1 - x0) * y0) * ia;
    // invW = l0*w0 + l1*w1 + l2*w2
    f32 zx = bx0 * w0 + bx1 * w1 + bx2 * w2, zy = by0 * w0 + by1 * w1 + by2 * w2, zc = c0 * w0 + c1 * w1 + c2 * w2;
    const f32 eps = -1e-4f;
    int W = F->W;
    for (int y = iy0; y <= iy1; y++) {
      f32 py = y + 0.5f;
      f32 xl = (f32)ix0, xr = (f32)ix1;
      // l_i(x) = (b*x + (by*py + c)) >= eps
      f32 e0 = by0 * py + c0, e1 = by1 * py + c1, e2 = by2 * py + c2;
      bool skip = false;
      auto clip = [&](f32 b, f32 e) {
        // b*px + e >= eps  with px = x+0.5
        if (b > 1e-9f) { f32 x = (eps - e) / b - 0.5f; if (x > xl) xl = x; }
        else if (b < -1e-9f) { f32 x = (eps - e) / b - 0.5f; if (x < xr) xr = x; }
        else if (e < eps) skip = true;
      };
      clip(bx0, e0); clip(bx1, e1); clip(bx2, e2);
      if (skip) continue;
      int xs = (int)__builtin_ceilf(xl), xe = (int)floor_(xr);
      if (xs < ix0) xs = ix0; if (xe > ix1) xe = ix1;
      f32 zrow = zx * (xs + 0.5f) + zy * py + zc;
      int base = y * W;
      if (zOcc) {
        for (int x = xs; x <= xe; x++, zrow += zx) {
          int i = base + x;
          if (zrow > zb[i] && zrow >= zOcc[i]) { zb[i] = zrow; ib[i] = tid + 1; }
        }
      } else {
        for (int x = xs; x <= xe; x++, zrow += zx) {
          int i = base + x;
          if (zrow > zb[i]) { zb[i] = zrow; ib[i] = tid + 1; }
        }
      }
    }
  }

  inline bool project(u32 vi, f32& x, f32& y, f32& iw, f32& zv) {
    V3 r = wp[vi] - C->pos;
    zv = dot(r, C->fwd); if (zv < C->znear) return false;
    f32 inv = 1.0f / zv;
    x = F->cx + dot(r, C->right) * inv * F->fx; y = F->cy - dot(r, C->up) * inv * F->fy; iw = inv; return true;
  }

  // draw one triangle (with near clipping). zOcc: occluder buffer for the glass layer
  void drawTri(const u32* ix, u32 tid, bool dbl, f32* zb, u32* ib, const f32* zOcc) {
    u32 a = ix[0], b = ix[1], c = ix[2];
    V3 p0 = wp[a], p1 = wp[b], p2 = wp[c];
    if (!dbl) { V3 g = cross(p1 - p0, p2 - p0); if (dot(g, C->pos - p0) <= 0) return; }
    f32 x[3], y[3], w[3], zv[3]; bool ok[3];
    ok[0] = project(a, x[0], y[0], w[0], zv[0]); ok[1] = project(b, x[1], y[1], w[1], zv[1]); ok[2] = project(c, x[2], y[2], w[2], zv[2]);
    tris++;
    if (ok[0] && ok[1] && ok[2]) {
      f32 mnx = min_(x[0], min_(x[1], x[2])), mxx = max_(x[0], max_(x[1], x[2]));
      f32 mny = min_(y[0], min_(y[1], y[2])), mxy = max_(y[0], max_(y[1], y[2]));
      if (mxx < 0 || mnx > F->W || mxy < 0 || mny > F->H) return;
      rasterTri(zb, ib, zOcc, x[0], y[0], w[0], x[1], y[1], w[1], x[2], y[2], w[2], tid); return;
    }
    if (!ok[0] && !ok[1] && !ok[2]) return;
    // clip against near plane in view space
    struct CV { f32 xc, yc, z; } in[3], out[5]; int n = 0;
    V3 P[3] = {p0, p1, p2};
    for (int i = 0; i < 3; i++) { V3 r = P[i] - C->pos; in[i].xc = dot(r, C->right); in[i].yc = dot(r, C->up); in[i].z = dot(r, C->fwd); }
    for (int i = 0; i < 3; i++) {
      CV A = in[i], Bv = in[(i + 1) % 3]; bool ai = A.z >= C->znear, bi = Bv.z >= C->znear;
      if (ai) out[n++] = A;
      if (ai != bi) { f32 t = (C->znear - A.z) / (Bv.z - A.z); CV m; m.xc = A.xc + (Bv.xc - A.xc) * t; m.yc = A.yc + (Bv.yc - A.yc) * t; m.z = C->znear; out[n++] = m; }
    }
    if (n < 3) return;
    f32 sx[5], sy[5], sw[5];
    for (int i = 0; i < n; i++) { f32 inv = 1.0f / out[i].z; sx[i] = F->cx + out[i].xc * inv * F->fx; sy[i] = F->cy - out[i].yc * inv * F->fy; sw[i] = inv; }
    for (int i = 1; i + 1 < n; i++) rasterTri(zb, ib, zOcc, sx[0], sy[0], sw[0], sx[i], sy[i], sw[i], sx[i + 1], sy[i + 1], sw[i + 1], tid);
  }
};

// frustum culling: bounding box vs. camera pyramid (conservative, using view-space AABB corners)
static bool objVisible(const Camera& c, V3 bmin, V3 bmax, f32 tanX, f32 tanY) {
  int outL = 0, outR = 0, outT = 0, outB = 0, outN = 0;
  for (int i = 0; i < 8; i++) {
    V3 p = v3((i & 1) ? bmax.x : bmin.x, (i & 2) ? bmax.y : bmin.y, (i & 4) ? bmax.z : bmin.z);
    V3 r = p - c.pos; f32 z = dot(r, c.fwd), x = dot(r, c.right), y = dot(r, c.up);
    if (z < c.znear) { outN++; continue; }
    if (x > z * tanX) outR++;
    if (x < -z * tanX) outL++;
    if (y > z * tanY) outT++;
    if (y < -z * tanY) outB++;
  }
  if (outN == 8 || outL == 8 || outR == 8 || outT == 8 || outB == 8) return false;
  return true;
}
