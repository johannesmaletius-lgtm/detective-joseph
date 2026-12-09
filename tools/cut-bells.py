# Werkzeug: schneidet die drei Glocken der Kapelle (Wagen 13) aus dem Hintergrundbild aus, damit sie
# beim Läuten schwingen können (src/story/art/wagon13.js, drawBells).
#
# Aufruf (im Projektordner):  python3 tools/cut-bells.py [--preview ORDNER]
# Braucht:  pip install pillow numpy opencv-python-headless
# Schreibt: assets/scenes/wagon-13/glocke-g|h|a.webp  (je Glocke freigestellt, Pixel des 1536er-Bilds)
#           assets/scenes/wagon-13/glocken-leer.webp  (Ausschnitt Balken + Wand ohne Glocken, ausgebessert)
# Die Rechtecke (box) und Aufhängepunkte (pivot) stehen auch in BELLS in src/story/art/wagon13.js.

import os, sys
import numpy as np
import cv2
from PIL import Image

SRC = 'assets/scenes/wagon-13/background.webp'
OUT = 'assets/scenes/wagon-13'
# Form jeder Glocke (Pixel im 1536 × 1024-Bild): Mitte, oberes Ende der Öse (= Aufhängepunkt),
# Krone, Rand, halbe Breite am Rand, unteres Ende des Klöppels. Daraus wird ein grober Umriss,
# GrabCut rastet die Kante an der Kontur ein.
BELLS = {
    'h': dict(cx=679, top=227, crown=257, rim=296, half=24, clapper=303),
    'g': dict(cx=770, top=215, crown=232, rim=310, half=48, clapper=319),
    'a': dict(cx=865, top=223, crown=252, rim=311, half=35, clapper=319),
}
SHAPE = [(-0.42, 0), (-0.52, 0.3), (-0.6, 0.6), (-0.74, 0.8), (-1, 0.93), (-1, 1), (1, 1), (1, 0.93), (0.74, 0.8), (0.6, 0.6), (0.52, 0.3), (0.42, 0)]

def outline(b):
    pts = [(b['cx'] + u * b['half'], b['crown'] + v * (b['rim'] - b['crown'])) for u, v in SHAPE]
    loop = [(b['cx'] - b['half'] * 0.22, b['top']), (b['cx'] + b['half'] * 0.22, b['top'])]
    clap = [(b['cx'] + b['half'] * 0.25, b['clapper']), (b['cx'] - b['half'] * 0.25, b['clapper'])]
    pts = pts[:6] + [(b['cx'] - b['half'] * 0.25, b['rim'])] + clap[::-1][::-1] + [(b['cx'] + b['half'] * 0.25, b['rim'])] + pts[6:]
    return np.array([loop[0]] + pts + [loop[1]], np.int32)

def box(b):
    return (b['cx'] - b['half'] - 3, b['top'] - 2, b['cx'] + b['half'] + 4, b['clapper'] + 3)

PATCH = (640, 212, 912, 326)  # Ausschnitt, der unter den schwingenden Glocken liegt

preview = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
if preview: os.makedirs(preview, exist_ok=True)

image = np.array(Image.open(SRC).convert('RGB'))
bgr = cv2.cvtColor(image, cv2.COLOR_RGB2BGR)
hole = np.zeros(image.shape[:2], np.uint8)

for name, b in BELLS.items():
    x0, y0, x1, y1 = box(b)
    rough = np.zeros(image.shape[:2], np.uint8)
    cv2.fillPoly(rough, [outline(b)], 255)
    mask = np.full(image.shape[:2], cv2.GC_BGD, np.uint8)
    mask[cv2.dilate(rough, np.ones((7, 7), np.uint8)) > 0] = cv2.GC_PR_BGD
    mask[rough > 0] = cv2.GC_PR_FGD
    mask[cv2.erode(rough, np.ones((9, 9), np.uint8)) > 0] = cv2.GC_FGD
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(bgr, mask, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    # nur das größte zusammenhängende Stück behalten, Löcher schließen, Kante weich
    count, labels, stats, _ = cv2.connectedComponentsWithStats(alpha)
    if count > 1:
        biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        alpha = np.where(labels == biggest, 255, 0).astype(np.uint8)
    alpha = cv2.morphologyEx(alpha, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    hole |= cv2.dilate(alpha, np.ones((5, 5), np.uint8))
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    rgba = np.dstack([image, alpha])[y0:y1, x0:x1]
    Image.fromarray(rgba).save(f'{OUT}/glocke-{name}.webp', lossless=True)
    if preview: Image.fromarray(rgba).save(f'{preview}/glocke-{name}.png')

filled = cv2.inpaint(bgr, hole, 7, cv2.INPAINT_TELEA)
px0, py0, px1, py1 = PATCH
patch = cv2.cvtColor(filled[py0:py1, px0:px1], cv2.COLOR_BGR2RGB)
Image.fromarray(patch).save(f'{OUT}/glocken-leer.webp', quality=90)
if preview: Image.fromarray(patch).resize(((px1 - px0) * 3, (py1 - py0) * 3)).save(f'{preview}/glocken-leer.png')
print('fertig')
