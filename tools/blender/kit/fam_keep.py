# Castle and keep: curtain wall in two-tile lengths (0.8 thick, 3 high), towers, the gate, and what stands in the wards.
import math
from kitlib import piece, rot, TAU
from common import merlons, merlon_ring, fire_bowl, door_leaf, bars

S = 'stone_keep'; WH = 3.0; WT = 0.8
T = ['keep', 'castle']


def wall_body(p, w=2.0, h=WH, mat=S):
    p.box(mat, (0, 0, 0), (w, WT + 0.14, 0.4))                                  # the plinth
    p.box(mat, (0, 0, 0.4), (w, WT, h - 0.55))
    p.box(mat, (0, 0, h - 0.15), (w, WT + 0.16, 0.15))                          # the coping course


@piece('keep_wall_straight', 'keep', T + ['wall'], foot=[2, 1])
def _(p): wall_body(p)


@piece('keep_wall_corner', 'keep', T + ['wall', 'corner'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0, 0), (1.14, 1.14, 0.45)); p.box(S, (0, 0, 0.45), (1.0, 1.0, WH - 0.4))
    p.box(S, (0, 0, WH + 0.05), (1.16, 1.16, 0.18))
    for sx in (-1, 1):
        for sy in (-1, 1): p.box(S, (sx * 0.4, sy * 0.4, WH + 0.23), (0.34, 0.34, 0.42), bevel=0.02)


@piece('keep_wall_end', 'keep', T + ['wall', 'end'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0, 0), (1.0, WT + 0.24, 0.5)); p.box(S, (0, 0, 0.5), (0.9, WT + 0.08, WH - 0.5))
    p.box(S, (0, 0, WH), (1.0, WT + 0.24, 0.16)); p.box(S, (0, 0, WH + 0.16), (0.7, WT - 0.1, 0.2), taper=(0.6, 0.6))


@piece('keep_wall_broken', 'keep', T + ['wall', 'ruin'], foot=[2, 1])
def _(p):
    p.box(S, (0, 0, 0), (2.0, WT + 0.14, 0.4))
    for x, w, h in [(-0.75, 0.5, 2.5), (-0.3, 0.4, 1.9), (0.1, 0.4, 1.3), (0.5, 0.4, 0.9), (0.85, 0.3, 0.45)]:
        p.box(S, (x, 0, 0.4), (w, WT, h), bevel=0.03)
    p.rock(S, (0.6, -0.6, 0), (0.6, 0.45, 0.3), seed=3, sub=1); p.rock(S, (0.1, -0.7, 0), (0.35, 0.3, 0.2), seed=5, sub=1)
    p.rock(S, (0.8, 0.55, 0), (0.5, 0.4, 0.25), seed=7, sub=1)


@piece('keep_wall_crenel', 'keep', T + ['wall', 'top', 'battlement'], foot=[2, 1])
def _(p):
    p.box(S, (0, -0.3, 0), (2.0, 0.26, 0.5)); merlons(p, S, -1.0, 1.0, -0.3, 0.5, 4)
    p.box(S, (0, 0.36, 0), (2.0, 0.16, 0.22))


@piece('keep_wall_arrowslit', 'keep', T + ['wall', 'arrowslit'], foot=[2, 1])
def _(p):
    p.box(S, (0, 0, 0), (2.0, WT + 0.14, 0.4)); p.box(S, (0, 0, WH - 0.15), (2.0, WT + 0.16, 0.15))
    for sx in (-1, 1): p.box(S, (sx * 0.54, 0, 0.4), (0.92, WT, WH - 0.55))
    p.box(S, (0, 0, 0.4), (0.16, WT, 0.75)); p.box(S, (0, 0, 2.25), (0.16, WT, 0.6))
    p.box('dark', (0, 0.1, 1.15), (0.16, WT - 0.3, 1.1))
    p.box('dark', (0, -0.36, 1.55), (0.4, 0.06, 0.12))                          # the cross-slit for a bow's sweep, a plain bar
    for sx in (-1, 1): p.box(S, (sx * 0.2, -0.42, 1.05), (0.12, 0.06, 1.3), bevel=0.015)


@piece('keep_gatehouse', 'keep', T + ['gate', 'gatehouse', 'passage'], foot=[4, 2])
def _(p):
    for sx in (-1, 1):
        p.box(S, (sx * 1.45, 0, 0), (1.24, 2.0, 0.5)); p.box(S, (sx * 1.45, 0, 0.5), (1.1, 1.86, 3.9))
        p.box(S, (sx * 1.45, 0, 4.4), (1.26, 2.02, 0.16))
        merlons(p, S, sx * 1.45 - 0.6, sx * 1.45 + 0.6, -0.86, 4.56, 2); merlons(p, S, sx * 1.45 - 0.6, sx * 1.45 + 0.6, 0.86, 4.56, 2)
        p.box('dark', (sx * 1.45, -0.94, 2.6), (0.12, 0.04, 0.8))
    p.arch(S, (0, -0.35, 0), 1.9, 3.5, 0.7, 1.5, 2.7)
    p.arch(S, (0, 0.5, 0), 1.9, 3.3, 0.6, 1.5, 2.7)
    p.box('wood_dark', (0, 0.1, 3.3), (1.8, 1.2, 0.08)); p.box(S, (0, -0.35, 3.5), (1.9, 0.86, 0.14)); merlons(p, S, -0.9, 0.9, -0.62, 3.64, 3)
    bars(p, 'iron', -0.75, 0.75, 1.5, 2.75, 0.02, 6, rad=0.035, cross=2, spikes=True)


@piece('keep_tower_round', 'keep', T + ['tower'], foot=[2, 2])
def _(p):
    p.lathe(S, (0, 0, 0), [(0, 0), (1.05, 0), (0.94, 0.7), (0.9, 4.3), (1.04, 4.55), (1.04, 4.8), (0.82, 4.8), (0.82, 4.6), (0, 4.6)], n=14, sharp=30)
    merlon_ring(p, S, 0.93, 4.8, 7)
    for a in (250, 320): p.box('dark', (0.93 * math.cos(math.radians(a)), 0.93 * math.sin(math.radians(a)), 2.4), (0.12, 0.08, 0.7), r=a + 90)


@piece('keep_tower_square', 'keep', T + ['tower'], foot=[2, 2])
def _(p):
    p.box(S, (0, 0, 0), (2.0, 2.0, 0.6), taper=(0.93, 0.93)); p.box(S, (0, 0, 0.6), (1.8, 1.8, 3.8))
    p.box(S, (0, 0, 4.4), (2.0, 2.0, 0.2))
    for y in (-0.88, 0.88): merlons(p, S, -1.0, 1.0, y, 4.6, 3, size=(0.3, 0.24, 0.42))
    for x in (-0.88, 0.88):
        p.box(S, (x, 0, 4.6), (0.24, 0.4, 0.42), bevel=0.02)
    p.box('dark', (0.4, -0.91, 2.2), (0.12, 0.04, 0.8)); p.box('dark', (0.91, 0.3, 3.0), (0.04, 0.12, 0.8))
    p.box('wood_dark', (0, 0, 4.4), (1.5, 1.5, 0.24))


@piece('keep_tower_roof', 'keep', T + ['tower', 'roof', 'top'], foot=[2, 2])
def _(p):
    p.lathe('roof_slate', (0, 0, 0), [(0, 0), (1.25, 0), (1.18, 0.12), (0.62, 1.1), (0, 2.4)], n=12, sharp=25)
    p.cyl('iron', (0, 0, 2.3), 0.03, 0.5, n=4, r2=0.005)


@piece('keep_tower_roof_square', 'keep', T + ['tower', 'roof', 'top'], foot=[2, 2])
def _(p):
    p.lathe('roof_slate', (0, 0, 0), [(0, 0), (1.62, 0), (1.5, 0.14), (0, 2.0)], n=4, smooth=False, phase=math.pi / 4)
    p.cyl('iron', (0, 0, 1.9), 0.03, 0.5, n=4, r2=0.005)


@piece('keep_stair', 'keep', T + ['stair'], blocks=False, foot=[1, 2])
def _(p):
    p.stairs(S, (0, 0, 0), 1.0, 4, rise=0.25, run=0.5)
    for sx in (-1, 1): p.box(S, (sx * 0.56, 0, 0), (0.12, 2.0, 0.3), lean=(0, 0)); 


@piece('keep_buttress', 'keep', T + ['wall', 'buttress'], foot=[1, 1])
def _(p):
    p.box(S, (0, 0.05, 0), (0.7, 0.9, 1.3)); p.box(S, (0, 0.05, 1.3), (0.7, 0.9, 0.35), taper=(1, 0.62), lean=(0, 0.17))
    p.box(S, (0, 0.22, 1.65), (0.6, 0.56, 0.9)); p.box(S, (0, 0.22, 2.55), (0.6, 0.56, 0.4), taper=(1, 0.3), lean=(0, 0.19))


@piece('keep_great_door', 'keep', T + ['door', 'gate'], foot=[2, 1])
def _(p):
    p.arch(S, (0, 0, 0), 2.0, 3.0, 0.5, 1.4, 2.5, pointed=True)
    for sx in (-1, 1): door_leaf(p, (sx * 0.35, 0.05, 0), 0.7, 2.45, 'wood', bands=3, ring=sx > 0)
    p.box('wood', (0, 0.08, 1.7), (1.4, 0.06, 0.85))
    p.box(S, (0, -0.02, 2.84), (2.1, 0.62, 0.16))


@piece('keep_drawbridge', 'keep', T + ['bridge', 'gate'], blocks=False, foot=[2, 3])
def _(p):
    p.planks('wood', (0, 0, 0.08), 1.9, 3.0, 0.1, 7)
    for y in (-1.3, 0, 1.3): p.box('beam', (0, y, 0), (2.0, 0.16, 0.08), grain=(1, 0, 0))
    for sx in (-1, 1):
        p.box('wood_dark', (sx * 0.94, 1.38, 0), (0.14, 0.14, 1.5))
        p.chain('iron', (sx * 0.94, 1.3, 1.45), (sx * 0.94, -1.3, 0.22), rad=0.035, sag=0.12)
        p.box('iron', (sx * 0.94, -1.3, 0.14), (0.12, 0.2, 0.08))


def banner(p, cloth):
    p.cyl('wood_dark', (0, 0, 0), 0.06, 3.3, n=6, r2=0.045); p.cyl(S, (0, 0, 0), 0.2, 0.18, n=8, r2=0.14)
    p.tube('wood_dark', [(-0.05, -0.04, 3.05), (0.75, -0.04, 3.05)], 0.035, n=5)
    p.lathe('iron', (0, 0, 3.28), [(0, 0), (0.06, 0.08), (0, 0.3)], n=4, smooth=False)
    p.cloth(cloth, (0.38, -0.05, 3.03), 0.6, 1.7, wave=0.06, tatter=0.12)


@piece('keep_banner_plain', 'keep', T + ['banner', 'neutral'], foot=[1, 1])
def _(p): banner(p, 'cloth_plain')


@piece('keep_banner_red', 'keep', T + ['banner', 'velscour'], foot=[1, 1])
def _(p): banner(p, 'cloth_red')


@piece('keep_banner_pale', 'keep', T + ['banner', 'tessariel'], foot=[1, 1])
def _(p): banner(p, 'cloth_pale')


def well(p, stone='cobble', roof='roof_shingle'):
    p.lathe(stone, (0, 0, 0), [(0, 0), (0.6, 0), (0.56, 0.62), (0.42, 0.62), (0.42, 0.42), (0, 0.42)], n=10, sharp=35)
    p.cyl('dark', (0, 0, 0.42), 0.41, 0.02, n=10)
    for sx in (-1, 1): p.box('wood_dark', (sx * 0.52, 0, 0.3), (0.1, 0.1, 1.45))
    p.tube('wood', [(-0.56, 0, 1.45), (0.56, 0, 1.45)], 0.05, n=6)
    p.roof(roof, (0, 0, 1.7), 1.5, 1.0, 0.45)
    p.tube('rope', [(0.1, 0, 1.45), (0.1, 0, 0.85)], 0.015, n=3)
    p.lathe('wood', (0.1, 0, 0.66), [(0, 0), (0.09, 0), (0.11, 0.2), (0.09, 0.2), (0.08, 0.04), (0, 0.04)], n=7)


@piece('keep_well', 'keep', T + ['well', 'ward'], foot=[1, 1])
def _(p): well(p)


@piece('keep_stable', 'keep', T + ['building', 'stable', 'ward'], foot=[3, 2])
def _(p):
    p.box('wood', (0, 0.85, 0), (3.0, 0.1, 1.7), grain=(0, 0, 1))
    for x in (-1.45, 1.45): p.box('wood', (x, 0, 0), (0.1, 1.8, 1.9), grain=(0, 0, 1))
    for x in (-1.42, -0.48, 0.48, 1.42): p.box('wood_dark', (x, -0.85, 0), (0.14, 0.14, 2.2))
    for x in (-0.48, 0.48): p.box('wood', (x, 0.1, 0), (0.08, 1.5, 1.0), grain=(0, 1, 0))
    p.box('roof_shingle', (0, 0, 1.78), (3.3, 2.3, 0.1), r=(-14, 0, 0))
    p.box('beam', (0, -0.85, 2.14), (3.0, 0.12, 0.12), grain=(1, 0, 0))
    p.rock('straw', (-0.95, 0.35, 0), (0.8, 0.8, 0.45), seed=2, sub=1, rough=0.2); p.rock('straw', (0.95, 0.4, 0), (0.7, 0.7, 0.3), seed=4, sub=1, rough=0.2)
    p.box('wood_dark', (0, -0.45, 0), (0.7, 0.3, 0.3)); p.box('water', (0, -0.45, 0.27), (0.6, 0.2, 0.04))


@piece('keep_barracks', 'keep', T + ['building', 'barracks', 'ward'], foot=[4, 2])
def _(p):
    p.box(S, (0, 0, 0), (4.0, 2.0, 2.2))
    p.roof('roof_slate', (0, 0, 2.2), 4.3, 2.4, 1.2)
    p.box(S, (1.3, 0, 2.6), (0.5, 0.5, 1.3)); p.box(S, (1.3, 0, 3.9), (0.6, 0.6, 0.1))
    door_leaf(p, (-1.0, -1.02, 0), 0.8, 1.7, 'wood', th=0.06)
    p.box(S, (-1.0, -1.03, 1.7), (1.0, 0.1, 0.16))
    for x in (0.2, 1.3):
        p.box('dark', (x, -1.01, 1.1), (0.4, 0.04, 0.55)); p.box('wood_dark', (x, -1.03, 1.05), (0.5, 0.06, 0.06))
        p.box('wood_dark', (x, -1.03, 1.1), (0.05, 0.05, 0.55))
    p.box('dark', (2.01, 0, 1.2), (0.04, 0.4, 0.55))


@piece('keep_hall_front', 'keep', T + ['building', 'hall', 'front'], foot=[4, 1])
def _(p):
    p.arch(S, (0, 0, 0), 4.0, 3.6, 0.7, 1.4, 2.6, pointed=True)
    p.roof(S, (0, 0, 3.6), 0.7, 4.0, 1.5, r=90)
    for sx in (-1, 1):
        p.box(S, (sx * 1.9, -0.3, 0), (0.5, 0.5, 2.6)); p.box(S, (sx * 1.9, -0.25, 2.6), (0.5, 0.4, 0.5), taper=(1, 0.3), lean=(0, 0.12))
        p.box('dark', (sx * 1.2, -0.34, 1.2), (0.3, 0.04, 1.3)); p.box(S, (sx * 1.2, -0.36, 1.08), (0.44, 0.08, 0.12))
    for sx in (-1, 1): door_leaf(p, (sx * 0.35, 0.1, 0), 0.7, 2.5, 'wood_dark', bands=3, ring=False)
    p.box('wood_dark', (0, 0.12, 1.7), (1.4, 0.06, 0.9))


@piece('keep_throne_dais', 'keep', T + ['throne', 'hall', 'furniture'], foot=[3, 2])
def _(p):
    p.box('stone_slab', (0, 0, 0), (3.0, 2.0, 0.25), bevel=0.03); p.box('stone_slab', (0, 0.2, 0.25), (2.2, 1.5, 0.25), bevel=0.03)
    p.box(S, (0, 0.45, 0.5), (0.9, 0.8, 0.55), bevel=0.03)
    p.box(S, (0, 0.78, 1.05), (0.9, 0.2, 1.9), taper=(0.7, 1), bevel=0.03)
    for sx in (-1, 1):
        p.box(S, (sx * 0.4, 0.4, 1.05), (0.16, 0.7, 0.35), bevel=0.03)
        p.box(S, (sx * 0.52, 0.8, 0.5), (0.2, 0.24, 2.9), taper=(0.5, 0.5), bevel=0.03)
    p.box('wood_dark', (0, 0.35, 1.05), (0.6, 0.6, 0.06))


@piece('keep_long_table', 'keep', T + ['table', 'hall', 'furniture'], foot=[3, 1])
def _(p):
    p.planks('wood', (0, 0, 0.72), 2.8, 0.9, 0.08, 4, along='x')
    for x in (-1.1, 1.1):
        p.box('wood_dark', (x, 0, 0), (0.12, 0.7, 0.72)); p.box('wood_dark', (x, 0, 0), (0.18, 0.86, 0.08))
    p.box('beam', (0, 0, 0.3), (2.2, 0.08, 0.1), grain=(1, 0, 0))
    for sy in (-1, 1):
        p.box('wood', (0, sy * 0.72, 0.4), (2.6, 0.28, 0.06), grain=(1, 0, 0))
        for x in (-1.0, 1.0): p.box('wood_dark', (x, sy * 0.72, 0), (0.08, 0.24, 0.4))
    p.lathe('bronze', (-0.6, 0.1, 0.8), [(0, 0), (0.07, 0), (0.03, 0.05), (0.03, 0.14), (0.08, 0.2), (0, 0.19)], n=6)
    p.lathe('bronze', (0.5, -0.15, 0.8), [(0, 0), (0.16, 0.02), (0.18, 0.05), (0, 0.03)], n=8)
    p.cyl('bone', (0.9, 0.2, 0.8), 0.03, 0.2, n=5); p.lathe('lamp', (0.9, 0.2, 1.0), [(0, 0), (0.025, 0.03), (0, 0.09)], n=4, smooth=False)


@piece('keep_weapon_rack', 'keep', T + ['rack', 'furniture', 'armoury'], foot=[1, 1])
def _(p):
    for sx in (-1, 1):
        p.box('wood_dark', (sx * 0.42, 0.1, 0), (0.08, 0.08, 1.5)); p.box('wood_dark', (sx * 0.42, 0, 0), (0.1, 0.5, 0.08))
    for z in (0.35, 1.2): p.box('beam', (0, 0.1, z), (0.92, 0.07, 0.1), grain=(1, 0, 0))
    for i, x in enumerate((-0.28, -0.1, 0.08)):
        p.tube('wood', [(x, -0.02, 0.02), (x, 0.06, 1.75 + 0.1 * (i % 2))], 0.022, n=5)
        p.lathe('iron', (x, 0.065, 1.75 + 0.1 * (i % 2)), [(0, 0), (0.045, 0.08), (0, 0.3)], n=4, smooth=False, squash=0.4)
    p.lathe('iron', (0.28, -0.02, 0.62), [(0, -0.02), (0.2, -0.01), (0.2, 0.01), (0.05, 0.05), (0, 0.07)], n=10, r=(80, 0, 0))
    p.lathe('wood', (0.28, -0.015, 0.62), [(0.19, 0.012), (0.06, 0.05)], n=10, r=(80, 0, 0))


@piece('keep_brazier', 'keep', T + ['brazier', 'fire', 'light'], light=dict(color='#ff9a4a', intensity=1.4, y=1.2), foot=[1, 1])
def _(p):
    for i in range(3):
        a = TAU * i / 3 + 0.5
        p.tube('iron', [(0.3 * math.cos(a), 0.3 * math.sin(a), 0), (0.12 * math.cos(a), 0.12 * math.sin(a), 0.75), (0.26 * math.cos(a), 0.26 * math.sin(a), 0.98)], 0.03, n=4)
    p.ring('iron', (0, 0, 0.45), 0.2, 0.02, n=8, m=3)
    fire_bowl(p, (0, 0, 0.82), 0.33)


@piece('keep_hanging_cage', 'keep', T + ['cage', 'gibbet', 'grim'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (-0.45, 0, 0), (0.16, 0.16, 3.0)); p.box('wood_dark', (-0.45, 0, 0), (0.5, 0.5, 0.12))
    p.beam('wood_dark', (-0.5, 0, 2.85), (0.4, 0, 2.85), 0.13); p.beam('wood_dark', (-0.45, 0, 2.2), (-0.05, 0, 2.8), 0.09)
    p.chain('iron', (0.25, 0, 2.8), (0.25, 0, 2.2), rad=0.03)
    for z in (0.95, 1.55, 2.15): p.ring('iron', (0.25, 0, z), 0.3 if z < 2 else 0.2, 0.022, n=8, m=3)
    for i in range(8):
        a = TAU * i / 8
        c, s = math.cos(a), math.sin(a)
        p.tube('iron', [(0.25 + 0.3 * c, 0.3 * s, 0.95), (0.25 + 0.3 * c, 0.3 * s, 1.55), (0.25 + 0.2 * c, 0.2 * s, 2.15)], 0.016, n=3)
    p.cyl('iron', (0.25, 0, 0.92), 0.3, 0.04, n=8)
    p.rock('bone', (0.25, 0, 0.96), (0.3, 0.26, 0.14), seed=9, sub=1, rough=0.3)



@piece('keep_bench', 'keep', T + ['bench', 'furniture'], foot=[1, 1])
def _(p):
    p.planks('wood', (0, 0, 0.4), 0.96, 0.38, 0.06, 2, along='x')
    for sx in (-1, 1):
        p.box('wood_dark', (sx * 0.37, 0, 0), (0.08, 0.34, 0.4)); p.box('wood_dark', (sx * 0.37, 0, 0), (0.12, 0.4, 0.06))
    p.box('beam', (0, 0, 0.15), (0.74, 0.06, 0.06), grain=(1, 0, 0))


@piece('keep_curtain', 'keep', T + ['curtain', 'drape', 'neutral'], blocks=False, foot=[1, 1])
def _(p):
    p.tube('wood_dark', [(-0.58, 0.1, 3.35), (0.58, 0.1, 3.35)], 0.045, n=6)
    for sx in (-1, 1): p.lathe('bronze', (sx * 0.6, 0.1, 3.35), [(0, -0.06), (0.07, 0), (0, 0.06)], n=6, r=(0, 90, 0))
    p.cloth('cloth_wine', (0, 0.1, 3.3), 1.12, 3.25, wave=0.13, nx=9, nz=9, sag=0.03)
    p.tube('rope', [(0.48, 0.0, 1.5), (0.3, -0.08, 1.38), (0.56, 0.02, 1.25)], 0.025, n=4)
    p.lathe('cloth_wine', (0.56, 0.02, 1.0), [(0, 0), (0.05, 0.02), (0.035, 0.25), (0, 0.27)], n=5)


@piece('keep_shelf', 'keep', T + ['shelf', 'furniture', 'books', 'store'], foot=[1, 1])
def _(p):
    W, D, H = 0.96, 0.42, 2.05
    for sx in (-1, 1): p.box('wood_dark', (sx * (W / 2 - 0.03), 0, 0), (0.06, D, H))
    p.box('wood_dark', (0, D / 2 - 0.02, 0), (W, 0.04, H))
    for z in (0.04, 0.52, 1.02, 1.52, 2.0): p.box('wood', (0, 0, z), (W, D, 0.05), grain=(1, 0, 0))
    mats = ['canvas', 'cloth_plain', 'beam', 'wood_char', 'cloth_wine', 'plate']
    for k, z in enumerate((0.09, 0.57, 1.07)):
        x = -W / 2 + 0.08
        while x < W / 2 - 0.12:
            bw = 0.05 + 0.04 * p.rng.random(); bh = 0.24 + 0.14 * p.rng.random(); lean = (p.rng.random() - 0.5) * 8 if p.rng.random() < 0.2 else 0
            p.box(mats[int(p.rng.random() * len(mats))], (x + bw / 2, -0.02, z), (bw, 0.28, bh), r=(0, lean, 0), bevel=0.008)
            x += bw + 0.01
            if p.rng.random() < 0.12: x += 0.1
    for i, x in enumerate((-0.28, 0.0, 0.25)):
        p.lathe('bronze' if i % 2 else 'bone', (x, -0.02, 1.57), [(0, 0), (0.08, 0), (0.1, 0.12), (0.05, 0.24), (0.06, 0.28), (0, 0.28)], n=7)


@piece('keep_sconce', 'keep', T + ['sconce', 'torch', 'light', 'wall-dressing'], blocks=False, light=dict(color='#ffa040', intensity=1.1, y=2.2), foot=[1, 1])
def _(p):
    p.box('iron', (0, 0.47, 1.45), (0.18, 0.06, 0.55))
    p.tube('iron', [(0, 0.46, 1.62), (0, 0.3, 1.7), (0, 0.24, 1.86)], 0.028, n=4)
    p.lathe('iron', (0, 0.24, 1.82), [(0, 0), (0.05, 0), (0.11, 0.15), (0.12, 0.2), (0.1, 0.2)], n=6)
    p.cyl('wood_dark', (0, 0.24, 1.86), 0.035, 0.3, n=5)
    p.lathe('fire', (0, 0.24, 2.08), [(0.08, 0), (0.06, 0.13), (0, 0.34)], n=5, smooth=False)