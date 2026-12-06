# bm's chest and head pictures, fitted to the gear icons' 112 square: robes and jackets by colour band, plate and helms
# from bm's knight pieces in five metals (a tint per band)
from PIL import Image, ImageOps, ImageEnhance
import colorsys, os, numpy as np
SRC = '/home/user/agilancer/bm/assets/game/items/icons'
OUT = '/home/user/velscourtactics/assets/gear/icons'
def fit(im, S=112, pad=6):
    im = im.convert('RGBA'); bb = im.getbbox(); im = im.crop(bb)
    w, h = im.size; k = (S - 2 * pad) / max(w, h)
    im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    out = Image.new('RGBA', (S, S)); out.paste(im, ((S - im.size[0]) // 2, (S - im.size[1]) // 2), im)
    return out
def tint(im, hue=None, sat=1.0, val=1.0, mix=0.0, col=(255, 255, 255)):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    rgb, al = a[..., :3], a[..., 3:]
    lum = (0.3 * rgb[..., 0] + 0.59 * rgb[..., 1] + 0.11 * rgb[..., 2])[..., None]
    c = np.array(col, np.float32) / 255
    out = rgb * (1 - mix) + lum * c * 1.6 * mix
    out = np.clip(out * val, 0, 1)
    return Image.fromarray((np.concatenate([out, al], -1) * 255).astype(np.uint8))
n = 0
for col in ['ash', 'moss', 'crimson', 'night', 'amethyst']:
    for shape in ['coat', 'long', 'jacket']:
        fit(Image.open(f'{SRC}/{col}_{shape}_chest.webp')).save(f'{OUT}/robe_{col}_{shape}.webp', quality=88); n += 1
    for shape in ['hood', 'pointed', 'wide']:
        fit(Image.open(f'{SRC}/{col}_{shape}_head.webp')).save(f'{OUT}/hat_{col}_{shape}.webp', quality=88); n += 1
METALS = {'steel': None, 'gilt': (255, 200, 90), 'blued': (120, 160, 255), 'black': (120, 110, 120), 'red': (255, 110, 80)}
for part, src in [('plate', 'knight_chest'), ('helm', 'knight_head')]:
    base = fit(Image.open(f'{SRC}/{src}.webp'))
    for m, c in METALS.items():
        im = base if c is None else tint(base, mix=0.55, col=c, val=0.8 if m == 'black' else 1.0)
        im.save(f'{OUT}/{part}_{m}.webp', quality=88); n += 1
print(n, 'icons')
