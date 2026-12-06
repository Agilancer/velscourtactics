# Things more than one family builds: battlements, door leaves, fire bowls, bars, rope bridges.
import math
from mathutils import Vector
from kitlib import rot, TAU


def merlons(p, mat, x0, x1, y, z, n, size=(0.32, 0.26, 0.4), r=None):
    """n merlons in a row from x0 to x1, a gap between each as wide as one."""
    step = (x1 - x0) / n
    for i in range(n):
        p.box(mat, (x0 + step * (i + 0.5), y, z), (step * 0.56, size[1], size[2]), bevel=0.02)


def merlon_ring(p, mat, R, z, n, size=(0.34, 0.26, 0.42)):
    for i in range(n):
        a = TAU * i / n
        p.box(mat, (R * math.cos(a), R * math.sin(a), z), size, bevel=0.02, r=math.degrees(a) + 90)


def fire_bowl(p, pos, rad=0.3, mat='iron', fire=True):
    x, y, z = pos
    p.lathe(mat, pos, [(0, 0), (rad * 0.45, 0), (rad, rad * 0.55), (rad * 1.05, rad * 0.62), (rad * 0.85, rad * 0.5), (0, rad * 0.35)], n=8)
    if fire:
        p.lathe('fire', (x, y, z + rad * 0.4), [(rad * 0.8, 0), (rad * 0.62, rad * 0.5), (rad * 0.25, rad * 1.0), (0, rad * 1.5)], n=6, smooth=False)


def door_leaf(p, pos, w, h, mat='wood', th=0.1, bands=2, r=None, ring=True, studs=False):
    """A plank door leaf standing on pos, facing the front, banded in iron."""
    from kitlib import _xf
    M = _xf(pos, r)
    p.box(mat, pos, (w, th, h), r=r, grain=(0, 0, 1))
    for i in range(bands):
        zz = h * (i + 0.5) / bands
        p.box('iron', M @ Vector((0, -th / 2 - 0.012, zz - 0.045)), (w * 0.96, 0.03, 0.09), r=r)
    if ring: p.ring('iron', M @ Vector((w * 0.3, -th / 2 - 0.04, h * 0.45)), 0.07, 0.018, n=8, m=4, r=(M.to_3x3().to_4x4() @ rot(90, 0, 0)))


def bars(p, mat, x0, x1, z0, z1, y, n, rad=0.03, cross=0, spikes=False):
    """Upright bars across x0..x1 at depth y, with `cross` level bars between."""
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5) / n
        p.tube(mat, [(x, y, z0), (x, y, z1)], rad, n=4)
        if spikes: p.lathe(mat, (x, y, z0 - rad * 5), [(0, 0), (rad * 1.5, rad * 5)], n=4, smooth=False)
    for j in range(cross):
        z = z0 + (z1 - z0) * (j + 0.5) / cross
        p.box(mat, ((x0 + x1) / 2, y, z - rad), (x1 - x0, rad * 1.6, rad * 2))


def rope_bridge(p, length, width=0.9, sag=0.35, posts=True, plank='wood_grey', missing=()):
    """A plank bridge slung between two pairs of posts, running along x; its ends level with the ground at z = 0, its belly below."""
    n = int(length / 0.22); top = 0.0
    def drop(u): return sag * math.sin(u * math.pi)
    for i in range(n):
        if i in missing: continue
        u = (i + 0.5) / n; x = -length / 2 + length * u
        tilt = math.degrees(math.atan(sag * math.pi * math.cos(u * math.pi) / length))
        p.box(plank, (x, (p.rng.random() - 0.5) * 0.05, top - drop(u) - 0.03), (0.18, width, 0.045), r=(0, tilt, (p.rng.random() - 0.5) * 6), grain=(0, 1, 0))
    for sy in (-1, 1):
        y = sy * (width / 2 + 0.02)
        low = [(-length / 2 + length * i / 12, y, top - drop(i / 12) - 0.02) for i in range(13)]
        hi = [(-length / 2 + length * i / 12, y, top + 0.75 - drop(i / 12) * 1.15) for i in range(13)]
        p.tube('rope', low, 0.03, n=4); p.tube('rope', hi, 0.028, n=4)
        for i in range(1, 12, 2): p.tube('rope', [low[i], hi[i]], 0.015, n=3)
        if posts:
            for sx in (-1, 1):
                p.cyl('wood_dark', (sx * (length / 2 - 0.08), y, -0.3), 0.075, 1.25, n=6, r2=0.06)
