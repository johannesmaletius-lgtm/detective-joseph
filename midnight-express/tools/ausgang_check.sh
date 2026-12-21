#!/bin/bash
# Prüft den Ausgang-Build: baut, rechnet einen Schnell-Bake, rendert Standbilder und prüft Helligkeit/Kontrast.
# usage: bash midnight-express/tools/ausgang_check.sh
set -e
cd "$(dirname "$0")/.."
./build.sh ausgang > out_build.log 2>&1 || { tail -5 out_build.log; echo "FEHLER: build.sh ausgang"; exit 1; }
rm -f out_build.log
[ -x out/still_ausgang ] && [ -x out/bake_ausgang ] || { echo "FEHLER: out/still_ausgang oder out/bake_ausgang fehlt"; exit 1; }
./out/lane_ausgang 2>&1 | tail -3; ./out/lane_ausgang 2>/dev/null || { echo "FEHLER: Gehbahn/Wrack"; exit 1; }
# Schnell-Bake neu rechnen, sobald sich eine Quelle geändert hat (sonst stimmt der Mesh-Hash nicht mehr)
if [ ! -s out/ausgang_fast.bin ] || [ -n "$(find src -newer out/ausgang_fast.bin -name '*.h' | head -1)" ]; then ./out/bake_ausgang 32 1 4 4 out/ausgang_fast.bin 2>/dev/null; fi
shot() { # name px py pz tx ty tz [env...]
  local n=$1; shift
  env "${@:7}" BAKE=out/ausgang_fast.bin PROBE=24 ./out/still_ausgang "$n" "${@:1:6}" 70 640 360 4 0 20 2>/dev/null
  python3 - "$n" <<'PY'
import sys
n = sys.argv[1]
d = open(f"out/{n}.ppm", "rb").read()
parts = d.split(b"\n", 3); w, h = map(int, parts[1].split()); px = parts[3]
vals = list(px[::3 * 7]); m = sum(vals) / len(vals); s = (sum((v - m) ** 2 for v in vals) / len(vals)) ** 0.5
mid = [px[(y * w + x) * 3] for y in range(h // 3, 2 * h // 3) for x in range(w * 2 // 5, w * 3 // 5, 3)]
print(f"{n}: Mittel {m:.1f}  Streuung {s:.1f}  Mitte {sum(mid)/len(mid):.1f}")
open(f"out/{n}.stats", "w").write(f"{m} {s} {sum(mid)/len(mid)}")
assert 8 < m < 200, "Bild zu dunkel oder zu hell"
assert s > 6, "Bild fast einfarbig"
PY
}
shot ausg_start 0 1.55 3.4 0 1.45 -3.0
shot ausg_mitte 0 1.5 0.6 0 1.2 -3.0
shot ausg_zurueck 0 1.5 -1.5 0.3 1.1 2.0
shot ausg_tuer_zu 0 1.5 -2.4 0 1.3 -4.7
shot ausg_tuer_auf 0 1.5 -2.4 0 1.3 -4.7 DOOR=1
python3 - <<'PY'
zu = float(open("out/ausg_tuer_zu.stats").read().split()[2]); auf = float(open("out/ausg_tuer_auf.stats").read().split()[2])
print(f"Tür: Mitte zu {zu:.1f} -> auf {auf:.1f}")
assert auf >= 2 * zu, "offene Tür muss in der Bildmitte mindestens doppelt so hell sein"
PY
node tools/ausgang_check.mjs || { echo "FEHLER: Erinnerungsstücke"; exit 1; }
echo "OK: Ausgang-Szene rendert"
