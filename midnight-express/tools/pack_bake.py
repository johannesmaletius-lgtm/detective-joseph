#!/usr/bin/env python3
"""Wrap bake.bin into a tiny WebAssembly module (custom section 'bake') so it can be served as a .wasm file."""
import sys
def leb(n):
    out = bytearray()
    while True:
        b = n & 0x7f; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); break
    return bytes(out)
src, dst = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
name = b'bake'
payload = leb(len(name)) + name + data
mod = b'\x00asm\x01\x00\x00\x00' + b'\x00' + leb(len(payload)) + payload
open(dst, 'wb').write(mod)
print('wrote', dst, len(mod))
