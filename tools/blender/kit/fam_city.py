# The dead city: house fronts and their shells, and the furniture of streets.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from common import door_leaf, fire_bowl
from fam_crypt import rubble

T = ['city', 'town']


def storey(p, mat, w, d, z, h, x=0.0, sides='daub'):
    """One floor of a house: the timbered picture on the front and back, plain wall on the ends."""
    for sy in (-1, 1): p.box(mat, (x, sy * (d / 2 - 0.06), z), (w, 0.12, h), fit=(-w / 2, 0, w / 2, h))
    for sx in (-1, 1): p.box(sides, (x + sx * (w / 2 - 0.06), 0, z), (0.12, d - 0.24, h))


def door(p, x, y, mat='wood_dark'):
    door_leaf(p, (x, y, 0), 0.75, 1.65, mat, th=0.06, bands=2)
    p.box('beam', (x, y, 1.65), (0.95, 0.1, 0.12), grain=(1, 0, 0))
    for sx in (-1, 1): p.box('beam', (x + sx * 0.43, y, 0), (0.1, 0.1, 1.65), grain=(0, 0, 1))


@piece('city_house_front_a', 'city', T + ['house', 'building'], foot=[4, 2])
def _(p):
    storey(p, 'house_a', 4.0, 2.0, 0, 2.4); p.roof('roof_shingle', (0, 0, 2.4), 4.3, 2.5, 1.3); door(p, -1.0, -1.0)
    p.box('brick', (1.2, 0.3, 2.6), (0.45, 0.45, 1.4)); p.box('brick', (1.2, 0.3, 4.0), (0.55, 0.55, 0.1))


@piece('city_house_front_b', 'city', T + ['house', 'building', 'tall'], foot=[4, 2])
def _(p):
    storey(p, 'house_b', 4.0, 2.0, 0, 2.4); p.box('beam', (0, 0, 2.4), (4.2, 2.3, 0.14), grain=(1, 0, 0))
    storey(p, 'house_c', 4.2, 2.3, 2.54, 2.2); p.roof('roof_tile', (0, 0, 4.74), 4.5, 2.8, 1.5); door(p, 0.9, -1.0)
    for x in (-1.9, -0.6, 0.6, 1.9): p.box('beam', (x, -1.08, 2.2), (0.12, 0.2, 0.22))


@piece('city_house_front_c', 'city', T + ['house', 'building', 'narrow'], foot=[3, 2])
def _(p):
    storey(p, 'house_c', 3.0, 2.0, 0, 2.4, sides='plaster'); p.box('beam', (0, 0, 2.4), (3.1, 2.2, 0.12), grain=(1, 0, 0))
    storey(p, 'house_a', 3.1, 2.2, 2.52, 2.0, sides='plaster'); p.roof('roof_slate', (0, 0, 4.52), 2.6, 3.4, 1.9, r=90); door(p, -0.7, -1.0, 'wood')
    p.box('brick', (1.0, 0.5, 4.6), (0.45, 0.45, 1.8)); p.box('brick', (1.0, 0.5, 6.4), (0.55, 0.55, 0.1))


def shell(p, mat, w, d, heights, seed, char=True, sides='daub'):
    """A house with the roof gone: each wall broken off at its own height in steps."""
    import random
    r = random.Random(seed)
    def run(x0, y0, x1, y1, h, m, front):
        n = 4; L = math.hypot(x1 - x0, y1 - y0); a = math.degrees(math.atan2(y1 - y0, x1 - x0))
        for i in range(n):
            hh = max(0.35, h * (0.45 + 0.75 * r.random())); u = (i + 0.5) / n
            x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
            if front: p.box(m, (x, y, 0), (L / n, 0.14, hh), r=a, fit=(-L / 2 - (u - 0.5) * L, 0, L / 2 - (u - 0.5) * L, 2.4))
            else: p.box(m, (x, y, 0), (L / n, 0.14, hh), r=a)
    run(-w / 2, -d / 2 + 0.07, w / 2, -d / 2 + 0.07, heights[0], mat, True); run(-w / 2, d / 2 - 0.07, w / 2, d / 2 - 0.07, heights[1], mat, True)
    run(-w / 2 + 0.07, -d / 2, -w / 2 + 0.07, d / 2, heights[2], sides, False); run(w / 2 - 0.07, -d / 2, w / 2 - 0.07, d / 2, heights[3], sides, False)
    p.box('flags', (0, 0, 0), (w - 0.2, d - 0.2, 0.05))
    if char:
        p.beam('wood_char', (-w * 0.3, -d * 0.3, 0.05), (w * 0.2, d * 0.35, 1.3), 0.14); p.beam('wood_char', (w * 0.35, -d * 0.2, 0.08), (-w * 0.1, d * 0.1, 0.12), 0.14)


@piece('city_house_ruin_a', 'city', T + ['house', 'ruin', 'building'], foot=[4, 2])
def _(p):
    shell(p, 'house_a', 4.0, 2.0, (1.6, 2.4, 2.2, 1.2), 1); rubble(p, 'cobble', 7, 0.7, 0.4, 3)


@piece('city_house_ruin_b', 'city', T + ['house', 'ruin', 'building'], foot=[4, 2])
def _(p):
    shell(p, 'house_b', 4.0, 2.0, (2.4, 1.0, 1.4, 2.6), 2); p.box('brick', (-1.3, 0.4, 0), (0.6, 0.5, 3.4), taper=(0.85, 0.85)); rubble(p, 'brick', 6, 0.6, 0.35, 5)


@piece('city_house_ruin_c', 'city', T + ['house', 'ruin', 'building', 'narrow'], foot=[3, 2])
def _(p):
    shell(p, 'house_c', 3.0, 2.0, (0.9, 2.6, 1.8, 1.0), 3, sides='plaster'); rubble(p, 'cobble', 9, 0.8, 0.45, 9)
    p.beam('wood_char', (-1.4, 0.9, 2.2), (0.4, 0.9, 2.3), 0.14)


@piece('city_fountain', 'city', T + ['fountain', 'square', 'poi'], foot=[3, 3])
def _(p):
    S = 'stone_keep'
    p.lathe(S, (0, 0, 0), [(0, 0), (1.4, 0), (1.4, 0.16), (1.3, 0.16), (1.3, 0.55), (1.38, 0.62), (1.1, 0.62), (1.1, 0.3), (0, 0.3)], n=8, smooth=False, phase=math.pi / 8)
    p.cyl('water', (0, 0, 0.3), 1.09, 0.14, n=8, phase=math.pi / 8)
    p.lathe(S, (0, 0, 0.3), [(0.34, 0), (0.22, 0.2), (0.18, 1.0), (0.3, 1.15), (0.7, 1.35), (0.72, 1.45), (0.56, 1.45), (0.2, 1.3), (0, 1.3)], n=8, sharp=30)
    p.cyl('water', (0, 0, 1.6), 0.56, 0.1, n=8); p.lathe(S, (0, 0, 1.6), [(0.14, 0), (0.1, 0.5), (0.2, 0.62), (0.08, 0.8), (0, 0.82)], n=6)


@piece('city_statue_plinth', 'city', T + ['statue', 'plinth', 'square'], foot=[1, 1])
def _(p):
    S = 'marble'
    p.box(S, (0, 0, 0), (1.0, 1.0, 0.25), bevel=0.03); p.box(S, (0, 0, 0.25), (0.76, 0.76, 1.1), bevel=0.03); p.box(S, (0, 0, 1.35), (0.92, 0.92, 0.18), bevel=0.03)
    for sx, h in ((-1, 0.5), (1, 0.28)): p.lathe(S, (sx * 0.16, 0.05, 1.53), [(0.13, 0), (0.1, h * 0.8), (0.05, h + 0.06), (0, h - 0.05)], n=6, sharp=30)
    p.rock(S, (0.4, -0.55, 0), (0.36, 0.3, 0.28), seed=3, sub=1)


@piece('city_lamp', 'city', T + ['lamp', 'light', 'street'], light=dict(color='#ffc070', intensity=1.0, y=2.5), foot=[1, 1])
def _(p):
    p.lathe('iron', (0, 0, 0), [(0, 0), (0.16, 0), (0.14, 0.2), (0.06, 0.32), (0.045, 2.2), (0.08, 2.26), (0, 2.28)], n=6)
    p.tube('iron', [(0, 0, 2.2), (0, 0, 2.75), (0.14, 0, 2.95), (0.32, 0, 2.9), (0.36, 0, 2.78)], 0.025, n=4)
    p.lathe('lamp', (0.36, 0, 2.4), [(0, 0), (0.1, 0.03), (0.13, 0.28), (0, 0.3)], n=4, smooth=False, phase=math.pi / 4)
    p.lathe('iron', (0.36, 0, 2.68), [(0.16, 0), (0, 0.14)], n=4, smooth=False, phase=math.pi / 4); p.lathe('iron', (0.36, 0, 2.36), [(0, 0), (0.11, 0.04), (0, 0.05)], n=4, smooth=False, phase=math.pi / 4)


def wheel(p, pos, rad, r=None, mat='wood_dark'):
    from kitlib import _xf
    M = _xf(pos, r)
    p.ring(mat, pos, rad, 0.04, n=10, m=4, r=M.to_3x3().to_4x4())
    for i in range(4):
        a = math.pi * i / 4; d = Vector((math.cos(a), math.sin(a), 0)) * rad
        p.beam(mat, M @ (-d), M @ d, 0.04)
    p.lathe('iron', pos, [(0, -0.05), (0.06, -0.04), (0.06, 0.04), (0, 0.05)], n=6, r=M.to_3x3().to_4x4())


@piece('city_cart', 'city', T + ['cart', 'clutter', 'street'], foot=[2, 1])
def _(p):
    from mathutils import Matrix
    M = Matrix.Translation((0.5, 0, 0)) @ rot(0, -9, 0)
    p.box('wood', M @ Vector((0, 0, 0.5)), (1.7, 0.9, 0.07), r=M, grain=(1, 0, 0))
    for sy in (-1, 1): p.box('wood', M @ Vector((0, sy * 0.45, 0.57)), (1.7, 0.05, 0.32), r=M, grain=(1, 0, 0))
    p.box('wood', M @ Vector((0.83, 0, 0.57)), (0.05, 0.9, 0.32), r=M)
    for sy in (-1, 1):
        wheel(p, M @ Vector((0.25, sy * 0.54, 0.46)), 0.45, r=M @ rot(90, 0, 0)); p.beam('wood_dark', M @ Vector((-0.85, sy * 0.3, 0.5)), M @ Vector((-1.75, sy * 0.3, 0.52)), 0.06)
    p.rock('canvas', M @ Vector((0.2, 0, 0.56)), (0.9, 0.7, 0.4), seed=3, sub=1, rough=0.2); p.cyl('wood', M @ Vector((-0.5, 0.1, 0.57)), 0.2, 0.42, n=8)


@piece('city_stall', 'city', T + ['stall', 'market', 'street'], foot=[2, 1])
def _(p):
    for sx in (-1, 1):
        p.box('wood_dark', (sx * 0.95, -0.4, 0), (0.08, 0.08, 1.9)); p.box('wood_dark', (sx * 0.95, 0.4, 0), (0.08, 0.08, 2.2))
    p.sheet('canvas', [(-1.1, -0.6, 1.85), (1.1, -0.6, 1.85), (1.1, 0.5, 2.25), (-1.1, 0.5, 2.25)]); p.sheet('canvas', [(-1.1, -0.6, 1.85), (1.1, -0.6, 1.85), (1.1, -0.62, 1.65), (-1.1, -0.62, 1.65)])
    p.box('wood', (0, -0.1, 0.75), (2.0, 0.7, 0.07), grain=(1, 0, 0)); p.box('wood', (0, -0.42, 0), (1.9, 0.05, 0.75), grain=(1, 0, 0))
    p.box('wood_dark', (-0.5, -0.05, 0.82), (0.5, 0.4, 0.2)); p.rock('canvas', (0.4, -0.1, 0.8), (0.5, 0.4, 0.3), seed=2, sub=1, rough=0.15)
    p.cyl('wood', (0.7, 0.2, 0), 0.22, 0.6, n=8)


@piece('city_bridge', 'city', T + ['bridge', 'canal', 'walk'], blocks=False, foot=[2, 4], hang=True)
def _(p):
    S = 'stone_keep'
    p.box('setts', (0, 0, -0.25), (1.7, 4.0, 0.25))
    for sx in (-1, 1):
        p.arch(S, (sx * 0.85, 0, -1.8), 4.0, 1.8, 0.3, 2.8, 1.4, r=90); p.box(S, (sx * 0.9, 0, 0), (0.22, 4.0, 0.45)); p.box(S, (sx * 0.9, 0, 0.45), (0.3, 4.0, 0.1))
        for y in (-1.85, 1.85): p.box(S, (sx * 0.9, y, 0), (0.36, 0.36, 0.8), bevel=0.03)
    p.box(S, (0, 0, -0.5), (1.5, 4.0, 0.25))


@piece('city_sewer_grate', 'city', T + ['grate', 'sewer', 'floor', 'exit'], blocks=False, foot=[1, 1])
def _(p):
    p.lathe('stone_keep', (0, 0, 0), [(0.5, 0), (0.5, 0.08), (0.38, 0.08), (0.38, 0.02), (0, 0.02)], n=10, sharp=30); p.cyl('dark', (0, 0, 0.02), 0.37, 0.01, n=10)
    for i in range(5):
        x = -0.26 + i * 0.13; l = math.sqrt(max(0.01, 0.38 ** 2 - x * x)); p.box('rust', (x, 0, 0.03), (0.05, l * 2, 0.04))
    p.box('rust', (0, 0, 0.04), (0.74, 0.05, 0.04))


@piece('city_gibbet', 'city', T + ['gibbet', 'gallows', 'grim'], foot=[1, 1])
def _(p):
    p.box('stone_keep', (-0.3, 0, 0), (0.6, 0.6, 0.2), bevel=0.02); p.box('wood_dark', (-0.3, 0, 0.2), (0.16, 0.16, 3.0))
    p.beam('wood_dark', (-0.36, 0, 3.1), (0.55, 0, 3.1), 0.14); p.beam('wood_dark', (-0.3, 0, 2.3), (0.2, 0, 3.05), 0.09)
    p.tube('rope', [(0.4, 0, 3.05), (0.4, 0, 2.35)], 0.02, n=4); p.ring('rope', (0.4, 0, 2.2), 0.13, 0.02, n=8, m=3, r=(90, 0, 0), squash=1.0)


@piece('city_crates', 'city', T + ['crates', 'clutter'], foot=[1, 1])
def _(p):
    for (x, y, z, s, a) in ((-0.18, 0.1, 0, 0.55, 8), (0.3, -0.12, 0, 0.4, 50), (-0.15, 0.08, 0.55, 0.4, 30)):
        p.box('wood', (x, y, z), (s, s, s), r=a, grain=(0, 0, 1))
        for sz in (0.02, s - 0.07): p.box('wood_dark', (x, y, z + sz), (s + 0.03, s + 0.03, 0.05), r=a)


@piece('city_barrels', 'city', T + ['barrels', 'clutter'], foot=[1, 1])
def _(p):
    def barrel(pos, r=None):
        p.lathe('wood', pos, [(0, 0), (0.2, 0), (0.26, 0.3), (0.2, 0.6), (0.17, 0.6), (0.17, 0.56), (0, 0.56)], n=9, r=r)
        for z in (0.1, 0.5):
            from kitlib import _xf
            p.ring('iron', _xf(pos, r) @ Vector((0, 0, z)), 0.225, 0.015, n=9, m=3, r=_xf((0, 0, 0), r))
    barrel((-0.2, 0.15, 0)); barrel((0.26, 0.2, 0)); barrel((0.1, -0.25, 0.25), r=(90, 0, 70))


@piece('city_wall_low', 'city', T + ['wall', 'street'], foot=[2, 1])
def _(p):
    p.box('brick', (0, 0, 0), (2.0, 0.4, 1.3)); p.box('stone_keep', (0, 0, 1.3), (2.0, 0.5, 0.12)); p.box('stone_keep', (0, 0, 0), (2.0, 0.5, 0.2))
