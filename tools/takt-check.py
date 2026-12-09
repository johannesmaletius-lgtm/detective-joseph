"""Wertet die Aufnahme von tools/takt-check.mjs mit librosa aus (Wagen 12, Musiksalon).

    python3 tools/takt-check.py [AUSGABEORDNER]      (Standard: /tmp/takt-check)

1. Schienenstöße: Wann hört man das Klacken wirklich (Einsatz im Ton) – und wie weit liegt das
   neben der Spielzeit, nach der das Klopfen geprüft wird (KNOCK_EARLY/KNOCK_LATE in wagon12.js)?
2. Klopfen: Wie viel Spielraum bleibt, wenn man auf das „ta“ oder das „dam“ klopft, mit und ohne
   Bluetooth-Kopfhörer?
3. Töne: Treffen Molls Lied und der Schluss D H A G wirklich die Noten (stärkste Frequenz im Spektrum)?
"""
import json
import re
import sys
from pathlib import Path

import librosa
import numpy as np

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/takt-check')
info = json.loads((OUT / 'wagen12.json').read_text())
y, sr = librosa.load(OUT / 'wagen12.wav', sr=None, mono=True)
start = info['startTime']
code = Path(__file__).resolve().parent.parent.joinpath('src/story/wagon12.js').read_text()
early = float(re.search(r'KNOCK_EARLY = ([\d.]+)', code).group(1))
late = float(re.search(r'KNOCK_LATE = ([\d.]+)', code).group(1))

# ---------------------------------------------------------------- 1. Schienenstöße
bumps = [b for b in info['bumps'] if b['audio'] > start + 0.2]
first_tone = min(t['audio'] for t in info['tones'])
bumps = [b for b in bumps if b['audio'] < first_tone - 0.5]
# Klacken = Rauschen um 900–1200 Hz: Energie in diesem Band, Einsatz = erster Anstieg über die halbe Spitze
HOP = 64
band = np.abs(librosa.stft(y, n_fft=512, hop_length=HOP))
freqs = librosa.fft_frequencies(sr=sr, n_fft=512)
energy = band[(freqs > 700) & (freqs < 1600)].sum(axis=0)
times = librosa.frames_to_time(np.arange(len(energy)), sr=sr, hop_length=HOP) + start

offsets = []
for b in bumps:
    m = (times > b['audio'] - 0.05) & (times < b['audio'] + 0.10)
    e, t = energy[m], times[m]
    rise = t[np.argmax(e > e.min() + 0.5 * (e.max() - e.min()))]
    offsets.append(rise - b['audio'])
offsets = np.array(offsets)
found = np.abs(offsets) < 0.08

# Spielzeit → Tonzeit (die beiden Uhren laufen nebeneinander)
ta = [b for b in bumps if b['strength'] == 1]
dam = [b for b in bumps if b['strength'] != 1]
clock = np.array([b['audio'] - b['motion'] for b in bumps])
gaps = [d['audio'] - t['audio'] for t, d in zip(ta, dam)]
intervals = np.diff([t['audio'] for t in ta])

print('1. Schienenstöße')
print(f'   {found.sum()} von {len(bumps)} Stößen als Einsatz im Ton gefunden')
print(f'   Klacken hörbar {np.median(offsets[found]) * 1000:+.0f} ms nach dem Auslösen (Streuung ±{np.std(offsets[found]) * 1000:.0f} ms)')
print(f'   Abstand Spieluhr ↔ Tonuhr schwankt um {np.ptp(clock) * 1000:.0f} ms (Bildwechsel)')
print(f'   Abstand ta → dam: {np.mean(gaps) * 1000:.0f} ms (Soll 130), Takt: {np.mean(intervals):.3f} s ± {np.std(intervals) * 1000:.0f} ms (Soll {info["railJointInterval"]})')
print(f'   Gerät: outputLatency {info["outputLatency"] * 1000:.0f} ms')

# ---------------------------------------------------------------- 2. Klopfen
hear = np.median(offsets[found]) + (info['outputLatency'] or 0)
gap = float(np.mean(gaps))
print(f'\n2. Klopfen (Fenster −{early * 1000:.0f} … +{late * 1000:.0f} ms um das „ta“ in Spielzeit)')
for label, extra in [('Lautsprecher', 0.0), ('Bluetooth (~200 ms)', 0.2)]:
    for target, shift in [('auf „ta“', 0.0), ('auf „dam“', gap)]:
        err = hear + extra + shift  # ein Spieler, der genau mit dem Gehörten klopft
        reserve = (late - err) if err >= 0 else (early + err)
        state = 'ok' if reserve > 0.08 else ('knapp' if reserve > 0 else 'ZÄHLT NICHT')
        print(f'   {label:20s} {target:10s} {err * 1000:+5.0f} ms daneben → Reserve {reserve * 1000:+4.0f} ms  {state}')

# ---------------------------------------------------------------- 3. Töne
print('\n3. Töne (Spektrum)')
bad = 0
for t in info['tones']:
    a = int((t['audio'] - start + 0.08) * sr)
    seg = y[a:a + int(0.3 * sr)]
    # Grundton = stärkste Spitze zwischen 300 und 800 Hz (Rumpeln liegt tiefer, der Oberton höher)
    spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg)), n=1 << 16))
    f = np.fft.rfftfreq(1 << 16, 1 / sr)
    m = (f > 300) & (f < 800)
    hz = float(f[m][np.argmax(spec[m])])
    cents = 1200 * np.log2(hz / t['freq'])
    heard = librosa.hz_to_note(hz).replace('♯', '#')
    ok = abs(cents) < 15
    bad += not ok
    print(f"   {t['part']:8s} {t['name']:3s} soll {t['freq']:6.1f} Hz, gemessen {hz:6.1f} Hz ({cents:+4.0f} Cent, {heard})  {'ok' if ok else 'FALSCH'}")
print(f'   {len(info["tones"]) - bad} von {len(info["tones"])} Tönen richtig')
