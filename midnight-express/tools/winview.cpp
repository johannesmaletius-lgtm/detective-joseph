#define NATIVE 1
#include <stdio.h>
#include <stdlib.h>
#include "../src/core.h"
#include "../src/meshgen.h"
#include "../src/scene_shell.h"
#include "../src/world.h"
int main(int argc, char** argv) {
  int W = 960, H = 540; f32 S = argc > 1 ? atof(argv[1]) : 0; f32 side = argc > 2 ? atof(argv[2]) : 1; f32 yaw = argc > 3 ? atof(argv[3]) : 0; f32 pitch = argc > 4 ? atof(argv[4]) : 0; f32 fov = argc > 5 ? atof(argv[5]) : 70;
  worldInit(); g_ws.S = S; g_ws.time = 10;
  f32 tanY = fsin(fov * 0.5f * PI_F / 180) / fcos(fov * 0.5f * PI_F / 180); f32 fy = H * 0.5f / tanY;
  V3 org = v3(side * 1.5f, 1.4f, 0);
  FILE* f = fopen("out/win.ppm", "wb"); fprintf(f, "P6\n%d %d\n255\n", W, H);
  for (int y = 0; y < H; y++) for (int x = 0; x < W; x++) {
    f32 sx = (x + 0.5f - W * 0.5f) / fy, sy = -(y + 0.5f - H * 0.5f) / fy;
    f32 cp = fcos(pitch), sp = fsin(pitch), cy = fcos(yaw), sy2 = fsin(yaw);
    V3 fwd = v3(side * cp * cy, sp, cp * sy2); V3 rt = norm(cross(v3(0, 1, 0), fwd)); V3 up = cross(fwd, rt);
    V3 d = norm(fwd + rt * sx + up * sy);
    V3 c = worldColor(org, d, 1.0f / fy, side, 1.0f);
    c = c * 3.0f; c = v3(c.x / (c.x + 1), c.y / (c.y + 1), c.z / (c.z + 1)); c = pow3(c, 0.5f);
    u8 p[3] = {(u8)(255 * sat(c.x)), (u8)(255 * sat(c.y)), (u8)(255 * sat(c.z))}; fwrite(p, 1, 3, f);
  }
  fclose(f); return 0;
}
