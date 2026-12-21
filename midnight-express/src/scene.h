// Scene assembly
#pragma once
#include "scene_props.h"
#ifdef SCENE_W24
#include "scene_w24.h"
#ifdef SCENE_AUSGANG
#include "scene_ausgang.h"
#endif
#else

static V3 g_walkMin, g_walkMax;

static void buildScene() {
  sceneInit(); g_steam.init(64);
  Bld B;
  buildShell(B);
  int tid = 0;
  for (int s = -1; s <= 1; s += 2) for (int bay = 0; bay < NBAY; bay++, tid++) buildBay(B, s, bay, tid);
  Rng r(4242);
  for (int s = -1; s <= 1; s += 2) {
    B.xf = sideFrame(s, 0); buildRack(B, r);
    for (int bay = 0; bay < NBAY; bay++) { B.xf = sideFrame(s, bayZ(bay)); buildCurtains(B, 0.0f, r); }
  }
  B.xf = m4id();
  for (int i = 0; i < 5; i++) buildPendant(B, -4.8f + 2.4f * i, i, r);
  for (int i = 0; i < 12; i++) buildDownlight(B, -6.6f + 1.2f * i, i);
  int sid = 0;
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i <= NBAY; i++) {
    f32 zb = (i == 0 ? -ZEND + 0.45f : (i == NBAY ? ZEND - 0.45f : bayZ(0) - PITCH * 0.5f + PITCH * i));
    if (i == 0 || i == NBAY) { if (s > 0) continue; }
    buildSconce(B, s, zb, 1.50f, sid++);
  }
  // cool sky-light through each window (area lights) and warm glow from the stained-glass doors
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) {
    Light l; mzero(&l, sizeof l); l.type = LT_WINDOW; l.group = 2; l.pos = v3(s * (HW + WIN_X), (WIN_Y0 + WIN_Y1) * 0.5f, bayZ(i));
    l.dir = v3(-(f32)s, 0, 0); l.ax = v3(0, 0, WIN_HW); l.ay = v3(0, (WIN_Y1 - WIN_Y0) * 0.5f, 0); l.color = v3(0.45f, 0.62f, 1.0f); l.intensity = 0.35f; l.id = -1; l.owner = -1;
    S.lights.push(l);
  }
  for (int e = -1; e <= 1; e += 2) {
    Light l; mzero(&l, sizeof l); l.type = LT_DOOR; l.group = 0; l.pos = v3(0, 1.65f, e * (ZEND - 0.03f));
    l.dir = v3(0, 0, -(f32)e); l.ax = v3(0.26f, 0, 0); l.ay = v3(0, 0.40f, 0); l.color = v3(0.95f, 0.75f, 0.45f); l.intensity = 0.22f; l.id = -1; l.owner = -1;
    S.lights.push(l);
  }
  g_walkMin = v3(-HW + 0.25f, 0, -ZEND + 0.5f); g_walkMax = v3(HW - 0.25f, 0, ZEND - 0.5f);
}
#endif
