#!/usr/bin/env python3
# Takt einer Wagen-Musik für Effekte im Spiel (librosa, vorab): liest assets/music/wagen-NN.mp3 und schreibt
# assets/music/wagen-NN.beats.json = { duration, tempo, beats: [[Sekunde, Stärke 0…1], …] }.
# Die Stärke ist der Onset-Ausschlag am Schlag (wie kräftig er ist). Das Spiel liest die Datei und lässt z. B.
# die Lichterketten in Wagen 20 im Takt aufblitzen (src/story/art/wagon20.js, drawFairyLights).
#
#   pip install librosa
#   python3 tools/music-beats.py 20
#   python3 tools/music-beats.py ende     (Schlussmusik der Stube in Wagen 24 → assets/music/ende.beats.json)
import json
import sys

import librosa
import numpy as np

arg = sys.argv[1]
name = f'assets/music/wagen-{int(arg):02d}' if arg.isdigit() else f'assets/music/{arg}'
y, sr = librosa.load(f'{name}.mp3', sr=22050, mono=True)
onset = librosa.onset.onset_strength(y=y, sr=sr)
tempo, frames = librosa.beat.beat_track(onset_envelope=onset, sr=sr)
times = librosa.frames_to_time(frames, sr=sr)
peak = np.percentile(onset, 98) or 1
strength = np.clip(onset[frames] / peak, 0, 1)
data = {
    'duration': round(float(librosa.get_duration(y=y, sr=sr)), 2),
    'tempo': round(float(np.atleast_1d(tempo)[0]), 1),
    'beats': [[round(float(t), 2), round(float(s), 2)] for t, s in zip(times, strength)],
}
with open(f'{name}.beats.json', 'w') as out:
    json.dump(data, out, separators=(',', ':'))
print(f"{name}.beats.json: {len(data['beats'])} Schläge, {data['tempo']} BPM, {data['duration']} s")
