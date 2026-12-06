# Desert: sandstone ruins going under the dunes, red rock, salt, and the camps of whoever still crosses it.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from fam_crypt import urn

S = 'sandstone'; RR = 'rock_red'
T = ['desert']


def dune(p, pos, size, seed): p.rock('sand', pos, size, seed=seed, sub=2, rough=0.12, flat=0.3)


def column(p, pos, h, rad=0.3, r=None, cap=True, broken=False):
    prof = [(0, 0), (rad * 1.25, 0), (rad * 1.25, 0.12), (rad, 0.2), (rad * 0.9, h - (0.3 if cap else 0))]
    if cap: prof += [(rad * 1.3, h - 0.1), (rad * 1.3, h), (0, h)]
    elif broken: prof += [(rad * 0.5, h + 0.12), (0, h - 0.1)]
    else: prof += [(0, h - 0.3)]
    p.lathe(S, pos, prof, n=10, r=r, sharp=30)


@piece('desert_column_buried', 'desert', T + ['column', 'ruin'], foot=[2, 1])
def _(p):
    dune(p, (0, 0, 0), (2.1, 1.3, 0.45), 3)
    column(p, (-0.75, 0.05, 0.32), 2.2, r=(0, 66, 8), cap=True)


@piece('desert_column_standing', 'desert', T + ['column', 'ruin'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0, 0), (0.9, 0.9, 0.25), bevel=0.02); column(p, (0, 0, 0.25), 2.6)
    dune(p, (0.25, -0.3, 0), (0.9, 0.7, 0.3), 5)


@piece('desert_column_broken', 'desert', T + ['column', 'ruin'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0, 0), (0.9, 0.9, 0.25), bevel=0.02); column(p, (0, 0, 0.25), 1.2, cap=False, broken=True)
    p.cyl(S, (0.45, -0.4, 0.26), 0.27, 0.55, n=10, r=(90, 0, 50)); dune(p, (-0.3, -0.35, 0), (0.8, 0.6, 0.22), 6)


@piece('desert_obelisk', 'desert', T + ['obelisk', 'marker', 'poi'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0, 0), (1.0, 1.0, 0.3), bevel=0.03); p.box(S, (0, 0, 0.3), (0.76, 0.76, 0.3), bevel=0.02)
    p.box(S, (0, 0, 0.6), (0.56, 0.56, 3.6), taper=(0.62, 0.62)); p.lathe('bronze', (0, 0, 4.2), [(0.247, 0), (0, 0.45)], n=4, smooth=False, phase=math.pi / 4)


def mesa(p, w, d, h, seed, n=3):
    z = 0.0
    for i in range(n):
        u = i / n; hh = h / n; k = 1 - 0.22 * u
        p.crag(RR, ((p.rng.random() - 0.5) * 0.15, (p.rng.random() - 0.5) * 0.15, z), (w * k, d * k, hh + 0.06), seed=seed + i, rough=0.1, taper=(0.9, 0.9), r=(p.rng.random() - 0.5) * 16, top=0.2)
        z += hh
    p.crag(RR, (w * 0.38, -d * 0.4, 0), (w * 0.3, d * 0.3, h * 0.3), seed=seed + 7, rough=0.16, taper=(0.7, 0.7), r=15)
    dune(p, (-w * 0.3, -d * 0.42, 0), (w * 0.6, d * 0.4, h * 0.12), seed)


@piece('desert_mesa_a', 'desert', T + ['mesa', 'rock'], foot=[3, 3])
def _(p): mesa(p, 2.9, 2.7, 3.0, 1)


@piece('desert_mesa_b', 'desert', T + ['mesa', 'rock'], foot=[2, 2])
def _(p): mesa(p, 1.9, 1.8, 1.8, 11, n=2)


@piece('desert_hoodoo', 'desert', T + ['spire', 'rock'], foot=[1, 1])
def _(p):
    p.crag(RR, (0, 0, 0), (0.9, 0.85, 1.0), seed=2, rough=0.14, taper=(0.6, 0.6)); p.crag(RR, (0, 0, 0.95), (0.5, 0.48, 1.3), seed=3, rough=0.14, taper=(0.8, 0.8))
    p.crag('rock_sand', (0.03, 0, 2.2), (0.95, 0.9, 0.5), seed=4, rough=0.14, taper=(0.75, 0.75))


@piece('desert_rock_arch', 'desert', T + ['arch', 'rock', 'passage'], foot=[4, 1])
def _(p):
    p.crag(RR, (-1.5, 0, 0), (1.0, 1.0, 2.6), seed=1, rough=0.14, taper=(0.75, 0.9)); p.crag(RR, (1.5, 0, 0), (0.9, 0.95, 2.3), seed=2, rough=0.14, taper=(0.8, 0.9))
    p.crag(RR, (0, 0, 2.2), (4.0, 1.0, 0.9), seed=3, rough=0.12, taper=(0.9, 0.9)); p.crag('rock_sand', (0.2, 0, 3.05), (2.6, 0.8, 0.4), seed=4, rough=0.12, taper=(0.8, 0.8))
    dune(p, (-1.3, -0.5, 0), (1.2, 0.8, 0.3), 8)


@piece('desert_tent', 'desert', T + ['tent', 'camp'], foot=[3, 2])
def _(p):
    R = [(-1.2, 0, 1.75), (1.2, 0, 1.75)]
    for (x, y, z) in R: p.cyl('wood_dark', (x, y, 0), 0.05, z + 0.2, n=5)
    for sy in (-1, 1):
        p.sheet('canvas', [(-1.3, 0, 1.75), (1.3, 0, 1.75), (1.45, sy * 1.0, 0.0), (-1.45, sy * 1.0, 0.0)])
    p.sheet('canvas', [(1.3, 0, 1.75), (1.45, 1.0, 0), (1.45, 0.15, 0)]); p.sheet('canvas', [(-1.3, 0, 1.75), (-1.45, 1.0, 0), (-1.45, -1.0, 0)])
    p.sheet('dark', [(1.3, -0.02, 1.7), (1.44, -0.12, 0.02), (1.44, -0.95, 0.02)])
    for sx in (-1, 1):
        for sy in (-1, 1): p.tube('rope', [(sx * 1.3, 0, 1.75), (sx * 1.75, sy * 0.5, 0.02)], 0.012, n=3)
    p.box('stripes', (0.3, -1.12, 0), (1.3, 0.5, 0.03)); urn(p, (-0.9, -1.15, 0), 0.7)


@piece('desert_awning', 'desert', T + ['awning', 'market', 'camp'], foot=[3, 2])
def _(p):
    for sx in (-1, 1):
        p.cyl('wood_dark', (sx * 1.3, -0.8, 0), 0.05, 1.9, n=5); p.cyl('wood_dark', (sx * 1.3, 0.8, 0), 0.05, 2.3, n=5)
    for i in range(4):
        x0, x1 = -1.4 + i * 0.7, -1.4 + (i + 1) * 0.7; s0, s1 = 0.12 * math.sin(i / 4 * math.pi), 0.12 * math.sin((i + 1) / 4 * math.pi)
        p.sheet('stripes', [(x0, -0.95, 1.86 - s0), (x1, -0.95, 1.86 - s1), (x1, 0.9, 2.3 - s1), (x0, 0.9, 2.3 - s0)])
    p.box('wood', (0, 0.3, 0), (2.0, 0.6, 0.7), grain=(1, 0, 0)); p.box('canvas', (0, 0.3, 0.7), (2.1, 0.7, 0.03))
    urn(p, (-0.6, 0.3, 0.73), 0.5, lid=False); urn(p, (0.1, 0.35, 0.73), 0.4); p.lathe('bronze', (0.65, 0.3, 0.73), [(0, 0), (0.18, 0.02), (0.2, 0.06), (0, 0.04)], n=8)
    p.box('wood_dark', (1.0, -0.5, 0), (0.45, 0.45, 0.4)); p.rock('canvas', (-1.0, -0.45, 0), (0.5, 0.4, 0.4), seed=3, sub=1, rough=0.15)


@piece('desert_well', 'desert', T + ['well', 'oasis'], foot=[2, 1])
def _(p):
    p.lathe(S, (-0.3, 0, 0), [(0, 0), (0.62, 0), (0.58, 0.55), (0.42, 0.55), (0.42, 0.35), (0, 0.35)], n=10, sharp=35); p.cyl('water', (-0.3, 0, 0.36), 0.41, 0.02, n=10)
    p.beam('wood_dark', (0.75, 0, 0), (0.75, 0, 1.7), 0.12); p.beam('wood', (1.2, 0, 1.25), (-0.35, 0, 2.1), 0.09)
    p.rock(S, (1.2, 0, 1.08), (0.3, 0.26, 0.3), seed=2, sub=1, flat=0.05); p.tube('rope', [(-0.33, 0, 2.08), (-0.3, 0, 0.9)], 0.015, n=3)
    p.lathe('wood', (-0.3, 0, 0.7), [(0, 0), (0.09, 0), (0.11, 0.2), (0.09, 0.2), (0.08, 0.04), (0, 0.04)], n=7)


@piece('desert_arch', 'desert', T + ['arch', 'ruin', 'passage'], foot=[3, 1])
def _(p):
    p.arch(S, (0, 0, 0), 3.0, 3.3, 0.8, 1.6, 2.6)
    for sx in (-1, 1): p.box(S, (sx * 1.15, 0, 0), (0.8, 0.96, 0.4)); p.box(S, (sx * 1.15, 0, 2.0), (0.76, 0.92, 0.14))
    p.box(S, (-0.4, 0, 3.3), (2.3, 0.9, 0.2)); p.box(S, (-0.9, 0, 3.5), (1.1, 0.8, 0.25), bevel=0.03)
    dune(p, (1.3, -0.5, 0), (1.1, 0.9, 0.4), 4)


@piece('desert_statue_feet', 'desert', T + ['statue', 'ruin', 'poi', 'colossal'], foot=[3, 2])
def _(p):
    p.box(S, (0, 0.1, 0), (2.8, 1.8, 0.5), bevel=0.03)
    for sx, h in ((-1, 2.4), (1, 1.4)):
        p.box(S, (sx * 0.62, -0.25, 0.5), (0.66, 1.25, 0.34), bevel=0.07, taper=(0.85, 0.8), lean=(0, 0.1))     # the foot, toes forward
        p.box(S, (sx * 0.62, 0.3, 0.5), (0.5, 0.56, h * 0.62), bevel=0.06, taper=(1.25, 1.2))                  # shin, widening to the calf
        p.box(S, (sx * 0.62, 0.3, 0.5 + h * 0.62), (0.62, 0.66, h * 0.38), bevel=0.06, taper=(0.9, 0.9))       # the knee
        p.crag(S, (sx * 0.62, 0.3, 0.45 + h), (0.5, 0.52, 0.22), seed=sx + 3, rough=0.3, taper=(0.5, 0.5), top=1)
    p.box(S, (0, 0.72, 0.5), (1.9, 0.3, 1.0), taper=(0.9, 1))
    p.rock(S, (1.2, -0.95, 0), (0.7, 0.6, 0.5), seed=3, sub=2, rough=0.2); dune(p, (-0.9, -0.85, 0), (1.6, 0.9, 0.5), 2)


@piece('desert_ribs', 'desert', T + ['bones', 'ribs', 'grim'], blocks=False, foot=[3, 2])
def _(p):
    p.tube('bone', [(-1.4, 0, 0.12), (-0.5, 0.03, 0.2), (0.5, 0, 0.2), (1.4, -0.03, 0.08)], 0.09, n=6, r2=0.05)
    for i in range(6):
        x = -1.0 + i * 0.4; s = 1.0 - abs(i - 2.2) * 0.14
        for sy in (-1, 1):
            if i == 4 and sy == 1: continue
            p.tube('bone', [(x, sy * 0.05, 0.2), (x + 0.03, sy * 0.5 * s, 0.75 * s), (x + 0.06, sy * 0.72 * s, 1.35 * s), (x + 0.08, sy * 0.4 * s, 1.75 * s)], 0.05, n=5, r2=0.02)
    dune(p, (0.2, 0.1, 0), (2.6, 1.3, 0.16), 7)


@piece('desert_salt_pillar_a', 'desert', T + ['salt', 'pillar'], foot=[1, 1])
def _(p):
    p.crag('salt', (0, 0, 0), (0.8, 0.75, 0.8), seed=3, rough=0.16, taper=(0.65, 0.65)); p.crag('salt', (0.03, 0, 0.75), (0.5, 0.46, 1.0), seed=4, rough=0.18, taper=(0.75, 0.75), r=30)
    p.crag('salt', (0, 0.03, 1.7), (0.4, 0.36, 0.55), seed=5, rough=0.2, taper=(0.4, 0.4), r=10, top=1)


@piece('desert_salt_pillar_b', 'desert', T + ['salt', 'pillar'], foot=[2, 1])
def _(p):
    for i, (x, y, w, h) in enumerate(((-0.5, 0, 0.7, 1.6), (0.3, 0.1, 0.55, 1.05), (0.7, -0.2, 0.4, 0.6))):
        p.crag('salt', (x, y, 0), (w, w * 0.9, h * 0.5), seed=i * 3, rough=0.16, taper=(0.7, 0.7)); p.crag('salt', (x, y, h * 0.45), (w * 0.62, w * 0.56, h * 0.55), seed=i * 3 + 1, rough=0.2, taper=(0.35, 0.35), top=1)


@piece('desert_dune', 'desert', T + ['dune', 'sand'], blocks=False, foot=[4, 3])
def _(p):
    # a barchan: the wind comes from the front, the long back slope rises to a curved crest, the slip face falls
    # steep behind it and its horns trail off downwind
    H = 0.8
    def h(u, v):
        crest = -0.08 + 0.6 * u * u
        side = max(0.0, 1 - abs(u)) ** 0.55
        if v < crest: return H * side * max(0.0, (v + 1) / (crest + 1)) ** 1.5
        return H * side * max(0.0, 1 - (v - crest) / 0.2)
    p.field('sand', (0, 0, 0), 4.0, 3.0, h, nx=24, ny=20)


@piece('desert_jars', 'desert', T + ['jars', 'clutter', 'loot'], foot=[1, 1])
def _(p):
    urn(p, (-0.2, 0.15, 0), 1.0); urn(p, (0.24, 0.12, 0), 0.75, lid=False); urn(p, (0.02, -0.26, 0), 0.6)
