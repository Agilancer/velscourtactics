# The planes: ground that hangs in nothing, and architecture with the building taken away.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU

T = ['plane', 'void']
Mb = 'marble'


def island(p, w, d, depth, seed, top='rock', under='obsidian'):
    """A piece of ground adrift: its top at the origin's height, its root hanging below."""
    p.crag(top, (0, 0, -0.4), (w, d, 0.4), seed=seed, rough=0.12, taper=(1.0, 1.0), top=0.0)
    n = 4
    for i in range(n):
        u = (i + 1) / n; k = (1 - u) ** 0.8 * 0.9 + 0.08; hh = depth / n
        p.crag(under, ((p.rng.random() - 0.5) * w * 0.12, (p.rng.random() - 0.5) * d * 0.12, -0.3 - hh * (i + 1)), (w * (k + 0.2 / n), d * (k + 0.2 / n), hh + 0.1), seed=seed + i + 1,
               rough=0.2, taper=(1.25 if i < n - 1 else 1.6, 1.25 if i < n - 1 else 1.6), r=i * 23, top=1)
    for i in range(3):
        a = seed + i * 2.2; p.crag(under, (w * 0.62 * math.cos(a), d * 0.62 * math.sin(a), -0.9 - i * 0.5), (0.4, 0.35, 0.5), seed=seed + 9 + i, rough=0.25, taper=(0.5, 0.5), top=1)


@piece('plane_island_a', 'planes', T + ['island', 'ground', 'floating'], blocks=False, foot=[3, 3], hang=True)
def _(p): island(p, 3.0, 3.0, 3.0, 1)


@piece('plane_island_b', 'planes', T + ['island', 'ground', 'floating'], blocks=False, foot=[2, 2], hang=True)
def _(p): island(p, 2.0, 2.0, 2.2, 5)


@piece('plane_island_c', 'planes', T + ['island', 'ground', 'floating'], blocks=False, foot=[5, 4], hang=True)
def _(p): island(p, 5.0, 4.0, 4.2, 9)


@piece('plane_stair_broken', 'planes', T + ['stair', 'ruin', 'nowhere'], foot=[1, 3])
def _(p):
    for i in range(9):
        p.box(Mb, (0, -1.3 + i * 0.3, i * 0.3), (1.2, 0.34, 0.3 if i else 0.3)); 
        if 0 < i < 8: p.box(Mb, (0, -1.3 + i * 0.3 + 0.05, max(0.0, i * 0.3 - 0.5)), (1.0, 0.3, min(0.5, i * 0.3)))
    p.arch(Mb, (0, 0.05, 0), 2.7, 1.5, 0.9, 1.5, 1.1, r=90); p.box(Mb, (0, 1.2, 0), (1.0, 0.5, 2.3), taper=(1, 0.8))
    p.box(Mb, (0.35, 1.45, 2.7), (0.5, 0.3, 0.3), r=(10, 5, 20))
    for sx in (-1, 1): p.box(Mb, (sx * 0.56, -1.35, 0), (0.2, 0.3, 0.9), bevel=0.03)


@piece('plane_portal_arch', 'planes', T + ['portal', 'arch', 'exit', 'light'], light=dict(color='#7fe0ff', intensity=1.2, y=2.0), foot=[3, 1])
def _(p):
    p.box(Mb, (0, 0, 0), (3.0, 1.0, 0.25), bevel=0.03); p.box(Mb, (0, 0, 0.25), (2.4, 0.8, 0.2), bevel=0.03)
    R = 1.35
    for i in range(14):
        a = TAU * (i + 0.5) / 14
        if i in (10,): continue
        p.box(Mb, (R * math.cos(a), 0, 1.9 + R * math.sin(a) ), (0.66, 0.5, 0.42), r=(0, 90 - math.degrees(a), 0), bevel=0.03, taper=(1, 1)) if False else None
        c = Vector((R * math.cos(a), 0, 1.95 + R * math.sin(a)))
        p.box(Mb, c - Vector((math.cos(a), 0, math.sin(a))) * 0.21, (0.64, 0.5, 0.42), r=(0, 90 - math.degrees(a), 0), bevel=0.03)
    p.ring('glow_ring', (0, 0, 1.95), R - 0.24, 0.035, n=20, m=4, r=(90, 0, 0))


@piece('plane_shard_ring', 'planes', T + ['obelisk', 'shards', 'ring', 'poi', 'light'], blocks=False, light=dict(color='#60e8c8', intensity=0.8, y=1.2), foot=[3, 3])
def _(p):
    for i in range(7):
        a = TAU * i / 7 + 0.2; h = 1.6 + 1.2 * ((i * 5) % 7) / 7
        p.lathe('obsidian', (1.2 * math.cos(a), 1.2 * math.sin(a), 0), [(0, 0), (0.24, 0), (0.2, h * 0.75), (0, h)], n=4, smooth=False, r=rot(0, 0, math.degrees(a)) @ rot(0, -12, 0), phase=0.5)
    p.lathe('crystal_void', (0, 0, 0.9), [(0, 0), (0.14, 0.2), (0, 0.5)], n=5, smooth=False)
    p.lathe('obsidian', (0, 0, 0), [(0, 0), (0.5, 0), (0.42, 0.08), (0, 0.08)], n=7, smooth=False)


@piece('plane_bell_frame', 'planes', T + ['bell', 'frame', 'tessariel', 'poi'], foot=[3, 2])
def _(p):
    for sx in (-1, 1):
        p.beam('beam', (sx * 1.2, -0.8, 0), (sx * 1.2, 0, 3.4), 0.2); p.beam('beam', (sx * 1.2, 0.8, 0), (sx * 1.2, 0, 3.4), 0.2)
        p.beam('wood_dark', (sx * 1.2, -0.48, 1.3), (sx * 1.2, 0.48, 1.3), 0.14); p.box('wood_dark', (sx * 1.2, 0, 0), (0.3, 1.9, 0.14))
        p.beam('wood_dark', (sx * 1.2, 0, 3.3), (sx * 0.5, 0, 2.6 + 0.75), 0.12) if False else p.beam('wood_dark', (sx * 1.15, 0, 2.5), (sx * 0.55, 0, 3.3), 0.12)
    p.beam('beam', (-1.5, 0, 3.4), (1.5, 0, 3.4), 0.26)
    for x in (-0.2, 0.2): p.box('iron', (x, 0, 3.24), (0.06, 0.3, 0.34))


@piece('plane_great_bell', 'planes', T + ['bell', 'tessariel', 'poi', 'quest'], foot=[2, 2])
def _(p):
    p.lathe('bronze', (0, 0, 0), [(0.78, 0), (0.8, 0.06), (0.7, 0.16), (0.52, 0.5), (0.44, 1.0), (0.4, 1.25), (0.3, 1.42), (0.12, 1.5), (0, 1.5)], n=14, sharp=45)
    p.lathe('dark', (0, 0, 0.01), [(0.74, 0), (0.5, 0.45), (0, 0.5)], n=14)
    p.ring('bronze', (0, 0, 0.1), 0.79, 0.035, n=14, m=4); p.ring('bronze', (0, 0, 1.05), 0.445, 0.025, n=14, m=4)
    p.ring('bronze', (0, 0, 1.58), 0.12, 0.04, n=8, m=4, r=(90, 0, 0)); p.cyl('bronze', (0, 0, 1.45), 0.1, 0.08, n=6)


def _intrados(ow, oh, x):
    # the inner curve of kitlib's pointed arch at x (the same two arcs it draws)
    rise = ow / 2 * 1.25; sh = oh - rise; R = ow * 0.8; cx = R - ow / 2 if x < 0 else ow / 2 - R
    z = math.sqrt(max(0.0, R * R - (x - cx) ** 2)) / math.sqrt(R * R - (R - ow / 2) ** 2 + 1e-9) * rise
    return sh + z


def cusps(p, mat, ow, oh, y=0.0, size=0.34):
    """Points on an arch's inner curve, so its head reads as cusped (a trefoil, as the old churches have)."""
    for fx in (-0.62, -0.22, 0.22, 0.62):
        x = fx * ow / 2; z = _intrados(ow, oh, x)
        d = Vector((-x * 0.9, 0, (oh - ow * 0.62) - z)).normalized()
        R = Vector((0, 0, 1)).rotation_difference(d).to_matrix().to_4x4()
        p.lathe(mat, (x, y, z), [(size * 0.32, 0), (size * 0.2, size * 0.5), (0, size)], n=4, smooth=False, r=R)


@piece('plane_cathedral_arch', 'planes', T + ['arch', 'cathedral', 'ruin', 'passage'], foot=[6, 1])
def _(p):
    W, H, OW, OH = 5.4, 8.0, 3.4, 6.4
    p.arch(Mb, (0, 0, 0), W, H, 0.9, OW, OH, pointed=True, seg=14)
    cusps(p, Mb, OW, OH, y=0.0, size=0.55)
    for sx in (-1, 1):
        p.box(Mb, (sx * 2.15, 0, 0), (1.3, 1.25, 0.55))
        for dy in (-0.5, 0.5): p.cyl(Mb, (sx * 1.8, dy, 0.55), 0.13, 3.6, n=8)
        p.box(Mb, (sx * 2.1, 0, 4.15), (1.25, 1.2, 0.2))
        p.box(Mb, (sx * 2.45, -0.15, 0.55), (0.55, 1.1, 6.3), taper=(0.8, 0.7))
    # the gable it carried, broken off
    p.box(Mb, (-1.6, 0, H), (1.6, 0.9, 1.0), taper=(0.4, 0.8)); p.box(Mb, (1.3, 0, H), (1.2, 0.9, 0.45), taper=(0.6, 0.8), lean=(-0.3, 0))
    p.rock(Mb, (2.2, -0.9, 0), (0.7, 0.55, 0.35), seed=3, sub=1); p.rock(Mb, (-2.0, -1.0, 0), (0.5, 0.4, 0.25), seed=4, sub=1)


@piece('plane_mirror_pool', 'planes', T + ['pool', 'mirror', 'poi'], blocks=False, foot=[3, 3])
def _(p):
    p.lathe(Mb, (0, 0, 0), [(1.45, 0), (1.45, 0.2), (1.38, 0.26), (1.2, 0.26), (1.2, 0.1), (0, 0.1)], n=16, sharp=30)
    p.cyl('mirror', (0, 0, 0.1), 1.19, 0.06, n=16)
    for i in (1, 6, 11): 
        a = TAU * i / 16; p.box(Mb, (1.33 * math.cos(a), 1.33 * math.sin(a), 0.26), (0.3, 0.3, 0.3), r=math.degrees(a), bevel=0.03)


@piece('plane_thorn_pillar', 'planes', T + ['thorns', 'pillar', 'hazard'], foot=[1, 1])
def _(p):
    for k in range(3):
        pts = []
        for i in range(10):
            u = i / 9; a = u * 5.0 + k * TAU / 3; rr = 0.3 * (1 - u * 0.75)
            pts.append((rr * math.cos(a), rr * math.sin(a), u * 3.2))
        p.tube('wood_char', pts, 0.12, n=5, r2=0.02)
        for i in range(1, 9):
            x, y, z = pts[i]; a = math.atan2(y, x) + 0.3
            p.lathe('obsidian', (x, y, z), [(0.045, 0), (0, 0.34)], n=4, smooth=False, r=rot(0, 0, math.degrees(a)) @ rot(0, 70 - i * 3, 0))
    p.rock('obsidian', (0, 0, 0), (0.9, 0.9, 0.2), seed=2, sub=1)


@piece('plane_void_crystal', 'planes', T + ['crystal', 'void', 'light', 'poi'], light=dict(color='#40ffd0', intensity=1.4, y=1.6), foot=[1, 1])
def _(p):
    p.crag('obsidian', (0, 0, 0), (0.95, 0.9, 0.4), seed=3, rough=0.2, taper=(0.6, 0.6), top=1)
    p.lathe('crystal_void', (0, 0, 0.75), [(0, 0), (0.3, 0.5), (0.34, 1.1), (0, 2.0)], n=6, smooth=False, r=(4, 3, 0))
    for i in range(4):
        a = TAU * i / 4 + 0.6; p.lathe('crystal_void', (0.5 * math.cos(a), 0.5 * math.sin(a), 0.9 + 0.3 * (i % 2)), [(0, 0), (0.07, 0.12), (0, 0.4)], n=4, smooth=False)


@piece('plane_step_stones', 'planes', T + ['bridge', 'stones', 'floating', 'walk'], blocks=False, foot=[1, 3], hang=True)
def _(p):
    for i, y in enumerate((-1.0, 0, 1.0)):
        p.crag(Mb, ((i % 2 - 0.5) * 0.12, y, -0.25), (0.9, 0.85, 0.25), seed=i + 2, rough=0.08, top=0.0, r=i * 14)
        p.crag('obsidian', ((i % 2 - 0.5) * 0.12, y, -0.75), (0.5, 0.5, 0.55), seed=i + 6, rough=0.2, taper=(1.6, 1.6), top=1)


@piece('plane_pillar_floating', 'planes', T + ['pillar', 'ruin', 'floating'], foot=[1, 1])
def _(p):
    p.box(Mb, (0, 0, 0), (0.9, 0.9, 0.25), bevel=0.03); p.lathe(Mb, (0, 0, 0.25), [(0.32, 0), (0.28, 0.1), (0.27, 1.0), (0.2, 1.15), (0, 1.05)], n=10, sharp=30)
    p.lathe(Mb, (0.06, 0.03, 1.75), [(0, 0.1), (0.2, 0), (0.27, 0.15), (0.27, 0.8), (0, 0.85)], n=10, sharp=30, r=(6, -8, 0))
    p.lathe(Mb, (-0.05, 0.05, 2.95), [(0, 0.08), (0.24, 0), (0.27, 0.5), (0.36, 0.7), (0.36, 0.82), (0, 0.82)], n=10, sharp=30, r=(-5, 10, 20))



@piece('plane_rose_gable', 'planes', T + ['gable', 'rose', 'cathedral', 'front'], foot=[6, 1])
def _(p):
    W, th, E, G = 6.0, 0.9, 7.2, 3.4
    p.arch(Mb, (0, 0, 0), W, 3.9, th, 2.0, 3.3, pointed=True, seg=12)
    cusps(p, Mb, 2.0, 3.3, y=-0.1, size=0.26)
    for sx in (-1, 1): p.box('wood_dark', (sx * 0.5, 0.15, 0), (1.0, 0.12, 2.6))
    p.box('iron', (0, -0.0, 1.5), (1.9, 0.06, 0.1)); p.box('dark', (0, 0.22, 2.55), (1.9, 0.1, 0.8))
    p.box(Mb, (0, 0, 3.9), (W, th, E - 3.9))
    p.roof(Mb, (0, 0, E), th, W, G, r=90)
    p.box(Mb, (0, -0.48, 3.85), (W, 0.18, 0.2))
    # the rose: a dark round of glass, a moulded rim, a hub, and spokes between
    C = Vector((0, -th / 2 - 0.02, 5.6)); Rr = 1.25
    p.cyl('dark', C, Rr, 0.06, n=24, r=(90, 0, 0))
    p.ring(Mb, C + Vector((0, -0.06, 0)), Rr, 0.14, n=24, m=6, r=(90, 0, 0))
    p.ring(Mb, C + Vector((0, -0.08, 0)), 0.42, 0.09, n=14, m=5, r=(90, 0, 0))
    for i in range(12):
        a = TAU * i / 12
        p.beam(Mb, C + Vector((0.42 * math.cos(a), -0.08, 0.42 * math.sin(a))), C + Vector((Rr * math.cos(a), -0.08, Rr * math.sin(a))), 0.08)
        p.ring(Mb, C + Vector((0.86 * math.cos(a + TAU / 24), -0.07, 0.86 * math.sin(a + TAU / 24))), 0.17, 0.035, n=8, m=4, r=(90, 0, 0))
    for sx in (-1, 1):
        p.box(Mb, (sx * (W / 2 + 0.05), 0, 0), (0.7, th + 0.4, E + 0.6), taper=(0.75, 0.8))
        p.lathe(Mb, (sx * (W / 2 + 0.05), 0, E + 0.6), [(0.3, 0), (0.2, 0.3), (0, 1.3)], n=4, smooth=False, phase=math.pi / 4)
    p.lathe(Mb, (0, 0, E + G - 0.1), [(0.25, 0), (0.15, 0.3), (0, 1.0)], n=4, smooth=False, phase=math.pi / 4)
    for k in range(7):
        u = (k + 0.5) / 7; x = (u - 0.5) * W; z = E + G * (1 - abs(u - 0.5) * 2) + 0.05
        p.box(Mb, (x, 0, z - 0.1), (0.3, th + 0.1, 0.32), r=(0, 0, 0))