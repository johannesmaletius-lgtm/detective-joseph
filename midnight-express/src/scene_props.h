// Table dressing & storytelling props. All in the table-local frame (lx from wall, lz across, y absolute).
#pragma once
#include "scene_furn.h"

static Vec<V3> g_steam;   // world-space steam emitters (teacups, teapots)

static void propPlate(Bld& B, f32 lx, f32 lz, f32 R, int mat) {
  f32 k = R / 0.131f;
  f32 rr[] = {0.0f, 0.065f, 0.068f, 0.075f, 0.078f, 0.11f, 0.128f, 0.131f, 0.128f, 0.118f, 0.098f, 0.07f, 0.0f};
  f32 yy[] = {0.0020f, 0.0020f, 0.0f, 0.0f, 0.0035f, 0.0065f, 0.0130f, 0.0155f, 0.0165f, 0.0145f, 0.0100f, 0.0072f, 0.0070f};
  for (int i = 0; i < 13; i++) { rr[i] *= k; yy[i] *= (0.6f + 0.4f * k); }
  B.mat = (u8)mat; B.begin(AN_NONE, OF_MOON_OCC | OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 13, 28, 1.0f, false, 8); B.pop();
  B.end();
}

static void propCutlery(Bld& B, f32 lx, f32 lz, f32 ang, int kind) {
  B.mat = MAT_SILVER; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.003f, lz); B.RY(ang);
  if (kind == 0) {          // knife
    B.push(); B.T(0, 0, -0.045f); B.rbox(v3(0.0062f, 0.0028f, 0.052f), 0.0022f, 1, 0.05f); B.pop();
    B.push(); B.T(0, -0.0008f, 0.058f); B.rbox(v3(0.0070f, 0.0012f, 0.050f), 0.0008f, 1, 0.05f); B.pop();
  } else if (kind == 1) {   // fork
    B.push(); B.T(0, 0, -0.050f); B.rbox(v3(0.0042f, 0.0020f, 0.050f), 0.0015f, 1, 0.05f); B.pop();
    B.push(); B.T(0, -0.0005f, 0.018f); B.rbox(v3(0.0085f, 0.0010f, 0.014f), 0.0007f, 1, 0.05f); B.pop();
    for (int i = -2; i <= 1; i++) { B.push(); B.T((i + 0.5f) * 0.0044f, -0.0005f, 0.052f); B.rbox(v3(0.0011f, 0.0010f, 0.022f), 0.0007f, 1, 0.05f); B.pop(); }
  } else {                  // spoon
    B.push(); B.T(0, 0, -0.045f); B.rbox(v3(0.0045f, 0.0019f, 0.052f), 0.0015f, 1, 0.05f); B.pop();
    B.push(); B.T(0, 0.0f, 0.040f);
    B.surf(10, 5, true, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 a = u * TAU_F, rr = v; p = v3(0.0105f * rr * fcos(a), -0.0075f * (1 - rr * rr) + 0.004f, 0.0155f * rr * fsin(a)); uv = v2(u, v);
    }, -1.0f);
    B.pop();
  }
  B.pop(); B.end();
}

static void propWineGlass(Bld& B, f32 lx, f32 lz, f32 scale, bool wine, f32 fill) {
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW | OF_SMALL);
  f32 rr[] = {0.0f, 0.030f, 0.032f, 0.015f, 0.0045f, 0.0042f, 0.0055f, 0.016f, 0.030f, 0.037f, 0.036f, 0.030f, 0.0285f};
  f32 yy[] = {0.0f, 0.0f, 0.0035f, 0.008f, 0.016f, 0.072f, 0.084f, 0.100f, 0.115f, 0.140f, 0.165f, 0.185f, 0.19f};
  for (int i = 0; i < 13; i++) { rr[i] *= scale; yy[i] *= scale; }
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 13, 22); B.pop(); B.end();
  if (fill > 0) {
    B.mat = wine ? MAT_WINE : MAT_TEA; B.begin(AN_NONE, OF_NOSHADOW | OF_SMALL);
    f32 fr = 0.0356f * scale; (void)fr;
    B.push(); B.T(lx, TABLE_Y + 0.001f + (0.10f + fill * 0.05f) * scale, lz);
    B.disc(0.031f * scale + fill * 0.007f * scale, 0, true, 20); B.pop(); B.end();
  }
}
static void propTumbler(Bld& B, f32 lx, f32 lz, f32 fill) {
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW | OF_SMALL);
  f32 rr[] = {0.0f, 0.026f, 0.030f, 0.033f, 0.034f}; f32 yy[] = {0.0f, 0.0f, 0.004f, 0.05f, 0.09f};
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 5, 20); B.pop(); B.end();
  if (fill > 0) { B.mat = MAT_TEA; B.begin(AN_NONE, OF_NOSHADOW | OF_SMALL); B.push(); B.T(lx, TABLE_Y + 0.001f + 0.02f + fill * 0.04f, lz); B.disc(0.032f, 0, true, 18); B.pop(); B.end(); }
}

static void propNapkin(Bld& B, f32 lx, f32 lz, f32 ang, f32 y) {
  B.mat = MAT_NAPKIN; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(lx, y, lz); B.RY(ang);
  B.rboxF(v3(0.055f, 0.007f, 0.040f), 0.006f, 2, 0.02f, 1.0f, [&](V3& p, V3& n) {
    p.y += 0.004f * fsin(p.x * 80.0f) * (n.y > 0 ? 1.f : 0.f); p.y += 0.003f * (1 - sqr(p.z / 0.045f)) * (n.y > 0 ? 1.f : 0.f);
  });
  B.pop(); B.end();
}

static void propCup(Bld& B, f32 lx, f32 lz, f32 ang, bool tea, int id) {
  // saucer
  propPlate(B, lx, lz, 0.075f, MAT_PORCELAIN);
  B.mat = MAT_PORCELAIN; B.begin(AN_NONE, OF_MOON_OCC | OF_SMALL);
  f32 rr[] = {0.0f, 0.025f, 0.030f, 0.040f, 0.047f, 0.050f, 0.0495f, 0.0475f, 0.044f, 0.040f, 0.030f, 0.0f};
  f32 yy[] = {0.0f, 0.0f, 0.004f, 0.016f, 0.030f, 0.046f, 0.0475f, 0.0465f, 0.044f, 0.030f, 0.012f, 0.0085f};
  B.push(); B.T(lx, TABLE_Y + 0.011f, lz); B.RY(ang);
  B.lathe(rr, yy, 0, 12, 24, 1.0f, false, 6);
  V3 hp[5] = {v3(0.047f, 0.036f, 0), v3(0.066f, 0.041f, 0), v3(0.072f, 0.027f, 0), v3(0.060f, 0.013f, 0), v3(0.041f, 0.013f, 0)};
  f32 hr[5] = {0.0042f, 0.0040f, 0.0038f, 0.0040f, 0.0042f}; B.tube(hp, hr, 5, 6, true);
  B.pop(); B.end();
  if (tea) {
    B.mat = MAT_TEA; B.begin(AN_NONE, OF_NOSHADOW | OF_SMALL);
    B.push(); B.T(lx, TABLE_Y + 0.011f + 0.036f, lz); B.disc(0.0425f, 0, true, 20); B.pop(); B.end();
    g_steam.push(B.P(v3(lx, TABLE_Y + 0.011f + 0.04f, lz)));
  }
  (void)id;
}

static void propTeapot(Bld& B, f32 lx, f32 lz, f32 ang) {
  B.mat = MAT_PORCELAIN; B.begin(AN_NONE, OF_MOON_OCC | OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.RY(ang);
  f32 rr[] = {0.0f, 0.040f, 0.060f, 0.075f, 0.079f, 0.071f, 0.052f, 0.034f, 0.030f, 0.033f, 0.030f, 0.020f, 0.0f};
  f32 yy[] = {0.0f, 0.0f, 0.010f, 0.032f, 0.060f, 0.085f, 0.102f, 0.110f, 0.116f, 0.119f, 0.124f, 0.132f, 0.135f};
  B.lathe(rr, yy, 0, 13, 28, 1.0f, false, 9);
  V3 sp[6] = {v3(0.062f, 0.030f, 0), v3(0.090f, 0.050f, 0), v3(0.112f, 0.085f, 0), v3(0.125f, 0.105f, 0), v3(0.128f, 0.112f, 0), v3(0.133f, 0.116f, 0)};
  f32 sr[6] = {0.016f, 0.012f, 0.0085f, 0.0065f, 0.006f, 0.0055f}; B.tube(sp, sr, 6, 8, true);
  V3 hp[7] = {v3(-0.070f, 0.100f, 0), v3(-0.098f, 0.112f, 0), v3(-0.112f, 0.090f, 0), v3(-0.108f, 0.060f, 0), v3(-0.090f, 0.040f, 0), v3(-0.074f, 0.034f, 0), v3(-0.068f, 0.034f, 0)};
  f32 hr[7] = {0.0075f, 0.0075f, 0.0075f, 0.0075f, 0.0075f, 0.0075f, 0.0075f}; B.tube(hp, hr, 7, 8, true);
  B.pop(); B.end();
  B.mat = MAT_GOLD; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.001f + 0.135f, lz); B.sphere(0.012f, 10, 5); B.pop(); B.end();
  g_steam.push(B.P(v3(lx + fcos(ang) * 0.134f * 0.0f, TABLE_Y + 0.001f + 0.12f, lz)) + v3(0, 0.005f, 0));
}

static void propVase(Bld& B, f32 lx, f32 lz, Rng& r) {
  B.mat = MAT_PORCELAIN; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  f32 rr[] = {0.0f, 0.030f, 0.036f, 0.030f, 0.020f, 0.017f, 0.020f, 0.028f, 0.026f, 0.020f, 0.0f}; f32 yy[] = {0.0f, 0.0f, 0.014f, 0.040f, 0.062f, 0.085f, 0.100f, 0.112f, 0.116f, 0.108f, 0.100f};
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 11, 20, 1.0f, false, 7); B.pop(); B.end();
  // winter sprig: dark leaves & red berries
  B.mat = MAT_LEAF; B.begin(AN_NONE, OF_SMALL | OF_DOUBLE);
  int nl = 9;
  for (int i = 0; i < nl; i++) {
    f32 a = r.f() * TAU_F, tilt = r.range(0.25f, 0.9f); f32 L = r.range(0.07f, 0.13f);
    B.push(); B.T(lx, TABLE_Y + 0.098f, lz); B.RY(a); B.RZ(tilt);
    V3 pp[3] = {v3(0, 0, 0), v3(0, L * 0.5f, 0), v3(0, L, 0)}; f32 rd[3] = {0.0013f, 0.0011f, 0.0008f}; B.tube(pp, rd, 3, 4, false);
    for (int k = 0; k < 4; k++) {
      f32 y = L * (0.35f + 0.18f * k); f32 s2 = (k & 1) ? 1.f : -1.f; f32 sz = 0.018f - 0.002f * k;
      B.surf(3, 2, false, [&](f32 u, f32 v, V3& p, V2& uv) { f32 w = sz * (0.5f - fabs_(u - 0.5f)) * 2 * (1 - v * 0.2f); p = v3(s2 * (0.003f + v * sz * 1.3f), y + v * sz * 0.8f, (u - 0.5f) * w * 1.2f); uv = v2(u, v); }, 1.0f);
    }
    B.pop();
  }
  B.end();
  B.mat = MAT_BERRY; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 5; i++) { f32 a = r.f() * TAU_F; f32 R = r.range(0.012f, 0.04f); B.push(); B.T(lx + fcos(a) * R, TABLE_Y + 0.118f + r.range(0.0f, 0.05f), lz + fsin(a) * R); B.sphere(0.0058f, 7, 4); B.pop(); }
  B.end();
}

static void propSaltPepper(Bld& B, f32 lx, f32 lz) {
  B.mat = MAT_SILVER; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 2; i++) {
    f32 rr[] = {0.0f, 0.014f, 0.015f, 0.011f, 0.010f, 0.012f, 0.008f, 0.0f}; f32 yy[] = {0.0f, 0.0f, 0.004f, 0.028f, 0.040f, 0.048f, 0.054f, 0.056f};
    B.push(); B.T(lx + i * 0.04f, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 8, 12); B.pop();
  }
  B.end();
}

static void propBook(Bld& B, f32 lx, f32 lz, f32 ang) {
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.RY(ang);
  const f32 pw = 0.095f, ph = 0.135f;
  B.mat = MAT_BOOK; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(e * (pw + 0.004f), 0.003f, 0); B.rbox(v3(pw + 0.006f, 0.0025f, ph + 0.006f), 0.0015f, 1, 0.1f); B.pop(); }
  B.push(); B.T(0, 0.0035f, 0); B.rbox(v3(0.006f, 0.0025f, ph + 0.006f), 0.0015f, 1, 0.1f); B.pop();
  B.end();
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  for (int e = -1; e <= 1; e += 2) {
    // page surface: bowed up to gutter
    B.surf(14, 6, false, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 x = (u * pw) * e; f32 h = 0.0085f + 0.020f * fpow(1 - u, 2.2f) + 0.002f * fsin(v * 6.28f * 1.5f) * u;
      p = v3(x + e * 0.002f, 0.006f + h * 0.5f, (v * 2 - 1) * ph);
      uv = v2((e > 0 ? 0.5f : 0.0f) + (e > 0 ? u : 1 - u) * 0.5f, v);
    }, e > 0 ? 1.0f : -1.0f);
    // page block sides (edge)
    B.push(); B.T(e * (pw * 0.5f), 0.006f + 0.003f, 0); B.rbox(v3(pw * 0.5f - 0.001f, 0.0030f, ph - 0.002f), 0.001f, 1, 0.1f); B.pop();
  }
  B.end();
  B.pop();
}

static void propLetter(Bld& B, f32 lx, f32 lz, f32 ang, bool sealed) {
  B.push(); B.T(lx, TABLE_Y + 0.0015f, lz); B.RY(ang);
  B.mat = sealed ? MAT_PAPER : MAT_LETTER; B.begin(AN_NONE, OF_SMALL);
  B.surf(8, 10, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 w = sealed ? 0.075f : 0.085f, l = sealed ? 0.050f : 0.120f;
    p = v3((u - 0.5f) * w, 0.0006f + 0.0026f * fsin(v * 3.1f) * (u > 0.8f ? 1.f : 0.3f), (v - 0.5f) * l); uv = v2(u, v);
  }, -1.0f);
  B.end();
  if (sealed) { B.mat = MAT_SEAL; B.begin(AN_NONE, OF_SMALL); B.push(); B.T(0, 0.0015f, 0.0f); B.cyl(0.0085f, 0, 0.0022f, 12, true); B.pop(); B.end(); }
  B.pop();
}

static void propWatch(Bld& B, f32 lx, f32 lz, f32 ang) {
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.RY(ang);
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  f32 rr[] = {0.0f, 0.020f, 0.0255f, 0.027f, 0.0265f, 0.024f}; f32 yy[] = {0.0f, 0.0f, 0.002f, 0.007f, 0.011f, 0.0125f};
  B.push(); B.T(0, 0.0f, 0); B.lathe(rr, yy, 0, 6, 28); B.pop();
  B.push(); B.T(0, 0.006f, -0.030f); B.sphere(0.0065f, 10, 5); B.pop();
  V3 pp[8]; f32 rd[8];
  for (int i = 0; i < 8; i++) { f32 a = i * 0.9f; pp[i] = v3(0.020f * fcos(a) * 1.7f + 0.01f * i, 0.002f + 0.001f * (i & 1), -0.05f - 0.025f * fsin(a * 0.7f) + 0.01f * i); rd[i] = 0.0016f; }
  B.tube(pp, rd, 8, 4, false);
  B.end();
  B.mat = MAT_WATCH; B.begin(AN_WATCH, OF_SMALL);
  B.push(); B.T(0, 0.0105f, 0); B.disc(0.0235f, 0.0f, true, 28); B.pop();
  B.end();
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_SMALL | OF_NOSHADOW | OF_DOUBLE);
  f32 gr[] = {0.0245f, 0.021f, 0.0f}; f32 gy[] = {0.0112f, 0.0140f, 0.0152f};
  B.push(); B.lathe(gr, gy, 0, 3, 24); B.pop();
  B.end();
  B.pop();
}

static void propPawn(Bld& B, f32 h) {
  f32 rr[] = {0.0f, 0.0125f, 0.0135f, 0.0105f, 0.0065f, 0.0055f, 0.0090f, 0.0075f, 0.0060f, 0.0075f, 0.0070f, 0.0040f, 0.0f};
  f32 yy[] = {0.0f, 0.0f, 0.003f, 0.007f, 0.016f, 0.024f, 0.027f, 0.030f, 0.032f, 0.036f, 0.0405f, 0.044f, 0.045f};
  for (int i = 0; i < 13; i++) { rr[i] *= h; yy[i] *= h; }
  B.lathe(rr, yy, 0, 13, 12);
}
static void propPiece(Bld& B, int kind, f32 scale) {
  // kinds: 0 pawn 1 rook 2 bishop 3 knight 4 queen 5 king
  if (kind == 0) { propPawn(B, scale); return; }
  f32 H[6] = {1.0f, 1.15f, 1.38f, 1.30f, 1.62f, 1.80f}; f32 h = H[kind] * 0.034f * scale;
  f32 bodyTop = h - 0.004f * scale;
  f32 r2[] = {0.0f, 0.0145f * scale, 0.0155f * scale, 0.0120f * scale, 0.0075f * scale, 0.0060f * scale, 0.0064f * scale, 0.0092f * scale, 0.0105f * scale, 0.0085f * scale, 0.0f};
  f32 y2[] = {0.0f, 0.0f, 0.004f * scale, 0.009f * scale, 0.014f * scale, h * 0.52f, h * 0.72f, h * 0.86f, bodyTop, h, h + 0.001f * scale};
  if (kind == 1) { r2[8] = 0.0115f * scale; r2[9] = 0.0115f * scale; }
  B.lathe(r2, y2, 0, 11, 12);
  if (kind == 5) { B.push(); B.T(0, bodyTop + 0.012f * scale, 0); B.rbox(v3(0.0035f * scale, 0.010f * scale, 0.0035f * scale), 0.001f, 1, 0.1f); B.rbox(v3(0.009f * scale, 0.0035f * scale, 0.0035f * scale), 0.001f, 1, 0.1f); B.pop(); }
  if (kind == 3) { B.push(); B.T(0.004f * scale, bodyTop - 0.002f, 0); B.RZ(-0.5f); B.rbox(v3(0.0055f * scale, 0.0090f * scale, 0.0070f * scale), 0.0025f, 1, 0.1f); B.pop(); }
  if (kind == 4) { B.push(); B.T(0, bodyTop + 0.010f * scale, 0); B.sphere(0.0045f * scale, 8, 4); B.pop(); }
}
static void propChess(Bld& B, f32 lx, f32 lz, f32 ang, Rng& r) {
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.RY(ang);
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  B.push(); B.T(0, 0.007f, 0); B.rbox(v3(0.165f, 0.007f, 0.165f), 0.004f, 2, 0.1f); B.pop(); B.end();
  B.mat = MAT_BOARD; B.begin(AN_NONE, OF_SMALL);
  B.plane(v3(-0.140f, 0.0143f, -0.140f), v3(0.28f, 0, 0), v3(0, 0, 0.28f), 8, 8, v3(0, 1, 0), 1.0f / 0.28f);
  B.end();
  f32 sq = 0.035f;
  static const int setup[8][8] = {
    {1, 0, 0, 0, 5, 0, 0, 1}, {0, 0, 0, 0, 0, 2, 0, 0}, {0, 3, 0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0, 0, 0},
    {0, 0, 0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0, 0, 0}, {0, 0, 0, 0, 0, 0, 0, 0}, {1, 0, 0, 0, 5, 0, 3, 1}};
  (void)setup;
  for (int j = 0; j < 8; j++) for (int i = 0; i < 8; i++) {
    u32 h = hash2i(i * 17 + (int)(ang * 100), j * 31);
    bool light = (h & 7) < 3, dark = (h & 7) >= 6;
    if (!light && !dark) continue;
    int kind = (j == 0 || j == 7) ? ((h >> 4) % 6) : (((h >> 4) & 3) ? 0 : ((h >> 6) % 5 + 1));
    B.mat = light ? MAT_CHESS_L : MAT_CHESS_D; B.begin(AN_NONE, OF_SMALL);
    B.push(); B.T(-0.140f + (i + 0.5f) * sq, 0.0143f, -0.140f + (j + 0.5f) * sq); B.RY(r.range(0, 6.28f)); propPiece(B, kind, 1.0f); B.pop();
    B.end();
  }
  // captured pieces at the side
  B.pop();
}

static void propDecanter(Bld& B, f32 lx, f32 lz) {
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW | OF_SMALL);
  f32 rr[] = {0.0f, 0.050f, 0.062f, 0.066f, 0.056f, 0.034f, 0.016f, 0.0135f, 0.0145f, 0.020f, 0.022f, 0.019f};
  f32 yy[] = {0.0f, 0.0f, 0.012f, 0.045f, 0.082f, 0.108f, 0.128f, 0.150f, 0.178f, 0.190f, 0.197f, 0.199f};
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 12, 28); B.pop(); B.end();
  B.mat = MAT_TEA; B.begin(AN_NONE, OF_NOSHADOW | OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.001f + 0.060f, lz); B.disc(0.059f, 0, true, 22); B.pop(); B.end();
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_NOSHADOW | OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.001f + 0.196f, lz); B.sphere(0.021f, 12, 7, 1.2f); B.pop(); B.end();
}

static void propInkwell(Bld& B, f32 lx, f32 lz) {
  B.mat = MAT_GLASS; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW | OF_SMALL);
  f32 rr[] = {0.0f, 0.032f, 0.034f, 0.030f, 0.020f, 0.017f}; f32 yy[] = {0.0f, 0.0f, 0.010f, 0.040f, 0.046f, 0.054f};
  B.push(); B.T(lx, TABLE_Y + 0.001f, lz); B.lathe(rr, yy, 0, 6, 20); B.pop(); B.end();
  B.mat = MAT_INK; B.begin(AN_NONE, OF_SMALL | OF_NOSHADOW);
  B.push(); B.T(lx, TABLE_Y + 0.001f + 0.028f, lz); B.disc(0.030f, 0, true, 16); B.pop(); B.end();
  // quill
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(lx, TABLE_Y + 0.045f, lz); B.RZ(0.5f);
  B.rod(v3(0, 0, 0), v3(0.0f, 0.12f, 0), 0.0012f, 4, true);
  B.surf(2, 8, false, [&](f32 u, f32 v, V3& p, V2& uv) { f32 w = 0.010f * (1 - fabs_(v * 2 - 1)); p = v3((u - 0.5f) * w * 2.0f, 0.05f + v * 0.12f, 0); uv = v2(u, v); });
  B.pop(); B.end();
}

// ------------------------------------------------------------------ settings
static void placeSetting(Bld& B, f32 lx, f32 lz, int dir, int kind, Rng& r) {
  // dir=+1: diner sits at +lz (faces -lz). Cutlery heads point toward -lz.
  f32 ang = dir > 0 ? PI_F : 0.f;       // rotate so local +z (head) points to the table centre
  f32 jit = r.range(-0.04f, 0.04f);
  if (kind == 0) {          // full dinner
    propPlate(B, lx, lz, 0.150f, MAT_PORCELAIN);                      // charger
    propPlate(B, lx, lz, 0.118f, MAT_PORCELAIN);
    propCutlery(B, lx - 0.108f, lz - dir * 0.01f, ang + jit, 1);
    propCutlery(B, lx + 0.108f, lz - dir * 0.01f, ang + jit, 0);
    propCutlery(B, lx + 0.127f, lz - dir * 0.01f, ang + jit, 2);
    { bool wf = r.chance(0.7f); f32 wl = r.range(0.2f, 0.9f); propWineGlass(B, lx + 0.105f, lz - dir * 0.18f, 1.0f, wf, wl); }
    propTumbler(B, lx + 0.14f, lz - dir * 0.14f, r.chance(0.6f) ? 0.8f : 0.0f);
    propNapkin(B, lx - 0.0f, lz, ang + r.range(-0.3f, 0.3f), TABLE_Y + 0.0200f);
  } else if (kind == 1) {   // tea cup
    { f32 ca = r.range(0, 6.28f); bool ct = r.chance(0.7f); propCup(B, lx, lz - dir * 0.02f, ca, ct, 0); }
    propCutlery(B, lx + 0.10f, lz, ang + jit, 2);
    propNapkin(B, lx - 0.10f, lz + dir * 0.03f, ang + r.range(-0.3f, 0.3f), TABLE_Y + 0.0100f);
  } else if (kind == 2) {   // dessert
    propPlate(B, lx, lz, 0.095f, MAT_PORCELAIN);
    propCutlery(B, lx + 0.095f, lz, ang + jit, 1);
    { bool wf = r.chance(0.5f); f32 wl = r.range(0.2f, 0.7f); propWineGlass(B, lx - 0.1f, lz - dir * 0.10f, 0.82f, wf, wl); }
  } else if (kind == 3) {   // just a napkin and a glass
    propNapkin(B, lx, lz, ang + r.range(-0.5f, 0.5f), TABLE_Y + 0.0100f);
    propTumbler(B, lx + 0.12f, lz - dir * 0.08f, r.chance(0.5f) ? 0.9f : 0.0f);
  }
}

// ------------------------------------------------------------------ one complete table bay (cloth, lamp, candles, settings, story props, banquettes)
static void buildBay(Bld& B, int s, int bay, int tableId) {
  f32 zc = bayZ(bay); Rng r(1000 + tableId * 77);
  B.xf = sideFrame(s, zc);
  buildTable(B);
  buildCloth(B, r);
  // lamp near the wall, candle nearby
  f32 lampZ = r.range(-0.16f, 0.16f);
  buildTableLamp(B, 0.16f, lampZ, tableId);
  bool candle = (tableId % 5 != 2);
  if (candle) { f32 c0 = r.range(-0.04f, 0.04f), c1 = r.range(-0.05f, 0.05f), c2 = r.range(0.07f, 0.15f); buildCandle(B, 0.44f + c0, -lampZ * 0.5f + c1, c2, tableId, r); }
  if (tableId % 4 == 1) buildCandle(B, 0.52f, 0.12f, r.range(0.05f, 0.11f), tableId + 50, r);
  // two banquettes
  for (int zs = -1; zs <= 1; zs += 2) {
    B.xf = seatFrame(s, zc + zs * 0.50f, (f32)-zs);
    buildBanquette(B, r);
  }
  B.xf = sideFrame(s, zc);
  // partitions between bays (at +z boundary; one at the very first boundary too)
  f32 zb = zc + PITCH * 0.5f;
  B.xf = sideFrame(s, zb); buildPartition(B);
  if (bay == 0) { B.xf = sideFrame(s, zc - PITCH * 0.5f); buildPartition(B); }
  B.xf = sideFrame(s, zc);
  // story per table
  switch (tableId) {
    case 0: for (int i = 0; i < 4; i++) placeSetting(B, 0.30f + 0.38f * (i & 1), (i < 2 ? -1 : 1) * 0.22f, i < 2 ? -1 : 1, 0, r); propVase(B, 0.62f, 0.0f, r); propSaltPepper(B, 0.55f, -0.04f); break;
    case 1: propTeapot(B, 0.52f, -0.05f, 1.0f); propCup(B, 0.34f, -0.24f, 0.5f, true, 1); propCup(B, 0.66f, 0.22f, 2.5f, true, 2); propBook(B, 0.34f, 0.22f, 0.4f); propNapkin(B, 0.72f, -0.22f, 0.7f, TABLE_Y + 0.01f); break;
    case 2: propChess(B, 0.45f, 0.0f, 0.15f, r); propDecanter(B, 0.20f, -0.28f); propWineGlass(B, 0.10f, 0.28f, 0.7f, false, 0.6f); propWineGlass(B, 0.74f, -0.30f, 0.7f, false, 0.4f); break;
    case 3: propLetter(B, 0.40f, 0.10f, 0.35f, false); propLetter(B, 0.62f, -0.12f, -0.5f, true); propWatch(B, 0.72f, 0.20f, 2.4f); propInkwell(B, 0.28f, -0.22f); propCup(B, 0.58f, 0.28f, 1.1f, true, 3); break;
    case 4: placeSetting(B, 0.30f, -0.22f, -1, 2, r); placeSetting(B, 0.62f, 0.22f, 1, 1, r); propTeapot(B, 0.66f, -0.22f, 2.2f); propSaltPepper(B, 0.30f, 0.20f); break;
    case 5: propVase(B, 0.62f, 0.05f, r); placeSetting(B, 0.35f, 0.22f, 1, 3, r); placeSetting(B, 0.35f, -0.22f, -1, 3, r); break;
    case 6: for (int i = 0; i < 4; i++) placeSetting(B, 0.30f + 0.38f * (i & 1), (i < 2 ? -1 : 1) * 0.22f, i < 2 ? -1 : 1, (i == 3 ? 2 : 0), r); propDecanter(B, 0.60f, 0.02f); break;
    case 7: propBook(B, 0.46f, 0.12f, -0.3f); propCup(B, 0.66f, -0.24f, 1.5f, true, 4); propWatch(B, 0.28f, 0.20f, 0.7f); propLetter(B, 0.30f, -0.18f, 0.8f, true); break;
    case 8: propCup(B, 0.44f, -0.22f, 0.6f, true, 5); propLetter(B, 0.42f, 0.12f, 0.2f, false); propInkwell(B, 0.70f, 0.22f); propTeapot(B, 0.68f, -0.12f, 0.8f); break;
    case 9: for (int i = 0; i < 4; i++) placeSetting(B, 0.30f + 0.38f * (i & 1), (i < 2 ? -1 : 1) * 0.22f, i < 2 ? -1 : 1, i == 1 ? 1 : 0, r); propVase(B, 0.52f, 0.0f, r); break;
    case 10: propDecanter(B, 0.58f, -0.04f); propWineGlass(B, 0.40f, 0.14f, 0.75f, false, 0.55f); propWineGlass(B, 0.70f, 0.20f, 0.75f, false, 0.4f); propVase(B, 0.28f, -0.26f, r); break;
    default: propVase(B, 0.50f, 0.10f, r); propLetter(B, 0.64f, -0.18f, 0.9f, false); propInkwell(B, 0.30f, -0.24f); break;
  }
}
