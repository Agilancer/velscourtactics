# Volcanic country: basalt, slag, and fire that has not gone out.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU

T = ['volcanic', 'ash']


def columns(p, spec, rad=0.3):
    for i, (x, y, h) in enumerate(spec):
        p.lathe('basalt_cols', (x, y, 0), [(0, 0), (rad, 0), (rad, h), (rad * 0.8, h + 0.04), (0, h + 0.04)], n=6, smooth=False, phase=0.2 + (i % 2) * 0.1)


def hexgrid(n, rad, seed, peak):
    import random
    r = random.Random(seed); out = []
    for q in range(-n, n + 1):
        for s in range(-n, n + 1):
            x = rad * 1.74 * (q + s * 0.5); y = rad * 1.5 * s; d = math.hypot(x, y)
            if d > n * rad * 1.8: continue
            out.append((x, y, max(0.3, peak * (1 - d / (n * rad * 2.1)) * (0.55 + 0.6 * r.random()))))
    return out


@piece('volc_basalt_columns_a', 'volcanic', T + ['basalt', 'columns', 'rock'], foot=[1, 1])
def _(p): columns(p, hexgrid(1, 0.26, 1, 2.4), 0.26)


@piece('volc_basalt_columns_b', 'volcanic', T + ['basalt', 'columns', 'rock'], foot=[2, 2])
def _(p): columns(p, hexgrid(2, 0.3, 2, 3.6), 0.3)


@piece('volc_basalt_steps', 'volcanic', T + ['basalt', 'columns', 'rock', 'low'], foot=[2, 1])
def _(p): columns(p, [(x, y, h * 0.35) for x, y, h in hexgrid(2, 0.28, 5, 2.2) if abs(y) < 0.5], 0.28)


def lava_rock(p, pos, size, seed):
    x, y, z = pos
    p.rock('basalt', pos, size, seed=seed, sub=2, rough=0.4, freq=2.0)
    p.rock('lava', (x, y, z), (size[0] * 0.86, size[1] * 0.86, size[2] * 0.9), seed=seed + 0.37, sub=2, rough=0.4, freq=2.0)   # shows where the crust dips


@piece('volc_lava_rock_a', 'volcanic', T + ['lava', 'rock', 'light'], light=dict(color='#ff6a20', intensity=0.7, y=0.5), foot=[1, 1])
def _(p): lava_rock(p, (0, 0, 0), (0.95, 0.85, 0.75), 2)


@piece('volc_lava_rock_b', 'volcanic', T + ['lava', 'rock', 'light'], light=dict(color='#ff6a20', intensity=1.0, y=0.8), foot=[2, 2])
def _(p):
    lava_rock(p, (0, 0.1, 0), (1.6, 1.4, 1.3), 5); lava_rock(p, (0.6, -0.55, 0), (0.7, 0.6, 0.5), 7); p.rock('basalt', (-0.65, -0.5, 0), (0.5, 0.45, 0.35), seed=9, sub=1)


@piece('volc_vent', 'volcanic', T + ['vent', 'lava', 'hazard', 'light'], light=dict(color='#ff7a20', intensity=1.6, y=0.5), foot=[3, 2])
def _(p):
    pts = [(-1.45, -0.25), (-1.0, -0.05), (-0.62, -0.22), (-0.2, 0.05), (0.18, -0.08), (0.55, 0.2), (0.95, 0.1), (1.4, 0.32)]
    for k, ((x0, y0), (x1, y1)) in enumerate(zip(pts, pts[1:])):
        L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0)); m = ((x0 + x1) / 2, (y0 + y1) / 2)
        wide = 0.2 * math.sin((k + 0.5) / 7 * math.pi) + 0.05
        p.box('lava', (m[0], m[1], 0.0), (L + 0.08, wide, 0.03), r=a, bevel=0)
        for sd in (-1, 1):
            nx, ny = -math.sin(math.radians(a)) * sd, math.cos(math.radians(a)) * sd
            off = wide / 2 + 0.16
            p.crag('basalt', (m[0] + nx * off, m[1] + ny * off, -0.02), (L + 0.15, 0.32, 0.2 + 0.06 * ((k + sd) % 3)), seed=k * 2 + (sd > 0), rough=0.18, r=a, top=0.6)
    for i in range(6):
        a = i * 1.9 + 0.4; d = 0.75 + 0.2 * (i % 3)
        p.rock('basalt', (d * math.cos(a) * 1.3, d * math.sin(a) * 0.8, 0), (0.22, 0.2, 0.12), seed=i + 20, sub=1)


@piece('volc_charred_frame', 'volcanic', T + ['ruin', 'burnt', 'building'], foot=[3, 2])
def _(p):
    C = 'wood_char'
    for x, y, h in ((-1.3, -0.8, 2.2), (1.3, -0.8, 1.6), (-1.3, 0.8, 2.3), (1.3, 0.8, 2.2), (0, 0.8, 2.25)): p.beam(C, (x, y, 0), (x, y, h), 0.16)
    p.beam(C, (-1.3, 0.8, 2.2), (1.3, 0.8, 2.15), 0.15); p.beam(C, (-1.3, -0.8, 2.1), (-1.3, 0.8, 2.2), 0.15); p.beam(C, (-1.3, -0.8, 2.1), (0.4, -0.8, 2.0), 0.14)
    p.beam(C, (-1.3, 0, 3.1), (-1.3, -0.8, 2.15), 0.12); p.beam(C, (-1.3, 0, 3.1), (-1.3, 0.8, 2.25), 0.12); p.beam(C, (-1.3, 0, 3.1), (0.2, 0, 3.0), 0.12)
    p.beam(C, (1.3, 0.8, 2.15), (0.5, -0.3, 0.05), 0.13); p.beam(C, (0.9, -1.0, 0.07), (-0.6, -0.5, 0.1), 0.13)
    p.box('stone_keep', (0, 0, 0), (2.9, 1.9, 0.12)); p.rock('ash', (0.3, 0.1, 0.08), (1.6, 1.1, 0.3), seed=3, sub=2, rough=0.25)
    p.box('brick', (0.9, 0.5, 0.1), (0.6, 0.5, 1.4), taper=(0.9, 0.9))


@piece('volc_slag_heap', 'volcanic', T + ['slag', 'heap'], foot=[2, 2])
def _(p):
    p.rock('slag', (0, 0, 0), (1.9, 1.7, 0.9), seed=4, sub=2, rough=0.45, freq=2.2)
    for i in range(6):
        a = TAU * i / 6 + 0.2; p.rock('slag' if i % 2 else 'basalt', (0.8 * math.cos(a), 0.75 * math.sin(a), 0), (0.45, 0.4, 0.3), seed=i + 5, sub=1)
    p.rock('lava', (0.1, -0.2, 0.5), (0.5, 0.4, 0.35), seed=12, sub=1, rough=0.4)


@piece('volc_smelter', 'volcanic', T + ['smelter', 'furnace', 'fire', 'light'], light=dict(color='#ff7a2a', intensity=1.8, y=0.8), foot=[2, 2])
def _(p):
    p.box('stone_dark', (0, 0.4, 0), (1.9, 1.7, 0.4), bevel=0.03)
    p.lathe('brick', (0, 0.45, 0.4), [(0, 0), (0.78, 0), (0.7, 1.3), (0.45, 2.3), (0.5, 2.45), (0.34, 2.45), (0.3, 2.2), (0, 2.2)], n=10, sharp=30)
    for z in (0.8, 1.5, 2.2): p.ring('iron', (0, 0.45, 0.4 + z), 0.78 - 0.185 * z + (0.0 if z < 1.4 else -0.05), 0.035, n=10, m=4)
    p.arch('stone_dark', (0, -0.3, 0.4), 0.8, 0.75, 0.3, 0.46, 0.55); p.box('fire', (0, -0.22, 0.4), (0.46, 0.1, 0.5), uvscale=0.5)
    p.box('lava', (0, -0.7, 0.36), (0.26, 0.6, 0.06), uvscale=0.4); p.lathe('lava', (0, -1.0, 0.0), [(0, 0), (0.3, 0), (0, 0.06)], n=7)
    p.cyl('dark', (0, 0.45, 2.84), 0.33, 0.02, n=10)
    p.box('wood_dark', (0.95, -0.2, 0.4), (0.5, 0.4, 0.3)); p.rock('basalt', (0.95, -0.2, 0.65), (0.45, 0.36, 0.22), seed=3, sub=1)


@piece('volc_lava_pool', 'volcanic', T + ['lava', 'pool', 'hazard', 'light'], light=dict(color='#ff6a20', intensity=1.8, y=0.5), foot=[2, 2])
def _(p):
    p.cyl('lava', (0, 0, 0), 0.85, 0.06, n=12, squash=0.9)
    for i in range(10):
        a = TAU * i / 10; s = 0.32 + 0.2 * p.rng.random()
        p.rock('basalt', (0.88 * math.cos(a), 0.8 * math.sin(a), 0), (s * 1.3, s, s * 0.6), seed=i, sub=1, r=math.degrees(a) + 90)


@piece('volc_ash_drift', 'volcanic', T + ['ash', 'drift'], blocks=False, foot=[2, 1])
def _(p):
    p.rock('ash', (0, 0, 0), (2.0, 1.2, 0.35), seed=3, sub=2, rough=0.14, flat=0.3); p.beam('wood_char', (-0.6, -0.2, 0.1), (0.5, 0.3, 0.4), 0.12)
