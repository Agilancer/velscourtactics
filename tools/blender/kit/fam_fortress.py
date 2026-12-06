# The underground fortress: big, square-shouldered work in dark dressed stone, bronze and iron, with fire under it.
import math
from mathutils import Vector
from kitlib import piece, rot, TAU
from common import fire_bowl, bars

F = 'stone_fort'; B = 'stone_dark'
T = ['fortress', 'underground']


@piece('fort_pillar_colossal', 'fortress', T + ['pillar', 'colossal'], foot=[2, 2])
def _(p):
    p.box(F, (0, 0, 0), (2.0, 2.0, 0.5), bevel=0.04); p.box(F, (0, 0, 0.5), (1.7, 1.7, 0.4), bevel=0.04)
    p.lathe(F, (0, 0, 0.9), [(0.8, 0), (0.72, 0.3), (0.68, 5.0), (0.8, 5.3)], n=8, smooth=False, phase=math.pi / 8)
    p.lathe('bronze', (0, 0, 1.25), [(0.74, 0), (0.78, 0.05), (0.78, 0.3), (0.73, 0.35)], n=8, smooth=False, phase=math.pi / 8)
    p.lathe('bronze', (0, 0, 5.5), [(0.71, 0), (0.76, 0.05), (0.76, 0.3), (0.74, 0.35)], n=8, smooth=False, phase=math.pi / 8)
    p.box(F, (0, 0, 6.2), (1.7, 1.7, 0.35), taper=(1.12, 1.12)); p.box(F, (0, 0, 6.55), (2.0, 2.0, 0.45), bevel=0.04)


@piece('fort_pillar_square', 'fortress', T + ['pillar'], foot=[1, 1])
def _(p):
    p.box(F, (0, 0, 0), (1.0, 1.0, 0.4), bevel=0.03); p.box(F, (0, 0, 0.4), (0.7, 0.7, 3.0), taper=(0.92, 0.92), bevel=0.04)
    p.box('bronze', (0, 0, 0.5), (0.74, 0.74, 0.16)); p.box(F, (0, 0, 3.4), (0.7, 0.7, 0.25), taper=(1.35, 1.35)); p.box(F, (0, 0, 3.65), (1.0, 1.0, 0.35), bevel=0.03)


@piece('fort_colonnade', 'fortress', T + ['colonnade', 'passage'], foot=[4, 1])
def _(p):
    for sx in (-1, 1):
        p.box(F, (sx * 1.5, 0, 0), (1.0, 1.0, 0.4), bevel=0.03); p.box(F, (sx * 1.5, 0, 0.4), (0.7, 0.7, 2.9), bevel=0.04)
        p.box('bronze', (sx * 1.5, 0, 0.5), (0.74, 0.74, 0.14)); p.box(F, (sx * 1.5, 0, 3.3), (0.7, 0.7, 0.3), taper=(1.3, 1.3))
    p.arch(F, (0, 0, 2.2), 4.0, 2.2, 0.8, 2.3, 1.15, seg=8)
    p.box(F, (0, 0, 4.4), (4.1, 1.0, 0.3), bevel=0.03)


@piece('fort_bridge_span', 'fortress', T + ['bridge', 'span', 'chasm'], blocks=False, foot=[2, 4], hang=True)
def _(p):
    p.box(F, (0, 0, -0.3), (2.0, 4.0, 0.3))
    p.arch(B, (-0.85, 0, -2.3), 4.0, 2.0, 0.3, 3.4, 1.7, r=90); p.arch(B, (0.85, 0, -2.3), 4.0, 2.0, 0.3, 3.4, 1.7, r=90)
    p.box(B, (0, 0, -0.75), (1.5, 4.0, 0.45))
    for sx in (-1, 1):
        p.box(F, (sx * 0.9, 0, 0), (0.2, 4.0, 0.4))
        for y in (-1.5, 0, 1.5): p.box(F, (sx * 0.9, y, 0.4), (0.26, 0.5, 0.2), bevel=0.02)


@piece('fort_bridge_end', 'fortress', T + ['bridge', 'end', 'chasm'], blocks=False, foot=[2, 1])
def _(p):
    p.box(F, (0, 0, 0), (2.0, 1.0, 0.06))
    for sx in (-1, 1):
        p.box(F, (sx * 0.86, 0, 0), (0.44, 1.0, 0.5), bevel=0.03); p.box(F, (sx * 0.86, 0, 0.5), (0.34, 0.7, 1.9), taper=(0.8, 0.8), bevel=0.03)
        p.box('bronze', (sx * 0.86, 0, 2.4), (0.32, 0.6, 0.12)); fire_bowl(p, (sx * 0.86, 0, 2.52), 0.2, 'bronze')


@piece('fort_forge', 'fortress', T + ['forge', 'fire', 'light'], light=dict(color='#ff7a2a', intensity=2.0, y=1.2), foot=[3, 2])
def _(p):
    p.box(F, (0, 0.2, 0), (3.0, 1.6, 0.9), bevel=0.03); p.box('dark', (0, -0.1, 0.9), (2.0, 0.8, 0.02))
    p.rock('lava', (0, -0.1, 0.86), (1.9, 0.75, 0.25), seed=3, sub=2, rough=0.25, uvscale=0.5)
    p.box(F, (0, 0.85, 0.9), (3.0, 0.3, 1.2))
    for sx in (-1, 1): p.box(F, (sx * 1.3, 0.2, 0.9), (0.4, 1.0, 1.2))
    p.box(F, (0, 0.3, 2.1), (3.0, 1.4, 0.5), taper=(0.5, 0.6), lean=(0, 0.2)); p.box(F, (0, 0.5, 2.6), (1.5, 0.84, 2.6), taper=(0.8, 0.8))
    p.box(B, (0, 0.5, 5.2), (1.4, 0.86, 0.2))
    p.box('iron', (0, -0.42, 2.1), (2.6, 0.06, 0.12)); p.box(F, (0, -0.85, 0), (1.2, 0.5, 0.45), bevel=0.03); p.box('water', (0, -0.85, 0.42), (1.0, 0.36, 0.04))


@piece('fort_anvil', 'fortress', T + ['anvil', 'forge'], foot=[1, 1])
def _(p):
    p.cyl('wood_dark', (0, 0, 0), 0.34, 0.5, n=8); p.ring('iron', (0, 0, 0.38), 0.345, 0.02, n=8, m=3)
    p.box('iron', (0, 0, 0.5), (0.4, 0.26, 0.1)); p.box('iron', (0, 0, 0.6), (0.22, 0.16, 0.16)); p.box('iron', (0, 0, 0.76), (0.6, 0.24, 0.14), bevel=0.02)
    p.lathe('iron', (0.3, 0, 0.83), [(0.09, 0), (0, 0.34)], n=6, r=(0, 90, 0))
    p.tube('wood', [(-0.1, -0.05, 0.92), (-0.5, -0.2, 0.96)], 0.022, n=5); p.box('iron', (-0.1, -0.05, 0.9), (0.1, 0.22, 0.1), r=20)


@piece('fort_gear', 'fortress', T + ['gear', 'machine'], foot=[3, 1])
def _(p):
    R = 1.25
    p.lathe('rust', (0, 0, 1.45), [(0.3, -0.16), (0.3, 0.16), (0.2, 0.2), (0, 0.2)], n=10, r=(90, 0, 0)); p.lathe('rust', (0, 0, 1.45), [(0.3, -0.16), (0.2, -0.2), (0, -0.2)], n=10, r=(90, 0, 0))
    p.lathe('iron', (0, 0, 1.45), [(R - 0.22, -0.12), (R, -0.12), (R, 0.12), (R - 0.22, 0.12), (R - 0.22, -0.12)], n=20, r=(90, 0, 0), smooth=False)
    for i in range(6):
        a = TAU * i / 6
        p.beam('iron', (0.25 * math.cos(a), 0, 1.45 + 0.25 * math.sin(a)), ((R - 0.18) * math.cos(a), 0, 1.45 + (R - 0.18) * math.sin(a)), 0.14)
    for i in range(14):
        a = TAU * i / 14
        p.box('iron', ((R - 0.02) * math.cos(a), 0, 1.45 + (R - 0.02) * math.sin(a) - 0.0), (0.2, 0.22, 0.24), r=(0, 90 - math.degrees(a), 0), taper=(0.7, 1))
    for sy in (-1, 1):
        p.box(F, (0, sy * 0.36, 0), (1.0, 0.24, 0.3)); p.box(F, (0, sy * 0.36, 0.3), (0.5, 0.2, 1.3), taper=(0.6, 1))
    p.cyl('bronze', (0, -0.5, 1.45), 0.1, 1.0, n=6, r=(-90, 0, 0))


@piece('fort_crucible', 'fortress', T + ['crucible', 'fire', 'light'], light=dict(color='#ff8a30', intensity=1.8, y=1.5), foot=[2, 1])
def _(p):
    for sx in (-1, 1):
        p.box(F, (sx * 0.85, 0, 0), (0.3, 0.9, 0.3)); p.beam('iron', (sx * 0.85, -0.3, 0.3), (sx * 0.85, 0, 1.3), 0.12); p.beam('iron', (sx * 0.85, 0.3, 0.3), (sx * 0.85, 0, 1.3), 0.12)
    p.tube('iron', [(-0.95, 0, 1.25), (0.95, 0, 1.25)], 0.06, n=6)
    p.lathe('iron', (0, 0, 0.5), [(0, 0), (0.35, 0), (0.55, 0.3), (0.62, 0.9), (0.66, 1.0), (0.56, 1.0), (0.5, 0.86), (0, 0.86)], n=10)
    p.cyl('lava', (0, 0, 1.36), 0.5, 0.03, n=10, uvscale=0.5); p.ring('bronze', (0, 0, 1.2), 0.63, 0.04, n=10, m=4)


@piece('fort_rail', 'fortress', T + ['rail', 'track', 'floor'], blocks=False, foot=[1, 2])
def _(p):
    for i in range(4): p.box('wood_dark', (0, -0.75 + i * 0.5, 0), (0.9, 0.16, 0.07), grain=(1, 0, 0))
    for sx in (-1, 1): p.box('iron', (sx * 0.3, 0, 0.07), (0.06, 2.0, 0.07))


@piece('fort_rail_end', 'fortress', T + ['rail', 'track', 'buffer'], foot=[1, 1])
def _(p):
    for i in range(2): p.box('wood_dark', (0, -0.25 + i * 0.5, 0), (0.9, 0.16, 0.07), grain=(1, 0, 0))
    for sx in (-1, 1):
        p.box('iron', (sx * 0.3, -0.1, 0.07), (0.06, 0.8, 0.07)); p.beam('wood_dark', (sx * 0.3, 0.4, 0), (sx * 0.3, 0.2, 0.6), 0.12)
    p.box('wood_dark', (0, 0.2, 0.45), (0.9, 0.16, 0.22), grain=(1, 0, 0)); p.box('iron', (0, 0.11, 0.5), (0.6, 0.03, 0.1))


@piece('fort_ore_cart', 'fortress', T + ['cart', 'ore', 'track'], foot=[1, 1])
def _(p):
    p.box('wood_dark', (0, 0, 0.22), (0.7, 0.9, 0.08)); p.box('plate', (0, 0, 0.3), (0.8, 1.0, 0.5), taper=(1.15, 1.1))
    p.box('iron', (0, 0, 0.74), (0.96, 1.14, 0.06)); p.box('dark', (0, 0, 0.78), (0.8, 0.98, 0.02))
    for sx in (-1, 1):
        for sy in (-1, 1): p.cyl('iron', (sx * 0.34, sy * 0.3, 0.16), 0.16, 0.06, n=8, r=(0, 90, 0))
    for i, (x, y, s) in enumerate(((-0.15, -0.2, 0.42), (0.18, 0.1, 0.5), (-0.1, 0.3, 0.36), (0.2, -0.3, 0.3))):
        p.rock('slag' if i % 2 else 'basalt', (x, y, 0.72), (s, s, s * 0.6), seed=i + 2, sub=1)
    p.rock('crystal_amber', (0, 0, 0.8), (0.2, 0.2, 0.22), seed=9, sub=1)


@piece('fort_stair_flight', 'fortress', T + ['stair'], blocks=False, foot=[2, 3])
def _(p):
    p.stairs(F, (0, 0, 0), 1.5, 6, rise=0.25, run=0.5)
    for sx in (-1, 1):
        p.box(F, (sx * 0.88, 0, 0), (0.25, 3.0, 0.6), bevel=0.02); p.box(F, (sx * 0.88, 0.75, 0.6), (0.25, 1.5, 0.75), bevel=0.02)
        p.box(F, (sx * 0.88, -1.3, 0.6), (0.3, 0.4, 0.3), bevel=0.03); p.box(F, (sx * 0.88, 1.3, 1.35), (0.3, 0.4, 0.3), bevel=0.03)


@piece('fort_statue_warrior', 'fortress', T + ['statue', 'warrior'], foot=[2, 2])
def _(p):
    S = F
    p.box(S, (0, 0, 0), (1.8, 1.6, 0.6), bevel=0.04); p.box(S, (0, 0, 0.6), (1.5, 1.3, 0.2), bevel=0.03)
    for sx in (-1, 1):
        p.box(S, (sx * 0.3, 0.05, 0.8), (0.4, 0.5, 1.5), taper=(0.9, 0.9), bevel=0.04)                         # legs
        p.box(S, (sx * 0.72, 0, 3.1), (0.34, 0.44, 0.9), bevel=0.05, r=(14, 0, 0))                             # upper arms
        p.box(S, (sx * 0.42, -0.36, 2.55), (0.3, 0.34, 0.75), bevel=0.05, r=(-50, 0, sx * -32))                # forearms, to the hilt
        p.box(S, (sx * 0.74, 0.02, 3.85), (0.5, 0.6, 0.3), bevel=0.06, taper=(0.7, 0.8))                       # pauldrons
    p.box(S, (0, 0.05, 2.2), (1.0, 0.56, 0.4), bevel=0.05, taper=(1.0, 1.0))                                   # hips, a skirt of plates
    p.box(S, (0, 0.05, 2.6), (0.9, 0.56, 1.3), taper=(1.3, 1.05), bevel=0.06)                                  # the chest
    p.box(S, (0, 0.03, 3.9), (0.44, 0.46, 0.56), bevel=0.08, taper=(0.86, 0.86))                               # the helm, no face
    p.box('dark', (0, -0.21, 4.1), (0.3, 0.04, 0.07))
    p.box(S, (0, -0.52, 0.8), (0.18, 0.08, 2.0), bevel=0.02, taper=(1, 1))                                     # the blade, point down
    p.box(S, (0, -0.52, 2.8), (0.7, 0.12, 0.1), bevel=0.02); p.box(S, (0, -0.52, 2.9), (0.1, 0.1, 0.36), bevel=0.02)
    p.box(S, (0, 0.34, 2.3), (0.9, 0.1, 1.5), taper=(1.1, 1), lean=(0, -0.02))                                 # a cloak's slab behind


@piece('fort_gate_iron', 'fortress', T + ['gate', 'door'], foot=[4, 1])
def _(p):
    for sx in (-1, 1):
        p.box(F, (sx * 1.6, 0, 0), (0.8, 1.0, 0.5), bevel=0.03); p.box(F, (sx * 1.6, 0, 0.5), (0.66, 0.86, 3.5), bevel=0.03)
        p.box('plate', (sx * 0.62, 0, 0), (1.22, 0.14, 3.7)); 
        for z in (0.5, 1.8, 3.1): p.box('bronze', (sx * 0.62, -0.02, z), (1.22, 0.2, 0.18))
        p.ring('bronze', (sx * 0.2, -0.14, 1.75), 0.14, 0.03, n=8, m=4, r=(90, 0, 0))
        p.box('iron', (sx * 1.6, -0.45, 3.2), (0.3, 0.06, 0.3))
    p.box(F, (0, 0, 4.0), (4.0, 1.0, 0.5), bevel=0.03); p.box(F, (0, 0, 3.7), (2.6, 0.5, 0.3))
    p.box(F, (0, 0, 4.5), (3.0, 0.8, 0.25), taper=(0.85, 0.8))


@piece('fort_lava_channel', 'fortress', T + ['lava', 'channel', 'hazard', 'light'], light=dict(color='#ff6a20', intensity=1.6, y=0.5), foot=[2, 1])
def _(p):
    for sy in (-1, 1):
        for x in (-0.5, 0.5): p.box(F, (x, sy * 0.4, 0), (0.98, 0.2, 0.22), bevel=0.03)
    p.box('lava', (0, 0, 0), (2.0, 0.62, 0.1))


@piece('fort_lava_edge', 'fortress', T + ['lava', 'edge', 'kerb'], light=dict(color='#ff6a20', intensity=1.0, y=0.4), foot=[2, 1])
def _(p):
    for x, h in ((-0.67, 0.3), (0, 0.24), (0.67, 0.32)): p.box(F, (x, 0.2, 0), (0.64, 0.5, h), bevel=0.04)
    p.box('lava', (0, -0.25, 0), (2.0, 0.5, 0.08)); p.rock('basalt', (-0.4, -0.18, 0), (0.4, 0.3, 0.16), seed=4, sub=1)


@piece('fort_brazier_great', 'fortress', T + ['brazier', 'fire', 'light'], light=dict(color='#ff9a4a', intensity=2.0, y=1.9), foot=[1, 1])
def _(p):
    p.box(F, (0, 0, 0), (0.9, 0.9, 0.3), bevel=0.03); p.lathe(F, (0, 0, 0.3), [(0.34, 0), (0.26, 0.15), (0.24, 0.8), (0.32, 0.95)], n=8, smooth=False, phase=math.pi / 8)
    fire_bowl(p, (0, 0, 1.25), 0.5, 'bronze')


@piece('fort_wall', 'fortress', T + ['wall'], foot=[2, 1])
def _(p):
    p.box(F, (0, 0, 0), (2.0, 1.0, 0.5)); p.box(F, (0, 0, 0.5), (2.0, 0.86, 3.0)); p.box(B, (0, 0, 3.5), (2.0, 1.0, 0.25))
    for x in (-0.99, 0.99): p.box(F, (x * 0.87, -0.44, 0.5), (0.26, 0.1, 3.0))
    p.box('bronze', (0, -0.44, 2.9), (1.48, 0.05, 0.16))
