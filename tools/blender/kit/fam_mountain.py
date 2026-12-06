# Mountain country: cliff and scree, snow, and the few things people built up there.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from common import rope_bridge
from fam_cave import boulders

K = 'rock_cliff'; G = 'rock'
T = ['mountain']


def strata(p, mat, w, d, h, n, seed, snow=False):
    """A cliff as stepped beds of rock, biggest at the foot, each top a ledge."""
    z = 0.0
    for i in range(n):
        u = i / n; hh = h / n * (1.15 if i % 2 else 0.85); ww = w * (1 - 0.4 * u); dd = d * (1 - 0.35 * u)
        ox = (p.rng.random() - 0.5) * w * 0.12; oy = d * 0.1 * u + (p.rng.random() - 0.5) * d * 0.08
        p.crag(mat, (ox, oy, z), (ww, dd, hh + 0.1), seed=seed + i, rough=0.16, taper=(0.86, 0.86), r=(p.rng.random() - 0.5) * 24)
        if snow and i == n - 1: p.crag('snow', (ox, oy, z + hh), (ww * 0.84, dd * 0.84, 0.22), seed=seed + 9, rough=0.1, taper=(0.8, 0.8))
        elif snow: p.crag('snow', (ox - ww * 0.3, oy - dd * 0.32, z + hh * 0.8), (ww * 0.4, dd * 0.3, 0.3), seed=seed + 5 + i, rough=0.1, taper=(0.6, 0.6))
        z += hh
    p.crag(mat, (w * 0.3, -d * 0.42, 0), (w * 0.4, d * 0.3, h * 0.16), seed=seed + 20, rough=0.2, taper=(0.7, 0.7), r=20)


def spire(p, mat, pos, w, h, seed, n=4, lean=(0.0, 0.0)):
    x, y, z = pos
    for i in range(n):
        u = i / n; hh = h / n; k = (1 - u) ** 0.8
        p.crag(mat, (x + lean[0] * u * h, y + lean[1] * u * h, z + h * u - 0.05), (w * (0.25 + 0.75 * k), w * 0.9 * (0.25 + 0.75 * k), hh + 0.1), seed=seed + i, rough=0.2,
               taper=(0.72, 0.72) if i < n - 1 else (0.2, 0.2), r=seed * 20 + i * 31, top=1.0)


@piece('mtn_cliff_a', 'mountain', T + ['cliff', 'rock'], foot=[2, 2])
def _(p): strata(p, K, 2.2, 2.0, 3.2, 4, 1)


@piece('mtn_cliff_b', 'mountain', T + ['cliff', 'rock'], foot=[3, 2])
def _(p): strata(p, K, 3.2, 2.1, 4.2, 5, 11)


@piece('mtn_cliff_snow', 'mountain', T + ['cliff', 'rock', 'snow'], foot=[2, 2])
def _(p): strata(p, K, 2.2, 2.0, 2.8, 3, 21, snow=True)


@piece('mtn_spire_a', 'mountain', T + ['spire', 'rock'], foot=[1, 1])
def _(p):
    spire(p, K, (0, 0, 0), 0.95, 3.4, 3); p.crag(K, (0.3, -0.3, 0), (0.45, 0.4, 0.5), seed=4, rough=0.2, taper=(0.6, 0.6))


@piece('mtn_spire_b', 'mountain', T + ['spire', 'rock'], foot=[2, 2])
def _(p):
    spire(p, K, (-0.25, 0.15, 0), 1.25, 4.8, 6, n=5, lean=(0.03, 0)); spire(p, K, (0.5, -0.3, 0), 0.8, 2.6, 9, n=3, lean=(0.05, -0.03))
    p.crag(K, (-0.5, -0.55, 0), (0.6, 0.5, 0.5), seed=8, rough=0.2, taper=(0.6, 0.6))


@piece('mtn_cairn', 'mountain', T + ['cairn', 'marker'], foot=[1, 1])
def _(p):
    z = 0.0
    for i, s in enumerate((0.8, 0.66, 0.54, 0.42, 0.3, 0.2)):
        h = s * 0.42; p.rock(G, ((p.rng.random() - 0.5) * 0.06, (p.rng.random() - 0.5) * 0.06, z - h * 0.15), (s, s * 0.9, h * 1.2), seed=i + 2, sub=1, rough=0.2, flat=0.15, r=i * 47)
        z += h * 0.85


@piece('mtn_rope_bridge', 'mountain', T + ['bridge', 'rope', 'chasm'], blocks=False, foot=[6, 1], hang=True)
def _(p): rope_bridge(p, 6.0, sag=0.55, missing=(9, 18))


@piece('mtn_pine_snag', 'mountain', T + ['tree', 'dead', 'snag'], foot=[1, 1])
def _(p):
    p.tube('bark', [(0, 0, 0), (0.04, 0.02, 1.2), (-0.03, 0.05, 2.4), (0.05, 0, 3.3)], 0.2, n=7, r2=0.05, uvscale=0.5)
    p.lathe('bark', (0, 0, 0), [(0.34, 0), (0.2, 0.3)], n=7, uvscale=0.5)
    for i, (z, a, l) in enumerate(((1.0, 20, 0.8), (1.5, 160, 0.9), (1.9, 250, 0.7), (2.3, 80, 0.6), (2.7, 200, 0.45), (0.7, 300, 0.4))):
        c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
        p.tube('bark', [(0, 0, z), (c * l * 0.6, s * l * 0.6, z + 0.05), (c * l, s * l, z - 0.12)], 0.05, n=4, r2=0.012, uvscale=0.5)


@piece('mtn_shrine', 'mountain', T + ['shrine', 'poi', 'neutral'], foot=[1, 1])
def _(p):
    p.box(G, (0, 0, 0), (1.0, 1.0, 0.2), bevel=0.03); p.box(G, (0, 0.05, 0.2), (0.8, 0.76, 0.18), bevel=0.03)
    p.arch('stone_keep', (0, 0.1, 0.38), 0.7, 1.05, 0.5, 0.42, 0.8); p.box('dark', (0, 0.2, 0.38), (0.42, 0.3, 0.78))
    p.roof('stone_slab', (0, 0.1, 1.43), 0.66, 0.9, 0.3, r=90)
    p.lathe('bronze', (0, -0.3, 0.38), [(0, 0), (0.06, 0), (0.04, 0.04), (0.12, 0.1), (0.1, 0.1), (0, 0.05)], n=7)
    for sx in (-1, 1): p.rock(G, (sx * 0.42, -0.42, 0), (0.22, 0.2, 0.3), seed=sx + 3, sub=1, flat=0.1)
    p.tube('rope', [(-0.33, -0.16, 1.4), (0, -0.2, 1.3), (0.33, -0.16, 1.4)], 0.012, n=3)
    for i, x in enumerate((-0.2, -0.07, 0.07, 0.2)): p.sheet('cloth_plain' if i % 2 else 'canvas', [(x - 0.05, -0.19, 1.34), (x + 0.05, -0.19, 1.34), (x + 0.05, -0.19, 1.16), (x - 0.05, -0.19, 1.14)])


@piece('mtn_watchtower_ruin', 'mountain', T + ['tower', 'ruin', 'poi'], foot=[2, 2])
def _(p):
    S = 'stone_keep'
    p.lathe(S, (0, 0, 0), [(0, 0), (1.02, 0), (0.92, 0.6), (0.9, 1.6), (0.7, 1.6), (0.7, 0.3), (0, 0.3)], n=12, sharp=30)
    p.lathe(S, (0, 0, 1.6), [(0.9, 0), (0.88, 1.5), (0.7, 1.5), (0.7, 0), (0.9, 0)], n=12, sharp=30, arc=210, phase=math.radians(20))
    p.lathe(S, (0, 0, 3.1), [(0.88, 0), (0.87, 1.1), (0.7, 1.1), (0.7, 0), (0.88, 0)], n=6, sharp=30, arc=100, phase=math.radians(70))
    p.box('dark', (0, -0.9, 0.0), (0.5, 0.1, 1.2)); p.box(S, (0, -0.94, 1.2), (0.7, 0.14, 0.14))
    for i, (x, y, s) in enumerate(((0.9, -0.8, 0.5), (1.0, -0.2, 0.35), (-0.9, -0.7, 0.4), (0.4, -1.0, 0.3))): p.rock(S, (x * 0.9, y * 0.9, 0), (s, s * 0.8, s * 0.5), seed=i, sub=1)
    p.beam('wood_dark', (-0.5, 0.2, 1.6), (0.6, -0.3, 1.75), 0.12)


@piece('mtn_pass_gate', 'mountain', T + ['gate', 'pass', 'passage'], foot=[4, 1])
def _(p):
    S = 'stone_keep'
    for sx in (-1, 1):
        p.box(S, (sx * 1.5, 0, 0), (1.0, 1.0, 0.5), taper=(0.92, 0.92)); p.box(S, (sx * 1.5, 0, 0.5), (0.86, 0.86, 2.6), taper=(0.9, 0.9), bevel=0.03)
        p.box(S, (sx * 1.5, 0, 3.1), (0.96, 0.96, 0.18)); p.rock('snow', (sx * 1.5, 0, 3.22), (0.9, 0.9, 0.22), seed=sx + 2, sub=1, rough=0.12)
        for i in range(5): p.box('wood', (sx * 1.02, -0.5 - i * 0.2, 0.05), (0.08, 0.19, 2.3 + 0.12 * (i % 2)), grain=(0, 0, 1), taper=(1, 0.6))
        for z in (0.5, 1.7): p.box('iron', (sx * 1.02, -0.9, z), (0.1, 1.0, 0.1))
    p.beam('wood_dark', (-1.9, 0, 3.45), (1.9, 0, 3.45), 0.26); p.beam('wood_dark', (-1.6, 0, 3.72), (1.6, 0, 3.72), 0.2)


@piece('mtn_snow_drift_a', 'mountain', T + ['snow', 'drift'], blocks=False, foot=[2, 1])
def _(p): p.rock('snow', (0, 0, 0), (2.0, 1.2, 0.4), seed=2, sub=2, rough=0.14, flat=0.3)


@piece('mtn_snow_drift_b', 'mountain', T + ['snow', 'drift'], blocks=False, foot=[2, 2])
def _(p):
    p.rock('snow', (0, 0.1, 0), (2.0, 1.8, 0.65), seed=5, sub=2, rough=0.16, flat=0.3); p.rock('snow', (0.5, -0.6, 0), (1.0, 0.7, 0.3), seed=6, sub=2, rough=0.14, flat=0.3)
    p.rock(G, (-0.5, -0.4, 0), (0.5, 0.45, 0.4), seed=7, sub=1)


@piece('mtn_boulder_snow', 'mountain', T + ['boulder', 'rock', 'snow'], foot=[2, 2])
def _(p): boulders(p, G, [(0, 0.1, 1.5, 1.3, 1.2), (0.6, -0.5, 0.7, 0.6, 0.5), (-0.6, -0.4, 0.4, 0.4, 0.3)], cap='snow')


@piece('mtn_boulders', 'mountain', T + ['boulder', 'rock'], foot=[2, 1])
def _(p): boulders(p, G, [(-0.35, 0, 1.1, 0.9, 0.85), (0.5, 0.1, 0.7, 0.65, 0.5), (0.2, -0.36, 0.35, 0.3, 0.25)])


@piece('mtn_eagle_nest', 'mountain', T + ['nest', 'rock', 'poi'], foot=[2, 2])
def _(p):
    p.crag(K, (0, 0, 0), (1.5, 1.4, 1.3), seed=12, rough=0.16, taper=(0.8, 0.8)); p.crag(K, (0, 0.05, 1.25), (1.15, 1.05, 1.25), seed=14, rough=0.16, taper=(0.9, 0.9), r=25)
    p.crag(K, (0.55, -0.5, 0), (0.7, 0.6, 0.9), seed=13, rough=0.2, taper=(0.6, 0.6))
    p.lathe('straw', (0, 0, 2.45), [(0, 0), (0.55, 0), (0.62, 0.2), (0.45, 0.28), (0.35, 0.14), (0, 0.1)], n=8, smooth=False)
    for i in range(12):
        a = TAU * i / 12 + p.rng.random() * 0.4
        c = Vector((0.5 * math.cos(a), 0.5 * math.sin(a), 2.62)); t = Vector((-math.sin(a + 0.4), math.cos(a + 0.4), p.rng.random() * 0.4 - 0.1)) * 0.3
        p.tube('wood_dark', [c - t, c + t], 0.022, n=3)
    for x, y in ((0.06, 0.05), (-0.1, -0.06)): p.lathe('bone', (x, y, 2.56), [(0, 0), (0.08, 0.06), (0.07, 0.16), (0, 0.22)], n=6)
