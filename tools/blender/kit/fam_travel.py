# The ways between zones, and the stones that mark them.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from fam_cave import mouth

T = ['travel', 'marker']


@piece('travel_waystone', 'travel', T + ['waystone', 'rest', 'fast-travel', 'light'], light=dict(color='#8fe6ff', intensity=1.0, y=1.5), foot=[1, 1])
def _(p):
    p.lathe('rock', (0, 0, 0), [(0, 0), (0.62, 0), (0.56, 0.14), (0.4, 0.2), (0, 0.2)], n=9, smooth=False)
    p.box('rock', (0, 0, 0.15), (0.7, 0.4, 2.15), taper=(0.7, 1.0), bevel=0.06, lean=(0.03, 0))
    p.ring('glow_ring', (0.02, -0.2, 1.6), 0.19, 0.035, n=14, m=4, r=(90, 0, 0)); p.ring('glow_ring', (0.02, 0.2, 1.6), 0.19, 0.035, n=14, m=4, r=(90, 0, 0))
    for i in range(3): p.rock('rock', (0.45 * math.cos(i * 2.2), 0.45 * math.sin(i * 2.2), 0.1), (0.22, 0.2, 0.16), seed=i, sub=1)


def board(p, z, turn, length=0.95, mat='wood'):
    """A pointing board with nothing on it."""
    M = rot(0, 0, turn); h = 0.28; q = h / math.sqrt(2)
    p.box(mat, M @ Vector((length / 2 - 0.1, -0.09, z)), (length, 0.05, h), r=M, grain=(1, 0, 0))
    p.box(mat, M @ Vector((length - 0.1 - q / 2 * 0.7071, -0.09, z + h / 2 - q / 2 * 0.7071)), (q, 0.05, q), r=M @ rot(0, 45, 0))
    for dx in (0.0, 0.14): p.box('iron', M @ Vector((dx - 0.02, -0.12, z + 0.1)), (0.03, 0.02, 0.03), r=M)


@piece('travel_signpost_a', 'travel', T + ['signpost', 'road'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.14, 0.14, 2.2), r=4); board(p, 1.75, 8, mat='wood_grey'); p.rock('rock', (0, 0, 0), (0.4, 0.4, 0.18), seed=1, sub=1)


@piece('travel_signpost_b', 'travel', T + ['signpost', 'road', 'fork'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.14, 0.14, 2.4)); board(p, 1.95, 5, mat='wood_grey'); board(p, 1.6, 172, 0.8, 'wood'); p.rock('rock', (0, 0, 0), (0.4, 0.4, 0.18), seed=2, sub=1)


@piece('travel_signpost_c', 'travel', T + ['signpost', 'road', 'crossroads'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.15, 0.15, 2.7)); board(p, 2.25, 0, mat='wood_grey'); board(p, 1.9, 95, 0.85, 'wood'); board(p, 1.55, 200, 0.8, 'wood_grey')
    p.lathe('wood_dark', (0, 0, 2.7), [(0.106, 0), (0, 0.18)], n=4, smooth=False, phase=math.pi / 4); p.rock('rock', (0, 0, 0), (0.45, 0.45, 0.2), seed=3, sub=1)


@piece('travel_milestone', 'travel', T + ['milestone', 'road'], foot=[1, 1])
def _(p):
    p.box('rock', (0, 0, 0), (0.42, 0.3, 0.7), bevel=0.04, lean=(0.04, 0.03))
    p.rock('moss', (0.1, -0.12, 0), (0.4, 0.3, 0.12), seed=2, sub=1)


@piece('travel_cave_mouth', 'travel', T + ['cave', 'entrance', 'exit'], foot=[3, 2])
def _(p): mouth(p, 'rock', props=True)


@piece('travel_stair_portal', 'travel', T + ['stair', 'entrance', 'exit', 'down'], foot=[2, 3])
def _(p):
    S = 'stone_keep'
    p.arch(S, (0, 0.95, 0), 2.0, 2.3, 1.0, 1.2, 1.8, pointed=True); p.box('dark', (0, 1.05, 0.02), (1.2, 0.7, 1.75))
    p.roof(S, (0, 0.95, 2.3), 1.1, 2.1, 0.6, r=90)
    for i in range(4): p.box(S, (0, -1.0 + i * 0.4, 0), (1.2, 0.4, 0.34 - i * 0.08))
    for sx in (-1, 1):
        p.box(S, (sx * 0.8, -0.35, 0), (0.36, 1.9, 0.6)); p.box(S, (sx * 0.8, -1.12, 0.6), (0.42, 0.42, 0.5), taper=(0.7, 0.7))


@piece('travel_zone_gate', 'travel', T + ['gate', 'entrance', 'exit', 'passage', 'light'], light=dict(color='#ffc070', intensity=0.9, y=2.2), foot=[4, 1])
def _(p):
    S = 'stone_keep'
    for sx in (-1, 1):
        p.box(S, (sx * 1.5, 0, 0), (1.0, 1.0, 0.5), taper=(0.9, 0.9)); p.box(S, (sx * 1.5, 0, 0.5), (0.8, 0.8, 2.9), bevel=0.03, taper=(0.9, 0.9))
        p.box(S, (sx * 1.5, 0, 3.4), (0.92, 0.92, 0.2)); p.lathe(S, (sx * 1.5, 0, 3.6), [(0.5, 0), (0, 0.5)], n=4, smooth=False, phase=math.pi / 4)
        p.tube('iron', [(sx * 1.12, -0.36, 2.5), (sx * 0.86, -0.42, 2.56), (sx * 0.86, -0.42, 2.42)], 0.02, n=4)
        p.lathe('lamp', (sx * 0.86, -0.42, 2.15), [(0, 0), (0.07, 0.02), (0.09, 0.22), (0, 0.24)], n=4, smooth=False); p.lathe('iron', (sx * 0.86, -0.42, 2.37), [(0.12, 0), (0, 0.1)], n=4, smooth=False)
    p.arch(S, (0, 0, 2.2), 2.4, 1.6, 0.6, 2.2, 1.2, seg=8)
    p.box(S, (0, 0, 3.8), (2.6, 0.7, 0.16))



@piece('travel_campfire', 'travel', T + ['campfire', 'fire', 'camp', 'light'], blocks=False, light=dict(color='#ff9a40', intensity=1.4, y=0.6), foot=[1, 1])
def _(p):
    for i in range(10):
        a = TAU * i / 10 + 0.2; p.rock('rock', (0.44 * math.cos(a), 0.44 * math.sin(a), 0), (0.24, 0.2, 0.15), seed=i, sub=1)
    p.cyl('ash', (0, 0, 0), 0.38, 0.03, n=10)
    for i in range(5):
        a = TAU * i / 5 + 0.5; p.beam('wood_char', (0.34 * math.cos(a), 0.34 * math.sin(a), 0.02), (0.04 * math.cos(a), 0.04 * math.sin(a), 0.5), 0.08)
    p.lathe('fire', (0, 0, 0.04), [(0.24, 0), (0.17, 0.26), (0.07, 0.56), (0, 0.78)], n=6, smooth=False)
    p.lathe('fire', (0.08, 0.06, 0.06), [(0.1, 0), (0.06, 0.2), (0, 0.42)], n=5, smooth=False)
    p.beam('wood', (-0.5, 0.42, 0.0), (0.4, 0.62, 0.05), 0.12)


@piece('travel_tent', 'travel', T + ['tent', 'camp'], foot=[2, 3])
def _(p):
    L, W, H = 2.3, 1.9, 1.45
    for sx in (-1, 1):
        p.sheet('canvas', [(sx * W / 2, -L / 2, 0.02), (0, -L / 2, H), (0, L / 2, H), (sx * W / 2, L / 2, 0.02)])
    p.sheet('canvas', [(-W / 2, L / 2, 0.02), (W / 2, L / 2, 0.02), (0, L / 2, H)])
    p.sheet('canvas', [(-W / 2, -L / 2, 0.02), (-0.12, -L / 2, 0.02), (0, -L / 2, H)])
    p.sheet('canvas', [(W / 2, -L / 2, 0.02), (0.55, -L / 2 - 0.35, 0.02), (0, -L / 2, H)])
    p.sheet('dark', [(-0.1, -L / 2 + 0.05, 0.02), (0.5, -L / 2 + 0.05, 0.02), (0, -L / 2 + 0.05, H * 0.9)], double=False)
    for y in (-L / 2 - 0.02, L / 2 + 0.02): p.cyl('wood_dark', (0, y, 0), 0.04, H + 0.18, n=5)
    p.tube('wood_dark', [(0, -L / 2 - 0.06, H), (0, L / 2 + 0.06, H)], 0.03, n=5)
    for sx in (-1, 1):
        for y in (-L / 2, L / 2):
            peg = (sx * (W / 2 + 0.55), y * 1.25, 0.0)
            p.tube('rope', [(0, y, H + 0.05), peg], 0.012, n=3); p.box('wood_dark', peg, (0.05, 0.05, 0.16))
    p.box('canvas', (0.65, -L / 2 - 0.55, 0), (0.5, 0.4, 0.3), r=12); p.cyl('wood', (-0.75, -L / 2 - 0.45, 0), 0.18, 0.4, n=8)


@piece('travel_torch', 'travel', T + ['torch', 'fire', 'light'], light=dict(color='#ffa040', intensity=1.1, y=1.7), foot=[1, 1])
def _(p):
    p.cyl('wood_dark', (0, 0, 0), 0.055, 1.5, n=6, r2=0.04)
    p.lathe('iron', (0, 0, 1.32), [(0.045, 0), (0.12, 0.12), (0.14, 0.3), (0.12, 0.31), (0.1, 0.15), (0.04, 0.06)], n=6)
    for i in range(4):
        a = TAU * i / 4; p.tube('iron', [(0.12 * math.cos(a), 0.12 * math.sin(a), 1.44), (0.14 * math.cos(a), 0.14 * math.sin(a), 1.64)], 0.012, n=3)
    p.lathe('fire', (0, 0, 1.46), [(0.1, 0), (0.08, 0.16), (0, 0.46)], n=5, smooth=False)
    p.rock('rock', (0, 0, 0), (0.34, 0.32, 0.12), seed=3, sub=1)