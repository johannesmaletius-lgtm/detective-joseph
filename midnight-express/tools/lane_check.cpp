// Prüft die Szene "Ausgang": Gehbahn frei (kein Hindernis bei |x| <= 0.6 vom Start bis zur Tür) und mindestens vier Wrack-Hindernisse an den Seiten.
#define NATIVE 1
#include <stdio.h>
#include "../src/core.h"
#include "../src/meshgen.h"
#include "../src/scene.h"
int main() {
  buildScene();
  int bad = 0;
  for (f32 x = -0.6f; x <= 0.601f; x += 0.15f) for (f32 z = AUSG_DOOR_Z + 0.35f; z <= AUSG_START_Z + 0.001f; z += 0.1f)
    if (colBlocked(x, z, 0.18f)) { if (bad++ < 5) fprintf(stderr, "blockiert: x=%.2f z=%.2f\n", x, z); }
  fprintf(stderr, "Hindernisse: %d, blockierte Gehbahn-Punkte: %d, Objekte: %u, Lichter: %u\n", g_ncols, bad, S.obj.n, S.lights.n);
  if (bad) { fprintf(stderr, "FEHLER: Gehbahn nicht frei\n"); return 1; }
  if (g_ncols < 4) { fprintf(stderr, "FEHLER: weniger als vier Wrack-Hindernisse\n"); return 1; }
  fprintf(stderr, "OK: Gehbahn frei, Wrack steht\n"); return 0;
}
