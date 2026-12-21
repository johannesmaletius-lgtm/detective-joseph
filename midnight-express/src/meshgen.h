// Procedural mesh authoring: everything in the scene is built from these primitives.
#pragma once
#include "core.h"

enum MatId : u8 {
  MAT_NONE = 0, MAT_WOOD, MAT_WOOD_DARK, MAT_VELVET, MAT_CURTAIN, MAT_BRASS, MAT_CLOTH, MAT_NAPKIN,
  MAT_PORCELAIN, MAT_CARPET, MAT_PARQUET, MAT_CEILING, MAT_GLASS, MAT_WINDOW, MAT_STAINED, MAT_LAMPSHADE,
  MAT_SILVER, MAT_PAPER, MAT_FLAME, MAT_TEA, MAT_WALL, MAT_LEATHER, MAT_MIRROR, MAT_CHESS_L, MAT_CHESS_D,
  MAT_GOLD, MAT_WAX, MAT_WINE, MAT_BULB, MAT_BOOK, MAT_LEAF, MAT_BERRY, MAT_BLACK, MAT_BOARD, MAT_LETTER,
  MAT_WATCH, MAT_SEAL, MAT_INK, MAT_UNIFORM, MAT_PLAN, MAT_RED, MAT_GREENSHADE, MAT_IRON, MAT_PULTLAMP, MAT_DAYLIGHT, MAT_SNOW, MAT_COUNT
};

struct Vtx { V3 p; V3 n; V2 uv; };
enum { OF_MOON_OCC = 1, OF_NOSHADOW = 2, OF_DOUBLE = 4, OF_DYNAMIC = 8, OF_SMALL = 16 };
enum { AN_NONE = 0, AN_SWAY, AN_CURTAIN, AN_FLAME, AN_BOOKPAGE, AN_WATCH, AN_SWITCH, AN_HIDE, AN_DOOR };

struct Obj {
  u32 t0, t1, v0, v1;      // triangle range, vertex range
  V3 bmin, bmax;
  u8 anim, flags; u16 tag;
  f32 phase, amp, freq;
  V3 pivot;
};

#define LT_POINT 0
#define LT_LAMP 1      // table lamp: bell shade, strong downward pool
#define LT_SCONCE 2    // up & down
#define LT_DOWN 3      // recessed cone
#define LT_WINDOW 4    // area light (cool sky)
#define LT_DOOR 5      // area light (stained-glass door glow)
struct Light {
  V3 pos, dir, ax, ay;      // ax/ay: half extents for area lights
  V3 color; f32 intensity, radius;
  u8 group, type; i32 id; i32 owner;    // group 0=A warm, 1=B candle, 2=C cool
};

struct Scene {
  Vec<Vtx> v; Vec<u32> idx; Vec<u8> tmat; Vec<u16> tobj; Vec<Obj> obj; Vec<Light> lights;
  u32 nTri() const { return idx.n / 3; }
};
static Scene S;

static void sceneInit() {
  S.v.init(1 << 20); S.idx.init(3 << 20); S.tmat.init(1 << 20); S.tobj.init(1 << 20); S.obj.init(4096); S.lights.init(256);
}

struct Bld {
  M4 xf; M4 st[32]; int sp; u8 mat; i32 cur;
  Bld() { xf = m4id(); sp = 0; mat = MAT_WOOD; cur = -1; }
  void push() { st[sp++] = xf; }
  void pop() { xf = st[--sp]; }
  void T(V3 t) { xf = xf * m4trans(t); }
  void T(f32 x, f32 y, f32 z) { T(v3(x, y, z)); }
  void RY(f32 a) { xf = xf * m4rotY(a); }
  void RX(f32 a) { xf = xf * m4rotX(a); }
  void RZ(f32 a) { xf = xf * m4rotZ(a); }
  void SC(f32 s) { xf = xf * m4scale(v3(s, s, s)); }
  V3 P(V3 p) const { return xfPoint(xf, p); }
  V3 D(V3 d) const { return xfDir(xf, d); }

  i32 begin(u8 anim = AN_NONE, u8 flags = 0) {
    Obj o; mzero(&o, sizeof o);
    o.t0 = S.nTri(); o.v0 = S.v.n; o.anim = anim; o.flags = flags;
    o.bmin = v3(1e9f, 1e9f, 1e9f); o.bmax = v3(-1e9f, -1e9f, -1e9f);
    S.obj.push(o); cur = (i32)S.obj.n - 1; return cur;
  }
  void end() {
    Obj& o = S.obj[cur]; o.t1 = S.nTri(); o.v1 = S.v.n;
    for (u32 i = o.v0; i < o.v1; i++) { o.bmin = min3(o.bmin, S.v[i].p); o.bmax = max3(o.bmax, S.v[i].p); }
    cur = -1;
  }
  u32 V(V3 p, V3 n, V2 uv) {
    Vtx x; x.p = P(p); x.n = norm(D(n)); x.uv = uv; return S.v.push(x), S.v.n - 1;
  }
  void tri(u32 a, u32 b, u32 c) {
    Vtx &A = S.v[a], &B = S.v[b], &C = S.v[c];
    V3 g = cross(B.p - A.p, C.p - A.p);
    if (len2(g) < 1e-14f) return;
    V3 nn = A.n + B.n + C.n;
    if (dot(g, nn) < 0) { u32 t = b; b = c; c = t; }
    S.idx.push(a); S.idx.push(b); S.idx.push(c); S.tmat.push(mat); S.tobj.push((u16)cur);
  }
  void quad(u32 a, u32 b, u32 c, u32 d) { tri(a, b, c); tri(a, c, d); }

  // flat grid, du/dv spans (local), normal n
  void plane(V3 o, V3 du, V3 dv, int nu, int nv, V3 n, f32 uvs = 1.0f) {
    u32 base = S.v.n; f32 lu = len(du) * uvs, lv = len(dv) * uvs;
    for (int j = 0; j <= nv; j++) for (int i = 0; i <= nu; i++) {
      f32 u = (f32)i / nu, v = (f32)j / nv;
      V(o + du * u + dv * v, n, v2(u * lu, v * lv));
    }
    for (int j = 0; j < nv; j++) for (int i = 0; i < nu; i++) {
      u32 a = base + j * (nu + 1) + i; quad(a, a + 1, a + nu + 2, a + nu + 1);
    }
  }

  // parametric surface with automatic normals
  template <class F> void surf(int nu, int nv, bool wrapU, F fn, f32 nflip = 1.0f) {
    u32 base = S.v.n; int W = nu + 1;
    Vec<V3> pos; pos.init((u32)(W * (nv + 1))); Vec<V2> uvs; uvs.init((u32)(W * (nv + 1)));
    for (int j = 0; j <= nv; j++) for (int i = 0; i <= nu; i++) {
      V3 p; V2 uv; fn((f32)i / nu, (f32)j / nv, p, uv); pos.push(p); uvs.push(uv);
    }
    for (int j = 0; j <= nv; j++) for (int i = 0; i <= nu; i++) {
      int i0 = i - 1, i1 = i + 1;
      if (wrapU) { if (i0 < 0) i0 = nu - 1; if (i1 > nu) i1 = 1; } else { if (i0 < 0) i0 = 0; if (i1 > nu) i1 = nu; }
      int j0 = j > 0 ? j - 1 : 0, j1 = j < nv ? j + 1 : nv;
      V3 du = pos[j * W + i1] - pos[j * W + i0], dv = pos[j1 * W + i] - pos[j0 * W + i];
      V3 n = cross(du, dv); f32 l = len(n);
      n = l > 1e-12f ? n * (nflip / l) : v3(0, 1, 0);
      u32 id = S.v.n; Vtx x; x.p = P(pos[j * W + i]); x.n = norm(D(n)); x.uv = uvs[j * W + i]; S.v.push(x); (void)id;
    }
    for (int j = 0; j < nv; j++) for (int i = 0; i < nu; i++) {
      u32 a = base + j * W + i; quad(a, a + 1, a + W + 1, a + W);
    }
  }

  // rounded box centered on origin (local). hs = half sizes. r = corner radius.
  void rbox(V3 hs, f32 r, int k = 2, f32 flatSeg = 0.25f, f32 uvs = 1.0f) {
    rboxF(hs, r, k, flatSeg, uvs, [](V3&, V3&) {});
  }
  template <class F> void rboxF(V3 hs, f32 r, int k, f32 flatSeg, f32 uvs, F disp, int fineMask = 63) {
    if (k > 1 && r < 0.016f) k = 1;
    r = min_(r, min_(hs.x, min_(hs.y, hs.z)) * 0.999f);
    f32 h[3] = {hs.x, hs.y, hs.z};
    for (int a = 0; a < 3; a++) for (int sg = -1; sg <= 1; sg += 2) {
      int b = (a + 1) % 3, c = (a + 2) % 3;
      f32 fsg = (fineMask >> (a * 2 + (sg > 0 ? 1 : 0))) & 1 ? flatSeg : 10.0f;
      f32 bb[40], cc[40]; int nb = breaks(h[b], r, k, fsg, bb), nc = breaks(h[c], r, k, fsg, cc);
      u32 base = S.v.n;
      for (int j = 0; j < nc; j++) for (int i = 0; i < nb; i++) {
        f32 q[3]; q[a] = sg * h[a]; q[b] = bb[i]; q[c] = cc[j];
        f32 in[3], dd[3];
        for (int t = 0; t < 3; t++) { f32 lim = h[t] - r; in[t] = clamp_(q[t], -lim, lim); dd[t] = q[t] - in[t]; }
        V3 n = norm(v3(dd[0], dd[1], dd[2]));
        if (r <= 1e-6f) { n = v3(0, 0, 0); (&n.x)[a] = (f32)sg; }
        V3 p = v3(in[0], in[1], in[2]) + n * r;
        V2 uvv = v2((&p.x)[b] * uvs, (&p.x)[c] * uvs);
        disp(p, n);
        V(p, n, uvv);
      }
      for (int j = 0; j + 1 < nc; j++) for (int i = 0; i + 1 < nb; i++) {
        u32 q0 = base + j * nb + i; quad(q0, q0 + 1, q0 + nb + 1, q0 + nb);
      }
    }
  }
  static int breaks(f32 h, f32 r, int k, f32 flatSeg, f32* out) {
    int n = 0; f32 lim = h - r;
    if (r > 1e-6f) for (int i = k; i >= 1; i--) out[n++] = -lim - r * tanTable(i, k);
    else out[n++] = -h;
    if (r > 1e-6f) out[n++] = -lim;
    int fs = (int)(2 * lim / flatSeg + 0.999f); if (fs < 1) fs = 1; if (lim <= 1e-6f) fs = 1;
    if (lim > 1e-6f) for (int i = 1; i < fs; i++) out[n++] = -lim + 2 * lim * i / fs;
    if (r > 1e-6f) { out[n++] = lim; for (int i = 1; i <= k; i++) out[n++] = lim + r * tanTable(i, k); }
    else out[n++] = h;
    return n;
  }
  static f32 tanTable(int i, int k) { f32 a = (PI_F * 0.25f) * (f32)i / (f32)k; return fsin(a) / fcos(a); }

  // Lathe: profile (r,y) bottom->top, outside normal = right-hand of travel. corner[i]: duplicate vertex w/ hard edge
  void lathe(const f32* rr, const f32* yy, const u8* corner, int np, int seg, f32 uvs = 1.0f, bool flip = false, int rimIdx = -1) {
    Vec<V3> pn; pn.init((u32)np * 2); Vec<V2> pq; pq.init((u32)np * 2); // positions as (r,y,0), normals as (nr, ny)
    Vec<f32> arc; arc.init((u32)np * 2);
    f32 acc = 0; int cnt = 0; f32 rimArc = 0;
    for (int i = 0; i < np; i++) {
      V2 t0 = i > 0 ? v2(rr[i] - rr[i - 1], yy[i] - yy[i - 1]) : v2(0, 0);
      V2 t1 = i + 1 < np ? v2(rr[i + 1] - rr[i], yy[i + 1] - yy[i]) : v2(0, 0);
      auto nrm = [&](V2 t) { f32 l = sqrt_(t.x * t.x + t.y * t.y); return l > 1e-9f ? v2(t.y / l, -t.x / l) : v2(0, 0); };
      V2 n0 = nrm(t0), n1 = nrm(t1);
      if (i > 0) acc += sqrt_(t0.x * t0.x + t0.y * t0.y);
      if (i == rimIdx) rimArc = acc;
      bool cr = corner && corner[i] && i > 0 && i + 1 < np;
      auto addv = [&](V2 n) {
        if (flip) n = v2(-n.x, -n.y);
        pn.push(v3(rr[i], yy[i], 0)); pq.push(n); arc.push(acc); cnt++;
      };
      if (cr) { addv(n0); addv(n1); }
      else { V2 n = i == 0 ? n1 : (i + 1 == np ? n0 : v2(n0.x + n1.x, n0.y + n1.y)); f32 l = sqrt_(n.x * n.x + n.y * n.y); if (l > 1e-9f) n = n * (1 / l); addv(n); }
    }
    // build rings
    u32 base = S.v.n;
    for (int i = 0; i < cnt; i++) for (int s = 0; s <= seg; s++) {
      f32 a = TAU_F * s / seg, ca = fcos(a), sa = fsin(a);
      V3 p = v3(pn[i].x * ca, pn[i].y, pn[i].x * sa);
      V3 n = v3(pq[i].x * ca, pq[i].y, pq[i].x * sa);
      V(p, n, v2((f32)s / seg * TAU_F * max_(pn[i].x, 0.02f) * uvs, (arc[i] - rimArc) * uvs));
    }
    // connect ring i to i+1, skipping the (duplicate) corner pairs
    int ring = seg + 1;
    // figure out which ring pairs are a corner duplicate (same position): skip those
    for (int i = 0; i + 1 < cnt; i++) {
      if (fabs_(pn[i].x - pn[i + 1].x) < 1e-7f && fabs_(pn[i].y - pn[i + 1].y) < 1e-7f) continue;
      for (int s = 0; s < seg; s++) {
        u32 a = base + i * ring + s, b = base + (i + 1) * ring + s;
        quad(a, a + 1, b + 1, b);
      }
    }
  }
  // filled disc (cap) at height y, normal up/down
  void disc(f32 r, f32 y, bool up, int seg, f32 uvs = 1.0f) {
    u32 c = V(v3(0, y, 0), v3(0, up ? 1.f : -1.f, 0), v2(0, 0));
    u32 base = S.v.n;
    for (int s = 0; s <= seg; s++) {
      f32 a = TAU_F * s / seg; V3 p = v3(r * fcos(a), y, r * fsin(a));
      V(p, v3(0, up ? 1.f : -1.f, 0), v2(p.x * uvs, p.z * uvs));
    }
    for (int s = 0; s < seg; s++) tri(c, base + s, base + s + 1);
  }
  void sphere(f32 r, int seg = 12, int rings = 8, f32 sy = 1.0f) {
    f32 rr[40], yy[40]; int n = 0;
    for (int i = 0; i <= rings; i++) { f32 a = -PI_F * 0.5f + PI_F * i / rings; rr[n] = r * fcos(a); yy[n] = r * sy * fsin(a); n++; }
    lathe(rr, yy, 0, n, seg);
  }
  // straight cylinder from y0 to y1
  void cyl(f32 r, f32 y0, f32 y1, int seg = 10, bool caps = true) {
    f32 rr[2] = {r, r}, yy[2] = {y0, y1}; lathe(rr, yy, 0, 2, seg);
    if (caps) { disc(r, y0, false, seg); disc(r, y1, true, seg); }
  }
  // tube along path
  void tube(const V3* pts, const f32* rad, int np, int sides, bool caps = true, f32 uvs = 1.0f) {
    u32 base = S.v.n; V3 prevN = v3(0, 0, 0); f32 acc = 0;
    for (int i = 0; i < np; i++) {
      V3 t = norm(i + 1 < np ? pts[i + 1] - pts[i] : pts[i] - pts[i - 1]);
      if (i > 0 && i + 1 < np) t = norm(pts[i + 1] - pts[i - 1]);
      V3 nrm;
      if (i == 0) { V3 up = fabs_(t.y) < 0.9f ? v3(0, 1, 0) : v3(1, 0, 0); nrm = norm(cross(t, up)); }
      else nrm = norm(prevN - t * dot(prevN, t));
      prevN = nrm; V3 bn = cross(t, nrm);
      if (i > 0) acc += len(pts[i] - pts[i - 1]);
      for (int s = 0; s <= sides; s++) {
        f32 a = TAU_F * s / sides; V3 d = nrm * fcos(a) + bn * fsin(a);
        V(pts[i] + d * rad[i], d, v2((f32)s / sides * TAU_F * rad[i] * uvs, acc * uvs));
      }
    }
    int ring = sides + 1;
    for (int i = 0; i + 1 < np; i++) for (int s = 0; s < sides; s++) {
      u32 a = base + i * ring + s, b = a + ring; quad(a, a + 1, b + 1, b);
    }
    if (caps) for (int e = 0; e < 2; e++) {
      int i = e ? np - 1 : 0; V3 t = norm(e ? pts[np - 1] - pts[np - 2] : pts[0] - pts[1]);
      u32 c = V(pts[i], t, v2(0, 0)); u32 b2 = S.v.n;
      V3 up = fabs_(t.y) < 0.9f ? v3(0, 1, 0) : v3(1, 0, 0); V3 nrm = norm(cross(t, up)); V3 bn = cross(t, nrm);
      for (int s = 0; s <= sides; s++) { f32 a = TAU_F * s / sides; V3 d = nrm * fcos(a) + bn * fsin(a); V(pts[i] + d * rad[i], t, v2(d.x * rad[i], d.z * rad[i])); }
      for (int s = 0; s < sides; s++) tri(c, b2 + s, b2 + s + 1);
    }
  }
  // thin straight rod between two points
  void rod(V3 a, V3 b, f32 r, int sides = 6, bool caps = true) {
    V3 p[2] = {a, b}; f32 rd[2] = {r, r}; tube(p, rd, 2, sides, caps);
  }
  // extrude 2D profile (x,y) along straight line from a to b; up is the y direction of profile frame
  void sweepLine(const V2* prof, int np, bool closed, V3 a, V3 b, V3 side, V3 up, f32 uvs = 1.0f) {
    u32 base = S.v.n; f32 L = len(b - a);
    Vec<V2> nn; nn.init((u32)np);
    for (int i = 0; i < np; i++) {
      V2 t0 = (i > 0 || closed) ? prof[i] - prof[(i + np - 1) % np] : v2(0, 0);
      V2 t1 = (i + 1 < np || closed) ? prof[(i + 1) % np] - prof[i] : v2(0, 0);
      V2 t = t0 + t1; f32 l = sqrt_(t.x * t.x + t.y * t.y); nn.push(l > 1e-9f ? v2(t.y / l, -t.x / l) : v2(0, 1));
    }
    f32 acc = 0;
    for (int e = 0; e < 2; e++) {
      V3 o = e ? b : a; acc = 0;
      for (int i = 0; i < np; i++) {
        if (i > 0) acc += len(v3(prof[i].x - prof[i - 1].x, prof[i].y - prof[i - 1].y, 0));
        V3 p = o + side * prof[i].x + up * prof[i].y; V3 n = side * nn[i].x + up * nn[i].y;
        V(p, n, v2((e ? L : 0) * uvs, acc * uvs));
      }
    }
    int cnt = closed ? np : np - 1;
    for (int i = 0; i < cnt; i++) {
      u32 a0 = base + i, a1 = base + (i + 1) % np, b0 = base + np + i, b1 = base + np + (i + 1) % np;
      quad(a0, a1, b1, b0);
    }
  }
};
