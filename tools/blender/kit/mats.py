# The kit's surfaces: one small tiling picture each, made by textures.py into assets/tex/kit/<name>.jpg from the game's
# own tiling textures (assets/tex) and bm's (tex/p2, phobos/tex), or painted in code where nothing fits (lava, crystal).
# src: G = assets/tex, P = bm's tex/p2, H = bm's phobos/tex, or ('gen', kind).  px: the longer side of the picture.
# tile: how many tiles (metres) one repeat covers, (across, up).  tint/gain/sat: colour work on the source.
# grain: 'u' if the wood's grain runs across the picture (it is taken to run up it otherwise).  glow: it gives light.
import os

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
BM = os.environ.get('BM_TEX', '/home/user/agilancer/bm/assets/game')
SRC = {'G': os.path.join(ROOT, 'assets', 'tex'), 'P': os.path.join(BM, 'tex', 'p2'), 'H': os.path.join(BM, 'phobos', 'tex')}
OUT = os.path.join(ROOT, 'assets', 'tex', 'kit')


def M(src, tile=2.0, px=256, **k):
    t = tile if isinstance(tile, tuple) else (tile, tile)
    return dict(src=src, tile=t, px=px, **k)


MATS = {
    # dressed stone
    'stone_keep':   M('H:castle_stone', 2.4, 384, gain=1.5),
    'stone_dark':   M('H:keep_wall', 2.4, 256, gain=1.5),
    'stone_fort':   M('H:basalt', 2.4, 384, gain=1.45),
    'stone_crypt':  M('G:crypt/cata_wall', 2.4, 384, gain=1.25),
    'stone_slab':   M('G:crypt/cata_block', 2.0, 256, gain=1.2),
    'flags':        M('G:crypt/cata_floor', 2.0, 256, gain=1.2),
    'skulls':       M('G:crypt/skulls', 1.3, 256, gain=1.1),
    'niches':       M('G:crypt/niches', 1.8, 256, gain=1.15),
    'sandstone':    M('G:ashlar', (3.5, 2.0), 448, gain=1.25, tint=(1.05, 0.98, 0.86)),
    'marble':       M('P:p2_mausoleum_marble', 2.0, 256, gain=1.05),
    'brick':        M('H:clay_brick', 1.6, 256, gain=1.15),
    'cobble':       M('G:rubble', (3.5, 2.0), 448, gain=1.1),
    'setts':        M('H:setts', 2.0, 256, gain=1.3),
    # living rock
    'rock':         M('G:granite_1', 2.2, 256, gain=1.25, sat=0.7),
    'rock_cliff':   M('P:p2_granite_cliff', 2.6, 256, gain=1.3),
    'rock_cave':    M('G:granite_1', 2.2, 256, gain=1.0, tint=(0.95, 0.86, 0.78), sat=0.6),
    'rock_red':     M('G:limestone_1', 2.4, 256, gain=0.95, tint=(1.0, 0.62, 0.42)),
    'rock_sand':    M('G:limestone_1', 2.4, 256, gain=1.02, tint=(1.0, 0.86, 0.62)),
    'basalt':       M('G:basalt_1', 2.0, 256, gain=1.5),
    'basalt_cols':  M('P:p2_basalt_columns', 1.6, 256, gain=1.5),
    'obsidian':     M('P:p2_obsidian', 2.0, 256, gain=1.3),
    'snow':         M('G:snow_1', 2.4, 256, gain=1.45),
    'ice':          M('G:frost_1', 2.0, 256, gain=1.25, tint=(0.9, 0.98, 1.08), sat=0.7),
    'salt':         M('G:limestone_1', 2.0, 256, gain=1.3, sat=0.35),
    'sand':         M('G:limestone_1', 2.4, 256, gain=1.12, tint=(1.0, 0.9, 0.68)),
    'ash':          M('G:ash_1', 2.4, 256, gain=0.9),
    'slag':         M('H:rust_iron', 2.0, 256, gain=0.8, sat=0.5),
    # timber
    'wood':         M('P:p2_oak_planks', 1.2, 256, gain=1.1),
    'wood_dark':    M('H:boards', 1.2, 256, gain=1.6),
    'beam':         M('P:p2_adzed_beam', 1.2, 256, grain='u', gain=0.95),
    'wood_char':    M('P:p2_char_planks', 1.2, 256, gain=1.2),
    'deck':         M('P:p2_wharf_deck', 1.6, 256, grain='u', gain=1.5),
    'wood_grey':    M('P:p2_oak_planks', 1.2, 256, gain=1.15, sat=0.25, tint=(1.0, 1.0, 0.96)),
    'bark':         M('G:bark', (2.8, 1.6), 448, gain=0.9),
    # house walls (a repeat is one front, four tiles by 2.4)
    'house_a':      M('G:wall_13', (4.0, 2.4), 448),
    'house_b':      M('G:wall_15', (4.0, 2.4), 448),
    'house_c':      M('G:wall_17', (4.0, 2.4), 448),
    'daub':         M('G:wall_07', (3.0, 1.8), 448),
    'plaster':      M('P:p2_sooty_plaster', 2.0, 256, gain=1.3),
    # roofs
    'roof_shingle': M('G:roof_1', (3.5, 2.0), 448),
    'roof_tile':    M('G:roof_3', (3.5, 2.0), 448),
    'roof_slate':   M('P:p2_slate_roof', 2.0, 256, gain=1.3),
    'thatch':       M('P:p2_straw_ground', 1.6, 256, gain=1.25),
    # metal
    'iron':         M('H:iron', 1.5, 256, gain=2.3, tint=(0.95, 0.98, 1.08)),
    'rust':         M('H:rust_iron', 1.5, 256, gain=1.15),
    'plate':        M('P:p2_riveted_plate', 1.6, 256, gain=1.5),
    'bronze':       M(('gen', 'bronze'), 1.5, 256),
    # cloth, rope, soft things
    'cloth_plain':  M('G:cloth_oat', (1.75, 1.0), 256, gain=1.0),
    'cloth_red':    M('G:cloth_red', (1.75, 1.0), 256, gain=1.25),
    'cloth_pale':   M('G:cloth_oat', (1.75, 1.0), 256, gain=1.45, sat=0.25),
    'cloth_wine':   M('G:cloth_red', (1.75, 1.0), 256, gain=0.95, sat=0.5, tint=(0.78, 0.62, 1.0)),
    'canvas':       M('P:p2_hessian', 1.6, 256, gain=1.1),
    'stripes':      M(('gen', 'stripes'), 1.2, 256),
    'rope':         M('P:p2_hessian', 0.5, 128, gain=0.8, tint=(1.0, 0.9, 0.7)),
    'straw':        M('P:p2_straw_ground', 1.4, 256, gain=1.5),
    'reed':         M('P:p2_dead_grass', 1.2, 256, gain=1.25, tint=(0.9, 1.0, 0.7)),
    'moss':         M('G:moss_1', 2.0, 256, gain=1.1),
    'bone':         M(('gen', 'bone'), 1.2, 256),
    'web':          M(('gen', 'web'), 1.0, 128),
    'cap':          M(('gen', 'cap'), 1.2, 256),
    'stem':         M(('gen', 'stem'), 1.0, 128),
    'dark':         M(('gen', 'dark'), 1.0, 64),
    'water':        M(('gen', 'water'), 2.0, 256),
    'mirror':       M(('gen', 'mirror'), 2.0, 256),
    # things that give light
    'lava':         M(('gen', 'lava'), 2.0, 256, glow=1.0),
    'fire':         M(('gen', 'fire'), 0.8, 128, glow=1.0),
    'lamp':         M(('gen', 'lamp'), 0.6, 64, glow=1.0),
    'glow_ring':    M(('gen', 'ring'), 0.8, 128, glow=1.0),
    'crystal_ice':      M(('gen', 'crystal', (0.55, 0.85, 1.0)), 0.9, 256, glow=0.5),
    'crystal_amethyst': M(('gen', 'crystal', (0.68, 0.38, 0.95)), 0.9, 256, glow=0.5),
    'crystal_amber':    M(('gen', 'crystal', (1.0, 0.62, 0.16)), 0.9, 256, glow=0.5),
    'crystal_void':     M(('gen', 'crystal', (0.2, 0.9, 0.75)), 0.9, 256, glow=0.6),
}
