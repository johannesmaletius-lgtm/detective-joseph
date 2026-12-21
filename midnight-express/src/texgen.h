// Procedural texture authoring (all textures are generated at startup; nothing is loaded from disk).
#pragma once
#include "gfx.h"
#include "materials.h"

enum { TX_WOOD, TX_VELVET, TX_CARPET, TX_CLOTH, TX_PARQUET, TX_BRASS, TX_WALL, TX_LEATHER, TX_BOOK, TX_LETTER, TX_STAINED, TX_MIRROR, TX_BOARD, TX_WATCH, TX_FROST, TX_CEILING, TX_PLAN, TX_COUNT };
static Tex g_texA[TX_COUNT], g_texB[TX_COUNT];

struct MatMap { int tex; f32 mu, mv, ou, ov; V3 tint; };
static MatMap g_map[MAT_COUNT];

struct Canvas {
  int w, h; u8* a;
  void init(int W, int H) { w = W; h = H; a = aalloc<u8>((size_t)W * H); }
  void put(int x, int y, f32 v, bool wrapX) {
    if (wrapX) x = ((x % w) + w) % w; else if (x < 0 || x >= w) return;
    if (y < 0 || y >= h) return;
    u8 c = (u8)(sat(v) * 255.f); if (c > a[y * w + x]) a[y * w + x] = c;
  }
  void disc(f32 cx, f32 cy, f32 r, bool wrapX = false) {
    int x0 = (int)floor_(cx - r - 1), x1 = (int)floor_(cx + r + 1), y0 = (int)floor_(cy - r - 1), y1 = (int)floor_(cy + r + 1);
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) { f32 dx = x + 0.5f - cx, dy = y + 0.5f - cy; f32 d = sqrt_(dx * dx + dy * dy); put(x, y, r - d + 0.5f, wrapX); }
  }
  void line(f32 x0, f32 y0, f32 x1, f32 y1, f32 r, bool wrapX = false) {
    f32 dx = x1 - x0, dy = y1 - y0; f32 L2 = dx * dx + dy * dy;
    int bx0 = (int)floor_(min_(x0, x1) - r - 1), bx1 = (int)floor_(max_(x0, x1) + r + 1), by0 = (int)floor_(min_(y0, y1) - r - 1), by1 = (int)floor_(max_(y0, y1) + r + 1);
    for (int y = by0; y <= by1; y++) for (int x = bx0; x <= bx1; x++) {
      f32 px = x + 0.5f - x0, py = y + 0.5f - y0; f32 t = L2 > 1e-9f ? sat((px * dx + py * dy) / L2) : 0; f32 ex = px - dx * t, ey = py - dy * t;
      f32 d = sqrt_(ex * ex + ey * ey); put(x, y, r - d + 0.5f, wrapX);
    }
  }
  void sparkle(f32 cx, f32 cy, f32 r) {   // four-pointed star
    int x0 = (int)floor_(cx - r - 1), x1 = (int)floor_(cx + r + 1), y0 = (int)floor_(cy - r - 1), y1 = (int)floor_(cy + r + 1);
    for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
      f32 dx = fabs_(x + 0.5f - cx) / r, dy = fabs_(y + 0.5f - cy) / r; f32 v = 1.0f - sqrt_(dx) - sqrt_(dy);
      put(x, y, v * 3.0f, false);
    }
  }
};

// ------------------------------------------------------------------------------------------------ wood
static void genWood() {
  makeMaterialTex(g_texA[TX_WOOD], g_texB[TX_WOOD], 1024, 1024, 2.2f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 pv = v * 6; int row = (int)floor_(pv); f32 fv = pv - row;
    u32 hr = hash_u32((u32)row * 2654435761u + 7);
    f32 ph = h2f(hr), tone = 0.78f + 0.44f * h2f(hash_u32(hr + 3));
    f32 s1 = fbmP(u * 4 + 0.0f, v * 60, 4, 60, 4, hr & 255);
    f32 w = fv * 3.0f + 1.6f * fbmP(u * 2, v * 7, 2, 7, 3, 11 + (hr & 63)) + ph * 5;
    f32 ring = 0.5f + 0.5f * fsin(w * TAU_F * 1.3f);
    f32 grain = 0.5f * ring + 0.5f * s1;
    V3 dark = v3(0.105f, 0.030f, 0.016f), mid = v3(0.265f, 0.083f, 0.040f), lite = v3(0.40f, 0.145f, 0.066f);
    V3 c = grain < 0.5f ? lerp(dark, mid, grain * 2) : lerp(mid, lite, (grain - 0.5f) * 2);
    f32 pores = smoothstep(0.70f, 0.92f, vnP(u * 70, v * 480, 70, 480, 5 + (hr & 7)));
    f32 gap = smoothstep(0.016f, 0.0f, min_(fv, 1 - fv));
    f32 fine = vnP(u * 512, v * 512, 512, 512, 9);
    c = c * (tone * (0.92f + 0.16f * fine));
    c = lerp(c, c * 0.35f, pores * 0.8f); c = lerp(c, v3(0.02f, 0.006f, 0.004f), gap * 0.9f);
    t.alb = c; t.rough = 0.20f + 0.10f * s1 + 0.15f * pores; t.height = 0.25f * s1 - 0.5f * pores - 0.8f * gap + 0.1f * ring; t.aux = 1; t.cav = 1 - 0.5f * gap - 0.3f * pores;
  });
}

// ------------------------------------------------------------------------------------------------ velvet
#ifdef SCENE_W24
static const V3 g_velvetBase = {0.200f, 0.022f, 0.032f};   // deep red (the conductor's curtains)
static const V3 g_wallBase = {0.085f, 0.034f, 0.030f};     // dark wine-brown wall silk
#else
static const V3 g_velvetBase = {0.018f, 0.145f, 0.072f};   // emerald
static const V3 g_wallBase = {0.040f, 0.115f, 0.082f};
#endif
static void genVelvet() {
  makeMaterialTex(g_texA[TX_VELVET], g_texB[TX_VELVET], 512, 512, 0.9f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 fib = vnP(u * 220, v * 220, 220, 220, 3), fib2 = vnP(u * 90, v * 90, 90, 90, 5);
    f32 crush = fbmP(u * 4, v * 4, 4, 4, 3, 21);
    f32 brush = fbmP(u * 6, v * 2, 6, 2, 3, 33);
    V3 base = g_velvetBase;
    f32 k = 0.78f + 0.5f * crush + 0.12f * (fib - 0.5f) + 0.1f * (fib2 - 0.5f);
    V3 c = base * k; c.y *= 1.0f + 0.25f * (brush - 0.5f); c.z *= 1.0f + 0.15f * (brush - 0.5f);
    t.alb = c; t.rough = 0.72f; t.height = 0.5f * fib + 0.3f * fib2 + 0.6f * crush; t.aux = 0.5f + 0.5f * brush; t.cav = 0.85f + 0.15f * fib;
  });
}

// ------------------------------------------------------------------------------------------------ carpet (burgundy, woven ornament; u across width (1.1 m), v along (1.65 m repeat))
static void genCarpet() {
  makeMaterialTex(g_texA[TX_CARPET], g_texB[TX_CARPET], 1024, 1024, 1.0f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 ax = fabs_(u - 0.5f) * 2.0f;          // 0 centre .. 1 edge
    f32 mx = ax * 0.55f, my = (v - 0.5f) * 1.65f;   // metres from the pattern centre
    V3 burg = v3(0.30f, 0.030f, 0.045f), navy = v3(0.020f, 0.030f, 0.105f), gold = v3(0.62f, 0.40f, 0.11f), cream = v3(0.55f, 0.46f, 0.30f), rose = v3(0.44f, 0.07f, 0.09f);
    V3 c = burg; f32 h = 0;
    f32 wool = fbmP(u * 300, v * 450, 300, 450, 2, 5);
    if (ax > 0.80f) {                           // border
      f32 b = (ax - 0.80f) / 0.20f;
      c = navy;
      if (b < 0.10f || (b > 0.88f)) c = gold;
      else if (b > 0.14f && b < 0.30f) { f32 zz = fabs_(fract_(v * 22.0f) - 0.5f) * 2; c = (fabs_(b - 0.22f) * 18 < zz) ? cream : navy; }
      else if (b > 0.34f && b < 0.80f) {
        f32 px = (b - 0.57f) / 0.23f; f32 py = (fract_(v * 11.0f) - 0.5f) * 2;
        f32 d = fabs_(px) + fabs_(py) * 0.9f; f32 d2 = sqrt_(px * px + py * py);
        c = burg; if (d < 0.72f) c = rose; if (d < 0.5f) c = gold; if (d2 < 0.18f) c = navy; if (fabs_(d - 0.78f) < 0.05f) c = cream;
      }
      h = 0.3f;
    } else {
      // field: lozenge medallions + rosette lattice
      f32 cx = mx, cy = my;
      f32 dl = fabs_(cx) / 0.36f + fabs_(cy) / 0.80f;
      if (dl < 1.0f) {
        c = navy; h = 0.3f;
        if (dl > 0.90f) c = gold;
        if (dl > 0.70f && dl < 0.76f) c = cream;
        f32 ang = fatan2(cy, cx); f32 rr = sqrt_(cx * cx + cy * cy * 0.25f);
        f32 petal = 0.5f + 0.5f * fcos(ang * 8.0f);
        if (rr < 0.12f + 0.06f * petal) c = gold;
        if (rr < 0.06f) c = burg;
        if (dl < 0.62f && dl > 0.30f) { f32 s2 = fract_(rr * 7.5f); if (s2 < 0.18f) c = rose; }
      } else {
        // small rosettes on a diagonal lattice
        f32 gx = (cx + 10.0f) / 0.115f, gy = (cy + 10.0f) / 0.115f;
        f32 lx = fract_(gx) - 0.5f, ly = fract_(gy) - 0.5f; f32 ix = floor_(gx), iy = floor_(gy);
        bool alt = (((int)ix + (int)iy) & 1) != 0; f32 d = sqrt_(lx * lx + ly * ly);
        if (alt) { if (d < 0.22f) c = rose; if (d < 0.13f) c = gold; if (d < 0.05f) c = navy; }
        else { f32 dd = fabs_(lx) + fabs_(ly); if (dd < 0.2f) c = burg * 0.7f; if (dd < 0.12f) c = rose * 0.8f; }
        c = c * (1.0f - 0.18f * smoothstep(1.0f, 1.35f, dl));
      }
    }
    // woven look & wear
    f32 weave = 0.5f + 0.5f * fsin(v * 1.65f * 1000.f) * fsin(u * 1.1f * 1000.f);
    f32 wear = fbmP(u * 3, v * 5, 3, 5, 3, 77);
    c = c * (0.80f + 0.30f * wool) * (0.88f + 0.2f * wear);
    t.alb = c; t.rough = 0.92f; t.height = h * 0.4f + 0.5f * wool + 0.15f * weave; t.aux = 0.4f; t.cav = 0.8f + 0.2f * wool;
  });
}

// ------------------------------------------------------------------------------------------------ tablecloth: ivory linen damask
static void genCloth() {
  makeMaterialTex(g_texA[TX_CLOTH], g_texB[TX_CLOTH], 512, 512, 1.2f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    int tx = x >> 2, ty = y >> 2; bool over = ((tx + ty) & 1) != 0;
    f32 th = 0.5f + 0.5f * fsin((over ? x : y) * PI_F * 0.5f);
    f32 n = fbmP(u * 24, v * 24, 24, 24, 3, 8);
    f32 px = fract_(u * 2) - 0.5f, py = fract_(v * 2) - 0.5f; f32 d = fabs_(px) + fabs_(py); f32 ang = fatan2(py, px);
    f32 motif = (d < 0.26f && d > 0.20f) ? 1.f : 0.f; if (sqrt_(px * px + py * py) < 0.07f * (1.0f + 0.5f * fcos(ang * 8))) motif = 1;
    f32 leaf = smoothstep(0.012f, 0.0f, fabs_(sqrt_(px * px + py * py) - 0.12f - 0.02f * fsin(ang * 6)));
    motif = max_(motif, leaf * 0.8f);
    V3 c = v3(0.66f, 0.61f, 0.50f) * (0.95f + 0.04f * th + 0.06f * (n - 0.5f)) * (1.0f + 0.035f * motif);
    t.alb = c; t.rough = lerp(0.88f, 0.55f, motif); t.height = 0.12f * th + (over ? 0.06f : 0) + 0.1f * n; t.aux = 0.3f + 0.4f * motif; t.cav = 0.9f + 0.1f * th;
  });
}

// ------------------------------------------------------------------------------------------------ parquet (dark walnut strips along v; 1m x 2m tile)
static void genParquet() {
  makeMaterialTex(g_texA[TX_PARQUET], g_texB[TX_PARQUET], 512, 1024, 1.6f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 pu = u * 8; int row = (int)floor_(pu); f32 fu = pu - row;
    u32 hr = hash_u32((u32)row * 977 + 31); f32 off = h2f(hr) * 2.0f;      // joint offset along v
    f32 vv = v * 2.0f + off; f32 L = 0.9f; int seg = (int)floor_(vv / L); f32 fs = vv / L - seg;
    u32 hs = hash_u32(hr + (u32)seg * 131u + 5u); f32 tone = 0.7f + 0.6f * h2f(hs);
    f32 s1 = fbmP(u * 20, v * 6 * 2.0f, 20, 12, 4, hs & 255);
    f32 gap = smoothstep(0.03f, 0.0f, min_(fu, 1 - fu)); f32 joint = smoothstep(0.012f, 0.0f, min_(fs, 1 - fs));
    f32 ring = 0.5f + 0.5f * fsin((fu * 3 + 2.0f * fbmP(u * 8, v * 8, 8, 8, 2, hs & 63)) * TAU_F);
    V3 c = lerp(v3(0.060f, 0.028f, 0.014f), v3(0.20f, 0.10f, 0.05f), 0.5f * ring + 0.5f * s1) * tone;
    c = lerp(c, v3(0.01f, 0.005f, 0.003f), max_(gap, joint) * 0.9f);
    t.alb = c; t.rough = 0.2f + 0.12f * s1; t.height = 0.3f * s1 - 0.9f * max_(gap, joint); t.aux = 1; t.cav = 1 - 0.5f * max_(gap, joint);
  });
}

// ------------------------------------------------------------------------------------------------ brass (brushed, slightly oxidised in crevices)
static void genBrass() {
  makeMaterialTex(g_texA[TX_BRASS], g_texB[TX_BRASS], 256, 256, 1.4f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 sc = vnP(u * 6, v * 160, 6, 160, 2), sc2 = vnP(u * 3, v * 300, 3, 300, 4);
    f32 ox = fbmP(u * 6, v * 6, 6, 6, 3, 12);
    f32 patina = smoothstep(0.62f, 0.9f, ox);
    V3 c = v3(0.80f, 0.50f, 0.17f) * (0.88f + 0.14f * sc) ; c = lerp(c, v3(0.30f, 0.20f, 0.07f), patina * 0.55f);
    t.alb = c; t.rough = 0.26f + 0.18f * sc2 + 0.25f * patina; t.height = 0.3f * sc + 0.2f * sc2; t.aux = 1; t.cav = 1 - 0.4f * patina;
  });
}

// ------------------------------------------------------------------------------------------------ silk wall panel: deep green with gold Art-Nouveau stars
static void genWall() {
  makeMaterialTex(g_texA[TX_WALL], g_texB[TX_WALL], 512, 512, 0.8f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 n = fbmP(u * 40, v * 40, 40, 40, 3, 2);
    f32 sil = 0.5f + 0.5f * fsin(u * 512.f * PI_F * 0.5f);
    V3 c = g_wallBase * (0.85f + 0.3f * n); f32 gm = 0;
    for (int k = 0; k < 2; k++) {
      f32 px = fract_(u + k * 0.5f) - 0.5f, py = fract_(v + k * 0.5f) - 0.5f; f32 d = sqrt_(px * px + py * py), a = fatan2(py, px);
      f32 r = (k == 0 ? 0.13f : 0.07f) * (0.62f + 0.38f * fabs_(fcos(a * 4.0f)));
      if (d < r) gm = 1; if (k == 0 && fabs_(d - 0.22f) < 0.006f) gm = 1;
      if (k == 1 && fabs_(d - 0.12f - 0.01f * fsin(a * 8)) < 0.005f) gm = 1;
    }
    c = lerp(c, v3(0.60f, 0.40f, 0.12f), gm * 0.9f);
    t.alb = c; t.rough = lerp(0.45f, 0.35f, gm); t.height = 0.15f * sil + 0.2f * gm; t.aux = 0.7f - 0.3f * gm; t.cav = 1;
  });
}

static void genLeather() {
  makeMaterialTex(g_texA[TX_LEATHER], g_texB[TX_LEATHER], 256, 256, 2.0f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 d2; f32 d1 = worleyP(u * 24, v * 24, 24, 24, 3, &d2); f32 e = d2 - d1; f32 peb = smoothstep(0.0f, 0.22f, e);
    f32 n = fbmP(u * 8, v * 8, 8, 8, 3, 4);
    V3 c = v3(0.145f, 0.062f, 0.030f) * (0.8f + 0.35f * peb + 0.3f * (n - 0.5f));
    t.alb = c; t.rough = 0.38f + 0.2f * (1 - peb); t.height = peb * 0.8f; t.aux = 1; t.cav = 0.7f + 0.3f * peb;
  });
}

// ------------------------------------------------------------------------------------------------ paper: printed book spread / handwritten letter
static void genBook() {
  Tex& A = g_texA[TX_BOOK]; Tex& Bn = g_texB[TX_BOOK]; const int w = 512, h = 256;
  Canvas cv; cv.init(w, h); Rng r(77);
  for (int page = 0; page < 2; page++) {
    f32 x0 = page * 256 + 34, x1 = page * 256 + 222; f32 y = 28;
    cv.line(x0 + 30, y, x1 - 30, y, 2.2f); y += 14;      // title
    for (int ln = 0; ln < 26; ln++) {
      f32 x = x0 + ((ln == 0) ? 14 : 0); f32 yy = y + ln * 8.0f; if (yy > h - 26) break;
      if (ln > 0 && r.chance(0.1f)) continue;
      while (x < x1 - 4) { f32 wl = r.range(5, 20); if (x + wl > x1) wl = x1 - x; cv.line(x, yy, x + wl, yy, 0.8f); x += wl + 3.5f; }
    }
    cv.disc(x0 + 5, y + 5, 7);             // drop cap
    cv.line(page * 256 + 118, h - 14, page * 256 + 138, h - 14, 0.8f);
  }
  texAlloc(A, w, h); texAlloc(Bn, w, h);
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    f32 u = (f32)x / w, v = (f32)y / h; f32 ink = cv.a[y * w + x] * (1 / 255.f);
    f32 n = fbmP(u * 16, v * 8, 16, 8, 3, 6); f32 edge = smoothstep(0.0f, 0.15f, min_(fract_(u * 2), 1 - fract_(u * 2))) ;
    f32 gutter = smoothstep(0.0f, 0.06f, fabs_(u - 0.5f));
    V3 paper = v3(0.74f, 0.68f, 0.55f) * (0.9f + 0.15f * n) * (0.82f + 0.18f * edge) * (0.78f + 0.22f * gutter);
    V3 c = lerp(paper, v3(0.035f, 0.028f, 0.025f), ink * 0.92f);
    A.mip[0][y * w + x] = packRGBA(sqrt_(c.x), sqrt_(c.y), sqrt_(c.z), 0.75f - 0.2f * ink);
    Bn.mip[0][y * w + x] = packRGBA(0.5f, 0.5f, 1.0f - 0.2f * ink, 0.3f);
  }
  texMips(A); texMips(Bn);
}
static void genLetter() {
  Tex& A = g_texA[TX_LETTER]; Tex& Bn = g_texB[TX_LETTER]; const int w = 512, h = 512;
  Canvas cv; cv.init(w, h); Rng r(311);
  for (int ln = 0; ln < 17; ln++) {
    f32 base = 70 + ln * 23.0f; f32 x = 50; f32 phase = r.f() * 6; f32 end = ln == 16 ? 260 : 462 - r.range(0, 70);
    f32 px = x, py = base;
    while (x < end) {
      f32 step = r.range(2.0f, 5.0f); x += step;
      f32 amp = r.chance(0.18f) ? r.range(9, 15) : r.range(2.5f, 5.0f);
      f32 ny = base + amp * fsin(x * 0.55f + phase) * (r.chance(0.5f) ? 1 : -0.6f) + 2.0f * fsin(x * 0.03f + ln);
      if (r.chance(0.1f)) { x += r.range(6, 12); px = x; py = ny; continue; }
      cv.line(px, py, x, ny, 0.95f); px = x; py = ny;
    }
  }
  cv.line(50, 40, 160, 44, 1.5f); cv.line(52, 44, 150, 48, 1.2f);
  texAlloc(A, w, h); texAlloc(Bn, w, h);
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    f32 u = (f32)x / w, v = (f32)y / h; f32 ink = cv.a[y * w + x] * (1 / 255.f);
    f32 n = fbmP(u * 12, v * 12, 12, 12, 4, 6);
    f32 fold = smoothstep(0.004f, 0.0f, fabs_(v - 0.333f)) + smoothstep(0.004f, 0.0f, fabs_(v - 0.667f));
    f32 stain = smoothstep(0.66f, 0.9f, fbmP(u * 3, v * 3, 3, 3, 2, 9));
    V3 paper = v3(0.76f, 0.70f, 0.57f) * (0.88f + 0.2f * n) * (1 - 0.25f * stain) * (1 - 0.18f * fold);
    V3 c = lerp(paper, v3(0.012f, 0.014f, 0.035f), ink * 0.9f);
    A.mip[0][y * w + x] = packRGBA(sqrt_(c.x), sqrt_(c.y), sqrt_(c.z), 0.8f);
    Bn.mip[0][y * w + x] = packRGBA(0.5f, 0.5f - 0.1f * fold, 1.0f, 0.3f);
  }
  texMips(A); texMips(Bn);
}

// ------------------------------------------------------------------------------------------------ stained glass medallion tile (0.3 m): aux = leading
static void genStained() {
  makeMaterialTex(g_texA[TX_STAINED], g_texB[TX_STAINED], 512, 512, 0.5f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 px = fract_(u) - 0.5f, py = fract_(v) - 0.5f; f32 r = sqrt_(px * px + py * py), a = fatan2(py, px);
    f32 lead = 0; V3 c = v3(0.02f, 0.05f, 0.22f);
    f32 sect = (a + PI_F) / TAU_F * 8.0f; f32 fs = fract_(sect); int si = (int)floor_(sect);
    f32 ringId = r < 0.09f ? 0 : (r < 0.20f ? 1 : (r < 0.33f ? 2 : 3));
    V3 amber = v3(0.75f, 0.34f, 0.04f), teal = v3(0.02f, 0.38f, 0.34f), ruby = v3(0.52f, 0.025f, 0.06f), blue = v3(0.02f, 0.07f, 0.34f), violet = v3(0.22f, 0.04f, 0.38f), gold = v3(0.8f, 0.58f, 0.1f);
    if (ringId == 0) { c = amber; if (r < 0.03f) c = gold; }
    else if (ringId == 1) c = (si & 1) ? teal : blue;
    else if (ringId == 2) c = (si & 1) ? ruby : violet;
    else {
      c = blue * 0.7f; f32 qx = fabs_(px), qy = fabs_(py);
      if (fabs_(qx - 0.40f) + fabs_(qy - 0.40f) < 0.07f) c = amber;
    }
    f32 w = 0.0075f;
    if (fabs_(r - 0.09f) < w || fabs_(r - 0.20f) < w || fabs_(r - 0.33f) < w) lead = 1;
    if (ringId > 0 && ringId < 3 && fabs_(fs - 0.5f) * 2 * r * 3.14159f * 2 / 8.0f * 8 < 0.012f * 8 * 0.0f + 0.0f) lead = lead;
    if (ringId == 1 || ringId == 2) { f32 dd = min_(fs, 1 - fs) * (TAU_F / 8.0f) * r; if (dd < w) lead = 1; }
    if (r > 0.33f) { f32 qx = fabs_(px), qy = fabs_(py); if (fabs_(fabs_(qx - 0.40f) + fabs_(qy - 0.40f) - 0.07f) < w) lead = 1; }
    f32 n = fbmP(u * 20, v * 20, 20, 20, 3, 14);
    c = c * (0.75f + 0.5f * n);
    c = lerp(c, v3(0.01f, 0.01f, 0.012f), lead);
    t.alb = c; t.rough = lerp(0.06f, 0.4f, lead); t.height = -lead * 0.5f + 0.1f * n; t.aux = lead; t.cav = 1 - 0.3f * lead;
  });
}

static void genMirror() {
  makeMaterialTex(g_texA[TX_MIRROR], g_texB[TX_MIRROR], 512, 512, 0.5f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 e = min_(min_(u, 1 - u) * 0.76f, min_(v, 1 - v) * 1.0f);      // metres from edge
    f32 frost = smoothstep(0.075f, 0.055f, e);
    f32 n = fbmP(u * 90, v * 90, 90, 90, 2, 3);
    f32 bd = fabs_(e - 0.095f); f32 ln = smoothstep(0.004f, 0.0f, bd);
    // little etched stars along the border
    f32 sx = fract_(u * 0.76f / 0.06f) - 0.5f, sy = fract_(e / 0.06f) - 0.5f; f32 star = (e < 0.05f && e > 0.01f && sqrt_(sx * sx + sy * sy) < 0.16f) ? 1.f : 0.f;
    f32 etch = max_(max_(frost * (0.5f + 0.5f * n), ln), star * 0.7f);
    t.alb = v3(0.75f, 0.78f, 0.80f); t.rough = lerp(0.012f, 0.6f, etch); t.height = etch * 0.3f; t.aux = 1.0f - 0.8f * etch; t.cav = 1;
  });
}

static void genBoard() {
  makeMaterialTex(g_texA[TX_BOARD], g_texB[TX_BOARD], 256, 256, 1.0f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    int cx = (int)floor_(u * 8), cy = (int)floor_(v * 8); bool l = ((cx + cy) & 1) == 0; f32 n = fbmP(u * 6, v * 40, 6, 40, 3, 4 + l);
    V3 c = l ? v3(0.46f, 0.34f, 0.19f) * (0.85f + 0.3f * n) : v3(0.050f, 0.026f, 0.016f) * (0.7f + 0.6f * n);
    f32 gap = smoothstep(0.004f, 0.0f, min_(fract_(u * 8), 1 - fract_(u * 8))) + smoothstep(0.004f, 0.0f, min_(fract_(v * 8), 1 - fract_(v * 8)));
    t.alb = c * (1 - 0.3f * min_(gap, 1.0f)); t.rough = 0.3f; t.height = 0.2f * n - 0.3f * gap; t.aux = 1; t.cav = 1;
  });
}

static void genWatch() {
  makeMaterialTex(g_texA[TX_WATCH], g_texB[TX_WATCH], 128, 128, 0.5f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 px = u - 0.5f, py = v - 0.5f; f32 r = sqrt_(px * px + py * py) * 2.0f, a = fatan2(px, -py);   // a: 0 at 12 o'clock, clockwise
    V3 c = v3(0.70f, 0.66f, 0.55f); f32 ink = 0;
    if (r > 0.86f && r < 0.90f) ink = 1;
    f32 tickA = fract_(a / TAU_F * 12 + 0.5f) - 0.5f; if (r > 0.74f && r < 0.86f && fabs_(tickA) * r * 0.5f < 0.012f) ink = 1;
    // hands at ten past ten
    auto hand = [&](f32 ang, f32 len, f32 wd) { f32 hx = fsin(ang), hy = -fcos(ang); f32 pr = px * 2 * hx + py * 2 * hy, pc = -px * 2 * hy + py * 2 * hx; if (pr > -0.1f && pr < len && fabs_(pc) < wd * (1 - pr / len * 0.6f)) ink = 1; };
    hand(PI_F * 2 * (10.0f / 12 + 8.0f / 720), 0.5f, 0.035f); hand(PI_F * 2 * (8.0f / 60), 0.72f, 0.022f);
    if (r < 0.06f) ink = 1;
    c = lerp(c, v3(0.02f, 0.02f, 0.02f), ink);
    if (r > 0.94f) c = v3(0.8f, 0.55f, 0.15f);
    t.alb = c; t.rough = 0.25f; t.height = 0; t.aux = 1; t.cav = 1;
  });
}

static void genFrost() {
  makeMaterialTex(g_texA[TX_FROST], g_texB[TX_FROST], 512, 512, 0.0f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 wx = fbmP(u * 4, v * 4, 4, 4, 3, 1), wy = fbmP(u * 4 + 7, v * 4 + 3, 4, 4, 3, 2);
    f32 qx = u * 6 + 1.6f * (wx - 0.5f), qy = v * 6 + 1.6f * (wy - 0.5f);
    f32 d2; f32 d1 = worleyP(qx * 3, qy * 3, 18, 18, 9, &d2);
    f32 fern = smoothstep(0.30f, 0.0f, d2 - d1);
    f32 fine = fbmP(u * 64, v * 64, 64, 64, 3, 5);
    f32 cry = max_(fern, smoothstep(0.55f, 0.85f, fine) * 0.6f);
    t.alb = v3(cry, cry, cry); t.rough = 0.5f; t.height = 0; t.aux = fine; t.cav = 1;
  });
}

// ------------------------------------------------------------------------------------------------ ceiling: midnight-blue lacquer with gold constellations (4096 x 1024: 16 m x 3.2 m)
static void genCeiling() {
  const int w = 4096, h = 1024; Tex& A = g_texA[TX_CEILING]; texAlloc(A, w, h); Tex& Bn = g_texB[TX_CEILING]; texAlloc(Bn, 4, 4);
  for (int i = 0; i < 16; i++) Bn.mip[0][i] = packRGBA(0.5f, 0.5f, 1, 0); texMips(Bn);
  Canvas cv; cv.init(w, h); Rng r(2024);
  const f32 pxm = w / 16.0f, pym = h / 3.2f;         // pixels per metre
  auto X = [&](f32 zmeters) { return (zmeters + 8.0f) * pxm; };
  auto Y = [&](f32 arc) { return (arc + 1.6f) * pym; };
  // central medallions (zodiac-wheel style) in every bay, and little stars
  for (int bay = 0; bay < NBAY; bay++) {
    f32 cz = bayZ(bay); f32 cx = X(cz), cy = Y(0.0f);
    for (int ring = 0; ring < 2; ring++) {
      f32 R = (ring ? 0.50f : 0.62f); int seg = 96; f32 pxr = R * pxm, pyr = R * pym;
      for (int i = 0; i < seg; i++) { f32 a0 = TAU_F * i / seg, a1 = TAU_F * (i + 1) / seg; cv.line(cx + fcos(a0) * pxr, cy + fsin(a0) * pyr * 0.0f + fsin(a0) * R * pym, cx + fcos(a1) * pxr, cy + fsin(a1) * R * pym, ring ? 0.8f : 1.3f); }
    }
    for (int i = 0; i < 12; i++) { f32 a = TAU_F * i / 12; f32 R0 = 0.50f, R1 = 0.62f; cv.line(cx + fcos(a) * R0 * pxm, cy + fsin(a) * R0 * pym, cx + fcos(a) * R1 * pxm, cy + fsin(a) * R1 * pym, 0.9f); }
    for (int i = 0; i < 8; i++) { f32 a = TAU_F * i / 8 + 0.39f; f32 R = 0.36f; cv.line(cx, cy, cx + fcos(a) * R * pxm, cy + fsin(a) * R * pym, 0.7f); cv.sparkle(cx + fcos(a) * R * pxm, cy + fsin(a) * R * pym, 5.0f); }
    cv.disc(cx, cy, 7.0f); cv.sparkle(cx, cy, 13.0f);
    // crescent moon next to the medallion
    f32 mx = cx + (bay & 1 ? 1 : -1) * 0.85f * pxm, my = cy + 0.0f;
    for (int y = (int)(my - 26); y < (int)(my + 26); y++) for (int x = (int)(mx - 26); x < (int)(mx + 26); x++) {
      f32 dx = x - mx, dy = y - my, d1 = sqrt_(dx * dx + dy * dy), d2 = sqrt_((dx - 9) * (dx - 9) + dy * dy); if (d1 < 20 && d2 > 17) cv.put(x, y, (20 - d1 + 0.5f), false);
    }
    // constellations on both sides of the apex
    for (int side = -1; side <= 1; side += 2) {
      int nst = 5 + r.irange(0, 4); f32 prevx = 0, prevy = 0;
      f32 baseA = side * r.range(0.65f, 1.35f), baseZ = cz + r.range(-0.9f, 0.9f);
      for (int s = 0; s < nst; s++) {
        f32 sz = baseZ + r.range(-0.45f, 0.45f), sa = baseA + r.range(-0.28f, 0.28f); f32 sx = X(sz), sy = Y(sa);
        cv.sparkle(sx, sy, r.range(4.0f, 9.0f));
        if (s) cv.line(prevx, prevy, sx, sy, 0.75f);
        prevx = sx; prevy = sy;
      }
    }
  }
  for (int i = 0; i < 700; i++) { f32 x = r.f() * w, y = r.f() * h; cv.disc(x, y, r.range(0.7f, 1.8f)); }
  for (int i = 0; i < 90; i++) { f32 x = r.f() * w, y = r.f() * h; cv.sparkle(x, y, r.range(3, 6)); }
  { // widen the gold inlay (3x3 max, separable) so that fine lines survive at low resolution
    u8* tmp = aalloc<u8>((size_t)w * h);
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { u8 m = cv.a[y * w + x]; if (x > 0 && cv.a[y * w + x - 1] > m) m = cv.a[y * w + x - 1]; if (x < w - 1 && cv.a[y * w + x + 1] > m) m = cv.a[y * w + x + 1]; tmp[y * w + x] = m; }
    for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) { u8 m = tmp[y * w + x]; if (y > 0 && tmp[(y - 1) * w + x] > m) m = tmp[(y - 1) * w + x]; if (y < h - 1 && tmp[(y + 1) * w + x] > m) m = tmp[(y + 1) * w + x]; cv.a[y * w + x] = m; }
  }
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    f32 u = (f32)x / w, v = (f32)y / h; f32 g = cv.a[y * w + x] * (1 / 255.f);
    f32 cen = 1.0f - fabs_(v - 0.5f) * 2;
    f32 n = fbmP(u * 40, v * 10, 40, 10, 3, 3);
    V3 lac = lerp(v3(0.022f, 0.036f, 0.125f), v3(0.050f, 0.090f, 0.300f), cen * cen) * (0.85f + 0.3f * n);
    V3 c = lerp(lac, v3(0.85f, 0.58f, 0.18f), g);
    A.mip[0][y * w + x] = packRGBA(sqrt_(c.x), sqrt_(c.y), sqrt_(c.z), lerp(0.10f, 0.32f, g));
  }
  texMips(A);
}


// ------------------------------------------------------------------------------------------------ track plan of the ring line (hand-inked on aged paper, 1024 x 544 for 1.15 x 0.61 m)
static void genPlan() {
  const int w = 1024, h = 544; Canvas ink, red, thick;
  ink.init(w, h); red.init(w, h); thick.init(w, h);
  // frame and fine grid
  ink.line(14, 14, w - 14, 14, 1.6f); ink.line(14, h - 14, w - 14, h - 14, 1.6f); ink.line(14, 14, 14, h - 14, 1.6f); ink.line(w - 14, 14, w - 14, h - 14, 1.6f);
  for (int i = 1; i < 16; i++) ink.line(14 + i * (w - 28) / 16.f, 14, 14 + i * (w - 28) / 16.f, 24, 1.0f);
  for (int i = 1; i < 9; i++) ink.line(14, 14 + i * (h - 28) / 9.f, 24, 14 + i * (h - 28) / 9.f, 1.0f);
  // the ring: a rounded loop, drawn as a double rail
  const int N = 160; f32 cx = w * 0.5f, cy = h * 0.52f, rx = w * 0.36f, ry = h * 0.30f;
  f32 px[N + 1], py[N + 1];
  for (int i = 0; i <= N; i++) { f32 a = TAU_F * i / N; f32 e = 0.18f; f32 ca = fcos(a), sa = fsin(a);
    f32 sx = ca < 0 ? -1.f : 1.f, sy = sa < 0 ? -1.f : 1.f;
    px[i] = cx + rx * sx * fpow(fabs_(ca), 1.0f - e); py[i] = cy + ry * sy * fpow(fabs_(sa), 1.0f - e); }
  for (int i = 0; i < N; i++) {
    f32 dx = px[i + 1] - px[i], dy = py[i + 1] - py[i]; f32 L = sqrt_(dx * dx + dy * dy) + 1e-6f; f32 nx = -dy / L * 3.0f, ny = dx / L * 3.0f;
    ink.line(px[i] + nx, py[i] + ny, px[i + 1] + nx, py[i + 1] + ny, 1.1f); ink.line(px[i] - nx, py[i] - ny, px[i + 1] - nx, py[i + 1] - ny, 1.1f);
    if ((i & 3) == 0) ink.line(px[i] + nx * 1.8f, py[i] + ny * 1.8f, px[i] - nx * 1.8f, py[i] - ny * 1.8f, 0.9f);    // sleepers
  }
  // the tunnel: a thick bar over the upper left of the ring
  for (int i = 18; i < 44; i++) thick.line(px[i], py[i] - 9, px[i + 1], py[i + 1] - 9, 3.2f);
  // 24 stations as tick marks around the ring
  for (int i = 0; i < 24; i++) { int k = i * N / 24; f32 dx = px[k + 1] - px[k], dy = py[k + 1] - py[k]; f32 L = sqrt_(dx * dx + dy * dy) + 1e-6f; f32 nx = -dy / L, ny = dx / L;
    ink.line(px[k] + nx * 10, py[k] + ny * 10, px[k] + nx * 22, py[k] + ny * 22, 1.2f); ink.disc(px[k] + nx * 25, py[k] + ny * 25, 3.0f); }
  // a siding with switch 7 on the lower right, marked in red
  int ks = N * 3 / 8; f32 sx0 = px[ks], sy0 = py[ks];
  ink.line(sx0, sy0, sx0 + 70, sy0 + 46, 1.6f); ink.line(sx0 + 70, sy0 + 46, sx0 + 150, sy0 + 46, 1.6f); ink.line(sx0 + 150, sy0 + 40, sx0 + 150, sy0 + 52, 1.6f);
  red.disc(sx0, sy0, 12.0f); for (int i = 0; i < 40; i++) { f32 a = TAU_F * i / 40; red.disc(sx0 + fcos(a) * 24, sy0 + fsin(a) * 24, 1.7f); }
  red.line(sx0 + 34, sy0 - 52, sx0 + 62, sy0 - 52, 2.2f); red.line(sx0 + 62, sy0 - 52, sx0 + 46, sy0 - 22, 2.2f);   // a hand-drawn 7
  red.line(sx0 + 22, sy0 - 20, sx0 + 38, sy0 - 40, 1.2f);
  // little ink notes
  for (int i = 0; i < 9; i++) { f32 yy = 70 + i * 11; ink.line(40, yy, 40 + 90 + 26 * ((i * 7) % 5), yy, 0.9f); }
  makeMaterialTex(g_texA[TX_PLAN], g_texB[TX_PLAN], w, h, 0.8f, [&](int x, int y, f32 u, f32 v, TexTexel& t) {
    f32 n = fbmP(u * 12, v * 8, 12, 8, 4, 3), fib = vnP(u * 300, v * 200, 300, 200, 4);
    V3 paper = v3(0.50f, 0.43f, 0.29f) * (0.82f + 0.30f * n + 0.06f * (fib - 0.5f));
    f32 edge = smoothstep(0.0f, 0.08f, min_(min_(u, 1 - u), min_(v, 1 - v)) * 2.0f); paper = paper * (0.78f + 0.22f * edge);   // foxing towards the edges
    f32 gi = ink.a[y * w + x] * (1 / 255.f), gt = thick.a[y * w + x] * (1 / 255.f), gr = red.a[y * w + x] * (1 / 255.f);
    V3 c = lerp(paper, v3(0.025f, 0.02f, 0.025f), max_(gi, gt) * 0.92f); c = lerp(c, v3(0.50f, 0.030f, 0.030f), gr);
    t.alb = c; t.rough = 0.72f; t.height = 0.15f * fib - 0.1f * max_(gi, gr); t.aux = 1; t.cav = 1;
  }, false);
}

static void matMapSet(int m, int tex, f32 mu, f32 mv, f32 ou, f32 ov, V3 tint = v3(1, 1, 1)) { g_map[m].tex = tex; g_map[m].mu = mu; g_map[m].mv = mv; g_map[m].ou = ou; g_map[m].ov = ov; g_map[m].tint = tint; }

static void texMapInit() {
  for (int i = 0; i < MAT_COUNT; i++) { g_map[i].tex = -1; g_map[i].tint = v3(1, 1, 1); g_map[i].mu = g_map[i].mv = 1; g_map[i].ou = g_map[i].ov = 0; }
  matMapSet(MAT_WOOD, TX_WOOD, 1, 1, 0, 0); matMapSet(MAT_WOOD_DARK, TX_WOOD, 1.7f, 1.7f, 0.3f, 0.2f, v3(0.42f, 0.4f, 0.4f));
  matMapSet(MAT_VELVET, TX_VELVET, 11, 11, 0, 0); matMapSet(MAT_CURTAIN, TX_VELVET, 9, 9, 0.2f, 0.1f, v3(0.72f, 0.72f, 0.72f));
  matMapSet(MAT_CARPET, TX_CARPET, 1.0f / 1.1f, 1.0f / 1.65f, 0, 0);
  matMapSet(MAT_CLOTH, TX_CLOTH, 3, 3, 0, 0); matMapSet(MAT_NAPKIN, TX_CLOTH, 6, 6, 0.1f, 0.3f, v3(0.98f, 0.96f, 0.92f));
  matMapSet(MAT_PARQUET, TX_PARQUET, 1, 0.5f, 0.5f, 0);
  matMapSet(MAT_CEILING, TX_CEILING, 1.0f / 16.0f, 1.0f / 3.2f, 0.5f, 0.5f);
  matMapSet(MAT_BRASS, TX_BRASS, 6, 6, 0, 0); matMapSet(MAT_GOLD, TX_BRASS, 9, 9, 0.2f, 0.4f, v3(1.0f, 0.93f, 0.85f));
  matMapSet(MAT_WALL, TX_WALL, 6, 6, 0, 0); matMapSet(MAT_LEATHER, TX_LEATHER, 8, 8, 0, 0);
  matMapSet(MAT_BOOK, TX_LEATHER, 16, 16, 0, 0, v3(0.5f, 0.45f, 0.5f));
  matMapSet(MAT_PAPER, TX_BOOK, 1, 1, 0, 0); matMapSet(MAT_LETTER, TX_LETTER, 1, 1, 0, 0);
  matMapSet(MAT_STAINED, TX_STAINED, 1.0f / 0.3f, 1.0f / 0.3f, 0, 0);
  matMapSet(MAT_MIRROR, TX_MIRROR, 1.0f / 0.76f, 1.0f / 1.0f, 0, 0);
  matMapSet(MAT_PLAN, TX_PLAN, 1.0f / 1.10f, 1.0f / 0.58f, 0, 0);
  matMapSet(MAT_UNIFORM, TX_CLOTH, 7, 7, 0.1f, 0.2f, v3(0.085f, 0.125f, 0.29f));
  matMapSet(MAT_BOARD, TX_BOARD, 1, 1, 0, 0); matMapSet(MAT_WATCH, TX_WATCH, 1.0f / 0.047f, 1.0f / 0.047f, 0.5f, 0.5f);
}

static void texFinish() { texMapInit(); }
static void texInit() {
  gfxInit(); matInit();
  genWood(); genVelvet(); genCarpet(); genCloth(); genParquet(); genBrass(); genWall(); genLeather(); genBook(); genLetter(); genStained(); genMirror(); genBoard(); genWatch(); genFrost(); genCeiling(); genPlan();
  texMapInit();
}
