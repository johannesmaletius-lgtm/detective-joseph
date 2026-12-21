// Texture storage (RGBA8 + mips), sampling, authoring helpers.
#pragma once
#include "core.h"

struct Tex {
  int w, h, nm; u32* mip[13]; int mw[13], mh[13];
};

static inline u32 packRGBA(f32 r, f32 g, f32 b, f32 a) {
  return (u32)(sat(r) * 255.f + 0.5f) | ((u32)(sat(g) * 255.f + 0.5f) << 8) | ((u32)(sat(b) * 255.f + 0.5f) << 16) | ((u32)(sat(a) * 255.f + 0.5f) << 24);
}
static f32 g_u8f[256];
static void gfxInit() { for (int i = 0; i < 256; i++) g_u8f[i] = (f32)i * (1.0f / 255.0f); }

static void texAlloc(Tex& t, int w, int h) {
  t.w = w; t.h = h; t.nm = 1; t.mw[0] = w; t.mh[0] = h; t.mip[0] = aalloc<u32>((size_t)w * h);
}
static void texMips(Tex& t) {
  int w = t.w, h = t.h, n = 1;
  while (w > 1 && h > 1 && n < 12) {
    int nw = w / 2, nh = h / 2; u32* src = t.mip[n - 1]; u32* dst = aalloc<u32>((size_t)nw * nh);
    for (int y = 0; y < nh; y++) for (int x = 0; x < nw; x++) {
      u32 a = src[(2 * y) * w + 2 * x], b = src[(2 * y) * w + 2 * x + 1], c = src[(2 * y + 1) * w + 2 * x], d = src[(2 * y + 1) * w + 2 * x + 1];
      u32 o = 0;
      for (int ch = 0; ch < 4; ch++) { u32 s = ((a >> (8 * ch)) & 255) + ((b >> (8 * ch)) & 255) + ((c >> (8 * ch)) & 255) + ((d >> (8 * ch)) & 255); o |= ((s + 2) >> 2) << (8 * ch); }
      dst[y * nw + x] = o;
    }
    t.mip[n] = dst; t.mw[n] = nw; t.mh[n] = nh; n++; w = nw; h = nh;
  }
  t.nm = n;
}

// bilinear fetch at one mip level, wrap (pow2 dims) or clamp
template <bool WRAPV>
static inline void fetchBilinear(const Tex& t, int m, f32 u, f32 v, f32* o) {
  int w = t.mw[m], h = t.mh[m];
  f32 x = u * w - 0.5f, y = v * h - 0.5f; f32 fx0 = floor_(x), fy0 = floor_(y);
  f32 tx = x - fx0, ty = y - fy0; int x0 = (int)fx0, y0 = (int)fy0, x1 = x0 + 1, y1 = y0 + 1;
  x0 &= (w - 1); x1 &= (w - 1);
  if (WRAPV) { y0 &= (h - 1); y1 &= (h - 1); } else { y0 = iclamp(y0, 0, h - 1); y1 = iclamp(y1, 0, h - 1); }
  const u32* p = t.mip[m];
  u32 a = p[y0 * w + x0], b = p[y0 * w + x1], c = p[y1 * w + x0], d = p[y1 * w + x1];
  f32 w00 = (1 - tx) * (1 - ty), w10 = tx * (1 - ty), w01 = (1 - tx) * ty, w11 = tx * ty;
  o[0] = (g_u8f[a & 255] * w00 + g_u8f[b & 255] * w10 + g_u8f[c & 255] * w01 + g_u8f[d & 255] * w11);
  o[1] = (g_u8f[(a >> 8) & 255] * w00 + g_u8f[(b >> 8) & 255] * w10 + g_u8f[(c >> 8) & 255] * w01 + g_u8f[(d >> 8) & 255] * w11);
  o[2] = (g_u8f[(a >> 16) & 255] * w00 + g_u8f[(b >> 16) & 255] * w10 + g_u8f[(c >> 16) & 255] * w01 + g_u8f[(d >> 16) & 255] * w11);
  o[3] = (g_u8f[a >> 24] * w00 + g_u8f[b >> 24] * w10 + g_u8f[c >> 24] * w01 + g_u8f[d >> 24] * w11);
}
template <bool WRAPV = true>
static inline void texSample(const Tex& t, f32 u, f32 v, f32 lod, f32* o) {
  if (lod <= 0) { fetchBilinear<WRAPV>(t, 0, u, v, o); return; }
  if (lod >= (f32)(t.nm - 1)) { fetchBilinear<WRAPV>(t, t.nm - 1, u, v, o); return; }
  int m = (int)lod; f32 fr = lod - (f32)m;
  fetchBilinear<WRAPV>(t, m, u, v, o);
  if (fr > 0.08f) { f32 q[4]; fetchBilinear<WRAPV>(t, m + 1, u, v, q); for (int i = 0; i < 4; i++) o[i] += (q[i] - o[i]) * fr; }
}

// ---------------------------------------------------------------- tileable noise helpers for authoring
static inline u32 hashp(int x, int y, int px, int py, u32 seed) {
  x %= px; if (x < 0) x += px; y %= py; if (y < 0) y += py; return hash2i(x + (int)seed * 131, y + (int)seed * 977);
}
static inline f32 vnP(f32 x, f32 y, int px, int py, u32 seed = 0) {
  f32 fx = floor_(x), fy = floor_(y); int ix = (int)fx, iy = (int)fy; f32 tx = qintic(x - fx), ty = qintic(y - fy);
  f32 a = h2f(hashp(ix, iy, px, py, seed)), b = h2f(hashp(ix + 1, iy, px, py, seed)), c = h2f(hashp(ix, iy + 1, px, py, seed)), d = h2f(hashp(ix + 1, iy + 1, px, py, seed));
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}
static inline f32 fbmP(f32 x, f32 y, int px, int py, int oct, u32 seed = 0, f32 gain = 0.5f) {
  f32 s = 0, a = 0.5f, n = 0;
  for (int i = 0; i < oct; i++) { s += a * vnP(x, y, px, py, seed + i * 17); n += a; x *= 2; y *= 2; px *= 2; py *= 2; a *= gain; }
  return s / n;
}
// worley (cellular) distance, tileable
static inline f32 worleyP(f32 x, f32 y, int px, int py, u32 seed, f32* d2out = 0) {
  int ix = (int)floor_(x), iy = (int)floor_(y); f32 fx = x - ix, fy = y - iy; f32 d1 = 9, d2 = 9;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    u32 h = hashp(ix + i, iy + j, px, py, seed); f32 rx = h2f(h) , ry = h2f(hash_u32(h + 1));
    f32 dx = i + rx - fx, dy = j + ry - fy; f32 d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  if (d2out) *d2out = sqrt_(d2);
  return sqrt_(d1);
}

// Two-map authoring: A = albedo(gamma2)+roughness, B = normal.xy + cavity + aux
struct TexTexel { V3 alb; f32 rough; f32 height; f32 aux; f32 cav; };
static TexTexel* g_texScratch = 0;
template <class F>
static void makeMaterialTex(Tex& A, Tex& Bn, int w, int h, f32 bumpScale, F fn, bool tileV = true) {
  texAlloc(A, w, h); texAlloc(Bn, w, h);
  if (!g_texScratch) g_texScratch = aalloc<TexTexel>((size_t)1 << 20);
  TexTexel* tx = g_texScratch;
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    TexTexel t; t.cav = 1; t.aux = 0; t.rough = 0.5f; t.height = 0; t.alb = v3(0.5f, 0.5f, 0.5f);
    fn(x, y, (f32)x / w, (f32)y / h, t); tx[y * w + x] = t;
  }
  for (int y = 0; y < h; y++) for (int x = 0; x < w; x++) {
    int xl = (x - 1 + w) % w, xr = (x + 1) % w, yu = tileV ? (y - 1 + h) % h : imax(y - 1, 0), yd = tileV ? (y + 1) % h : imin(y + 1, h - 1);
    f32 dx = (tx[y * w + xr].height - tx[y * w + xl].height) * bumpScale, dy = (tx[yd * w + x].height - tx[yu * w + x].height) * bumpScale;
    V3 n = norm(v3(-dx, -dy, 1.0f));
    const TexTexel& t = tx[y * w + x];
    A.mip[0][y * w + x] = packRGBA(sqrt_(max_(t.alb.x, 0.f)), sqrt_(max_(t.alb.y, 0.f)), sqrt_(max_(t.alb.z, 0.f)), t.rough);
    Bn.mip[0][y * w + x] = packRGBA(n.x * 0.5f + 0.5f, n.y * 0.5f + 0.5f, t.cav, t.aux);
  }
  texMips(A); texMips(Bn);
}
