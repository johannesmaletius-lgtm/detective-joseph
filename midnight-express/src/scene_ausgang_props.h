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
    f32 sx = 0.012f + 0.02f * r.f(), sz = 0.008f + 0.015f * r.f();                   // getrennt ausgewertet: die Argumentreihenfolge ist je Compiler verschieden (Bake-Hash!)
    B.rbox(v3(sx, 0.0015f, sz), 0.0008f, 1, 0.5f);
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

static void ausgRubble(Bld& B, Rng& r, int side, f32 z, f32 sz) {                // Trümmer und verkohlte Brocken, durchs zerbrochene Fenster hereingefallen
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 11; i++) {
    f32 a = r.f() * 6.28f, rad = 0.40f * sz * r.f(), lift = 0.05f * r.f();
    f32 hx = 0.05f + 0.07f * r.f(); f32 hy = 0.03f + 0.05f * r.f(); f32 hz = 0.04f + 0.08f * r.f();
    f32 ry = r.f() * 6.28f, rz = (r.f() - 0.5f) * 0.9f;
    B.push(); B.T(side * 1.20f + fcos(a) * rad * 0.7f, hy * 0.8f + lift * (1.0f - rad / (0.4f * sz + 0.01f)), z + fsin(a) * rad); B.RY(ry); B.RZ(rz);
    B.rbox(v3(hx, hy, hz), 0.012f, 1, 0.5f); B.pop();
  }
  B.end();
  addCol(side * 1.45f, z - 0.5f * sz, side * 0.97f, z + 0.5f * sz);
}

static void ausgCable(Bld& B, f32 x, f32 z, f32 sway) {                           // gerissenes Kabel von der Decke
  f32 top = APEX - 0.02f;
  B.mat = MAT_IRON; B.begin(AN_SWAY, OF_SMALL);
  S.obj[B.cur].pivot = v3(x, top, z); S.obj[B.cur].amp = sway; S.obj[B.cur].freq = 0.35f; S.obj[B.cur].phase = z; S.obj[B.cur].tag = 0;
  V3 pts[4] = {v3(x, top, z), v3(x + 0.05f, top - 0.40f, z), v3(x - 0.04f, top - 0.80f, z + 0.03f), v3(x + 0.03f, top - 1.15f, z)}; f32 rad[4] = {0.008f, 0.008f, 0.008f, 0.010f};
  B.tube(pts, rad, 4, 6, true);
  B.end();
}

// ---------------------------------------------------------------------------------------------------- Erinnerungsstücke
// Ids für me_look_at(); die Zeilen dazu stehen in ausgang/index.html (kein Ton, nur Untertitel)
enum { KS_HOPPEL = 1, KS_ZEICHNUNG, KS_DOSE, KS_ZAHNRAD, KS_FOTO, KS_SCHAL, KS_KOPFHOERER, KS_KELLE };

static void ausgHoppel(Bld& B, f32 x, f32 y, f32 z) {                            // Hoppel liegt auf der Seite (Plüschhase aus dem Spielzimmer)
  B.push(); B.T(x, y, z); B.RZ(1.35f); B.T(0, -TABLE_Y, 0);
  propPlush(B, 0, 0, 0.5f);
  B.pop();
  addInter(KS_HOPPEL, v3(x, y + 0.08f, z), 0.3f);
}

static void ausgZeichnung(Bld& B, f32 x, f32 z) {                                // Miras Zeichnung: eine einzige Figur
  B.push(); B.T(x, 0.006f, z); B.RY(0.4f);
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  B.plane(v3(-0.105f, 0, -0.15f), v3(0.21f, 0, 0), v3(0, 0, 0.30f), 1, 1, v3(0, 1, 0));
  B.end();
  B.mat = MAT_RED; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0, 0.009f, 0.02f); B.sphere(0.022f, 8, 5, 0.3f); B.pop();                                            // Kopf
  B.rod(v3(0, 0.009f, 0.0f), v3(0, 0.009f, -0.07f), 0.004f, 5, true);                                                // Körper
  B.rod(v3(-0.04f, 0.009f, -0.02f), v3(0.04f, 0.009f, -0.02f), 0.004f, 5, true);                                     // Arme
  B.end();
  B.mat = MAT_INK; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.06f, 0.012f, 0.10f); B.rbox(v3(0.07f, 0.004f, 0.006f), 0.002f, 1, 0.5f); B.pop();                  // ein Stück Gleis darunter
  B.end();
  B.pop();
  addInter(KS_ZEICHNUNG, v3(x, 0.05f, z), 0.3f);
}

static void ausgDose(Bld& B, f32 x, f32 z) {                                     // Molls Spieldose mit offenem Deckel, daneben der kleine Klavierschlüssel
  B.push(); B.T(x, 0.0f, z); B.RY(-0.6f);
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  B.push(); B.T(0, 0.04f, 0); B.rbox(v3(0.085f, 0.04f, 0.06f), 0.006f, 1, 0.4f); B.pop();
  B.push(); B.T(0, 0.15f, -0.07f); B.RX(-1.35f); B.rbox(v3(0.085f, 0.006f, 0.05f), 0.004f, 1, 0.4f); B.pop();        // aufgeklappter Deckel
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0, 0.082f, 0); B.rbox(v3(0.06f, 0.004f, 0.035f), 0.002f, 1, 0.5f); B.pop();                          // Kamm
  B.rod(v3(0.085f, 0.05f, 0), v3(0.14f, 0.05f, 0), 0.004f, 6, true);                                                  // Kurbel
  B.push(); B.T(0.145f, 0.05f, 0); B.sphere(0.011f, 8, 5); B.pop();
  B.rod(v3(-0.20f, 0.006f, 0.12f), v3(-0.14f, 0.006f, 0.12f), 0.004f, 6, true);                                       // Klavierschlüssel
  B.push(); B.T(-0.21f, 0.006f, 0.12f); B.sphere(0.012f, 8, 5, 0.5f); B.pop();
  B.end();
  B.pop();
  addInter(KS_DOSE, v3(x, 0.06f, z), 0.3f);
}

static void ausgZahnrad(Bld& B, f32 x, f32 z) {                                  // Ticks Zahnrad
  B.push(); B.T(x, 0.012f, z); B.RY(0.3f); B.RZ(0.12f);
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  B.cyl(0.075f, 0, 0.018f, 20, true);
  for (int i = 0; i < 12; i++) { f32 a = TAU_F * i / 12; B.push(); B.T(fcos(a) * 0.085f, 0.009f, fsin(a) * 0.085f); B.RY(-a); B.rbox(v3(0.014f, 0.009f, 0.011f), 0.002f, 1, 0.5f); B.pop(); }
  B.end();
  B.mat = MAT_IRON; B.begin(AN_NONE, OF_SMALL);
  B.cyl(0.02f, 0.0f, 0.024f, 12, true);
  B.end();
  B.pop();
  addInter(KS_ZAHNRAD, v3(x, 0.05f, z), 0.3f);
}

static void ausgFoto(Bld& B, f32 x, f32 z) {                                     // Familienfoto, das Glas ist gesprungen
  B.push(); B.T(x, 0.012f, z); B.RY(-0.5f); B.RX(0.05f);
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  B.push(); B.rbox(v3(0.105f, 0.010f, 0.135f), 0.004f, 1, 0.4f); B.pop();
  B.end();
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  B.plane(v3(-0.085f, 0.011f, -0.115f), v3(0.17f, 0, 0), v3(0, 0, 0.23f), 1, 1, v3(0, 1, 0));
  B.end();
  B.mat = MAT_SILVER; B.begin(AN_NONE, OF_SMALL);
  B.rod(v3(-0.08f, 0.0125f, -0.11f), v3(0.06f, 0.0125f, 0.10f), 0.0012f, 4, true);
  B.rod(v3(-0.01f, 0.0125f, -0.02f), v3(0.08f, 0.0125f, -0.09f), 0.0012f, 4, true);
  B.rod(v3(-0.02f, 0.0125f, 0.0f), v3(-0.085f, 0.0125f, 0.08f), 0.0012f, 4, true);
  B.end();
  B.pop();
  addInter(KS_FOTO, v3(x, 0.05f, z), 0.3f);
}

static void ausgSchal(Bld& B, f32 x, f32 z) {                                    // Ilses weißer Schal, achtlos hingeweht
  B.mat = MAT_CLOTH; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 9; i++) {
    f32 t = i / 8.0f, a = -0.5f + 1.1f * t;
    B.push(); B.T(x + 0.62f * t - 0.31f, 0.010f + 0.004f * (i & 1), z + 0.10f * fsin(t * 5.0f)); B.RY(a); B.RZ(0.04f * ((i & 1) ? 1 : -1));
    B.rbox(v3(0.075f, 0.010f, 0.055f), 0.006f, 1, 0.4f); B.pop();
  }
  B.end();
  addInter(KS_SCHAL, v3(x, 0.05f, z), 0.4f);
}

static void ausgKopfhoerer(Bld& B, f32 x, f32 z) {                               // die Kopfhörer aus dem Funkraum
  B.push(); B.T(x, 0.04f, z); B.RY(0.9f); B.RX(PI_F * 0.5f - 0.2f);
  B.mat = MAT_IRON; B.begin(AN_NONE, OF_SMALL);
  { V3 pts[9]; f32 rad[9]; for (int i = 0; i < 9; i++) { f32 a = PI_F * i / 8; pts[i] = v3(-fcos(a) * 0.10f, fsin(a) * 0.11f, 0); rad[i] = 0.005f; } B.tube(pts, rad, 9, 6, true); }
  B.end();
  B.mat = MAT_BLACK; B.begin(AN_NONE, OF_SMALL);
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(e * 0.105f, 0.0f, 0); B.RZ(PI_F * 0.5f); B.sphere(0.042f, 10, 6, 0.55f); B.pop(); }
  B.end();
  B.pop();
  addInter(KS_KOPFHOERER, v3(x, 0.06f, z), 0.3f);
}

static void ausgKelle(Bld& B, f32 x, f32 z) {                                    // Miras Kelle
  B.push(); B.T(x, 0.012f, z); B.RY(2.2f);
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_SMALL);
  B.rod(v3(-0.30f, 0, 0), v3(0.10f, 0, 0), 0.010f, 8, true);
  B.end();
  B.mat = MAT_RED; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.19f, 0.003f, 0); B.cyl(0.095f, 0, 0.012f, 20, true); B.pop();
  B.end();
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.19f, 0.016f, 0); B.cyl(0.055f, 0, 0.003f, 20, true); B.pop();
  B.end();
  B.pop();
  addInter(KS_KELLE, v3(x, 0.05f, z), 0.3f);
}

static void ausgKeepsakes(Bld& B) {                                              // entlang des Gangs, abwechselnd links und rechts
  // jedes Stück um den Faktor 1,35 vergrößert (sonst gehen sie auf dem dunklen Holz unter) und mit einem kühlen Lichtschein darüber
  auto big = [&](f32 x, f32 y, f32 z) { B.push(); B.T(x, y, z); B.SC(1.35f); B.T(-x, -y, -z); };
  big(-1.10f, 0, 2.55f); ausgKopfhoerer(B, -1.10f, 2.55f); B.pop();
  big(1.2f, 0.44f, 2.2f); ausgHoppel(B, 1.2f, 0.44f, 2.2f); B.pop();            // auf dem rechten Koffer
  big(-1.05f, 0, 1.2f); ausgZeichnung(B, -1.05f, 1.2f); B.pop();
  big(1.0f, 0, -0.35f); ausgDose(B, 1.0f, -0.35f); B.pop();
  big(1.05f, 0, -1.45f); ausgZahnrad(B, 1.05f, -1.45f); B.pop();
  big(-1.05f, 0, -1.95f); ausgFoto(B, -1.05f, -1.95f); B.pop();
  big(-1.05f, 0, -2.95f); ausgSchal(B, -1.05f, -2.95f); B.pop();
  big(1.05f, 0, -4.0f); ausgKelle(B, 1.05f, -4.0f); B.pop();
  for (int i = 0; i < g_ninter; i++) if (g_inter[i].id >= KS_HOPPEL && g_inter[i].id <= KS_KELLE)
    addLight(LT_POINT, g_inter[i].p + v3(0, 0.45f, 0), v3(0, -1, 0), v3(0.75f, 0.85f, 1.0f), 0.14f, 0.05f, 0, 500 + g_inter[i].id);
}
