// Wagen 24: the conductor's compartment (Detective Joseph, Christmas Eve). Same shell and engine as the dining car,
// furnished as the control room: announcement console with 23 toggle switches, red lever with its seal, wardrobe with
// uniform and cap, the conductor's desk with the green lamp, a track plan and a board of keys.
//   local frames:  sideFrame(s, z): x = distance from the side wall, y up, z along the car
//                  end wall (z = +ZEND): x = viewer's right, y up, z = out of the wall
#pragma once
#include "scene_props.h"

static V3 g_walkMin, g_walkMax;
static V3 g_leverPos;                    // world position of the red lever grip (interaction point for the page)

// things the player can use (the page decides what happens): id, centre, aim radius. Ids are shared with web24/index.html.
enum { IN_SW0 = 0 /* 1..23 = the toggle switches */, IN_BUTTON = 30, IN_MIC = 31, IN_COAT = 32, IN_PUNCH = 33, IN_LEVER = 34, IN_BOOK = 35, IN_KEYS = 36, IN_PLAN = 37, IN_DOOR = 38, IN_HORN = 39 };
struct Inter { V3 p; f32 r; int id; };
static Inter g_inter[64]; static int g_ninter = 0;
static void addInter(int id, V3 p, f32 r) { if (g_ninter < 64) { g_inter[g_ninter].p = p; g_inter[g_ninter].r = r; g_inter[g_ninter].id = id; g_ninter++; } }
static i32 beginT(Bld& B, u8 anim, u8 flags, u16 tag) { i32 o = B.begin(anim, flags); S.obj[o].tag = tag; return o; }
enum { HIDE_CAP = 1, HIDE_PUNCH = 2, HIDE_SEAL = 3 };

static M4 endFrameZ(f32 xo) {            // frame on the +z end wall at lateral offset xo: local x -> world -z (into the room)
  M4 m = m4id(); m.m[0] = 0; m.m[1] = 0; m.m[2] = 1; m.m[3] = xo; m.m[8] = -1; m.m[9] = 0; m.m[10] = 0; m.m[11] = ZEND; return m;
}

static void buildEndWallSolid(Bld& B, int e) {
  f32 z = e * ZEND; V3 n = v3(0, 0, -(f32)e);
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.plane(v3(-HW, 0, z), v3(2 * HW, 0, 0), v3(0, 0.90f, 0), 12, 6, n);
  B.end();
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.push(); B.T(0, 0.90f, z + n.z * 0.02f); B.rbox(v3(HW, 0.025f, 0.02f), 0.01f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_WALL; B.begin(AN_NONE, 0);
  B.surf(12, 14, false, [&](f32 u, f32 v, V3& p, V2& uv) {
    f32 x = lerp(-HW, HW, u); f32 y = lerp(0.90f, archY(x), v); p = v3(x, y, z); uv = v2(x, y);
  }, (e > 0 ? -1.0f : 1.0f));
  B.end();
}

// ------------------------------------------------------------------------------------------------ the announcement console
static void w24Pult(Bld& B, Rng& r) {
  B.xf = m4trans(v3(0, 0, ZEND)) * m4rotY(PI_F);
  // cabinet and ledge
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0, 0.45f, 0.27f); B.rbox(v3(0.95f, 0.45f, 0.27f), 0.02f, 2, 0.3f); B.pop();
  B.push(); B.T(0, 0.915f, 0.30f); B.rbox(v3(0.98f, 0.016f, 0.30f), 0.01f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(e * 0.47f, 0.45f, 0.545f); B.rbox(v3(0.41f, 0.33f, 0.012f), 0.01f, 2, 0.2f); B.pop(); }
  // the panel itself
  B.push(); B.T(0, 1.525f, 0.045f); B.rbox(v3(0.97f, 0.585f, 0.04f), 0.012f, 2, 0.3f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  for (int e = -1; e <= 1; e += 2) {
    B.push(); B.T(e * 0.975f, 1.525f, 0.09f); B.rbox(v3(0.014f, 0.59f, 0.014f), 0.006f, 1, 0.4f); B.pop();
    B.push(); B.T(0, 1.525f + e * 0.585f, 0.09f); B.rbox(v3(0.99f, 0.014f, 0.014f), 0.006f, 1, 0.4f); B.pop();
    for (int k = -1; k <= 1; k += 2) { B.push(); B.T(e * 0.975f, 1.525f + k * 0.585f, 0.108f); B.sphere(0.014f, 8, 5); B.pop(); }
    B.push(); B.T(e * 0.47f, 0.45f, 0.565f); B.sphere(0.018f, 8, 5); B.pop();
  }
  B.end();
  // 23 toggle switches: 8 + 8 + 7
  const f32 rows[3] = {1.88f, 1.66f, 1.44f}; const int cols[3] = {8, 8, 7};
  f32 tx[24], ty[24]; int dirs[24]; int n = 0;
  for (int rw = 0; rw < 3; rw++) for (int c = 0; c < cols[rw]; c++) { tx[n] = (cols[rw] == 8 ? -0.77f : -0.66f) + 0.22f * c; ty[n] = rows[rw]; dirs[n] = r.chance(0.4f) ? -1 : 1; n++; }
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < n; i++) {
    B.push(); B.T(tx[i], ty[i], 0.085f); B.RX(PI_F * 0.5f); B.cyl(0.034f, 0, 0.013f, 14, true); B.pop();
    B.push(); B.T(tx[i], ty[i], 0.098f); B.RX(PI_F * 0.5f); B.cyl(0.019f, 0, 0.026f, 10, true); B.pop();
    B.push(); B.T(tx[i], ty[i] + 0.105f, 0.090f); B.RX(PI_F * 0.5f); B.cyl(0.021f, 0, 0.008f, 12, true); B.pop();       // lamp bezel
  }
  B.end();
  for (int i = 0; i < n; i++) {                                // the lever of each switch is its own object (page toggles it)
    i32 o = beginT(B, AN_SWITCH, OF_SMALL, (u16)(i + 1));
    V3 a = v3(tx[i], ty[i], 0.12f), b = v3(tx[i], ty[i] + 0.055f, 0.165f);
    B.rod(a, b, 0.0055f, 6, true);
    B.push(); B.T(b.x, b.y, b.z); B.sphere(0.0125f, 8, 6); B.pop();
    B.end();
    V3 pv = B.P(a), up = B.P(b), dn = B.P(v3(tx[i], ty[i] - 0.055f, 0.165f));
    f32 am = fatan2(dn.z - pv.z, dn.y - pv.y) - fatan2(up.z - pv.z, up.y - pv.y); if (am > PI_F) am -= 2 * PI_F; if (am < -PI_F) am += 2 * PI_F;
    S.obj[o].pivot = pv; S.obj[o].amp = am;
    addInter(i + 1, B.P(v3(tx[i], ty[i] + 0.01f, 0.15f)), 0.095f);
  }
  B.mat = MAT_PULTLAMP;                                        // little green lamp above every switch (lights up after the right call)
  for (int i = 0; i < n; i++) {
    beginT(B, AN_NONE, OF_SMALL, (u16)(i + 1));
    B.push(); B.T(tx[i], ty[i] + 0.105f, 0.092f); B.sphere(0.0155f, 10, 6); B.pop();
    B.end();
  }
  B.mat = MAT_WAX; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < n; i++) { B.push(); B.T(tx[i], ty[i] - 0.088f, 0.092f); B.rbox(v3(0.056f, 0.014f, 0.004f), 0.002f, 1, 0.3f); B.pop(); }
  B.end();
  // the big red button
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  { f32 rr[] = {0.088f, 0.088f, 0.074f, 0.070f}; f32 yy[] = {0.0f, 0.014f, 0.026f, 0.020f};
    B.push(); B.T(-0.32f, 1.115f, 0.085f); B.RX(PI_F * 0.5f); B.lathe(rr, yy, 0, 4, 28); B.pop(); }
  B.end();
  B.mat = MAT_RED; B.begin(AN_NONE, 0);
  { f32 rr[] = {0.062f, 0.064f, 0.056f, 0.040f, 0.0f}; f32 yy[] = {0.020f, 0.032f, 0.050f, 0.062f, 0.066f};
    B.push(); B.T(-0.32f, 1.115f, 0.085f); B.RX(PI_F * 0.5f); B.lathe(rr, yy, 0, 5, 28); B.pop(); }
  B.end();
  // microphone on the ledge
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  { f32 rr[] = {0.075f, 0.075f, 0.060f, 0.030f, 0.016f}; f32 yy[] = {0.931f, 0.943f, 0.952f, 0.968f, 0.99f};
    B.push(); B.T(0.30f, 0, 0.40f); B.lathe(rr, yy, 0, 5, 22); B.pop(); }
  B.end();
  B.mat = MAT_SILVER; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.30f, 0, 0.40f); B.rod(v3(0, 0.98f, 0), v3(0, 1.17f, 0), 0.010f, 8, true); B.pop();
  B.push(); B.T(0.30f, 1.245f, 0.40f); B.sphere(0.040f, 16, 10, 1.45f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int k = 0; k < 4; k++) { B.push(); B.T(0.30f, 1.20f + 0.026f * k, 0.40f); B.cyl(0.0405f - 0.0035f * (k == 0 || k == 3 ? 1 : 0), 0, 0.005f, 16, true); B.pop(); }
  B.end();
  // horn speaker above the panel
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_DOUBLE);
  { f32 rr[] = {0.040f, 0.034f, 0.032f, 0.040f, 0.062f, 0.098f, 0.150f, 0.205f}; f32 yy[] = {0.0f, 0.04f, 0.08f, 0.14f, 0.21f, 0.28f, 0.35f, 0.40f};
    B.push(); B.T(0, 2.45f, 0.17f); B.RX(PI_F * 0.5f); B.lathe(rr, yy, 0, 8, 28); B.pop(); }
  B.push(); B.T(0, 2.45f, 0.06f); B.RX(PI_F * 0.5f); B.cyl(0.075f, 0, 0.12f, 20, true); B.pop();
  B.end();
  B.mat = MAT_IRON; B.begin(AN_NONE, 0);
  B.push(); B.T(0, 2.43f, 0.07f); B.rbox(v3(0.02f, 0.14f, 0.02f), 0.006f, 1, 0.4f); B.pop();
  B.end();
  addInter(IN_BUTTON, B.P(v3(-0.32f, 1.115f, 0.12f)), 0.11f);
  addInter(IN_MIC, B.P(v3(0.30f, 1.20f, 0.40f)), 0.14f);
  addInter(IN_HORN, B.P(v3(0.0f, 2.50f, 0.25f)), 0.26f);
  // Mira's signal paddle leaning against the console
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_SMALL);
  B.rod(v3(0.80f, 0.93f, 0.46f), v3(0.74f, 1.43f, 0.20f), 0.012f, 8, true);
  B.end();
  B.mat = MAT_RED; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.72f, 1.555f, 0.175f); B.RX(PI_F * 0.5f - 0.25f); B.cyl(0.105f, 0, 0.008f, 28, true); B.pop();
  B.end();
  B.mat = MAT_PORCELAIN; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.72f, 1.555f, 0.175f); B.RX(PI_F * 0.5f - 0.25f); B.T(0, 0.0005f, 0); B.cyl(0.058f, 0, 0.0095f, 24, true); B.pop();
  B.end();
  addCol(-0.98f, ZEND - 0.62f, 0.98f, ZEND);
  // wall lamps either side of the console
  B.xf = m4id();
  buildSconceF(B, endFrameZ(-1.22f), 1.50f, 20, 0.85f); buildSconceF(B, endFrameZ(1.22f), 1.50f, 21, 0.85f);
}

// ------------------------------------------------------------------------------------------------ props
static void propPunch(Bld& B, f32 lx, f32 lz, f32 ang) {   // the conductor's ticket punch / seal pliers
  B.push(); B.T(lx, TABLE_Y + 0.012f, lz); B.RY(ang);
  B.mat = MAT_IRON; beginT(B, AN_HIDE, OF_SMALL | OF_MOON_OCC, HIDE_PUNCH);
  B.rod(v3(-0.085f, 0, -0.030f), v3(0.050f, 0, 0.004f), 0.0055f, 6, true);
  B.rod(v3(-0.085f, 0, 0.030f), v3(0.050f, 0, -0.004f), 0.0055f, 6, true);
  B.push(); B.T(0.075f, 0, 0); B.rbox(v3(0.024f, 0.006f, 0.011f), 0.003f, 1, 0.5f); B.pop();
  B.end();
  B.mat = MAT_RED; beginT(B, AN_HIDE, OF_SMALL, HIDE_PUNCH);
  B.rod(v3(-0.14f, 0, -0.045f), v3(-0.085f, 0, -0.030f), 0.0085f, 8, true);
  B.rod(v3(-0.14f, 0, 0.045f), v3(-0.085f, 0, 0.030f), 0.0085f, 8, true);
  B.end();
  B.mat = MAT_BRASS; beginT(B, AN_HIDE, OF_SMALL, HIDE_PUNCH);
  B.push(); B.T(0.0f, 0.007f, 0); B.sphere(0.0075f, 8, 5); B.pop();
  B.end();
  B.pop();
}

static void propPlush(Bld& B, f32 lx, f32 lz, f32 ang) {  // Hoppel, the plush rabbit
  B.push(); B.T(lx, TABLE_Y, lz); B.RY(ang);
  B.mat = MAT_CLOTH; B.begin(AN_NONE, OF_SMALL | OF_MOON_OCC);
  B.push(); B.T(0, 0.062f, 0); B.sphere(0.058f, 14, 9, 1.15f); B.pop();
  B.push(); B.T(0.012f, 0.150f, 0.0f); B.sphere(0.044f, 14, 9); B.pop();
  B.push(); B.T(0.0f, 0.225f, -0.020f); B.RX(-0.18f); B.sphere(0.013f, 8, 6, 5.0f); B.pop();
  B.push(); B.T(0.0f, 0.225f, 0.024f); B.RX(0.22f); B.sphere(0.013f, 8, 6, 4.8f); B.pop();
  B.push(); B.T(-0.050f, 0.032f, -0.032f); B.sphere(0.024f, 8, 6, 0.8f); B.pop();
  B.push(); B.T(-0.050f, 0.032f, 0.032f); B.sphere(0.024f, 8, 6, 0.8f); B.pop();
  B.push(); B.T(-0.060f, 0.075f, 0); B.sphere(0.017f, 8, 6); B.pop();
  B.end();
  B.mat = MAT_BLACK; B.begin(AN_NONE, OF_SMALL);
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.045f, 0.160f, e * 0.020f); B.sphere(0.0055f, 6, 4); B.pop(); }
  B.end();
  B.mat = MAT_BERRY; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.054f, 0.148f, 0); B.sphere(0.0065f, 6, 4); B.pop();
  B.end();
  B.pop();
}

static void w24GreenLamp(Bld& B, f32 lx, f32 lz, int id) {
  f32 y0 = TABLE_Y;
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 rr[] = {0.075f, 0.075f, 0.064f, 0.030f, 0.018f, 0.015f, 0.016f}; f32 yy[] = {0.0f, 0.010f, 0.022f, 0.050f, 0.10f, 0.20f, 0.26f};
  B.push(); B.T(lx, y0, lz); B.lathe(rr, yy, 0, 7, 22); B.pop(); B.end();
  B.mat = MAT_GREENSHADE; B.begin(AN_NONE, OF_DOUBLE | OF_NOSHADOW);
  f32 sr[] = {0.150f, 0.140f, 0.118f, 0.088f, 0.050f, 0.030f}; f32 sy[] = {0.215f, 0.230f, 0.262f, 0.300f, 0.335f, 0.350f};
  B.push(); B.T(lx, y0, lz); B.lathe(sr, sy, 0, 6, 28); B.pop(); B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  f32 br[] = {0.152f, 0.152f, 0.146f}; f32 by[] = {0.208f, 0.218f, 0.222f};
  B.push(); B.T(lx, y0, lz); B.lathe(br, by, 0, 3, 28); B.pop();
  f32 tr[] = {0.034f, 0.034f, 0.020f, 0.0f}; f32 ty[] = {0.345f, 0.355f, 0.362f, 0.366f};
  B.push(); B.T(lx, y0, lz); B.lathe(tr, ty, 0, 4, 14); B.pop(); B.end();
  B.mat = MAT_BULB; B.begin(AN_NONE, OF_NOSHADOW);
  B.push(); B.T(lx, y0 + 0.265f, lz); B.sphere(0.026f, 10, 6, 1.25f); B.pop(); B.end();
  V3 wp = B.P(v3(lx, y0 + 0.27f, lz));
  addLight(LT_LAMP, wp, v3(0, -1, 0), v3(1.0f, 0.78f, 0.42f), 1.15f, 0.05f, 0, id);
}

// ------------------------------------------------------------------------------------------------ left wall: desk, key board, bin
static void w24Desk(Bld& B, Rng& r) {
  const f32 zc = -2.0f;
  B.xf = sideFrame(-1, zc);
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.36f, 0.745f, 0); B.rbox(v3(0.36f, 0.022f, 0.86f), 0.012f, 2, 0.25f); B.pop();
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.35f, 0.3615f, e * 0.62f); B.rbox(v3(0.33f, 0.3615f, 0.23f), 0.012f, 2, 0.3f); B.pop(); }
  B.push(); B.T(0.70f, 0.60f, 0); B.rbox(v3(0.012f, 0.12f, 0.40f), 0.006f, 1, 0.5f); B.pop();     // modesty rail between the pedestals
  B.end();
  B.mat = MAT_LEATHER; B.begin(AN_NONE, 0);
  B.push(); B.T(0.36f, 0.7665f, 0); B.rbox(v3(0.31f, 0.003f, 0.79f), 0.002f, 1, 0.5f); B.pop();
  B.end();
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, 0);
  for (int e = -1; e <= 1; e += 2) for (int k = 0; k < 3; k++) { B.push(); B.T(0.683f, 0.14f + 0.20f * k, e * 0.62f); B.rbox(v3(0.006f, 0.085f, 0.20f), 0.004f, 1, 0.3f); B.pop(); }
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  for (int e = -1; e <= 1; e += 2) for (int k = 0; k < 3; k++) { B.push(); B.T(0.70f, 0.14f + 0.20f * k, e * 0.62f); B.rod(v3(0, 0, -0.045f), v3(0, 0, 0.045f), 0.006f, 6, true); B.pop(); }
  // the drawer with the letter lock (four little brass wheels) in the upper right pedestal
  B.push(); B.T(0.696f, 0.54f, 0.62f); B.rbox(v3(0.004f, 0.026f, 0.075f), 0.002f, 1, 0.5f); B.pop();
  for (int k = 0; k < 4; k++) { B.push(); B.T(0.708f, 0.54f, 0.62f + (k - 1.5f) * 0.034f); B.RX(PI_F * 0.5f); B.cyl(0.015f, -0.012f, 0.012f, 10, true); B.pop(); }
  B.end();
  // things on the desk
  w24GreenLamp(B, 0.20f, -0.62f, 30);
  propBook(B, 0.40f, -0.20f, 0.25f);
  propInkwell(B, 0.26f, 0.16f);
  propPunch(B, 0.52f, 0.06f, 0.7f);
  addInter(IN_PUNCH, B.P(v3(0.52f, 0.80f, 0.06f)), 0.14f);
  addInter(IN_BOOK, B.P(v3(0.40f, 0.80f, -0.20f)), 0.16f);
  propLetter(B, 0.56f, -0.44f, 0.4f, true);
  propLetter(B, 0.62f, -0.30f, -0.3f, false);
  propPlush(B, 0.34f, 0.60f, -0.5f);
  addCol(-HW, zc - 0.88f, -HW + 0.74f, zc + 0.88f);
  // chair
  B.mat = MAT_LEATHER; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.98f, 0.47f, 0.02f); B.RY(0.12f); B.rbox(v3(0.22f, 0.028f, 0.22f), 0.02f, 2, 0.2f);
  B.push(); B.T(0.19f, 0.40f, 0); B.rbox(v3(0.025f, 0.12f, 0.20f), 0.02f, 2, 0.2f); B.pop();
  B.pop(); B.end();
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.98f, 0, 0.02f); B.RY(0.12f);
  for (int a = -1; a <= 1; a += 2) for (int b = -1; b <= 1; b += 2) B.rod(v3(a * 0.19f, 0.0f, b * 0.19f), v3(a * 0.19f, 0.445f, b * 0.19f), 0.016f, 8, true);
  for (int b = -1; b <= 1; b += 2) B.rod(v3(0.19f, 0.47f, b * 0.19f), v3(0.215f, 0.98f, b * 0.19f), 0.014f, 8, true);
  B.push(); B.T(0.205f, 0.90f, 0); B.rbox(v3(0.014f, 0.07f, 0.19f), 0.008f, 1, 0.3f); B.pop();
  B.push(); B.T(0.20f, 0.74f, 0); B.rbox(v3(0.010f, 0.025f, 0.19f), 0.006f, 1, 0.3f); B.pop();
  B.pop(); B.end();
  addCol(-HW + 0.75f, zc - 0.22f, -HW + 1.19f, zc + 0.22f);
}

static void w24KeyBoard(Bld& B, f32 zc, Rng& r) {
  B.xf = sideFrame(-1, zc);
  B.mat = MAT_WOOD; B.begin(AN_NONE, 0);
  B.push(); B.T(0.022f, 1.50f, 0); B.rbox(v3(0.022f, 0.29f, 0.37f), 0.01f, 2, 0.25f); B.pop();
  B.end();
  addInter(IN_KEYS, B.P(v3(0.06f, 1.50f, 0)), 0.36f);
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  B.push(); B.T(0.046f, 1.74f, 0); B.rbox(v3(0.004f, 0.022f, 0.18f), 0.002f, 1, 0.5f); B.pop();
  for (int row = 0; row < 2; row++) for (int c = 0; c < 7; c++) {
    f32 lz = -0.30f + 0.10f * c, y = 1.62f - 0.22f * row;
    B.rod(v3(0.044f, y, lz), v3(0.075f, y, lz), 0.0035f, 5, true);
    if ((c + row * 3) % 5 == 4) continue;                       // an empty hook
    f32 sw = 0.010f * fsin((f32)(c + row * 7) * 1.7f);
    B.push(); B.T(0.078f, y - 0.012f, lz); B.RZ(sw * 4);
    B.push(); B.RX(PI_F * 0.5f); B.cyl(0.0125f, -0.0025f, 0.0025f, 10, true); B.pop();
    B.rod(v3(0, -0.012f, 0), v3(0, -0.095f, 0), 0.0030f, 5, true);
    B.push(); B.T(0.0f, -0.092f, 0.0f); B.rbox(v3(0.003f, 0.0085f, 0.011f), 0.001f, 1, 0.5f); B.pop();
    B.pop();
  }
  B.end();
}

static void w24Bin() {
  Bld B; B.xf = m4id();
  B.mat = MAT_IRON; B.begin(AN_NONE, OF_MOON_OCC);
  f32 rr[] = {0.105f, 0.130f, 0.138f, 0.142f}; f32 yy[] = {0.0f, 0.12f, 0.24f, 0.285f};
  B.push(); B.T(-1.18f, 0, -0.96f); B.lathe(rr, yy, 0, 4, 18); B.pop(); B.end();
  B.mat = MAT_PAPER; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 4; i++) { B.push(); B.T(-1.18f + 0.05f * fsin(i * 2.1f), 0.30f + 0.01f * i, -0.96f + 0.05f * fcos(i * 2.1f)); B.sphere(0.045f, 8, 6); B.pop(); }
  B.end();
  addCol(-1.33f, -1.11f, -1.03f, -0.81f);
}

// ------------------------------------------------------------------------------------------------ right wall: wardrobe, track plan, points levers, the red lever
static void w24Wardrobe(Bld& B, f32 zc) {
  B.xf = sideFrame(1, zc);
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, 0);
  B.push(); B.T(0.025f, 1.78f, 0); B.rbox(v3(0.025f, 0.055f, 0.47f), 0.012f, 2, 0.25f); B.pop();
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int k = -1; k <= 1; k++) {
    V3 pp[4] = {v3(0.045f, 1.78f, k * 0.30f), v3(0.090f, 1.78f, k * 0.30f), v3(0.120f, 1.80f, k * 0.30f), v3(0.130f, 1.84f, k * 0.30f)}; f32 rd[4] = {0.006f, 0.006f, 0.0055f, 0.0055f};
    B.tube(pp, rd, 4, 6, true);
    B.push(); B.T(0.130f, 1.85f, k * 0.30f); B.sphere(0.009f, 6, 4); B.pop();
  }
  B.end();
  // the uniform coat on the middle hook
  B.mat = MAT_UNIFORM; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.145f, 1.38f, 0);
  B.rboxF(v3(0.048f, 0.43f, 0.22f), 0.030f, 2, 0.2f, 1.0f, [&](V3& p, V3& n) {
    f32 h = clamp_((p.y + 0.43f) / 0.86f, 0.f, 1.f);          // 0 hem .. 1 collar
    f32 w = lerp(1.16f, 0.82f, smoothstep(0.0f, 0.55f, h)); w = lerp(w, 1.04f, smoothstep(0.55f, 0.86f, h)); w = lerp(w, 0.55f, smoothstep(0.90f, 1.0f, h));
    p.z *= w;
  });
  B.pop();
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.152f, 1.405f, e * 0.262f); B.RX(e * 0.05f); B.rbox(v3(0.036f, 0.335f, 0.040f), 0.020f, 2, 0.2f); B.pop(); }
  B.push(); B.T(0.158f, 1.795f, 0); B.rbox(v3(0.050f, 0.030f, 0.105f), 0.018f, 2, 0.2f); B.pop();
  B.end();
  B.mat = MAT_GOLD; B.begin(AN_NONE, OF_SMALL);
  for (int c = 0; c < 2; c++) for (int k = 0; k < 4; k++) { B.push(); B.T(0.196f, 1.64f - 0.085f * k, (c ? 1 : -1) * 0.050f); B.sphere(0.0125f, 8, 6); B.pop(); }
  for (int e = -1; e <= 1; e += 2) for (int k = 0; k < 2; k++) { B.push(); B.T(0.152f, 1.10f + 0.035f * k, e * 0.262f); B.rbox(v3(0.0385f, 0.007f, 0.0435f), 0.002f, 1, 0.5f); B.pop(); }
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.178f, 1.755f, e * 0.185f); B.rbox(v3(0.012f, 0.004f, 0.045f), 0.002f, 1, 0.5f); B.pop(); }
  B.end();
  addInter(IN_COAT, B.P(v3(0.16f, 1.46f, -0.05f)), 0.58f);
  // the cap on the left hook, crown out
  B.push(); B.T(0.15f, 1.70f, -0.30f); B.RZ(-1.25f);
  B.mat = MAT_UNIFORM; beginT(B, AN_HIDE, OF_SMALL, HIDE_CAP);
  { f32 rr[] = {0.100f, 0.112f, 0.118f, 0.122f, 0.116f, 0.080f, 0.0f}; f32 yy[] = {0.0f, 0.020f, 0.050f, 0.085f, 0.112f, 0.122f, 0.124f}; B.lathe(rr, yy, 0, 7, 22); }
  B.end();
  B.mat = MAT_BLACK; beginT(B, AN_HIDE, OF_SMALL, HIDE_CAP);
  { f32 rr[] = {0.1005f, 0.1135f, 0.1135f, 0.1005f}; f32 yy[] = {0.002f, 0.002f, 0.030f, 0.030f}; B.lathe(rr, yy, 0, 4, 22); }
  B.push(); B.T(0.11f, 0.012f, 0); B.rbox(v3(0.060f, 0.004f, 0.095f), 0.003f, 1, 0.4f); B.pop();
  B.end();
  B.mat = MAT_GOLD; beginT(B, AN_HIDE, OF_SMALL, HIDE_CAP);
  B.push(); B.T(0.106f, 0.050f, 0); B.rbox(v3(0.0035f, 0.018f, 0.020f), 0.002f, 1, 0.5f); B.pop();
  B.end();
  B.pop();
}

static void w24TrackPlan(Bld& B, f32 zc) {
  B.xf = sideFrame(1, zc);
  B.mat = MAT_WOOD; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.020f, 1.56f, 0); B.rbox(v3(0.020f, 0.340f, 0.585f), 0.012f, 2, 0.3f); B.pop();
  B.end();
  addInter(IN_PLAN, B.P(v3(0.05f, 1.56f, 0)), 0.52f);
  B.mat = MAT_PLAN; B.begin(AN_NONE, OF_NOSHADOW);
  B.plane(v3(0.043f, 1.56f - 0.29f, -0.55f), v3(0, 0, 1.10f), v3(0, 0.58f, 0), 8, 6, v3(1, 0, 0));
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int a = -1; a <= 1; a += 2) for (int b = -1; b <= 1; b += 2) { B.push(); B.T(0.046f, 1.56f + b * 0.30f, a * 0.565f); B.sphere(0.008f, 6, 4); B.pop(); }
  B.end();
}

static void w24PointsLevers(Bld& B, f32 zc) {
  B.xf = sideFrame(1, zc);
  B.mat = MAT_WOOD_DARK; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.030f, 1.18f, 0); B.rbox(v3(0.030f, 0.20f, 0.52f), 0.012f, 2, 0.3f); B.pop();
  B.end();
  const f32 ang[5] = {-0.55f, 0.0f, 0.35f, 0.0f, 0.70f};
  B.mat = MAT_IRON; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 5; i++) {
    f32 lz = -0.40f + 0.20f * i; V3 a = v3(0.075f, 1.08f, lz), b = a + v3(0, 0.30f * fcos(ang[i]), 0.30f * fsin(ang[i]));
    B.rod(a, b, 0.0095f, 8, true);
  }
  B.end();
  B.mat = MAT_BLACK; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 5; i++) { f32 lz = -0.40f + 0.20f * i; B.push(); B.T(0.075f, 1.08f + 0.30f * fcos(ang[i]), lz + 0.30f * fsin(ang[i])); B.sphere(0.022f, 10, 7); B.pop(); }
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, OF_SMALL);
  for (int i = 0; i < 5; i++) {
    f32 lz = -0.40f + 0.20f * i;
    B.push(); B.T(0.064f, 1.08f, lz); B.RZ(-PI_F * 0.5f); B.cyl(0.030f, 0, 0.012f, 14, true); B.pop();
    B.push(); B.T(0.066f, 0.985f, lz); B.rbox(v3(0.004f, 0.018f, 0.050f), 0.002f, 1, 0.5f); B.pop();
  }
  B.end();
}

static void w24RedLever(Bld& B, f32 zc) {
  B.xf = sideFrame(1, zc);
  B.mat = MAT_IRON; B.begin(AN_NONE, OF_MOON_OCC);
  B.push(); B.T(0.20f, 0.022f, 0); B.rbox(v3(0.17f, 0.022f, 0.24f), 0.012f, 2, 0.3f); B.pop();
  for (int e = -1; e <= 1; e += 2) { B.push(); B.T(0.20f, 0.25f, e * 0.075f); B.rbox(v3(0.135f, 0.215f, 0.018f), 0.012f, 2, 0.3f); B.pop(); }
  V3 lev[3] = {v3(0.20f, 0.36f, 0), v3(0.30f, 0.72f, 0), v3(0.42f, 1.08f, 0)}; f32 lr[3] = {0.020f, 0.017f, 0.016f};
  B.tube(lev, lr, 3, 10, true);
  B.end();
  B.mat = MAT_BRASS; B.begin(AN_NONE, 0);
  B.push(); B.T(0.20f, 0.36f, 0); B.RX(PI_F * 0.5f); B.cyl(0.028f, -0.10f, 0.10f, 14, true); B.pop();
  B.push(); B.T(0.036f, 1.54f, 0); B.rbox(v3(0.010f, 0.050f, 0.20f), 0.004f, 1, 0.5f); B.pop();      // plaque above ("Sicherung gegen Fehlbedienung")
  B.end();
  B.mat = MAT_RED; B.begin(AN_NONE, OF_MOON_OCC);
  V3 gr[2] = {v3(0.42f, 1.08f, 0), v3(0.468f, 1.265f, 0)}; f32 grr[2] = {0.031f, 0.031f};
  B.tube(gr, grr, 2, 14, true);
  B.push(); B.T(0.468f, 1.285f, 0); B.sphere(0.040f, 14, 9); B.pop();
  B.end();
  // the seal: lead wire from the lever to the frame, a lead bead and a paper tag
  B.mat = MAT_SILVER; beginT(B, AN_HIDE, OF_SMALL, HIDE_SEAL);
  { V3 pp[4] = {v3(0.285f, 0.69f, 0.018f), v3(0.265f, 0.62f, 0.060f), v3(0.225f, 0.54f, 0.092f), v3(0.20f, 0.46f, 0.090f)}; f32 rd[4] = {0.0028f, 0.0028f, 0.0028f, 0.0028f}; B.tube(pp, rd, 4, 5, true); }
  B.push(); B.T(0.262f, 0.615f, 0.062f); B.sphere(0.012f, 8, 6); B.pop();
  B.end();
  B.mat = MAT_PAPER; beginT(B, AN_HIDE, OF_SMALL | OF_DOUBLE, HIDE_SEAL);
  B.push(); B.T(0.262f, 0.560f, 0.064f); B.RX(0.2f); B.rbox(v3(0.002f, 0.030f, 0.020f), 0.001f, 1, 0.4f); B.pop();
  B.end();
  g_leverPos = v3(HW - 0.468f, 1.265f, zc);
  addInter(IN_LEVER, B.P(v3(0.30f, 0.85f, 0)), 0.36f);
  addCol(HW - 0.70f, zc - 0.30f, HW, zc + 0.30f);
}

// ------------------------------------------------------------------------------------------------ assembly
static void buildShellW24(Bld& B) {
  buildFloor(B); buildBaseboards(B); buildCeiling(B); buildWainscot(B); buildWalls(B);
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) buildWindow(B, s, bayZ(i));
  buildEndWall(B, -1);
  buildEndWallSolid(B, 1);
}

#ifndef SCENE_AUSGANG
static void buildScene() {
  sceneInit(); g_steam.init(64); g_ncols = 0; g_ninter = 0;
  addInter(IN_DOOR, v3(0, 1.25f, -ZEND), 0.85f);
  Bld B; Rng r(2424);
  buildShellW24(B);
  // curtains and luggage racks
  for (int s = -1; s <= 1; s += 2) {
    B.xf = sideFrame(s, 0); buildRack(B, r);
    for (int bay = 0; bay < NBAY; bay++) { B.xf = sideFrame(s, bayZ(bay)); buildCurtains(B, 0.0f, r); }
  }
  B.xf = m4id();
  w24Pult(B, r);
  w24Desk(B, r);
  w24KeyBoard(B, -1.30f, r);
  w24Bin();
  w24Wardrobe(B, -4.00f);
  w24TrackPlan(B, -1.30f);
  w24PointsLevers(B, 1.30f);
  w24RedLever(B, 3.95f);
  B.xf = m4id();
  for (int i = 0; i < NBAY; i++) buildPendant(B, bayZ(i), i, r);
  for (int i = 0; i < 8; i++) buildDownlight(B, -3.85f + 1.1f * i, i);
  buildSconce(B, -1, 1.30f, 1.50f, 0); buildSconce(B, -1, 4.00f, 1.50f, 1); buildSconce(B, -1, -4.00f, 1.50f, 2); buildSconce(B, 1, -3.50f, 1.62f, 3, 0.9f);
  // cool sky-light through each window; the far door glows faintly (the locomotive's cab lamp)
  for (int s = -1; s <= 1; s += 2) for (int i = 0; i < NBAY; i++) {
    Light l; mzero(&l, sizeof l); l.type = LT_WINDOW; l.group = 2; l.pos = v3(s * (HW + WIN_X), (WIN_Y0 + WIN_Y1) * 0.5f, bayZ(i));
    l.dir = v3(-(f32)s, 0, 0); l.ax = v3(0, 0, WIN_HW); l.ay = v3(0, (WIN_Y1 - WIN_Y0) * 0.5f, 0); l.color = v3(0.45f, 0.62f, 1.0f); l.intensity = 0.35f; l.id = -1; l.owner = -1;
    S.lights.push(l);
  }
  { Light l; mzero(&l, sizeof l); l.type = LT_DOOR; l.group = 0; l.pos = v3(0, 1.65f, -(ZEND - 0.03f));
    l.dir = v3(0, 0, 1); l.ax = v3(0.26f, 0, 0); l.ay = v3(0, 0.40f, 0); l.color = v3(0.95f, 0.75f, 0.45f); l.intensity = 0.35f; l.id = -1; l.owner = -1;
    S.lights.push(l); }
  g_walkMin = v3(-HW + 0.35f, 0, -ZEND + 0.45f); g_walkMax = v3(HW - 0.35f, 0, ZEND - 0.45f);
}
#endif  // SCENE_AUSGANG
