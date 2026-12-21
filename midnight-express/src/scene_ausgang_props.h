// Ausgang: Wrack-Ausstattung und Erinnerungsstücke. Alles liegt links/rechts neben der Gehbahn (|x| >= 0.95); die Mitte bleibt frei.
// Koordinaten: x = quer (links -, rechts +), z = entlang des Wagens (Start +3.35, Tür -4.7), y = hoch. Siehe scene_ausgang.h.
#pragma once
#include "scene_w24.h"

static void ausgSuitcase(Bld& B, f32 x, f32 z, f32 ang, f32 tilt) {            // Koffer, schräg auf den Boden gekracht
  B.push(); B.T(x, 0.03f, z); B.RY(ang); B.RZ(tilt);
  B.mat = MAT_LEATHER; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0, 0.17f, 0); B.rbox(v3(0.32f, 0.17f, 0.21f), 0.02f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int sx = -1; sx <= 1; sx += 2) for (int sz = -1; sz <= 1; sz += 2) { B.push(); B.T(sx * 0.31f, 0.30f, sz * 0.20f); B.rbox(v3(0.03f, 0.03f, 0.03f), 0.006f, 1, 0.3f); B.pop(); }
  B.push(); B.T(0, 0.19f, 0.215f); B.rbox(v3(0.05f, 0.025f, 0.006f), 0.004f, 1, 0.3f); B.pop();
  B.end();
  B.pop();
  addCol(x - 0.30f, z - 0.30f, x + 0.30f, z + 0.30f);
}

static void ausgChair(Bld& B, f32 x, f32 z, f32 ang) {                          // umgekippter Stuhl
  B.push(); B.T(x, 0.22f, z); B.RY(ang); B.RZ(PI_F * 0.5f - 0.15f);
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0, 0.0f, 0); B.rbox(v3(0.22f, 0.025f, 0.22f), 0.01f, 1, 0.3f); B.pop();                           // Sitz
  B.push(); B.T(0, 0.30f, -0.20f); B.rbox(v3(0.22f, 0.30f, 0.025f), 0.01f, 1, 0.3f); B.pop();                     // Lehne
  for (int sx = -1; sx <= 1; sx += 2) for (int sz = -1; sz <= 1; sz += 2) { B.push(); B.T(sx * 0.19f, -0.22f, sz * 0.19f); B.rbox(v3(0.02f, 0.22f, 0.02f), 0.006f, 1, 0.3f); B.pop(); }
  B.end();
  B.mat = MAT_VELVET; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0, 0.04f, 0); B.rbox(v3(0.19f, 0.02f, 0.19f), 0.01f, 1, 0.3f); B.pop();
  B.end();
  B.pop();
  addCol(x - 0.26f, z - 0.26f, x + 0.26f, z + 0.26f);
}

static void ausgFallenLamp(Bld& B, f32 x, f32 z, int id) {                       // heruntergefallene Lampe, glimmt noch
  B.push(); B.T(x, 0.12f, z); B.RY(0.6f); B.RZ(1.25f);
  B.mat = MAT_LAMPSHADE; B.begin(AN_NONE, OF_SMALL);
  { f32 rr[] = {0.05f, 0.09f, 0.15f}; f32 yy[] = {0.0f, 0.10f, 0.20f}; B.lathe(rr, yy, 0, 3, 14); }
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  { V3 ch[2] = {v3(0, -0.02f, 0), v3(0, -0.45f, 0)}; f32 cr[2] = {0.006f, 0.006f}; B.tube(ch, cr, 2, 6, true); }
  B.end();
  B.pop();
  addLight(LT_POINT, v3(x, 0.30f, z), v3(0, 1, 0), v3(1.0f, 0.50f, 0.18f), 0.30f, 0.05f, 0, 400 + id);
  addCol(x - 0.22f, z - 0.22f, x + 0.22f, z + 0.22f);
}

static void ausgPapers(Bld& B, Rng& r, int n) {                                  // lose Blätter über den ganzen Boden
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < n; i++) {
    f32 x = (r.f() - 0.5f) * 2.5f, z = lerp(-4.3f, 3.6f, r.f()), a = r.f() * 6.28f;
    B.push(); B.T(x, 0.004f + 0.0005f * i, z); B.RY(a); B.RX((r.f() - 0.5f) * 0.12f);
    B.plane(v3(-0.10f, 0, -0.14f), v3(0.20f, 0, 0), v3(0, 0, 0.28f), 1, 1, v3(0, 1, 0));
    B.pop();
  }
  B.end();
}

static void ausgShards(Bld& B, Rng& r, int n) {                                  // Glassplitter unter den Fenstern
  B.mat = MAT_SILVER; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < n; i++) {
    f32 side = (i & 1) ? 1.f : -1.f, x = side * (0.95f + r.f() * 0.45f), z = lerp(-4.2f, 3.9f, r.f());
    B.push(); B.T(x, 0.006f, z); B.RY(r.f() * 6.28f); B.RZ((r.f() - 0.5f) * 0.5f);
    B.rbox(v3(0.012f + 0.02f * r.f(), 0.0015f, 0.008f + 0.015f * r.f()), 0.0008f, 1, 0.5f);
    B.pop();
  }
  B.end();
}

static void ausgSnowDrift(Bld& B, int side, f32 z, f32 sz) {                     // Schnee, durch das Fenster hereingeweht
  B.mat = MAT_SNOW; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(side * 1.22f, 0.0f, z); B.sphere(0.46f * sz, 14, 8, 0.45f); B.pop();
  B.push(); B.T(side * 1.10f, 0.0f, z + 0.38f * sz); B.sphere(0.30f * sz, 12, 7, 0.5f); B.pop();
  B.push(); B.T(side * 1.15f, 0.0f, z - 0.34f * sz); B.sphere(0.25f * sz, 12, 7, 0.55f); B.pop();
  B.end();
  addCol(side * 1.45f, z - 0.55f * sz, side * 0.97f, z + 0.55f * sz);
}

static void ausgCable(Bld& B, f32 x, f32 z, f32 sway) {                           // gerissenes Kabel von der Decke
  f32 top = APEX - 0.02f;
  B.mat = MAT_IRON; B.begin(AN_SWAY, OF_SMALL);
  S.obj[B.cur].pivot = v3(x, top, z); S.obj[B.cur].amp = sway; S.obj[B.cur].freq = 0.35f; S.obj[B.cur].phase = z; S.obj[B.cur].tag = 0;
  V3 pts[4] = {v3(x, top, z), v3(x + 0.05f, top - 0.40f, z), v3(x - 0.04f, top - 0.80f, z + 0.03f), v3(x + 0.03f, top - 1.15f, z)}; f32 rad[4] = {0.008f, 0.008f, 0.008f, 0.010f};
  B.tube(pts, rad, 4, 6, true);
  B.end();
}
