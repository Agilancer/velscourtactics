# Dungeon and crypt: what stands in the rooms the game builds from its own catacomb stone.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from common import door_leaf, bars

C = 'stone_crypt'; B = 'stone_slab'
T = ['dungeon', 'crypt']


@piece('crypt_wall_block', 'crypt', T + ['wall'], foot=[1, 1])
def _(p):
    p.box(B, (0, 0, 0), (1.0, 1.0, 0.3)); p.box(C, (0, 0, 0.3), (0.92, 0.92, 2.0)); p.box(B, (0, 0, 2.3), (1.0, 1.0, 0.2))


@piece('crypt_wall_long', 'crypt', T + ['wall'], foot=[2, 1])
def _(p):
    p.box(B, (0, 0, 0), (2.0, 1.0, 0.3)); p.box(C, (0, 0, 0.3), (2.0, 0.92, 2.0)); p.box(B, (0, 0, 2.3), (2.0, 1.0, 0.2))


def pillar_base(p, w=0.8):
    p.box(B, (0, 0, 0), (w, w, 0.22), bevel=0.02); p.box(B, (0, 0, 0.22), (w * 0.82, w * 0.82, 0.14), bevel=0.02)


@piece('crypt_pillar_round', 'crypt', T + ['pillar'], foot=[1, 1])
def _(p):
    pillar_base(p)
    p.lathe(C, (0, 0, 0.36), [(0.3, 0), (0.26, 0.1), (0.25, 2.0), (0.3, 2.1), (0.38, 2.24)], n=10, sharp=30)
    p.box(B, (0, 0, 2.6), (0.84, 0.84, 0.2), bevel=0.02)


@piece('crypt_pillar_square', 'crypt', T + ['pillar'], foot=[1, 1])
def _(p):
    pillar_base(p, 0.86)
    p.box(C, (0, 0, 0.36), (0.56, 0.56, 2.1), bevel=0.04)
    p.box(B, (0, 0, 2.46), (0.7, 0.7, 0.14), bevel=0.02); p.box(B, (0, 0, 2.6), (0.86, 0.86, 0.2), bevel=0.02)


@piece('crypt_pillar_broken', 'crypt', T + ['pillar', 'ruin'], foot=[1, 1])
def _(p):
    pillar_base(p)
    p.lathe(C, (0, 0, 0.36), [(0.3, 0), (0.26, 0.1), (0.25, 0.75), (0.2, 0.95), (0, 0.8)], n=10, sharp=30)
    p.cyl(C, (0.5, -0.38, 0.24), 0.25, 0.6, n=10, r=(90, 0, 60))
    p.rock(C, (-0.4, -0.45, 0), (0.35, 0.3, 0.22), seed=1, sub=1); p.rock(C, (0.1, 0.55, 0), (0.28, 0.25, 0.18), seed=2, sub=1)


@piece('crypt_arch', 'crypt', T + ['arch', 'passage'], foot=[2, 1])
def _(p):
    p.arch(C, (0, 0, 0), 2.0, 2.9, 0.6, 1.3, 2.35)
    for sx in (-1, 1): p.box(B, (sx * 0.83, 0, 0), (0.4, 0.72, 0.3)); p.box(B, (sx * 0.83, 0, 1.6), (0.38, 0.7, 0.12))
    p.box(B, (0, 0, 2.9), (2.1, 0.7, 0.14))


def doorway(p, pointed=False):
    p.arch(C, (0, 0, 0), 1.6, 2.5, 0.5, 1.0, 2.05, pointed=pointed); p.box(B, (0, 0, 2.5), (1.7, 0.6, 0.12))
    for sx in (-1, 1): p.box(B, (sx * 0.66, 0, 0), (0.32, 0.6, 0.25))


@piece('crypt_door_wood', 'crypt', T + ['door'], foot=[2, 1])
def _(p):
    doorway(p); door_leaf(p, (0, 0.05, 0), 1.0, 1.55, 'wood', bands=2); p.box('wood', (0, 0.08, 1.5), (1.0, 0.06, 0.55), grain=(0, 0, 1))


@piece('crypt_door_iron', 'crypt', T + ['door', 'locked'], foot=[2, 1])
def _(p):
    doorway(p); p.box('plate', (0, 0.05, 0), (1.0, 0.1, 2.05))
    for z in (0.3, 1.0, 1.7): p.box('iron', (0, -0.01, z), (1.0, 0.04, 0.1))
    p.lathe('bronze', (0.3, -0.03, 1.0), [(0, 0), (0.1, 0), (0.08, 0.05), (0, 0.06)], n=8, r=(90, 0, 0))


@piece('crypt_door_barred', 'crypt', T + ['door', 'bars', 'cell'], foot=[2, 1])
def _(p):
    doorway(p); bars(p, 'iron', -0.5, 0.5, 0.0, 2.0, 0.0, 6, rad=0.03)
    for z in (0.25, 1.05, 1.75): p.box('iron', (0, 0, z), (1.0, 0.05, 0.07))
    p.box('iron', (0.36, -0.05, 0.95), (0.16, 0.06, 0.22))


@piece('crypt_stair_down', 'crypt', T + ['stair', 'exit', 'down'], foot=[2, 3])
def _(p):
    p.arch(C, (0, 1.0, 0), 1.9, 1.9, 0.9, 1.2, 1.5); p.box(B, (0, 1.0, 1.9), (2.0, 1.0, 0.14))
    p.box('dark', (0, 1.1, 0.02), (1.2, 0.6, 1.46))
    for i in range(4): p.box(B, (0, -0.95 + i * 0.4, 0), (1.2, 0.4, 0.34 - i * 0.08))
    for sx in (-1, 1): p.box(C, (sx * 0.78, -0.3, 0), (0.34, 1.9, 0.6)); p.box(B, (sx * 0.78, -1.1, 0.6), (0.4, 0.4, 0.14))


@piece('crypt_stair_up', 'crypt', T + ['stair', 'up'], blocks=False, foot=[1, 2])
def _(p):
    p.stairs(B, (0, 0, 0), 1.0, 4, rise=0.25, run=0.5)
    for sx in (-1, 1): p.box(C, (sx * 0.56, 0, 0), (0.14, 2.0, 0.35))


def tomb(p, stone=B):
    p.box(stone, (0, 0, 0), (1.0, 2.0, 0.16), bevel=0.02); p.box(C, (0, 0, 0.16), (0.8, 1.8, 0.55), bevel=0.03)


@piece('crypt_sarcophagus_a', 'crypt', T + ['tomb', 'sarcophagus'], foot=[1, 2])
def _(p):
    tomb(p); p.box(B, (0, 0, 0.71), (0.9, 1.9, 0.16), bevel=0.04)


@piece('crypt_sarcophagus_b', 'crypt', T + ['tomb', 'sarcophagus'], foot=[1, 2])
def _(p):
    tomb(p, 'marble'); p.box('marble', (0, 0, 0.71), (0.9, 1.9, 0.1), bevel=0.02)
    p.roof('marble', (0, 0, 0.81), 1.84, 0.84, 0.24, r=90, hip=0.25)
    for sx in (-1, 1):
        for y in (-0.6, 0, 0.6): p.box(B, (sx * 0.42, y, 0.16), (0.08, 0.2, 0.55), bevel=0.02)


@piece('crypt_sarcophagus_open', 'crypt', T + ['tomb', 'sarcophagus', 'open', 'loot'], foot=[1, 2])
def _(p):
    p.box(B, (0, 0, 0), (1.0, 2.0, 0.16), bevel=0.02)
    for sx in (-1, 1): p.box(C, (sx * 0.35, 0, 0.16), (0.1, 1.8, 0.55))
    for sy in (-1, 1): p.box(C, (0, sy * 0.85, 0.16), (0.6, 0.1, 0.55))
    p.box('dark', (0, 0, 0.16), (0.6, 1.6, 0.2))
    p.tube('bone', [(-0.1, -0.5, 0.4), (0.1, 0.2, 0.4)], 0.035, n=4); p.tube('bone', [(0.12, -0.6, 0.4), (-0.05, -0.1, 0.42)], 0.03, n=4)
    p.rock('bone', (0, 0.5, 0.36), (0.2, 0.24, 0.18), seed=4, sub=1, rough=0.15)
    p.box(B, (0.66, 0.1, 0), (0.16, 1.9, 0.9), bevel=0.04, r=(0, -22, 4))


@piece('crypt_bone_pile', 'crypt', T + ['bones', 'clutter'], blocks=False, foot=[1, 1])
def _(p):
    p.rock('bone', (0, 0, 0), (0.9, 0.8, 0.3), seed=1, sub=2, rough=0.5, freq=2.5)
    for i in range(7):
        a = p.rng.random() * TAU; d = p.rng.random() * 0.35; l = 0.2 + p.rng.random() * 0.2; z = 0.1 + p.rng.random() * 0.2
        c = Vector((d * math.cos(a), d * math.sin(a), z)); t = Vector((math.cos(a * 3), math.sin(a * 3), 0.3)) * l
        p.tube('bone', [c - t, c + t], 0.03, n=4)
    for x, y in ((0.15, -0.2), (-0.25, 0.1)): p.rock('bone', (x, y, 0.2), (0.2, 0.22, 0.2), seed=x * 9, sub=1, rough=0.12, flat=0.1)


@piece('crypt_bone_heap', 'crypt', T + ['bones', 'clutter'], foot=[2, 2])
def _(p):
    p.rock('skulls', (0, 0, 0), (1.8, 1.6, 0.75), seed=5, sub=2, rough=0.55, freq=2.2, uvscale=0.8)
    for i in range(9):
        a = p.rng.random() * TAU; d = 0.3 + p.rng.random() * 0.5; z = 0.15 + (0.8 - d) * 0.6
        c = Vector((d * math.cos(a), d * math.sin(a), z)); t = Vector((math.cos(a * 5), math.sin(a * 5), 0.5)) * 0.25
        p.tube('bone', [c - t, c + t], 0.035, n=4)


@piece('crypt_ossuary_wall', 'crypt', T + ['wall', 'bones', 'ossuary'], foot=[2, 1])
def _(p):
    p.box(B, (0, 0, 0), (2.0, 1.0, 0.3)); p.box(C, (0, 0.1, 0.3), (2.0, 0.72, 2.0)); p.box(B, (0, 0, 2.3), (2.0, 1.0, 0.2))
    p.box('skulls', (0, -0.3, 0.3), (1.6, 0.14, 2.0), uvscale=0.8)
    for sx in (-1, 1): p.box(C, (sx * 0.9, -0.3, 0.3), (0.2, 0.22, 2.0))


@piece('crypt_niche_wall', 'crypt', T + ['wall', 'niches', 'ossuary'], foot=[2, 1])
def _(p):
    p.box(B, (0, 0, 0), (2.0, 1.0, 0.3)); p.box(C, (0, 0.1, 0.3), (2.0, 0.72, 2.0)); p.box(B, (0, 0, 2.3), (2.0, 1.0, 0.2))
    p.box('niches', (0, -0.3, 0.3), (1.8, 0.14, 1.8), fit=(-0.9, 0, 0.9, 1.8))
    p.box(C, (0, -0.3, 2.1), (2.0, 0.2, 0.2))


@piece('crypt_altar', 'crypt', T + ['altar', 'slab'], foot=[2, 1])
def _(p):
    p.box(B, (0, 0, 0), (2.0, 1.0, 0.14), bevel=0.02)
    for sx in (-1, 1): p.box(C, (sx * 0.6, 0, 0.14), (0.4, 0.7, 0.6), bevel=0.03)
    p.box(B, (0, 0, 0.74), (1.9, 0.95, 0.18), bevel=0.04)
    for x, h in ((-0.7, 0.16), (0.72, 0.1), (0.6, 0.2)):
        p.cyl('bone', (x, 0.2 if h > 0.12 else -0.1, 0.92), 0.035, h, n=5)
    p.lathe('bronze', (0, 0, 0.92), [(0, 0), (0.1, 0), (0.05, 0.04), (0.2, 0.12), (0.18, 0.12), (0, 0.06)], n=8)


@piece('crypt_candle_stand', 'crypt', T + ['candle', 'light'], light=dict(color='#ffb060', intensity=0.8, y=1.6), foot=[1, 1])
def _(p):
    p.lathe('iron', (0, 0, 0), [(0, 0), (0.22, 0), (0.2, 0.04), (0.04, 0.1), (0.03, 1.2), (0.06, 1.25), (0, 1.27)], n=6)
    for i, (dx, h) in enumerate(((-0.22, 0.0), (0, 0.16), (0.22, 0.0))):
        if dx: p.tube('iron', [(0, 0, 1.1), (dx * 0.6, 0, 1.08), (dx, 0, 1.2)], 0.02, n=4)
        z = 1.2 + h
        p.lathe('iron', (dx, 0, z), [(0, 0), (0.06, 0.03), (0, 0.03)], n=6)
        p.cyl('bone', (dx, 0, z + 0.03), 0.028, 0.16 + 0.04 * i, n=5)
        p.lathe('lamp', (dx, 0, z + 0.19 + 0.04 * i), [(0, 0), (0.025, 0.035), (0, 0.1)], n=4, smooth=False)


@piece('crypt_chains', 'crypt', T + ['chains', 'wall-dressing', 'grim'], blocks=False, foot=[1, 1])
def _(p):
    p.box(C, (0, 0.38, 0), (0.9, 0.2, 2.2)); p.box('iron', (0, 0.27, 1.85), (0.6, 0.04, 0.1))
    for sx in (-1, 1):
        p.ring('iron', (sx * 0.22, 0.22, 1.82), 0.06, 0.018, n=6, m=3, r=(90, 0, 0))
        p.chain('iron', (sx * 0.22, 0.2, 1.76), (sx * 0.26, 0.14, 0.9), rad=0.03)
        p.ring('iron', (sx * 0.26, 0.14, 0.8), 0.07, 0.022, n=6, m=3, r=(90, 0, 20))
    p.chain('iron', (0, 0.2, 1.8), (0.05, -0.1, 0.03), rad=0.03, links=22)


@piece('crypt_grate', 'crypt', T + ['grate', 'floor'], blocks=False, foot=[1, 1])
def _(p):
    for sx in (-1, 1): p.box(B, (sx * 0.44, 0, 0), (0.12, 1.0, 0.07))
    for sy in (-1, 1): p.box(B, (0, sy * 0.44, 0), (0.76, 0.12, 0.07))
    p.box('dark', (0, 0, 0), (0.76, 0.76, 0.02))
    for i in range(6): p.box('iron', (-0.31 + i * 0.125, 0, 0.02), (0.045, 0.78, 0.035))
    for y in (-0.2, 0.2): p.box('iron', (0, y, 0.03), (0.78, 0.045, 0.035))


@piece('crypt_lever', 'crypt', T + ['lever', 'switch'], foot=[1, 1])
def _(p):
    p.box(B, (0, 0, 0), (0.5, 0.6, 0.3), bevel=0.03); p.box('dark', (0, 0, 0.3), (0.08, 0.4, 0.01))
    p.tube('iron', [(0, 0, 0.25), (0, -0.28, 1.0)], 0.03, n=5); p.lathe('bronze', (0, -0.28, 1.0), [(0, -0.06), (0.06, 0), (0, 0.06)], n=6)
    p.cyl('iron', (-0.1, 0, 0.28), 0.05, 0.2, n=6, r=(0, 90, 0))


@piece('crypt_chest_large', 'crypt', T + ['chest', 'treasure', 'loot'], foot=[1, 1])
def _(p):
    p.box('wood', (0, 0, 0), (1.2, 0.7, 0.5), grain=(1, 0, 0), bevel=0.02)
    p.lathe('wood', (0, 0, 0.5), [(0, -0.6), (0.36, -0.6), (0.36, 0.6), (0, 0.6)], n=10, r=(0, 90, 0), arc=None, squash=1.0)
    for x in (-0.5, 0, 0.5):
        p.box('iron', (x, 0, 0), (0.09, 0.74, 0.52)); p.ring('iron', (x, 0, 0.5), 0.365, 0.03, n=10, m=4, r=(0, 90, 0), arc=180, start=0)
    p.box('bronze', (0, -0.37, 0.36), (0.16, 0.05, 0.2), bevel=0.01)
    for sx in (-1, 1): p.ring('iron', (sx * 0.62, 0, 0.3), 0.08, 0.02, n=6, m=3, r=(0, 90, 0))


def urn(p, pos, s=1.0, mat='sandstone', lid=True):
    p.lathe(mat, pos, [(0, 0), (0.12 * s, 0), (0.1 * s, 0.05 * s), (0.24 * s, 0.3 * s), (0.25 * s, 0.45 * s), (0.13 * s, 0.62 * s), (0.16 * s, 0.7 * s)] +
            ([(0.17 * s, 0.72 * s), (0.05 * s, 0.78 * s), (0.06 * s, 0.84 * s), (0, 0.85 * s)] if lid else [(0.12 * s, 0.69 * s), (0.1 * s, 0.6 * s), (0, 0.55 * s)]), n=8, uvscale=0.5)


@piece('crypt_urn_a', 'crypt', T + ['urn', 'clutter'], foot=[1, 1])
def _(p): urn(p, (0, 0, 0), 1.3, 'stone_slab')


@piece('crypt_urn_b', 'crypt', T + ['urn', 'clutter'], foot=[1, 1])
def _(p):
    p.lathe('bronze', (0, 0, 0), [(0, 0), (0.2, 0), (0.16, 0.08), (0.14, 0.3), (0.3, 0.6), (0.32, 0.85), (0.2, 1.0), (0.24, 1.08), (0.2, 1.06), (0, 0.95)], n=8)
    for sx in (-1, 1): p.ring('bronze', (sx * 0.3, 0, 0.82), 0.1, 0.02, n=6, m=3, r=(90, 0, 0))


@piece('crypt_urns', 'crypt', T + ['urn', 'clutter'], foot=[1, 1])
def _(p):
    urn(p, (-0.2, 0.15, 0), 1.0, 'stone_slab'); urn(p, (0.25, 0.1, 0), 0.8, 'sandstone', lid=False)
    p.lathe('sandstone', (0.05, -0.3, 0.14), [(0, 0), (0.11, 0), (0.2, 0.25), (0.21, 0.38), (0.16, 0.42)], n=8, r=(78, 0, 30), uvscale=0.5)


def rubble(p, mat, n, spread, big, seed):
    for i in range(n):
        a = p.rng.random() * TAU; d = p.rng.random() ** 0.7 * spread; s = big * (1.0 - 0.6 * d / spread) * (0.6 + 0.4 * p.rng.random())
        if i % 3 == 0: p.box(mat, (d * math.cos(a), d * math.sin(a), 0), (s, s * 0.7, s * 0.5), bevel=0.03, r=(p.rng.random() * 20, p.rng.random() * 20, p.rng.random() * 90))
        else: p.rock(mat, (d * math.cos(a), d * math.sin(a), 0), (s, s * 0.8, s * 0.55), seed=seed + i, sub=1, r=p.rng.random() * 90)


@piece('crypt_rubble_a', 'crypt', T + ['rubble', 'clutter'], blocks=False, foot=[1, 1])
def _(p): rubble(p, C, 8, 0.4, 0.45, 1)


@piece('crypt_rubble_b', 'crypt', T + ['rubble', 'clutter'], foot=[2, 2])
def _(p):
    p.rock(C, (0, 0, 0), (1.6, 1.4, 0.7), seed=8, sub=2, rough=0.4); rubble(p, C, 12, 0.85, 0.55, 20)


@piece('crypt_collapse', 'crypt', T + ['rubble', 'collapse', 'blocked'], foot=[2, 2])
def _(p):
    p.rock(C, (0, 0.2, 0), (1.9, 1.6, 1.0), seed=3, sub=2, rough=0.4); rubble(p, C, 10, 0.9, 0.5, 40)
    p.box(B, (-0.2, 0, 0.5), (1.5, 1.0, 0.2), r=(18, -24, 12), bevel=0.03); p.box(B, (0.5, 0.3, 0.6), (0.9, 0.8, 0.2), r=(-30, 20, 50), bevel=0.03)
    p.beam('wood_dark', (-0.9, -0.7, 0.05), (0.5, 0.4, 1.7), 0.18); p.beam('wood_dark', (0.9, -0.5, 0.1), (-0.3, 0.2, 1.2), 0.16)



@piece('crypt_statue_mourner', 'crypt', T + ['statue', 'mourner'], foot=[1, 1])
def _(p):
    p.box(B, (0, 0, 0), (0.92, 0.92, 0.42)); p.box(B, (0, 0, 0.42), (0.78, 0.78, 0.12))
    p.lathe(C, (0, 0, 0.54), [(0, 0), (0.38, 0), (0.35, 0.3), (0.28, 1.0), (0.23, 1.38), (0.2, 1.56), (0, 1.6)], n=12, squash=0.82, wobble=0.04)
    p.lathe(C, (0, -0.06, 2.0), [(0, 0), (0.17, 0.04), (0.21, 0.24), (0.17, 0.42), (0, 0.5)], n=9, r=(22, 0, 0))
    p.box('dark', (0, -0.2, 2.06), (0.19, 0.05, 0.22), r=(22, 0, 0), bevel=0)
    p.box(C, (0, -0.2, 1.45), (0.4, 0.22, 0.3), r=(18, 0, 0))
    for sx in (-1, 1): p.box(C, (sx * 0.24, -0.06, 1.32), (0.12, 0.2, 0.5), r=(10, sx * 6, 0))