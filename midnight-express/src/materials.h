// Per-material constants shared by bake and renderer.
#pragma once
#include "meshgen.h"

// the moon (carriage-local direction toward the moon; shared by the bake and the renderer)
static V3 g_moonDir = {0.80f, 0.40f, 0.44f};
#ifdef SCENE_AUSGANG
static V3 g_moonCol = {0.0f, 0.0f, 0.0f};            // im Tunnel gibt es keinen Mond (keine Lichtbahnen, kein Fenstermond)
#else
static V3 g_moonCol = {0.62f, 0.76f, 1.0f};
#endif
static f32 g_moonIntensity = 0.55f;

struct MatInfo {
  V3 albedo;        // average diffuse albedo (linear) used for GI bounce
  f32 rough, f0;    // base roughness, specular F0 (dielectric) strength
  f32 metal;        // 0 dielectric .. 1 metal (albedo = F0 color)
  f32 sheen;        // velvet / cloth sheen
  f32 emit;         // emissive radiance scale
  V3 emitCol;
  u8 flags;         // MF_*
};
enum { MF_GLASS = 1, MF_PORTAL = 2, MF_EMISSIVE = 4, MF_CLOTH = 8, MF_MIRROR = 16, MF_STAINED = 32, MF_DOUBLE = 64 };

static MatInfo g_mat[MAT_COUNT];
static void matSet(int id, V3 alb, f32 rough, f32 f0, f32 metal, f32 sheen = 0, u8 flags = 0) {
  MatInfo& m = g_mat[id]; m.albedo = alb; m.rough = rough; m.f0 = f0; m.metal = metal; m.sheen = sheen; m.emit = 0; m.emitCol = v3(0, 0, 0); m.flags = flags;
}
static void matInit() {
  mzero(g_mat, sizeof g_mat);
  matSet(MAT_WOOD, v3(0.26f, 0.085f, 0.042f), 0.28f, 0.05f, 0);
  matSet(MAT_WOOD_DARK, v3(0.10f, 0.036f, 0.020f), 0.30f, 0.05f, 0);
  matSet(MAT_VELVET, v3(0.020f, 0.150f, 0.075f), 0.75f, 0.03f, 0, 1.0f, MF_CLOTH);
  matSet(MAT_CURTAIN, v3(0.014f, 0.105f, 0.062f), 0.8f, 0.03f, 0, 1.0f, MF_CLOTH | MF_DOUBLE);
  matSet(MAT_BRASS, v3(0.78f, 0.50f, 0.17f), 0.30f, 0.9f, 1.0f);
  matSet(MAT_GOLD, v3(0.85f, 0.58f, 0.20f), 0.25f, 0.9f, 1.0f);
  matSet(MAT_CLOTH, v3(0.74f, 0.69f, 0.57f), 0.85f, 0.03f, 0, 0.3f, MF_CLOTH);
  matSet(MAT_NAPKIN, v3(0.72f, 0.65f, 0.50f), 0.85f, 0.03f, 0, 0.3f, MF_CLOTH);
  matSet(MAT_PORCELAIN, v3(0.80f, 0.80f, 0.77f), 0.10f, 0.06f, 0);
  matSet(MAT_CARPET, v3(0.32f, 0.035f, 0.05f), 0.9f, 0.02f, 0, 0.4f, MF_CLOTH);
  matSet(MAT_PARQUET, v3(0.14f, 0.075f, 0.04f), 0.22f, 0.05f, 0);
  matSet(MAT_CEILING, v3(0.016f, 0.026f, 0.095f), 0.12f, 0.08f, 0);
  matSet(MAT_GLASS, v3(0, 0, 0), 0.03f, 0.04f, 0, 0, MF_GLASS | MF_DOUBLE);
  matSet(MAT_WINDOW, v3(0, 0, 0), 0.02f, 0.04f, 0, 0, MF_PORTAL | MF_DOUBLE);
  matSet(MAT_STAINED, v3(0.10f, 0.12f, 0.12f), 0.05f, 0.04f, 0, 0, MF_STAINED);
  matSet(MAT_LAMPSHADE, v3(0.60f, 0.35f, 0.12f), 0.2f, 0.04f, 0, 0, MF_EMISSIVE | MF_DOUBLE);
  matSet(MAT_SILVER, v3(0.70f, 0.70f, 0.72f), 0.22f, 0.95f, 1.0f);
  matSet(MAT_PAPER, v3(0.72f, 0.67f, 0.56f), 0.8f, 0.03f, 0, 0, MF_DOUBLE);
  matSet(MAT_FLAME, v3(0, 0, 0), 0.5f, 0, 0, 0, MF_EMISSIVE | MF_DOUBLE);
  matSet(MAT_TEA, v3(0.16f, 0.05f, 0.012f), 0.02f, 0.03f, 0);
  matSet(MAT_WALL, v3(0.050f, 0.130f, 0.090f), 0.55f, 0.04f, 0, 0.6f, MF_CLOTH);
  matSet(MAT_LEATHER, v3(0.14f, 0.06f, 0.03f), 0.45f, 0.05f, 0);
  matSet(MAT_MIRROR, v3(0.02f, 0.02f, 0.02f), 0.01f, 0.9f, 1.0f, 0, MF_MIRROR);
  matSet(MAT_CHESS_L, v3(0.55f, 0.43f, 0.28f), 0.3f, 0.05f, 0);
  matSet(MAT_CHESS_D, v3(0.05f, 0.025f, 0.014f), 0.3f, 0.05f, 0);
  matSet(MAT_WAX, v3(0.82f, 0.74f, 0.55f), 0.45f, 0.04f, 0, 0, MF_CLOTH);
  matSet(MAT_WINE, v3(0.10f, 0.0f, 0.012f), 0.02f, 0.04f, 0);
  matSet(MAT_BULB, v3(0.9f, 0.8f, 0.6f), 0.2f, 0.04f, 0, 0, MF_EMISSIVE);
  matSet(MAT_BOOK, v3(0.10f, 0.025f, 0.02f), 0.5f, 0.05f, 0);
  matSet(MAT_LEAF, v3(0.025f, 0.075f, 0.03f), 0.6f, 0.04f, 0, 0, MF_DOUBLE);
  matSet(MAT_BERRY, v3(0.5f, 0.02f, 0.02f), 0.25f, 0.05f, 0);
  matSet(MAT_BLACK, v3(0.02f, 0.02f, 0.02f), 0.6f, 0.03f, 0);
  matSet(MAT_BOARD, v3(0.40f, 0.30f, 0.20f), 0.35f, 0.05f, 0);
  matSet(MAT_LETTER, v3(0.72f, 0.67f, 0.56f), 0.8f, 0.03f, 0, 0, MF_DOUBLE);
  matSet(MAT_WATCH, v3(0.7f, 0.7f, 0.65f), 0.3f, 0.05f, 0);
  matSet(MAT_SEAL, v3(0.35f, 0.025f, 0.03f), 0.25f, 0.06f, 0);
  matSet(MAT_INK, v3(0.01f, 0.01f, 0.015f), 0.05f, 0.04f, 0);
  matSet(MAT_UNIFORM, v3(0.035f, 0.045f, 0.095f), 0.8f, 0.03f, 0, 0.5f, MF_CLOTH);
  matSet(MAT_PLAN, v3(0.52f, 0.47f, 0.34f), 0.7f, 0.03f, 0);
  matSet(MAT_RED, v3(0.40f, 0.018f, 0.018f), 0.2f, 0.06f, 0);
  matSet(MAT_GREENSHADE, v3(0.10f, 0.35f, 0.15f), 0.2f, 0.04f, 0, 0, MF_EMISSIVE | MF_DOUBLE);
  matSet(MAT_IRON, v3(0.06f, 0.06f, 0.065f), 0.42f, 0.5f, 0.85f);
#ifdef SCENE_W24
  matSet(MAT_VELVET, v3(0.150f, 0.018f, 0.026f), 0.75f, 0.03f, 0, 1.0f, MF_CLOTH);
  matSet(MAT_CURTAIN, v3(0.105f, 0.013f, 0.020f), 0.8f, 0.03f, 0, 1.0f, MF_CLOTH | MF_DOUBLE);
  matSet(MAT_WALL, v3(0.085f, 0.034f, 0.030f), 0.55f, 0.04f, 0, 0.6f, MF_CLOTH);
#endif
  g_mat[MAT_LAMPSHADE].emit = 1; g_mat[MAT_LAMPSHADE].emitCol = v3(1.0f, 0.55f, 0.20f);
  g_mat[MAT_BULB].emit = 1; g_mat[MAT_BULB].emitCol = v3(1.0f, 0.78f, 0.45f);
  matSet(MAT_PULTLAMP, v3(0.03f, 0.10f, 0.045f), 0.12f, 0.05f, 0, 0, MF_EMISSIVE);
  g_mat[MAT_PULTLAMP].emit = 0; g_mat[MAT_PULTLAMP].emitCol = v3(0.12f, 0.95f, 0.30f);
  matSet(MAT_SNOW, v3(0.62f, 0.68f, 0.80f), 0.85f, 0.04f, 0, 0.25f);                  // Schnee, der durchs Fenster hereingeweht ist (Ausgang)
  matSet(MAT_DAYLIGHT, v3(0, 0, 0), 1.0f, 0, 0, 0, MF_EMISSIVE);                     // Licht hinter der Tür im Ausgang (Aufgabe 2)
  g_mat[MAT_DAYLIGHT].emit = 1; g_mat[MAT_DAYLIGHT].emitCol = v3(9.0f, 8.8f, 8.2f);
  g_mat[MAT_GREENSHADE].emit = 1; g_mat[MAT_GREENSHADE].emitCol = v3(0.10f, 0.70f, 0.24f);
  g_mat[MAT_FLAME].emit = 1; g_mat[MAT_FLAME].emitCol = v3(1.0f, 0.60f, 0.22f);
}
