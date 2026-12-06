# Makes the kit's surface pictures (mats.py) into assets/tex/kit/<name>.jpg:  python3 tools/blender/kit/textures.py
# Everything tiles; nothing here carries a letter, a mark or an emblem.
import os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mats import MATS, SRC, OUT


def tnoise(n, falloff=1.6, seed=0):
    """Tiling noise in 0..1: white noise with its high frequencies turned down."""
    r = np.random.RandomState(seed)
    f = np.fft.fft2(r.rand(n, n) - 0.5)
    fx = np.fft.fftfreq(n)[:, None] * n; fy = np.fft.fftfreq(n)[None, :] * n
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1
    a = np.real(np.fft.ifft2(f / k ** falloff))
    return (a - a.min()) / (a.max() - a.min())


def load(spec, px):
    where, name = spec.split(':')
    im = Image.open(os.path.join(SRC[where], name + '_c.webp')).convert('RGB')
    w, h = im.size; k = px / max(w, h)
    return np.asarray(im.resize((max(8, round(w * k / 8) * 8), max(8, round(h * k / 8) * 8)), Image.LANCZOS), dtype=np.float32) / 255


def grade(a, gain=1, tint=(1, 1, 1), sat=1):
    lum = a.mean(2, keepdims=True)
    a = (lum + (a - lum) * sat) * np.array(tint, dtype=np.float32) * gain
    return np.clip(a, 0, 1)


def ramp(t, stops):
    """t (0..1) through a list of (at, (r, g, b))."""
    out = np.zeros(t.shape + (3,), dtype=np.float32)
    xs = [s[0] for s in stops]
    for c in range(3): out[..., c] = np.interp(t, xs, [s[1][c] for s in stops])
    return out


def gen(kind, px, *args):
    n = px
    if kind == 'bronze':
        iron = load('H:iron', n).mean(2); t = np.clip((iron - iron.min()) / (np.ptp(iron) + 1e-6) * 0.7 + tnoise(n, 1.4, 3) * 0.4, 0, 1)
        a = ramp(t, [(0, (0.24, 0.15, 0.07)), (0.5, (0.56, 0.38, 0.15)), (1, (0.84, 0.66, 0.3))])
        g = tnoise(n, 1.9, 8)[..., None]                                           # a breath of verdigris in the hollows
        return a * (1 - 0.25 * (g > 0.62)) + np.array([0.16, 0.3, 0.24]) * 0.25 * (g > 0.62)
    if kind == 'stripes':
        c = grade(load('G:cloth_oat', n), 1.25)
        c = np.asarray(Image.fromarray((c * 255).astype(np.uint8)).resize((n, n)), dtype=np.float32) / 255
        band = ((np.arange(n) * 4 // n) % 2)[None, :, None]
        return c * (band * np.array([0.5, 0.62, 0.6]) + (1 - band) * np.array([1.0, 0.95, 0.82]))
    if kind == 'bone':
        t = tnoise(n, 1.5, 5) * 0.7 + tnoise(n, 0.9, 6) * 0.3
        return ramp(t, [(0, (0.5, 0.44, 0.32)), (0.5, (0.8, 0.75, 0.6)), (1, (0.95, 0.92, 0.8))])
    if kind == 'stem':
        t = tnoise(n, 1.4, 15)
        return ramp(t, [(0, (0.6, 0.56, 0.46)), (1, (0.93, 0.9, 0.8))])
    if kind == 'web':
        t = tnoise(n, 1.0, 7)
        return ramp(t, [(0, (0.72, 0.74, 0.76)), (1, (0.95, 0.96, 0.97))])
    if kind == 'cap':
        t = tnoise(n, 1.7, 9); spots = tnoise(n, 0.75, 10)
        a = ramp(t, [(0, (0.36, 0.2, 0.4)), (0.5, (0.56, 0.3, 0.5)), (1, (0.74, 0.44, 0.52))])
        m = np.clip((spots - 0.66) * 16, 0, 1)[..., None]
        return a * (1 - m) + np.array([0.94, 0.88, 0.78]) * m
    if kind == 'dark':
        return np.full((n, n, 3), 0.05, dtype=np.float32) + tnoise(n, 1.2, 11)[..., None] * 0.03
    if kind == 'water':
        t = tnoise(n, 1.8, 12); r = np.abs(tnoise(n, 1.5, 13) - 0.5) < 0.02
        a = ramp(t, [(0, (0.04, 0.1, 0.12)), (1, (0.12, 0.26, 0.28))])
        return a + r[..., None] * 0.12
    if kind == 'mirror':
        t = tnoise(n, 2.0, 14); r = np.abs(tnoise(n, 1.6, 16) - 0.5) < 0.015
        a = ramp(t, [(0, (0.42, 0.5, 0.6)), (1, (0.8, 0.86, 0.92))])
        return a + r[..., None] * 0.1
    if kind == 'lava':
        rock = grade(load('G:basalt_1', n), 0.9)
        v = np.abs(tnoise(n, 1.7, 21) - 0.5) * 2; w = tnoise(n, 1.9, 22)
        heat = np.clip(1 - v / (0.1 + 0.22 * w), 0, 1) ** 1.3
        hot = ramp(heat, [(0, (0.3, 0.03, 0.0)), (0.4, (0.9, 0.22, 0.02)), (0.75, (1.0, 0.58, 0.08)), (1, (1.0, 0.9, 0.5))])
        m = np.clip(heat * 2.2, 0, 1)[..., None]
        return rock * (1 - m) * 0.8 + hot * m
    if kind == 'fire':
        t = tnoise(n, 1.6, 23)
        return ramp(t, [(0, (0.85, 0.2, 0.02)), (0.5, (1.0, 0.55, 0.08)), (1, (1.0, 0.92, 0.55))])
    if kind == 'lamp':
        t = tnoise(n, 1.6, 24)
        return ramp(t, [(0, (1.0, 0.7, 0.3)), (1, (1.0, 0.95, 0.7))])
    if kind == 'ring':
        t = tnoise(n, 1.5, 25)
        return ramp(t, [(0, (0.4, 0.78, 0.9)), (1, (0.88, 1.0, 1.0))])
    if kind == 'crystal':
        col = np.array(args[0], dtype=np.float32)
        t = tnoise(n, 2.2, 31 + int(col[0] * 97)); q = np.floor(t * 6) / 5                 # flat planes of tone, as facets
        streak = (np.abs(tnoise(n, 1.4, 41) - 0.5) < 0.012)[..., None]
        a = col * (0.5 + 0.55 * q[..., None]) + 0.3 * (q[..., None] > 0.75)
        return a + streak * 0.35
    raise KeyError(kind)


def build(force=False):
    os.makedirs(OUT, exist_ok=True)
    total = 0
    for name, m in MATS.items():
        path = os.path.join(OUT, name + '.jpg')
        if os.path.exists(path) and not force:
            total += os.path.getsize(path); continue
        if isinstance(m['src'], tuple): a = np.clip(gen(m['src'][1], m['px'], *m['src'][2:]), 0, 1)
        else: a = grade(load(m['src'], m['px']), m.get('gain', 1), m.get('tint', (1, 1, 1)), m.get('sat', 1))
        Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(path, quality=m.get('q', 80), optimize=True)
        total += os.path.getsize(path)
    print('kit textures: %d, %.0f KB' % (len(MATS), total / 1024))


if __name__ == '__main__':
    build(force=True)
