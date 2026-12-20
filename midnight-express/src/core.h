// Midnight Express – core: math, noise, memory. Pure C++, no external dependencies.
#pragma once
#include <stdint.h>
#include <stddef.h>
#ifdef NATIVE
#include <stdlib.h>
#include <string.h>
#include <stdio.h>
#endif

typedef float f32; typedef uint8_t u8; typedef uint16_t u16; typedef uint32_t u32;
typedef int32_t i32; typedef uint64_t u64; typedef int64_t i64;

#define PI_F 3.14159265358979f
#define TAU_F 6.28318530717958f

// ---------------------------------------------------------------- scalar math
static inline f32 fabs_(f32 x) { return __builtin_fabsf(x); }
static inline f32 sqrt_(f32 x) { return __builtin_sqrtf(x); }
static inline f32 floor_(f32 x) { return __builtin_floorf(x); }
static inline f32 min_(f32 a, f32 b) { return a < b ? a : b; }
static inline f32 max_(f32 a, f32 b) { return a > b ? a : b; }
static inline i32 imin(i32 a, i32 b) { return a < b ? a : b; }
static inline i32 imax(i32 a, i32 b) { return a > b ? a : b; }
static inline f32 clamp_(f32 x, f32 a, f32 b) { return x < a ? a : (x > b ? b : x); }
static inline i32 iclamp(i32 x, i32 a, i32 b) { return x < a ? a : (x > b ? b : x); }
static inline f32 sat(f32 x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
static inline f32 lerp(f32 a, f32 b, f32 t) { return a + (b - a) * t; }
static inline f32 fract_(f32 x) { return x - floor_(x); }
static inline f32 sqr(f32 x) { return x * x; }
static inline f32 sign_(f32 x) { return x < 0 ? -1.f : 1.f; }
static inline f32 smoothstep(f32 a, f32 b, f32 x) { f32 t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); }
static inline f32 smoother(f32 t) { t = sat(t); return t * t * t * (t * (t * 6 - 15) + 10); }
static inline f32 mod_(f32 x, f32 m) { return x - m * floor_(x / m); }
static inline f32 rcp_(f32 x) { return 1.0f / x; }

static inline f32 fsin(f32 x) {
  x = x - TAU_F * floor_(x * (1.0f / TAU_F) + 0.5f);          // [-pi,pi]
  if (x > PI_F * 0.5f) x = PI_F - x; else if (x < -PI_F * 0.5f) x = -PI_F - x;
  f32 x2 = x * x;
  return x * (1.0f + x2 * (-0.16666667f + x2 * (0.008333333f + x2 * (-0.000198412698f + x2 * 2.75573192e-6f))));
}
static inline f32 fcos(f32 x) { return fsin(x + PI_F * 0.5f); }
static inline f32 fatan_pos(f32 x) { // x in [0,1]
  f32 x2 = x * x;
  return x * (0.99986600f + x2 * (-0.33029950f + x2 * (0.18014100f + x2 * (-0.08513300f + x2 * 0.02083510f))));
}
static inline f32 fatan2(f32 y, f32 x) {
  f32 ax = fabs_(x), ay = fabs_(y);
  f32 mn = min_(ax, ay), mx = max_(ax, ay);
  if (mx < 1e-30f) return 0;
  f32 a = fatan_pos(mn / mx);
  if (ay > ax) a = PI_F * 0.5f - a;
  if (x < 0) a = PI_F - a;
  return y < 0 ? -a : a;
}
static inline f32 facos(f32 x) { x = clamp_(x, -1.f, 1.f); return fatan2(sqrt_(max_(0.f, 1 - x * x)), x); }
static inline f32 fasin(f32 x) { x = clamp_(x, -1.f, 1.f); return fatan2(x, sqrt_(max_(0.f, 1 - x * x))); }
static inline f32 fexp2(f32 x) {
  x = clamp_(x, -120.f, 120.f);
  f32 fl = floor_(x); f32 f = x - fl; i32 e = (i32)fl;
  f32 p = 1.0f + f * (0.69314718f + f * (0.24022651f + f * (0.05550411f + f * (0.00961813f + f * 0.00133335f))));
  union { f32 f; u32 u; } c; c.u = (u32)(e + 127) << 23;
  return p * c.f;
}
static inline f32 fexp(f32 x) { return fexp2(x * 1.44269504f); }
static inline f32 flog2(f32 x) {
  union { f32 f; u32 u; } c; c.f = x;
  i32 e = (i32)((c.u >> 23) & 255) - 127;
  c.u = (c.u & 0x7fffff) | 0x3f800000;
  f32 m = c.f;
  if (m > 1.41421356f) { m *= 0.5f; e++; }
  f32 t = (m - 1) / (m + 1), t2 = t * t;
  f32 ln = 2 * t * (1 + t2 * (0.33333333f + t2 * (0.2f + t2 * (0.14285714f + t2 * 0.11111111f))));
  return (f32)e + ln * 1.44269504f;
}
static inline f32 flog(f32 x) { return flog2(x) * 0.69314718f; }
static inline f32 fpow(f32 x, f32 y) { return x <= 0 ? 0 : fexp2(y * flog2(x)); }
static inline f32 rsqrt_(f32 x) { return 1.0f / sqrt_(x); }

// ---------------------------------------------------------------- vectors
struct V2 { f32 x, y; };
struct V3 { f32 x, y, z; };
struct V4 { f32 x, y, z, w; };
static inline V2 v2(f32 x, f32 y) { V2 r = {x, y}; return r; }
static inline V3 v3(f32 x, f32 y, f32 z) { V3 r = {x, y, z}; return r; }
static inline V3 v3(f32 s) { V3 r = {s, s, s}; return r; }
static inline V4 v4(f32 x, f32 y, f32 z, f32 w) { V4 r = {x, y, z, w}; return r; }
static inline V2 operator+(V2 a, V2 b) { return v2(a.x + b.x, a.y + b.y); }
static inline V2 operator-(V2 a, V2 b) { return v2(a.x - b.x, a.y - b.y); }
static inline V2 operator*(V2 a, f32 s) { return v2(a.x * s, a.y * s); }
static inline V3 operator+(V3 a, V3 b) { return v3(a.x + b.x, a.y + b.y, a.z + b.z); }
static inline V3 operator-(V3 a, V3 b) { return v3(a.x - b.x, a.y - b.y, a.z - b.z); }
static inline V3 operator-(V3 a) { return v3(-a.x, -a.y, -a.z); }
static inline V3 operator*(V3 a, f32 s) { return v3(a.x * s, a.y * s, a.z * s); }
static inline V3 operator*(f32 s, V3 a) { return v3(a.x * s, a.y * s, a.z * s); }
static inline V3 operator*(V3 a, V3 b) { return v3(a.x * b.x, a.y * b.y, a.z * b.z); }
static inline V3 operator/(V3 a, f32 s) { f32 r = 1.0f / s; return v3(a.x * r, a.y * r, a.z * r); }
static inline V3& operator+=(V3& a, V3 b) { a.x += b.x; a.y += b.y; a.z += b.z; return a; }
static inline V3& operator-=(V3& a, V3 b) { a.x -= b.x; a.y -= b.y; a.z -= b.z; return a; }
static inline V3& operator*=(V3& a, f32 s) { a.x *= s; a.y *= s; a.z *= s; return a; }
static inline f32 dot(V3 a, V3 b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
static inline V3 cross(V3 a, V3 b) { return v3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x); }
static inline f32 len(V3 a) { return sqrt_(dot(a, a)); }
static inline f32 len2(V3 a) { return dot(a, a); }
static inline V3 norm(V3 a) { f32 l = len(a); return l > 1e-20f ? a * (1.0f / l) : v3(0, 1, 0); }
static inline V3 lerp(V3 a, V3 b, f32 t) { return a + (b - a) * t; }
static inline V3 min3(V3 a, V3 b) { return v3(min_(a.x, b.x), min_(a.y, b.y), min_(a.z, b.z)); }
static inline V3 max3(V3 a, V3 b) { return v3(max_(a.x, b.x), max_(a.y, b.y), max_(a.z, b.z)); }
static inline V3 sat3(V3 a) { return v3(sat(a.x), sat(a.y), sat(a.z)); }
static inline V3 reflect3(V3 i, V3 n) { return i - n * (2 * dot(i, n)); }
static inline f32 luma(V3 c) { return c.x * 0.2126f + c.y * 0.7152f + c.z * 0.0722f; }
static inline V3 rotY(V3 v, f32 a) { f32 c = fcos(a), s = fsin(a); return v3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c); }
static inline V3 rotX(V3 v, f32 a) { f32 c = fcos(a), s = fsin(a); return v3(v.x, v.y * c - v.z * s, v.y * s + v.z * c); }
static inline V3 rotZ(V3 v, f32 a) { f32 c = fcos(a), s = fsin(a); return v3(v.x * c - v.y * s, v.x * s + v.y * c, v.z); }
static inline V3 pow3(V3 c, f32 e) { return v3(fpow(c.x, e), fpow(c.y, e), fpow(c.z, e)); }

// 4x4 row-major matrix for object transforms (affine)
struct M4 { f32 m[16]; };
static inline M4 m4id() { M4 r = {{1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1}}; return r; }
static inline M4 operator*(const M4& a, const M4& b) {
  M4 r;
  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {
    f32 s = 0; for (int k = 0; k < 4; k++) s += a.m[i * 4 + k] * b.m[k * 4 + j];
    r.m[i * 4 + j] = s;
  }
  return r;
}
static inline V3 xfPoint(const M4& a, V3 p) {
  return v3(a.m[0] * p.x + a.m[1] * p.y + a.m[2] * p.z + a.m[3],
            a.m[4] * p.x + a.m[5] * p.y + a.m[6] * p.z + a.m[7],
            a.m[8] * p.x + a.m[9] * p.y + a.m[10] * p.z + a.m[11]);
}
static inline V3 xfDir(const M4& a, V3 p) {
  return v3(a.m[0] * p.x + a.m[1] * p.y + a.m[2] * p.z,
            a.m[4] * p.x + a.m[5] * p.y + a.m[6] * p.z,
            a.m[8] * p.x + a.m[9] * p.y + a.m[10] * p.z);
}
static inline M4 m4trans(V3 t) { M4 r = m4id(); r.m[3] = t.x; r.m[7] = t.y; r.m[11] = t.z; return r; }
static inline M4 m4scale(V3 s) { M4 r = m4id(); r.m[0] = s.x; r.m[5] = s.y; r.m[10] = s.z; return r; }
static inline M4 m4rotY(f32 a) { M4 r = m4id(); f32 c = fcos(a), s = fsin(a); r.m[0] = c; r.m[2] = s; r.m[8] = -s; r.m[10] = c; return r; }
static inline M4 m4rotX(f32 a) { M4 r = m4id(); f32 c = fcos(a), s = fsin(a); r.m[5] = c; r.m[6] = -s; r.m[9] = s; r.m[10] = c; return r; }
static inline M4 m4rotZ(f32 a) { M4 r = m4id(); f32 c = fcos(a), s = fsin(a); r.m[0] = c; r.m[1] = -s; r.m[4] = s; r.m[5] = c; return r; }

// ---------------------------------------------------------------- hashing & noise
static inline u32 hash_u32(u32 x) {
  x ^= x >> 16; x *= 0x7feb352dU; x ^= x >> 15; x *= 0x846ca68bU; x ^= x >> 16; return x;
}
static inline u32 hash2i(i32 x, i32 y) { return hash_u32((u32)x * 0x9E3779B1U ^ hash_u32((u32)y + 0x85ebca6bU)); }
static inline u32 hash3i(i32 x, i32 y, i32 z) { return hash_u32(hash2i(x, y) ^ ((u32)z * 0xC2B2AE35U)); }
static inline f32 h2f(u32 h) { return (f32)(h >> 8) * (1.0f / 16777216.0f); }
static inline f32 hash21(i32 x, i32 y) { return h2f(hash2i(x, y)); }

struct Rng {
  u32 s;
  Rng(u32 seed = 1) : s(hash_u32(seed * 2654435761U + 12345U)) {}
  u32 next() { s = s * 1664525U + 1013904223U; u32 h = s; h ^= h >> 15; h *= 0x2c1b3c6dU; h ^= h >> 12; return h; }
  f32 f() { return (f32)(next() >> 8) * (1.0f / 16777216.0f); }
  f32 range(f32 a, f32 b) { return a + (b - a) * f(); }
  i32 irange(i32 a, i32 b) { return a + (i32)(f() * (f32)(b - a)); }   // [a,b)
  bool chance(f32 p) { return f() < p; }
  V3 unitVec() {
    f32 z = f() * 2 - 1, a = f() * TAU_F, r = sqrt_(max_(0.f, 1 - z * z));
    return v3(r * fcos(a), z, r * fsin(a));
  }
};

static inline f32 qintic(f32 t) { return t * t * t * (t * (t * 6 - 15) + 10); }
// value noise in [0,1]. period P (power of two, or 0 for none)
static inline f32 vnoise(f32 x, f32 y, i32 P = 0) {
  f32 fx = floor_(x), fy = floor_(y); i32 ix = (i32)fx, iy = (i32)fy;
  f32 tx = qintic(x - fx), ty = qintic(y - fy);
  i32 x1 = ix + 1, y1 = iy + 1;
  if (P) { ix &= P - 1; iy &= P - 1; x1 &= P - 1; y1 &= P - 1; }
  f32 a = hash21(ix, iy), b = hash21(x1, iy), c = hash21(ix, y1), d = hash21(x1, y1);
  return lerp(lerp(a, b, tx), lerp(c, d, tx), ty);
}
static inline f32 vnoise3(f32 x, f32 y, f32 z) {
  f32 fx = floor_(x), fy = floor_(y), fz = floor_(z); i32 ix = (i32)fx, iy = (i32)fy, iz = (i32)fz;
  f32 tx = qintic(x - fx), ty = qintic(y - fy), tz = qintic(z - fz);
  f32 a = h2f(hash3i(ix, iy, iz)), b = h2f(hash3i(ix + 1, iy, iz)), c = h2f(hash3i(ix, iy + 1, iz)), d = h2f(hash3i(ix + 1, iy + 1, iz));
  f32 e = h2f(hash3i(ix, iy, iz + 1)), f = h2f(hash3i(ix + 1, iy, iz + 1)), g = h2f(hash3i(ix, iy + 1, iz + 1)), h = h2f(hash3i(ix + 1, iy + 1, iz + 1));
  return lerp(lerp(lerp(a, b, tx), lerp(c, d, tx), ty), lerp(lerp(e, f, tx), lerp(g, h, tx), ty), tz);
}
// 1D value noise
static inline f32 vnoise1(f32 x, i32 P = 0) {
  f32 fx = floor_(x); i32 ix = (i32)fx; f32 t = qintic(x - fx); i32 x1 = ix + 1;
  if (P) { ix &= P - 1; x1 &= P - 1; }
  return lerp(h2f(hash_u32((u32)ix * 7919U + 17U)), h2f(hash_u32((u32)x1 * 7919U + 17U)), t);
}
static inline f32 fbm(f32 x, f32 y, i32 oct, i32 P = 0, f32 gain = 0.5f) {
  f32 s = 0, a = 0.5f, n = 0;
  for (i32 i = 0; i < oct; i++) { s += a * vnoise(x, y, P); n += a; x *= 2; y *= 2; if (P) P *= 2; a *= gain; }
  return s / n;
}
static inline f32 fbm3(f32 x, f32 y, f32 z, i32 oct) {
  f32 s = 0, a = 0.5f, n = 0;
  for (i32 i = 0; i < oct; i++) { s += a * vnoise3(x, y, z); n += a; x *= 2.03f; y *= 2.03f; z *= 2.03f; a *= 0.5f; }
  return s / n;
}
static inline f32 fbm1(f32 x, i32 oct, i32 P = 0) {
  f32 s = 0, a = 0.5f, n = 0;
  for (i32 i = 0; i < oct; i++) { s += a * vnoise1(x, P); n += a; x *= 2; if (P) P *= 2; a *= 0.5f; }
  return s / n;
}
static inline f32 ridged(f32 x, f32 y, i32 oct) {
  f32 s = 0, a = 0.5f, n = 0;
  for (i32 i = 0; i < oct; i++) { f32 v = 1.0f - fabs_(vnoise(x, y) * 2 - 1); s += a * v * v; n += a; x *= 2.07f; y *= 2.07f; a *= 0.5f; }
  return s / n;
}

// ---------------------------------------------------------------- memory
#ifdef __wasm__
extern "C" u8 __heap_base;
static u8* g_heapPtr = 0; static size_t g_heapEnd = 0;
static void* amalloc(size_t n) {
  n = (n + 63) & ~(size_t)63;
  if (!g_heapPtr) { g_heapPtr = (u8*)(((size_t)&__heap_base + 63) & ~(size_t)63); g_heapEnd = (size_t)__builtin_wasm_memory_size(0) * 65536; }
  if ((size_t)g_heapPtr + n > g_heapEnd) {
    size_t need = ((size_t)g_heapPtr + n - g_heapEnd + 65535) / 65536;
    if (need < 256) need = 256;
    if (__builtin_wasm_memory_grow(0, need) == (size_t)-1) return 0;
    g_heapEnd += need * 65536;
  }
  void* r = g_heapPtr; g_heapPtr += n; return r;
}
#else
static void* amalloc(size_t n) { void* p = 0; if (posix_memalign(&p, 64, (n + 63) & ~(size_t)63)) return 0; memset(p, 0, n); return p; }
#endif
template <class T> static T* aalloc(size_t n) { return (T*)amalloc(sizeof(T) * n); }
static inline void mcopy(void* d, const void* s, size_t n) { __builtin_memcpy(d, s, n); }
static inline void mzero(void* d, size_t n) { __builtin_memset(d, 0, n); }

template <class T> struct Vec {
  T* d; u32 n, cap;
  void init(u32 c) { d = aalloc<T>(c); n = 0; cap = c; }
  void grow(u32 want) {
    u32 nc = cap ? cap : 16; while (nc < want) nc *= 2;
    T* nd = aalloc<T>(nc); if (d) mcopy(nd, d, sizeof(T) * n); d = nd; cap = nc;
  }
  T& push(const T& v) { if (n >= cap) grow(n + 1); d[n] = v; return d[n++]; }
  T& operator[](u32 i) { return d[i]; }
  const T& operator[](u32 i) const { return d[i]; }
};
