"""Takt der Wagen-Musik mit librosa – damit Dampf und Glut im Takt der Musik arbeiten (Wagen 21, 22).

    python3 tools/takt-musik.py 21       → assets/music/wagen-21-takt.json
    python3 tools/takt-musik.py 22       → assets/music/wagen-22-takt.json

Im Spiel liest src/effects/beat.js die Datei (Beat.update in jedem Bild).

Ergebnis (Zeiten in Sekunden ab Anfang des Musikstücks, das Stück läuft in Schleife):
  duration  Länge des Stücks
  beats     alle Schläge (beat_track)
  pulse     Stärke je Schlag 0 … 1 (tiefe Frequenzen, Anschlag) – die Glut der Feuertür pulsiert damit
  puffs     die kräftigsten Schläge, mindestens 1,6 s auseinander – dort pufft das Dampfrohr
"""
import json
import sys
from pathlib import Path

import librosa
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
N = int(sys.argv[1]) if len(sys.argv) > 1 else 21
SOURCE = ROOT / f'assets/music/wagen-{N:02d}.mp3'
TARGET = ROOT / f'assets/music/wagen-{N:02d}-takt.json'

y, sr = librosa.load(SOURCE, sr=22050, mono=True)
duration = len(y) / sr
_, percussive = librosa.effects.hpss(y)
onset = librosa.onset.onset_strength(y=percussive, sr=sr, fmax=400)  # tiefer Anschlag = Kolbenschlag
tempo, beats = librosa.beat.beat_track(onset_envelope=onset, sr=sr)
times = librosa.frames_to_time(beats, sr=sr)

# Stärke je Schlag: höchster Anschlag in einem kleinen Fenster um den Schlag
strength = np.array([onset[max(0, b - 2):b + 3].max() for b in beats])
pulse = strength / (np.percentile(strength, 95) or 1)
pulse = np.clip(pulse, 0, 1)

# Dampfstöße: die stärksten Schläge (oberes Drittel), nicht dichter als 1,6 s
puffs, last = [], -9.0
threshold = np.percentile(strength, 66)
for t, s in zip(times, strength):
    if s >= threshold and t - last >= 1.6:
        puffs.append(t)
        last = t

data = {
    'duration': round(duration, 3),
    'tempo': round(float(np.atleast_1d(tempo)[0]), 1),
    'beats': [round(float(t), 3) for t in times],
    'pulse': [round(float(p), 2) for p in pulse],
    'puffs': [round(float(t), 3) for t in puffs],
}
TARGET.write_text(json.dumps(data, separators=(',', ':')) + '\n')
print(f"{TARGET.relative_to(ROOT)}: {len(times)} Schläge, Tempo {data['tempo']}, {len(puffs)} Dampfstöße")
