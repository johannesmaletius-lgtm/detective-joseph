#define NATIVE 1
#include "../src/core.h"
#include "../src/scene.h"
#include "../src/bake.h"
#include <time.h>
int main(int argc, char** argv) {
  BakeCfg c; c.rays = argc > 1 ? atoi(argv[1]) : 32; c.passes = argc > 2 ? atoi(argv[2]) : 2; c.threads = argc > 3 ? atoi(argv[3]) : 4; c.shadowSamples = argc > 4 ? atoi(argv[4]) : 6;
  const char* out = argc > 5 ? argv[5] : "out/bake.bin";
  buildScene(); fprintf(stderr, "scene verts %u tris %u\n", S.v.n, S.nTri());
  clock_t t0 = clock(); bakeLighting(c); fprintf(stderr, "bake cpu time %.1fs\n", (double)(clock() - t0) / CLOCKS_PER_SEC);
  if (!bakeSave(out)) { fprintf(stderr, "save failed\n"); return 1; }
  fprintf(stderr, "saved %s\n", out);
}
