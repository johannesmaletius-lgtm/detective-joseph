// Post-processing: particles (steam, dust), TAA, bloom, auto-exposure, filmic grade, grain, vignette.
#pragma once
#include "render.h"

struct Post {
  int W, H;
  V3* hist; V3* cur; V3* tmp; V3* bsum; f32* vg; int vgW, vgH; V3* bl[4]; int bw[4], bh[4]; bool haveHist; Camera prevCam; f32 prevJx, prevJy;
  f32 exposure; f32 expSmoothed;
};

static void postInit(Post& P, int W, int H) {
  P.W = W; P.H = H; P.hist = aalloc<V3>(W * H); P.cur = aalloc<V3>(W * H); P.tmp = aalloc<V3>(W * H); P.bsum = aalloc<V3>(((W + 1) / 2) * ((H + 1) / 2)); P.vg = aalloc<f32>(W * H); P.vgW = P.vgH = 0;
  int w = W, h = H; for (int i = 0; i < 4; i++) { w = (w + 1) / 2; h = (h + 1) / 2; P.bw[i] = w; P.bh[i] = h; P.bl[i] = aalloc<V3>(w * h); }
  P.haveHist = false; P.exposure = 1.0f; P.expSmoothed = 1.0f;
}

// ---------------------------------------------------------------- particles (additive soft billboards, depth tested)
struct Particle { V3 p; f32 r; V3 c; f32 a; };
static Particle g_part[4096]; static int g_npart = 0;

static void splat(Targets& T, const Camera& cam, V3 p, f32 r, V3 col, f32 alpha) {
  V3 rel = p - cam.pos; f32 zv = dot(rel, cam.fwd); if (zv < 0.1f) return;
  Frame& F = T.F; f32 inv = 1.0f / zv; f32 sx = F.cx + dot(rel, cam.right) * inv * F.fx, sy = F.cy - dot(rel, cam.up) * inv * F.fy; f32 pr = r * inv * F.fx;
  if (pr < 0.3f) { pr = 0.3f; alpha *= 0.5f; }
  int x0 = (int)floor_(sx - pr), x1 = (int)floor_(sx + pr) + 1, y0 = (int)floor_(sy - pr), y1 = (int)floor_(sy + pr) + 1;
  x0 = imax(x0, 0); y0 = imax(y0, 0); x1 = imin(x1, T.W - 1); y1 = imin(y1, T.H - 1);
  f32 ipr = 1.0f / pr;
  for (int y = y0; y <= y1; y++) for (int x = x0; x <= x1; x++) {
    int i = y * T.W + x; if (T.id[i] && T.z[i] > inv * 1.0f) continue;   // behind opaque (1/w larger = nearer)
    f32 dx = (x + 0.5f - sx) * ipr, dy = (y + 0.5f - sy) * ipr; f32 q = dx * dx + dy * dy; if (q >= 1) continue;
    f32 w = (1 - q); w = w * w * alpha;
    T.col[i] = T.col[i] * (1.0f - clamp_(w, 0.f, 1.f)) + col * w;
  }
}

static void drawParticles(Targets& T, const Camera& cam, f32 t) {
  // steam wisps rising from cups and pots
  for (u32 e = 0; e < g_steam.n; e++) {
    V3 base = g_steam[e];
    for (int k = 0; k < 14; k++) {
      f32 life = 3.2f; f32 age = fract_(t / life + (f32)k / 14.0f + (f32)e * 0.37f); f32 a = age * life;
      f32 sw = vnoise(t * 0.5f + (f32)(k * 7 + e * 13), age * 3.f);
      V3 p = base + v3((sw - 0.5f) * 0.05f * age + 0.012f * fsin(a * 2.3f + (f32)k), 0.055f * age * 2.2f + 0.02f * age * age, 0.012f * fsin(a * 1.7f + (f32)(k * 2)));
      f32 r = 0.008f + 0.028f * age; f32 al = 0.35f * fsin(age * PI_F) * (1.0f - age * 0.4f);
      splat(T, cam, p, r, v3(0.95f, 0.80f, 0.62f) * 0.55f, al * 0.55f);
    }
  }
  // drifting dust motes catching the lamp light
  for (int i = 0; i < 260; i++) {
    u32 h = hash_u32((u32)i * 2654435761u + 77);
    V3 b = v3((h2f(h) - 0.5f) * 2.6f, 0.4f + h2f(hash_u32(h + 1)) * 2.2f, (h2f(hash_u32(h + 2)) - 0.5f) * 15.0f);
    V3 p = b + v3(0.12f * fsin(t * 0.13f + (f32)i) + 0.05f * fsin(t * 0.37f + (f32)i * 1.3f), 0.06f * fsin(t * 0.21f + (f32)(i * 3)) - 0.01f * t * 0.0f, 0.10f * fsin(t * 0.17f + (f32)(i * 5)));
    // lit by the nearest pendant / lamp: brightness from distance to lamp positions
    f32 lit = 0;
    for (int k = 0; k < 5; k++) { V3 lp = v3(0, APEX - 0.55f, -4.8f + 2.4f * k); f32 d2 = len2(p - lp); lit += 0.6f / (0.6f + d2); }
    f32 tw = 0.5f + 0.5f * fsin(t * (0.7f + h2f(hash_u32(h + 3))) + (f32)i);
    f32 mw = windowMoon(p, norm(g_moonDir)); lit += mw * 1.2f;
    splat(T, cam, p, 0.004f, v3(1.0f, 0.82f, 0.6f) * (0.7f + 2.0f * lit), 0.9f * tw * clamp_(lit * 0.7f, 0.f, 1.f));
  }
}

// ---------------------------------------------------------------- volumetric moon shafts through the windows
static void moonShafts(Targets& T, const Camera& cam, f32 t) {
  V3 md = norm(g_moonDir); int W = T.W, H = T.H; Frame& F = T.F;
  f32 sdir = md.x > 0 ? 1.f : -1.f;
  int gw = (W + 1) / 2 + 1, gh = (H + 1) / 2 + 1;
  static f32* sh = 0; static int cap = 0; if (cap < gw * gh) { cap = gw * gh + 2048; sh = aalloc<f32>(cap); }
  // quick reject: does the carriage have any moonlit window volume in view? (always, but cheap early-outs per ray)
  for (int j = 0; j < gh; j++) for (int ii = 0; ii < gw; ii++) {
    int x = ii * 2, y = j * 2; int xc = x < W ? x : W - 1, yc = y < H ? y : H - 1; int i = yc * W + xc;
    V3 d = norm(cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy));
    f32 zb = T.id[i] ? 1.0f / max_(T.z[i], 1e-6f) : 30.0f;
    f32 dist = zb / max_(dot(d, cam.fwd), 0.2f);
    f32 tmax = min_(dist, 9.0f); f32 acc = 0; const int N = 10;
    f32 jt = h2f(hash2i(ii, j + (int)(t * 60.f)));
    for (int k = 0; k < N; k++) {
      f32 s = (k + jt) * tmax / N; V3 p = cam.pos + d * s;
      if (fabs_(p.x) > HW) continue;
      f32 mw = windowMoon(p, md); if (mw < 0.01f) continue;
      f32 dap = 0.55f + 0.45f * vnoise((g_ws.S + p.z + md.z / md.x * (sdir * HW - p.x)) * 0.9f, p.y * 0.6f + t * 0.1f);
      acc += mw * dap;
    }
    acc *= tmax / N;
    f32 phase = 0.35f + 0.65f * fpow(max_(dot(d, md), 0.f), 3.0f);
    sh[j * gw + ii] = acc * phase;
  }
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int i0 = x >> 1, j0 = y >> 1; f32 tx = (x & 1) * 0.5f, ty = (y & 1) * 0.5f;
    f32 v = lerp(lerp(sh[j0 * gw + i0], sh[j0 * gw + i0 + 1], tx), lerp(sh[(j0 + 1) * gw + i0], sh[(j0 + 1) * gw + i0 + 1], tx), ty);
    int i = y * W + x; T.col[i] = T.col[i] + g_moonCol * (v * 0.020f * g_look.moonGain);
  }
}

// ---------------------------------------------------------------- TAA
static inline V3 tonemapLite(V3 c) { return v3(c.x / (1.0f + c.x), c.y / (1.0f + c.y), c.z / (1.0f + c.z)); }
static inline V3 untonemapLite(V3 c) { return v3(c.x / (1.0f - min_(c.x, 0.998f)), c.y / (1.0f - min_(c.y, 0.998f)), c.z / (1.0f - min_(c.z, 0.998f))); }

static void taaResolve(Post& P, Targets& T, const Camera& cam, f32 jx, f32 jy, f32 blend) {
  int W = P.W, H = P.H; Frame& F = T.F;
  if (!P.haveHist) { for (int i = 0; i < W * H; i++) P.hist[i] = T.col[i]; P.haveHist = true; P.prevCam = cam; P.prevJx = jx; P.prevJy = jy; for (int i = 0; i < W * H; i++) P.cur[i] = T.col[i]; return; }
  const Camera& pc = P.prevCam; f32 pfy = F.fy, pfx = F.fx;
  V3* tm = P.tmp; for (int i = 0; i < W * H; i++) tm[i] = tonemapLite(T.col[i]);
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int i = y * W + x; V3 c = tm[i];
    // 3x3 neighbourhood bounds
    V3 mn = c, mx = c;
    if (x > 0 && y > 0 && x < W - 1 && y < H - 1) {
      for (int dy = -1; dy <= 1; dy++) { const V3* row = tm + (y + dy) * W + x; for (int dx = -1; dx <= 1; dx++) { mn = min3(mn, row[dx]); mx = max3(mx, row[dx]); } }
    } else {
      for (int dy = -1; dy <= 1; dy++) for (int dx = -1; dx <= 1; dx++) {
        int xx = iclamp(x + dx, 0, W - 1), yy = iclamp(y + dy, 0, H - 1); V3 n = tm[yy * W + xx]; mn = min3(mn, n); mx = max3(mx, n);
      }
    }
    // reproject
    f32 w = T.id[i] ? T.z[i] : (T.id2[i] ? T.z2[i] : 0.f);
    V3 d = cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy);   // fwd-component is 1, so depth (view z) scales it directly
    f32 depth = w > 1e-6f ? 1.0f / w : 60.0f; V3 wpos = cam.pos + d * depth;
    V3 r = wpos - pc.pos; f32 zv = dot(r, pc.fwd); V3 hcol = c; f32 conf = 0;
    if (zv > 0.05f) {
      f32 inv = 1.0f / zv; f32 hx = (F.W * 0.5f + P.prevJx) + dot(r, pc.right) * inv * pfx, hy = (F.H * 0.5f + P.prevJy) - dot(r, pc.up) * inv * pfy;
      if (hx > 0.5f && hy > 0.5f && hx < W - 1.5f && hy < H - 1.5f) {
        f32 fx = hx - 0.5f, fy = hy - 0.5f; int x0 = (int)fx, y0 = (int)fy; f32 tx = fx - x0, ty = fy - y0;
        V3 a = P.hist[y0 * W + x0], b = P.hist[y0 * W + x0 + 1], cc = P.hist[(y0 + 1) * W + x0], dd = P.hist[(y0 + 1) * W + x0 + 1];
        hcol = lerp(lerp(a, b, tx), lerp(cc, dd, tx), ty); conf = 1;
      }
    }
    hcol = tonemapLite(hcol);
    V3 hc = v3(clamp_(hcol.x, mn.x, mx.x), clamp_(hcol.y, mn.y, mx.y), clamp_(hcol.z, mn.z, mx.z));
    f32 k = conf > 0 ? blend : 1.0f;
    V3 o = lerp(hc, c, k);
    P.cur[i] = untonemapLite(o);
  }
  for (int i = 0; i < W * H; i++) P.hist[i] = P.cur[i];
  P.prevCam = cam; P.prevJx = jx; P.prevJy = jy;
}

// ---------------------------------------------------------------- bloom + grade
static void bloomBuild(Post& P, V3* src) {
  int W = P.W, H = P.H; V3* in = src; int iw = W, ih = H;
  for (int l = 0; l < 4; l++) {
    int ow = P.bw[l], oh = P.bh[l]; V3* out = P.bl[l];
    for (int y = 0; y < oh; y++) for (int x = 0; x < ow; x++) {
      V3 s = v3(0, 0, 0); f32 ws = 0;
      for (int dy = -1; dy <= 2; dy++) for (int dx = -1; dx <= 2; dx++) {
        int xx = iclamp(2 * x + dx, 0, iw - 1), yy = iclamp(2 * y + dy, 0, ih - 1); f32 w = (dx == 0 || dx == 1 ? 2.f : 1.f) * (dy == 0 || dy == 1 ? 2.f : 1.f);
        V3 c = in[yy * iw + xx]; if (l == 0) { f32 lm = luma(c); c = c * (max_(0.f, lm - 0.8f) / max_(lm, 1e-4f)); }
        s += c * w; ws += w;
      }
      out[y * ow + x] = s * (1.0f / ws);
    }
    in = out; iw = ow; ih = oh;
  }
}
static inline V3 bloomAt(const Post& P, int l, f32 x, f32 y) {   // bilinear sample of level l at full-res pixel coordinates
  f32 sc = 1.0f / (f32)(2 << l); f32 fx = x * sc - 0.5f, fy = y * sc - 0.5f; int w = P.bw[l], h = P.bh[l];
  int x0 = iclamp((int)floor_(fx), 0, w - 1), y0 = iclamp((int)floor_(fy), 0, h - 1), x1 = iclamp(x0 + 1, 0, w - 1), y1 = iclamp(y0 + 1, 0, h - 1);
  f32 tx = clamp_(fx - x0, 0.f, 1.f), ty = clamp_(fy - y0, 0.f, 1.f); V3* b = P.bl[l];
  return lerp(lerp(b[y0 * w + x0], b[y0 * w + x1], tx), lerp(b[y1 * w + x0], b[y1 * w + x1], tx), ty);
}

static inline V3 acesFilm(V3 x) {
  auto f = [](f32 v) { return (v * (2.51f * v + 0.03f)) / (v * (2.43f * v + 0.59f) + 0.14f); };
  return v3(f(x.x), f(x.y), f(x.z));
}
static inline f32 toSRGB(f32 c) { c = clamp_(c, 0.f, 1.f); return c <= 0.0031308f ? 12.92f * c : 1.055f * fpow(c, 1.0f / 2.4f) - 0.055f; }
static f32 g_srgbLut[4097]; static bool g_srgbInit = false;
static inline f32 toSRGBfast(f32 c) {   // LUT with linear interpolation, error far below one 8-bit step
  if (!g_srgbInit) { for (int i = 0; i <= 4096; i++) g_srgbLut[i] = toSRGB((f32)i * (1.0f / 4096.f)); g_srgbInit = true; }
  c = clamp_(c, 0.f, 1.f) * 4096.f; int i = (int)c; if (i > 4095) i = 4095; f32 t = c - (f32)i; return g_srgbLut[i] + (g_srgbLut[i + 1] - g_srgbLut[i]) * t;
}

static void finishFrame(Post& P, V3* hdr, u32* out, f32 time, int frameNo) {
  int W = P.W, H = P.H;
  // auto exposure from a sparse luminance grid (log average, soft-limited)
  f32 sum = 0; int cnt = 0; for (int y = 4; y < H; y += 8) for (int x = 4; x < W; x += 8) { sum += flog2(0.002f + luma(hdr[y * W + x])); cnt++; }
  f32 avg = fexp2(sum / (f32)cnt); f32 target = clamp_(0.027f / avg, 0.24f, 1.1f);
  if (frameNo == 0) P.expSmoothed = target; else P.expSmoothed += (target - P.expSmoothed) * 0.03f; P.exposure = (g_look.fixedExposure > 0 ? g_look.fixedExposure : P.expSmoothed) * g_look.exposure;
  bloomBuild(P, hdr);
  // the four bloom levels are merged once on a half-resolution grid; full resolution then needs a single bilinear tap
  int hw = (W + 1) / 2, hh = (H + 1) / 2; V3* bs = P.bsum;
  for (int y = 0; y < hh; y++) for (int x = 0; x < hw; x++) {
    f32 px = 2 * x + 1.0f, py = 2 * y + 1.0f;
    bs[y * hw + x] = bloomAt(P, 0, px, py) * 0.35f + bloomAt(P, 1, px, py) * 0.30f + bloomAt(P, 2, px, py) * 0.22f + bloomAt(P, 3, px, py) * 0.20f;
  }
  if (P.vgW != W || P.vgH != H) {   // vignette depends on the resolution only
    P.vgW = W; P.vgH = H;
    for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) { f32 fx = ((f32)x + 0.5f) / W * 2 - 1, fy = ((f32)y + 0.5f) / H * 2 - 1; P.vg[y * W + x] = 1.0f - g_look.vignette * fpow(fx * fx * 0.8f + fy * fy, 1.2f) * 0.8f; }
  }
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    V3 c = hdr[y * W + x];
    f32 bx = clamp_(((f32)x + 0.5f) * 0.5f - 0.5f, 0.f, (f32)(hw - 1)), by = clamp_(((f32)y + 0.5f) * 0.5f - 0.5f, 0.f, (f32)(hh - 1));
    int bx0 = (int)bx, by0 = (int)by, bx1 = bx0 + 1 < hw ? bx0 + 1 : bx0, by1 = by0 + 1 < hh ? by0 + 1 : by0; f32 btx = bx - (f32)bx0, bty = by - (f32)by0;
    V3 b = lerp(lerp(bs[by0 * hw + bx0], bs[by0 * hw + bx1], btx), lerp(bs[by1 * hw + bx0], bs[by1 * hw + bx1], btx), bty);
    c = c + b * g_look.bloom * 4.0f;
    c = c * P.exposure;
    // grade: amber highlights, emerald mids, midnight-blue shadows
    f32 lm = luma(c);
    f32 sh = 1.0f - smoothstep(0.0f, 0.10f, lm), hi = smoothstep(0.35f, 1.6f, lm), mid = smoothstep(0.02f, 0.2f, lm) * (1.0f - smoothstep(0.3f, 1.0f, lm));
    c = c * lerp(v3(1, 1, 1), v3(0.86f, 0.97f, 1.22f), sh);
    c = c * lerp(v3(1, 1, 1), v3(1.10f, 1.015f, 0.82f), hi * 0.9f);
    c = c * lerp(v3(1, 1, 1), v3(0.97f, 1.04f, 1.0f), mid * 0.7f);
    // vignette
    c = c * P.vg[y * W + x];
    V3 t = acesFilm(c);
    // grain
    f32 gr = (h2f(hash3i(x, y, frameNo & 1023)) - 0.5f + h2f(hash3i(x + 91, y + 17, (frameNo & 1023) + 5)) - 0.5f) * g_look.grain * (0.45f + 0.55f * smoothstep(0.0f, 0.25f, luma(t)));   // applied in display space: calm shadows
    u32 r = (u32)(clamp_(toSRGBfast(t.x) + gr, 0.f, 1.f) * 255.f + 0.5f), g = (u32)(clamp_(toSRGBfast(t.y) + gr, 0.f, 1.f) * 255.f + 0.5f), bb = (u32)(clamp_(toSRGBfast(t.z) + gr, 0.f, 1.f) * 255.f + 0.5f);
    out[y * W + x] = r | (g << 8) | (bb << 16) | 0xFF000000u;
  }
}
