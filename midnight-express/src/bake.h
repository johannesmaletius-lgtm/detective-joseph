// Offline/native lighting bake: BVH, per-vertex direct (area-sampled soft shadows) + multi-bounce GI + AO.
// Result is stored per vertex (RGBE), loaded by the real-time renderer.
#pragma once
#include "materials.h"

struct Bk {            // 20 bytes per vertex
  u32 A, B, C;         // RGBE irradiance (E = irradiance/pi): A warm static, B candle group, C cool sky
  u8 ox, oy, dirn, ao; // dominant incident light direction (octahedral), directionality, ambient occlusion
  u8 moon, candle, p0, p1;
};
static Bk* g_bk = 0;
struct BkF { V3 A, B, C, dir; f32 dirn, ao, moon; int candle; };   // decoded copy used by the shader (no per-pixel RGBE unpacking)
static BkF* g_bkf = 0;
static void bakeDecode();

static f32 g_expTab[256];
static void bkInitTables() { for (int e = 0; e < 256; e++) { union { f32 f; u32 u; } c; int ee = e - 136 + 127; c.u = ee <= 0 ? 0 : (u32)ee << 23; g_expTab[e] = c.f; } g_expTab[0] = 0; }
static inline V3 unpackRGBE(u32 p) {
  f32 s = g_expTab[p >> 24];
  return v3((f32)(p & 255) * s + 0.5f * s * ((p & 255) ? 1 : 0), (f32)((p >> 8) & 255) * s + 0.5f * s * (((p >> 8) & 255) ? 1 : 0), (f32)((p >> 16) & 255) * s + 0.5f * s * (((p >> 16) & 255) ? 1 : 0));
}
static inline u32 packRGBE(V3 c) {
  f32 m = max_(c.x, max_(c.y, c.z)); if (m < 1e-7f) return 0;
  union { f32 f; u32 u; } b; b.f = m; int e = (int)((b.u >> 23) & 255) - 126;          // m = f * 2^e, f in [0.5,1)
  union { f32 f; u32 u; } sc; sc.u = (u32)(127 + 8 - e) << 23;                          // 2^(8-e)
  f32 s = sc.f;
  u32 r = (u32)clamp_(c.x * s, 0.f, 255.f), g = (u32)clamp_(c.y * s, 0.f, 255.f), bb = (u32)clamp_(c.z * s, 0.f, 255.f);
  return r | (g << 8) | (bb << 16) | ((u32)(e + 128) << 24);
}

// ---------------------------------------------------------------- octahedral direction encoding
static inline void octEncode(V3 n, u8& ox, u8& oy) {
  f32 s = fabs_(n.x) + fabs_(n.y) + fabs_(n.z); n = n * (1.0f / (s > 1e-9f ? s : 1));
  f32 x = n.x, y = n.z;
  if (n.y < 0) { f32 nx = (1 - fabs_(y)) * sign_(x), ny = (1 - fabs_(x)) * sign_(y); x = nx; y = ny; }
  ox = (u8)clamp_(x * 127.5f + 127.5f, 0.f, 255.f); oy = (u8)clamp_(y * 127.5f + 127.5f, 0.f, 255.f);
}
static inline V3 octDecode(u8 ox, u8 oy) {
  f32 x = ((f32)ox - 127.5f) / 127.5f, y = ((f32)oy - 127.5f) / 127.5f;
  V3 n = v3(x, 1 - fabs_(x) - fabs_(y), y);
  if (n.y < 0) { f32 nx = (1 - fabs_(n.z)) * sign_(n.x), nz = (1 - fabs_(n.x)) * sign_(n.z); n.x = nx; n.z = nz; }
  return norm(n);
}

#ifdef NATIVE
#include <thread>
#include <vector>
#include <math.h>

struct BTri { V3 p0, e1, e2; };
struct BNode { f32 mn[3]; u32 a; f32 mx[3]; u32 b; };   // b==0: interior (children a, a+1) else leaf [a, a+b)
struct Bvh {
  std::vector<BTri> tris; std::vector<u32> orig; std::vector<BNode> nodes;

  void build(const std::vector<u32>& list) {
    u32 n = (u32)list.size(); tris.resize(n); orig.resize(n);
    std::vector<V3> cen(n), bmn(n), bmx(n); std::vector<u32> ord(n);
    for (u32 i = 0; i < n; i++) {
      u32 t = list[i]; V3 a = S.v[S.idx[t * 3]].p, b = S.v[S.idx[t * 3 + 1]].p, c = S.v[S.idx[t * 3 + 2]].p;
      bmn[i] = min3(a, min3(b, c)); bmx[i] = max3(a, max3(b, c)); cen[i] = (bmn[i] + bmx[i]) * 0.5f; ord[i] = i;
    }
    nodes.reserve(n / 2 + 8); nodes.push_back(BNode());
    buildRec(0, ord, 0, n, cen, bmn, bmx);
    std::vector<BTri> nt(n); std::vector<u32> no(n);
    for (u32 i = 0; i < n; i++) {
      u32 t = list[ord[i]]; V3 a = S.v[S.idx[t * 3]].p, b = S.v[S.idx[t * 3 + 1]].p, c = S.v[S.idx[t * 3 + 2]].p;
      nt[i].p0 = a; nt[i].e1 = b - a; nt[i].e2 = c - a; no[i] = t;
    }
    tris.swap(nt); orig.swap(no);
  }
  static f32 area(V3 mn, V3 mx) { V3 d = mx - mn; return 2 * (d.x * d.y + d.y * d.z + d.z * d.x); }
  void buildRec(u32 ni, std::vector<u32>& ord, u32 s, u32 e, std::vector<V3>& cen, std::vector<V3>& bmn, std::vector<V3>& bmx) {
    V3 mn = v3(1e30f, 1e30f, 1e30f), mx = v3(-1e30f, -1e30f, -1e30f), cmn = mn, cmx = mx;
    for (u32 i = s; i < e; i++) { mn = min3(mn, bmn[ord[i]]); mx = max3(mx, bmx[ord[i]]); cmn = min3(cmn, cen[ord[i]]); cmx = max3(cmx, cen[ord[i]]); }
    BNode nd; nd.mn[0] = mn.x; nd.mn[1] = mn.y; nd.mn[2] = mn.z; nd.mx[0] = mx.x; nd.mx[1] = mx.y; nd.mx[2] = mx.z; nd.a = s; nd.b = e - s;
    if (e - s <= 4) { nodes[ni] = nd; return; }
    V3 ext = cmx - cmn; int ax = ext.x > ext.y ? (ext.x > ext.z ? 0 : 2) : (ext.y > ext.z ? 1 : 2);
    f32 lo = (&cmn.x)[ax], hi = (&cmx.x)[ax];
    if (hi - lo < 1e-9f) { nodes[ni] = nd; return; }
    const int NB = 16; struct Bin { V3 mn, mx; u32 c; } bins[NB];
    for (int b = 0; b < NB; b++) { bins[b].mn = v3(1e30f, 1e30f, 1e30f); bins[b].mx = v3(-1e30f, -1e30f, -1e30f); bins[b].c = 0; }
    for (u32 i = s; i < e; i++) {
      int b = (int)((((&cen[ord[i]].x)[ax]) - lo) / (hi - lo) * NB * 0.9999f); bins[b].c++; bins[b].mn = min3(bins[b].mn, bmn[ord[i]]); bins[b].mx = max3(bins[b].mx, bmx[ord[i]]);
    }
    f32 best = 1e30f; int bestB = -1;
    for (int sp = 1; sp < NB; sp++) {
      V3 amn = v3(1e30f, 1e30f, 1e30f), amx = v3(-1e30f, -1e30f, -1e30f), cmn2 = amn, cmx2 = amx; u32 ac = 0, bc = 0;
      for (int b = 0; b < sp; b++) if (bins[b].c) { amn = min3(amn, bins[b].mn); amx = max3(amx, bins[b].mx); ac += bins[b].c; }
      for (int b = sp; b < NB; b++) if (bins[b].c) { cmn2 = min3(cmn2, bins[b].mn); cmx2 = max3(cmx2, bins[b].mx); bc += bins[b].c; }
      if (!ac || !bc) continue;
      f32 cost = area(amn, amx) * ac + area(cmn2, cmx2) * bc; if (cost < best) { best = cost; bestB = sp; }
    }
    u32 m = s;
    if (bestB < 0) m = (s + e) / 2;
    else {
      u32 i = s, j = e;
      while (i < j) { int b = (int)((((&cen[ord[i]].x)[ax]) - lo) / (hi - lo) * NB * 0.9999f); if (b < bestB) i++; else { u32 t = ord[i]; ord[i] = ord[--j]; ord[j] = t; } }
      m = i; if (m == s || m == e) m = (s + e) / 2;
    }
    u32 left = (u32)nodes.size(); nodes.push_back(BNode()); nodes.push_back(BNode());
    nd.a = left; nd.b = 0; nodes[ni] = nd;
    buildRec(left, ord, s, m, cen, bmn, bmx); buildRec(left + 1, ord, m, e, cen, bmn, bmx);
  }

  static inline bool hitTri(const BTri& T, V3 o, V3 d, f32 tmax, f32& t, f32& u, f32& v) {
    V3 pv = cross(d, T.e2); f32 det = dot(T.e1, pv);
    if (fabs_(det) < 1e-12f) return false;
    f32 id = 1.0f / det; V3 tv = o - T.p0; u = dot(tv, pv) * id; if (u < 0 || u > 1) return false;
    V3 qv = cross(tv, T.e1); v = dot(d, qv) * id; if (v < 0 || u + v > 1) return false;
    t = dot(T.e2, qv) * id; return t > 1e-5f && t < tmax;
  }
  static inline bool slab(const BNode& n, V3 o, V3 inv, f32 tmax, f32& tn) {
    f32 t0 = (n.mn[0] - o.x) * inv.x, t1 = (n.mx[0] - o.x) * inv.x; f32 tmin = min_(t0, t1), tx = max_(t0, t1);
    t0 = (n.mn[1] - o.y) * inv.y; t1 = (n.mx[1] - o.y) * inv.y; tmin = max_(tmin, min_(t0, t1)); tx = min_(tx, max_(t0, t1));
    t0 = (n.mn[2] - o.z) * inv.z; t1 = (n.mx[2] - o.z) * inv.z; tmin = max_(tmin, min_(t0, t1)); tx = min_(tx, max_(t0, t1));
    tn = tmin; return tx >= max_(tmin, 0.f) && tmin < tmax;
  }
  bool anyHit(V3 o, V3 d, f32 tmax) const {
    V3 inv = v3(1.0f / (fabs_(d.x) < 1e-12f ? 1e-12f : d.x), 1.0f / (fabs_(d.y) < 1e-12f ? 1e-12f : d.y), 1.0f / (fabs_(d.z) < 1e-12f ? 1e-12f : d.z));
    u32 stack[64]; int sp = 0; stack[sp++] = 0;
    while (sp) {
      const BNode& n = nodes[stack[--sp]]; f32 tn;
      if (!slab(n, o, inv, tmax, tn)) continue;
      if (n.b) { for (u32 i = n.a; i < n.a + n.b; i++) { f32 t, u, v; if (hitTri(tris[i], o, d, tmax, t, u, v)) return true; } }
      else { stack[sp++] = n.a; stack[sp++] = n.a + 1; }
    }
    return false;
  }
  bool closest(V3 o, V3 d, f32 tmax, f32& tOut, u32& triOut, f32& uOut, f32& vOut) const {
    V3 inv = v3(1.0f / (fabs_(d.x) < 1e-12f ? 1e-12f : d.x), 1.0f / (fabs_(d.y) < 1e-12f ? 1e-12f : d.y), 1.0f / (fabs_(d.z) < 1e-12f ? 1e-12f : d.z));
    u32 stack[64]; int sp = 0; stack[sp++] = 0; bool hit = false; f32 best = tmax;
    while (sp) {
      const BNode& n = nodes[stack[--sp]]; f32 tn;
      if (!slab(n, o, inv, best, tn)) continue;
      if (n.b) { for (u32 i = n.a; i < n.a + n.b; i++) { f32 t, u, v; if (hitTri(tris[i], o, d, best, t, u, v)) { best = t; tOut = t; triOut = orig[i]; uOut = u; vOut = v; hit = true; } } }
      else { stack[sp++] = n.a; stack[sp++] = n.a + 1; }
    }
    return hit;
  }
};

template <class F> static void parallelFor(u32 n, int nth, F fn) {
  std::vector<std::thread> th; std::vector<u32> cur(1, 0);
  static volatile u32 counter; counter = 0;
  for (int t = 0; t < nth; t++) th.emplace_back([&, t]() {
    for (;;) { u32 i = __sync_fetch_and_add(&counter, 256u); if (i >= n) break; u32 e = i + 256 < n ? i + 256 : n; for (u32 k = i; k < e; k++) fn(k, t); }
  });
  for (auto& x : th) x.join();
}

static inline f32 radicalInverse(u32 b) { b = (b << 16) | (b >> 16); b = ((b & 0x55555555) << 1) | ((b & 0xAAAAAAAA) >> 1); b = ((b & 0x33333333) << 2) | ((b & 0xCCCCCCCC) >> 2); b = ((b & 0x0F0F0F0F) << 4) | ((b & 0xF0F0F0F0) >> 4); b = ((b & 0x00FF00FF) << 8) | ((b & 0xFF00FF00) >> 8); return (f32)b * 2.3283064365386963e-10f; }


static f32 lightEmission(const Light& l, V3 outDir) {
  f32 d = dot(outDir, v3(0, -1, 0));
  switch (l.type) {
    case LT_LAMP: return 0.22f + 0.78f * smoothstep(-0.55f, 0.85f, d);
    case LT_SCONCE: return 0.62f + 0.38f * d;
    case LT_DOWN: return smoothstep(0.25f, 0.85f, d);
    case LT_POINT: return l.dir.y > 0.5f ? 1.0f : (0.55f + 0.45f * smoothstep(-0.9f, 0.5f, d));
    default: return 1.0f;
  }
}

struct BakeCfg { int rays; int passes; int threads; int shadowSamples; };

static void bakeLighting(BakeCfg cfg) {
  bkInitTables(); matInit();
  u32 nv = S.v.n, nt = S.nTri();
  // occluder sets
  std::vector<u32> allT, moonT;
  for (u32 t = 0; t < nt; t++) {
    const Obj& o = S.obj[S.tobj[t]];
    if (o.flags & OF_NOSHADOW) continue;
    allT.push_back(t); if (o.flags & OF_MOON_OCC) moonT.push_back(t);
  }
  Bvh bvh, moonBvh; bvh.build(allT); moonBvh.build(moonT);
  fprintf(stderr, "bake: bvh %zu tris, moon %zu tris\n", allT.size(), moonT.size());
  std::vector<V3> Ed(nv * 3), Et(nv * 3), Et2(nv * 3), Cmoon(nv), dirD(nv); std::vector<f32> lumD(nv), aoV(nv), moonV(nv); std::vector<i32> candleOf(nv);
  // dense candle indices
  std::vector<i32> candleIds; for (u32 i = 0; i < S.lights.n; i++) if (S.lights[i].group == 1) candleIds.push_back(S.lights[i].id);

  V3 md = norm(g_moonDir);
  // ---- direct lighting
  parallelFor(nv, cfg.threads, [&](u32 i, int th) {
    const Vtx& vx = S.v[i]; V3 N = vx.n; V3 P = vx.p + N * 0.004f; Rng rng(i * 7919 + 13);
    V3 E[3] = {v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)}; V3 dacc = v3(0, 0, 0); f32 lacc = 0; f32 bestC = 0; i32 bestId = -1;
    for (u32 li = 0; li < S.lights.n; li++) {
      const Light& l = S.lights[li];
      f32 cut = (l.type == LT_WINDOW || l.type == LT_DOOR) ? 7.0f : (l.group == 1 ? 3.0f : 5.5f);
      V3 dc = l.pos - P; f32 d2 = len2(dc); if (d2 > cut * cut) continue;
      bool area = l.type == LT_WINDOW || l.type == LT_DOOR;
      int ns = area ? 6 : (l.radius > 0.03f ? cfg.shadowSamples : (l.group == 1 ? 4 : 2));
      f32 acc = 0; V3 col = v3(0, 0, 0); V3 dsum = v3(0, 0, 0);
      for (int k = 0; k < ns; k++) {
        V3 Q;
        if (area) { f32 a = rng.f() * 2 - 1, b = rng.f() * 2 - 1; Q = l.pos + l.ax * a + l.ay * b; }
        else Q = l.pos + rng.unitVec() * (l.radius * rng.f());
        V3 L = Q - P; f32 dist2 = len2(L); f32 dist = sqrt_(dist2); L = L * (1.0f / dist);
        f32 ndl = dot(N, L); if (ndl <= 0) continue;
        f32 fe = 1.0f;
        if (area) { f32 cw = dot(-L, l.dir); if (cw <= 0) continue; fe = cw; }
        else fe = lightEmission(l, -L);
        if (fe <= 0) continue;
        if (bvh.anyHit(P, L, dist - 0.01f)) continue;
        f32 w = ndl * fe / (dist2 + 0.0025f);
        if (area) w *= (4.0f * len(l.ax) * len(l.ay)) / (f32)ns * 1.0f; else w *= 1.0f / (f32)ns;
        w *= l.intensity;
        acc += w; dsum += L * w;
      }
      if (acc <= 0) continue;
      V3 c = l.color * acc; E[l.group] += c;
      f32 lm = luma(c); dacc += dsum * (lm / acc); lacc += lm;
      if (l.group == 1 && lm > bestC) { bestC = lm; bestId = l.id; }
    }
    for (int g = 0; g < 3; g++) Ed[i * 3 + g] = E[g];
    dirD[i] = dacc; lumD[i] = lacc; candleOf[i] = bestId;
    // moon: furniture occlusion (soft) + window opening for bounce source
    f32 vis = 0; for (int k = 0; k < 8; k++) {
      V3 j = norm(md + (rng.unitVec() * 0.035f)); if (!moonBvh.anyHit(P, j, 40.0f)) vis += 0.125f;
    }
    moonV[i] = vis;
    f32 ndm = max_(0.f, dot(N, md));
    // through-window test (side wall in direction of the moon)
    f32 win = 0; { f32 sx = md.x > 0 ? 1.f : -1.f; f32 t = (sx * HW - P.x) / md.x; if (t > 0) { f32 y = P.y + md.y * t, z = P.z + md.z * t; f32 bz = (z / PITCH) + BAYC; int bi = (int)floor_(bz + 0.5f); if (bi >= 0 && bi < NBAY && fabs_(z - bayZ(bi)) < WIN_HW - 0.05f && y > WIN_Y0 && y < WIN_Y1) win = 1; } }
    Cmoon[i] = g_moonCol * (g_moonIntensity * ndm * vis * win * 0.5f);
  });
  fprintf(stderr, "bake: direct done\n");
  for (u32 i = 0; i < nv; i++) for (int g = 0; g < 3; g++) Et[i * 3 + g] = Ed[i * 3 + g] + (g == 2 ? Cmoon[i] : v3(0, 0, 0));

  // ---- gather passes
  std::vector<V3> Eind(nv * 3), dirI(nv); std::vector<f32> lumI(nv);
  for (int pass = 0; pass < cfg.passes; pass++) {
    parallelFor(nv, cfg.threads, [&](u32 i, int th) {
      const Vtx& vx = S.v[i]; V3 N = vx.n; V3 P = vx.p + N * 0.004f; Rng rng(i * 31337 + pass * 977 + 5);
      V3 T = fabs_(N.y) < 0.9f ? norm(cross(N, v3(0, 1, 0))) : norm(cross(N, v3(1, 0, 0))); V3 Bt = cross(N, T);
      f32 rot = rng.f() * TAU_F; u32 scr = hash_u32(i * 2654435761U + pass);
      V3 acc[3] = {v3(0, 0, 0), v3(0, 0, 0), v3(0, 0, 0)}; V3 dacc = v3(0, 0, 0); f32 lacc = 0; f32 occ = 0;
      int NR = cfg.rays;
      for (int k = 0; k < NR; k++) {
        f32 u1 = ((f32)k + rng.f()) / NR, u2 = fract_(radicalInverse((u32)k ^ scr) + (f32)(scr >> 8) * (1.0f / 16777216.0f));
        f32 r = sqrt_(u1), phi = TAU_F * u2 + rot;
        V3 d = T * (r * fcos(phi)) + Bt * (r * fsin(phi)) + N * sqrt_(max_(0.f, 1 - u1));
        f32 t, u, v; u32 tri;
        if (!bvh.closest(P, d, 60.0f, t, tri, u, v)) continue;
        if (pass == 0 && t < 0.45f) occ += 1.0f - t / 0.45f;
        u32 ia = S.idx[tri * 3], ib = S.idx[tri * 3 + 1], ic = S.idx[tri * 3 + 2]; f32 w = 1 - u - v;
        const Vtx &va = S.v[ia]; V3 hn = va.n; if (dot(hn, d) > 0.2f && !(S.obj[S.tobj[tri]].flags & OF_DOUBLE)) continue;   // back face: skip
        V3 alb = g_mat[S.tmat[tri]].albedo;
        for (int g = 0; g < 3; g++) {
          V3 eh = Et[ia * 3 + g] * w + Et[ib * 3 + g] * u + Et[ic * 3 + g] * v;
          V3 L = alb * eh; acc[g] += L; f32 lm = luma(L); dacc += d * lm; lacc += lm;
        }
      }
      for (int g = 0; g < 3; g++) Eind[i * 3 + g] = acc[g] * (1.0f / NR);
      dirI[i] = dacc * (1.0f / NR); lumI[i] = lacc / NR;
      if (pass == 0) aoV[i] = 1.0f - sat(occ / NR * 1.35f);
    });
    for (u32 i = 0; i < nv; i++) for (int g = 0; g < 3; g++) Et[i * 3 + g] = Ed[i * 3 + g] + Eind[i * 3 + g] + (g == 2 ? Cmoon[i] : v3(0, 0, 0));
    fprintf(stderr, "bake: pass %d done\n", pass + 1);
  }
  // ---- pack
  g_bk = aalloc<Bk>(nv);
  for (u32 i = 0; i < nv; i++) {
    Bk& b = g_bk[i];
    b.A = packRGBE(Ed[i * 3 + 0] + Eind[i * 3 + 0]); b.B = packRGBE(Ed[i * 3 + 1] + Eind[i * 3 + 1]); b.C = packRGBE(Ed[i * 3 + 2] + Eind[i * 3 + 2]);
    V3 dv = dirD[i] + dirI[i]; f32 ls = lumD[i] + lumI[i]; f32 dl = len(dv);
    V3 dn = dl > 1e-9f ? dv * (1.0f / dl) : S.v[i].n; octEncode(dn, b.ox, b.oy);
    b.dirn = (u8)(clamp_(ls > 1e-9f ? dl / ls : 0.f, 0.f, 1.f) * 255.f);
    b.ao = (u8)(aoV[i] * 255.f); b.moon = (u8)(moonV[i] * 255.f);
    i32 cid = candleOf[i]; int ci = 0; for (size_t k = 0; k < candleIds.size(); k++) if (candleIds[k] == cid) ci = (int)k;
    b.candle = (u8)ci; b.p0 = b.p1 = 0;
  }
}

static u32 meshHash() {
  u32 h = 2166136261u; for (u32 i = 0; i < S.v.n; i += 7) { h = (h ^ hash_u32((u32)(i32)(S.v[i].p.x * 1000.f) + (u32)(i32)(S.v[i].p.y * 3000.f) * 31u + (u32)(i32)(S.v[i].p.z * 7000.f))) * 16777619u; }
  return h ^ S.v.n;
}
static bool bakeSave(const char* path) {
  FILE* f = fopen(path, "wb"); if (!f) return false; u32 hdr[4] = {0x4D455842u, S.v.n, meshHash(), (u32)sizeof(Bk)};
  fwrite(hdr, 4, 4, f); fwrite(g_bk, sizeof(Bk), S.v.n, f); fclose(f); return true;
}
static bool bakeLoadFile(const char* path) {
  FILE* f = fopen(path, "rb"); if (!f) return false; u32 hdr[4]; if (fread(hdr, 4, 4, f) != 4) { fclose(f); return false; }
  if (hdr[0] != 0x4D455842u || hdr[1] != S.v.n || hdr[2] != meshHash() || hdr[3] != sizeof(Bk)) { fclose(f); return false; }
  bkInitTables(); g_bk = aalloc<Bk>(S.v.n); size_t r = fread(g_bk, sizeof(Bk), S.v.n, f); fclose(f); if (r == S.v.n) bakeDecode(); return r == S.v.n;
}
#endif


static void bakeDecode() {
  u32 n = S.v.n; g_bkf = aalloc<BkF>(n);
  for (u32 i = 0; i < n; i++) {
    const Bk& k = g_bk[i]; BkF& o = g_bkf[i];
    o.A = unpackRGBE(k.A); o.B = unpackRGBE(k.B); o.C = unpackRGBE(k.C); o.dir = octDecode(k.ox, k.oy);
    o.dirn = (f32)k.dirn * (1.0f / 255.f); o.ao = (f32)k.ao * (1.0f / 255.f); o.moon = (f32)k.moon * (1.0f / 255.f); o.candle = k.candle;
  }
}

// runtime loader from memory (works in wasm as well)
static u32 meshHashRT() {
  u32 h = 2166136261u; for (u32 i = 0; i < S.v.n; i += 7) { h = (h ^ hash_u32((u32)(i32)(S.v[i].p.x * 1000.f) + (u32)(i32)(S.v[i].p.y * 3000.f) * 31u + (u32)(i32)(S.v[i].p.z * 7000.f))) * 16777619u; }
  return h ^ S.v.n;
}
static int bakeLoadMem(const u8* data, size_t n) {   // returns 0 ok, 1 bad header, 2 mismatch
  if (n < 16) return 1; const u32* hdr = (const u32*)data;
  if (hdr[0] != 0x4D455842u || hdr[3] != sizeof(Bk)) return 1;
  if (hdr[1] != S.v.n || hdr[2] != meshHashRT()) return 2;
  bkInitTables(); g_bk = (Bk*)(data + 16); bakeDecode(); return 0;
}
