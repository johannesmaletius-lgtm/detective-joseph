// The carriage shell: floor, carpet, wainscot, windows, pilasters, arched ceiling, end doors.
#pragma once
#include "meshgen.h"

#define HW 1.45f        // interior half width
#ifdef SCENE_W24
#define ZEND 4.7f       // interior half length (conductor's compartment, 9.4 m)
#define NBAY 3
#define PITCH 2.6f
#else
#define ZEND 8.0f       // interior half length
#define NBAY 6
#define PITCH 2.4f
#endif
#define SPRING 2.30f    // wall top / ceiling springline
#define APEX 2.88f      // ceiling apex
#define WIN_HW 0.65f    // window half width
#define WIN_Y0 0.90f
#define WIN_Y1 1.92f
#define WIN_X 0.075f    // glass depth behind wall plane

#define BAYC (((f32)NBAY - 1.0f) * 0.5f)    // index of the middle bay
static inline f32 bayZ(int i) { return ((f32)i - BAYC) * PITCH; }

// floor-plan colliders for free walking (xz boxes): furniture builders register them
struct Col { f32 x0, z0, x1, z1; };
static Col g_cols[160]; static int g_ncols = 0;
static void addCol(f32 x0, f32 z0, f32 x1, f32 z1) { if (g_ncols < 160) g_cols[g_ncols++] = {min_(x0, x1), min_(z0, z1), max_(x0, x1), max_(z0, z1)}; }
static bool colBlocked(f32 x, f32 z, f32 r) { for (int i = 0; i < g_ncols; i++) if (x > g_cols[i].x0 - r && x < g_cols[i].x1 + r && z > g_cols[i].z0 - r && z < g_cols[i].z1 + r) return true; return false; }
static inline f32 archR() { return (HW * HW + (APEX - SPRING) * (APEX - SPRING)) / (2 * (APEX - SPRING)); }
static inline f32 archCY() { return APEX - archR(); }
static inline f32 archTheta() { return fasin(HW / archR()); }
static inline f32 archY(f32 x) { f32 R = archR(); return archCY() + sqrt_(max_(0.f, R * R - x * x)); }

static void buildBaseboards(Bld& B) {
  // skirting & wainscot cap along both walls (sweeps along z)
  for (int s = -1; s <= 1; s += 2) {
    f32 x = s * HW; V3 side = v3(-(f32)s, 0, 0), up = v3(0, 1, 0);
    B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, 0);
    V2 skirt[] = {v2(0, 0), v2(0.028f, 0), v2(0.028f, 0.09f), v2(0.020f, 0.105f), v2(0.014f, 0.115f), v2(0.0f, 0.12f)};
    B.sweepLine(skirt, 6, false, v3(x, 0, -ZEND), v3(x, 0, ZEND), side, up);
    B.end();
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    // chair rail / wainscot cap at y=0.90 (under window sill line)
    V2 cap[] = {v2(0, 0.0f), v2(0.050f, 0.0f), v2(0.050f, 0.012f), v2(0.040f, 0.022f), v2(0.036f, 0.034f), v2(0.020f, 0.040f), v2(0.0f, 0.040f)};
    B.sweepLine(cap, 7, false, v3(x, 0.84f, -ZEND), v3(x, 0.84f, ZEND), side, up);
    B.end();
    B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
    V2 inl[] = {v2(0, 0), v2(0.054f, 0), v2(0.054f, 0.004f), v2(0, 0.004f)};
    B.sweepLine(inl, 4, true, v3(x, 0.838f, -ZEND), v3(x, 0.838f, ZEND), side, up);
    B.end();
    // cornice at springline
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    V2 cor[] = {v2(0, -0.10f), v2(0.020f, -0.10f), v2(0.020f, -0.07f), v2(0.045f, -0.05f), v2(0.050f, -0.02f), v2(0.075f, 0.0f), v2(0.085f, 0.03f), v2(0.0f, 0.03f)};
    B.sweepLine(cor, 8, false, v3(x, SPRING, -ZEND), v3(x, SPRING, ZEND), side, up);
    B.end();
    B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
    V2 cg[] = {v2(0.0f, 0), v2(0.030f, 0), v2(0.030f, 0.006f), v2(0.0f, 0.006f)};
    B.sweepLine(cg, 4, true, v3(x, SPRING - 0.12f, -ZEND), v3(x, SPRING - 0.12f, ZEND), side, up);
    B.end();
  }
}

static void buildFloor(Bld& B) {
  B.mat = MAT_PARQUET; B.begin(AN_NONE, 0);
  B.plane(v3(-HW, 0, -ZEND), v3(2 * HW, 0, 0), v3(0, 0, 2 * ZEND), 24, 128, v3(0, 1, 0));
  B.end();
  // carpet runner with slightly raised rounded edge
  B.mat = MAT_CARPET; B.begin(AN_NONE, 0);
  f32 cw = 0.55f; f32 zlo = -ZEND + 0.05f, zhi = ZEND - 0.05f;
  B.plane(v3(-cw, 0.011f, zlo), v3(2 * cw, 0, 0), v3(0, 0, zhi - zlo), 28, 200, v3(0, 1, 0));
  // side skirts
  for (int s = -1; s <= 1; s += 2) {
    B.plane(v3(s * cw, 0.0f, zlo), v3(0, 0.011f, 0), v3(0, 0, zhi - zlo), 1, 100, v3((f32)s, 0, 0));
  }
  B.end();
  // brass carpet end bars
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0, 0.016f, zlo); B.rod(v3(-cw, 0, 0), v3(cw, 0, 0), 0.008f, 8); B.pop();
  B.push(); B.T(0, 0.016f, zhi); B.rod(v3(-cw, 0, 0), v3(cw, 0, 0), 0.008f, 8); B.pop();
  B.end();
}

static void buildCeiling(Bld& B) {
  f32 R = archR(), cy = archCY(), th = archTheta();
  B.mat = MAT_CEILING; B.begin(AN_NONE, 0);
  B.surf(36, 200, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 a = (u * 2 - 1) * th; f32 z = -ZEND + v * 2 * ZEND;
    p = v3(R * fsin(a), cy + R * fcos(a), z); uv = v2(z, a * R);
  }, 1.0f);
  B.end();
  // transverse ribs at pilaster boundaries + gold beading
  for (int i = 0; i <= NBAY; i++) {
    f32 z = (i == 0 ? -ZEND + 0.06f : (i == NBAY ? ZEND - 0.06f : bayZ(0) - PITCH * 0.5f + PITCH * i));
    f32 w = (i == 0 || i == NBAY) ? 0.10f : 0.12f, d = 0.05f;
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    for (int side = 0; side < 3; side++) {
      B.surf(36, 1, false, [&](f32 u, f32 v, V3& p, V2& uv) {
        f32 a = (u * 2 - 1) * th;
        f32 r0 = R - d, r1 = R;
        V3 dirv = v3(fsin(a), fcos(a), 0);
        if (side == 0) { p = v3(0, cy, z - w * 0.5f + v * w) + dirv * r0; }
        else if (side == 1) { p = v3(0, cy, z - w * 0.5f) + dirv * (r0 + v * d); }
        else { p = v3(0, cy, z + w * 0.5f) + dirv * (r1 - v * d); }
        uv = v2(a * R, v * w);
      }, side == 0 ? 1.0f : (side == 1 ? -1.0f : 1.0f));
    }
    B.end();
    B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
    B.surf(36, 1, false, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 a = (u * 2 - 1) * th; V3 dirv = v3(fsin(a), fcos(a), 0);
      p = v3(0, cy, z - 0.008f + v * 0.016f) + dirv * (R - d - 0.003f); uv = v2(a * R, v * 0.016f);
    });
    B.end();
  }
  // gold centre band along ceiling apex
  B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
  for (int e = -1; e <= 1; e += 2) {
    B.surf(1, 100, false, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 a = (f32)e * 0.30f + (u - 0.5f) * 0.012f; f32 z = -ZEND + 0.2f + v * (2 * ZEND - 0.4f);
      p = v3(R * fsin(a), cy + R * fcos(a) - 0.002f, z); uv = v2(z, u);
    }, 1.0f);
  }
  B.end();
}

// A mahogany/silk pilaster panel on a side wall, z0..z1, y0..y1 (wall at x = s*HW)
static void buildPilaster(Bld& B, int s, f32 z0, f32 z1, f32 y0, f32 y1, bool mirror) {
  f32 x = s * HW; f32 zc = (z0 + z1) * 0.5f, zw = z1 - z0;
  V3 in = v3(-(f32)s, 0, 0);
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.plane(v3(x, y0, z0), v3(0, 0, zw), v3(0, y1 - y0, 0), 6, 10, in);
  B.end();
  // frame stiles
  B.begin(AN_NONE, 0);
  for (int e = 0; e < 2; e++) {
    f32 zz = e ? z1 - 0.035f : z0 + 0.035f;
    B.push(); B.T(x + in.x * 0.02f, (y0 + y1) * 0.5f, zz); B.rbox(v3(0.02f, (y1 - y0) * 0.5f, 0.035f), 0.01f, 2, 0.3f); B.pop();
  }
  B.end();
  // inset panel (silk or mirror)
  f32 pw = zw - 0.20f, ph = (y1 - y0) - 0.40f;
  B.mat = mirror ? MAT_MIRROR : MAT_WALL; B.begin(AN_NONE, 0);
  B.plane(v3(x + in.x * 0.026f, y0 + 0.20f, zc - pw * 0.5f), v3(0, 0, pw), v3(0, ph, 0), 8, 12, in);
  B.end();
  // moulding frame around the inset
  B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
  f32 t = 0.012f;
  B.push(); B.T(x + in.x * 0.03f, y0 + 0.20f, zc); B.rbox(v3(0.006f, t, pw * 0.5f + t), 0.004f, 1, 0.5f); B.pop();
  B.push(); B.T(x + in.x * 0.03f, y0 + 0.20f + ph, zc); B.rbox(v3(0.006f, t, pw * 0.5f + t), 0.004f, 1, 0.5f); B.pop();
  for (int e = 0; e < 2; e++) {
    B.push(); B.T(x + in.x * 0.03f, y0 + 0.20f + ph * 0.5f, zc + (e ? 1 : -1) * (pw * 0.5f + t * 0.0f)); B.rbox(v3(0.006f, ph * 0.5f, t), 0.004f, 1, 0.5f); B.pop();
  }
  B.end();
}

static void buildWindow(Bld& B, int s, f32 zc) {
  f32 x = s * HW; V3 in = v3(-(f32)s, 0, 0); f32 d = WIN_X + 0.04f;
  // reveals (sill, head, jambs) as slightly bevelled boxes
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.push(); B.T(x - in.x * d * 0.5f + in.x * 0.015f, WIN_Y0 - 0.03f, zc); B.rbox(v3(d * 0.5f + 0.02f, 0.03f, WIN_HW + 0.07f), 0.012f, 2, 0.3f); B.pop();   // sill
  B.push(); B.T(x - in.x * d * 0.5f, WIN_Y1 + 0.04f, zc); B.rbox(v3(d * 0.5f, 0.04f, WIN_HW + 0.07f), 0.01f, 2, 0.3f); B.pop();                            // head
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(x - in.x * d * 0.5f, (WIN_Y0 + WIN_Y1) * 0.5f, zc + e * (WIN_HW + 0.035f)); B.rbox(v3(d * 0.5f, (WIN_Y1 - WIN_Y0) * 0.5f + 0.01f, 0.035f), 0.01f, 2, 0.3f); B.pop(); }
  B.end();
  // brass window frame lining, glazing bars
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 gx = x - in.x * WIN_X;
  B.push(); B.T(gx + in.x * 0.012f, WIN_Y0 + 0.008f, zc); B.rbox(v3(0.014f, 0.008f, WIN_HW), 0.005f, 1, 0.5f); B.pop();
  B.push(); B.T(gx + in.x * 0.012f, WIN_Y1 - 0.008f, zc); B.rbox(v3(0.014f, 0.008f, WIN_HW), 0.005f, 1, 0.5f); B.pop();
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(gx + in.x * 0.012f, (WIN_Y0 + WIN_Y1) * 0.5f, zc + e * (WIN_HW - 0.008f)); B.rbox(v3(0.014f, (WIN_Y1 - WIN_Y0) * 0.5f, 0.008f), 0.005f, 1, 0.5f); B.pop(); }
  // latch & little brass pull handle on the lower rail
  B.push(); B.T(gx + in.x * 0.03f, WIN_Y0 + 0.07f, zc); B.rod(v3(0, 0, -0.05f), v3(0, 0, 0.05f), 0.006f, 6); B.pop();
  B.end();
  // the glass (portal to the outside)
  B.mat = MAT_WINDOW; B.begin(AN_NONE, OF_NOSHADOW);
  B.plane(v3(gx, WIN_Y0, zc - WIN_HW), v3(0, 0, 2 * WIN_HW), v3(0, WIN_Y1 - WIN_Y0, 0), 8, 8, in);
  B.end();
  // transom: stained-glass fanlight above window
  B.mat = MAT_STAINED; B.begin(AN_NONE, OF_NOSHADOW);
  f32 ty0 = WIN_Y1 + 0.09f, ty1 = SPRING - 0.13f;
  B.plane(v3(gx, ty0, zc - WIN_HW - 0.05f), v3(0, 0, 2 * WIN_HW + 0.1f), v3(0, ty1 - ty0, 0), 12, 4, in);
  B.end();
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.push(); B.T(x + in.x * 0.015f - in.x * d * 0.4f, (WIN_Y1 + 0.08f + ty0) * 0.5f - 0.0f, zc); B.rbox(v3(d * 0.4f, 0.025f, WIN_HW + 0.1f), 0.008f, 2, 0.3f); B.pop();
  B.push(); B.T(x - in.x * d * 0.4f, ty1 + 0.015f, zc); B.rbox(v3(d * 0.4f, 0.02f, WIN_HW + 0.1f), 0.008f, 2, 0.3f); B.pop();
  B.end();
  // wall pieces above the window beside the transom are in pilaster zones; wall under window = wainscot (built separately)
}

// lower wall: wainscot with raised panels, full length
static void buildWainscot(Bld& B) {
  for (int s = -1; s <= 1; s += 2) {
    f32 x = s * HW; V3 in = v3(-(f32)s, 0, 0);
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    B.plane(v3(x, 0.0f, -ZEND), v3(0, 0, 2 * ZEND), v3(0, WIN_Y0 - 0.0f, 0), 64, 6, in);
    B.end();
    // raised panels under each window and pilaster
    B.begin(AN_NONE, 0);
    for (int i = 0; i < NBAY; i++) {
      f32 zc = bayZ(i);
      B.push(); B.T(x + in.x * 0.014f, 0.46f, zc); B.rbox(v3(0.014f, 0.29f, 0.78f), 0.012f, 2, 0.2f); B.pop();
    }
    B.end();
    B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
    for (int i = 0; i < NBAY; i++) {
      f32 zc = bayZ(i);
      for (int e = -1; e <= 1; e += 2) {
        B.push(); B.T(x + in.x * 0.030f, 0.46f, zc + e * 0.745f); B.rbox(v3(0.003f, 0.25f, 0.006f), 0.002f, 1, 0.5f); B.pop();
      }
      B.push(); B.T(x + in.x * 0.030f, 0.46f + 0.25f, zc); B.rbox(v3(0.003f, 0.006f, 0.745f), 0.002f, 1, 0.5f); B.pop();
      B.push(); B.T(x + in.x * 0.030f, 0.46f - 0.25f, zc); B.rbox(v3(0.003f, 0.006f, 0.745f), 0.002f, 1, 0.5f); B.pop();
    }
    B.end();
    // between panels (pilaster zone, lower)
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    for (int i = 0; i <= NBAY; i++) {
      f32 zb = (i == 0 ? -ZEND : (i == NBAY ? ZEND : bayZ(0) - PITCH * 0.5f + PITCH * i));
      f32 zl = i == 0 ? -ZEND + 0.05f : zb - 0.12f, zr = i == NBAY ? ZEND - 0.05f : zb + 0.12f;
      B.push(); B.T(x + in.x * 0.012f, 0.46f, (zl + zr) * 0.5f); B.rbox(v3(0.012f, 0.31f, (zr - zl) * 0.5f), 0.008f, 2, 0.2f); B.pop();
    }
    B.end();
  }
}

static void buildWalls(Bld& B) {
  for (int s = -1; s <= 1; s += 2) {
    // pilaster zones between windows (silk panel + frame); first/last are short end zones
    for (int i = 0; i <= NBAY; i++) {
      f32 zb = (i == 0 ? -ZEND : (i == NBAY ? ZEND : bayZ(0) - PITCH * 0.5f + PITCH * i));
      f32 zl = (i == 0) ? -ZEND : zb - (PITCH - 2 * WIN_HW) * 0.5f - 0.0f;
      f32 zr = (i == NBAY) ? ZEND : zb + (PITCH - 2 * WIN_HW) * 0.5f;
      if (i == 0) zr = bayZ(0) - WIN_HW - 0.07f; else if (i == NBAY) zl = bayZ(NBAY - 1) + WIN_HW + 0.07f;
      else { zl = bayZ(i - 1) + WIN_HW + 0.07f; zr = bayZ(i) - WIN_HW - 0.07f; }
#ifdef SCENE_W24
      bool mir = false;
#else
      bool mir = (i == 2 || i == 4);
#endif
      buildPilaster(B, s, zl, zr, WIN_Y0, SPRING, mir && ((i + s) & 1));
    }
    // wall strip between window head and cornice that sits above the transom/at window bays is the transom itself
    // fill: above window bays between head and cornice (hidden behind transom) - back plane
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    for (int i = 0; i < NBAY; i++) {
      f32 zc = bayZ(i);
      B.plane(v3(s * HW, WIN_Y1 + 0.0f, zc - WIN_HW - 0.07f), v3(0, 0, 2 * WIN_HW + 0.14f), v3(0, SPRING - WIN_Y1, 0), 2, 2, v3(-(f32)s, 0, 0));
    }
    B.end();
  }
}

static void buildEndWall(Bld& B, int e, bool leaves = true) {
  // e = -1 (rear, z=-ZEND) or +1 (front)
  f32 z = e * ZEND; V3 n = v3(0, 0, -(f32)e);
  f32 dw = 0.62f, dh = 2.12f;
  // wall pieces: left, right, above door, built as grid following the ceiling arch at the top
  B.mat = MAT_WALL; B.begin(AN_NONE, 0);
  auto piece = [&](f32 x0, f32 x1, f32 y0, bool topArch, f32 yTopFixed) {
    B.surf(10, 14, false, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 x = lerp(x0, x1, u); f32 yt = topArch ? archY(x) + 0.0f : yTopFixed;
      f32 y = lerp(y0, yt, v); p = v3(x, y, z); uv = v2(x, y);
    }, (e > 0 ? -1.0f : 1.0f));
  };
  piece(-HW, -dw, 0, true, 0);
  piece(dw, HW, 0, true, 0);
  piece(-dw, dw, dh, true, 0);
  B.end();
  // door frame
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  for (int s2 = -1; s2 <= 1; s2 += 2) { B.push(); B.T(s2 * (dw + 0.04f), dh * 0.5f, z + n.z * 0.03f); B.rbox(v3(0.05f, dh * 0.5f + 0.02f, 0.035f), 0.012f, 2, 0.3f); B.pop(); }
  B.push(); B.T(0, dh + 0.04f, z + n.z * 0.03f); B.rbox(v3(dw + 0.09f, 0.055f, 0.035f), 0.012f, 2, 0.3f); B.pop();
  B.end();
  // door leaves: mahogany lower panel + stained-glass upper
  for (int l = -1; l <= 1 && leaves; l += 2) {
    f32 cx = l * dw * 0.5f;
    B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
    B.push(); B.T(cx, 0.45f, z + n.z * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.45f, 0.022f), 0.01f, 2, 0.15f); B.pop();
    B.push(); B.T(cx, 1.2f + 0.0f, z + n.z * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.02f, 0.022f), 0.008f, 1, 0.3f); B.pop();
    B.push(); B.T(cx, dh - 0.03f, z + n.z * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.03f, 0.022f), 0.008f, 1, 0.3f); B.pop();
    for (int sd = -1; sd <= 1; sd += 2) { B.push(); B.T(cx + sd * (dw * 0.5f - 0.035f), 1.65f, z + n.z * 0.02f); B.rbox(v3(0.03f, 0.45f, 0.022f), 0.008f, 1, 0.3f); B.pop(); }
    B.end();
    B.mat = MAT_STAINED; B.begin(AN_NONE, OF_NOSHADOW);
    B.plane(v3(cx - (dw * 0.5f - 0.065f), 1.22f, z + n.z * 0.024f), v3(dw - 0.13f, 0, 0), v3(0, dh - 1.22f - 0.06f, 0), 6, 8, n);
    B.end();
    B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
    // push plate + handle
    B.push(); B.T(cx - l * (dw * 0.5f - 0.07f) * -1.0f * 0.0f + (-(f32)l) * (dw * 0.5f - 0.08f) * -1.0f * 0.0f, 1.0f, z + n.z * 0.05f);
    B.T(-(f32)l * (dw * 0.5f - 0.07f) * -1.0f + 0.0f, 0, 0);
    B.rod(v3(0, -0.07f, 0), v3(0, 0.07f, 0), 0.008f, 8); B.pop();
    B.end();
  }
  // brass kick plate
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0, 0.11f, z + n.z * 0.046f); B.rbox(v3(dw - 0.01f, 0.1f, 0.003f), 0.002f, 1, 0.5f); B.pop();
  B.end();
}

static void buildShell(Bld& B) {
  buildFloor(B);
  buildBaseboards(B);
  buildCeiling(B);
  buildWainscot(B);
  buildWalls(B);
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) buildWindow(B, s, bayZ(i));
  buildEndWall(B, -1);
  buildEndWall(B, 1);
}
