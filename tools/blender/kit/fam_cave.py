# Caves: living rock, crystal that gives light, fungus, and what things that live there leave behind.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from common import rope_bridge

R = 'rock_cave'
T = ['cave']


def spike(p, mat, pos, rad, h, seed, lean=(0, 0), down=False):
    """A stalagmite (or, turned over, a stalactite): a lumpy tapering cone."""
    n = 7; prof = [(0, 0)]
    for i in range(6):
        u = i / 5; prof.append((rad * (1 - u) ** 1.25 * (1 + 0.14 * math.sin(seed * 7 + i * 2.1)) + 0.012, h * u * 0.97))
    prof.append((0, h))
    p.lathe(mat, pos, prof, n=n, smooth=False, r=(180 + lean[0], lean[1], seed * 40) if down else (lean[0], lean[1], seed * 40), phase=seed)


@piece('cave_stalagmite_a', 'cave', T + ['stalagmite', 'rock'], foot=[1, 1])
def _(p):
    spike(p, R, (0, 0, 0), 0.34, 2.1, 1); spike(p, R, (0.26, -0.12, 0), 0.18, 0.8, 2); spike(p, R, (-0.2, 0.18, 0), 0.14, 0.55, 3)


@piece('cave_stalagmite_b', 'cave', T + ['stalagmite', 'rock'], foot=[1, 1])
def _(p):
    for i, (x, y, r_, h) in enumerate(((-0.2, 0.1, 0.24, 1.3), (0.18, -0.1, 0.22, 1.0), (0.05, 0.28, 0.16, 0.7), (-0.1, -0.28, 0.14, 0.5), (0.34, 0.2, 0.1, 0.4))):
        spike(p, R, (x, y, 0), r_, h, i + 4, lean=((i % 3 - 1) * 4, (i % 2) * 5))


@piece('cave_stalagmite_c', 'cave', T + ['stalagmite', 'rock'], foot=[2, 2])
def _(p):
    p.rock(R, (0, 0, 0), (1.7, 1.5, 0.5), seed=2, sub=2, rough=0.3)
    for i, (x, y, r_, h) in enumerate(((0, 0.1, 0.42, 3.0), (-0.5, -0.2, 0.3, 1.7), (0.5, -0.25, 0.26, 1.3), (0.4, 0.4, 0.2, 0.9), (-0.45, 0.4, 0.2, 1.0))):
        spike(p, R, (x, y, 0.15), r_, h, i + 9, lean=((i % 3 - 1) * 3, (i % 2) * 4))


@piece('cave_stalactite_a', 'cave', T + ['stalactite', 'ceiling', 'rock'], blocks=False, foot=[1, 1], hang=True)
def _(p):
    spike(p, R, (0, 0, 0), 0.3, 1.7, 1, down=True); spike(p, R, (0.24, 0.1, 0), 0.16, 0.8, 2, down=True); spike(p, R, (-0.2, -0.15, 0), 0.14, 0.6, 3, down=True)


@piece('cave_stalactite_b', 'cave', T + ['stalactite', 'ceiling', 'rock'], blocks=False, foot=[2, 1], hang=True)
def _(p):
    for i, (x, y, r_, h) in enumerate(((-0.7, 0, 0.2, 0.9), (-0.3, 0.1, 0.26, 1.5), (0.1, -0.1, 0.22, 1.1), (0.45, 0.05, 0.28, 1.9), (0.8, 0, 0.16, 0.7))):
        spike(p, R, (x, y, 0), r_, h, i + 5, down=True)


@piece('cave_column', 'cave', T + ['column', 'rock'], foot=[1, 1])
def _(p):
    prof = [(0, 0), (0.6, 0), (0.5, 0.2), (0.38, 0.6), (0.3, 1.05), (0.23, 1.5), (0.27, 1.72), (0.22, 1.95), (0.29, 2.45), (0.41, 2.85), (0.58, 3.15), (0.62, 3.25), (0, 3.25)]
    p.lathe(R, (0, 0, 0), prof, n=18, smooth=True, sharp=75, flute=(7, 0.3), wobble=0.14)
    p.rock(R, (0, 0, 3.05), (1.25, 1.15, 0.5), seed=4, sub=2, rough=0.3, flat=0.3)
    for i in range(5):
        a = TAU * i / 5 + 0.3
        spike(p, R, (0.5 * math.cos(a), 0.5 * math.sin(a), 0), 0.15, 0.35 + 0.12 * (i % 3), i + 3, lean=((i % 3 - 1) * 8, (i % 2) * 6))
    for i in range(4):
        a = TAU * i / 4 + 1.0
        spike(p, R, (0.5 * math.cos(a), 0.5 * math.sin(a), 3.1), 0.12, 0.45 + 0.1 * (i % 2), i + 11, down=True)


@piece('cave_rock_arch', 'cave', T + ['arch', 'rock', 'passage'], foot=[3, 1])
def _(p):
    p.rock(R, (-1.15, 0, 0), (0.95, 1.0, 2.6), seed=1, sub=2, rough=0.3, flat=0.1, spike=0.0)
    p.rock(R, (1.15, 0, 0), (0.9, 0.95, 2.4), seed=2, sub=2, rough=0.3, flat=0.1)
    p.rock(R, (0, 0, 1.95), (3.3, 1.05, 1.1), seed=3, sub=2, rough=0.3, flat=0.2)
    p.rock(R, (-0.9, -0.5, 0), (0.5, 0.4, 0.3), seed=4, sub=1)


def boulders(p, mat, spec, cap=None):
    for i, (x, y, sx, sy, sz) in enumerate(spec):
        p.rock(mat, (x, y, 0), (sx, sy, sz), seed=i * 3 + sx * 7, sub=2 if sx > 0.7 else 1, rough=0.32, r=i * 50)
        if cap and sx > 0.5: p.rock(cap, (x, y, sz * 0.72), (sx * 0.8, sy * 0.8, sz * 0.36), seed=i + 30, sub=2, rough=0.15, r=i * 50)


@piece('cave_boulders_a', 'cave', T + ['boulder', 'rock'], foot=[1, 1])
def _(p): boulders(p, R, [(0, 0.05, 0.85, 0.75, 0.7), (0.32, -0.3, 0.35, 0.3, 0.25)])


@piece('cave_boulders_b', 'cave', T + ['boulder', 'rock'], foot=[2, 1])
def _(p): boulders(p, R, [(-0.4, 0, 1.0, 0.9, 0.9), (0.45, 0.1, 0.8, 0.7, 0.55), (0.1, -0.38, 0.4, 0.3, 0.3)])


@piece('cave_boulders_c', 'cave', T + ['boulder', 'rock'], foot=[2, 2])
def _(p): boulders(p, R, [(0, 0.2, 1.6, 1.4, 1.5), (-0.6, -0.5, 0.7, 0.6, 0.5), (0.6, -0.55, 0.6, 0.5, 0.4), (0.75, 0.5, 0.4, 0.4, 0.3)])


def crystals(p, mat, spec, base=R):
    p.rock(base, (0, 0, 0), (max(0.5, max(abs(s[0]) for s in spec) * 2 + 0.4), max(0.5, max(abs(s[1]) for s in spec) * 2 + 0.4), 0.22), seed=len(spec), sub=1, rough=0.3)
    for i, (x, y, rad, h, tx, ty) in enumerate(spec):
        p.crystal(mat, (x, y, 0.05), rad, h, n=5 + i % 2, r=(tx, ty, i * 37))


BIG = [(0, 0, 0.22, 1.7, 4, -3), (0.24, -0.1, 0.15, 1.1, 10, 24), (-0.25, 0.05, 0.16, 1.2, -6, -26), (0.05, 0.25, 0.13, 0.9, -28, 4), (-0.1, -0.28, 0.12, 0.7, 30, -8), (0.3, 0.2, 0.09, 0.5, -20, 30)]
SMALL = [(0, 0, 0.13, 0.75, 6, 8), (0.16, -0.08, 0.09, 0.5, 14, 30), (-0.14, 0.08, 0.1, 0.55, -12, -28), (0.02, -0.18, 0.07, 0.35, 34, 0)]
for kind, col, lum in (('ice', '#9fdcff', 0.9), ('amethyst', '#b070ff', 0.8), ('amber', '#ffb040', 0.9)):
    def _a(p, kind=kind): crystals(p, 'crystal_' + kind, BIG)
    def _b(p, kind=kind): crystals(p, 'crystal_' + kind, SMALL)
    piece('cave_crystal_%s_a' % kind, 'cave', T + ['crystal', kind, 'light'], light=dict(color=col, intensity=lum, y=1.0), foot=[1, 1])(_a)
    piece('cave_crystal_%s_b' % kind, 'cave', T + ['crystal', kind, 'light'], blocks=False, light=dict(color=col, intensity=lum * 0.5, y=0.5), foot=[1, 1])(_b)


def mushroom(p, pos, h, capr, lean=0, turn=0):
    x, y, z = pos; M = rot(lean, 0, turn)
    p.lathe('stem', pos, [(0, 0), (capr * 0.3, 0), (capr * 0.2, h * 0.3), (capr * 0.16, h * 0.9), (0, h * 0.9)], n=7, r=M)
    top = Vector(pos) + M @ Vector((0, 0, h * 0.82))
    p.lathe('cap', top, [(capr * 0.25, -0.02 * h), (capr, 0), (capr * 0.92, capr * 0.22), (capr * 0.6, capr * 0.5), (capr * 0.2, capr * 0.62), (0, capr * 0.64)], n=9, r=M)
    p.lathe('stem', top, [(capr * 0.96, 0), (capr * 0.2, 0.02)], n=9, r=M)                      # the gills, from below


@piece('cave_mushroom_s', 'cave', T + ['mushroom', 'fungus'], blocks=False, foot=[1, 1])
def _(p):
    for i, (x, y, h, c) in enumerate(((0, 0.1, 0.6, 0.24), (0.25, -0.12, 0.4, 0.17), (-0.22, -0.1, 0.32, 0.14), (-0.1, 0.34, 0.24, 0.1), (0.3, 0.26, 0.2, 0.09))):
        mushroom(p, (x, y, 0), h, c, lean=(i % 3 - 1) * 8, turn=i * 70)


@piece('cave_mushroom_m', 'cave', T + ['mushroom', 'fungus'], foot=[1, 1])
def _(p):
    mushroom(p, (0, 0.05, 0), 1.5, 0.52, lean=5); mushroom(p, (0.32, -0.25, 0), 0.7, 0.26, lean=-10, turn=120); mushroom(p, (-0.3, -0.2, 0), 0.45, 0.18, lean=8, turn=220)


@piece('cave_mushroom_l', 'cave', T + ['mushroom', 'fungus', 'giant'], light=dict(color='#c080ff', intensity=0.5, y=2.4), foot=[2, 2])
def _(p):
    mushroom(p, (0, 0.1, 0), 3.2, 1.1, lean=4); mushroom(p, (0.6, -0.5, 0), 1.3, 0.42, lean=-12, turn=100); mushroom(p, (-0.6, -0.4, 0), 0.8, 0.3, lean=10, turn=200)
    p.rock(R, (0, 0.1, 0), (0.9, 0.9, 0.25), seed=4, sub=1)


def mouth(p, mat, w=3.0, h=2.6, props=False):
    """A way into the dark: a mass of rock, a black throat, and the rocks that frame it."""
    p.rock(mat, (0, 0.55, 0), (w + 0.4, 1.7, h + 0.4), seed=5, sub=3, rough=0.28, flat=0.12)
    p.box('dark', (0, -0.3, 0), (w * 0.56, 0.9, h * 0.74), taper=(0.8, 1))
    p.rock(mat, (-w * 0.39, -0.45, 0), (w * 0.3, 1.0, h * 0.86), seed=6, sub=2, rough=0.3, flat=0.1)
    p.rock(mat, (w * 0.39, -0.45, 0), (w * 0.3, 1.0, h * 0.8), seed=7, sub=2, rough=0.3, flat=0.1)
    p.rock(mat, (0, -0.3, h * 0.68), (w * 1.0, 1.25, h * 0.42), seed=8, sub=2, rough=0.3, flat=0.2)
    p.rock(mat, (-w * 0.5, -0.9, 0), (0.6, 0.5, 0.4), seed=9, sub=1); p.rock(mat, (w * 0.52, -0.85, 0), (0.45, 0.4, 0.3), seed=10, sub=1)
    if props:
        for sx in (-1, 1): p.beam('wood_dark', (sx * w * 0.24, -0.86, 0), (sx * w * 0.2, -0.86, h * 0.66), 0.16)
        p.beam('wood_dark', (-w * 0.3, -0.86, h * 0.66), (w * 0.3, -0.86, h * 0.66), 0.18)


@piece('cave_mouth', 'cave', T + ['entrance', 'exit', 'rock'], foot=[3, 2])
def _(p): mouth(p, R)


@piece('cave_rope_bridge', 'cave', T + ['bridge', 'rope', 'chasm'], blocks=False, foot=[4, 1], hang=True)
def _(p): rope_bridge(p, 4.0, missing=(7,))


@piece('cave_bone_nest', 'cave', T + ['nest', 'bones', 'lair'], foot=[2, 2])
def _(p):
    p.lathe('straw', (0, 0, 0), [(0, 0), (0.95, 0), (0.85, 0.3), (0.6, 0.38), (0.45, 0.16), (0, 0.12)], n=9, smooth=False)
    for i in range(16):
        a = TAU * i / 16 + p.rng.random() * 0.3; r0 = 0.55 + p.rng.random() * 0.3
        c = Vector((r0 * math.cos(a), r0 * math.sin(a), 0.25 + p.rng.random() * 0.15)); t = Vector((-math.sin(a + 0.5), math.cos(a + 0.5), p.rng.random() * 0.5 - 0.1)) * (0.3 + p.rng.random() * 0.2)
        p.tube('bone' if i % 3 else 'wood_dark', [c - t, c + t], 0.03, n=4)
    for i, (x, y) in enumerate(((0, 0.05), (0.2, -0.12), (-0.18, -0.1))):
        p.lathe('bone', (x, y, 0.14), [(0, 0), (0.12, 0.1), (0.1, 0.24), (0, 0.32)], n=6)
    p.lathe('bone', (0.75, 0.2, 0.3), [(0, 0), (0.1, 0.04), (0.12, 0.14), (0.07, 0.22), (0, 0.24)], n=6, r=(60, 0, 20))


def web(p, a, b, c, rings=4):
    """A sheet of web as threads: spokes from a to the edge b-c, and rungs between them."""
    a, b, c = Vector(a), Vector(b), Vector(c); n = 5
    ends = [b.lerp(c, i / n) for i in range(n + 1)]
    for e in ends: p.tube('web', [a, e], 0.016, n=3)
    for k in range(1, rings + 1):
        u = k / (rings + 0.3)
        pts = [a.lerp(e, u) + Vector((0, 0, -0.04 * math.sin(i * 1.3))) for i, e in enumerate(ends)]
        p.tube('web', pts, 0.014, n=3)


@piece('cave_web_a', 'cave', T + ['web', 'spider'], blocks=False, foot=[2, 1])
def _(p):
    spike(p, R, (-0.85, 0, 0), 0.2, 2.2, 1); spike(p, R, (0.85, 0, 0), 0.22, 2.0, 2)
    web(p, (-0.8, 0, 0.3), (0.8, 0, 1.7), (0.8, 0, 0.1)); web(p, (0.8, 0, 0.5), (-0.8, 0, 2.0), (-0.8, 0, 0.9), rings=3)
    p.lathe('web', (0.1, 0, 1.0), [(0, 0), (0.1, 0.1), (0.1, 0.3), (0, 0.42)], n=5, smooth=False, r=(0, 20, 0))


@piece('cave_web_b', 'cave', T + ['web', 'spider', 'corner'], blocks=False, foot=[1, 1])
def _(p):
    web(p, (0.42, 0.42, 0), (-0.42, 0.42, 1.8), (0.42, -0.42, 1.8), rings=5)
    web(p, (0.42, 0.42, 2.2), (-0.42, 0.42, 1.8), (0.42, -0.42, 1.8), rings=2)
    p.tube('web', [(0.42, 0.42, 0), (0.42, 0.42, 2.2)], 0.012, n=3)


@piece('cave_pool_rim', 'cave', T + ['pool', 'water'], blocks=False, foot=[2, 2])
def _(p):
    p.cyl('water', (0, 0, 0), 0.82, 0.05, n=12)
    for i in range(11):
        a = TAU * i / 11; s = 0.3 + 0.2 * p.rng.random()
        p.rock(R, (0.86 * math.cos(a), 0.86 * math.sin(a), 0), (s * 1.3, s, s * 0.55), seed=i, sub=1, r=math.degrees(a) + 90)
