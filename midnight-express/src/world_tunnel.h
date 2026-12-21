// Draußen im Ausgang: der Zug steht still in einem gemauerten Tunnel, ein Stück entfernt brennt es.
// Ersetzt worldColor() (nur Build SCENE_AUSGANG). Kein Fahrtweg, nichts wandert: die Szene ist ruhig, nur das Feuer flackert.
#pragma once
#include "tunnel_fire.h"

static V3 tunnelColor(V3 org, V3 dir, f32 pixAng, f32 side, f32 flakeAmt) {
  (void)flakeAmt;
  f32 T = g_ws.time;
  f32 dx = dir.x, dy = dir.y;
  // Austritt aus dem Tunnelquerschnitt: Wand, Gewölbe oder Boden
  f32 tHit = 1e9f; int kind = 0;
  if (fabs_(dx) > 1e-5f) { f32 tx = (side * TN_R - org.x) / dx; if (tx > 0 && org.y + dy * tx <= TN_Y0) { tHit = tx; kind = 1; } }
  { f32 oy = org.y - TN_Y0, a = dx * dx + dy * dy, b = org.x * dx + oy * dy, c = org.x * org.x + oy * oy - TN_R * TN_R, disc = b * b - a * c;
    if (disc > 0 && a > 1e-8f) { f32 t = (-b + sqrt_(disc)) / a; if (t > 0 && t < tHit && org.y + dy * t > TN_Y0) { tHit = t; kind = 2; } } }
  if (dy < -1e-5f) { f32 tf = (TN_FLOOR - org.y) / dy; if (tf > 0 && tf < tHit) { tHit = tf; kind = 3; } }
  if (kind == 0 || tHit > 400.f) return v3(0.004f, 0.003f, 0.003f);
  V3 P = org + dir * tHit; V3 n; V3 albedo;
  if (kind == 3) {
    n = v3(0, 1, 0);
    f32 g = hash21((i32)floor_(P.x * 14.f), (i32)floor_(P.z * 14.f)); f32 g2 = hash21((i32)floor_(P.x * 5.f) + 77, (i32)floor_(P.z * 5.f));
    f32 v = 0.045f + 0.10f * g * g + 0.05f * g2; albedo = v3(v, v * 0.95f, v * 0.9f);
  } else {
    f32 v, s = P.z;
    if (kind == 1) { n = v3(-side, 0, 0); v = P.y - TN_FLOOR; }
    else { V3 r = v3(P.x, P.y - TN_Y0, 0); n = r * (-1.0f / TN_R); f32 ang = fatan2(P.y - TN_Y0, side * P.x); v = (TN_Y0 - TN_FLOOR) + TN_R * ang; }
    f32 rowF = v / 0.115f, row = floor_(rowF); f32 off = (((int)row) & 1) ? 0.14f : 0.0f; f32 colF = (s + off) / 0.28f, col = floor_(colF);
    f32 fu = colF - col, fv = rowF - row; bool mortar = fu < 0.035f || fu > 0.985f || fv < 0.09f;
    f32 hv = hash21((i32)col, (i32)row);
    V3 brick = lerp(v3(0.17f, 0.07f, 0.045f), v3(0.11f, 0.09f, 0.075f), hv) * (0.45f + 0.75f * hv);
    f32 streak = vnoise(s * 0.9f, v * 0.5f) * 0.6f + vnoise(s * 4.0f, v * 2.0f) * 0.4f;
    f32 soot = 0.42f + 0.52f * smoothstep(0.2f, 3.4f, P.y);                  // Ruß: oben schwärzer
    albedo = (mortar ? v3(0.07f, 0.065f, 0.058f) : brick) * (0.45f + 0.75f * streak) * (1.0f - 0.78f * soot);
  }
  V3 E = tunnelFireLight(P, n, T) + v3(0.006f, 0.0032f, 0.0018f);            // dazu ein Hauch Streulicht aus dem Wagen
  V3 col = albedo * E;
  // Rauch: unter dem Gewölbe zieht eine dunkle, vom Feuer angeleuchtete Schicht entlang
  f32 smoke = 0.55f * smoothstep(1.6f, 4.6f, P.y) * (0.65f + 0.35f * vnoise(P.z * 0.35f + T * 0.05f, P.y * 0.5f));
  col = lerp(col, v3(0.010f, 0.008f, 0.007f) + E * v3(0.12f, 0.07f, 0.045f), smoke);
  // Flammen zwischen Fenster und Wand: mehrere hintereinander gestaffelte Flächen, damit sie beim Gehen räumlich wirken
  V3 acc = v3(0, 0, 0); f32 Tr = 1.0f;
  for (int i = 0; i < TN_NFIRE; i++) {
    const TunnelFire& F = g_tfire[i]; if (F.x * side <= 0 || fabs_(dx) < 1e-5f) continue;
    for (int m = 0; m < 3; m++) {
      f32 fx = F.x + side * (m - 1) * 0.20f, t = (fx - org.x) / dx; if (t <= 0 || t >= tHit) continue;
      f32 u = org.z + dir.z * t - F.z, yy = org.y + dy * t - (TN_FLOOR + 0.04f), h = yy / F.h;
      if (h < 0.0f || h > 1.1f) continue;
      f32 n1 = vnoise1(T * 5.0f + u * 2.6f + (f32)m * 7.0f + (f32)i * 13.0f), n2 = vnoise1(T * 3.1f + h * 2.2f + (f32)m * 5.0f + (f32)i * 3.f);
      f32 w = F.w * max_(1.0f - fpow(h, 1.3f), 0.0f) * (0.8f + 0.5f * n1) * (0.9f + 0.1f * (f32)m);
      f32 shift = F.w * 1.1f * (n2 - 0.5f) * h;
      f32 d = fabs_(u - shift);
      // Flammenkörper mit ausgefransten, nach oben wandernden Zungen: Dichte aus Querabstand, Höhe und Rauschen, dann scharf abgeschnitten
      f32 tg = vnoise(u * 4.2f + (f32)m * 1.7f + (f32)i * 5.0f, yy * 2.4f - T * 4.2f);
      f32 q = 1.0f - d / max_(w, 0.03f);
      f32 D = q * 0.85f + (tg - 0.5f) * 1.05f - h * 0.30f;
      f32 a = smoothstep(0.02f, 0.40f, D) * smoothstep(1.1f, 0.55f, h);
      a *= 0.95f * fireFlick(T, i) * (0.6f + 0.4f * F.pw);
      if (a <= 0.002f) continue;
      f32 core = clamp_(D * 1.5f, 0.0f, 1.0f) * (1.0f - h * 0.55f);
      V3 fc = lerp(v3(1.0f, 0.20f, 0.03f), v3(1.0f, 0.66f, 0.22f), core) * (0.8f + 1.3f * core);
      acc += fc * (a * Tr); Tr *= (1.0f - 0.65f * a);
    }
    // aufsteigende Funken
    for (int k = 0; k < 7; k++) {
      f32 hs = hash21(k * 31 + i * 7, 5), ph = fract_(T * (0.22f + 0.2f * hash21(k, i + 9)) + hs);
      f32 sz = F.z + (hash21(k * 17, i + 3) - 0.5f) * 1.5f * F.w * 2.0f + 0.25f * fsin(T * 1.7f + hs * 9.0f) * ph;
      f32 sy = TN_FLOOR + 0.2f + ph * F.h * 2.4f;
      f32 t = (F.x - org.x) / dx; if (t <= 0 || t >= tHit) continue;
      f32 ez = org.z + dir.z * t - sz, ey = org.y + dy * t - sy; f32 r = 0.028f + pixAng * t;
      f32 e2 = (ez * ez + ey * ey) / (r * r);
      if (e2 < 1.0f) acc += v3(1.0f, 0.55f, 0.16f) * ((1.0f - e2) * 5.0f * (1.0f - ph) * Tr);
    }
  }
  return col * Tr + acc;
}
