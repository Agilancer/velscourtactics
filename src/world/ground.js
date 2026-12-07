// The ground: a flat top for every tile in its own texture, the cliff faces the camera can see, and over the tops the
// layers that take the grid out of it.
//
// Every kind of ground is laid over the map as a field: at any point, how much of each kind lies round it, read off a
// map of the tiles (`uMap`, one texel a tile) through a smooth 2x2 blend, at a point pushed about by a slow, wide
// wander and a fine tear. Whichever kind has most there shows; near a tie the two run into each other, and where they
// are different stuff (grass and road, snow and stone) a band of grit runs along the join with a darker worn or wet
// rim. The wander reaches up to a tile, so a join meanders across tiles instead of running down a row of them; only
// near paving does it hold back, so the square keeps its edges. A tile draws its own top, then a layer for each other
// kind within two tiles on its own level, lowest kind first, so the field is worked out the same at every point and
// never breaks at a tile's edge. Water is a kind too: the land is cut back where water has most, so a shore wanders
// like any join, and the water under it is shallow and pale at the edge and dark in the middle.
//
// The shading is per corner: darker at the foot of a rise, with a slow tone over the whole of it, each texture graded
// to the game's palette (`GRADE`), and only the faint checker that lets you count tiles in a fight left per tile.
import * as THREE from 'three';
import { cellMesh } from '../gfx/cells.js';
import { N, T, STEP, groundType } from './map.js';
import { rng32, vnoise, PHONE } from '../core/util.js';

export const SUNK = 0.06;                       // how far water lies below its banks
const CRYPT_SIDE = 100;                         // (not a tile: the face of the crypt's dais where it steps down)
const DESERT = 'desert/Desert_Fantasy_Textures/', DESERT2 = 'desert/Desert_Fantasy_Textures_Vol_2/', OASIS = 'desert/Desert_Oasis_20_Textures/';
export const GROUND_TEX = {
  [T.GRASS1]: 'tex/grass_1_c.webp', [T.GRASS2]: 'tex/grass_2_c.webp', [T.GRASS3]: 'tex/grass_3_c.webp',
  [T.PINE]: 'tex/pinefloor_1_c.webp', [T.DIRT]: 'tex/dirt_1_c.webp', [T.ROAD]: 'tex/road_1_c.webp',
  [T.FLAGS]: 'tex/flags_c.webp', [T.MOSS]: 'tex/moss_1_c.webp', [T.ROCK]: 'tex/granite_1_c.webp',
  // the lands past the pines: bm's snow, frost, fen, ash and basalt, and its desert packs
  [T.SNOW]: 'tex/snow_1_c.webp', [T.ICE]: 'tex/frost_1_c.webp', [T.SNOWROCK]: 'tex/snowrock_1_c.webp',
  [T.SAND]: DESERT + '03_red_desert_sand.png', [T.CLAY]: DESERT + '06_cracked_clay.png', [T.REDROCK]: DESERT + '09_red_canyon_rock.png',
  [T.OASIS]: OASIS + '06_oasis_grass.png', [T.WATER]: OASIS + '17_deep_teal_water.png',
  [T.FEN]: 'tex/fen_1_c.webp', [T.ASH]: 'tex/ash_1_c.webp', [T.BASALT]: 'tex/basalt_1_c.webp', [T.RUST]: 'tex/rust_1_c.webp',
  [T.RUIN]: DESERT + '12_ruined_flagstones.png',
  [T.CRYPT]: 'tex/crypt/cata_floor_c.webp', [T.DAIS]: 'tex/crypt/cata_floor4_c.webp', [T.GRAVE]: 'tex/crypt/cata_earth_c.webp',
  [CRYPT_SIDE]: 'tex/crypt/cata_block_c.webp',
  // the zones' own (a zone's look, world/looks.js, says what each is painted with there; these when it does not)
  [T.FLOOR]: 'tex/zone/market_flags_c.webp', [T.FLOOR2]: 'tex/zone/rich_flags_c.webp', [T.CAVE]: 'tex/zone/scree_c.webp',
  [T.PLANK]: 'tex/zone/road_plank_c.webp', [T.GLOW]: 'tex/zone/obsidian_c.webp',
};
const DRAPE = new Set([T.GRASS1, T.GRASS2, T.GRASS3, T.PINE, T.MOSS, T.DIRT, T.SNOW, T.SAND, T.CLAY, T.OASIS, T.FEN, T.ASH]);   // (ground that hangs over its edge)
const NONE = (t) => t === T.VOID || t === T.LAVA;     // never drawn here: nothing at all, and the fire (world/structures.js)
// How many tiles one repeat of a top's texture covers, down the z axis (across x it follows the picture's own shape).
// bm's catacomb textures are about three tiles across; the rest four.
const SQUARE = new Set([T.CRYPT, T.DAIS, T.GRAVE, CRYPT_SIDE]);
const SPAN = (t) => (SQUARE.has(t) ? 3 : 4);
// which rock a tile's cliff faces wear: its own if it is rock, else its land's
export const SIDE = { [T.ROCK]: T.ROCK, [T.SNOWROCK]: T.SNOWROCK, [T.REDROCK]: T.REDROCK, [T.BASALT]: T.BASALT, [T.DAIS]: CRYPT_SIDE };
const LAND_FACE = [T.ROCK, T.SNOWROCK, T.REDROCK, T.ROCK, T.BASALT];
export const faceOf = (t, reg) => SIDE[t] ?? LAND_FACE[reg] ?? T.ROCK;

// What each kind of ground is made of, for the joins: two of the same stuff (grass and moss, road and dirt) only blend.
export const FAM = {};
for (const [f, ts] of Object.entries({
  grass: [T.GRASS1, T.GRASS2, T.GRASS3, T.OASIS, T.MOSS], needles: [T.PINE], dirt: [T.DIRT, T.ROAD, T.GRAVE],
  paved: [T.FLAGS, T.RUIN, T.CRYPT, T.DAIS, T.FLOOR, T.FLOOR2, T.PLANK], rock: [T.ROCK, T.SNOWROCK, T.REDROCK, T.BASALT, T.CAVE, T.GLOW], snow: [T.SNOW, T.ICE],
  sand: [T.SAND, T.CLAY], fen: [T.FEN], ash: [T.ASH], rail: [T.RUST], water: [T.WATER],
})) for (const t of ts) FAM[t] = f;
const PAVED = new Set([T.FLAGS, T.RUIN, T.CRYPT, T.DAIS, T.RUST, T.FLOOR, T.FLOOR2, T.PLANK]);
// how soft the line between two kinds is (the wider of the two's): snow and sand drift, paving keeps an edge
const SOFT = { [T.SNOW]: 0.2, [T.ICE]: 0.2, [T.SAND]: 0.3, [T.CLAY]: 0.28, [T.ASH]: 0.12, [T.BASALT]: 0.1, [T.FEN]: 0.1, [T.MOSS]: 0.1,
  [T.OASIS]: 0.3, [T.DIRT]: 0.14, [T.ROAD]: 0.12, [T.GRAVE]: 0.12, [T.FLAGS]: 0.025, [T.RUIN]: 0.03, [T.CRYPT]: 0.025, [T.DAIS]: 0.025, [T.RUST]: 0.04,
  [T.FLOOR]: 0.025, [T.FLOOR2]: 0.025, [T.PLANK]: 0.03, [T.CAVE]: 0.14, [T.GLOW]: 0.14 };

// The grit along a join or a crumbling edge: [texture, tiles a repeat covers].
const GRIT = {
  pebbles: [OASIS + '09_wet_river_pebbles.png', 1.3],
  gravel: [DESERT + '05_desert_gravel.png', 1.8],
  stones: [DESERT2 + '04_dry_wadi_stones.png', 1.5],
  ochre: [DESERT2 + '03_coarse_ochre_grit.png', 1.6],
  soil: [OASIS + '10_fertile_oasis_soil.png', 2.2],
  dirt: ['tex/dirt_3_c.webp', 3],
  litter: [OASIS + '12_reed_litter_ground.png', 2.6],
  black: [DESERT2 + '02_black_volcanic_sand.png', 2.2],
  snowrock: ['tex/snowrock_1_c.webp', 3],
};
const GRIT_ID = Object.fromEntries(Object.keys(GRIT).map((g, k) => [g, k + 1]));
// what runs along the join of two kinds: [grit, how dark the rim is, how wide the band, how dense] (the first rule
// that fits)
function joinOf(a, b) {
  const fa = FAM[a], fb = FAM[b];
  const has = (f) => fa === f || fb === f, other = (f) => (fa === f ? fb : fa);
  if (fa === fb) return fa === 'sand' ? ['stones', 0, 0.8, 0.45] : fa === 'snow' ? [null, 0.06, 1, 1] : [null, 0, 1, 1];
  if (has('snow')) return ['snowrock', 0.1, 1, 1];
  if (has('ash') && has('rock')) return ['black', 0.1, 1.6, 1];
  if (has('ash') || has('rail')) return ['black', 0.12, 1.2, 1];
  if (has('fen')) return ['litter', 0.16, 1, 1];
  if (has('sand')) { const o = other('sand'); return o === 'grass' ? [null, 0, 1, 0] : ['stones', 0, 1, 0.5]; }
  if (has('rock')) return ['dirt', 0.12, 1, 1];
  if (has('needles')) return ['litter', 0.1, 1, 1];
  if (has('paved')) return ['pebbles', 0.15, 0.7, 1];
  return ['pebbles', 0.12, 1, 1];                    // grass and dirt
}
// each land's water as seen (sRGB): deep, then at the bed, then how much scum floats on it. The Hollow and the pines,
// the White Waste, the Red Badlands, the Drowned Fen, the Cinder Reach.
const WATER_COL = [
  [0.1, 0.17, 0.2, 0.3, 0.27, 0.2, 0], [0.16, 0.26, 0.34, 0.5, 0.56, 0.6, 0], [0.09, 0.2, 0.2, 0.4, 0.37, 0.3, 0],
  [0.11, 0.15, 0.11, 0.27, 0.22, 0.14, 1], [0.07, 0.07, 0.08, 0.2, 0.17, 0.15, 0],
];

// Each texture graded to the palette: [saturation, value, dry patches, slow tone, tint, sparkle, glowing cracks,
// how much a second turned look is mixed in to break the repeat].
const G = (sat = 1, val = 1, dry = 0, tone = 0.24, tint = [1, 1, 1], sparkle = 0, ember = 0, anti = 0.35) => ({ sat, val, dry, tone, tint, sparkle, ember, anti });
const GRADE = {
  'tex/grass_1_c.webp': G(0.58, 0.8, 0.5, 0.26, [1.05, 1, 0.84], 0, 0, 0.55),
  'tex/grass_2_c.webp': G(0.56, 0.8, 0.5, 0.26, [1.05, 1, 0.84], 0, 0, 0.55),
  'tex/grass_3_c.webp': G(0.6, 0.8, 0.4, 0.26, [1.04, 1, 0.86], 0, 0, 0.55),
  [OASIS + '06_oasis_grass.png']: G(0.7, 0.86, 0.35, 0.24, [1.08, 1.02, 0.8], 0, 0, 0.5),
  'tex/moss_1_c.webp': G(0.85, 0.95, 0.15),
  'tex/pinefloor_1_c.webp': G(0.8, 1.2, 0, 0.2),
  'tex/dirt_1_c.webp': G(0.85, 0.97, 0, 0.12), 'tex/road_1_c.webp': G(0.85, 1.06, 0, 0.12),
  [DESERT + '03_red_desert_sand.png']: G(0.66, 0.9, 0, 0.45, [1.07, 0.93, 0.8], 0, 0, 0.55),
  [DESERT + '06_cracked_clay.png']: G(0.75, 0.95, 0, 0.22),
  'tex/snow_1_c.webp': G(0.35, 1.45, 0, 0.06, [0.96, 1, 1.06], 1, 0, 0.3),
  'tex/frost_1_c.webp': G(1.25, 1.02, 0, 0.18, [0.82, 0.97, 1.14], 0.6),
  'tex/ash_1_c.webp': G(0.7, 1.55, 0, 0.3, [1.08, 1, 0.9], 0, 1, 0.6),
  'tex/basalt_1_c.webp': G(0.45, 1.4, 0, 0.3, [0.88, 0.96, 1.12], 0.3, 0),
  'tex/fen_1_c.webp': G(0.9, 0.95, 0, 0.26),
  [GRIT.litter[0]]: G(0.65, 0.68, 0, 0.2, [0.95, 1, 0.84]),
  [GRIT.pebbles[0]]: G(0.7, 0.85),
  [GRIT.stones[0]]: G(0.8, 0.85),
  [GRIT.soil[0]]: G(0.85, 0.8),
  [GRIT.ochre[0]]: G(0.7, 0.85, 0, 0.2, [1, 0.92, 0.9]),
};
const gradeOf = (path) => GRADE[path] || G();

// ---- the noise the shaders tear their lines with: four channels of tiling value noise, stretched to 0..1 ----
export function noiseTexture(size = 128) {
  const r = rng32(1234), data = new Uint8Array(size * size * 4), acc = new Float32Array(size * size);
  const sm = (f) => f * f * (3 - 2 * f);
  for (let ch = 0; ch < 4; ch++) {
    acc.fill(0);
    for (const [P, amp] of [[4, 1], [8, 0.5], [16, 0.25], [32, 0.12]]) {
      const lat = Float32Array.from({ length: P * P }, r);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const fx = x / size * P, fy = y / size * P, ix = Math.floor(fx), iy = Math.floor(fy), u = sm(fx - ix), v = sm(fy - iy);
        const a = lat[iy * P + ix], b = lat[iy * P + (ix + 1) % P], c = lat[((iy + 1) % P) * P + ix], d = lat[((iy + 1) % P) * P + (ix + 1) % P];
        acc[y * size + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
      }
    }
    let lo = Infinity, hi = -Infinity;
    for (const v of acc) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let k = 0; k < size * size; k++) data[k * 4 + ch] = Math.round((acc[k] - lo) / (hi - lo) * 255);
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// ---- the lands' borders, ragged: a tile still on its land's own ground takes the ground of whichever land a noisy
// step away from it falls in. Only what is drawn changes; the world's own types stay as they are. ----
export function feather(w) {
  const vis = Uint8Array.from(w.type);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const i = w.I(x, z), reg = w.region[i];
    const wx = Math.round(x + (vnoise(x * 0.16, z * 0.16, w.seed + 61) - 0.5) * 11 + (vnoise(x * 0.55, z * 0.55, w.seed + 62) - 0.5) * 3.5);
    const wz = Math.round(z + (vnoise(x * 0.16 + 17, z * 0.16, w.seed + 63) - 0.5) * 11 + (vnoise(x * 0.55 + 17, z * 0.55, w.seed + 64) - 0.5) * 3.5);
    if (!w.inMap(wx, wz)) continue;
    const other = w.region[w.I(wx, wz)];
    if (other === reg || w.h[i] || w.road[i] || w.type[i] !== groundType(reg, x, z, w.seed)) continue;
    vis[i] = groundType(other, x, z, w.seed);
  }
  return vis;
}

// ---- the shader the tops are drawn with: Lambert, with the texture pinned to the world, graded, and the field ----
// GND_MODE -1 is a tile's own top (opaque, kind GND_KIND), 0 a layer of kind GND_KIND, 1 grit GND_GRIT along joins,
// 2 grit along an edge that drops away or a shore, 3 water, 4 a cliff face. aGnd: the tile, its level, the edges of
// it that drop away (N E S W, bits 0-3).
const FIELD = 'GND_MODE <= 3';
const VERT_HEAD = /* glsl */`
uniform vec2 uRep;
varying vec2 vGP;
varying float vGY;
#if ${FIELD}
attribute vec4 aGnd;
flat varying vec4 vGnd;
#endif`;
const VERT_BODY = /* glsl */`
vGP = (modelMatrix * vec4(position, 1.0)).xz;
vGY = (modelMatrix * vec4(position, 1.0)).y;
#if ${FIELD}
vGnd = aGnd;
#endif`;
const FRAG_HEAD = /* glsl */`
uniform sampler2D uNoise;
uniform vec3 uBg;
uniform vec2 uRep;
uniform float uTime;
uniform vec4 uGrade;   // saturation, value, dry patches, slow tone
uniform vec3 uTint;
uniform vec4 uFx;      // sparkle, glowing cracks, the second look
varying vec2 vGP;
varying float vGY;
#if ${FIELD}
uniform sampler2D uMap, uAmp, uPair, uWDeep, uWBed;
uniform float uSoft[32];
uniform int uKind, uGrit, uJoin;   // (uniforms, not defines: one program for every kind of ground, not one each)
flat varying vec4 vGnd;
// the field at p on level h: the kind with most (a, wa), the next (b, wb), the water's share and the level's total
void gndField(vec2 p, int h, out int a, out float wa, out int b, out float wb, out float ww, out float wt) {
  vec2 c = floor(p), f = p - c;
  f = f * f * (3.0 - 2.0 * f);
  float w4[4] = float[4]((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
  int t4[4];
  ww = 0.0; wt = 0.0;
  for (int k = 0; k < 4; k++) {
    ivec2 cc = clamp(ivec2(c) + ivec2(k & 1, k >> 1), ivec2(0), ivec2(MAPN - 1));
    vec4 tx = texelFetch(uMap, cc, 0);
    t4[k] = -1;
    if (abs(int(tx.g * 255.0 + 0.5) - h) > uJoin) { w4[k] = 0.0; continue; }
    wt += w4[k];
    int t = int(tx.r * 255.0 + 0.5);
    if (t == WATER) ww += w4[k]; else t4[k] = t;
  }
  a = -1; b = -1; wa = 0.0; wb = 0.0;
  for (int k = 0; k < 4; k++) {
    int t = t4[k];
    if (t < 0 || t == a || t == b) continue;
    float s = 0.0;
    for (int j = 0; j < 4; j++) if (t4[j] == t) s += w4[j];
    if (s > wa) { b = a; wb = wa; a = t; wa = s; } else if (s > wb) { b = t; wb = s; }
  }
}
#endif`;
const FRAG_MAP = /* glsl */`
// A layer (modes 0 to 2) is nothing over most of what it covers: its share of the ground is worked out first, and where it
// has none the pixel is let go before the picture is read, graded or lit (a top, -1, likewise under the water). The rates
// the pictures are read at are taken before any pixel goes (gDx, gUx), so those read after are read as finely as ever.
#if GND_MODE == 3
  vec4 gTex = mix(texture2D(map, vMapUv * uRep + uTime * vec2(0.011, 0.006)), texture2D(map, vMapUv * uRep * 1.31 - uTime * vec2(0.004, 0.009)), 0.5);
#else
  vec2 gUv = vMapUv * uRep;
#endif
#if GND_MODE <= 2 && GND_GRAD
  vec2 gDx = dFdx(vGP), gDy = dFdy(vGP), gUx = dFdx(gUv), gUy = dFdy(gUv);
  #define GND_NOISE(p, k) textureGrad(uNoise, p, gDx * (k), gDy * (k))
#else
  #define GND_NOISE(p, k) texture2D(uNoise, p)
#endif
#if ${FIELD}
  float gAm = texture2D(uAmp, (vGP + 0.5) / float(MAPN)).r;
  vec2 gW = ((texture2D(uNoise, vGP * 0.071 + 0.21).rg - 0.5) * 2.6 + (texture2D(uNoise, vGP * 0.12 + 0.47).rg - 0.5) * 3.2) * gAm
          + (texture2D(uNoise, vGP * 0.41 + 0.6).rg - 0.5) * 0.8 + (texture2D(uNoise, vGP * 0.9 + 0.31).rg - 0.5) * 0.3;
  int gH = int(vGnd.z + 0.5), ga, gb;
  float wa, wb, ww, wt;
  gndField(vGP + clamp(gW, -1.35, 1.35), gH, ga, wa, gb, wb, ww, wt);
  float gTear = texture2D(uNoise, vGP * 1.93 + 0.13).a - 0.5;
  float gSea = wt > 0.0 ? ww / wt + (texture2D(uNoise, vGP * 1.37).g - 0.5) * 0.14 : 0.0;   // the water's share
  // how far ga leads gb (torn the same way from either side), and the pair's rim and grit
  float gD = 1.0, gE = 0.06;
  vec4 gPr = vec4(0.0);
  if (gb >= 0) {
    gD = (wa - wb) / max(wt - ww, 0.001) + (ga > gb ? 1.0 : -1.0) * gTear * 0.34;
    gE = max(uSoft[ga], uSoft[gb]);
    gPr = texelFetch(uPair, ivec2(min(ga, gb), max(ga, gb)), 0);
  }
  #if GND_MODE != 3
    if (gSea > 0.5) discard;
  #endif
  #if GND_MODE == 0
    float gA = 0.0;
    if (wt > 0.0) {
      if (gb < 0) gA = ga == uKind ? 1.0 : 0.0;
      else {
        int lo = min(ga, gb), hi = max(ga, gb);
        gA = uKind == lo ? 1.0 : uKind == hi ? smoothstep(-gE, gE, hi == ga ? gD : -gD) : 0.0;
      }
    }
    if (gA < 0.004) discard;
  #elif GND_MODE == 1
    if (gb < 0 || int(gPr.r * 255.0 + 0.5) != uGrit) discard;
    float gBand = (1.0 - smoothstep(0.0, 0.4 * (0.4 + gPr.b * 2.0), abs(gD))) * (0.15 + 0.85 * smoothstep(0.32, 0.68, GND_NOISE(vGP * 0.37 + 0.7, 0.37).g)) * gPr.a;
  #elif GND_MODE == 2
    vec2 lp = vGP - vGnd.xy + 0.5;
    int e = int(vGnd.w + 0.5);
    float d = 9.0;
    if ((e & 1) != 0) d = min(d, lp.y);
    if ((e & 2) != 0) d = min(d, 1.0 - lp.x);
    if ((e & 4) != 0) d = min(d, 1.0 - lp.y);
    if ((e & 8) != 0) d = min(d, lp.x);
    float gBand = max(1.0 - smoothstep(0.02, 0.24 + 0.34 * GND_NOISE(vGP * 0.41, 0.41).r, d), smoothstep(0.12, 0.42, gSea) * smoothstep(0.42, 0.7, GND_NOISE(vGP * 0.33 + 0.2, 0.33).b));
  #endif
  #if GND_MODE == 1 || GND_MODE == 2
    if (gBand < 0.04) discard;                                         // (where the second smoothstep below is nothing)
  #endif
#endif
#if GND_MODE <= 2 && GND_GRAD
  vec4 gTex = textureGrad(map, gUv, gUx, gUy);
  if (uFx.z > 0.0) { mat2 gRot = mat2(0.8, -0.6, 0.6, 0.8) * 0.71; gTex.rgb = mix(gTex.rgb, textureGrad(map, gRot * gUv + 0.37, gRot * gUx, gRot * gUy).rgb, uFx.z * smoothstep(0.3, 0.7, GND_NOISE(vGP * 0.031, 0.031).g)); }
#elif GND_MODE != 3
  vec4 gTex = texture2D(map, gUv);
  // a second look at the same ground, turned and scaled, comes and goes, so the repeat doesn't show
  if (uFx.z > 0.0) gTex.rgb = mix(gTex.rgb, texture2D(map, mat2(0.8, -0.6, 0.6, 0.8) * gUv * 0.71 + 0.37).rgb, uFx.z * smoothstep(0.3, 0.7, texture2D(uNoise, vGP * 0.031).g));
#endif
vec3 gC = gTex.rgb;
float gLum = dot(gC, vec3(0.3, 0.59, 0.11));
gC = mix(vec3(gLum), gC, uGrade.x) * uGrade.y * uTint;
vec4 gN = GND_NOISE(vGP * 0.043, 0.043);
gC *= (1.0 + uGrade.w * (gN.b - 0.5)) * mix(vec3(0.97, 0.99, 1.03), vec3(1.03, 1.0, 0.95), gN.a);
// dry, yellowed patches in the grass
if (uGrade.z > 0.0) gC = mix(gC, vec3(gLum) * vec3(1.32, 1.12, 0.62) * uGrade.y, uGrade.z * smoothstep(0.52, 0.8, GND_NOISE(vGP * 0.021 + 0.5, 0.021).r));
#if ${FIELD}
  #if GND_MODE == 3
    // water: pale and shallow at the edge where the bed shows, dark in the middle, a sky in it, a wet line at the
    // shore, scum on the Fen's. Unlit, its colours picked as seen (sRGB) and taken to linear.
    // each land's water its own colours, eased from one to the next across the pool they share (WATER_COL)
    vec2 gWuv = (vGP + 0.5) / float(MAPN);
    vec4 gDp = texture2D(uWDeep, gWuv), gBd = texture2D(uWBed, gWuv);
    float gDeep = smoothstep(0.5, 0.9, gSea);
    vec3 gWc = mix(gBd.rgb, gDp.rgb, gDeep);
    gWc = mix(gWc, vec3(0.4, 0.44, 0.58), 0.05 + 0.1 * texture2D(uNoise, vGP * 0.05 + uTime * 0.003).b);
    gWc = mix(gWc, vec3(0.22, 0.26, 0.12), 0.6 * smoothstep(0.6, 0.76, texture2D(uNoise, vGP * 0.19 + 0.4).b) * gDeep * gDp.a);
    float gFoam = (1.0 - smoothstep(0.5, 0.6, gSea)) * smoothstep(0.35, 0.65, texture2D(uNoise, vGP * 0.6 + 0.9).g) * (0.5 + 0.5 * texture2D(uNoise, vGP * 2.1 + uTime * 0.05).r);
    gWc = mix(gWc, gBd.rgb * 0.5, gFoam * 0.45);
    gWc = pow(gWc, vec3(2.2)) * (0.78 + 0.22 * clamp(gLum / 0.06, 0.4, 1.8));
    float gGl = texture2D(uNoise, vGP * 0.9 + uTime * vec2(0.031, 0.017)).a * texture2D(uNoise, vGP * 1.3 - uTime * vec2(0.019, 0.034)).r;
    diffuseColor.rgb = vec3(0.0);
    totalEmissiveRadiance += gWc + vec3(0.035, 0.042, 0.045) * smoothstep(0.62, 0.72, gGl) * gDeep * (1.0 - 0.7 * gDp.a);
  #else
    gC *= mix(1.0, 0.55, smoothstep(0.18, 0.5, gSea));                  // wet toward the water
    gC *= 1.0 - gPr.g * (1.0 - smoothstep(0.0, 0.5, abs(gD)));           // a faint worn or wet shade along the join
    #if GND_MODE == 0
      diffuseColor.a = gA;
    #elif GND_MODE == 1 || GND_MODE == 2
      float gG = GND_NOISE(vGP * 1.93 + 0.13, 1.93).a - 0.5;
      diffuseColor.a = smoothstep(0.28, 0.52, gBand * 0.9 + (gLum - 0.45) * 0.55 + gG * 0.7) * smoothstep(0.04, 0.3, gBand);
      if (diffuseColor.a < 0.004) discard;
    #endif
  #endif
#endif
#if GND_MODE != 3
  #if GND_MODE == 4
  vec4 uFx2 = vec4(0.0);                                            // (a cliff face neither glitters nor burns)
  {
    // the rock laid down in beds: bands of lighter and darker stone that wander a little, cracks between them
    float gBed = vGY * 2.3 + (texture2D(uNoise, vGP * 0.07 + vec2(vGY * 0.05, 0.0)).r - 0.5) * 2.2;
    float gBand = 0.5 + 0.5 * sin(gBed * 3.14159), gTop = smoothstep(0.78, 0.98, fract(gBed * 0.5));
    gC *= 0.78 + 0.32 * gBand + 0.12 * (texture2D(uNoise, vec2(vGP.x + vGP.y, vGY) * 0.19).g - 0.5);
    gC *= mix(vec3(1.0), vec3(1.06, 1.02, 0.94), gBand) * (1.0 + 0.16 * gTop);       // (the beds a little warmer, each lit along its lip)
    gC *= 1.0 - 0.38 * (1.0 - smoothstep(0.0, 0.07, abs(fract(gBed * 0.5) - 0.5) - 0.42));
  }
  #else
  vec4 uFx2 = uFx;
  #endif
  // snow and ice glitter; the Reach's ash is split by cracks with the fire still in them
  if (uFx2.x > 0.0) totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * uFx2.x * smoothstep(0.9, 0.97, texture2D(uNoise, vGP * 3.7).a * 0.6 + texture2D(uNoise, vGP * 2.9 + uTime * 0.02).r * 0.5);
  if (uFx2.y > 0.0) {
    float gK = 1.0 - smoothstep(0.0, 0.022, abs(texture2D(uNoise, vGP * 0.23 + 0.17).g - 0.5));
    float gP = smoothstep(0.7, 0.86, texture2D(uNoise, vGP * 0.047 + 0.8).b) * uFx2.y;
    gC *= 1.0 - 0.6 * smoothstep(0.0, 0.06, 0.06 - abs(texture2D(uNoise, vGP * 0.23 + 0.17).g - 0.5)) * gP;   // scorched round it
    totalEmissiveRadiance += vec3(0.8, 0.22, 0.04) * gK * gP * (0.55 + 0.45 * sin(uTime * 1.4 + vGP.x * 0.7 + vGP.y * 0.4));
  }
  #ifdef GND_GLASS
  {
    // glass: dark and smoky, a sheen of the sky running across it in long bands, the light caught in streaks and
    // the crazing of old cracks
    float gS = texture2D(uNoise, vGP * 0.017 + uTime * 0.0015).b * 0.7 + texture2D(uNoise, vGP * 0.05).r * 0.3;
    float gBand = 0.5 + 0.5 * sin((vGP.x + vGP.y) * 0.16 + (gS - 0.5) * 4.0);       // the sky's light lying across it
    float gSheen = smoothstep(0.35, 0.95, gBand) * (0.55 + 0.45 * gS);
    float gCraze = 1.0 - smoothstep(0.0, 0.025, abs(texture2D(uNoise, vGP * 0.27 + 0.4).g - 0.5));
    vec2 gCell = floor(vGP * 2.0), gIn = fract(vGP * 2.0) - 0.5;
    float gH = fract(sin(dot(gCell, vec2(12.9898, 78.233))) * 43758.5453);
    float gGlint = step(0.93, gH) * smoothstep(0.12, 0.0, length(gIn - (vec2(gH, fract(gH * 7.3)) - 0.5) * 0.6))
                 * (0.5 + 0.5 * sin(uTime * 1.7 + gH * 40.0));
    gC = mix(gC, vec3(dot(gC, vec3(0.3, 0.4, 0.3))), 0.4) * 0.42;
    totalEmissiveRadiance += vColor.r * (GLASS_SKY * (0.02 + 0.26 * gSheen) + GLASS_SUN * (0.9 * gGlint + 0.05 * gCraze));
  }
  #endif
  diffuseColor.rgb *= gC;
  #if GND_MODE == 4
  totalEmissiveRadiance += diffuseColor.rgb * vColor.r * 0.14;     // (a face turned from the sun still shows its stone)
  #endif
#endif`;

const vec3s = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const FRAG_NORMAL = /* glsl */`
#ifdef GND_DUNE
{
  // sand laid by one wind: long crescent ridges, a gentle back and a steep slip face, and ripples over them
  vec2 gq = -(mat2(0.86, -0.5, 0.5, 0.86) * vGP);                 // (the slip faces turned from the sun)
  #define DUNE(p, q) (pow(smoothstep(0.0, 0.82, fract(q.x * 0.1 + texture2D(uNoise, p * 0.017).r * 1.7)) * (1.0 - smoothstep(0.84, 1.0, fract(q.x * 0.1 + texture2D(uNoise, p * 0.017).r * 1.7))), 1.4) * 1.6 * (0.55 + 0.6 * texture2D(uNoise, p * 0.011 + 0.3).g) + 0.035 * sin(q.x * 3.1 + texture2D(uNoise, p * 0.09).b * 9.0))
  float gE = 0.12, gH0 = DUNE(vGP, gq);
  vec2 gpx = vGP + vec2(gE, 0.0), gpz = vGP + vec2(0.0, gE);
  float gHx = DUNE(gpx, (-(mat2(0.86, -0.5, 0.5, 0.86) * gpx))), gHz = DUNE(gpz, (-(mat2(0.86, -0.5, 0.5, 0.86) * gpz)));
  vec3 gWn = vec3(-(gHx - gH0) / gE, 0.0, -(gHz - gH0) / gE) * GND_DUNE;
  normal = normalize(normal + (viewMatrix * vec4(gWn, 0.0)).xyz);
}
#endif`;
function groundMaterial(map, mode, shared, rep, grade, extra = {}) {
  const m = new THREE.MeshLambertMaterial({ map, vertexColors: true });
  // (GND_GRAD: the pictures read at rates taken before any pixel goes. A phone's GPU can be slow at that kind of read,
  // so there the plain reads are kept, as the shader always had them after a pixel let go: docs/PERF.md)
  m.defines = { GND_MODE: mode, MAPN: N, WATER: T.WATER, GND_GRAD: PHONE ? 0 : 1 };
  if (extra.glass) Object.assign(m.defines, { GND_GLASS: 1, GLASS_SKY: vec3s(extra.glass[0]), GLASS_SUN: vec3s(extra.glass[1]) });
  if (extra.dune) m.defines.GND_DUNE = extra.dune.toFixed(2);
  if (mode === 4) { m.bumpMap = map; m.bumpScale = 1.6; }
  if (mode >= 0 && mode <= 2) Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const bg = extra.bg ?? 0;
  const u = { uRep: rep, uGrade: { value: new THREE.Vector4(grade.sat, grade.val, grade.dry, grade.tone) }, uTint: { value: new THREE.Vector3(...grade.tint) },
    uFx: { value: new THREE.Vector4(grade.sparkle, grade.ember, grade.anti, 0) },
    uKind: { value: extra.kind ?? -1 }, uGrit: { value: extra.grit ?? 0 }, uJoin: { value: extra.join ?? 0 },
    uBg: { value: new THREE.Vector3(((bg >> 16) & 255) / 255, ((bg >> 8) & 255) / 255, (bg & 255) / 255) } };   // (as seen: sRGB)
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, shared, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + FRAG_HEAD).replace('#include <map_fragment>', FRAG_MAP)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= vColor.r;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\ngl_FragColor.rgb = mix(uBg, gl_FragColor.rgb, vColor.g);')   // (the sky's colour as the screen shows it, as the fog's is)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + FRAG_NORMAL)
      .replace(/(texture2D\( bumpMap, |dFd[xy]\( )vBumpMapUv/g, '$1(vBumpMapUv * uRep)');                // (the bump read at the picture's own repeat)
  };
  m.customProgramCacheKey = () => `gnd${mode}|${extra.glass ? extra.glass.join() : ''}|${extra.dune || 0}`;
  return m;
}

// A heap of triangles going into one mesh: quads of four corners [x, y, z, u, v], a shade per corner, and aGnd.
class Heap {
  constructor(field = true) { this.p = []; this.u = []; this.c = []; this.g = field ? [] : null; this.n = []; }
  quad(vs, sh, nrm, gnd) {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      const v = vs[k];
      this.p.push(v[0], v[1], v[2]); this.u.push(v[3], v[4]); this.n.push(nrm[0], nrm[1], nrm[2]);
      this.c.push(sh[k], 1, sh[k]);
      if (this.g) this.g.push(gnd[0], gnd[1], gnd[2], gnd[3]);
    }
  }
  // a piece of ground: three or four points, wound so it faces up
  poly(vs, sh, nrm, gnd) {
    const q = vs.length === 4, a = vs[0], b = vs[1], c = vs[2], d = q ? vs[3] : null;
    const up = q ? (c[2] - a[2]) * (d[0] - b[0]) - (c[0] - a[0]) * (d[2] - b[2]) : (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    this.push(vs, sh, nrm, gnd, q ? (up < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) : (up < 0 ? [0, 2, 1] : [0, 1, 2]));
  }
  // a face: four points, wound so it faces along nrm
  wall(vs, sh, nrm) {
    const [a, b, c, d] = vs, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    const k = (uy * vz - uz * vy) * nrm[0] + (uz * vx - ux * vz) * nrm[1] + (ux * vy - uy * vx) * nrm[2];
    this.push(vs, sh, nrm, null, k < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
  }
  push(vs, sh, nrm, gnd, order) {
    for (const k of order) {
      const v = vs[k];
      this.p.push(v[0], v[1], v[2]); this.u.push(v[3], v[4]); this.n.push(nrm[0], nrm[1], nrm[2]);
      this.c.push(sh[k], this.fade ? this.fade(v[0], v[2]) : 1, sh[k]);
      if (this.g) this.g.push(gnd[0], gnd[1], gnd[2], gnd[3]);
    }
  }
  // one mesh a cell of the map (gfx/cells.js), so the view draws only the ground it can see
  mesh(material, order = 0) {
    const a = { position: [this.p, 3], uv: [this.u, 2], normal: [this.n, 3], color: [this.c, 3] };
    if (this.g) a.aGnd = [this.g, 4];
    return cellMesh(a, material, order);
  }
}

// The maps the field is read from: the tiles (kind, level, land), how far the wander may reach (held back near
// paving), and for each pair of kinds the grit, rim and band along their join.
function fieldMaps(w, vis) {
  const map = new Uint8Array(N * N * 4), amp = new Uint8Array(N * N);
  for (let i = 0; i < N * N; i++) { map[i * 4] = vis[i]; map[i * 4 + 1] = w.h[i]; map[i * 4 + 2] = w.region[i]; }
  // where there is nothing (a zone's void, its walls, its fire) the field reads the ground beside it, so no floor's edge is torn
  if (w.zone && w.zone.id !== 'hollow') for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) {
    const i = w.I(x, z);
    if (!NONE(vis[i])) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const j = w.I(x + dx, z + dz); if (!NONE(vis[j]) && vis[j] !== T.WATER) { map[i * 4] = vis[j]; map[i * 4 + 1] = w.h[j]; break; } }
  }
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let near = false;
    for (let dz = -1; dz <= 1 && !near; dz++) for (let dx = -1; dx <= 1; dx++) if (w.inMap(x + dx, z + dz) && PAVED.has(vis[w.I(x + dx, z + dz)])) { near = true; break; }
    amp[w.I(x, z)] = near ? 70 : 255;
  }
  const tex = (data, fmt, filter) => {
    const t = new THREE.DataTexture(data, N, N, fmt);
    t.magFilter = t.minFilter = filter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  };
  // the water's colours, deep and at the bed, by land: each tile takes those of the water within three tiles, so a
  // pool that crosses from one land to the next changes colour across it, not at a tile's edge
  const deep = new Uint8Array(N * N * 4), bed = new Uint8Array(N * N * 4);
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const sum = [0, 0, 0, 0, 0, 0, 0];
    let tot = 0;
    for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
      if (!w.inMap(x + dx, z + dz)) continue;
      const j = w.I(x + dx, z + dz), c = w.look?.water || WATER_COL[Math.min(w.region[j], 4)], k = (vis[j] === T.WATER ? 1 : 0.02) / (1 + dx * dx + dz * dz);
      for (let q = 0; q < 7; q++) sum[q] += c[q] * k;
      tot += k;
    }
    const i = w.I(x, z), byte = (v) => Math.round(Math.min(Math.max(v / tot, 0), 1) * 255);
    for (let q = 0; q < 3; q++) { deep[i * 4 + q] = byte(sum[q]); bed[i * 4 + q] = byte(sum[q + 3]); }
    deep[i * 4 + 3] = byte(sum[6]); bed[i * 4 + 3] = 255;
  }
  const pair = new Uint8Array(32 * 32 * 4);
  for (let a = 0; a < 32; a++) for (let b = a + 1; b < 32; b++) {
    if (FAM[a] == null || FAM[b] == null) continue;
    const [g, rim, wide, dense] = joinOf(a, b), k = (b * 32 + a) * 4;     // texel (min, max): x the lower kind, y the higher
    pair[k] = g ? GRIT_ID[g] : 0; pair[k + 1] = Math.round(rim * 255); pair[k + 2] = Math.round(Math.min(wide / 2, 1) * 255);
    pair[k + 3] = Math.round(dense * 255);
  }
  const pt = new THREE.DataTexture(pair, 32, 32, THREE.RGBAFormat);
  pt.magFilter = pt.minFilter = THREE.NearestFilter; pt.generateMipmaps = false; pt.needsUpdate = true;
  const soft = new Float32Array(32).fill(0.06);
  for (const t in SOFT) soft[t] = SOFT[t];
  return { uMap: { value: tex(map, THREE.RGBAFormat, THREE.NearestFilter) }, uAmp: { value: tex(amp, THREE.RedFormat, THREE.LinearFilter) },
    uPair: { value: pt }, uSoft: { value: soft },
    uWDeep: { value: tex(deep, THREE.RGBAFormat, THREE.LinearFilter) }, uWBed: { value: tex(bed, THREE.RGBAFormat, THREE.LinearFilter) } };
}

// ---- the shape of the ground ----
// Every tile is cut into four quarters about its middle, and each quarter again along the line between the middles of
// its two edges: the inner half is always the tile's own; the outer half (toward the corner) goes to whichever ground
// holds that corner, by the marching squares rule over the levels of the four tiles round it. So an edge that steps
// tile by tile on the grid runs as one straight 45-degree line, an outer corner is cut and an inner one filled, and the
// middle of every tile, where anyone stands, is its own. Where the look lets ground run (open country and caves), levels
// a half-step apart slope into each other instead of stepping: a tile's middle keeps its own height, its edges and
// corners take the average of the ground they join. Wherever two pieces meet at different heights a face is drawn.
const OPEN = new Set(['land', 'mountain', 'desert', 'cave']);
const H_NB = [1, 0, 3, 2], V_NB = [2, 3, 0, 1];           // in a corner's four tiles: each one's neighbour across x, across z
function cellContext(A, joins) {
  const par = [0, 1, 2, 3], root = (k) => { while (par[k] !== k) k = par[k] = par[par[k]]; return k; };
  for (const [p, q] of [[0, 1], [0, 2], [1, 3], [2, 3], [0, 3], [1, 2]]) {
    if (A[p]?.draw && A[q]?.draw && joins(A[p].i, A[q].i)) { const a = root(p), b = root(q); if (a !== b) par[b] = a; }
  }
  const sum = [0, 0, 0, 0], n = [0, 0, 0, 0], lv = [0, 0, 0, 0];
  for (let k = 0; k < 4; k++) if (A[k]?.draw) { const r = root(k); sum[r] += A[k].y0; lv[r] += A[k].lvl; n[r]++; }
  const roots = [0, 1, 2, 3].filter((k) => n[k] && root(k) === k).sort((a, b) => lv[a] / n[a] - lv[b] / n[b] || a - b);
  const rank = [-1, -1, -1, -1], Kc = [0, 0, 0, 0];
  roots.forEach((r, j) => { rank[r] = j; Kc[r] = sum[r] / n[r]; });
  return { A, root, rank, Kc, joins };
}
// One tile's quarter toward a corner: who owns its inner and outer halves, and the heights at their points.
function quarter(ctx, k) {
  const { A, root, rank, Kc, joins } = ctx, t = A[k], a = H_NB[k], b = V_NB[k], d = 3 - k;
  if (!t || t.wall || t.lava) return { inner: -1, outer: -1, why: t ? (t.wall ? 'wall' : 'lava') : 'out', low: t?.y0 };
  const vt = t.draw ? rank[root(k)] : -1;
  const vOf = (j) => { const q = A[j]; if (!q || q.wall || q.lava || q.wet || t.wet) return vt; return q.draw ? rank[root(j)] : -1; };
  const va = vOf(a), vb = vOf(b), vd = vOf(d);
  const O = Math.max(Math.min(vt, Math.max(va, vb)), Math.min(va, vb, vd));
  const oi = O === vt ? k : O === va ? a : O === vb ? b : d;
  const inner = t.draw ? k : -1, outer = O >= 0 && A[oi]?.draw ? oi : -1;
  const hM = (o, p, q) => {
    const Oo = A[o];
    if (Oo.wet) return Oo.y0;
    const ro = root(o), P = A[p], Q = A[q], inP = P?.draw && root(p) === ro, inQ = Q?.draw && root(q) === ro;
    if (inP && inQ && joins(P.i, Q.i)) return (P.y0 + Q.y0) / 2;
    if (o === p || o === q) return Oo.y0;
    return inP ? P.y0 : inQ ? Q.y0 : Kc[ro];
  };
  const hK = (o) => (A[o].wet ? A[o].y0 : Kc[root(o)]);
  return { inner, outer, why: 'void', low: t.y0,
    hi: inner >= 0 ? [t.y0, hM(k, k, a), hM(k, k, b)] : null,                    // C, M across x, M across z
    ho: outer >= 0 ? [hM(outer, k, a), hK(outer), hM(outer, k, b)] : null };     // M across x, K, M across z
}

// Builds the ground into r.land. `shared` holds uNoise and uTime. Returns what the frame loop needs: the textures still
// waiting for their size (`pending`), the types as drawn (`vis`, for the scatter), and `surf(x, z)`: the height of the
// ground as drawn at any point (what lies on it sits on that).
export function buildGround(r, shared) {
  const w = r.world, vis = feather(w), H = w.h, look = w.look || {};
  const hollow = !w.zone || w.zone.id === 'hollow';
  const JOIN = (look.smooth ?? (!hollow && OPEN.has(w.zone.kind))) ? 1 : 0;
  const M = hollow ? 34 : 0;                                     // the Hollow's ground runs on past its edge into the dark
  const wet = (i) => vis[i] === T.WATER;
  const top = (i) => H[i] * STEP - (wet(i) ? SUNK : 0);
  const cl = (v) => Math.min(Math.max(v, 0), N - 1);
  const at = (x, z) => (w.inMap(x, z) ? w.I(x, z) : M ? w.I(cl(x), cl(z)) : -1);
  const fshared = { ...shared, ...fieldMaps(w, vis) };

  // each texture's repeat, set once its picture is in and its shape known
  const reps = new Map(), pending = [];
  const repOf = (path, span) => {
    const key = path + '@' + span;
    if (!reps.has(key)) {
      const rep = { value: new THREE.Vector2(1 / span, 1 / span) }, tex = r.tex(path);
      reps.set(key, rep);
      pending.push({ tex, rep, span });
    }
    return reps.get(key);
  };
  const mats = {};
  // a zone's look may paint a kind of ground with a picture of its own, graded its own way; one kind may be glass
  const texOf = (t) => look.tex?.[t] || GROUND_TEX[t] || GROUND_TEX[T.ROCK];
  const gradeFor = (t, path) => { const g = look.tone?.[t]; return g ? G(g[0], g[1], 0, 0.2, g[2] || [1, 1, 1]) : gradeOf(path); };
  const glass = look.glass != null ? [look.glassSky ?? 0x7890a8, look.glassSun ?? 0xfff0d0] : null;
  const matFor = (key, t, span, mode, extra = {}) => {
    if (mats[key]) return mats[key];
    const path = typeof t === 'string' ? t : (mode === 4 && look.sideTex?.[t]) || texOf(t);
    extra.join = JOIN; extra.bg = look.fog ? look.fog[0] : look.sky ?? 0x07060a;
    if (glass && t === look.glass && mode <= 0) extra.glass = glass;
    if (look.dune && look.dune.includes(t) && mode <= 0) extra.dune = look.duneK || 0.5;
    return (mats[key] = groundMaterial(r.tex(path), mode, fshared, repOf(path, span), typeof t === 'string' ? gradeOf(path) : gradeFor(t, path), extra));
  };
  const walls = w.wall;
  const soft = (i) => !wet(i) && !PAVED.has(vis[i]) && !NONE(vis[i]);
  // (the rough country past a zone's bounds, where nobody walks, rolls: it slopes over steps of up to six)
  const B = JOIN && w.bounds, out = (i) => { const x = i % N, z = (i / N) | 0; return x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1; };
  // (and rock nobody can stand on, inside them, over steps of up to four: only where the walk climbs is it a cliff)
  const still = (i) => w.block?.[i] && !w.reach?.[i];
  const joins = (i, j) => H[i] === H[j] || (JOIN > 0 && Math.abs(H[i] - H[j]) <= (B && out(i) && out(j) ? 6 : still(i) && still(j) ? 4 : JOIN) && soft(i) && soft(j));

  // a corner's shade: darker under anything that rises over it (not ground it slopes up into)
  const corner = (x, z, cx, cz) => {
    const i = at(x, z), y = top(i);
    let k = 1;
    for (const [dx, dz] of [[cx, 0], [0, cz], [cx, cz]]) {
      const j = at(x + dx, z + dz);
      if (j < 0) continue;
      if (walls && walls[j]) { k = Math.min(k, 0.74); continue; }
      if (JOIN && joins(i, j)) continue;
      const dh = top(j) - y;
      if (dh > 0.1) k = Math.min(k, 1 - Math.min(dh, 1.6) * 0.2);
    }
    return k;
  };
  // past the Hollow's edge the ground goes on a little way, darkening, its line broken, into the night; past a zone's
  // edge the land beyond (world/gen.js outland) goes into the haze the same way, the far mountains standing out of it
  const OB = !hollow && w.bounds && !look.plane && ['land', 'mountain', 'desert', 'keep', 'city'].includes(w.zone.kind) ? w.bounds : null;
  const fadeAt = (px, pz) => {
    if (OB) {
      const d = Math.max(OB.x0 - px, px - OB.x1, OB.z0 - pz, pz - OB.z1);
      if (d <= 1) return 1;
      const f = 1 - Math.min(Math.max((d - 2.5 + (vnoise(px * 0.13, pz * 0.13, 77) - 0.5) * 5) / 13, 0), 1);
      return f * f * (3 - 2 * f);
    }
    if (!M) return 1;
    const d = Math.max(-0.5 - px, px - (N - 0.5), -0.5 - pz, pz - (N - 0.5));
    if (d <= -6) return 1;
    const e = d + (vnoise(px * 0.13, pz * 0.13, 77) - 0.5) * 8 + (vnoise(px * 0.5, pz * 0.5, 78) - 0.5) * 2.4;
    const f = 1 - Math.min(Math.max(e / 15, 0), 1);
    return f * f * (3 - 2 * f);
  };

  // what each tile brings: its kind, level and shade, the kinds of ground near it on its level (the field's wander
  // reaches two tiles), the grit along their joins, its water
  const W = N + 2 * M, infos = new Array(W * W);
  const info = (x, z) => {
    if (x < -M || z < -M || x >= N + M || z >= N + M) return null;
    const key = (z + M) * W + x + M;
    let o = infos[key];
    if (o !== undefined) return o;
    const i = at(x, z);
    if (i < 0 || (M && fadeAt(x, z) < 0.004 && fadeAt(x - 0.5, z - 0.5) < 0.004 && fadeAt(x + 0.5, z + 0.5) < 0.004 && fadeAt(x - 0.5, z + 0.5) < 0.004 && fadeAt(x + 0.5, z - 0.5) < 0.004)) return (infos[key] = null);
    const t = vis[i], lvl = H[i];
    o = { x, z, i, t, lvl, y0: lvl * STEP, wet: wet(i), draw: !NONE(t), wall: !!(walls && walls[i]), lava: t === T.LAVA };
    if (o.draw) {
      const s = 0.93 * (((x + z) & 1) ? 0.965 : 1) * (1 + 0.05 * Math.min(lvl, 4));
      o.s = s;
      o.sh = [s * corner(x, z, -1, -1), s * corner(x, z, -1, 1), s * corner(x, z, 1, 1), s * corner(x, z, 1, -1)];
      const land = new Map();
      let water = false, edge = 0;
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
        const j = at(x + dx, z + dz);
        if (j < 0 || NONE(vis[j]) || Math.abs(H[j] - lvl) > JOIN) continue;
        if (wet(j)) { if (H[j] === lvl) water = true; continue; }
        land.set(vis[j], (land.get(vis[j]) || 0) + (Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? 3 : 1));
      }
      for (const [bit, dx, dz] of [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]]) {
        const j = at(x + dx, z + dz);
        if (j >= 0 && H[j] < lvl && !NONE(vis[j])) edge |= bit;
      }
      o.gnd = [x, z, lvl, edge];
      o.side = look.face != null && !SIDE[t] ? look.face : faceOf(t, w.region[i]);
      o.water = water;
      o.base = o.wet ? (land.size ? [...land].sort((a, b) => b[1] - a[1])[0][0] : null) : t;
      o.kinds = [...land.keys()];
      o.lowest = Math.min(...o.kinds);
      o.grits = new Set();
      for (let a = 0; a < o.kinds.length; a++) for (let b = a + 1; b < o.kinds.length; b++) { const g = joinOf(o.kinds[a], o.kinds[b])[0]; if (g) o.grits.add(g); }
      o.lip = water ? (w.region[i] === 3 ? 'litter' : 'pebbles') : null;
    }
    return (infos[key] = o);
  };

  const tops = {}, waters = new Heap(), sides = {}, blends = {}, grits = {}, lips = {};
  if (M || OB) waters.fade = fadeAt;
  const heap = (set, key, field = true) => { if (!set[key]) { set[key] = new Heap(field); if (M || OB) set[key].fade = fadeAt; } return set[key]; };
  const nAcc = JOIN ? new Map() : null;                         // sloped ground: each point's normal, from the pieces round it
  const nKey = (x, y, z) => `${Math.round(x * 2)},${Math.round(z * 2)},${Math.round(y * 64)}`;
  const shadeAt = (o, px, pz) => {
    const lx = Math.min(Math.max(px - o.x + 0.5, 0), 1), lz = Math.min(Math.max(pz - o.z + 0.5, 0), 1), [a, b, c, d] = o.sh;
    return (1 - lx) * (1 - lz) * a + (1 - lx) * lz * b + lx * lz * c + lx * (1 - lz) * d;
  };
  const UPN = [0, 1, 0];
  // a piece of ground (three or four points [x, y, z]) laid in every layer its owner tile is drawn in
  const emit = (o, P) => {
    let nrm = UPN;
    if (JOIN) {
      const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
      const L = Math.hypot(nx, ny, nz) || 1;
      nrm = [nx / L, ny / L, nz / L];
      if (nrm[1] < 0.9999) for (const p of P) { const k = nKey(p[0], p[1], p[2]), a = nAcc.get(k); if (a) { a[0] += nrm[0]; a[1] += nrm[1]; a[2] += nrm[2]; } else nAcc.set(k, [...nrm]); }
      else for (const p of P) { const k = nKey(p[0], p[1], p[2]), a = nAcc.get(k); if (a) a[1] += 1; else nAcc.set(k, [0, 1, 0]); }
    }
    const sh = P.map(([px, , pz]) => shadeAt(o, px, pz)), wsh = [1, 1, 1, 1];
    const V = (dy) => P.map(([px, py, pz]) => [px, py + dy, pz, px, pz]);
    const flat = V(0);
    if (o.wet) {
      waters.poly(V(-SUNK), wsh, nrm, o.gnd);
      if (o.base == null) return;
      heap(tops, o.base).poly(flat, sh, nrm, o.gnd);
    } else {
      heap(tops, o.t).poly(flat, sh, nrm, o.gnd);
      if (o.water) waters.poly(V(-SUNK), wsh, nrm, o.gnd);
    }
    // a layer for each other kind near, in kind order; this tile's own kind again only if a lower kind is near; grit for
    // every pair of kinds near that has one along its join; a shore's pebbles or reed litter
    for (const k of o.kinds) if (k !== o.base || o.lowest < o.base) heap(blends, k).poly(flat, sh, nrm, o.gnd);
    for (const g of o.grits) heap(grits, g).poly(flat, sh, nrm, o.gnd);
    if (o.lip) heap(lips, o.lip).poly(flat, sh, nrm, [o.x, o.z, o.lvl, 0]);
  };
  // the face between two pieces, from the near one's top down to the far one's (pa, pb: [x, z]; nrm: toward the camera)
  // (darker toward the foot: into the dark where the ground drops to nothing, only a shade where it meets ground)
  const foot = (d, deep) => (deep && d > 4.4 ? 0.04 : d > 1.6 ? 0.5 : d > 0.6 ? 0.62 : 0.76);
  const face = (pa, pb, o, ta, tb, ba, bb, nrm, lit = false, deep = false) => {
    let da = ta - ba, db = tb - bb;
    if (da <= 0.004 && db <= 0.004) return;
    if (da < 0 || db < 0) {                                     // the near side stands higher along only part of it
      const f = da / (da - db), px = pa[0] + (pb[0] - pa[0]) * f, pz = pa[1] + (pb[1] - pa[1]) * f, py = ba + (bb - ba) * f;
      if (da > 0) { pb = [px, pz]; tb = bb = py; } else { pa = [px, pz]; ta = ba = py; }
      da = ta - ba; db = tb - bb;
    }
    const k = (nrm[0] > 0.9 ? 0.7 : nrm[2] > 0.9 ? 0.86 : 0.78) * (o.side === T.BASALT ? 0.72 : 1);   // basalt's faces a step under its tops
    const u = (p) => (nrm[0] > 0.9 ? p[1] : nrm[2] > 0.9 ? p[0] : (p[0] - p[1]) * 0.7071);
    const sa = o.s * k, sb = o.s * k;
    // the top's own ground turned down over the edge: turf, sand and snow hang ragged, deeper here and there
    const lip = (p, d) => (DRAPE.has(o.t) && d > 0.5 ? Math.min(d * 0.42, 0.11 + 0.46 * Math.max(0, vnoise(p[0] * 0.8, p[1] * 0.8, 41) - 0.4)) : 0.11);
    const ma = Math.max(ba, ta - lip(pa, da)), mb = Math.max(bb, tb - lip(pb, db));
    const Q = (y0, y1, y2, y3) => [[pa[0], y0, pa[1], u(pa), y0], [pa[0], y1, pa[1], u(pa), y1], [pb[0], y2, pb[1], u(pb), y2], [pb[0], y3, pb[1], u(pb), y3]];
    // the top's own ground turned down over the edge (turf, sand, snow), then the face proper, darker toward its foot
    heap(sides, o.wet ? (o.base ?? o.side) : o.t, false).wall(Q(ta, ma, mb, tb), [sa * 1.05, sa * 0.85, sb * 0.85, sb * 1.05], nrm);
    if (ma > ba + 0.002 || mb > bb + 0.002) heap(sides, o.side, false).wall(Q(ma, ba, bb, mb), [sa, sa * (lit ? 0.7 : foot(da, deep)), sb * (lit ? 0.7 : foot(db, deep)), sb], nrm);   // (over the fire, its glow on the foot)
  };
  // the far side of a face: a piece, or what is there instead (nothing, a wall, the fire, the edge of the map)
  const NX = [1, 0, 0], NZ = [0, 0, 1], ND = [0.7071, 0, 0.7071];
  const side2 = (pa, pb, A, nq, nOwn, nh, fq, fOwn, fh, fWhy, fLow, nrm) => {
    if (nOwn < 0) return;
    const o = A[nOwn], [ta, tb] = nh;
    let ba, bb;
    if (fOwn >= 0) [ba, bb] = fh;
    else if (fWhy === 'void') { const drop = o.t === T.PLANK ? 0.3 : 5; ba = ta - drop; bb = tb - drop; }
    else if (fWhy === 'lava') { ba = Math.min(ta, fLow); bb = Math.min(tb, fLow); }
    else return;
    face(pa, pb, o, ta, tb, ba, bb, nrm, fWhy === 'lava', fWhy === 'void');
  };

  // ---- every corner of the grid: its four tiles' quarters, and the faces between them ----
  const plain = new Uint8Array(W * W);          // a tile's quarters that are wholly its own and flat (drawn with the rest of it)
  const C4 = [[0, 0], [1, 0], [0, 1], [1, 1]];
  for (let cz = -M - 1; cz < N + M; cz++) for (let cx = -M - 1; cx < N + M; cx++) {
    const A = C4.map(([dx, dz]) => info(cx + dx, cz + dz));
    if (!A[0]?.draw && !A[1]?.draw && !A[2]?.draw && !A[3]?.draw) continue;
    const ctx = cellContext(A, joins), Q = [0, 1, 2, 3].map((k) => quarter(ctx, k));
    const K = [cx + 0.5, cz + 0.5], MX = [[cx + 0.5, cz], [cx + 0.5, cz], [cx + 0.5, cz + 1], [cx + 0.5, cz + 1]], MZ = [[cx, cz + 0.5], [cx + 1, cz + 0.5], [cx, cz + 0.5], [cx + 1, cz + 0.5]];
    for (let k = 0; k < 4; k++) {
      const q = Q[k], t = A[k];
      if (q.inner < 0 && q.outer < 0) continue;
      const C = [cx + (k & 1), cz + (k >> 1)];
      if (q.inner === k && q.outer === k && q.hi[1] === t.y0 && q.hi[2] === t.y0 && q.ho[1] === t.y0) { plain[(C[1] + M) * W + C[0] + M] |= 1 << (3 - k); continue; }
      if (q.inner >= 0) emit(t, [[C[0], q.hi[0], C[1]], [MX[k][0], q.hi[1], MX[k][1]], [MZ[k][0], q.hi[2], MZ[k][1]]]);
      if (q.outer >= 0) emit(A[q.outer], [[MX[k][0], q.ho[0], MX[k][1]], [K[0], q.ho[1], K[1]], [MZ[k][0], q.ho[2], MZ[k][1]]]);
    }
    // half-edges from the corner to the middles of the four edges (the near side is -x or -z), and the diagonals the
    // camera can see (quarter 0's, inner near; quarter 3's, outer near)
    const h = (q, part, at) => (part === 'o' ? (q.ho ? [q.ho[at[0]], q.ho[at[1]]] : null) : (q.hi ? [q.hi[at[0]], q.hi[at[1]]] : null));
    const pair = (pa, pb, n, partN, atN, f, partF, atF, nrm) => {
      const qn = Q[n], qf = Q[f], nOwn = partN === 'o' ? qn.outer : qn.inner, fOwn = partF === 'o' ? qf.outer : qf.inner;
      if (nOwn < 0) return;
      const fWhy = partF === 'o' && qf.inner >= 0 && fOwn < 0 ? 'void' : qf.why;
      side2(pa, pb, A, qn, nOwn, h(qn, partN, atN), qf, fOwn, fOwn >= 0 ? h(qf, partF, atF) : null, fWhy, qf.low, nrm);
    };
    pair(MX[0], K, 0, 'o', [0, 1], 1, 'o', [0, 1], NX);
    pair(MX[2], K, 2, 'o', [0, 1], 3, 'o', [0, 1], NX);
    pair(MZ[0], K, 0, 'o', [2, 1], 2, 'o', [2, 1], NZ);
    pair(MZ[1], K, 1, 'o', [2, 1], 3, 'o', [2, 1], NZ);
    pair(MX[0], MZ[0], 0, 'i', [1, 2], 0, 'o', [0, 2], ND);
    pair(MX[3], MZ[3], 3, 'o', [0, 2], 3, 'i', [1, 2], ND);
  }
  // the tiles left whole and flat: one square each (or a square a quarter)
  for (let z = -M; z < N + M; z++) for (let x = -M; x < N + M; x++) {
    const bits = plain[(z + M) * W + x + M];
    if (!bits) continue;
    const o = info(x, z), y = o.y0;
    if (bits === 15) { emit(o, [[x - 0.5, y, z - 0.5], [x - 0.5, y, z + 0.5], [x + 0.5, y, z + 0.5], [x + 0.5, y, z - 0.5]]); continue; }
    for (let q = 0; q < 4; q++) if (bits & (1 << q)) {
      const x0 = x - 0.5 + (q & 1) * 0.5, z0 = z - 0.5 + (q >> 1) * 0.5;
      emit(o, [[x0, y, z0], [x0, y, z0 + 0.5], [x0 + 0.5, y, z0 + 0.5], [x0 + 0.5, y, z0]]);
    }
  }
  // sloped ground lit as one surface: each point's normal the sum of the pieces' round it
  if (nAcc) for (const hp of [...Object.values(tops), ...Object.values(blends), ...Object.values(grits), ...Object.values(lips)]) {
    for (let v = 0; v < hp.p.length; v += 3) {
      const a = nAcc.get(nKey(hp.p[v], hp.p[v + 1], hp.p[v + 2]));
      if (!a) continue;
      const L = Math.hypot(a[0], a[1], a[2]) || 1;
      hp.n[v] = a[0] / L; hp.n[v + 1] = a[1] / L; hp.n[v + 2] = a[2] / L;
    }
  }

  const land = r.land || r.scene;
  const put = (objs) => (r.cells ? r.cells.put(objs) : land.add(...objs));   // (a group a cell of the map: gfx/cells.js)
  for (const t in tops) put(tops[t].mesh(matFor('top' + t, +t, SPAN(+t), -1, { kind: +t })));
  put(waters.mesh(matFor('water', T.WATER, SPAN(T.WATER), 3)));
  for (const t in sides) put(sides[t].mesh(matFor('side' + t, +t, 2.5, 4)));
  // the layers go down after everything solid, the kinds in their order, then the grit, then the crumbling edges
  for (const t in blends) put(blends[t].mesh(matFor('blend' + t, +t, SPAN(+t), 0, { kind: +t }), -60 + +t));
  for (const g in grits) put(grits[g].mesh(matFor('grit' + g, GRIT[g][0], GRIT[g][1], 1, { grit: GRIT_ID[g] }), -30));
  for (const g in lips) put(lips[g].mesh(matFor('lip' + g, GRIT[g][0], GRIT[g][1], 2), -28));

  // the dark beyond the map's edge
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(N * 3, N * 3), new THREE.MeshBasicMaterial({ color: look.fog ? look.fog[0] : look.sky ?? 0x07060a, fog: false, toneMapped: false }));   // (as the background shows)
  skirt.rotation.x = -Math.PI / 2; skirt.position.set(N / 2, hollow ? -1 : -9, N / 2);   // below the pools
  land.add(skirt);

  // the height of the ground as drawn at a point: the piece it falls in, its corners' heights between
  const surf = (x, z) => {
    const tx = Math.round(x), tz = Math.round(z), cx = x >= tx ? tx : tx - 1, cz = z >= tz ? tz : tz - 1;
    if (tx >= -M && tz >= -M && tx < N + M && tz < N + M && plain[(tz + M) * W + tx + M] === 15) return infos[(tz + M) * W + tx + M].y0;
    const A = C4.map(([dx, dz]) => info(cx + dx, cz + dz)), k = (tx - cx) + 2 * (tz - cz), t = A[k];
    if (!t) return w.y(tx, tz);
    const q = quarter(cellContext(A, joins), k), dx = Math.abs(x - tx), dz = Math.abs(z - tz);
    if (dx + dz <= 0.5) {
      if (!q.hi) return t.y0;
      // C (0,0), Mx (0.5,0), Mz (0,0.5)
      return q.hi[0] + (q.hi[1] - q.hi[0]) * dx * 2 + (q.hi[2] - q.hi[0]) * dz * 2;
    }
    if (!q.ho) return t.y0;
    // Mx (0.5,0), K (0.5,0.5), Mz (0,0.5): barycentric over the outer half
    return q.ho[0] * (1 - 2 * dz) + q.ho[1] * (2 * dx + 2 * dz - 1) + q.ho[2] * (1 - 2 * dx);
  };
  return { vis, pending, maps: fshared, surf, smooth: !!JOIN, fade: fadeAt, skirt };
}

// Each frame until they're all in: a texture whose picture has come gets its repeat from its shape.
export function settleRepeats(pending) {
  for (let k = pending.length - 1; k >= 0; k--) {
    const { tex, rep, span } = pending[k], im = tex.image;
    if (!im || !im.width) continue;
    rep.value.set(im.height / im.width / span, 1 / span);
    pending.splice(k, 1);
  }
}
