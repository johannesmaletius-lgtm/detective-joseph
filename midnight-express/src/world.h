// The world outside: procedural, evaluated per window pixel by ray (no geometry).
// Coordinates are carriage-local (x lateral, y up with the carriage floor at 0, z = direction of travel).
#pragma once
#include "bake.h"

struct WorldState { f32 S, time; };
static WorldState g_ws = {0, 0};

static const f32 GR0 = -1.15f;            // snow level at the track bed
static const f32 LOOP = 3000.0f;          // length of the journey loop in metres
static const f32 LAKE_Y = -2.6f;          // frozen lake surface
static const V3 FOG_COL = {0.040f, 0.062f, 0.115f};

static inline f32 segw(f32 m, f32 a, f32 b, f32 fade) { return smoothstep(a - fade, a + fade, m) * (1.0f - smoothstep(b - fade, b + fade, m)); }

struct Biome { f32 forest, lake, ravine, cabins, open; };
static Biome biomeRaw(f32 s, f32 side) {
  f32 m = mod_(s, LOOP); Biome b;
  b.ravine = segw(m, 1990, 2230, 70);
  f32 open = segw(m, 1020, 1680, 110);
  b.lake = open * (side > 0 ? 1.0f : 0.0f) * smoothstep(0.35f, 0.75f, 1.0f);
  b.cabins = segw(m, 2330, 2800, 90);
  b.open = open;
  f32 f = 0.92f - 0.78f * open - 0.45f * b.ravine - 0.12f * segw(m, 560, 880, 120) + 0.2f * (vnoise1(s * 0.004f) - 0.5f);
  b.forest = clamp_(f, 0.05f, 1.0f);
  return b;
}

// ground height (relative to carriage floor) at along-track s and lateral distance d (d>0 outward)
static f32 groundRaw(f32 s, f32 d, f32 side, const Biome& b) {
  f32 g = GR0;
  f32 emb = smoothstep(2.2f, 6.0f, d);
  g += -0.30f * emb + 0.18f * (fbm1(s * 0.35f + d * 0.21f, 2) - 0.5f) * emb;
  f32 hill = fbm1(s * 0.0042f + side * 7.3f + d * 0.002f, 3);
  f32 rise = fpow(clamp_(d * (1.0f / 260.0f), 0.f, 1.f), 1.3f) * (14.0f + 55.0f * hill * hill) * (1.0f - 0.8f * b.lake);
  g += rise * smoothstep(8.0f, 60.0f, d);
  g += 0.35f * (vnoise(s * 0.06f, d * 0.06f) - 0.5f) * smoothstep(5.0f, 20.0f, d);
  // ravine under the viaduct
  g -= b.ravine * 34.0f * smoothstep(2.4f, 5.0f, d) * (1.0f - smoothstep(55.0f, 120.0f, d));
  // frozen lake basin
  if (b.lake > 0.01f) { f32 basin = smoothstep(14.0f, 30.0f, d) * (1.0f - smoothstep(300.0f, 420.0f, d)); g = lerp(g, LAKE_Y - 0.25f, b.lake * basin); }
  return g;
}

// ---- cached lookup tables (the journey loops every LOOP metres)
static const int BT_N = 1500, GT_S = 3000, GT_D = 112, MT_N = 1500;
static Biome g_biomeT[2][BT_N + 2];
static f32 g_groundT[2][GT_D][GT_S + 1];
static f32 g_mtnT[2][3][MT_N + 1];
static inline f32 pnoise1(f32 s, f32 f) { f32 w = s / LOOP; return lerp(vnoise1(s * f), vnoise1((s - LOOP) * f), w); }
static inline f32 dOfIdx(int j) { return 2.0f * fexp(flog(260.0f) * ((f32)j / (f32)(GT_D - 1))); }
static inline f32 idxOfD(f32 d) { f32 u = flog(max_(d, 2.0f) / 2.0f) * (1.0f / flog(260.0f)); return clamp_(u, 0.f, 1.f) * (f32)(GT_D - 1); }
static const f32 MTN_D[3] = {1100.f, 2300.f, 4200.f};
static const f32 MTN_H[3] = {780.f, 1500.f, 2300.f};
static void worldInit() {
  for (int sd = 0; sd < 2; sd++) {
    f32 side = sd ? 1.f : -1.f;
    for (int i = 0; i <= BT_N + 1; i++) {
      f32 s = (f32)i * (LOOP / BT_N); Biome b = biomeRaw(s, side);
      b.forest = clamp_(b.forest - 0.2f * (vnoise1(mod_(s, LOOP) * 0.004f) - 0.5f) + 0.2f * (pnoise1(mod_(s, LOOP), 0.004f) - 0.5f), 0.05f, 1.0f);
      g_biomeT[sd][i] = b;
    }
    static Biome bio[GT_S + 1]; for (int i = 0; i <= GT_S; i++) bio[i] = biomeRaw((f32)i * (LOOP / GT_S), side);
    for (int j = 0; j < GT_D; j++) {
      f32 d = dOfIdx(j);
      for (int i = 0; i <= GT_S; i++) {
        f32 s = (f32)i * (LOOP / GT_S); f32 w = s / LOOP;
        const Biome& b = bio[i];
        f32 g0 = groundRaw(s, d, side, b), g1 = groundRaw(s - LOOP, d, side, b);
        g_groundT[sd][j][i] = lerp(g0, g1, w);
      }
    }
    for (int j = 0; j < 3; j++) for (int i = 0; i <= MT_N; i++) {
      f32 s = (f32)i * (LOOP / MT_N);
      auto H = [&](f32 sx) { f32 rg = ridged(sx * (0.0012f / (1 + j * 0.45f)) + j * 17.f, j * 3.1f + 0.5f, 5); f32 br = fbm1(sx * 0.0009f + j * 4.f + side * 2.f, 3); return MTN_H[j] * (0.18f + 0.82f * (rg * 0.55f + br * 0.7f)) - 90.f; };
      g_mtnT[sd][j][i] = lerp(H(s + side * 513.f * (j + 1)), H(s - LOOP + side * 513.f * (j + 1)), s / LOOP);
    }
  }
}
static inline Biome biomeAt(f32 s, f32 side) {
  f32 m = mod_(s, LOOP) * (f32)(BT_N / LOOP); int i = (int)m; f32 f = m - (f32)i; const Biome* T = g_biomeT[side > 0 ? 1 : 0];
  const Biome &a = T[i], &b = T[i + 1]; Biome r;
  r.forest = lerp(a.forest, b.forest, f); r.lake = lerp(a.lake, b.lake, f); r.ravine = lerp(a.ravine, b.ravine, f); r.cabins = lerp(a.cabins, b.cabins, f); r.open = lerp(a.open, b.open, f);
  return r;
}
static inline f32 groundH(f32 s, f32 d, f32 side, const Biome& b) {
  (void)b; f32 m = mod_(s, LOOP) * (f32)(GT_S / LOOP); int i = (int)m; f32 f = m - (f32)i; f32 jj = idxOfD(d); int j = (int)jj; if (j > GT_D - 2) j = GT_D - 2; f32 g = jj - (f32)j;
  const f32* A = g_groundT[side > 0 ? 1 : 0][j]; const f32* B = g_groundT[side > 0 ? 1 : 0][j + 1];
  return lerp(lerp(A[i], A[i + 1], f), lerp(B[i], B[i + 1], f), g);
}
static inline f32 mtnH(int j, f32 side, f32 sx) { f32 m = mod_(sx, LOOP) * (f32)(MT_N / LOOP); int i = (int)m; f32 f = m - (f32)i; const f32* A = g_mtnT[side > 0 ? 1 : 0][j]; return lerp(A[i], A[i + 1], f); }

// ------------------------------------------------------------------------------------------------ sky
static inline V3 skyDir(V3 d) { return d; }
static f32 g_cloudT = 0;
static V3 skyColor(V3 d, f32 pixAng, bool fullDetail) {
  f32 el = d.y;
  // gradient: moonlit horizon glow
  V3 md = norm(g_moonDir);
  f32 mdot = dot(d, md);
  V3 zen = v3(0.0016f, 0.0055f, 0.020f), hor = v3(0.018f, 0.040f, 0.082f);
  f32 hf = fpow(1.0f - clamp_(el, 0.f, 1.f), 3.0f);
  V3 c = lerp(zen, hor, hf);
  c += v3(0.020f, 0.032f, 0.060f) * fpow(max_(mdot, 0.f), 6.0f) * (1.0f - 0.5f * hf);
  if (el < 0) c = lerp(c, hor * 0.7f, clamp_(-el * 8.f, 0.f, 1.f));
  // thin clouds veiling the moon, slowly drifting
  f32 az = fatan2(d.z, d.x);
  f32 cl = 0;
  if (fullDetail && el > -0.05f) {
    f32 cu = az * 2.2f + g_cloudT * 0.012f, cv = el * 5.5f;
    f32 n1 = fbm(cu * 1.7f + 11.f, cv * 2.6f, 4), n2 = fbm(cu * 4.0f + 3.f, cv * 6.0f + g_cloudT * 0.004f, 3);
    cl = smoothstep(0.42f, 0.78f, n1 * 0.7f + n2 * 0.3f) * smoothstep(0.0f, 0.12f, el + 0.05f);
    // clouds concentrate around the moon
    cl = clamp_(cl * (0.35f + 0.9f * fpow(max_(mdot, 0.f), 2.0f)), 0.f, 0.95f);
  }
  // stars (cube-face hashed grid)
  if (fullDetail && el > 0.0f) {
    V3 a = v3(fabs_(d.x), fabs_(d.y), fabs_(d.z)); int face; f32 uu, vv;
    if (a.x >= a.y && a.x >= a.z) { face = d.x > 0 ? 0 : 1; uu = d.y / a.x; vv = d.z / a.x; }
    else if (a.y >= a.z) { face = d.y > 0 ? 2 : 3; uu = d.x / a.y; vv = d.z / a.y; }
    else { face = d.z > 0 ? 4 : 5; uu = d.x / a.z; vv = d.y / a.z; }
    for (int layer = 0; layer < 2; layer++) {
      f32 cs = layer ? 90.f : 210.f;                       // cells per unit
      f32 gx = (uu + 1.0f) * cs, gy = (vv + 1.0f) * cs; int ix = (int)floor_(gx), iy = (int)floor_(gy);
      u32 h = hash3i(ix, iy, face + layer * 7);
      if ((h & 255) < (layer ? 26u : 34u)) {
        f32 px = h2f(hash_u32(h + 1)) * 0.7f + 0.15f, py = h2f(hash_u32(h + 2)) * 0.7f + 0.15f;
        f32 dx = gx - ix - px, dy = gy - iy - py; f32 r2 = dx * dx + dy * dy;
        f32 mag = h2f(hash_u32(h + 3)); mag = mag * mag * mag;
        f32 rad = (layer ? 0.28f : 0.20f) + 0.15f * mag;
        f32 tw = 0.75f + 0.25f * fsin(g_ws.time * (2.0f + 4.0f * h2f(h >> 3)) + (f32)(h & 1023));
        f32 s = fexp(-r2 / (rad * rad)) * (0.25f + 1.8f * mag) * tw;
        V3 sc = lerp(v3(0.75f, 0.85f, 1.0f), v3(1.0f, 0.85f, 0.65f), h2f(hash_u32(h + 9)));
        c += sc * (s * 0.9f * (1.0f - cl * 0.9f)) * smoothstep(0.0f, 0.07f, el);
      }
    }
    // faint milky way
    f32 mw = fabs_(d.x * 0.45f + d.y * 0.7f - d.z * 0.55f); f32 band = fexp(-sqr(mw * 3.2f));
    c += v3(0.020f, 0.028f, 0.050f) * band * (0.5f + fbm(az * 6.f, el * 9.f, 3)) * 0.8f;
  }
  // aurora curtains
  if (fullDetail && el > 0.02f) {
    f32 t = g_ws.time;
    f32 acc = 0; V3 ac = v3(0, 0, 0);
    for (int L = 0; L < 2; L++) {
      f32 azL = az + L * 1.9f;
      f32 center = 0.34f + 0.14f * fsin(azL * 1.6f + t * 0.045f + L) + 0.06f * fsin(azL * 4.3f - t * 0.08f);
      f32 wdt = 0.10f + 0.05f * fsin(azL * 2.4f + L * 2.f);
      f32 e = (fasin(clamp_(el, 0.f, 1.f)) - center) / wdt;
      f32 prof = fexp(-e * e * (e > 0 ? 1.4f : 0.45f));                               // sharp lower edge? bright low, fading upward
      f32 ray = vnoise(azL * 55.f + 0.5f * fsin(azL * 3.f + t * 0.1f), t * 0.25f + L * 9.f);
      ray = 0.35f + 0.9f * ray * ray;
      f32 slow = smoothstep(0.15f, 0.85f, fbm1(azL * 1.3f + t * 0.03f + L * 5.f, 2));
      f32 I = prof * ray * slow;
      f32 hh = clamp_(0.5f + e * 0.45f, 0.f, 1.f);
      V3 col = lerp(v3(0.06f, 1.0f, 0.50f), lerp(v3(0.05f, 0.85f, 0.90f), v3(0.35f, 0.25f, 0.9f), smoothstep(0.55f, 1.0f, hh)), smoothstep(0.1f, 0.6f, hh));
      ac += col * I; acc += I;
    }
    c += ac * 0.11f * smoothstep(0.02f, 0.12f, el);
  }
  // moon
  { f32 ang = facos(clamp_(mdot, -1.f, 1.f)); f32 R = 0.026f;
    f32 halo = 0.035f / (0.02f + sqr(ang / 0.09f)) * 0.14f + 0.015f * fexp(-ang * 7.f) ;
    f32 disc = smoothstep(R + pixAng, R - pixAng * 0.5f, ang);
    // faint craters
    f32 sh = 0.8f + 0.2f * vnoise(d.x * 220.f, d.y * 220.f + d.z * 90.f);
    V3 mc = v3(1.0f, 0.97f, 0.88f) * (28.0f * sh);
    V3 hc = v3(0.48f, 0.62f, 1.0f) * halo;
    c = c * (1.0f - disc) + mc * disc * (1.0f - cl * 0.82f);
    c += hc * (1.0f - cl * 0.25f) + v3(0.55f, 0.65f, 0.95f) * cl * 0.55f * fexp(-ang * ang / (0.12f * 0.12f)) * 0.35f + v3(0.04f, 0.055f, 0.09f) * cl * 0.9f;
    // faint coloured ring (lunar halo seen through ice crystals)
    f32 ring = fexp(-sqr((ang - 0.38f) / 0.012f)) * 0.04f; c += v3(1.0f, 0.9f, 0.7f) * ring * (0.4f + 0.6f * cl);
  }
  return c;
}

// ------------------------------------------------------------------------------------------------ far mountains
static V3 mountainLayer(int j, f32 side, V3 d, f32 s0, f32 y0, f32 hyp, f32 el, f32 pixAng, bool& hit) {
  f32 Dj = MTN_D[j];
  f32 az = fatan2(d.z, fabs_(d.x));                      // [-pi/2, pi/2] around the lateral direction
  if (fabs_(az) > 1.35f) { hit = false; return v3(0, 0, 0); }
  f32 zl = Dj * (fsin(az) / fcos(az));                    // along-track coordinate of that bearing at distance Dj
  f32 sx = g_ws.S + zl;
  f32 hgt = mtnH(j, side, sx); (void)s0;
  f32 distEff = Dj / fcos(az);
  f32 ridgeEl = (hgt - y0) / distEff;       // tan of elevation of the silhouette
  f32 elT = el;                                // tan(el) = dy/hyp
  hit = elT < ridgeEl;
  if (!hit) return v3(0, 0, 0);
  f32 depth = (ridgeEl - elT) * distEff;       // metres below the ridge line
  // moonlit snow faces + dark rock
  f32 sn = smoothstep(0.0f, 1.0f, vnoise((sx + side * 513.f * (j + 1)) * 0.01f + j * 7.f, depth * 0.012f)); sn = clamp_(sn * 1.3f - 0.1f + 0.8f * smoothstep(300.0f, 0.0f, depth) - 0.00035f * (hgt * 0.0f), 0.f, 1.f);
  f32 face = 0.5f + 0.5f * fsin(sx * 0.0045f + j * 2.f + side) ;
  f32 lit = (side > 0 ? 0.28f : 0.85f) * (0.45f + 0.55f * face);
  V3 snowC = v3(0.30f, 0.42f, 0.62f) * lit * (0.6f + 0.4f * sn);
  V3 rock = v3(0.018f, 0.026f, 0.045f) * (0.5f + lit);
  V3 c = lerp(rock, snowC, sn * smoothstep(60.f, 400.f, hgt - y0 * 0.f) * 0.9f + 0.1f * sn);
  c += v3(0.5f, 0.6f, 0.9f) * smoothstep(40.0f, 0.0f, depth) * 0.09f * lit;     // rim light on ridge crests
  f32 fogA = 1.0f - fexp(-distEff * 0.00055f * (1.2f + j * 0.35f));
  return lerp(c, FOG_COL * (1.0f + 0.7f * j), fogA * 0.78f);
}

// ------------------------------------------------------------------------------------------------ trees
struct TreeP { f32 spacing, pBase; };
static inline f32 treeProb(f32 d, f32 forest, f32 b_open) {
  f32 p = d < 3.5f ? 0.05f : (d < 5.0f ? 0.09f : (d < 8.0f ? 0.2f : (d < 12.0f ? 0.38f : (d < 30 ? 0.75f : 0.97f))));
  return clamp_(p * (0.15f + 0.95f * forest), 0.f, 1.f);
}
// fir tree alpha & shade at slab point (s along track, y relative to ground)
static bool treeSample(int k, f32 d, f32 side, f32 s, f32 yl, f32 forest, f32 pix, f32& alpha, f32& snowA, f32& shade) {
  f32 cw = 3.2f + d * 0.045f;
  int ci = (int)floor_(s / cw);
  alpha = 0; snowA = 0; shade = 0;
  f32 p = treeProb(d, forest, 0);
  for (int dc = -2; dc <= 1; dc++) {
    int c = ci + dc; u32 h = hash3i(c, k * 31 + 5, (int)side + 2);
    if (h2f(h) > p) continue;
    f32 pos = (c + 0.15f + 0.7f * h2f(hash_u32(h + 1))) * cw;
    f32 Ht = lerp(7.0f, 17.0f, h2f(hash_u32(h + 2))) * (0.82f + 0.18f * h2f(hash_u32(h + 4)));
    if (yl < -0.2f || yl > Ht) continue;
    f32 u = yl / Ht; f32 dx = s - pos;
    f32 Wb = Ht * (0.20f + 0.05f * h2f(hash_u32(h + 5)));
    if (fabs_(dx) > Wb * (1.0f - u) * 1.12f + 0.4f + pix) continue;
    f32 hw0 = Wb * fpow(1.0f - u, 0.92f);
    f32 nt = 8.0f + 5.0f * h2f(hash_u32(h + 6));
    f32 rel = fabs_(dx) / max_(hw0, 0.05f);
    f32 tp = fract_((u + 0.05f * rel * rel + 0.012f * vnoise(dx * 0.9f + (f32)(h & 255), yl * 0.4f)) * nt + h2f(hash_u32(h + 7)));
    f32 bw = hw0 * (0.50f + 0.50f * fpow(1.0f - tp, 0.8f));                 // branches droop: widest at the bottom of each tier
    f32 rag = 1.0f + 0.30f * (vnoise(dx * 2.3f + (f32)(h & 255), yl * 2.7f) - 0.5f) + 0.10f * (vnoise(dx * 7.f, yl * 8.f) - 0.5f);
    bw *= rag;
    if (u < 0.05f) bw = max_(bw * 0.12f, 0.13f * (1.0f - u * 8.f) + 0.12f);
    f32 aa = max_(pix, 0.02f);
    f32 a = smoothstep(bw + aa, bw - aa, fabs_(dx));
    if (u > 0.05f) {
      f32 gap = smoothstep(0.55f, 0.95f, fabs_(dx) / max_(bw, 0.01f)) * smoothstep(0.55f, 0.8f, vnoise(dx * 3.1f + (f32)(h & 127), yl * 3.3f));
      a *= 1.0f - 0.75f * gap;
    }
    if (a > alpha) {
      alpha = a;
      f32 sn = smoothstep(0.30f, 0.70f, tp) * smoothstep(0.55f, 0.1f, fabs_(dx) / max_(bw, 0.01f) - 0.25f) * (0.75f + 0.5f * vnoise(dx * 2.3f, yl * 4.f));
      snowA = clamp_(sn * (0.55f + 0.45f * (1.0f - u)) + 0.2f * smoothstep(0.5f, 0.0f, tp), 0.f, 1.f) * (u > 0.05f ? 1.f : 0.f);
      shade = clamp_(0.5f + 0.5f * (dx / max_(bw, 0.1f)), 0.f, 1.f);
    }
  }
  return alpha > 0.002f;
}

// shadows cast by near trees into the carriage: transmittance of the moon beam
static f32 moonTransmit(V3 org, V3 dir, f32 side) {
  if (fabs_(dir.x) < 1e-4f) return 1.0f;
  f32 T = 1.0f;
  static const f32 dk[4] = {2.8f, 5.6f, 9.5f, 15.0f};
  for (int k = 0; k < 4; k++) {
    f32 t = (dk[k] - fabs_(org.x)) / fabs_(dir.x); if (t < 0) continue;
    f32 y = org.y + dir.y * t, s = g_ws.S + org.z + dir.z * t;
    Biome b = biomeAt(s, side); f32 G = groundH(s, dk[k], side, b);
    f32 a, sn, sh; if (treeSample(k, dk[k], side, s, y - G, b.forest, 0.08f + 0.02f * t, a, sn, sh)) T *= (1.0f - a * 0.92f);
  }
  return T;
}

// ------------------------------------------------------------------------------------------------ helpers
static inline f32 spillAt(f32 zt) {                    // warm light from the lit windows along the carriage
  f32 s = 0; for (int i = 0; i < 6; i++) { f32 dz = (zt - ((f32)i - 2.5f) * 2.4f) * (1.0f / 1.25f); s += fexp(-dz * dz); }
  return s;
}

// ------------------------------------------------------------------------------------------------ the exterior along one ray
static const f32 SLAB_D[11] = {2.6f, 4.2f, 6.5f, 9.5f, 13.5f, 19.0f, 27.0f, 40.0f, 60.0f, 95.0f, 150.0f};

#ifdef SCENE_AUSGANG
#include "world_tunnel.h"
#endif
static V3 worldColor(V3 org, V3 dir, f32 pixAng, f32 side, f32 flakeAmt) {
#ifdef SCENE_AUSGANG
  return tunnelColor(org, dir, pixAng, side, flakeAmt);        // Ausgang: Tunnel statt Winterlandschaft
#endif
  f32 ax = fabs_(dir.x); if (ax < 1e-4f) ax = 1e-4f;
  f32 inv = 1.0f / ax; f32 ox = fabs_(org.x); f32 S = g_ws.S;
  V3 acc = v3(0, 0, 0); f32 T = 1.0f;
  V3 md = norm(g_moonDir); f32 moonSide = md.x * side > 0 ? 1.f : 0.f;    // moon is behind the scenery on this side
  f32 moonBright = 0.55f;
  V3 moonCol = g_moonCol;
  f32 sideLit = moonSide > 0 ? 0.14f : 1.0f;                                 // faces toward the train get little moonlight if the moon is behind them
  // ---- ground hit (heightfield march)
  f32 tG = 1e9f; V3 gN = v3(0, 1, 0); bool lake = false; f32 hitD = 0, hitS = 0;
  if (dir.y < 0.20f) {
    f32 t = max_(0.0f, (2.2f - ox) * inv); f32 tPrev = t; f32 prevDiff = 0; bool have = false;
    for (int i = 0; i < 34; i++) {
      f32 d = ox + ax * t; f32 y = org.y + dir.y * t; f32 s = S + org.z + dir.z * t;
      Biome b = biomeAt(s, side); f32 G = groundH(s, d, side, b);
      f32 diff = y - G;
      if (diff < 0) {
        if (have && prevDiff > 0) { f32 f = prevDiff / (prevDiff - diff); t = tPrev + (t - tPrev) * f; }
        tG = t; break;
      }
      tPrev = t; prevDiff = diff; have = true;
      t = t * 1.2f + 0.25f;
      if (d > 520.f || t > 900.f) break;
    }
    if (tG < 1e8f) {
      hitD = ox + ax * tG; hitS = S + org.z + dir.z * tG; Biome b = biomeAt(hitS, side);
      f32 G = groundH(hitS, hitD, side, b);
      if (b.lake > 0.5f && G < LAKE_Y - 0.1f && hitD > 16.f) lake = true;
      f32 e = 0.6f + hitD * 0.02f;
      f32 gx = groundH(hitS + e, hitD, side, b) - groundH(hitS - e, hitD, side, b), gz = groundH(hitS, hitD + e, side, b) - groundH(hitS, hitD - e, side, b);
      gN = norm(v3(-gz * 0.5f / e * side, 1.0f, -gx * 0.5f / e));
    }
  }
  // ---- near-to-far slabs: trees, cabins, poles, bridge details
  V3 fogC = FOG_COL;
  for (int k = 0; k < 11; k++) {
    f32 dk = SLAB_D[k]; f32 t = (dk - ox) * inv; if (t <= 0) continue; if (t > tG) break;
    f32 y = org.y + dir.y * t, s = S + org.z + dir.z * t;
    Biome b = biomeAt(s, side);
    f32 G = groundH(s, dk, side, b);
    f32 pix = t * pixAng * 1.0f;
    f32 fogA = 1.0f - fexp(-t * 0.0042f);
    // valley mist rising from low ground
    f32 mist = fexp(-(y + 6.0f) * 0.09f) * 0.5f; fogA = clamp_(fogA + mist * (1.0f - fexp(-t * 0.02f)), 0.f, 0.97f);
    f32 yl = y - G;
    f32 a, sn, sh; V3 col;
    // viaduct: parapet slab + piers
    if (b.ravine > 0.3f && k == 0) {
      f32 pr = smoothstep(0.0f, 0.03f, yl + 0.0f) * 0.0f;
      f32 post = fabs_(fract_(s / 1.2f) - 0.5f);
      f32 rail = (y > -0.52f && y < -0.44f) ? 1.f : 0.f; f32 posts = (y > -1.1f && y < -0.44f && post < 0.025f) ? 1.f : 0.f;
      f32 aa = max_(rail, posts) * smoothstep(0.3f, 0.6f, b.ravine);
      if (aa > 0) { V3 c = v3(0.02f, 0.025f, 0.035f) + v3(0.9f, 0.55f, 0.25f) * 0.05f * spillAt(org.z + dir.z * t); acc += c * (T * aa); T *= (1 - aa); }
    }
    if (b.ravine > 0.3f && k == 1) {
      f32 pierw = 2.4f; f32 pc = fabs_(fract_(s / 28.0f) - 0.5f) * 28.0f;
      f32 inPier = (pc < pierw && y < -1.2f) ? 1.f : 0.f;
      f32 inArch = (y < -1.3f && y > -3.4f && pc > pierw) ? ((y + 1.3f) > -(2.0f + 0.0f) ? 1.f : 0.f) : 0.f;
      f32 aa = max_(inPier, inArch) * smoothstep(0.3f, 0.6f, b.ravine) * smoothstep(G + 1.0f, G, y);
      if (aa > 0) { V3 c = v3(0.04f, 0.05f, 0.07f) * (1.0f - fogA) + fogC * fogA; acc += c * (T * aa); T *= (1 - aa); }
    }
    // telegraph poles (k == 1), every 55 m
    if (k == 1 && b.ravine < 0.3f) {
      f32 pp = fabs_(fract_(s / 55.0f) - 0.5f) * 55.0f; f32 hp = 7.0f;
      f32 pole = (pp < 0.12f && yl > -1.0f && yl < hp) ? 1.f : 0.f;
      f32 cross = (yl > hp - 1.2f && yl < hp - 1.05f && pp < 1.1f) ? 1.f : 0.f;
      f32 aa = max_(pole, cross);
      if (aa > 0) { V3 c = v3(0.02f, 0.016f, 0.012f) + v3(0.9f, 0.55f, 0.25f) * 0.1f * spillAt(org.z + dir.z * t); c = lerp(c, fogC, fogA); acc += c * (T * aa); T *= (1 - aa); }
    }
    // kilometre tablets (slab 0, close to the track): an enamel board every 100 m; only the full kilometres 23 and 24 carry a number
    if (k == 0 && b.ravine < 0.3f) {
      static const u16 FONT[10] = {0x7B6F, 0x2C97, 0x73E7, 0x73CF, 0x5BC9, 0x79CF, 0x79EF, 0x7249, 0x7BEF, 0x7BCF};
      int ti = (int)floor_(s / 100.0f); f32 u = (s - (f32)ti * 100.0f - 50.0f) * side;
      f32 post = (fabs_(u) < 0.05f && yl > -0.3f && yl < 1.70f) ? 1.f : 0.f;
      f32 board = (fabs_(u) < 0.42f && yl >= 1.70f && yl < 2.40f) ? 1.f : 0.f;      // high enough to show in the window
      if (post + board > 0) {
        V3 c = v3(0.014f, 0.012f, 0.012f);
        if (board > 0) {
          bool rim = fabs_(u) > 0.385f || yl < 1.735f || yl > 2.365f;
          c = rim ? v3(0.10f, 0.10f, 0.12f) : v3(0.50f, 0.54f, 0.58f);
          int tm = ((ti % 100) + 100) % 100;
          if (tm == 30 || tm == 40) {
            int km = tm == 30 ? 23 : 24; int digs[2] = {km / 10, km % 10};
            f32 px = 0.33f - u; int d = px < 0.30f ? 0 : (px >= 0.36f ? 1 : -1);
            if (d >= 0) { int col = (int)floor_((px - d * 0.36f) / 0.10f), row = (int)floor_((2.30f - yl) / 0.10f);
              if (col >= 0 && col < 3 && row >= 0 && row < 5 && ((FONT[digs[d]] >> (14 - (row * 3 + col))) & 1)) c = v3(0.012f, 0.012f, 0.016f); }
          }
        }
        c = lerp(c, fogC, fogA); acc += c * T; T = 0;
      }
    }
    // cabins on slabs 6 and 8
    if ((k == 6 || k == 8) && b.cabins > 0.02f) {
      f32 cwid = k == 6 ? 120.0f : 170.0f; int ci = (int)floor_(s / cwid); u32 h = hash3i(ci, k, (int)side + 9);
      f32 prob = 0.15f + 0.8f * b.cabins;
      if (h2f(h) < prob) {
        f32 cx = (ci + 0.25f + 0.5f * h2f(hash_u32(h + 1))) * cwid; f32 dx = s - cx, W = 3.2f + 2.0f * h2f(hash_u32(h + 2)), Hh = 2.6f;
        f32 gc = groundH(cx, dk, side, biomeAt(cx, side)); f32 yy = y - gc;
        V3 c = v3(0, 0, 0); f32 aa = 0;
        if (fabs_(dx) < W && yy > 0 && yy < Hh) { aa = 1; c = v3(0.030f, 0.020f, 0.016f);
          // two warm windows & a door
          f32 wx = fabs_(fabs_(dx) - W * 0.55f); if (wx < 0.45f && yy > 1.0f && yy < 1.9f) c = v3(1.0f, 0.62f, 0.25f) * (2.2f + vnoise(s * 0.5f, g_ws.time * 0.8f + (f32)ci));
          if (fabs_(dx) < 0.5f && yy < 1.8f) c = v3(0.02f, 0.014f, 0.01f); }
        f32 rh = (Hh + (W + 0.5f - fabs_(dx)) * 0.62f);
        if (fabs_(dx) < W + 0.6f && yy >= Hh - 0.1f && yy < rh) { aa = 1; c = v3(0.48f, 0.58f, 0.82f) * 0.22f * (1 - 0.7f * sideLit * 0.0f); }
        if (fabs_(dx - W * 0.5f) < 0.3f && yy > Hh && yy < Hh + 2.2f) { aa = 1; c = v3(0.03f, 0.025f, 0.025f); }
        if (aa > 0) { f32 fa = 1.0f - fexp(-t * 0.0042f); c = lerp(c, fogC, fa * 0.6f); acc += c * (T * aa); T *= (1 - aa); if (T < 0.02f) { return acc; } }
      }
    }
    // fir trees
    if (treeSample(k, dk, side, s, yl, b.forest, pix, a, sn, sh)) {
      f32 spill = (dk < 12.f) ? spillAt(org.z + dir.z * t) * fexp(-dk * 0.28f) : 0.f;
      V3 fol = v3(0.010f, 0.026f, 0.024f) * (0.7f + 0.6f * sh);
      V3 snow = v3(0.50f, 0.62f, 0.90f) * (0.10f + 0.9f * sideLit) * (0.55f + 0.45f * sh * (moonSide > 0 ? 0.0f : 1.0f) + (moonSide > 0 ? 0.5f : 0.0f) * (1.0f - sh) * 0.4f);
      if (moonSide > 0) snow = v3(0.34f, 0.42f, 0.66f) * (0.10f + 0.5f * sn) * (0.6f + 0.6f * (1.0f - sh));   // backlit: icy rim glow on the snow crests
      V3 c = lerp(fol, snow, sn);
      c += v3(0.95f, 0.58f, 0.26f) * spill * 0.08f * (0.3f + 0.7f * sn);
      c = lerp(c, fogC, fogA);
      acc += c * (T * a); T *= (1.0f - a);
      if (T < 0.015f) return acc;
    }
    // distant stuff gets mixed into fog
  }
  // ---- base: ground / lake / mountains / sky
  V3 base = v3(0, 0, 0);
  if (tG < 1e8f) {
    f32 d = hitD, s = hitS; V3 P = org + dir * tG;
    f32 fogA = 1.0f - fexp(-tG * 0.0042f); f32 mist = fexp(-(P.y + 6.0f) * 0.09f) * 0.5f; fogA = clamp_(fogA + mist * (1.0f - fexp(-tG * 0.02f)), 0.f, 0.97f);
    if (lake) {
      // frozen lake: glossy ice reflecting the sky, moon and aurora
      V3 r = dir; r.y = -r.y; f32 fr = 0.04f + 0.96f * fpow(1.0f - clamp_(-dir.y, 0.f, 1.f), 5.0f); fr = clamp_(fr * 1.2f + 0.06f, 0.f, 1.f);
      f32 crack = vnoise(P.z * 0.8f + S, d * 0.8f); V3 pert = v3((vnoise(d * 0.3f, s * 0.3f) - 0.5f) * 0.02f, 0, (vnoise(d * 0.31f + 9.f, s * 0.29f) - 0.5f) * 0.02f);
      V3 rd = norm(r + pert);
      V3 refl = skyColor(rd, pixAng * 3.0f, true) * (0.8f + 0.2f * crack);
      V3 ice = v3(0.012f, 0.035f, 0.06f) * (0.6f + 0.8f * fbm(s * 0.05f, d * 0.05f, 3)) + v3(0.20f, 0.28f, 0.42f) * 0.12f * smoothstep(0.62f, 0.9f, fbm(s * 0.15f, d * 0.15f + 3.f, 3));
      base = lerp(ice, refl, fr);
    } else {
      f32 ndl = max_(0.f, dot(gN, md * v3(side, 1, 1))) ;   // md is on +x; mirror for the other side
      V3 mdS = v3(md.x * side, md.y, md.z); ndl = max_(0.f, dot(gN, norm(mdS)));
      f32 shadow = 1.0f;
      // tree shadows on the snow: patchy bands where the forest is dense
      Biome b = biomeAt(s, side); f32 tsh = smoothstep(0.35f, 0.7f, vnoise(s * 0.11f, d * 0.11f) ) * b.forest * smoothstep(10.f, 40.f, d + 20.f);
      shadow = 1.0f - 0.8f * tsh * moonSide * 0.0f - 0.7f * tsh;
      f32 moonLight = ndl * 0.8f * (moonSide > 0 ? 0.35f : 1.0f);
      V3 sn = v3(0.70f, 0.80f, 1.0f);
      V3 amb = v3(0.030f, 0.050f, 0.095f);
      V3 col = sn * (amb * 1.5f + moonCol * moonLight * 0.42f * shadow);
      f32 spill = (d < 10.f ? spillAt(org.z + dir.z * tG) * fexp(-d * 0.35f) : 0.f);
      col += v3(0.95f, 0.60f, 0.28f) * spill * 0.30f * max_(gN.y, 0.f);
      // glittering ice crystals
      f32 gl = 0; { int gx = (int)floor_(s * 18.f), gz = (int)floor_(d * 18.f); u32 h = hash3i(gx, gz, (int)(g_ws.time * 3.f) & 3); if ((h & 1023) < 4u && d < 90.f) gl = 1.2f * (1.0f - d / 90.f); }
      col += v3(0.7f, 0.85f, 1.0f) * gl * (0.4f + moonLight);
      // rock / forest floor darkening where the slope is steep
      col *= (1.0f - 0.5f * smoothstep(0.7f, 0.3f, gN.y));
      base = col;
    }
    base = lerp(base, fogC * (1.0f + 0.5f * mist), fogA);
  } else {
    // mountains + sky
    f32 hyp = sqrt_(dir.x * dir.x + dir.z * dir.z); f32 elT = dir.y / max_(hyp, 1e-4f);
    bool done = false;
    for (int j = 0; j < 3 && !done; j++) { bool hit; V3 mc = mountainLayer(j, side, dir, 0.f, org.y, hyp, elT, pixAng, hit); if (hit) { base = mc; done = true; } }
    if (!done) base = skyColor(dir, pixAng, true);
  }
  acc += base * T;
  // ---- falling snow (streaks) in layers, added on top
  if (flakeAmt > 0) {
    static const f32 FD[5] = {1.9f, 3.6f, 7.0f, 14.0f, 28.0f};
    f32 flakes = 0; V3 fc = v3(0, 0, 0);
    f32 vtrain = 15.0f; f32 fall = 1.1f;                         // relative motion: train speed (backwards) and fall speed
    for (int L = 0; L < 5; L++) {
      f32 dL = FD[L]; f32 t = (dL - ox) * inv; if (t <= 0 || t > tG) continue;
      f32 y = org.y + dir.y * t, zz = S + org.z + dir.z * t + g_ws.time * 0.4f * (1.0f + L * 0.0f);
      f32 cell = 0.22f + 0.17f * dL;                             // world metres per cell
      f32 sy = y + g_ws.time * fall * (1.0f + 0.06f * L);
      f32 gx = zz / cell, gy = sy / cell; int ix = (int)floor_(gx), iy = (int)floor_(gy);
      f32 rflake = (0.008f + 0.0028f * dL) * 0.5f;
      f32 streak = vtrain * 0.011f / cell;   // in cells: motion blur length along z
      f32 pixW = t * pixAng / cell;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        u32 h = hash3i(ix + i, iy + j, L * 13 + 3);
        if ((h & 255) > 120u) continue;
        f32 fx = ix + i + 0.15f + 0.7f * h2f(hash_u32(h + 1)), fy = iy + j + 0.15f + 0.7f * h2f(hash_u32(h + 2));
        f32 wob = fsin(g_ws.time * (1.0f + 1.5f * h2f(hash_u32(h + 3))) + (f32)(h & 255)) * 0.15f;
        fx += wob;
        // capsule along z (relative motion) of half-length streak
        f32 px = gx - fx, py = gy - fy; f32 cx_ = clamp_(px, -streak, streak * 0.0f + 0.0f); f32 ddx = px - cx_, ddy = py;
        f32 dist = sqrt_(ddx * ddx + ddy * ddy); f32 rr = rflake / cell + pixW * 0.6f;
        f32 sz = 0.3f + 0.7f * h2f(hash_u32(h + 4));
        f32 aa = smoothstep(rr * sz, rr * sz * 0.2f, dist) * (rr / (rr + 0.0f));
        // soft bokeh for the nearest layer
        f32 al = aa * (L == 0 ? 0.55f : 0.85f) * sz;
        flakes += al * (rflake / (rflake + pixW * cell * 0.3f)) ;
      }
      f32 lightL = 0.3f + 1.7f * fexp(-dL * 0.12f) * spillAt(org.z + dir.z * t);
      fc = fc + v3(0.55f, 0.7f, 1.0f) * (0.18f + 0.35f * (side > 0 ? 0.4f : 1.0f)) * (flakes > 0 ? 1.f : 0.f) * 0.0f;
      V3 fcol = v3(0.55f, 0.70f, 1.0f) * 0.30f + v3(1.0f, 0.65f, 0.30f) * 0.45f * (lightL - 0.3f) / 1.7f;
      acc = acc + fcol * (flakes * flakeAmt * (1.0f / (1.0f + 0.15f * L)));
      flakes = 0;
    }
  }
  return acc;
}
