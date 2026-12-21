// Ausgang: Lage und Flackern der Feuer im Tunnel draußen (gemeinsam für Szene, Fensterlicht und Außenansicht).
// Koordinaten wie im Wagen: x quer (Wagenmitte 0), y hoch (Boden des Wagens 0), z längs.
#pragma once

static const f32 TN_R = 3.15f;          // halbe Tunnelbreite / Radius des Gewölbes
static const f32 TN_Y0 = 1.55f;         // Höhe, ab der die Wand ins Gewölbe übergeht
static const f32 TN_FLOOR = -1.15f;     // Schotter

struct TunnelFire { f32 x, z, h, w, pw; };   // Querlage (Vorzeichen = Seite), Längslage, Flammenhöhe, halbe Breite, Stärke
static const int TN_NFIRE = 3;
static const TunnelFire g_tfire[TN_NFIRE] = {
  { 2.50f, -0.1f, 3.7f, 0.80f, 1.00f },     // das größere Feuer, rechts neben dem Wagen
  { -2.45f, 2.6f, 2.8f, 0.60f, 0.55f },     // ein kleineres, links, weiter vorn
  { 2.60f, -2.7f, 2.4f, 0.50f, 0.45f },     // ein kleines, rechts, hinten
};

static inline f32 fireFlick(f32 t, int i) {
  f32 ph = (f32)i * 5.31f;
  return 0.74f + 0.40f * vnoise1(t * 8.0f + ph) + 0.07f * fsin(t * 23.0f + ph * 2.0f) - 0.12f * smoothstep(0.85f, 0.98f, vnoise1(t * 0.7f + ph * 3.f));
}
// Gesamthelligkeit des Feuerscheins im Wagen (zur Laufzeit auf die gebackene Fensterbeleuchtung gelegt)
static inline f32 fireGlow(f32 t) { return 0.55f + 0.50f * (fireFlick(t, 0) * 0.62f + fireFlick(t, 1) * 0.20f + fireFlick(t, 2) * 0.18f); }

// Feuerschein an einem Punkt der Tunnelwand/des Bodens (Licht aus den Flammen, vom Zugkörper teilweise verdeckt)
static V3 tunnelFireLight(V3 P, V3 n, f32 t) {
  V3 E = v3(0, 0, 0);
  for (int i = 0; i < TN_NFIRE; i++) {
    const TunnelFire& F = g_tfire[i];
    V3 src = v3(F.x, TN_FLOOR + 0.55f * F.h, F.z); V3 d = src - P; f32 d2 = dot(d, d) + 0.6f; f32 inv = 1.0f / sqrt_(d2);
    f32 ndl = max_(0.0f, dot(n, d * inv)); ndl = 0.22f + 0.78f * ndl;
    f32 occ = 1.0f;
    if (P.x * src.x < 0) {                                     // die andere Seite des Zuges: der Wagenkasten schattet
      f32 u = src.x / (src.x - P.x); f32 yc = lerp(src.y, P.y, u), zc = lerp(src.z, P.z, u);
      if (yc > -0.55f && yc < 2.95f && fabs_(zc) < 4.75f) occ = 0.10f;
    }
    E += v3(1.0f, 0.40f, 0.11f) * (F.pw * fireFlick(t, i) * 3.4f * ndl * occ / d2);
  }
  return E;
}

