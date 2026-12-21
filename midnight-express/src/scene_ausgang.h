// Ausgang: der zerstörte Wagen 24 nach dem Entgleisen (Detective Joseph, Finale). Gleiche Hülle wie das Schaffnerabteil,
// aber ohne Rätsel: Notlicht, Scherben, Schnee – und ein Gang zur Tür am hinteren Ende (z = -ZEND), die sich ins Licht öffnet.
// Spieler startet am Pult (z = +AUSG_START_Z) und blickt zur Tür. Siehe docs/superpowers/specs/2026-12-21-3d-ausgang-design.md
#pragma once
#include "scene_w24.h"
#include "scene_ausgang_props.h"
#include "tunnel_fire.h"         // Lage der Feuer (für das Fensterlicht)

#define AUSG_START_Z 3.35f      // Startposition am Pult (Blick nach -z)
#define AUSG_WALK_X 0.75f       // halbe Breite der Gehbahn
#define AUSG_DOOR_Z (-ZEND)

enum { HIDE_LIGHT = 4 };                // Licht hinter der Tür: unsichtbar, solange die Tür zu ist

// Tür am hinteren Ende (z = -ZEND): zwei Flügel, die in der Angel (außen) nach hinten aufschwingen (AN_DOOR), dahinter helles Licht
static void ausgDoor(Bld& B) {
  const f32 dw = 0.62f, dh = 2.12f, z = AUSG_DOOR_Z; const f32 nz = 1.0f; V3 n = v3(0, 0, 1);
  for (int l = -1; l <= 1; l += 2) {
    f32 cx = l * dw * 0.5f; V3 hinge = v3(l * dw, 0, z); f32 amp = -l * 1.45f;
    auto part = [&](int mat, u8 flags) { B.mat = mat; i32 o = B.begin(AN_DOOR, flags); S.obj[o].pivot = hinge; S.obj[o].amp = amp; };
    part(MAT_WOOD, 0);
    B.push(); B.T(cx, 0.45f, z + nz * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.45f, 0.022f), 0.01f, 2, 0.15f); B.pop();
    B.push(); B.T(cx, 1.2f, z + nz * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.02f, 0.022f), 0.008f, 1, 0.3f); B.pop();
    B.push(); B.T(cx, dh - 0.03f, z + nz * 0.02f); B.rbox(v3(dw * 0.5f - 0.005f, 0.03f, 0.022f), 0.008f, 1, 0.3f); B.pop();
    for (int sd = -1; sd <= 1; sd += 2) { B.push(); B.T(cx + sd * (dw * 0.5f - 0.035f), 1.65f, z + nz * 0.02f); B.rbox(v3(0.03f, 0.45f, 0.022f), 0.008f, 1, 0.3f); B.pop(); }
    B.end();
    part(MAT_STAINED, OF_NOSHADOW);
    B.plane(v3(cx - (dw * 0.5f - 0.065f), 1.22f, z + nz * 0.024f), v3(dw - 0.13f, 0, 0), v3(0, dh - 1.22f - 0.06f, 0), 6, 8, n);
    B.end();
    part(MAT_BRASS, 0);
    B.push(); B.T(cx - l * (dw * 0.5f - 0.06f), 1.0f, z + nz * 0.05f); B.rod(v3(0, -0.07f, 0), v3(0, 0.07f, 0), 0.008f, 8); B.pop();
    B.push(); B.T(cx, 0.11f, z + nz * 0.046f); B.rbox(v3(dw * 0.5f - 0.01f, 0.1f, 0.003f), 0.002f, 1, 0.5f); B.pop();
    B.end();
  }
  // das Licht draußen: eine helle Fläche hinter der Öffnung (erscheint, sobald die Tür aufgeht)
  B.mat = MAT_DAYLIGHT; beginT(B, AN_HIDE, OF_NOSHADOW, HIDE_LIGHT);
  B.plane(v3(-1.3f, 0.0f, z - 0.8f), v3(2.6f, 0, 0), v3(0, 2.8f, 0), 2, 2, n);
  B.end();
}

static void buildScene() {
  sceneInit(); g_steam.init(64); g_ncols = 0; g_ninter = 0;
  Bld B; Rng r(2425);
  buildFloor(B); buildBaseboards(B); buildCeiling(B); buildWainscot(B); buildWalls(B);
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) buildWindow(B, s, bayZ(i));
  buildEndWall(B, -1, false);             // Wand und Rahmen; die Flügel bauen wir selbst, damit sie sich bewegen
  buildEndWallSolid(B, 1);
  ausgDoor(B);
  for (int s = -1; s <= 1; s += 2) {
    B.xf = sideFrame(s, 0); buildRack(B, r);
    for (int bay = 0; bay < NBAY; bay++) { B.xf = sideFrame(s, bayZ(bay)); buildCurtains(B, 0.0f, r); }
  }
  B.xf = m4id();
  for (int i = 0; i < NBAY; i++) {
    if (i == 2) { B.xf = m4trans(v3(0, APEX, bayZ(i))) * m4rotZ(0.5f) * m4trans(v3(0, -APEX, -bayZ(i))); buildPendant(B, bayZ(i), i, r); B.xf = m4id(); }   // eine Lampe hängt schief
    else buildPendant(B, bayZ(i), i, r);
  }
  for (int i = 0; i < 8; i++) buildDownlight(B, -3.85f + 1.1f * i, i);
  // Notbeleuchtung: die warmen Lampen schwach und rötlich, dazu rote Notlichter an der Decke
  for (u32 i = 0; i < S.lights.n; i++) { S.lights[i].intensity *= 0.30f; S.lights[i].color = S.lights[i].color * v3(1.0f, 0.62f, 0.42f); }
  addLight(LT_POINT, v3(0, APEX - 0.25f, 2.4f), v3(0, -1, 0), v3(1.0f, 0.10f, 0.05f), 0.28f, 0.05f, 0, 410);
  addLight(LT_POINT, v3(0, APEX - 0.25f, -0.9f), v3(0, -1, 0), v3(1.0f, 0.10f, 0.05f), 0.24f, 0.05f, 0, 411);
  addLight(LT_POINT, v3(0, APEX - 0.25f, -3.5f), v3(0, -1, 0), v3(1.0f, 0.14f, 0.06f), 0.30f, 0.05f, 0, 412);
  // das Wrack
  ausgChair(B, -1.15f, 3.0f, 0.4f);
  ausgSuitcase(B, 1.2f, 2.2f, 0.5f, 0.28f);
  ausgSuitcase(B, -1.2f, -2.2f, -0.3f, -0.22f);
  ausgFallenLamp(B, 1.12f, 0.1f, 0);
  ausgRubble(B, r, -1, -0.9f, 1.0f);
  ausgRubble(B, r, 1, -3.3f, 1.15f);
  ausgKeepsakes(B);
  ausgPapers(B, r, 16);
  ausgShards(B, r, 46);
  ausgCable(B, 0.35f, 1.3f, 0.07f); ausgCable(B, -0.25f, -2.6f, 0.06f);
  // Fensterlicht: Feuerschein vom Tunnel draußen (warm, flackert zur Laufzeit über die Gruppe C); je Fenster nach Abstand zu den Flammen
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) {
    f32 z = bayZ(i), glow = 0.05f;
    for (int k = 0; k < TN_NFIRE; k++) { const TunnelFire& F = g_tfire[k]; f32 dz = (z - F.z) / 2.1f; glow += F.pw * (F.x * s > 0 ? 1.0f : 0.20f) / (1.0f + dz * dz); }
    Light l; mzero(&l, sizeof l); l.type = LT_WINDOW; l.group = 2; l.pos = v3(s * (HW + WIN_X), (WIN_Y0 + WIN_Y1) * 0.5f, z);
    l.dir = v3(-(f32)s, 0, 0); l.ax = v3(0, 0, WIN_HW); l.ay = v3(0, (WIN_Y1 - WIN_Y0) * 0.5f, 0); l.color = v3(1.0f, 0.43f, 0.14f); l.intensity = 0.52f * glow; l.id = -1; l.owner = -1;
    S.lights.push(l);
  }
  { Light l; mzero(&l, sizeof l); l.type = LT_DOOR; l.group = 0; l.pos = v3(0, 1.65f, AUSG_DOOR_Z + 0.03f);
    l.dir = v3(0, 0, 1); l.ax = v3(0.26f, 0, 0); l.ay = v3(0, 0.40f, 0); l.color = v3(1.0f, 0.93f, 0.80f); l.intensity = 0.45f; l.id = -1; l.owner = -1;
    S.lights.push(l); }
  for (u32 i = 0; i < S.obj.n; i++) if (S.obj[i].anim == AN_SWAY) S.obj[i].amp *= 0.3f;     // der Zug steht: nur noch ein Nachschwingen
  g_walkMin = v3(-AUSG_WALK_X, 0, AUSG_DOOR_Z + 0.35f); g_walkMax = v3(AUSG_WALK_X, 0, AUSG_START_Z + 0.2f);
}
