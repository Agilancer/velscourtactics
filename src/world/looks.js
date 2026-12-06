// How each zone looks: its ground's paintings, its walls, its sky, fog and light, what drifts in its air, what burns
// in its braziers, and what is heard there. A zone names one of these (`biome` in world/zones.js); world/gen.js lays
// the ground out by `reg` (the land whose ground it grows: 0 the pines' grass, 1 snow, 2 sand, 3 fen, 4 ash) and the
// types below, and world/render.js paints by it.
//
//   tex    a tile type's picture here, where it is not the Hollow's (ground.js GROUND_TEX)
//   tone   [saturation, value, tint] for a picture, where it wants grading to sit with the rest
//   wall   { tex, cap (the top's picture), h (how tall a back wall stands), low (a wall the camera looks over), tint }
//   sky    the colour behind everything; fog [colour, near, far] in tiles past the middle of the view
//   light  hemi [sky, ground, strength], sun [colour, strength], rim [colour, strength]
//   air    how much of each of gfx/ambient.js's kinds drifts here
//   lamp   the light the party carries in the dark (0 for none); fire, glow: what braziers and crystals shine with
//   set, bed  the music's set (core/music.js) and the world's sound (core/ambience.js BEDS)
//   backdrop  what stands past the far edges (world/backdrop.js): snowpeaks, peaks, volcano, mesas, hills, sea, skyline
//   exposure  the film's exposure here, against the rest (render.js EXPOSURE; under a roof 1.3, on a plane 1.15)
//   sideTex   a kind's picture on its cliff faces, where not its own; dune, duneK: the kinds laid in dunes, how deep;
//   glass, glassSky, glassSun: the kind that is glass, the sky it shows, the light it catches
import { T } from './map.js';

const Z = 'tex/zone/', D = 'desert/Desert_Fantasy_Textures/', D2 = 'desert/Desert_Fantasy_Textures_Vol_2/';
const DAY = { hemi: [0x8fa0c8, 0x2a2018, 1.15], sun: [0xffe0b0, 1.5], rim: [0x9fb4d4, 0.9] };

export const LOOKS = {
  hollow: { reg: 0, sky: 0x07060a, light: DAY, set: 'pines' },

  // ---- open country ----
  temperate: { backdrop: 'hills', reg: 0, sky: 0x0b0d12, fog: [0x1a2028, 16, 44], light: DAY, air: { motes: 0.5, leaves: 0.6, mist: 0.25 }, trees: [['oak', 3], ['pine', 2]], dens: 0.5, set: 'kingdoms', bed: 'temperate',
    tex: { [T.ROAD]: Z + 'road_sett_c.webp', [T.FLAGS]: Z + 'road_flag_c.webp' }, wall: { tex: 'tex/course_c.webp', h: 2.2 }, prop: 'ruin_fen' },
  alpine: { backdrop: 'snowpeaks', reg: 1, sky: 0x0e131c, fog: [0x8ea0b8, 12, 40], light: { hemi: [0xa8bce0, 0x2a2c38, 1.2], sun: [0xfff0d8, 1.25], rim: [0xa8c4f0, 1.0] }, air: { snow: 1, mist: 0.6 }, trees: [['snowpine', 1]], dens: 0.35, snowline: 0,
    wall: { tex: 'tex/ashlar_c.webp', h: 2.2 }, prop: 'ruin_waste', spire: 'spire_ice', set: 'roads', bed: 'alpine', face: T.SNOWROCK },
  peak: { backdrop: 'snowpeaks', reg: 0, base: T.ROCK, sky: 0x0c1018, fog: [0x7888a0, 12, 40], light: { hemi: [0xa0b4dc, 0x282830, 1.2], sun: [0xfff2e0, 1.4], rim: [0xa8c4f0, 1.0] }, air: { snow: 0.5, mist: 0.8 }, trees: [['snowpine', 1], ['dead', 1]], dens: 0.12, snowline: 3,
    tex: { [T.ROCK]: Z + 'scree_c.webp', [T.ROAD]: Z + 'road_stones_c.webp' }, wall: { tex: 'tex/ashlar_c.webp', h: 2.2 }, prop: 'ruin_waste', spire: 'spire_ice', set: 'roads', bed: 'peak', face: T.ROCK },
  highland: { backdrop: 'peaks', reg: 0, base: T.GRASS3, sky: 0x0b0e14, fog: [0x586470, 12, 40], light: { hemi: [0x98a8c8, 0x2a2620, 1.15], sun: [0xffe8c8, 1.35], rim: [0x9fb4d4, 0.9] }, air: { mist: 0.7, leaves: 0.2, snow: 0.15 }, trees: [['pine', 2], ['dead', 1]], dens: 0.2, snowline: 4,
    tex: { [T.ROAD]: Z + 'road_stones_c.webp', [T.GRASS3]: Z + 'dead_grass_c.webp' }, tone: { [T.GRASS3]: [0.7, 1.0, [0.95, 1, 0.9]] }, wall: { tex: 'tex/course_c.webp', h: 2.2 }, prop: 'ruin_waste', set: 'kingdoms', bed: 'highland', face: T.ROCK },
  caldera: { backdrop: 'volcano', reg: 4, sky: 0x120806, fog: [0x3a1a10, 12, 38], light: { hemi: [0xc09078, 0x30140c, 1.0], sun: [0xffb070, 1.3], rim: [0xff7040, 0.7] }, air: { embers: 1, ash: 0.8, mist: 0.3 }, trees: [['char', 1]], dens: 0.1, lava: 0.5,
    tex: { [T.ROAD]: Z + 'road_gravel_c.webp' }, tone: { [T.ROAD]: [0.4, 0.6, [1, 0.9, 0.85]] }, wall: { tex: 'tex/block_c.webp', h: 2.2 }, prop: 'ruin_ash', spire: 'spire_basalt', fire: 0xff6a20, set: 'roads', bed: 'caldera', face: T.BASALT },
  dunes: { backdrop: 'mesas', reg: 2, sky: 0x140e0a, fog: [0xa8845a, 14, 42], light: { hemi: [0xc8b498, 0x3a2818, 1.2], sun: [0xffe0a8, 1.6], rim: [0xd8b890, 0.8] }, air: { dust: 1, mist: 0.2 }, trees: [['dead', 1]], dens: 0.02,
    tex: { [T.ICE]: D + '07_salt_flat.png', [T.ROAD]: D + '05_desert_gravel.png' }, tone: { [T.ICE]: [0.55, 0.42, [0.8, 1.0, 0.92]] },
    sideTex: { [T.REDROCK]: D + '09_red_canyon_rock.png', [T.ROCK]: D + '09_red_canyon_rock.png', [T.SAND]: D + '09_red_canyon_rock.png' },
    dune: [T.SAND, T.CLAY], duneK: 2.2, glass: T.ICE, glassSky: 0x8aa0b4, glassSun: 0xffe8c0,
    wall: { tex: D2 + '11_mudbrick_wall.png', h: 2.0 }, prop: 'ruin_badlands', spire: 'spire_hoodoo', set: 'roads', bed: 'dunes' },
  coast: { backdrop: 'sea', reg: 3, base: T.GRASS3, sky: 0x080c10, fog: [0x4a5c64, 12, 40], light: { hemi: [0x90a8c0, 0x242a24, 1.15], sun: [0xe8e8d8, 1.25], rim: [0x9fc0d4, 0.9] }, air: { mist: 0.9, rain: 0.6 }, trees: [['dead', 2], ['oak', 1]], dens: 0.2, sea: true,
    tex: { [T.SAND]: D + '05_desert_gravel.png', [T.ROAD]: Z + 'wharf_deck_c.webp' }, tone: { [T.SAND]: [0.5, 0.9, [0.95, 1, 1]] }, water: [0.07, 0.15, 0.2, 0.3, 0.36, 0.36, 0],
    wall: { tex: 'tex/course_c.webp', h: 2.0 }, prop: 'ruin_fen', set: 'roads', bed: 'coast' },
  volcanic: { backdrop: 'volcano', reg: 4, sky: 0x100806, fog: [0x30201a, 14, 42], light: { hemi: [0xb09080, 0x2a1810, 1.05], sun: [0xffc090, 1.35], rim: [0xd08060, 0.7] }, air: { embers: 0.8, ash: 1, mist: 0.3 }, trees: [['char', 1]], dens: 0.25, lava: 0.25,
    wall: { tex: 'tex/block_c.webp', h: 2.2 }, prop: 'ruin_ash', spire: 'spire_basalt', fire: 0xff6a20, set: 'roads', bed: 'volcanic' },
  deadwood: { backdrop: 'hills', reg: 0, sky: 0x08090a, fog: [0x8a9094, 8, 30], light: { hemi: [0xa0a8b0, 0x26262a, 1.1], sun: [0xd8dce0, 0.95], rim: [0xb0bcc8, 0.8] }, air: { mist: 1.6, leaves: 0.15, motes: 0.2 }, trees: [['dead', 1]], dens: 0.75,
    tex: { [T.GRASS1]: Z + 'dead_grass_c.webp', [T.GRASS2]: Z + 'dead_grass_c.webp', [T.GRASS3]: Z + 'grave_gravel_c.webp', [T.PINE]: Z + 'bones_ground_c.webp' },
    tone: { [T.GRASS1]: [0.3, 1.0, [0.95, 1, 1.02]], [T.GRASS2]: [0.2, 0.85, [0.95, 1, 1.04]], [T.PINE]: [0.5, 1.1, [1, 1, 1]] }, noGreen: true, wall: { tex: 'tex/course_c.webp', h: 2.0 }, prop: 'ruin_fen', set: 'kingdoms', bed: 'deadwood' },
  downs: { backdrop: 'hills', reg: 0, base: T.GRASS2, sky: 0x0a0c0e, fog: [0x566058, 12, 40], light: { hemi: [0x98a8b8, 0x2a2a20, 1.1], sun: [0xf0e0c0, 1.3], rim: [0x9fb4d4, 0.9] }, air: { mist: 1.1, motes: 0.3, fireflies: 0.3 }, trees: [['oak', 1], ['dead', 1]], dens: 0.06, barrows: true,
    tex: { [T.ROAD]: 'tex/dirt_2_c.webp' }, wall: { tex: 'tex/course_c.webp', h: 1.8 }, prop: 'ruin_fen', spire: 'spire_basalt', set: 'kingdoms', bed: 'downs' },
  blasted: { backdrop: 'hills', reg: 4, sky: 0x0a0808, fog: [0x2a2624, 12, 40], light: { hemi: [0x9a9490, 0x221c18, 1.0], sun: [0xe8c8a8, 1.2], rim: [0xa89888, 0.7] }, air: { ash: 0.8, mist: 0.8, embers: 0.15 }, trees: [['char', 2], ['dead', 1]], dens: 0.18,
    tex: { [T.ASH]: Z + 'ash_clay_ground_c.webp', [T.ROAD]: Z + 'rutted_setts_c.webp' }, tone: { [T.ASH]: [0.8, 1.5, [1, 1, 1]] }, wall: { tex: Z + 'keep_wall_c.webp', h: 2.2 }, prop: 'ruin_ash', spire: 'spire_basalt', fire: 0xff5030, set: 'kingdoms', bed: 'blasted' },

  // ---- under the ground ----
  warren: { reg: 2, dark: true, sky: 0x050403, fog: [0x050403, 9, 26], light: { hemi: [0x6a5a48, 0x181008, 0.5], sun: [0xffd0a0, 0.28], rim: [0x705840, 0.25] }, air: { motes: 0.5, dust: 0.08 }, lamp: 2.6, fire: 0xff9a4a, glow: 0xffc060,
    tex: { [T.CAVE]: 'tex/dirt_2_c.webp', [T.DIRT]: D + '06_cracked_clay.png', [T.FLOOR]: 'tex/dirt_3_c.webp' }, wall: { tex: D + '09_red_canyon_rock.png', h: 2.3, low: 0.5, tint: 0xa08870, rough: 1 }, set: 'under', bed: 'warren' },
  icecave: { reg: 1, dark: true, sky: 0x04070c, fog: [0x04070c, 9, 26], light: { hemi: [0x6080b0, 0x101828, 0.6], sun: [0xc0d8ff, 0.3], rim: [0x80a8e0, 0.4] }, air: { motes: 0.6, mist: 0.5, drips: 0.9 }, lamp: 2.4, fire: 0xffa860, glow: 0x70c8ff,
    tex: { [T.CAVE]: 'tex/snowrock_1_c.webp', [T.FLOOR]: 'tex/frost_1_c.webp' }, water: [0.1, 0.24, 0.36, 0.5, 0.62, 0.7, 0], wall: { tex: 'tex/frost_1_c.webp', h: 2.4, low: 0.5, tint: 0xa8c8e8, rough: 1 }, crystal: true, set: 'under', bed: 'icecave' },
  fungal: { reg: 3, dark: true, sky: 0x040605, fog: [0x040806, 9, 26], light: { hemi: [0x508068, 0x101810, 0.55], sun: [0xb0ffd0, 0.22], rim: [0x60a080, 0.3] }, air: { spores: 1, fireflies: 0.5, mist: 0.5 }, lamp: 2.2, fire: 0x9affb0, glow: 0x60ffa0,
    tex: { [T.CAVE]: Z + 'slime_c.webp', [T.FLOOR]: 'tex/moss_1_c.webp' }, tone: { [T.CAVE]: [0.8, 1.15, [1, 1, 1]] }, water: [0.06, 0.14, 0.08, 0.2, 0.3, 0.14, 1], wall: { tex: Z + 'undercroft_c.webp', h: 2.3, low: 0.5, tint: 0x90a888, rough: 1 }, shroom: true, set: 'under', bed: 'fungal' },
  sandcrypt: { reg: 2, dark: true, sky: 0x060504, fog: [0x060504, 9, 26], light: { hemi: [0x807058, 0x1c140c, 0.55], sun: [0xffd8a8, 0.28], rim: [0x806848, 0.25] }, air: { dust: 0.1, motes: 0.6 }, lamp: 2.6, fire: 0xffa050, glow: 0xffd070,
    tex: { [T.FLOOR]: D + '12_ruined_flagstones.png', [T.FLOOR2]: Z + 'bone_checker_c.webp', [T.CAVE]: D + '03_red_desert_sand.png' }, tone: { [T.FLOOR2]: [0.7, 0.9, [1.05, 1, 0.9]] }, wall: { tex: D2 + '11_mudbrick_wall.png', cap: D + '08_sandstone_bedrock.png', h: 2.5, low: 0.45, tint: 0xc0a890 }, set: 'under', bed: 'sandcrypt' },
  vault: { reg: 3, dark: true, sky: 0x04060a, fog: [0x04060a, 9, 26], light: { hemi: [0x5878a0, 0x0c1418, 0.55], sun: [0xb0d0f0, 0.25], rim: [0x6090b0, 0.3] }, air: { drips: 1, mist: 0.6 }, lamp: 2.4, fire: 0x80c8ff, glow: 0x60b0ff, flood: 0.3,
    tex: { [T.FLOOR]: Z + 'ward_paving_c.webp', [T.FLOOR2]: Z + 'walk_paving_c.webp', [T.CAVE]: Z + 'wet_grit_c.webp' }, water: [0.05, 0.12, 0.16, 0.2, 0.3, 0.32, 0], wall: { tex: Z + 'curtain_granite_c.webp', h: 2.5, low: 0.45 }, set: 'under', bed: 'vault' },
  sewer: { reg: 3, dark: true, sky: 0x050604, fog: [0x050604, 9, 26], light: { hemi: [0x687850, 0x10140c, 0.5], sun: [0xd0e0a0, 0.22], rim: [0x708050, 0.25] }, air: { drips: 1, mist: 0.8, fireflies: 0.15 }, lamp: 2.4, fire: 0xffb060, glow: 0xa0ff60, flood: 0.5,
    tex: { [T.FLOOR]: Z + 'sewer_floor_c.webp', [T.FLOOR2]: Z + 'slime_c.webp', [T.CAVE]: Z + 'wet_grit_c.webp' }, water: [0.08, 0.13, 0.06, 0.24, 0.28, 0.12, 1], wall: { tex: Z + 'sewer_brick_c.webp', h: 2.4, low: 0.45, tint: 0xc8c0a8 }, set: 'under', bed: 'sewer' },
  crypt: { reg: 0, dark: true, sky: 0x050506, fog: [0x050506, 9, 26], light: { hemi: [0x6a6e88, 0x14121a, 0.5], sun: [0xd8d0f0, 0.25], rim: [0x7078a0, 0.3] }, air: { motes: 0.5, mist: 0.4 }, lamp: 2.5, fire: 0xff9a4a, glow: 0x9080ff, bones: true,
    tex: { [T.FLOOR]: 'tex/crypt/cata_floor_c.webp', [T.FLOOR2]: 'tex/crypt/cata_floor4_c.webp', [T.CAVE]: 'tex/crypt/cata_earth_c.webp' }, wall: { tex: 'tex/crypt/cata_wall_c.webp', cap: 'tex/crypt/cata_block_c.webp', h: 2.5, low: 0.45 }, set: 'under', bed: 'crypt' },
  playhouse: { reg: 0, dark: true, sky: 0x060405, fog: [0x060405, 9, 26], light: { hemi: [0x886870, 0x1a1014, 0.6], sun: [0xffd8c0, 0.3], rim: [0x906070, 0.3] }, air: { motes: 0.9 }, lamp: 2.8, fire: 0xffc070, glow: 0xffd890, stage: true,
    tex: { [T.FLOOR]: Z + 'oak_planks_c.webp', [T.FLOOR2]: Z + 'gothic_rug_c.webp', [T.CAVE]: Z + 'road_plank_c.webp' }, tone: { [T.FLOOR2]: [1, 1.5, [1, 1, 1]] }, wall: { tex: 'tex/wall_14_c.webp', cap: 'tex/wood_c.webp', h: 2.6, low: 0.45 }, set: 'under', bed: 'playhouse' },
  lastdoor: { reg: 0, dark: true, sky: 0x060308, fog: [0x060308, 9, 26], light: { hemi: [0x705880, 0x140c1c, 0.55], sun: [0xe0c0ff, 0.25], rim: [0x8060a0, 0.35] }, air: { voidmotes: 0.6, motes: 0.3 }, lamp: 2.4, fire: 0xc080ff, glow: 0xb070ff,
    tex: { [T.FLOOR]: Z + 'inlay_c.webp', [T.FLOOR2]: Z + 'oxblood_marble_c.webp', [T.CAVE]: Z + 'obsidian_c.webp' }, tone: { [T.FLOOR]: [1, 1.6, [1, 1, 1]], [T.FLOOR2]: [1, 1.3, [1, 1, 1]] }, wall: { tex: Z + 'keep_basalt_c.webp', h: 2.8, low: 0.45 }, set: 'end', bed: 'lastdoor' },

  // ---- the underground fortresses ----
  fort: { reg: 0, dark: true, sky: 0x050506, fog: [0x050506, 10, 28], light: { hemi: [0x707888, 0x16140f, 0.6], sun: [0xffe0c0, 0.3], rim: [0x7080a0, 0.3] }, air: { motes: 0.5, dust: 0.05 }, lamp: 2.6, fire: 0xff9a4a, glow: 0xffb060, chasm: 'void',
    tex: { [T.FLOOR]: Z + 'market_flags_c.webp', [T.FLOOR2]: Z + 'rich_flags_c.webp', [T.PLANK]: Z + 'bridge_ashlar_c.webp' }, tone: { [T.FLOOR]: [0.9, 1.3, [1, 1, 1]] }, wall: { tex: Z + 'castle_stone_c.webp', h: 3.0, low: 0.45 }, set: 'hold', bed: 'fort' },
  forge: { reg: 4, dark: true, sky: 0x080403, fog: [0x0a0403, 10, 28], light: { hemi: [0x805848, 0x200c08, 0.6], sun: [0xffb080, 0.3], rim: [0xc05030, 0.4] }, air: { embers: 1, ash: 0.3 }, lamp: 2.2, fire: 0xff6a20, glow: 0xff5a18, chasm: 'lava', lavaRuns: true,
    tex: { [T.FLOOR]: Z + 'keep_plinth_c.webp', [T.FLOOR2]: Z + 'riveted_plate_c.webp', [T.PLANK]: Z + 'rust_iron_c.webp' }, tone: { [T.FLOOR]: [1, 1.7, [1.05, 1, 0.95]], [T.FLOOR2]: [1, 1.3, [1, 1, 1]] }, wall: { tex: Z + 'keep_basalt_c.webp', h: 3.0, low: 0.45 }, set: 'hold', bed: 'forge' },
  underfort: { reg: 0, dark: true, sky: 0x060406, fog: [0x060406, 10, 28], light: { hemi: [0x786070, 0x180c10, 0.55], sun: [0xffc8c0, 0.28], rim: [0x904050, 0.4] }, air: { motes: 0.4, voidmotes: 0.2 }, lamp: 2.5, fire: 0xff5040, glow: 0xff4040, chasm: 'water', court: true,
    tex: { [T.FLOOR]: Z + 'inlay_c.webp', [T.FLOOR2]: Z + 'oxblood_marble_c.webp', [T.PLANK]: Z + 'bridge_ashlar_c.webp' }, tone: { [T.FLOOR]: [1, 1.7, [1, 1, 1]], [T.FLOOR2]: [1, 1.25, [1, 1, 1]] }, water: [0.03, 0.04, 0.07, 0.1, 0.1, 0.16, 0], wall: { tex: Z + 'keep_wall_c.webp', h: 3.0, low: 0.45 }, set: 'hold', bed: 'underfort' },

  // ---- keeps: a land outside, a house of stone within ----
  keep_cold: { backdrop: 'snowpeaks', reg: 1, sky: 0x0c1118, fog: [0x7088a0, 12, 40], light: { hemi: [0xa0b4d8, 0x2a2c38, 1.15], sun: [0xfff0d8, 1.2], rim: [0xa8c4f0, 0.95] }, air: { snow: 0.8, mist: 0.4 }, trees: [['snowpine', 1]], dens: 0.25, fire: 0xff9a4a,
    tex: { [T.FLOOR]: Z + 'market_flags_c.webp', [T.FLOOR2]: Z + 'gothic_rug_c.webp', [T.FLAGS]: Z + 'setts_c.webp', [T.PLANK]: Z + 'oak_planks_c.webp' }, tone: { [T.FLOOR2]: [1, 1.5, [0.8, 0.9, 1.3]], [T.FLOOR]: [0.9, 1.25, [1, 1, 1]] },
    wall: { tex: Z + 'castle_stone_c.webp', h: 2.8, low: 0.5 }, curtain: { tex: Z + 'curtain_granite_c.webp', h: 3.6, low: 0.9 }, set: 'hold', bed: 'keep_cold' },
  keep_fen: { backdrop: 'hills', reg: 3, sky: 0x080b0a, fog: [0x36423c, 12, 38], light: { hemi: [0x8c9ca0, 0x202820, 1.05], sun: [0xe0dcc0, 1.1], rim: [0x90b0a8, 0.85] }, air: { mist: 1.2, fireflies: 0.6, rain: 0.3 }, trees: [['dead', 2], ['oak', 1]], dens: 0.3, moat: true, fire: 0xb0e080,
    tex: { [T.FLOOR]: Z + 'ward_paving_c.webp', [T.FLOOR2]: Z + 'walk_paving_c.webp', [T.FLAGS]: Z + 'slum_cobbles_c.webp', [T.PLANK]: Z + 'wharf_deck_c.webp' },
    wall: { tex: Z + 'undercroft_c.webp', h: 2.8, low: 0.5 }, curtain: { tex: Z + 'keep_wall_c.webp', h: 3.6, low: 0.9, tint: 0xb8c8b8 }, set: 'hold', bed: 'keep_fen' },
  keep_salt: { backdrop: 'mesas', reg: 2, sky: 0x120e0a, fog: [0x9a8468, 13, 40], light: { hemi: [0xc8bca8, 0x3a2c1c, 1.2], sun: [0xfff0c8, 1.5], rim: [0xd8c8a8, 0.8] }, air: { dust: 0.6, mist: 0.2 }, trees: [['dead', 1]], dens: 0.02, moat: 'salt', fire: 0xffd080,
    tex: { [T.FLOOR]: Z + 'mausoleum_marble_c.webp', [T.FLOOR2]: Z + 'bone_checker_c.webp', [T.FLAGS]: Z + 'road_flag_c.webp', [T.ICE]: Z + 'ash_dust_c.webp', [T.PLANK]: Z + 'road_flag_c.webp' }, tone: { [T.ICE]: [0.5, 1.15, [1.04, 1, 0.94]], [T.FLOOR]: [0.8, 0.9, [1.04, 1, 0.92]] },
    wall: { tex: Z + 'bone_stone_c.webp', h: 2.8, low: 0.5 }, curtain: { tex: Z + 'bone_stone_c.webp', h: 3.6, low: 0.9, tint: 0xf0e4d0 }, set: 'hold', bed: 'keep_salt' },
  redcourt: { reg: 4, plane: true, sky: 0x0c0306, fog: [0x1c060c, 12, 36], light: { hemi: [0xa07080, 0x200810, 0.95], sun: [0xffb0a0, 1.0], rim: [0xc04050, 0.8] }, air: { voidmotes: 0.7, embers: 0.3 }, trees: [['char', 1]], dens: 0.05, fire: 0xff4040, glow: 0xff3048,
    tex: { [T.FLOOR]: Z + 'oxblood_marble_c.webp', [T.FLOOR2]: Z + 'gothic_rug_c.webp', [T.FLAGS]: Z + 'inlay_c.webp', [T.ASH]: Z + 'bloodstone_c.webp', [T.BASALT]: Z + 'obsidian_c.webp', [T.ROAD]: Z + 'blood_tiles_c.webp', [T.PLANK]: Z + 'inlay_c.webp' },
    tone: { [T.FLOOR]: [1, 1.3, [1, 1, 1]], [T.FLOOR2]: [1.1, 1.6, [1.2, 0.9, 0.9]], [T.FLAGS]: [1, 1.7, [1, 1, 1]], [T.ASH]: [0.8, 1.2, [1, 1, 1]], [T.ROAD]: [0.7, 0.75, [1, 1, 1]] },
    wall: { tex: Z + 'keep_basalt_c.webp', h: 3.0, low: 0.5 }, curtain: { tex: Z + 'keep_wall_c.webp', h: 3.8, low: 0.9, tint: 0xd0a0a8 }, set: 'planes', bed: 'redcourt' },
  seat: { reg: 4, plane: true, exposure: 1.3, sky: 0x08040a, fog: [0x14081a, 12, 36], light: { hemi: [0x9080a8, 0x30203c, 1.0], sun: [0xf0d0ff, 0.95], rim: [0x9060c0, 0.8] }, air: { voidmotes: 1, motes: 0.3 }, trees: [], dens: 0, fire: 0xd0a0ff, glow: 0xc090ff,
    tex: { [T.FLOOR]: Z + 'inlay_c.webp', [T.FLOOR2]: Z + 'gothic_rug_c.webp', [T.FLAGS]: Z + 'mausoleum_marble_c.webp', [T.ASH]: Z + 'obsidian_c.webp', [T.BASALT]: Z + 'obsidian_c.webp', [T.ROAD]: Z + 'mausoleum_marble_c.webp', [T.PLANK]: Z + 'inlay_c.webp' },
    tone: { [T.FLOOR]: [1, 1.8, [1, 1, 1]], [T.FLOOR2]: [1.1, 1.6, [1.1, 0.9, 1.1]], [T.FLAGS]: [0.6, 0.7, [0.95, 0.95, 1.05]], [T.ROAD]: [0.6, 0.6, [0.95, 0.95, 1.05]], [T.ASH]: [1, 1.5, [1, 1, 1]] },
    wall: { tex: Z + 'keep_smooth_c.webp', h: 3.2, low: 0.5, tint: 0xf4ecff }, curtain: { tex: Z + 'keep_smooth_c.webp', h: 4.0, low: 0.9, tint: 0xe8e0ff }, set: 'end', bed: 'seat' },

  // ---- a dead city ----
  city: { backdrop: 'skyline', reg: 0, sky: 0x07080b, fog: [0x20262e, 11, 36], light: { hemi: [0x8090b0, 0x241c18, 1.0], sun: [0xffd8b0, 1.05], rim: [0x8fa8d0, 0.85] }, air: { mist: 0.9, motes: 0.3, rain: 0.25 }, trees: [['dead', 1]], dens: 0.04, fire: 0xffc070, glow: 0xffd890,
    tex: { [T.ROAD]: Z + 'rutted_setts_c.webp', [T.FLAGS]: Z + 'setts_c.webp', [T.FLOOR]: Z + 'oak_planks_c.webp', [T.FLOOR2]: Z + 'market_flags_c.webp', [T.DIRT]: Z + 'slum_cobbles_c.webp', [T.PLANK]: Z + 'road_plank_c.webp' },
    tone: { [T.ROAD]: [0.9, 1.2, [1, 1, 1]] }, wall: { tex: Z + 'clay_brick_c.webp', h: 2.6, low: 0.5 }, curtain: { tex: Z + 'castle_stone_c.webp', h: 3.6, low: 0.9 },
    houses: ['wall_07', 'wall_09', 'wall_11', 'wall_12', 'wall_13', 'wall_16', 'wall_18', 'wall_20'], roofs: ['roof_1', 'roof_2', 'roof_3', 'roof_4'], set: 'city', bed: 'city' },

  // ---- the planes ----
  threshold: { reg: 0, plane: true, sky: 0x0a0b10, fog: [0x30343e, 10, 34], light: { hemi: [0x9098b0, 0x1c1c24, 1.0], sun: [0xe8e8f0, 0.9], rim: [0xa0a8c8, 0.8] }, air: { mist: 1.6, voidmotes: 0.4, motes: 0.4 }, trees: [['dead', 1]], dens: 0.06, glow: 0xb0c0ff, fire: 0xc0d0ff,
    tex: { [T.GLOW]: Z + 'grave_gravel_c.webp', [T.FLOOR]: Z + 'road_flag_c.webp', [T.FLOOR2]: Z + 'mausoleum_marble_c.webp', [T.PLANK]: Z + 'road_flag_c.webp', [T.CAVE]: Z + 'scree_c.webp' }, tone: { [T.FLOOR2]: [0.5, 0.75, [1, 1, 1.04]] },
    wall: { tex: Z + 'bone_stone_c.webp', h: 2.4, low: 0.45 }, set: 'planes', bed: 'threshold' },
  rift: { reg: 0, plane: true, sky: 0x0a0612, fog: [0x1a1030, 10, 34], light: { hemi: [0x9080c0, 0x180c28, 1.0], sun: [0xe0d0ff, 0.95], rim: [0xa070e0, 0.9] }, air: { voidmotes: 1, motes: 0.3 }, trees: [], dens: 0, glow: 0xa080ff, fire: 0xc0a0ff, nave: true,
    tex: { [T.GLOW]: Z + 'mausoleum_marble_c.webp', [T.FLOOR]: Z + 'bone_checker_c.webp', [T.FLOOR2]: Z + 'gothic_rug_c.webp', [T.PLANK]: Z + 'mausoleum_marble_c.webp', [T.CAVE]: Z + 'scree_c.webp' },
    tone: { [T.GLOW]: [0.5, 0.7, [0.98, 0.96, 1.08]], [T.PLANK]: [0.5, 0.6, [0.98, 0.96, 1.08]], [T.FLOOR]: [0.5, 0.8, [1, 1, 1.05]], [T.FLOOR2]: [1, 1.5, [1.05, 0.9, 1.2]] },
    wall: { tex: Z + 'mausoleum_marble_c.webp', h: 2.8, low: 0.45, tint: 0xb8b0d0 }, set: 'planes', bed: 'rift' },
  ashen: { reg: 4, plane: true, sky: 0x100402, fog: [0x2a0c06, 10, 34], light: { hemi: [0xb07860, 0x280c06, 0.95], sun: [0xffa070, 1.1], rim: [0xff5020, 0.8] }, air: { embers: 1.2, ash: 1 }, trees: [['char', 1]], dens: 0.1, glow: 0xff5a18, fire: 0xff6a20, sea: 'lava',
    tex: { [T.GLOW]: 'tex/ash_1_c.webp', [T.FLOOR]: 'tex/basalt_1_c.webp', [T.FLOOR2]: Z + 'obsidian_c.webp', [T.PLANK]: Z + 'basalt_columns_c.webp', [T.CAVE]: 'tex/basalt_1_c.webp' }, tone: { [T.PLANK]: [1, 1.6, [1, 1, 1]], [T.FLOOR2]: [1, 1.4, [1, 1, 1]] },
    wall: { tex: 'tex/block_c.webp', h: 2.4, low: 0.45 }, set: 'planes', bed: 'ashen' },
  mirror: { reg: 3, plane: true, sky: 0x04070a, fog: [0x0c1820, 10, 34], light: { hemi: [0x7090b0, 0x0c1418, 0.95], sun: [0xc8e0f0, 0.9], rim: [0x70b0d0, 0.9] }, air: { mist: 1.3, fireflies: 0.5, voidmotes: 0.3 }, trees: [['dead', 1]], dens: 0.05, glow: 0x80e0ff, fire: 0x90d8ff, sea: 'water',
    tex: { [T.GLOW]: Z + 'walk_paving_c.webp', [T.FLOOR]: Z + 'ward_paving_c.webp', [T.FLOOR2]: Z + 'mausoleum_marble_c.webp', [T.PLANK]: Z + 'wharf_deck_c.webp', [T.CAVE]: Z + 'wet_grit_c.webp' }, tone: { [T.FLOOR2]: [0.5, 0.7, [0.95, 1, 1.05]] },
    water: [0.02, 0.05, 0.08, 0.08, 0.16, 0.22, 0], wall: { tex: Z + 'curtain_granite_c.webp', h: 2.4, low: 0.45 }, set: 'planes', bed: 'mirror' },
  star: { reg: 0, plane: true, sky: 0x030208, fog: [0x0a0618, 10, 34], light: { hemi: [0x7060b0, 0x0c0818, 0.9], sun: [0xc0b0ff, 0.9], rim: [0x60e0d0, 0.9] }, air: { voidmotes: 1.5, fireflies: 0.3 }, trees: [], dens: 0, glow: 0x60ffe0, fire: 0x80ffe8, crystal: true,
    tex: { [T.GLOW]: Z + 'obsidian_c.webp', [T.FLOOR]: Z + 'inlay_c.webp', [T.FLOOR2]: Z + 'bloodstone_c.webp', [T.PLANK]: Z + 'obsidian_c.webp', [T.CAVE]: Z + 'obsidian_c.webp' }, tone: { [T.GLOW]: [1.1, 1.5, [1, 1, 1.05]], [T.PLANK]: [1, 1.2, [1, 1, 1]], [T.FLOOR]: [1, 1.8, [1, 1, 1]], [T.FLOOR2]: [0.9, 1.3, [0.8, 1.1, 1.1]] },
    wall: { tex: Z + 'obsidian_c.webp', h: 2.6, low: 0.45 }, set: 'planes', bed: 'star' },
  winter: { reg: 1, plane: true, sky: 0x080c14, fog: [0x607088, 10, 34], light: { hemi: [0xa0b8e0, 0x202838, 1.05], sun: [0xe8f0ff, 1.0], rim: [0xa0c8ff, 1.0] }, air: { snow: 1.4, mist: 0.8 }, trees: [['snowpine', 1], ['dead', 1]], dens: 0.08, glow: 0x90d0ff, fire: 0xa0d8ff, crystal: true,
    tex: { [T.GLOW]: 'tex/snow_1_c.webp', [T.FLOOR]: 'tex/frost_1_c.webp', [T.FLOOR2]: Z + 'mausoleum_marble_c.webp', [T.PLANK]: 'tex/frost_1_c.webp', [T.CAVE]: 'tex/snowrock_1_c.webp' }, tone: { [T.FLOOR2]: [0.4, 0.75, [0.95, 1, 1.06]] },
    wall: { tex: 'tex/ashlar_c.webp', h: 2.4, low: 0.45, tint: 0xc0d8f0 }, set: 'planes', bed: 'winter' },
};
LOOKS.delve = { ...LOOKS.crypt, set: 'longdark', bed: 'delve' };   // (the Long Dark: the crypt's stone, its own music and sound)
export const lookOf = (zone) => LOOKS[zone.biome] || LOOKS.temperate;
