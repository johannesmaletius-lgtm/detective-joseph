#!/bin/bash
# Build the WebAssembly module (clang, freestanding) and the native tools. No libraries are used.
set -e
cd "$(dirname "$0")"
mkdir -p out web
clang++ --target=wasm32 -O3 -std=c++17 -nostdlib -ffreestanding -fno-exceptions -fno-rtti -fno-builtin-printf -msimd128 -mbulk-memory -ffp-contract=off \
  -Wno-unused-function -Wno-misleading-indentation -Wl,--no-entry -Wl,--export-dynamic -Wl,--initial-memory=268435456 -Wl,--max-memory=1073741824 -Wl,-z,stack-size=1048576 \
  src/wasm_main.cpp -o web/midnight.wasm
ls -la web/midnight.wasm
if [ "$1" = "w24" ] || [ "$2" = "w24" ]; then
  mkdir -p web24
  clang++ --target=wasm32 -O3 -std=c++17 -DSCENE_W24 -nostdlib -ffreestanding -fno-exceptions -fno-rtti -fno-builtin-printf -msimd128 -mbulk-memory -ffp-contract=off \
    -Wno-unused-function -Wno-misleading-indentation -Wl,--no-entry -Wl,--export-dynamic -Wl,--initial-memory=268435456 -Wl,--max-memory=1073741824 -Wl,-z,stack-size=1048576 \
    src/wasm_main.cpp -o web24/wagen24.wasm
  ls -la web24/wagen24.wasm
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -DSCENE_W24 -Wno-misleading-indentation -Wno-unused-function -o out/still_w24 tools/still.cpp
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -DSCENE_W24 -Wno-misleading-indentation -Wno-unused-function -pthread -o out/bake_w24 tools/bake_tool.cpp
fi
if [ "$1" = "ausgang" ] || [ "$2" = "ausgang" ]; then
  mkdir -p ausgang
  clang++ --target=wasm32 -O3 -std=c++17 -DSCENE_W24 -DSCENE_AUSGANG -nostdlib -ffreestanding -fno-exceptions -fno-rtti -fno-builtin-printf -msimd128 -mbulk-memory -ffp-contract=off \
    -Wno-unused-function -Wno-misleading-indentation -Wl,--no-entry -Wl,--export-dynamic -Wl,--initial-memory=268435456 -Wl,--max-memory=1073741824 -Wl,-z,stack-size=1048576 \
    src/wasm_main.cpp -o ausgang/ausgang.wasm
  ls -la ausgang/ausgang.wasm
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -DSCENE_W24 -DSCENE_AUSGANG -Wno-misleading-indentation -Wno-unused-function -o out/still_ausgang tools/still.cpp
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -DSCENE_W24 -DSCENE_AUSGANG -Wno-misleading-indentation -Wno-unused-function -pthread -o out/bake_ausgang tools/bake_tool.cpp
  g++ -O2 -std=c++17 -DNATIVE -DSCENE_W24 -DSCENE_AUSGANG -Wno-misleading-indentation -Wno-unused-function -o out/lane_ausgang tools/lane_check.cpp
fi
if [ "$1" = "native" ]; then
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -Wno-misleading-indentation -Wno-unused-function -o out/still tools/still.cpp
  g++ -O3 -std=c++17 -ffp-contract=off -DNATIVE -Wno-misleading-indentation -Wno-unused-function -pthread -o out/bake_tool tools/bake_tool.cpp
fi
