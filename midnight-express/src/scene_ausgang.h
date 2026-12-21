// Ausgang: der zerstörte Wagen 24 nach dem Entgleisen (Detective Joseph, Finale). Gleiche Hülle wie das Schaffnerabteil,
// aber ohne Rätsel: Notlicht, Scherben, Schnee – und ein Gang zur Tür am hinteren Ende (z = -ZEND), die sich ins Licht öffnet.
// Spieler startet am Pult (z = +AUSG_START_Z) und blickt zur Tür. Siehe docs/superpowers/specs/2026-12-21-3d-ausgang-design.md
#pragma once
#include "scene_w24.h"

#define AUSG_START_Z 3.35f      // Startposition am Pult (Blick nach -z)
#define AUSG_WALK_X 0.75f       // halbe Breite der Gehbahn
#define AUSG_DOOR_Z (-ZEND)

static void buildScene() {
  sceneInit(); g_steam.init(64); g_ncols = 0; g_ninter = 0;
  Bld B; Rng r(2425);
  buildShellW24(B);
  for (int s = -1; s <= 1; s += 2) {
    B.xf = sideFrame(s, 0); buildRack(B, r);
    for (int bay = 0; bay < NBAY; bay++) { B.xf = sideFrame(s, bayZ(bay)); buildCurtains(B, 0.0f, r); }
  }
  B.xf = m4id();
  for (int i = 0; i < NBAY; i++) buildPendant(B, bayZ(i), i, r);
  for (int i = 0; i < 8; i++) buildDownlight(B, -3.85f + 1.1f * i, i);
  // kühles Fensterlicht (Schnee, Nacht); die Tür am Ende bekommt später ihr eigenes Licht (Aufgabe 2)
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) {
    Light l; mzero(&l, sizeof l); l.type = LT_WINDOW; l.group = 2; l.pos = v3(s * (HW + WIN_X), (WIN_Y0 + WIN_Y1) * 0.5f, bayZ(i));
    l.dir = v3(-(f32)s, 0, 0); l.ax = v3(0, 0, WIN_HW); l.ay = v3(0, (WIN_Y1 - WIN_Y0) * 0.5f, 0); l.color = v3(0.45f, 0.62f, 1.0f); l.intensity = 0.35f; l.id = -1; l.owner = -1;
    S.lights.push(l);
  }
  g_walkMin = v3(-AUSG_WALK_X, 0, AUSG_DOOR_Z + 0.35f); g_walkMax = v3(AUSG_WALK_X, 0, AUSG_START_Z + 0.2f);
}
