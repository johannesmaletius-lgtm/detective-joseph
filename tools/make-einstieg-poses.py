# Bilder für den Einstieg (src/advent/einstieg.js): Joseph bewegt nur den Mund.
# Die Posen sind einzeln gemalt und liegen leicht verschoben; der Mund (bzw. die Augen) wird mit
# weichem Rand aus der passenden Pose übernommen.  python3 tools/make-einstieg-poses.py
from PIL import Image, ImageDraw, ImageFilter

P = 'assets/characters/joseph/'
OUT = P + 'einstieg/'
OFF = (-1, -3)  # sprechen/blinzeln(x+dx, y+dy) entspricht neutral(x, y)

def load(name):
    return Image.open(P + name + '.png').convert('RGBA')

def patch(base, source, box, shift, squash=1.0, top=7):
    """box in Koordinaten von base; source wird um shift versetzt gelesen; squash staucht senkrecht (halb offen)"""
    x0, y0, x1, y1 = box
    piece = source.crop((x0 + shift[0], y0 + shift[1], x1 + shift[0], y1 + shift[1]))
    if squash != 1.0:
        w, h = piece.size
        lower = piece.crop((0, top, w, h)).resize((w, max(1, round((h - top) * squash))))
        filled = base.crop(box).copy()
        filled.paste(piece.crop((0, 0, w, top)), (0, 0))
        filled.paste(lower, (0, top))
        piece = filled
    mask = Image.new('L', piece.size, 0)
    ImageDraw.Draw(mask).ellipse((1, 1, piece.size[0] - 2, piece.size[1] - 2), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(2.5))
    out = base.copy()
    out.paste(piece, (x0, y0), mask)
    return out

import os
os.makedirs(OUT, exist_ok=True)
neutral, talk, blink = load('pose-neutral'), load('pose-sprechen'), load('pose-blinzeln')
back = (-OFF[0], -OFF[1])
MOUTH_N = (128, 95, 164, 117)                        # Mund in neutral
MOUTH_T = (124, 88, 168, 120)                       # Mund in sprechen (etwas größer, der offene Mund reicht weiter)
neutral.save(OUT + 'zu.png')
patch(neutral, talk, MOUTH_N, OFF).save(OUT + 'auf.png')
half = patch(neutral, talk, MOUTH_N, OFF, 0.5)
half.save(OUT + 'halb.png')
patch(neutral, blink, (98, 48, 190, 92), OFF).save(OUT + 'blinzeln.png')
patch(talk, neutral, MOUTH_T, back).save(OUT + 'hand-zu.png')
talk.save(OUT + 'hand-auf.png')
patch(talk, half, MOUTH_T, back).save(OUT + 'hand-halb.png')
print('fertig:', OUT)
