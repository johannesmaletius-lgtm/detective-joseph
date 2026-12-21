// Frame renderer: visibility buffer -> deferred per-pixel shading from baked lighting -> glass/window -> particles -> TAA -> bloom -> grade.
#pragma once
#include "raster.h"
#include "texgen.h"
#include "world.h"

// ------------------------------------------------------------------------------------------------ tunables
struct Look {
  f32 kA = 1.0f, kB = 1.0f, kC = 1.0f;      // bake group gains (warm static, candles, cool sky)
  f32 moonGain = 1.0f;
  f32 exposure = 1.0f;
  f32 bloom = 0.10f;
  f32 grain = 0.020f;
  f32 vignette = 0.32f;
  f32 reflGain = 1.0f;
  f32 windowRefl = 1.0f;
  f32 ambient = 0.012f;
  f32 snow = 1.0f;
  f32 extGain = 0.7f;
  f32 fixedExposure = 0.0f;
};
static Look g_look;

// ------------------------------------------------------------------------------------------------ octahedral probes (RGBE)
struct Probe { V3 pos; int nm; int mres[8]; u32* mip[8]; V3* mipF[8]; };
static const int NPROBE = 8;
static Probe g_probe[NPROBE];
static int g_nprobe = 0;
static V3 g_boxMin, g_boxMax;
static f32 g_flick[256];
static int g_flameIdx[256];

static inline void octEncF(V3 n, f32& u, f32& v) {
  f32 s = fabs_(n.x) + fabs_(n.y) + fabs_(n.z); f32 inv = 1.0f / (s > 1e-9f ? s : 1.0f);
  f32 x = n.x * inv, y = n.z * inv;
  if (n.y < 0) { f32 nx = (1 - fabs_(y)) * (x >= 0 ? 1.f : -1.f), ny = (1 - fabs_(x)) * (y >= 0 ? 1.f : -1.f); x = nx; y = ny; }
  u = x * 0.5f + 0.5f; v = y * 0.5f + 0.5f;
}
static inline V3 octDecF(f32 u, f32 v) {
  f32 x = u * 2 - 1, y = v * 2 - 1; V3 n = v3(x, 1 - fabs_(x) - fabs_(y), y);
  if (n.y < 0) { f32 nx = (1 - fabs_(n.z)) * (n.x >= 0 ? 1.f : -1.f), nz = (1 - fabs_(n.x)) * (n.z >= 0 ? 1.f : -1.f); n.x = nx; n.z = nz; }
  return norm(n);
}
static inline V3 probeFetch(const Probe& p, int m, f32 u, f32 v) {
  int w = p.mres[m]; f32 x = u * w - 0.5f, y = v * w - 0.5f; f32 fx = floor_(x), fy = floor_(y); f32 tx = x - fx, ty = y - fy;
  int x0 = iclamp((int)fx, 0, w - 1), x1 = iclamp((int)fx + 1, 0, w - 1), y0 = iclamp((int)fy, 0, w - 1), y1 = iclamp((int)fy + 1, 0, w - 1);
  const V3* q = p.mipF[m];
  V3 a = q[y0 * w + x0], b = q[y0 * w + x1], c = q[y1 * w + x0], d = q[y1 * w + x1];
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}
static V3 probeSample(const Probe& p, V3 P, V3 R, f32 rough) {
  // box projection
  f32 tx = R.x > 1e-5f ? (g_boxMax.x - P.x) / R.x : (R.x < -1e-5f ? (g_boxMin.x - P.x) / R.x : 1e9f);
  f32 ty = R.y > 1e-5f ? (g_boxMax.y - P.y) / R.y : (R.y < -1e-5f ? (g_boxMin.y - P.y) / R.y : 1e9f);
  f32 tz = R.z > 1e-5f ? (g_boxMax.z - P.z) / R.z : (R.z < -1e-5f ? (g_boxMin.z - P.z) / R.z : 1e9f);
  f32 t = min_(tx, min_(ty, tz)); if (t < 0) t = 0;
  V3 hp = P + R * t; V3 dir = norm(hp - p.pos);
  f32 lod = rough <= 0.03f ? 0.f : max_(0.f, 6.15f + 2.0f * flog2(rough));
  if (lod > (f32)(p.nm - 1)) lod = (f32)(p.nm - 1);
  f32 u, v; octEncF(dir, u, v);
  int m = (int)lod; f32 fr = lod - (f32)m;
  V3 a = probeFetch(p, m, u, v);
  if (fr > 0.05f && m + 1 < p.nm) a = lerp(a, probeFetch(p, m + 1, u, v), fr);
  return a;
}
static V3 sceneProbe(V3 P, V3 R, f32 rough) {
  if (g_nprobe == 0) return v3(0, 0, 0);
  // blend the two probes nearest along the carriage axis
  f32 zf = (P.z - g_probe[0].pos.z) / ((g_probe[g_nprobe - 1].pos.z - g_probe[0].pos.z) / (f32)(g_nprobe - 1)); zf = clamp_(zf, 0.f, (f32)g_nprobe - 1.001f);
  int i = (int)zf; f32 f = zf - (f32)i;
  V3 a = probeSample(g_probe[i], P, R, rough);
  if (f < 0.04f) return a;
  V3 b = probeSample(g_probe[i + 1], P, R, rough);
  return lerp(a, b, f * f * (3 - 2 * f));
}

// ------------------------------------------------------------------------------------------------ animation
static V3* g_wp = 0;          // animated world positions (copy of S.v positions)
// puzzle state (Wagen 24): switch positions 0..1 (1 = up), pult lamps 0..1, hidden props (cap, punch, seal)
static f32 g_swV[32], g_lampV[32], g_hideV[8];
static f32 g_doorT = 0, g_doorV = 0;      // Ausgang: Tür (Ziel / aktuell), 0 = zu, 1 = offen
static u8* g_isGlassTri = 0;  // 0 opaque, 1 glass layer
static u8* g_objGlass = 0;    // object has glass-layer triangles
static u8 g_layerOfMat[MAT_COUNT];

static void animInit() {
  g_wp = aalloc<V3>(S.v.n); for (u32 i = 0; i < S.v.n; i++) g_wp[i] = S.v[i].p;
  mzero(g_layerOfMat, sizeof g_layerOfMat); g_layerOfMat[MAT_GLASS] = 1; g_layerOfMat[MAT_WINDOW] = 1;
  g_objGlass = aalloc<u8>(S.obj.n);
  for (u32 o = 0; o < S.obj.n; o++) { const Obj& ob = S.obj[o]; for (u32 t = ob.t0; t < ob.t1; t++) if (g_layerOfMat[S.tmat[t]]) { g_objGlass[o] = 1; break; } }
  // dense candle index for flame flicker (same order as the bake)
  int n = 0; for (u32 i = 0; i < S.lights.n; i++) if (S.lights[i].group == 1) { if (S.lights[i].id >= 0 && S.lights[i].id < 256) g_flameIdx[S.lights[i].id] = n; n++; }
}
static void updateFlicker(f32 t) {
  for (int i = 0; i < 64; i++) {
    f32 ph = (f32)i * 1.713f;
    f32 f = 0.90f + 0.10f * (vnoise1(t * 7.0f + ph * 3.f) * 2.f - 1.f) + 0.05f * fsin(t * 17.0f + ph * 5.f) + 0.04f * fsin(t * 31.0f + ph);
    f32 gust = smoothstep(0.84f, 0.97f, vnoise1(t * 0.6f + ph * 9.f)); f -= 0.22f * gust;
    g_flick[i] = f;
  }
}
static void animate(f32 t) {
  updateFlicker(t);
#ifdef SCENE_AUSGANG
  g_look.kC = fireGlow(t);                                       // der Feuerschein vor den Fenstern flackert (Fensterlicht = Gruppe C)
#endif
  for (u32 o = 0; o < S.obj.n; o++) {
    const Obj& ob = S.obj[o]; if (!ob.anim) continue;
    switch (ob.anim) {
      case AN_SWAY: {
        f32 a1 = ob.amp * fsin(ob.freq * TAU_F * t + ob.phase), a2 = ob.amp * 0.7f * fsin(ob.freq * TAU_F * t * 0.83f + ob.phase * 1.7f);
        for (u32 i = ob.v0; i < ob.v1; i++) g_wp[i] = ob.pivot + rotX(rotZ(S.v[i].p - ob.pivot, a1), a2);
      } break;
      case AN_CURTAIN: {
        for (u32 i = ob.v0; i < ob.v1; i++) {
          V3 p = S.v[i].p; f32 h = clamp_((ob.pivot.y - p.y) * (1.0f / 1.6f), 0.f, 1.f); h = h * h;
          f32 inward = p.x > 0 ? -1.f : 1.f;
          f32 sw = 0.007f * fsin(t * 0.9f + ob.phase + p.z * 2.3f + p.y * 1.2f) + 0.012f * fsin(t * 0.43f + ob.phase * 1.3f);
          g_wp[i] = p + v3(inward * sw * h, 0, 0.004f * h * fsin(t * 0.7f + ob.phase + p.y * 3.f));
        }
      } break;
      case AN_FLAME: {
        int ci = g_flameIdx[ob.tag & 255]; f32 f = g_flick[ci & 63];
        f32 lean = 0.0035f * fsin(t * 5.1f + ob.phase) + 0.002f * (1.0f - f);
        for (u32 i = ob.v0; i < ob.v1; i++) {
          V3 r = S.v[i].p - ob.pivot; f32 hh = r.y * 1.0f;
          g_wp[i] = ob.pivot + v3(r.x * (0.9f + 0.1f * f) + lean * hh * 40.f * 0.25f, r.y * (0.82f + 0.4f * f), r.z * (0.9f + 0.1f * f) + 0.5f * lean * hh * 40.f * 0.25f);
        }
      } break;
      case AN_SWITCH: {      // toggle lever: rotate about the pivot around the world x axis; amp = angle between the two end positions
        f32 a = ob.amp * (1.0f - g_swV[ob.tag & 31]);
        for (u32 i = ob.v0; i < ob.v1; i++) g_wp[i] = ob.pivot + rotX(S.v[i].p - ob.pivot, a);
      } break;
      case AN_DOOR: {        // Türflügel: um die senkrechte Angel (pivot) drehen; amp = Winkel bei ganz offener Tür
        f32 a = ob.amp * g_doorV;
        for (u32 i = ob.v0; i < ob.v1; i++) g_wp[i] = ob.pivot + rotY(S.v[i].p - ob.pivot, a);
      } break;
      case AN_HIDE: {        // picked-up or removed props sink out of sight under the floor
        V3 off = g_hideV[ob.tag & 7] > 0.5f ? v3(0, -60.f, 0) : v3(0, 0, 0);
        for (u32 i = ob.v0; i < ob.v1; i++) g_wp[i] = S.v[i].p + off;
      } break;
      default: break;
    }
  }
}

// ------------------------------------------------------------------------------------------------ rendering state
struct Targets {
  int W, H; Frame F; Raster R;
  f32* z; u32* id; f32* z2; u32* id2;
  V3* col;                   // shaded HDR
  f32* pz; f32* px; f32* py; f32* piw; u8* pok;       // vertex projection cache
};
static void targetsInit(Targets& T, int W, int H) {
  T.W = W; T.H = H; T.F.W = W; T.F.H = H;
  T.z = aalloc<f32>(W * H); T.id = aalloc<u32>(W * H); T.z2 = aalloc<f32>(W * H); T.id2 = aalloc<u32>(W * H);
  T.F.z = T.z; T.F.id = T.id; T.F.z2 = T.z2; T.F.id2 = T.id2;
  T.col = aalloc<V3>(W * H);
  T.pz = aalloc<f32>(S.v.n); T.px = aalloc<f32>(S.v.n); T.py = aalloc<f32>(S.v.n); T.piw = aalloc<f32>(S.v.n); T.pok = aalloc<u8>(S.v.n);
}

static void rasterScene(Targets& T, const Camera& cam, f32 jx, f32 jy, bool doGlass) {
  Frame& F = T.F; frameSetup(F, cam, jx, jy);
  Raster& R = T.R; R.F = &F; R.C = &cam; R.wp = g_wp; R.tris = 0;
  int n = T.W * T.H; for (int i = 0; i < n; i++) { T.z[i] = 0; T.id[i] = 0; T.z2[i] = 0; T.id2[i] = 0; }
  f32 tanX = cam.tanY * cam.aspect;
  // frustum slack for the jitter is negligible; visible objects only
  static u32 vis[8192]; int nvis = 0;
  for (u32 o = 0; o < S.obj.n; o++) {
    const Obj& ob = S.obj[o]; if (!objVisible(cam, ob.bmin, ob.bmax, tanX, cam.tanY)) continue;
    // tiny objects (projected below ~0.7 px) are dropped
    V3 c = (ob.bmin + ob.bmax) * 0.5f; V3 ext = ob.bmax - ob.bmin; f32 dist = max_(dot(c - cam.pos, cam.fwd), 0.05f);
    f32 sz = max_(ext.x, max_(ext.y, ext.z)) / dist * F.fy; if (sz < 0.7f && dist > 0.5f) continue;
    vis[nvis++] = o;
  }
  for (int pass = 0; pass < (doGlass ? 2 : 1); pass++) {
    for (int k = 0; k < nvis; k++) {
      u32 o = vis[k]; const Obj& ob = S.obj[o];
      if (pass == 1 && !g_objGlass[o]) continue;
      // project vertices of this object
      for (u32 i = ob.v0; i < ob.v1; i++) {
        V3 r = g_wp[i] - cam.pos; f32 zv = dot(r, cam.fwd);
        if (zv < cam.znear) { T.pok[i] = 0; continue; }
        f32 inv = 1.0f / zv; T.pok[i] = 1; T.piw[i] = inv;
        T.px[i] = F.cx + dot(r, cam.right) * inv * F.fx; T.py[i] = F.cy - dot(r, cam.up) * inv * F.fy;
      }
      bool dbl = (ob.flags & OF_DOUBLE) != 0;
      for (u32 t = ob.t0; t < ob.t1; t++) {
        bool gl = g_layerOfMat[S.tmat[t]] != 0;
        if (pass == 0 && gl) continue; if (pass == 1 && !gl) continue;
        const u32* ix = &S.idx[t * 3]; u32 a = ix[0], b = ix[1], c = ix[2];
        if (T.pok[a] && T.pok[b] && T.pok[c]) {
          f32 x0 = T.px[a], y0 = T.py[a], x1 = T.px[b], y1 = T.py[b], x2 = T.px[c], y2 = T.py[c];
          f32 area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
          if (!dbl && area <= 0) continue;
          { f32 mnx = min_(x0, min_(x1, x2)), mxx = max_(x0, max_(x1, x2)), mny = min_(y0, min_(y1, y2)), mxy = max_(y0, max_(y1, y2));
            if (mxx < 0 || mnx > (f32)T.W || mxy < 0 || mny > (f32)T.H) continue;
            if ((int)__builtin_ceilf(mnx - 0.5f) > (int)floor_(mxx - 0.5f) || (int)__builtin_ceilf(mny - 0.5f) > (int)floor_(mxy - 0.5f)) continue; }
          R.tris++;
          if (pass == 0) R.rasterTri(T.z, T.id, 0, x0, y0, T.piw[a], x1, y1, T.piw[b], x2, y2, T.piw[c], t);
          else R.rasterTri(T.z2, T.id2, T.z, x0, y0, T.piw[a], x1, y1, T.piw[b], x2, y2, T.piw[c], t);
        } else {
          if (pass == 0) R.drawTri(ix, t, dbl, T.z, T.id, 0); else R.drawTri(ix, t, dbl, T.z2, T.id2, T.z);
        }
      }
    }
  }
}

// ------------------------------------------------------------------------------------------------ shading
struct ShadeOut { V3 col; };

static inline f32 windowMoon(V3 P, V3 md) {
  f32 sx = md.x > 0 ? 1.f : -1.f; if (P.x * sx > HW - 0.03f) return 0;
  f32 t = (sx * HW - P.x) / md.x; if (t <= 0) return 0;
  f32 y = P.y + md.y * t, z = P.z + md.z * t;
  int bi = (int)floor_(z / PITCH + BAYC + 0.5f); if (bi < 0 || bi >= NBAY) return 0;
  f32 dz = fabs_(z - bayZ(bi));
  f32 w = WIN_HW - 0.13f;
  return smoothstep(w, w - 0.06f, dz) * smoothstep(WIN_Y0, WIN_Y0 + 0.05f, y) * smoothstep(WIN_Y1, WIN_Y1 - 0.05f, y);
}

static inline V3 decodeDirOct(u8 ox, u8 oy) { return octDecode(ox, oy); }

struct Surf {
  V3 P, N, Ng, T, Bt; V2 uv; f32 b0, b1, b2; u32 i0, i1, i2; f32 dist; bool hasTan; u8 mat; bool dbl; u16 obj;
};

static bool surfAt(const Camera& cam, V3 d, u32 tid, Surf& s) {
  u32 t = tid - 1; s.i0 = S.idx[t * 3]; s.i1 = S.idx[t * 3 + 1]; s.i2 = S.idx[t * 3 + 2];
  V3 pa = g_wp[s.i0], pb = g_wp[s.i1], pc = g_wp[s.i2];
  V3 e1 = pb - pa, e2 = pc - pa, pv = cross(d, e2); f32 det = dot(e1, pv);
  f32 idet = fabs_(det) > 1e-14f ? 1.0f / det : 0.f;
  V3 tv = cam.pos - pa; f32 u = dot(tv, pv) * idet; V3 qv = cross(tv, e1); f32 v = dot(d, qv) * idet;
  u = clamp_(u, -0.02f, 1.02f); v = clamp_(v, -0.02f, 1.02f); f32 w = 1.0f - u - v; if (w < -0.02f) { f32 k = 1.0f / (u + v); u *= k; v *= k; w = 0; }
  s.b0 = w; s.b1 = u; s.b2 = v;
  s.dist = dot(e2, qv) * idet; if (s.dist < 0.01f) s.dist = len(pa - cam.pos);
  s.P = cam.pos + d * s.dist;
  const Vtx &a = S.v[s.i0], &b = S.v[s.i1], &c = S.v[s.i2];
  s.N = norm(a.n * w + b.n * u + c.n * v);
  s.uv = v2(a.uv.x * w + b.uv.x * u + c.uv.x * v, a.uv.y * w + b.uv.y * u + c.uv.y * v);
  s.Ng = norm(cross(e1, e2));
  s.obj = S.tobj[t]; s.mat = S.tmat[t]; s.dbl = (S.obj[S.tobj[t]].flags & OF_DOUBLE) != 0;
  // tangent frame from uv
  V2 d1 = v2(b.uv.x - a.uv.x, b.uv.y - a.uv.y), d2 = v2(c.uv.x - a.uv.x, c.uv.y - a.uv.y);
  f32 dd = d1.x * d2.y - d2.x * d1.y;
  if (fabs_(dd) > 1e-12f) { f32 r = 1.0f / dd; s.T = (e1 * d2.y - e2 * d1.y) * r; s.Bt = (e2 * d1.x - e1 * d2.x) * r; s.hasTan = true; }
  else { s.T = v3(1, 0, 0); s.Bt = v3(0, 0, 1); s.hasTan = false; }
  return true;
}

static inline V3 sampleLightE(const Bk& k, u8 grp, f32 flick) { (void)grp; (void)flick; (void)k; return v3(0, 0, 0); }

struct LightSample { V3 E; V3 dir; f32 dirn, ao, moon; int candle; V3 Ea, Eb, Ec; };
static inline void fetchBake(const Surf& s, LightSample& L) {
  const BkF &a = g_bkf[s.i0], &b = g_bkf[s.i1], &c = g_bkf[s.i2]; f32 w0 = s.b0, w1 = s.b1, w2 = s.b2;
  L.Ea = a.A * w0 + b.A * w1 + c.A * w2;
  L.Eb = a.B * w0 + b.B * w1 + c.B * w2;
  L.Ec = a.C * w0 + b.C * w1 + c.C * w2;
  L.dir = a.dir * w0 + b.dir * w1 + c.dir * w2;
  L.dirn = a.dirn * w0 + b.dirn * w1 + c.dirn * w2;
  L.ao = a.ao * w0 + b.ao * w1 + c.ao * w2;
  L.moon = a.moon * w0 + b.moon * w1 + c.moon * w2;
  L.candle = w0 >= w1 && w0 >= w2 ? a.candle : (w1 >= w2 ? b.candle : c.candle);
}

static f32 g_pixAng = 0.002f;
static bool g_probeMode = false;

static V3 shadeOpaque(const Camera& cam, V3 d, u32 tid) {
  Surf s; surfAt(cam, d, tid, s);
  V3 N = s.N; f32 nd = dot(N, d);
  if (nd > 0) { if (s.dbl || nd > 0.0f) { N = -N; s.Ng = -s.Ng; } }
  V3 V = -d; const MatInfo& mi = g_mat[s.mat]; const MatMap& mm = g_map[s.mat];
  f32 footprint = s.dist * g_pixAng;
  V3 alb = mi.albedo; f32 rough = mi.rough; f32 cav = 1, aux = 1; V3 Np = N;
  if (mm.tex >= 0) {
    const Tex &TA = g_texA[mm.tex], &TB = g_texB[mm.tex];
    f32 u = s.uv.x * mm.mu + mm.ou, v = s.uv.y * mm.mv + mm.ov;
    f32 tpm = 0.5f * (mm.mu / max_(len(s.T), 1e-5f) + mm.mv / max_(len(s.Bt), 1e-5f));   // texture-uv units per metre (averaged)
    f32 cosv = max_(fabs_(dot(N, d)), 0.25f);
    f32 ftex = footprint / cosv * 0.7f * tpm * (f32)TA.w;   // texels per pixel (average)
    f32 lod = ftex > 0.7f ? flog2(ftex) + 0.55f : 0.0f;
    f32 a4[4], b4[4]; texSample<true>(TA, u, v, lod, a4); texSample<true>(TB, u, v, lod, b4);
    alb = v3(a4[0] * a4[0], a4[1] * a4[1], a4[2] * a4[2]) * mm.tint; rough = a4[3]; cav = b4[2]; aux = b4[3];
    if (s.hasTan && TB.w > 8 && mi.metal < 0.5f) {
      f32 bx = b4[0] * 2 - 1, by = b4[1] * 2 - 1; f32 fade = clamp_(1.0f - lod * 0.35f, 0.f, 1.f); bx *= fade; by *= fade;
      V3 T = norm(s.T - N * dot(N, s.T)); V3 B = cross(N, T); if (dot(B, s.Bt) < 0) B = -B;
      Np = norm(T * bx + B * by + N * sqrt_(max_(0.2f, 1 - bx * bx - by * by)));
      if (dot(Np, V) < 0.02f) Np = norm(Np + V * 0.2f);
    }
  }
  LightSample L; fetchBake(s, L);
  f32 fl = g_flick[L.candle & 63];
  V3 E = L.Ea * g_look.kA + L.Eb * (g_look.kB * fl) + L.Ec * g_look.kC;
  // directional bump response
  f32 ndl = max_(dot(N, L.dir), 0.f), ndlp = max_(dot(Np, L.dir), 0.f);
  f32 bump = 1.0f + L.dirn * 0.9f * (ndlp - ndl) / max_(ndl, 0.35f); bump = clamp_(bump, 0.45f, 1.8f);
  V3 Ediff = E * bump;
  // dynamic moonlight through the windows (moves with passing trees)
  V3 md = norm(g_moonDir);
  f32 mw = 0;
  if (L.moon > 0.02f) { mw = windowMoon(s.P, md); }
  f32 mnd = max_(dot(Np, md), 0.f);
  if (mw > 0.004f && mnd > 0.0f) {
    f32 tr = moonTransmit(s.P, md, md.x > 0 ? 1.f : -1.f);
    f32 ml = g_moonIntensity * g_look.moonGain * mnd * mw * tr * L.moon * 0.5f;
    Ediff += g_moonCol * ml * 0.65f;
  }
  Ediff += v3(0.55f, 0.66f, 1.0f) * g_look.ambient * L.ao;
  if (s.mat == MAT_CEILING) Ediff += v3(1.0f, 0.74f, 0.46f) * 0.45f * (0.4f + 0.6f * L.ao);   // the lamps wash the lacquered vault from below
  f32 metal = mi.metal; f32 ceilGold = 0;
  if (s.mat == MAT_CEILING) { f32 g = smoothstep(0.17f, 0.28f, rough); metal = g * 0.3f; alb = lerp(alb, v3(0.95f, 0.66f, 0.22f), g); ceilGold = g; }
  V3 dcol = alb * (1.0f - metal * 0.72f);
  V3 out = dcol * Ediff * (0.35f + 0.65f * L.ao) * cav;
  if (ceilGold > 0) out += v3(0.95f, 0.66f, 0.22f) * ceilGold * 0.22f;   // gilded stars catch the lamplight
  // specular from probes
  f32 NdV = clamp_(dot(Np, V), 0.f, 1.f);
  V3 f0 = metal > 0.5f ? alb : v3(mi.f0, mi.f0, mi.f0);
  if (metal > 0.01f && metal < 0.99f) f0 = lerp(v3(mi.f0, mi.f0, mi.f0), alb, metal);
  f32 fr5 = fpow(1.0f - NdV, 5.0f);
  f32 fmax = max_(1.0f - rough, 0.0f);
  V3 F = f0 + (v3(fmax, fmax, fmax) - f0) * fr5; F = v3(max_(F.x, f0.x), max_(F.y, f0.y), max_(F.z, f0.z));
  if (!g_probeMode && rough < 0.85f && (mi.f0 > 0.01f || metal > 0.01f)) {
    V3 R = reflect3(d, Np); f32 sao = clamp_(L.ao * L.ao * 1.4f, 0.1f, 1.0f);
    V3 refl = sceneProbe(s.P + N * 0.01f, R, rough) * g_look.reflGain;
    f32 specMask = (s.mat == MAT_MIRROR) ? aux : 1.0f;
    out += refl * F * (sao * (0.6f + 0.4f * cav)) * (s.mat == MAT_MIRROR ? 1.0f : 1.0f);
    (void)specMask;
  }
  // cloth sheen (velvet, curtains, carpet, silk)
  if (mi.sheen > 0) {
    f32 rim = fpow(1.0f - NdV, 3.0f);
    V3 sh = alb * (Ediff * 0.5f + v3(0.02f, 0.02f, 0.03f)) * (mi.sheen * rim * 1.6f);
    // sheen follows the lit side: brush direction modulates it
    out += sh * (0.6f + 0.8f * aux);
    out += alb * Ediff * (0.12f * mi.sheen * (1.0f - NdV));
  }
  // emissive materials
  if (mi.flags & MF_EMISSIVE) {
    V3 ec = mi.emitCol; f32 k = 1.0f;
    switch (s.mat) {
      case MAT_GREENSHADE:
      case MAT_LAMPSHADE: { f32 view = clamp_(NdV, 0.f, 1.f); k = (2.6f + 1.6f * view) * (0.85f + 0.3f * vnoise(s.uv.x * 40.f, s.uv.y * 9.f)); out = out * 0.3f + ec * k * (0.7f + 0.3f * clamp_(0.5f + 0.5f * Np.y * -1.f, 0.f, 1.f)); } break;
      case MAT_PULTLAMP: { f32 lv = g_lampV[S.obj[s.obj].tag & 31]; out = out * (1.0f - 0.5f * lv) + ec * (lv * 7.0f); } break;
      case MAT_BULB: out = ec * 18.0f; break;
      case MAT_FLAME: { f32 h = clamp_(s.uv.y * 0.0f + 0.5f, 0.f, 1.f); (void)h; V3 core = v3(1.0f, 0.82f, 0.50f); f32 rimf = 1.0f - NdV * NdV; out = lerp(core, ec, rimf) * (11.0f * g_flick[L.candle & 63]); } break;
      default: out += ec * mi.emit; break;
    }
  }
  if (s.mat == MAT_STAINED) {
    // backlit stained glass: leading is dark, glass glows
    bool door = fabs_(s.P.z) > ZEND - 0.4f;
    V3 back = door ? v3(0.95f, 0.70f, 0.40f) * 0.7f : v3(0.35f, 0.5f, 0.9f) * 0.10f;
    f32 lead = 1.0f - aux;  // aux = lead mask stored in B.a
    out = out * 0.5f + alb * back * (1.0f - aux * 0.0f) * (1.0f - clamp_(aux, 0.f, 1.f)) * 0.0f + alb * back * clamp_(1.0f - aux, 0.f, 1.f) * 2.2f * 0.0f;
    out += alb * back * 2.5f * (1.0f - clamp_(aux, 0.f, 1.f)) * (1.0f - clamp_(aux, 0.f, 1.f)) * 0.0f;
    (void)lead;
    f32 glass = 1.0f - clamp_(aux, 0.f, 1.f);
    out += v3(alb.x, alb.y, alb.z) * back * (glass * 3.0f);
  }
  if (s.mat == MAT_MIRROR && !g_probeMode) {
    V3 R = reflect3(d, Np); V3 refl = sceneProbe(s.P + N * 0.01f, R, 0.012f + 0.5f * (1.0f - aux));
    out = refl * (0.88f * aux + 0.12f) * v3(0.92f, 0.97f, 1.0f) + out * 0.5f * (1.0f - aux);
  }
  return out;
}

// exterior seen through a window pane at P
static V3 windowShade(const Camera& cam, V3 d, u32 tid, V3 ext, bool probe) {
  Surf s; surfAt(cam, d, tid, s);
  V3 out = ext * g_look.extGain;
  // frost creeping in from the edges
  f32 u = s.uv.x, v = s.uv.y; f32 W = 2 * WIN_HW, Hh = WIN_Y1 - WIN_Y0;
  f32 edge = min_(min_(u, W - u), min_(v * 1.0f, Hh - v));
  f32 n = fbm(u * 6.f, v * 6.f, 3);
  f32 fa = smoothstep(0.075f + 0.05f * n, 0.0f, edge - 0.02f * n);
  f32 bottom = smoothstep(0.12f, 0.0f, v + 0.05f * n);
  fa = max_(fa, bottom * 0.7f);
  LightSample L; fetchBake(s, L);
  f32 fl = g_flick[L.candle & 63];
  V3 Ein = L.Ea * g_look.kA + L.Eb * (g_look.kB * fl);
  f32 fern[4]; texSample<true>(g_texA[TX_FROST], u * 2.2f, v * 2.2f, max_(0.f, flog2(max_(1.f, s.dist * g_pixAng / (1.0f / 2.2f) * 512.f / 4.f))) * 0.0f, fern);
  f32 cry = clamp_(fern[0] * 1.1f, 0.f, 1.f);
  f32 fm = clamp_(fa * (0.35f + 0.9f * cry), 0.f, 1.f);
#ifdef SCENE_AUSGANG
  fm *= 0.10f;                                                      // draußen brennt es: kaum Eisblumen an den Scheiben
#endif
  V3 frost = (v3(0.55f, 0.65f, 0.80f) * 0.07f + Ein * v3(0.8f, 0.8f, 0.85f) * 0.9f) * (0.6f + 0.6f * cry);
  out = lerp(out, frost, fm);
  // faint condensation droplets
  f32 dr = vnoise(u * 38.f, v * 38.f); f32 drop = smoothstep(0.86f, 0.95f, dr) * smoothstep(0.35f, 0.1f, fa) * 0.5f;
  out = out * (1.0f - drop * 0.3f) + v3(0.2f, 0.3f, 0.45f) * 0.03f * drop;
  if (!probe) {
    f32 NdV = clamp_(dot(s.N, -d), 0.f, 1.f); if (dot(s.N, d) > 0) NdV = clamp_(dot(-s.N, -d), 0.f, 1.f);
    f32 F = 0.05f + 0.95f * fpow(1.0f - NdV, 5.0f);
    V3 N = dot(s.N, d) > 0 ? -s.N : s.N;
    V3 R = reflect3(d, N);
    f32 rough = 0.05f + 0.35f * fm;
    V3 refl = sceneProbe(s.P - N * 0.0f, R, rough) * (g_look.windowRefl);
    // dim reflection where the glass is frosted (it scatters instead)
    out = out * (1.0f - F) + refl * (F + 0.07f) * (1.0f - 0.5f * fm);
  }
  return out;
}

static V3 glassShade(const Camera& cam, V3 d, u32 tid, V3 behind) {
  Surf s; surfAt(cam, d, tid, s);
  V3 N = s.N; if (dot(N, d) > 0) N = -N;
  f32 NdV = clamp_(dot(N, -d), 0.f, 1.f);
  f32 F = 0.04f + 0.96f * fpow(1.0f - NdV, 5.0f);
  V3 R = reflect3(d, N);
  V3 refl = sceneProbe(s.P, R, 0.02f);
  // thick rim: edges of crystal catch the light and darken the transmitted image
  f32 edge = fpow(1.0f - NdV, 2.0f);
  V3 tint = v3(0.96f, 0.985f, 1.0f);
  return behind * tint * (1.0f - 0.5f * edge) * (1.0f - F) + refl * (F * 1.3f + 0.1f * edge);
}

// ------------------------------------------------------------------------------------------------ shade a frame
#ifdef NATIVE
#include <time.h>
static double g_tOpaque = 0, g_tWindow = 0, g_tGlass = 0; static long g_nOpaque = 0, g_nWindow = 0;
static inline double nowS() { timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec + t.tv_nsec * 1e-9; }
#endif
// refraction cheat for glass that is not a window pane: needs the already shaded opaque pixels around it (whole frame)
static void shadeGlassPass(Targets& T, const Camera& cam) {
  if (g_probeMode) return;
  int W = T.W, H = T.H; Frame& F = T.F;
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    int i = y * W + x; u32 tid = T.id2[i]; if (!tid || S.tmat[tid - 1] == MAT_WINDOW) continue;
    V3 d = norm(cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy));
    Surf s; surfAt(cam, d, tid, s); V3 N = s.N; if (dot(N, d) > 0) N = -N;
    f32 k = 5.0f * (f32)W * (1.0f / 480.f); f32 ox = dot(N, cam.right) * k, oy = -dot(N, cam.up) * k;
    int sx = iclamp((int)(x + ox), 0, W - 1), sy = iclamp((int)(y + oy), 0, H - 1);
    V3 behind = T.col[sy * W + sx]; if (T.id2[sy * W + sx]) behind = T.col[i];
    T.col[i] = glassShade(cam, d, tid, behind);
  }
}

// Shades the frame. With K > 1 only the 8-row strips (y / 8) % K == k are shaded (parallel workers), the rest stays untouched.
static const int STRIP_H = 8;
static void shadeFrame(Targets& T, const Camera& cam, int sk = 0, int sK = 1) {
  int W = T.W, H = T.H; Frame& F = T.F;
  g_pixAng = 1.0f / F.fy;
  for (int y = 0; y < H; y++) {
    if (sK > 1 && ((y / STRIP_H) % sK) != sk) continue;
    for (int x = 0; x < W; x++) {
      int i = y * W + x;
      V3 d = norm(cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy));
      V3 c = v3(0, 0, 0);
      if (T.id[i]) { c = shadeOpaque(cam, d, T.id[i]); }
      T.col[i] = c;
    }
  }
  // exterior seen through the windows is evaluated on a half-resolution grid and interpolated
  {
    int gw = (W + 1) / 2 + 2, gh = (H + 1) / 2 + 2;
    static u8* need = 0; static V3* ext = 0; static int cap = 0;
    if (cap < gw * gh) { cap = gw * gh + 4096; need = aalloc<u8>(cap); ext = aalloc<V3>(cap); }
    for (int i = 0; i < gw * gh; i++) need[i] = 0;
    for (int y = 0; y < H; y++) {
      if (sK > 1 && ((y / STRIP_H) % sK) != sk) continue;
      for (int x = 0; x < W; x++) {
        int i = y * W + x; u32 tid = T.id2[i]; if (!tid || S.tmat[tid - 1] != MAT_WINDOW) continue;
        int i0 = x >> 1, j0 = y >> 1; need[j0 * gw + i0] = 1;
        if (x & 1) need[j0 * gw + i0 + 1] = 1; if (y & 1) need[(j0 + 1) * gw + i0] = 1; if ((x & 1) && (y & 1)) need[(j0 + 1) * gw + i0 + 1] = 1;
      }
    }
    for (int j = 0; j < gh; j++) for (int ii = 0; ii < gw; ii++) {
      if (!need[j * gw + ii]) continue;
      f32 px = 2 * ii + 0.5f, py = 2 * j + 0.5f;
      V3 d = norm(cam.fwd + cam.right * ((px - F.cx) / F.fx) - cam.up * ((py - F.cy) / F.fy));
      f32 side = d.x > 0 ? 1.f : -1.f; f32 t = (side * (HW + WIN_X) - cam.pos.x) / (fabs_(d.x) < 1e-4f ? 1e-4f : d.x);
      V3 c = v3(0, 0, 0);
      if (t > 0) {
#ifdef NATIVE
        double a0 = nowS();
#endif
        c = worldColor(cam.pos + d * t, d, g_pixAng * 1.6f, side, g_look.snow);
#ifdef NATIVE
        g_tWindow += nowS() - a0; g_nWindow++;
#endif
      }
      ext[j * gw + ii] = c;
    }
    // window panes (glass that is not a window follows in shadeGlassPass)
    for (int y = 0; y < H; y++) {
      if (sK > 1 && ((y / STRIP_H) % sK) != sk) continue;
      for (int x = 0; x < W; x++) {
        int i = y * W + x; u32 tid = T.id2[i]; if (!tid || S.tmat[tid - 1] != MAT_WINDOW) continue;
        V3 d = norm(cam.fwd + cam.right * ((x + 0.5f - F.cx) / F.fx) - cam.up * ((y + 0.5f - F.cy) / F.fy));
        int i0 = x >> 1, j0 = y >> 1; f32 tx = (x & 1) * 0.5f, ty = (y & 1) * 0.5f;
        V3 e = lerp(lerp(ext[j0 * gw + i0], ext[j0 * gw + i0 + ((x & 1) ? 1 : 0)], tx), lerp(ext[(j0 + ((y & 1) ? 1 : 0)) * gw + i0], ext[(j0 + ((y & 1) ? 1 : 0)) * gw + i0 + ((x & 1) ? 1 : 0)], tx), ty);
        T.col[i] = windowShade(cam, d, tid, e, g_probeMode);
      }
    }
  }
  if (sK == 1) shadeGlassPass(T, cam);
}

// ------------------------------------------------------------------------------------------------ reflection probes
static void probeBuild(int pi, V3 pos, int faceRes) {
  static Targets T; static bool tInit = false; if (!tInit) { targetsInit(T, 128, 128); tInit = true; }
  T.W = faceRes; T.H = faceRes; T.F.W = faceRes; T.F.H = faceRes;
  const int OR = 128; u32* base = aalloc<u32>(OR * OR);
  V3* faces[6]; for (int f = 0; f < 6; f++) faces[f] = aalloc<V3>(faceRes * faceRes);
  static const V3 fw[6] = {v3(1, 0, 0), v3(-1, 0, 0), v3(0, 1, 0), v3(0, -1, 0), v3(0, 0, 1), v3(0, 0, -1)};
  static const V3 upv[6] = {v3(0, 1, 0), v3(0, 1, 0), v3(0, 0, -1), v3(0, 0, 1), v3(0, 1, 0), v3(0, 1, 0)};
  g_probeMode = true;
  for (int f = 0; f < 6; f++) {
    Camera cam; cam.pos = pos; cam.fwd = fw[f]; cam.up = upv[f]; cam.right = norm(cross(cam.up, cam.fwd)); cam.up = cross(cam.fwd, cam.right);
    cam.tanY = 1.0f; cam.aspect = 1.0f; cam.znear = 0.05f;
    rasterScene(T, cam, 0, 0, true); shadeFrame(T, cam);
    for (int i = 0; i < faceRes * faceRes; i++) faces[f][i] = T.col[i];
    // keep the camera basis for lookup
  }
  g_probeMode = false;
  // octahedral resample
  for (int y = 0; y < OR; y++) for (int x = 0; x < OR; x++) {
    V3 d = octDecF((x + 0.5f) / OR, (y + 0.5f) / OR);
    V3 a = v3(fabs_(d.x), fabs_(d.y), fabs_(d.z)); int f;
    if (a.x >= a.y && a.x >= a.z) f = d.x > 0 ? 0 : 1; else if (a.y >= a.z) f = d.y > 0 ? 2 : 3; else f = d.z > 0 ? 4 : 5;
    V3 fwd = fw[f], up = upv[f]; V3 right = norm(cross(up, fwd)); up = cross(fwd, right);
    f32 dz = dot(d, fwd); f32 sx = dot(d, right) / dz, sy = dot(d, up) / dz;
    f32 fx = (sx * 0.5f + 0.5f) * faceRes - 0.5f, fy = (-sy * 0.5f + 0.5f) * faceRes - 0.5f;
    int x0 = iclamp((int)floor_(fx), 0, faceRes - 1), y0 = iclamp((int)floor_(fy), 0, faceRes - 1), x1 = iclamp(x0 + 1, 0, faceRes - 1), y1 = iclamp(y0 + 1, 0, faceRes - 1);
    f32 tx = clamp_(fx - x0, 0.f, 1.f), ty = clamp_(fy - y0, 0.f, 1.f);
    V3 c = lerp(lerp(faces[f][y0 * faceRes + x0], faces[f][y0 * faceRes + x1], tx), lerp(faces[f][y1 * faceRes + x0], faces[f][y1 * faceRes + x1], tx), ty);
    base[y * OR + x] = packRGBE(c);
  }
  Probe& P = g_probe[pi]; P.pos = pos; P.nm = 0; P.mip[0] = base; P.mres[0] = OR; P.nm = 1;
  int r = OR;
  while (r > 4 && P.nm < 8) {
    int nr = r / 2; u32* dst = aalloc<u32>(nr * nr); u32* src = P.mip[P.nm - 1];
    for (int y = 0; y < nr; y++) for (int x = 0; x < nr; x++) {
      V3 a = unpackRGBE(src[(2 * y) * r + 2 * x]) + unpackRGBE(src[(2 * y) * r + 2 * x + 1]) + unpackRGBE(src[(2 * y + 1) * r + 2 * x]) + unpackRGBE(src[(2 * y + 1) * r + 2 * x + 1]);
      dst[y * nr + x] = packRGBE(a * 0.25f);
    }
    P.mip[P.nm] = dst; P.mres[P.nm] = nr; P.nm++; r = nr;
  }
  for (int m = 0; m < P.nm; m++) { int w = P.mres[m]; P.mipF[m] = aalloc<V3>(w * w); for (int i = 0; i < w * w; i++) P.mipF[m][i] = unpackRGBE(P.mip[m][i]); }
}
static void probesBuild(int faceRes) {
  g_boxMin = v3(-HW, 0.0f, -ZEND); g_boxMax = v3(HW, APEX, ZEND);
  g_nprobe = NPROBE;
  for (int i = 0; i < NPROBE; i++) { f32 z = -ZEND + 1.0f + (2 * ZEND - 2.0f) * (f32)i / (f32)(NPROBE - 1); probeBuild(i, v3(0, 1.35f, z), faceRes); }
}
