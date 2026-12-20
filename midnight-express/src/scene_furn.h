// Furniture: tables, tablecloths, tufted banquettes, curtains, lamps, candles, racks, pendants.
#pragma once
#include "scene_shell.h"

static M4 sideFrame(int s, f32 z) { M4 m = m4id(); m.m[0] = -(f32)s; m.m[3] = s * HW; m.m[11] = z; return m; }
static M4 seatFrame(int s, f32 z0, f32 f) { M4 m = m4id(); m.m[0] = -(f32)s; m.m[3] = s * HW; m.m[10] = f; m.m[11] = z0; return m; }

static void addLight(u8 type, V3 pos, V3 dir, V3 color, f32 I, f32 radius, u8 group, i32 id = -1) {
  Light l; mzero(&l, sizeof l); l.pos = pos; l.dir = dir; l.color = color; l.intensity = I; l.radius = radius; l.group = group; l.type = type; l.id = id; l.owner = -1;
  S.lights.push(l);
}
static const V3 WARM = {1.0f, 0.60f, 0.27f};
static const V3 CANDLE = {1.0f, 0.52f, 0.17f};

static const f32 TABLE_Y = 0.768f;   // top of the cloth

// ------------------------------------------------------------------ table (local frame: lx 0..0.88 from wall, lz centred)
static void buildTable(Bld& B) {
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 0.745f, 0); B.rbox(v3(0.44f, 0.018f, 0.40f), 0.012f, 2, 0.2f); B.pop();
  B.push(); B.T(0.44f, 0.690f, 0); B.rbox(v3(0.39f, 0.035f, 0.35f), 0.012f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0.44f, 0.745f, 0); B.rbox(v3(0.4435f, 0.004f, 0.4035f), 0.003f, 1, 0.3f); B.pop();
  B.end();
  // pedestal
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_MOON_OCC);
  f32 rr[] = {0.20f, 0.20f, 0.17f, 0.10f, 0.06f, 0.045f, 0.040f, 0.040f, 0.050f, 0.066f, 0.066f, 0.0f};
  f32 yy[] = {0.0f, 0.012f, 0.022f, 0.045f, 0.09f, 0.16f, 0.30f, 0.50f, 0.62f, 0.68f, 0.70f, 0.70f};
  B.push(); B.T(0.44f, 0, 0); B.lathe(rr, yy, 0, 12, 20); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 r2[] = {0.074f, 0.074f, 0.068f}; f32 y2[] = {0.62f, 0.66f, 0.69f};
  B.push(); B.T(0.44f, 0, 0); B.lathe(r2, y2, 0, 3, 20); B.pop();
  f32 r3[] = {0.205f, 0.205f}; f32 y3[] = {0.004f, 0.012f};
  B.push(); B.T(0.44f, 0, 0); B.lathe(r3, y3, 0, 2, 20); B.pop();
  B.end();
}

// ------------------------------------------------------------------ tablecloth
static void buildCloth(Bld& B, Rng& r) {
  const f32 oh = 0.13f, Lx = 0.88f + oh, Hz = 0.40f + oh, rc = 0.07f, y0 = TABLE_Y, drop = 0.34f + r.range(-0.03f, 0.04f);
  f32 ph = r.f() * 100.f;
  B.mat = MAT_CLOTH; B.begin(AN_NONE, OF_MOON_OCC);
  B.surf(26, 28, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 lx = u * Lx, lz = (v * 2 - 1) * Hz; f32 cxr = Lx - rc;
    if (lx > cxr && fabs_(lz) > Hz - rc) {
      f32 cz = (lz > 0 ? 1.f : -1.f) * (Hz - rc); f32 dx = lx - cxr, dz = lz - cz; f32 d = sqrt_(dx * dx + dz * dz);
      if (d > rc) { dx *= rc / d; dz *= rc / d; } lx = cxr + dx; lz = cz + dz;
    }
    f32 h = 0.0035f * (vnoise(lx * 6 + ph, lz * 6) - 0.5f) + 0.0018f * (vnoise(lx * 21, lz * 21 + ph) - 0.5f);
    p = v3(lx, y0 + h, lz); uv = v2(lx, lz);
  }, -1.0f);
  B.end();
  // skirt around the rounded perimeter
  f32 L1 = Lx - rc, Larc = PI_F * 0.5f * rc, L2 = 2 * (Hz - rc), Ltot = 2 * L1 + 2 * Larc + L2;
  B.begin(AN_NONE, OF_MOON_OCC);
  B.surf(150, 14, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 s = u * Ltot; V3 pos, no;
    if (s < L1) { pos = v3(s, 0, -Hz); no = v3(0, 0, -1); }
    else if ((s -= L1) < Larc) { f32 a = s / rc; no = v3(fsin(a), 0, -fcos(a)); pos = v3(L1, 0, -(Hz - rc)) + no * rc; }
    else if ((s -= Larc) < L2) { pos = v3(Lx, 0, -(Hz - rc) + s); no = v3(1, 0, 0); }
    else if ((s -= L2) < Larc) { f32 a = s / rc; no = v3(fcos(a), 0, fsin(a)); pos = v3(L1, 0, (Hz - rc)) + no * rc; }
    else { s -= Larc; pos = v3(L1 - s, 0, Hz); no = v3(0, 0, 1); }
    f32 sg = u * Ltot;
    f32 amp = 0.004f + 0.024f * fpow(v, 1.3f);
    f32 pl = fsin(sg * (TAU_F / 0.115f) + ph + 2.2f * vnoise1(sg * 2.7f + ph) * v);
    f32 off = 0.012f + 0.035f * v * v + amp * pl;
    p = v3(pos.x, y0 - 0.002f - v * drop, pos.z) + no * off;
    uv = v2(sg, v * drop);
  }, 1.0f);
  B.end();
}

// ------------------------------------------------------------------ tufted banquette (local: lx 0..0.88 wall->aisle, lz<=0 behind the front edge, faces +lz)
static f32 tuftH(f32 x, f32 y, f32 sx, f32 sy, f32 depth) {
  f32 A = (x / sx + y / sy) * 0.5f, Bd = (x / sx - y / sy) * 0.5f;
  f32 dA = fabs_(A - floor_(A + 0.5f)), dB = fabs_(Bd - floor_(Bd + 0.5f));
  f32 pa = smoothstep(0.0f, 0.45f, dA), pb = smoothstep(0.0f, 0.45f, dB);
  f32 pil = sqrt_(pa * pb);
  f32 du = sqrt_(dA * dA + dB * dB); f32 well = fexp(-du * du * 90.0f);
  return -depth * (1.0f - pil) - depth * 0.7f * well;
}
static void buildBanquette(Bld& B, Rng& r) {
  // base
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 0.19f, -0.26f); B.rbox(v3(0.44f, 0.19f, 0.26f), 0.018f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0.44f, 0.045f, 0.003f); B.rbox(v3(0.43f, 0.03f, 0.003f), 0.002f, 1, 0.4f); B.pop();
  B.end();
  // two seat cushions with crown
  B.mat = MAT_VELVET; B.begin(AN_NONE, OF_MOON_OCC);
  for (int c = 0; c < 2; c++) {
    f32 cx = 0.22f + 0.44f * c; B.push(); B.T(cx, 0.44f, -0.26f);
    B.rboxF(v3(0.212f, 0.055f, 0.245f), 0.042f, 2, 0.05f, 1.0f, [&](V3& p, V3& n) {
      if (n.y > 0.5f) {
        f32 ex = p.x / 0.212f, ez = p.z / 0.245f; f32 e2 = ex * ex + ez * ez;
        f32 h = 0.020f * (1.0f - 0.65f * e2) + 0.012f * vnoise(p.x * 9 + c * 7, p.z * 9);
        f32 dhx = 0.020f * (-0.65f * 2 * ex / 0.212f), dhz = 0.020f * (-0.65f * 2 * ez / 0.245f);
        p.y += h; n = norm(v3(n.x - dhx * n.y, n.y, n.z - dhz * n.y));
      }
    }, 8);
    B.pop();
  }
  B.end();
  // piping along front edge, seams
  B.begin(AN_NONE, 0);
  { V3 pp[2] = {v3(0.015f, 0.485f, -0.003f), v3(0.865f, 0.485f, -0.003f)}; f32 rd[2] = {0.0075f, 0.0075f}; B.tube(pp, rd, 2, 6, true); }
  B.end();
  // tufted backrest
  B.mat = MAT_VELVET; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 0.80f, -0.58f);
  B.rboxF(v3(0.415f, 0.305f, 0.055f), 0.030f, 2, 0.028f, 1.0f, [&](V3& p, V3& n) {
    if (n.z > 0.5f) {
      f32 sx = 0.105f, sy = 0.125f, dep = 0.022f;
      f32 h = tuftH(p.x, p.y, sx, sy, dep);
      f32 e = 0.004f;
      f32 hx = (tuftH(p.x + e, p.y, sx, sy, dep) - tuftH(p.x - e, p.y, sx, sy, dep)) / (2 * e);
      f32 hy = (tuftH(p.x, p.y + e, sx, sy, dep) - tuftH(p.x, p.y - e, sx, sy, dep)) / (2 * e);
      f32 edge = smoothstep(0.0f, 0.04f, min_(0.415f - fabs_(p.x), 0.305f - fabs_(p.y)));
      h *= edge; hx *= edge; hy *= edge;
      p.z += h; n = norm(v3(n.x - hx * n.z, n.y - hy * n.z, n.z));
    }
  }, 32);
  B.pop();
  B.end();
  // brass buttons at tuft nodes
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  {
    f32 sx = 0.105f, sy = 0.125f;
    for (int j = -3; j <= 3; j++) for (int i = -5; i <= 5; i++) {
      if (((i + j) & 1) != 0) continue;
      f32 x = i * sx, y = j * sy; if (fabs_(x) > 0.38f || fabs_(y) > 0.27f) continue;
      f32 z = tuftH(x, y, sx, sy, 0.022f);
      B.push(); B.T(0.44f + x, 0.80f + y, -0.58f + 0.055f + z + 0.002f);
      B.sphere(0.0085f, 6, 2, 0.6f);
      B.pop();
    }
  }
  B.end();
  // mahogany frame: top rail, side stiles, aisle-end panel, arm roll
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 1.135f, -0.58f); B.rbox(v3(0.455f, 0.032f, 0.068f), 0.02f, 2, 0.25f); B.pop();
  for (int e = 0; e < 2; e++) { B.push(); B.T(e ? 0.885f : -0.005f, 0.76f, -0.58f); B.rbox(v3(0.028f, 0.38f, 0.062f), 0.012f, 2, 0.3f); B.pop(); }
  B.push(); B.T(0.44f, 0.465f, -0.58f); B.rbox(v3(0.415f, 0.02f, 0.06f), 0.01f, 1, 0.3f); B.pop();
  B.push(); B.T(0.91f, 0.33f, -0.30f); B.rbox(v3(0.02f, 0.33f, 0.30f), 0.008f, 2, 0.2f); B.pop();
  B.end();
  B.mat = MAT_VELVET; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.905f, 0.69f, -0.27f); B.RX(PI_F * 0.5f); B.cyl(0.050f, -0.27f, 0.27f, 12, false); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0.905f, 0.69f, 0.003f); B.RX(PI_F * 0.5f); B.disc(0.052f, 0, true, 14); B.pop();
  B.push(); B.T(0.905f, 1.17f, -0.58f); B.sphere(0.022f, 10, 5); B.pop();
  B.push(); B.T(-0.005f, 1.17f, -0.58f); B.sphere(0.02f, 10, 5); B.pop();
  B.end();
}

static void buildPartition(Bld& B) {
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 0.62f, 0); B.rbox(v3(0.44f, 0.62f, 0.062f), 0.014f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
  B.push(); B.T(0.44f, 0.62f, 0.0f); B.rbox(v3(0.40f, 0.58f, 0.0645f), 0.004f, 1, 0.8f); B.pop();
  B.end();
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.44f, 0.62f, 0.0f); B.rbox(v3(0.385f, 0.565f, 0.066f), 0.006f, 1, 0.8f); B.pop();
  B.end();
}

// ------------------------------------------------------------------ lamps & candles (local table frame; y absolute)
static int g_candleCount = 0;
static void buildTableLamp(Bld& B, f32 lx, f32 lz, int tableId) {
  f32 y0 = TABLE_Y;
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 rr[] = {0.068f, 0.068f, 0.060f, 0.034f, 0.020f, 0.015f, 0.016f, 0.026f, 0.030f};
  f32 yy[] = {0.0f, 0.010f, 0.020f, 0.042f, 0.075f, 0.12f, 0.17f, 0.185f, 0.19f};
  B.push(); B.T(lx, y0, lz); B.lathe(rr, yy, 0, 9, 22);
  f32 rc[] = {0.034f, 0.045f, 0.038f}; f32 yc[] = {0.195f, 0.205f, 0.215f}; B.lathe(rc, yc, 0, 3, 18);
  B.pop(); B.end();
  // shade (emissive amber glass with brass rim)
  B.mat = MAT_LAMPSHADE; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW);
  f32 sr[] = {0.100f, 0.098f, 0.090f, 0.077f, 0.062f, 0.050f, 0.046f};
  f32 sy[] = {0.185f, 0.19f, 0.215f, 0.25f, 0.29f, 0.325f, 0.34f};
  B.push(); B.T(lx, y0, lz); B.lathe(sr, sy, 0, 7, 28, 1.0f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 br[] = {0.102f, 0.102f, 0.098f}; f32 by[] = {0.182f, 0.192f, 0.194f};
  B.push(); B.T(lx, y0, lz); B.lathe(br, by, 0, 3, 28); B.pop();
  f32 tr[] = {0.050f, 0.050f, 0.040f, 0.0f}; f32 ty[] = {0.335f, 0.345f, 0.35f, 0.352f};
  B.push(); B.T(lx, y0, lz); B.lathe(tr, ty, 0, 4, 18); B.pop();
  B.end();
  B.mat = MAT_BULB; B.begin(AN_NONE, OF_NOSHADOW);
  B.push(); B.T(lx, y0 + 0.235f, lz); B.sphere(0.024f, 10, 6, 1.25f); B.pop();
  B.end();
  V3 wp = B.P(v3(lx, y0 + 0.24f, lz));
  addLight(LT_LAMP, wp, v3(0, -1, 0), WARM, 1.0f, 0.045f, 0, tableId);
}

static void buildCandle(Bld& B, f32 lx, f32 lz, f32 h, int id, Rng& r) {
  f32 y0 = TABLE_Y;
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 rr[] = {0.040f, 0.040f, 0.034f, 0.016f, 0.012f, 0.014f, 0.020f, 0.022f, 0.016f};
  f32 yy[] = {0.0f, 0.008f, 0.016f, 0.035f, 0.07f, 0.10f, 0.112f, 0.122f, 0.125f};
  B.push(); B.T(lx, y0, lz); B.lathe(rr, yy, 0, 9, 16); B.pop(); B.end();
  B.mat = MAT_WAX; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(lx, y0 + 0.12f, lz); B.cyl(0.0105f, 0, h, 10, true); B.pop(); B.end();
  // flame (emissive teardrop), animated
  B.mat = MAT_FLAME; B.begin(AN_FLAME, OF_DOUBLE | OF_NOSHADOW);
  S.obj[B.cur].tag = (u16)id; S.obj[B.cur].phase = r.f() * 100; S.obj[B.cur].pivot = B.P(v3(lx, y0 + 0.12f + h, lz));
  f32 fr[] = {0.0f, 0.0045f, 0.0075f, 0.0070f, 0.0045f, 0.0018f, 0.0f}; f32 fy[] = {0.0f, 0.002f, 0.009f, 0.018f, 0.027f, 0.036f, 0.042f};
  B.push(); B.T(lx, y0 + 0.12f + h, lz); B.lathe(fr, fy, 0, 7, 8); B.pop(); B.end();
  V3 wp = B.P(v3(lx, y0 + 0.12f + h + 0.018f, lz));
  addLight(LT_POINT, wp, v3(0, 1, 0), CANDLE, 0.16f, 0.004f, 1, id);
}

// ------------------------------------------------------------------ curtains, valance, rod
static void buildCurtains(Bld& B, f32 zc, Rng& r) {
  const f32 yTop = 2.04f, H = 1.60f, vt = 0.50f;
  for (int e = -1; e <= 1; e += 2) {
    f32 ph = r.f() * 6.28f;
    B.mat = MAT_CURTAIN; B.begin(AN_CURTAIN, OF_DOUBLE | OF_MOON_OCC);
    S.obj[B.cur].phase = r.f() * 10; S.obj[B.cur].amp = 1; S.obj[B.cur].pivot = B.P(v3(0.08f, yTop, zc + e * 0.7f));
    auto wid = [&](f32 v) { return v < vt ? lerp(0.46f, 0.20f, smoothstep(0, vt, v)) : lerp(0.20f, 0.56f, smoothstep(vt, 1, v)); };
    auto cen = [&](f32 v) { return e * (WIN_HW + 0.12f) - e * 0.06f * smoothstep(0.1f, vt, v) + e * 0.05f * smoothstep(vt, 1, v); };
    B.surf(34, 30, false, [&](f32 u, f32 v, V3& p, V2& uv) {
      f32 w = wid(v); f32 z = zc + cen(v) + (u - 0.5f) * w; f32 y = yTop - v * H;
      f32 amp = lerp(0.022f, 0.034f, v);
      f32 pl = fsin(u * TAU_F * 6.5f + ph + 0.6f * vnoise(u * 3, v * 2 + ph));
      f32 belly = 0.045f * fexp(-sqr((v - vt) / 0.16f)) + 0.03f * smoothstep(0.6f, 1.0f, v);
      f32 lx = 0.075f + amp * pl * (0.3f + 0.7f * smoothstep(0.0f, 0.15f, v)) + belly + 0.012f * vnoise(u * 11, v * 7);
      p = v3(lx, y, z); uv = v2(u * w * 3.f, v * H);
    }, 1.0f);
    B.end();
    // gold fringe along the hem
    B.mat = MAT_GOLD; B.begin(AN_CURTAIN, OF_DOUBLE);
    S.obj[B.cur].phase = S.obj[B.cur - 1].phase; S.obj[B.cur].amp = 1; S.obj[B.cur].pivot = S.obj[B.cur - 1].pivot;
    {
      int nf = 36; f32 w = wid(1.0f);
      V3 pp[2]; f32 rd[2] = {0.0022f, 0.0012f};
      f32 yh = yTop - H;
      for (int i = 0; i < nf; i++) {
        f32 u = (i + 0.5f) / nf; f32 z = zc + cen(1.0f) + (u - 0.5f) * w;
        f32 amp = 0.034f; f32 pl = fsin(u * TAU_F * 6.5f + ph + 0.6f * vnoise(u * 3, 2 + ph));
        f32 lx = 0.075f + amp * pl + 0.03f + 0.012f * vnoise(u * 11, 7) + 0.004f;
        pp[0] = v3(lx, yh + 0.004f, z); pp[1] = v3(lx + 0.002f, yh - 0.055f - 0.01f * vnoise(u * 40, 1), z);
        B.tube(pp, rd, 2, 3, false);
      }
      // braid just above the fringe
      V3 bp[12]; f32 br[12];
      for (int i = 0; i < 12; i++) {
        f32 u = (f32)i / 11; f32 z = zc + cen(1.0f) + (u - 0.5f) * w; f32 pl = fsin(u * TAU_F * 6.5f + ph + 0.6f * vnoise(u * 3, 2 + ph));
        bp[i] = v3(0.075f + 0.034f * pl + 0.03f + 0.012f * vnoise(u * 11, 7) + 0.007f, yh + 0.02f, z); br[i] = 0.005f;
      }
      B.tube(bp, br, 12, 5, true);
    }
    B.end();
    // tieback cord with tassel
    B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
    {
      f32 yt = yTop - vt * H; f32 z0 = zc + cen(vt); V3 pp[17]; f32 rd[17];
      for (int i = 0; i <= 16; i++) { f32 a = TAU_F * i / 16; pp[i] = v3(0.075f + 0.045f + 0.09f * fcos(a) * 0.65f, yt + 0.004f * fsin(a * 3), z0 + 0.105f * fsin(a)); rd[i] = 0.0055f; }
      B.tube(pp, rd, 17, 5, false);
      f32 rr[] = {0.0f, 0.007f, 0.012f, 0.010f, 0.016f, 0.012f, 0.0f}; f32 yy[] = {0.0f, -0.01f, -0.03f, -0.055f, -0.08f, -0.12f, -0.14f};
      B.push(); B.T(0.075f + 0.045f + 0.09f * 0.65f + 0.02f, yt - 0.01f, z0 + e * 0.0f); B.lathe(rr, yy, 0, 7, 10); B.pop();
    }
    B.end();
  }
  // curtain rod & finials
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  { V3 pp[2] = {v3(0.10f, yTop + 0.02f, zc - 0.98f), v3(0.10f, yTop + 0.02f, zc + 0.98f)}; f32 rd[2] = {0.011f, 0.011f}; B.tube(pp, rd, 2, 10, true); }
  for (int e = -1; e <= 1; e += 2) {
    B.push(); B.T(0.10f, yTop + 0.02f, zc + e * 1.0f); B.sphere(0.024f, 12, 6); B.pop();
    B.push(); B.T(0.045f, yTop + 0.02f, zc + e * 0.93f); B.rod(v3(0, 0, 0), v3(0.055f, 0, 0), 0.008f, 6); B.pop();
  }
  B.end();
  // valance with scalloped hem
  B.mat = MAT_CURTAIN; B.begin(AN_NONE, OF_DOUBLE | OF_MOON_OCC);
  B.surf(40, 8, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 z = zc + (u * 2 - 1) * 0.94f;
    f32 sc = fabs_(fsin(u * PI_F * 3.0f)); f32 yh = 1.90f - 0.045f * sc;
    f32 y = lerp(yTop + 0.06f, yh, v);
    f32 lx = 0.085f + 0.030f * fsin(v * 3.1f) + 0.012f * fsin(u * TAU_F * 9.f) * v;
    p = v3(lx, y, z); uv = v2(u * 2, v * 0.2f);
  }, 1.0f);
  B.end();
  B.mat = MAT_GOLD; B.begin(AN_NONE, 0);
  {
    V3 pp[41]; f32 rd[41];
    for (int i = 0; i <= 40; i++) { f32 u = (f32)i / 40; f32 sc = fabs_(fsin(u * PI_F * 3.0f)); pp[i] = v3(0.085f + 0.030f * fsin(3.1f) + 0.012f * fsin(u * TAU_F * 9.f) + 0.008f, 1.90f - 0.045f * sc - 0.004f, zc + (u * 2 - 1) * 0.94f); rd[i] = 0.0045f; }
    B.tube(pp, rd, 41, 5, true);
  }
  B.end();
}

// ------------------------------------------------------------------ luggage rack (full length of a wall) with a few cases
static void buildRack(Bld& B, Rng& r) {
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  for (int e = 0; e < 2; e++) {
    V3 pp[2] = {v3(e ? 0.34f : 0.05f, 2.12f, -ZEND + 0.25f), v3(e ? 0.34f : 0.05f, 2.12f, ZEND - 0.25f)}; f32 rd[2] = {0.0085f, 0.0085f}; B.tube(pp, rd, 2, 8, true);
  }
  // brackets
  for (int i = 0; i <= NBAY; i++) {
    f32 zb = (i == 0 ? -ZEND + 0.25f : (i == NBAY ? ZEND - 0.25f : bayZ(0) - PITCH * 0.5f + PITCH * i));
    V3 pp[6] = {v3(0.0f, 2.04f, zb), v3(0.03f, 2.07f, zb), v3(0.10f, 2.09f, zb), v3(0.22f, 2.10f, zb), v3(0.31f, 2.105f, zb), v3(0.34f, 2.12f, zb)};
    f32 rd[6]; for (int k = 0; k < 6; k++) rd[k] = 0.0075f;
    B.tube(pp, rd, 6, 6, true);
    V3 p2[3] = {v3(0.0f, 2.20f, zb), v3(0.04f, 2.14f, zb), v3(0.12f, 2.10f, zb)}; f32 r2[3] = {0.006f, 0.006f, 0.006f};
    B.tube(p2, r2, 3, 6, true);
  }
  // slats
  for (f32 z = -ZEND + 0.4f; z < ZEND - 0.3f; z += 0.14f) {
    V3 pp[2] = {v3(0.05f, 2.118f, z), v3(0.34f, 2.118f, z)}; f32 rd[2] = {0.0035f, 0.0035f}; B.tube(pp, rd, 2, 4, false);
  }
  B.end();
  // leather luggage
  for (int k = 0; k < 4; k++) {
    f32 z = r.range(-ZEND + 1.0f, ZEND - 1.0f); f32 w = r.range(0.35f, 0.55f), h = r.range(0.15f, 0.22f), d = 0.24f;
    B.mat = MAT_LEATHER; B.begin(AN_NONE, 0);
    B.push(); B.T(0.20f, 2.125f + h * 0.5f + 0.012f, z); B.RY(r.range(-0.06f, 0.06f)); B.rbox(v3(d * 0.5f, h * 0.5f, w * 0.5f), 0.03f, 2, 0.12f, 1.0f); B.pop();
    B.end();
    B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
    for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.20f, 2.125f + h * 0.5f + 0.012f, z + e * w * 0.28f); B.rbox(v3(d * 0.5f + 0.003f, h * 0.5f + 0.002f, 0.006f), 0.003f, 1, 0.3f); B.pop(); }
    B.push(); B.T(0.20f, 2.125f + h + 0.03f, z); B.rod(v3(0, 0, -0.03f), v3(0, 0, 0.03f), 0.006f, 6); B.pop();
    B.end();
  }
}

// ------------------------------------------------------------------ pendant lantern (swaying) hanging from apex
static void buildPendant(Bld& B, f32 z, int id, Rng& r) {
  f32 top = APEX - 0.01f;
  V3 pivot = v3(0, top, z);
  B.mat = MAT_BRASS; B.begin(AN_SWAY, 0);
  S.obj[B.cur].pivot = pivot; S.obj[B.cur].amp = 0.020f; S.obj[B.cur].freq = 0.55f + r.f() * 0.15f; S.obj[B.cur].phase = r.f() * 6.28f; S.obj[B.cur].tag = (u16)id;
  B.push(); B.T(0, top, z);
  // ceiling rose
  f32 rr[] = {0.14f, 0.14f, 0.10f, 0.05f, 0.03f}; f32 yy[] = {0.0f, -0.012f, -0.03f, -0.045f, -0.055f};
  B.lathe(rr, yy, 0, 5, 20);
  // chain
  V3 ch[2] = {v3(0, -0.05f, 0), v3(0, -0.36f, 0)}; f32 cr[2] = {0.006f, 0.006f}; B.tube(ch, cr, 2, 6, true);
  // lantern cage
  B.T(0, -0.36f, 0);
  f32 cap_r[] = {0.0f, 0.04f, 0.10f, 0.12f, 0.12f}; f32 cap_y[] = {0.0f, -0.01f, -0.045f, -0.06f, -0.075f};
  B.lathe(cap_r, cap_y, 0, 5, 12);
  for (int i = 0; i < 6; i++) {
    f32 a = TAU_F * i / 6;
    V3 pp[3] = {v3(0.12f * fcos(a), -0.075f, 0.12f * fsin(a)), v3(0.135f * fcos(a), -0.19f, 0.135f * fsin(a)), v3(0.10f * fcos(a), -0.31f, 0.10f * fsin(a))};
    f32 rd[3] = {0.005f, 0.005f, 0.005f}; B.tube(pp, rd, 3, 5, true);
  }
  f32 br[] = {0.10f, 0.08f, 0.03f, 0.0f}; f32 by[] = {-0.31f, -0.325f, -0.36f, -0.40f};
  B.lathe(br, by, 0, 4, 12);
  B.pop(); B.end();
  B.mat = MAT_LAMPSHADE; B.begin(AN_SWAY, OF_DOUBLE | OF_NOSHADOW);
  S.obj[B.cur].pivot = pivot; S.obj[B.cur].amp = S.obj[B.cur - 1].amp; S.obj[B.cur].freq = S.obj[B.cur - 1].freq; S.obj[B.cur].phase = S.obj[B.cur - 1].phase;
  { f32 gr[] = {0.115f, 0.132f, 0.138f, 0.128f, 0.105f}; f32 gy[] = {-0.085f, -0.15f, -0.2f, -0.26f, -0.305f};
    B.push(); B.T(0, top - 0.36f, z); B.lathe(gr, gy, 0, 5, 18); B.pop(); }
  B.end();
  B.mat = MAT_BULB; B.begin(AN_SWAY, OF_NOSHADOW);
  S.obj[B.cur].pivot = pivot; S.obj[B.cur].amp = S.obj[B.cur - 1].amp; S.obj[B.cur].freq = S.obj[B.cur - 1].freq; S.obj[B.cur].phase = S.obj[B.cur - 1].phase;
  B.push(); B.T(0, top - 0.36f - 0.19f, z); B.sphere(0.028f, 10, 6, 1.3f); B.pop();
  B.end();
  addLight(LT_POINT, v3(0, top - 0.55f, z), v3(0, -1, 0), v3(1.0f, 0.66f, 0.33f), 0.55f, 0.07f, 0, 100 + id);
}

// wall sconce at wall z, side s
static void buildSconceF(Bld& B, const M4& frame, f32 y, int id, f32 I = 0.42f);
static void buildSconce(Bld& B, int s, f32 z, f32 y, int id, f32 I = 0.42f) { buildSconceF(B, sideFrame(s, z), y, id, I); }
static void buildSconceF(Bld& B, const M4& frame, f32 y, int id, f32 I) {
  B.push(); B.xf = frame;
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 rr[] = {0.06f, 0.06f, 0.04f, 0.02f}; f32 yy[] = {0.0f, 0.01f, 0.03f, 0.04f};
  // back plate facing aisle (disc rotated)
  B.push(); B.T(0.0f, y, 0); B.RZ(-PI_F * 0.5f); B.lathe(rr, yy, 0, 4, 18); B.pop();
  V3 arm[5] = {v3(0.03f, y, 0), v3(0.10f, y - 0.01f, 0), v3(0.16f, y + 0.02f, 0), v3(0.18f, y + 0.07f, 0), v3(0.18f, y + 0.10f, 0)};
  f32 ar[5] = {0.011f, 0.009f, 0.008f, 0.008f, 0.008f}; B.tube(arm, ar, 5, 7, true);
  f32 cr[] = {0.034f, 0.04f, 0.02f}; f32 cy[] = {0.0f, 0.02f, 0.03f};
  B.push(); B.T(0.18f, y + 0.09f, 0); B.lathe(cr, cy, 0, 3, 14); B.pop();
  B.end();
  B.mat = MAT_LAMPSHADE; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW);
  f32 sr[] = {0.040f, 0.062f, 0.078f, 0.080f, 0.070f, 0.052f}; f32 sy[] = {0.0f, 0.025f, 0.07f, 0.12f, 0.16f, 0.185f};
  B.push(); B.T(0.18f, y + 0.115f, 0); B.lathe(sr, sy, 0, 6, 22); B.pop();
  B.end();
  B.mat = MAT_BULB; B.begin(AN_NONE, OF_NOSHADOW);
  B.push(); B.T(0.18f, y + 0.19f, 0); B.sphere(0.022f, 10, 6, 1.4f); B.pop();
  B.end();
  V3 wpos = B.P(v3(0.18f, y + 0.22f, 0)); B.pop();
  addLight(LT_SCONCE, wpos, v3(0, -1, 0), v3(1.0f, 0.62f, 0.30f), I, 0.06f, 0, 200 + id);
}

static void buildDownlight(Bld& B, f32 z, int id) {
  f32 y = archY(0) - 0.0f;
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 rr[] = {0.085f, 0.085f, 0.070f, 0.060f}; f32 yy[] = {0.0f, -0.012f, -0.022f, -0.018f};
  B.push(); B.T(0, y - 0.002f, z); B.lathe(rr, yy, 0, 4, 22); B.pop();
  B.end();
  B.mat = MAT_BULB; B.begin(AN_NONE, OF_NOSHADOW);
  B.push(); B.T(0, y - 0.020f, z); B.disc(0.052f, 0, false, 18); B.pop();
  B.end();
  addLight(LT_DOWN, v3(0, y - 0.04f, z), v3(0, -1, 0), v3(1.0f, 0.70f, 0.40f), 0.30f, 0.05f, 0, 300 + id);
}
