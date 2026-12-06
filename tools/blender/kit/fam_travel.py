# The ways between zones, and the stones that mark them.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from fam_cave import mouth

T = ['travel', 'marker']


@piece('travel_waystone', 'travel', T + ['waystone', 'rest', 'fast-travel', 'light'], light=dict(color='#8fe6ff', intensity=1.0, y=1.5), foot=[1, 1])
def _(p):
    p.lathe('rock', (0, 0, 0), [(0, 0), (0.62, 0), (0.56, 0.14), (0.4, 0.2), (0, 0.2)], n=9, smooth=False)
    p.crag('rock', (0, 0.02, 0.15), (0.62, 0.34, 2.1), seed=4, rough=0.1, taper=(0.72, 0.8), cuts=2, top=0.6)
    p.ring('glow_ring', (0, -0.165, 1.5), 0.19, 0.03, n=14, m=4, r=(90, 0, 0)); p.ring('glow_ring', (0, 0.19, 1.5), 0.19, 0.03, n=14, m=4, r=(90, 0, 0))
    for i in range(3): p.rock('rock', (0.45 * math.cos(i * 2.2), 0.45 * math.sin(i * 2.2), 0.1), (0.22, 0.2, 0.16), seed=i, sub=1)


def board(p, z, turn, length=0.75, mat='wood'):
    """A pointing board with nothing on it."""
    M = rot(0, 0, turn)
    p.box(mat, M @ Vector((length / 2 - 0.05, -0.06, z)), (length, 0.035, 0.2), r=M, grain=(1, 0, 0))
    p.lathe(mat, M @ Vector((length - 0.05, -0.06, z + 0.1)), [(0, -0.0175), (0.142, -0.0175), (0.142, 0.0175), (0, 0.0175)], n=4, smooth=False, r=M @ rot(90, 0, 0))


@piece('travel_signpost_a', 'travel', T + ['signpost', 'road'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.1, 0.1, 2.1), r=4); board(p, 1.7, 8); p.rock('rock', (0, 0, 0), (0.4, 0.4, 0.18), seed=1, sub=1)


@piece('travel_signpost_b', 'travel', T + ['signpost', 'road', 'fork'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.1, 0.1, 2.3)); board(p, 1.9, 5); board(p, 1.6, 172, 0.65, 'wood_grey'); p.rock('rock', (0, 0, 0), (0.4, 0.4, 0.18), seed=2, sub=1)


@piece('travel_signpost_c', 'travel', T + ['signpost', 'road', 'crossroads'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0), (0.12, 0.12, 2.6)); board(p, 2.2, 0); board(p, 1.9, 95, 0.7, 'wood_grey'); board(p, 1.6, 200, 0.6)
    p.lathe('wood_dark', (0, 0, 2.6), [(0.085, 0), (0, 0.16)], n=4, smooth=False, phase=math.pi / 4); p.rock('rock', (0, 0, 0), (0.45, 0.45, 0.2), seed=3, sub=1)


@piece('travel_milestone', 'travel', T + ['milestone', 'road'], foot=[1, 1])
def _(p):
    p.box('rock', (0, 0, 0), (0.42, 0.3, 0.7), bevel=0.04, lean=(0.04, 0.03)); p.lathe('rock', (0.04, 0.03, 0.7), [(0.21, -0.15), (0.21, 0.15)], n=8, arc=180, r=(90, 0, 0), smooth=False) if False else None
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
