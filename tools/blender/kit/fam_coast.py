# Coast and fen: grey timber over black water.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU

T = ['coast', 'fen']
W = 'wood_grey'


def pile(p, x, y, h, lean=0): p.cyl('wood_dark', (x, y, 0), 0.08, h, n=6, r2=0.07, r=(lean, lean * 0.6, 0))


@piece('coast_jetty', 'coast', T + ['jetty', 'pier', 'walk'], blocks=False, foot=[2, 4])
def _(p):
    p.planks(W, (0, 0, 0.42), 1.8, 4.0, 0.06, 6, jitter=0.12)
    for y in (-1.7, -0.5, 0.7, 1.8):
        p.box('wood_dark', (0, y, 0.32), (2.0, 0.12, 0.1), grain=(1, 0, 0))
        for sx in (-1, 1): pile(p, sx * 0.95, y, 0.95 if (y > 1 or y < -1.5) else 0.5)
    p.tube('rope', [(0.95, -1.7, 0.9), (0.98, -1.1, 0.6), (0.95, -0.5, 0.5)], 0.02, n=4)


@piece('coast_boat_wreck', 'coast', T + ['boat', 'wreck', 'poi'], foot=[2, 4])
def _(p):
    M = rot(0, 18, 6)
    keel = [(0, -1.8, 0.5), (0, -1.3, 0.12), (0, 0, 0.0), (0, 1.3, 0.1), (0, 1.9, 0.6)]
    p.tube('wood_dark', keel, 0.07, n=5, r=M)
    for i in range(7):
        y = -1.35 + i * 0.45; w = 0.75 * math.sin((i + 0.8) / 7.6 * math.pi) ** 0.6
        for sx in (-1, 1):
            if sx == 1 and i in (3, 4): continue
            p.tube('wood_dark', [(0, y, 0.03), (sx * w * 0.7, y, 0.14), (sx * w, y, 0.7)], 0.035, n=4, r=M)
    for sx in (-1, 1):
        for k, z in enumerate((0.2, 0.42, 0.64)):
            if sx == 1 and k > 0: continue
            pts = []
            for i in range(9):
                y = -1.7 + i * 0.44; w = 0.78 * math.sin((i + 0.6) / 9.2 * math.pi) ** 0.6 * (0.62 + 0.38 * z / 0.64)
                pts.append((sx * (w + 0.03), y, z + 0.25 * abs(y / 1.8) ** 2))
            p.tube(W, pts[:(9 if sx < 0 else 5)], 0.07, n=4, r=M, smooth=False)
    p.box(W, (0, -0.3, 0.3), (1.1, 0.2, 0.04), r=M); p.cyl('wood_dark', (0.2, 0.2, 0.1), 0.06, 1.9, n=5, r=(70, 0, 30))


@piece('coast_hut_stilts', 'coast', T + ['hut', 'building', 'stilts'], foot=[2, 2])
def _(p):
    for sx in (-1, 1):
        for sy in (-1, 1): pile(p, sx * 0.85, sy * 0.85, 2.6)
    p.planks(W, (0, 0, 0.9), 2.2, 2.2, 0.07, 7)
    p.box(W, (0, 0.2, 0.97), (1.7, 1.5, 1.3), grain=(0, 0, 1)); p.box('dark', (-0.3, -0.56, 0.97), (0.5, 0.04, 1.0))
    p.box('dark', (0.86, 0.2, 1.5), (0.04, 0.4, 0.35))
    p.roof('thatch', (0, 0.2, 2.27), 2.3, 2.1, 0.95, hip=0.4)
    for i in range(4): p.box('wood_dark', (-0.3, -1.12 - i * 0.07, 0.15 + i * 0.22), (0.5, 0.05, 0.05))
    for sx in (-1, 1): p.beam('wood_dark', (-0.3 + sx * 0.25, -1.4, 0), (-0.3 + sx * 0.25, -1.05, 1.0), 0.05)
    for sx in (-1, 1): p.beam('wood_dark', (sx * 0.85, -0.85, 0.2), (sx * 0.85, 0.85, 0.85), 0.06)


@piece('coast_net_rack', 'coast', T + ['nets', 'rack', 'clutter'], foot=[2, 1])
def _(p):
    for sx in (-1, 1):
        p.beam('wood_dark', (sx * 0.9, -0.3, 0), (sx * 0.9, 0, 1.6), 0.07); p.beam('wood_dark', (sx * 0.9, 0.3, 0), (sx * 0.9, 0, 1.6), 0.07)
    p.tube('wood', [(-1.0, 0, 1.58), (1.0, 0, 1.58)], 0.035, n=5)
    for i in range(9):
        x = -0.8 + i * 0.2; p.tube('rope', [(x, 0, 1.56), (x + 0.03, -0.05, 0.9), (x, -0.3, 0.25)], 0.012, n=3)
    for k in range(5):
        z = 1.35 - k * 0.24; y = -0.02 - k * 0.06
        p.tube('rope', [(-0.82, y, z), (0, y - 0.02, z - 0.04), (0.82, y, z)], 0.012, n=3)
    for i, x in enumerate((-0.6, 0.0, 0.5)): p.lathe('wood', (x, -0.32, 0.2), [(0, 0), (0.07, 0.06), (0, 0.14)], n=6)


@piece('coast_lighthouse_ruin', 'coast', T + ['lighthouse', 'tower', 'ruin', 'poi'], foot=[2, 2])
def _(p):
    S = 'stone_keep'
    p.lathe(S, (0, 0, 0), [(0, 0), (1.05, 0), (0.98, 0.5), (0.72, 4.6), (0.86, 4.8), (0.86, 4.95), (0.5, 4.95), (0.5, 4.8), (0, 4.8)], n=12, sharp=30)
    p.lathe('plaster', (0, 0, 1.6), [(0.9, 0), (0.84, 0.9)], n=12)
    for i in (0, 1, 2, 4):
        a = TAU * i / 6 + 0.3; p.cyl('iron', (0.45 * math.cos(a), 0.45 * math.sin(a), 4.95), 0.03, 0.9 if i != 4 else 0.5, n=4)
    p.lathe('iron', (0, 0, 5.85), [(0.5, 0), (0.56, 0.04), (0.3, 0.3)], n=6, arc=200, phase=0.3)
    p.box('dark', (0, -1.0, 0), (0.5, 0.12, 1.1)); p.box('dark', (0.82 * 0.7, -0.82 * 0.7, 3.0), (0.14, 0.08, 0.5), r=45)
    for i, (x, y, s) in enumerate(((1.0, -0.6, 0.5), (0.5, -1.1, 0.4), (-1.0, -0.5, 0.45))): p.rock(S, (x, y, 0), (s, s * 0.8, s * 0.5), seed=i + 1, sub=1)


def reeds(p, n, spread, hmax):
    for i in range(n):
        a = p.rng.random() * TAU; d = p.rng.random() ** 0.6 * spread; h = hmax * (0.55 + 0.45 * p.rng.random()); x, y = d * math.cos(a), d * math.sin(a)
        la, lb = (p.rng.random() - 0.5) * 0.5, (p.rng.random() - 0.5) * 0.5; w = 0.035
        c = math.cos(a * 2.3), math.sin(a * 2.3)
        for k in (0, 1):
            cx, cy = (c[0], c[1]) if k == 0 else (-c[1], c[0])
            p.sheet('reed', [(x - cx * w, y - cy * w, 0), (x + cx * w, y + cy * w, 0), (x + la * h * 0.5 + cx * w * 0.7, y + lb * h * 0.5 + cy * w * 0.7, h * 0.6), (x + la * h, y + lb * h, h),
                             (x + la * h * 0.5 - cx * w * 0.7, y + lb * h * 0.5 - cy * w * 0.7, h * 0.6)], uvscale=0.4)
        if i % 4 == 0: p.cyl('wood_dark', (x + la * h * 0.9, y + lb * h * 0.9, h * 0.86), 0.028, 0.22, n=5)


@piece('coast_reeds_a', 'coast', T + ['reeds', 'plants'], blocks=False, foot=[1, 1])
def _(p): reeds(p, 14, 0.36, 1.3)


@piece('coast_reeds_b', 'coast', T + ['reeds', 'plants'], blocks=False, foot=[2, 1])
def _(p):
    reeds(p, 26, 0.5, 1.6)
    p.rock('moss', (0, 0, 0), (1.4, 0.9, 0.12), seed=2, sub=1, rough=0.2)


@piece('coast_belfry_drowned', 'coast', T + ['belfry', 'ruin', 'drowned', 'poi', 'neutral'], foot=[4, 4])
def _(p):
    S = 'stone_keep'; M = rot(5, -4, 0)                                         # it has settled into the mud, a little askew
    p.box(S, M @ Vector((0, 0, -0.3)), (3.3, 3.3, 0.9), r=M)
    for sx in (-1, 1):
        for sy in (-1, 1):
            p.box(S, M @ Vector((sx * 1.35, sy * 1.35, 0.6)), (0.62, 0.62, 3.1), r=M)
    for a in (0, 90, 180, 270):
        Q = M @ rot(0, 0, a)
        p.arch(S, Q @ Vector((0, -1.35, 0.6)), 3.3, 3.1, 0.34, 2.0, 2.6, pointed=True, r=Q)
    p.box(S, M @ Vector((0, 0, 3.7)), (3.5, 3.5, 0.22), r=M)
    p.lathe('roof_slate', M @ Vector((0, 0, 3.92)), [(0, 0), (2.35, 0), (2.1, 0.2), (0, 2.2)], n=4, smooth=False, phase=math.pi / 4, r=M)
    p.beam('wood_dark', M @ Vector((-1.35, 0, 3.35)), M @ Vector((1.35, 0, 3.35)), 0.2)
    for x in (-0.18, 0.18): p.box('iron', M @ Vector((x, 0, 3.12)), (0.06, 0.26, 0.3), r=M)
    p.cyl('water', (0, 0, 0), 2.3, 0.05, n=16)
    for i in range(5):
        a = i * 1.3 + 0.2; p.rock('moss', (2.0 * math.cos(a), 2.0 * math.sin(a), 0), (0.5, 0.4, 0.16), seed=i + 3, sub=1)


@piece('coast_piles', 'coast', T + ['piles', 'mooring', 'clutter'], foot=[1, 1])
def _(p):
    pile(p, -0.15, 0.1, 1.5, 4); pile(p, 0.18, 0.12, 1.2, -5); pile(p, 0.02, -0.2, 0.9, 6)
    p.ring('rope', (0, 0.03, 0.75), 0.28, 0.03, n=10, m=4); p.ring('rope', (0, 0.03, 0.83), 0.27, 0.03, n=10, m=4)


@piece('coast_crab_pots', 'coast', T + ['pots', 'clutter'], foot=[1, 1])
def _(p):
    for (x, y, z, a) in ((-0.2, 0.1, 0, 10), (0.25, -0.05, 0, 60), (0.02, 0.05, 0.36, 35)):
        p.box('wood_dark', (x, y, z), (0.42, 0.42, 0.04), r=a); p.box('wood_dark', (x, y, z + 0.32), (0.42, 0.42, 0.04), r=a)
        for i in range(4):
            c, s = math.cos(math.radians(a + 45 + i * 90)), math.sin(math.radians(a + 45 + i * 90))
            p.cyl('wood', (x + 0.27 * c, y + 0.27 * s, z), 0.02, 0.34, n=4)
        p.box('rope', (x, y, z + 0.04), (0.36, 0.36, 0.28), r=a, uvscale=0.6)
    p.ring('rope', (0.3, -0.4, 0.03), 0.16, 0.03, n=8, m=4)



@piece('coast_ship_wreck', 'coast', T + ['ship', 'wreck', 'poi'], foot=[4, 12])
def _(p):
    L = 12.0; n = 17; M = rot(0, -34, 3) @ rot(0, 0, 0)                    # rolled onto her side, a little down by the bow
    lift = Vector((0, 0, -0.55))
    def hw(y): return 1.75 * max(0.0, 1 - (y / (L / 2)) ** 2) ** 0.55 + 0.05
    def sheer(y): return 2.3 + 0.5 * (y / (L / 2)) ** 2
    def rib(y, sx, f):
        # a point on a rib: f 0 the keel, 1 the gunwale
        w = hw(y)
        if f < 0.35: g = f / 0.35; return Vector((sx * w * 0.8 * g, y, 0.38 * g * g))
        g = (f - 0.35) / 0.65; return Vector((sx * w * (0.8 + 0.2 * math.sin(g * math.pi * 0.5) - 0.06 * g * g), y, 0.38 + (sheer(y) - 0.38) * g))
    P = lambda v: M @ v + lift
    keel = [P(Vector((0, -L / 2 - 0.3, 1.8))), P(Vector((0, -L / 2 + 0.4, 0.3))), P(Vector((0, 0, 0))), P(Vector((0, L / 2 - 0.4, 0.3))), P(Vector((0, L / 2 + 0.2, 2.2)))]
    p.tube('wood_dark', keel, 0.16, n=5)
    ys = [-L / 2 + 0.7 + i * (L - 1.4) / (n - 1) for i in range(n)]
    for k, y in enumerate(ys):
        for sx in (-1, 1):
            top = 1.0 if sx < 0 or k % 3 else 0.62 + 0.1 * (k % 2)          # the high side's ribs are broken off short
            pts = [P(rib(y, sx, f * top)) for f in (0.0, 0.3, 0.55, 0.8, 1.0)]
            p.tube('wood_dark', pts, 0.07, n=4, r2=0.05)
    # the strakes: whole on the side she lies on, holed through on the side that faces the sky
    for j, f in enumerate([0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.9]):
        for sx in (-1, 1):
            for k in range(n - 1):
                if sx > 0 and (4 <= k <= 11 and j >= 2 or (k + j) % 5 == 0): continue
                if sx < 0 and (k + j * 3) % 11 == 0: continue
                a, b = P(rib(ys[k], sx, f)), P(rib(ys[k + 1], sx, f))
                p.beam('deck', a, b, 0.13)
    for k in (3, 7, 12):                                                    # deck beams, one fallen in
        y = ys[k]; w = hw(y) * 0.95
        if k == 7: p.beam('beam', P(Vector((-w, y, sheer(y) - 0.15))), P(Vector((w * 0.3, y + 0.6, 0.9))), 0.16)
        else: p.beam('beam', P(Vector((-w, y, sheer(y) - 0.15))), P(Vector((w, y, sheer(y) - 0.15))), 0.16)
    p.cyl('wood_dark', P(Vector((0, -1.2, 0.35))), 0.2, 1.6, n=8, r=M)        # the mast's stump
    p.tube('wood_dark', [Vector((1.6, -3.4, 0.18)), Vector((1.9, 0.5, 0.2)), Vector((2.05, 4.8, 0.24))], 0.17, n=7, r2=0.11)
    p.tube('wood_dark', [Vector((1.0, 1.9, 0.16)), Vector((2.9, 2.3, 0.2))], 0.08, n=5)    # the yard, across it
    p.sheet('canvas', [(1.3, 2.0, 0.05), (2.6, 2.3, 0.08), (2.2, 4.0, 0.03), (0.9, 3.4, 0.04)])
    for i in range(6):
        a = i * 2.1; p.rock('moss', (1.6 * math.cos(a) * 1.2, 4.5 * math.sin(a), 0), (0.5, 0.4, 0.14), seed=i + 30, sub=1)