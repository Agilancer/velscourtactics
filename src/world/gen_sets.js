// The named places, the boss arenas, the bells, the landmarks along the roads and the land's own pieces (its cliffs,
// basalt, reeds, columns, webs), built from the prop kit over a zone once its generator has laid it out
// (world/build.js calls `dress`). What stands at a place is chosen by the place's own id, so no two camps, ruins or
// arenas are alike, and each place is what the story says it is: the Wreck is a ship on its side on the bar, the
// Dead Light a lighthouse, Kingsbridge a bridge, the Crucible a crucible over the fire.
//
// Nothing here may shut a way: a solid piece goes only where the ground round it stays joined (`safe`), never on a
// chest, a way out, where the dead stand or where someone comes in; on rock nobody walks it can stand where it likes.
// The four Bells are tagged (`bell`, `hung`, `brought`) so world/structures.js shows each only while the story has it
// there. V and T: a Bell or a pale banner only where the zone is T's, a red banner only where it is V's.
import { T, STEP } from './map.js';
import { zoneOf } from './zones.js';
import { familyOf, placeOf } from './kitmap.js';

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
// the pieces that cover more than their middle tile, [width, depth] (assets/props/kit/catalog.json's sizes); an arch
// takes only its posts
const SIZE = { keep_gatehouse: [4.2, 2], keep_stable: [3.3, 2.3], keep_barracks: [4.3, 2.4], keep_hall_front: [4.3, 0.9], keep_throne_dais: [3, 2], keep_long_table: [2.8, 1.7],
  crypt_stair_down: [2, 2.8], crypt_sarcophagus_a: [1, 2], crypt_sarcophagus_b: [1, 2], crypt_sarcophagus_open: [1.3, 2], crypt_bone_heap: [1.8, 1.8], crypt_altar: [2, 1], crypt_collapse: [2.1, 1.8],
  fort_pillar_colossal: [2, 2], fort_gear: [2.9, 1], fort_crucible: [2, 1.3], fort_statue_warrior: [1.9, 1.6], fort_gate_iron: [4, 1],
  cave_rock_arch: [3.3, 1.2], cave_boulders_c: [1.8, 1.7], cave_mushroom_l: [2.1, 2.2], mtn_cliff_a: [2.7, 2.5], mtn_cliff_b: [3.5, 2.8], mtn_cliff_snow: [2.6, 2.5], mtn_spire_b: [2, 1.8],
  mtn_watchtower_ruin: [2.1, 2], mtn_pass_gate: [4, 1.9], mtn_eagle_nest: [1.9, 1.7], mtn_boulder_snow: [1.7, 1.5], desert_column_buried: [2.4, 1.4], desert_mesa_a: [3.5, 3.1], desert_mesa_b: [2.2, 2.2],
  desert_rock_arch: [4.1, 1.5], desert_tent: [3.5, 2.4], desert_awning: [2.8, 1.9], desert_well: [2.3, 1.2], desert_arch: [3.4, 1.4], desert_statue_feet: [3.2, 2.3],
  coast_boat_wreck: [1.8, 3.8], coast_hut_stilts: [2.3, 2.7], coast_net_rack: [2, 0.7], coast_lighthouse_ruin: [2.5, 2.3], coast_belfry_drowned: [4.6, 4.6], coast_ship_wreck: [5.7, 12.7],
  volc_basalt_columns_b: [2.7, 2.4], volc_lava_rock_b: [1.8, 1.6], volc_charred_frame: [2.9, 2], volc_slag_heap: [2, 1.8], volc_smelter: [2.1, 2.5],
  city_house_ruin_a: [4, 2], city_house_ruin_b: [4, 2], city_house_ruin_c: [3, 2], city_house_front_a: [4.3, 2.5], city_cart: [3.1, 1.2], city_stall: [2.2, 1.1], city_wall_low: [2, 0.5], keep_wall_broken: [2, 1.6],
  plane_stair_broken: [1.3, 3.2], plane_bell_frame: [3, 1.9], plane_cathedral_arch: [5.6, 1.8], plane_rose_gable: [6.8, 1.3], travel_tent: [3, 3.4], keep_tower_round: [2.1, 2.1], keep_tower_square: [2, 2] };
const ARCH = new Set(['keep_gatehouse', 'fort_gate_iron', 'cave_rock_arch', 'mtn_pass_gate', 'desert_rock_arch', 'desert_arch', 'plane_cathedral_arch', 'mtn_watchtower_ruin_']);
const RING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

function setup(w) {
  const I = w.I, N = w.N, b = w.bounds;
  let seed = (w.seed || 7) * 2654435761 >>> 0;
  const r = () => { seed = (seed + 0x6D2B79F5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  // where nothing may be set down: chests, the dead, the ways and where whoever comes in stands, the waystone
  const keep = new Uint8Array(N * N);
  const mark = (x, z, R = 0) => { for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) if (w.inMap(x + dx, z + dz)) keep[I(x + dx, z + dz)] = 1; };
  for (const c of w.chests) mark(c.x, c.z, 1);
  for (const p of w.packs) for (const m of p.members) mark(m.x, m.z, 1);
  for (const e of w.exits) { for (const t of e.tiles) mark(t.x, t.z, 2); mark(e.spawn.x, e.spawn.z, 2); }
  if (w.waystone) mark(w.waystone.x, w.waystone.z, 1);
  if (w.start) mark(w.start.x, w.start.z, 1);
  for (const [i] of w.warps || []) mark(i % N, (i / N) | 0, 1);
  const trees = new Set((w.trees || []).map((t) => I(t.x, t.z)));
  const walk = (x, z) => w.inMap(x, z) && !w.block[I(x, z)] && w.reach[I(x, z)];
  // rock nobody walks: the land's own mass (not a wall, a tree, water, fire or the void)
  const rock = (x, z) => { if (!w.inMap(x, z)) return false; const i = I(x, z); return !!w.block[i] && !(w.wall && w.wall[i]) && !trees.has(i) && ![T.VOID, T.WATER, T.LAVA].includes(w.type[i]); };
  // is the ground round (x, z) still one piece without it: its walkable edge neighbours joined round the ring through
  // walkable corners (a step of two half-steps at most), so taking the tile parts nothing from anything
  const safe = (x, z, road = false) => {
    if (!walk(x, z) || keep[I(x, z)] || (!road && w.road[I(x, z)])) return false;
    const h0 = w.h[I(x, z)], o = RING.map(([dx, dz]) => walk(x + dx, z + dz) && Math.abs(w.h[I(x + dx, z + dz)] - h0) <= 2);
    const edges = [0, 2, 4, 6].filter((k) => o[k]);
    if (edges.length < 2) return edges.length === 1;
    let starts = 0;
    for (const k of edges) if (!(o[(k + 7) % 8] && o[(k + 6) % 8])) starts++;
    return starts <= 1;
  };
  const S = {
    w, I, N, b, r, keep, walk, rock, safe,
    pick: (a) => a[Math.floor(r() * a.length)],
    fam: familyOf(w), tag: w.zone.tag || null,
    /** a piece where it stands: on the tiles under it that are safe to take (its middle at least), or on rock nobody
     *  walks; `soft` lets it stand without taking its middle where that is not safe, `any` lets it stand anywhere
     *  (water, the void's edge); solid: false takes no tile. false if it could not be set down. */
    put(k, x, z, o = {}) {
      const X = Math.round(x), Z = Math.round(z);
      if (!w.inMap(X, Z)) return false;
      const i = I(X, Z), road = !!o.road || S.road, push = (p) => (w.kit.push(p), p);
      if (o.solid === false) { if (!o.any && keep[i] && walk(X, Z)) return false; if (!o.any && w.type[i] === T.VOID) return false; return push({ k, x, z, ...o, solid: false }); }
      if (walk(X, Z)) {
        if (!safe(X, Z, road)) { if (!o.soft) return false; return push({ k, x, z, ...o, solid: false }); }
        const tiles = S.under(k, x, z, o);
        for (const [tx, tz] of tiles) if ((tx === X && tz === Z) || safe(tx, tz, road)) w.block[I(tx, tz)] = 1;
        return push({ k, x, z, ...o, solid: false });
      }
      if (rock(X, Z)) { return push({ k, x, z, ...o, solid: false }); }
      if (o.any && w.type[i] !== T.VOID) { return push({ k, x, z, ...o, solid: false }); }
      return false;
    },
    /** put, or where that cannot be done the nearest spot within a couple of tiles that can */
    place(k, x, z, o = {}) {
      const p0 = S._put(k, x, z, o);
      if (p0) return p0;
      const c = [];
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (dx || dz) c.push([dx, dz, Math.hypot(dx, dz)]);
      c.sort((a, b) => a[2] - b[2]);
      for (const [dx, dz] of c) { const p = S._put(k, x + dx, z + dz, o); if (p) return p; }
      return false;
    },
    /** the tiles a piece covers: its size turned and scaled (an arch only its two posts) */
    under(k, x, z, o) {
      const sz = SIZE[k], X = Math.round(x), Z = Math.round(z);
      if (!sz) return [[X, Z]];
      const s = o.s || 1, hw = sz[0] * (o.sx || s) / 2, hd = sz[1] * (o.sz || s) / 2, rot = o.rot || 0, c = Math.cos(rot), sn = Math.sin(rot), R = Math.ceil(Math.max(hw, hd));
      const out = [];
      for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
        const tx = X + dx, tz = Z + dz, ex = tx - x, ez = tz - z, lx = ex * c - ez * sn, lz = ex * sn + ez * c;
        if (Math.abs(lz) > Math.max(0.5, hd - 0.4) || Math.abs(lx) > Math.max(0.5, hw - 0.4)) continue;
        if (ARCH.has(k) && Math.abs(lx) < hw - 1.1) continue;
        if (w.inMap(tx, tz)) out.push([tx, tz]);
      }
      return out;
    },
    /** what the generator stood at a place, taken away (its tiles given back to the walk where they join it) */
    clear(P, R, kinds) {
      for (let k = w.kit.length - 1; k >= 0; k--) {
        const p = w.kit[k];
        if (Math.hypot(p.x - P.x, p.z - P.z) > R || (kinds && !kinds.includes(p.k)) || /^exit_/.test(p.k) || p.k === 'door' || p.k === 'portcullis') continue;
        w.kit.splice(k, 1);
        if (p.solid !== false) S.free(Math.round(p.x), Math.round(p.z));
      }
      for (let k = w.lights.length - 1; k >= 0; k--) { const L = w.lights[k]; if (Math.hypot(L.x - P.x, L.z - P.z) <= R && !L.way && (!kinds || kinds.includes('brazier'))) w.lights.splice(k, 1); }
    },
    free(x, z) {
      const i = I(x, z);
      if (!w.block[i] || w.type[i] === T.VOID || w.type[i] === T.WATER || w.type[i] === T.LAVA || w.wall?.[i] || trees.has(i) || w.chests.some((c) => c.x === x && c.z === z)) return;
      if (w.waystone && w.waystone.x === x && w.waystone.z === z) return;
      const n = D4.map(([dx, dz]) => [x + dx, z + dz]).find(([X, Z]) => walk(X, Z) && Math.abs(w.h[I(X, Z)] - w.h[i]) <= 2);
      if (!n) return;
      w.block[i] = 0; w.reach[i] = 1; if (w.dist) w.dist[i] = w.dist[I(n[0], n[1])] + 1;
    },
    light(x, z, y, color, reach = 7, power = 1) { w.lights.push({ x, y: (w.h[I(Math.round(x), Math.round(z))] || 0) * STEP + y, z, color, reach, power }); },
    y: (x, z) => (w.h[I(Math.round(x), Math.round(z))] || 0) * STEP,
    /** ground tiles near P (by distance), walkable and free, for a piece to stand on */
    near(P, r0, r1, fn = () => true) {
      const out = [];
      for (let dz = -Math.ceil(r1); dz <= r1; dz++) for (let dx = -Math.ceil(r1); dx <= r1; dx++) { const d = Math.hypot(dx, dz), x = P.x + dx, z = P.z + dz; if (d >= r0 && d <= r1 && fn(x, z, d)) out.push([x, z, d]); }
      return out;
    },
    /** the rock round the walk: blocked tiles of the land beside a tile that can be walked */
    rim() {
      if (S._rim) return S._rim;
      const out = [];
      for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (rock(x, z) && D8.some(([dx, dz]) => walk(x + dx, z + dz))) out.push([x, z]);
      return (S._rim = out);
    },
  };
  S._put = S.put;
  return S;
}

export function dress(w) {
  if (w.zone.id === 'hollow') return hollow(w);
  const S = setup(w);
  thresholds(S);
  land(S);
  { const put = S.put; S.put = S.place; for (const id in w.pois) { const f = SETS[id]; if (f) f(S, w.pois[id]); } S.put = put; }
  if (w.arena) {
    // (round an arena nothing stands on the dead waiting there, and what stands on the camera's side of it is low)
    const A = w.arena, put = S.put, near = (x, z) => w.packs.some((p) => p.members.some((m) => Math.hypot(m.x - x, m.z - z) < 3.2));
    S.put = (k, x, z, o = {}) => {
      if (o.solid !== false && near(x, z)) return false;
      if (o.solid !== false && x - A.x + z - A.z > 4.5 && !/bell|belfry|bridge|lamp|rail|channel/.test(k)) o = { ...o, s: (o.s || 1) * 0.6, ...(o.sy ? { sy: o.sy * 0.6 } : {}) };
      return S.place(k, x, z, o);
    };
    S.road = true; (ARENAS[w.zone.id] || (() => {}))(S, A); S.put = put; S.road = false;
  }
  rooms(S);
  landmarks(S);
  finish(S);
}

// the last touches over what is laid: a torch by a standing wall is a sconce on it (the back walls stand full height),
// and the tall pieces of a place go see-through when somebody walks behind them
const TALL = new Set(['coast_lighthouse_ruin', 'coast_ship_wreck', 'coast_belfry_drowned', 'keep_gatehouse', 'keep_barracks', 'keep_hall_front', 'keep_stable', 'mtn_watchtower_ruin',
  'desert_arch', 'desert_statue_feet', 'plane_rose_gable', 'plane_cathedral_arch', 'city_house_front_a', 'city_house_ruin_b', 'fort_crucible', 'volc_charred_frame']);
function finish(S) {
  const { w, I } = S, walled = ['under', 'built'].includes(placeOf(w)) && w.zone.kind !== 'cave';
  // (each way out looks like what it is: a gate is a gate, unless the place's own gatehouse stands over it)
  for (const e of w.exits) {
    const near = w.kit.filter((p) => Math.hypot(p.x - e.x, p.z - e.z) < 5);
    for (const p of near) if (/^exit_/.test(p.k) && p.k !== 'exit_' + e.via) { if (near.some((q) => q.k === 'portcullis')) p.hide = true; else { if (p.solid !== false) S.free(Math.round(p.x), Math.round(p.z)); Object.assign(p, { k: 'exit_' + e.via, x: e.x, z: e.z, solid: false, turn: undefined, ...(e.face ? { face: e.face } : {}) }); } }
  }
  for (const p of w.kit) {
    if (TALL.has(p.k)) p.own = 1;
    if (!walled || (p.k !== 'torch' && p.k !== 'lamp') || p.face || p.wall) continue;
    const X = Math.round(p.x), Z = Math.round(p.z);
    for (const [dx, dz] of [[-1, 0], [0, -1]]) { const k = w.wall?.[I(X + dx, Z + dz)]; if (k && k !== 2) { p.wall = [dx, dz]; break; } }
  }
}

// ---------------------------------------------------------------- the ways in and on ----
// The rock by a way in is cut low on the camera's side so whoever comes in is seen; a way toward a keep, the city or a
// fortress has that place's gate and walls standing over it.
function thresholds(S) {
  const { w, I } = S;
  // (from each tile of the way in, the rock toward the camera is cut below the line the camera looks down: a step of
  // a tile toward it lifts that line RISE / 2 a half-step at a time; whoever stands there is seen whole)
  const RISE = 16.5 / 20, see = new Map();
  for (const e of w.exits) {
    const s = e.spawn, n = Math.max(1, Math.round(Math.hypot(e.x - s.x, e.z - s.z)));
    for (let k = 0; k <= n; k++) {
      const cx = Math.round(s.x + (e.x - s.x) * k / n), cz = Math.round(s.z + (e.z - s.z) * k / n);
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) if (S.walk(cx + dx, cz + dz)) see.set(I(cx + dx, cz + dz), [cx + dx, cz + dz]);
    }
  }
  for (const [, [x, z]] of see) {
    const h0 = w.h[I(x, z)];
    for (let a = 0; a <= 18; a++) for (let b = Math.max(0, a - 4); b <= a + 4; b++) {
      const X = x + a, Z = z + b;
      if (!S.rock(X, Z) || (a === 0 && b === 0)) continue;
      const top = h0 + Math.floor(((a + b) / 2 * RISE + 0.5) / STEP), i = I(X, Z);
      if (w.h[i] > top) w.h[i] = Math.max(top, h0 + 1);
    }
  }
  for (const e of w.exits) {
    if (w.zone.kind === 'land' || w.zone.kind === 'mountain' || w.zone.kind === 'desert') {
      // (face: out of the zone; the next place stands beyond the way's own gate, on the level of the pass)
      const to = zoneOf(e.to), [fx, fz] = e.face || [0, -1], px = Math.abs(fz), pz = Math.abs(fx), rot = Math.atan2(-fx, -fz);
      if (!['keep', 'city', 'fortress'].includes(to.kind)) continue;
      const ox = e.x + fx * 7, oz = e.z + fz * 7, ay = S.y(e.x, e.z) - 0.2, fort = to.kind === 'fortress', city = to.kind === 'city';
      // (each piece on the rock where it stands, so the place looms over the pass, not sunk in the rim)
      const top = (x, z) => { let m = ay; for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (w.inMap(Math.round(x) + dx, Math.round(z) + dz)) m = Math.max(m, S.y(x + dx, z + dz) - 0.3); return m; };
      const add = (k, d, o = {}) => { const x = o.x ?? ox + px * d, z = o.z ?? oz + pz * d, lift = o.ay != null ? o.ay - ay : 0; w.kit.push({ k, x, z, rot, solid: false, own: 1, far: 1, ...o, ay: top(x, z) + lift }); };
      add(fort ? 'fort_gate_iron' : 'keep_gatehouse', 0, { s: fort ? 1.3 : 1.7 });
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 3; k++) add(fort ? 'fort_wall' : 'keep_wall_straight', sd * (5.6 + k * 2), { sy: city ? 1.5 : 1.3 });
        for (let k = 0; k < 3; k++) if (!fort) add('keep_wall_crenel', sd * (5.6 + k * 2), { ay: ay + 3 * (city ? 1.5 : 1.3) });
        add(fort ? 'fort_pillar_colossal' : sd < 0 ? 'keep_tower_round' : 'keep_tower_square', sd * 12, { s: fort ? 1 : 1.5, sy: fort ? 1.1 : 1.7 });
        if (!fort) add(sd < 0 ? 'keep_tower_roof' : 'keep_tower_roof_square', sd * 12, { s: 1.5, ay: ay + 5.0 * 1.7 * 0.9 });
      }
      // the city's roofs over its wall
      if (city) for (let k = -2; k <= 2; k++) add(['city_house_front_a', 'city_house_front_b', 'city_house_front_c'][(k + 3) % 3], k * 4.6, { x: ox + px * k * 4.6 + fx * 4, z: oz + pz * k * 4.6 + fz * 4, s: 1.1 });
    }
  }
}

// ---------------------------------------------------------------- the land's own pieces ----
function land(S) {
  const { w, I, r, b } = S, kind = w.zone.kind, look = w.look || {}, f = S.fam;
  const rim = S.rim(), every = (list, n, fn) => { for (let k = 0; k < list.length; k++) if (r() < 1 / n) fn(...list[k]); };
  if (kind === 'land' || kind === 'mountain' || kind === 'desert') {
    // along the rock round the walk: cliffs and spires in the mountains, mesas and hoodoos in the sand, basalt in
    // the ash, boulders and snags elsewhere
    const coast = !!look.sea, ash = look.reg === 4, sand = look.reg === 2, snow = look.reg === 1 || f === 'ice';
    every(rim, kind === 'mountain' ? 5 : 7, (x, z) => {
      const rot = r() * 6.28, s = 0.8 + r() * 0.6;
      const k = kind === 'mountain' ? S.pick(snow ? ['mtn_cliff_snow', 'mtn_cliff_a', 'mtn_spire_a', 'mtn_boulder_snow', 'mtn_pine_snag'] : ash ? ['volc_basalt_columns_b', 'mtn_cliff_b', 'volc_basalt_columns_a', 'mtn_spire_b'] : ['mtn_cliff_a', 'mtn_cliff_b', 'mtn_spire_b', 'mtn_boulders', 'mtn_pine_snag'])
        : sand ? S.pick(['desert_mesa_a', 'desert_mesa_b', 'desert_hoodoo', 'desert_hoodoo', 'desert_salt_pillar_a', 'desert_rock_arch', 'desert_salt_pillar_b'])
          : ash ? S.pick(['volc_basalt_columns_a', 'volc_basalt_columns_b', 'volc_basalt_steps', 'volc_lava_rock_b', 'volc_slag_heap'])
            : coast ? S.pick(['mtn_boulders', 'coast_reeds_b', 'mtn_boulders', 'coast_piles'])
              : S.pick(['mtn_boulders', 'mtn_pine_snag', 'cave_boulders_c', 'mtn_boulders']);
      S.put(k, x, z, { rot, s, solid: false });
    });
    // the mountain's terrace edges: a cliff piece against each run of face, snow drifted at its foot
    if (kind === 'mountain') for (let z = b.z0 + 2; z <= b.z1 - 2; z += 1) for (let x = b.x0 + 2; x <= b.x1 - 2; x += 1) {
      if (!S.walk(x, z) || (x * 5 + z * 3) % 4) continue;
      for (const [dx, dz] of D4) {
        const X = x + dx, Z = z + dz;
        if (!w.inMap(X, Z) || w.h[I(X, Z)] - w.h[I(x, z)] < 3 || w.type[I(X, Z)] === T.VOID) continue;
        const dh = (w.h[I(X, Z)] - w.h[I(x, z)]) * STEP;
        w.kit.push({ k: snow ? 'mtn_cliff_snow' : S.pick(['mtn_cliff_a', 'mtn_cliff_b']), x: x + dx * 0.95, z: z + dz * 0.95, rot: Math.atan2(-dx, -dz), sy: dh / 3.2, sx: 0.9, sz: 0.55, solid: false });
        if (snow && r() < 0.5) S.put(r() < 0.5 ? 'mtn_snow_drift_a' : 'mtn_snow_drift_b', x + dx * 0.2, z + dz * 0.2, { rot: Math.atan2(dx, dz), solid: false });
        break;
      }
    }
    // in the sand, drifts; on the ash, its drifts and vents; on the coast, reeds in the shallows and piles
    const floorEvery = (n, fn) => { for (let z = b.z0 + 2; z <= b.z1 - 2; z += 2) for (let x = b.x0 + 2; x <= b.x1 - 2; x += 2) if (S.walk(x, z) && !w.road[I(x, z)] && !S.keep[I(x, z)] && r() < 1 / n) fn(x, z); };
    if (sand) floorEvery(55, (x, z) => S.put('desert_dune', x, z, { rot: r() * 6.28, s: 0.7 + r() * 0.5, solid: false }));
    if (ash) { floorEvery(70, (x, z) => S.put('volc_ash_drift', x, z, { rot: r() * 6.28, solid: false })); floorEvery(160, (x, z) => S.put('volc_vent', x, z, { rot: r() * 6.28, solid: false })); }
    if (snow) floorEvery(90, (x, z) => S.put(r() < 0.5 ? 'mtn_snow_drift_a' : 'mtn_snow_drift_b', x, z, { rot: r() * 6.28, solid: false }));
    if (coast || look.water) for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) {
      const i = I(x, z);
      if (w.type[i] !== T.WATER || !D4.some(([dx, dz]) => S.walk(x + dx, z + dz))) continue;
      const v = r();
      if (v < 0.16) S.put(v < 0.08 ? 'coast_reeds_a' : 'coast_reeds_b', x, z, { rot: r() * 6.28, solid: false, any: true });
      else if (coast && v < 0.2) S.put('coast_piles', x, z, { rot: r() * 6.28, solid: false, any: true });
    }
    // lava's edge: rock that glows, and the basalt
    if (look.lava) for (let z = b.z0 + 1; z <= b.z1 - 1; z += 2) for (let x = b.x0 + 1; x <= b.x1 - 1; x += 2) if (w.type[I(x, z)] === T.LAVA && D8.some(([dx, dz]) => S.walk(x + dx, z + dz)) && r() < 0.18) S.put(r() < 0.5 ? 'volc_lava_rock_a' : 'volc_lava_rock_b', x, z, { rot: r() * 6.28, solid: false, any: true });
    // the mountain's gorge bridged by the rope bridge
    if (kind === 'mountain') planks(S, 'mtn_rope_bridge', 6);
  }
  if (kind === 'cave' || kind === 'delve') {
    // columns where floor meets the mass, boulders at the foot of the walls, arches over the narrows, webs
    const webs = w.zone.biome === 'warren' || w.zone.id === 'deeps';
    for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) {
      if (!S.walk(x, z) || S.keep[I(x, z)]) continue;
      const wallN = D4.filter(([dx, dz]) => w.wall?.[I(x + dx, z + dz)]).length, v = r();
      if (wallN === 1 && v < 0.022) S.put('cave_column', x, z, { rot: r() * 6.28, s: 0.9 + r() * 0.4 });
      else if (wallN >= 1 && v < 0.06) S.put(S.pick(['cave_boulders_a', 'cave_boulders_b', 'cave_boulders_c']), x, z, { rot: r() * 6.28, solid: false });
      else if (webs && wallN === 2 && v < 0.12) { const [dx, dz] = D4.find(([dx, dz]) => w.wall?.[I(x + dx, z + dz)]); S.put(v < 0.08 ? 'cave_web_b' : 'cave_web_a', x + dx * 0.3, z + dz * 0.3, { rot: Math.atan2(-dx, -dz), solid: false }); }
      // crystals grow out of the foot of the rock, by what the cave is
      else if (wallN >= 1 && v < 0.085) S.put(S.pick(f === 'ice' ? ['cave_crystal_ice_a', 'cave_crystal_ice_b'] : f === 'sand' ? ['cave_crystal_amber_a', 'cave_crystal_amber_b'] : ['cave_crystal_amethyst_a', 'cave_crystal_amethyst_b']), x, z, { rot: r() * 6.28, s: 0.8 + r() * 0.5 });
    }
    // an arch of the rock over a narrows (rock either side, floor ahead and behind), one in a dozen tiles of it
    const arches = [];
    for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) {
      if (!S.walk(x, z) || S.keep[I(x, z)] || arches.some(([a, c]) => Math.hypot(a - x, c - z) < 12) || arches.length >= 8) continue;
      const ns = w.wall?.[I(x - 1, z)] && w.wall?.[I(x + 1, z)] && S.walk(x, z - 1) && S.walk(x, z + 1);
      const ew = w.wall?.[I(x, z - 1)] && w.wall?.[I(x, z + 1)] && S.walk(x - 1, z) && S.walk(x + 1, z);
      if (!ns && !ew) continue;
      arches.push([x, z]);
      w.kit.push({ k: 'cave_rock_arch', x, z, rot: ns ? 0 : Math.PI / 2, sx: 0.9, solid: false });
    }
    // a rope bridge over a narrow of the water, where floor stands either side of it: a way across that was not there
    let bridges = 0;
    for (let z = b.z0 + 2; z <= b.z1 - 2 && bridges < 2; z++) for (let x = b.x0 + 2; x <= b.x1 - 2 && bridges < 2; x++) {
      if (!S.walk(x, z)) continue;
      for (const [dx, dz] of [[1, 0], [0, 1]]) {
        let n = 0; while (n < 5 && w.type[I(x + dx * (n + 1), z + dz * (n + 1))] === T.WATER) n++;
        const ex = x + dx * (n + 1), ez = z + dz * (n + 1);
        if (n < 2 || n > 4 || !S.walk(ex, ez) || Math.abs(w.h[I(ex, ez)] - w.h[I(x, z)]) > 2) continue;
        if (Object.values(w.pois).some((p) => Math.hypot(p.x - x, p.z - z) < 7) || (w.arena && Math.hypot(w.arena.x - x, w.arena.z - z) < 10)) continue;
        const hh = Math.max(w.h[I(x, z)], w.h[I(ex, ez)]);
        for (let k = 1; k <= n; k++) { const i = I(x + dx * k, z + dz * k); w.type[i] = T.PLANK; w.block[i] = 0; w.reach[i] = 1; w.h[i] = hh; if (w.dist) w.dist[i] = w.dist[I(x, z)] + k; }
        w.kit.push({ k: 'cave_rope_bridge', x: x + dx * (n + 1) / 2, z: z + dz * (n + 1) / 2, rot: dx ? 0 : Math.PI / 2, sx: (n + 1.2) / 4, y: 0.02, solid: false, bridge: true });
        bridges++;
        break;
      }
    }
  }
  if (kind === 'plane') {
    // each island hung over the void on its rock, tapering away under it; the bridges stepping stones
    let n = 0;
    for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) {
      const i = I(x, z);
      if (w.type[i] === T.VOID || w.type[i] === T.PLANK) continue;
      const out = D4.find(([dx, dz]) => w.type[I(x + dx, z + dz)] === T.VOID);
      if (!out || (x * 3 + z * 7) % 3 || n > 900) continue;
      n++;
      w.kit.push({ k: S.pick(['plane_island_a', 'plane_island_b', 'plane_island_c', 'plane_island_a']), x: x + out[0] * 0.15, z: z + out[1] * 0.15, rot: r() * 6.28, s: 0.6 + r() * 0.6, ay: S.y(x, z) + 0.02, solid: false });
    }
    planks(S, 'plane_step_stones', 3);
    // thorns of the void's own stone at the islands' edges, where the plane is not the cathedral's
    if (w.zone.biome !== 'rift') for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) if (S.walk(x, z) && D4.some(([dx, dz]) => w.type[I(x + dx, z + dz)] === T.VOID) && r() < 0.007) S.put('plane_thorn_pillar', x, z, { rot: r() * 6.28, s: 0.55 + r() * 0.35 });
    for (let k = 0; k < 18; k++) { const x = Math.round(b.x0 + r() * (b.x1 - b.x0)), z = Math.round(b.z0 + r() * (b.z1 - b.z0)); if (w.type[I(x, z)] === T.VOID) w.kit.push({ k: r() < 0.6 ? 'plane_pillar_floating' : 'plane_stair_broken', x, z, rot: r() * 6.28, s: 0.8 + r() * 0.8, ay: -2 - r() * 6, solid: false }); }
  }
  if (kind === 'fortress') {
    planks(S, 'fort_bridge_span', 4, 'fort_bridge_end');
    // the kerb of every lava channel
    for (let z = b.z0 + 1; z <= b.z1 - 1; z++) for (let x = b.x0 + 1; x <= b.x1 - 1; x++) {
      if (w.type[I(x, z)] !== T.LAVA || (x + z) % 2) continue;
      const e = D4.find(([dx, dz]) => S.walk(x + dx, z + dz));
      if (e) w.kit.push({ k: 'fort_lava_edge', x: x + e[0] * 0.5, z: z + e[1] * 0.5, rot: Math.atan2(e[0], e[1]), sx: 0.5, solid: false });
    }
  }
  if (kind === 'keep') keepWards(S);
  if (kind === 'city') cityStreets(S);
}

// a run of plank tiles (a bridge) laid with the kit's bridge, piece by piece along its length
function planks(S, key, len, end) {
  const { w, I, b } = S, seen = new Uint8Array(S.N * S.N);
  for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
    const i = I(x, z);
    if (w.type[i] !== T.PLANK || seen[i]) continue;
    // the run's way: along x or along z, whichever is longer
    let ex = 0; while (w.type[I(x + ex + 1, z)] === T.PLANK) ex++;
    let ez = 0; while (w.type[I(x, z + ez + 1)] === T.PLANK) ez++;
    const alongX = ex >= ez, n = (alongX ? ex : ez) + 1;
    if (n < 3) { seen[i] = 1; continue; }
    // its middle line, across its width
    let wide = 0; while (w.type[alongX ? I(x, z + wide + 1) : I(x + wide + 1, z)] === T.PLANK) wide++;
    for (let a = 0; a < n; a++) for (let c = 0; c <= wide; c++) seen[alongX ? I(x + a, z + c) : I(x + c, z + a)] = 1;
    const mx = alongX ? x : x + wide / 2, mz = alongX ? z + wide / 2 : z, rot = key === 'mtn_rope_bridge' || key === 'cave_rope_bridge' ? (alongX ? 0 : Math.PI / 2) : (alongX ? Math.PI / 2 : 0);
    const k = Math.max(1, Math.round(n / len)), step = n / k;
    for (let m = 0; m < k; m++) {
      const t = -0.5 + (m + 0.5) * step, px = alongX ? mx + t : mx, pz = alongX ? mz : mz + t;
      w.kit.push({ k: key, x: px, z: pz, rot, sx: key.includes('rope') ? step / len : (wide + 1) / 2.1, sz: key.includes('rope') ? (wide + 1) / 1.07 : step / len, y: key === 'fort_bridge_span' ? -0.55 : key === 'plane_step_stones' ? 0.02 : 0.02, solid: false, bridge: true });
    }
    if (end) for (const t of [-1, n]) { const px = alongX ? mx + t : mx, pz = alongX ? mz : mz + t; w.kit.push({ k: end, x: px, z: pz, rot, solid: false }); }
  }
}

// ---------------------------------------------------------------- a keep's wards, the city's streets ----
function keepWards(S) {
  const { w, I, b, r } = S;
  // buildings against the inner face of the curtain, where the ward has room for them; stairs up to the walk
  const spots = [];
  for (let z = b.z0 + 2; z <= b.z1 - 2; z++) for (let x = b.x0 + 2; x <= b.x1 - 2; x++) {
    if (w.wall?.[I(x, z - 1)] !== 3 || !S.walk(x, z) || !S.walk(x, z + 1) || !S.walk(x, z + 2) || w.road[I(x, z)]) continue;
    if ([-2, -1, 1, 2].every((d) => w.wall?.[I(x + d, z - 1)] === 3 && S.walk(x + d, z) && S.walk(x + d, z + 1))) spots.push([x, z]);
  }
  const used = [];
  for (const k of ['keep_barracks', 'keep_stable', 'keep_hall_front', 'keep_stair', 'keep_stair', 'keep_hanging_cage']) {
    const c = spots.filter(([x, z]) => !used.some(([a, b2]) => Math.abs(a - x) < 7 && Math.abs(b2 - z) < 4));
    if (!c.length) break;
    const [x, z] = c[Math.floor(r() * c.length)];
    used.push([x, z]);
    if (k === 'keep_stair') { S.put(k, x, z, { rot: Math.PI / 2, solid: false }); continue; }
    if (k === 'keep_hanging_cage') { S.put(k, x, z, { rot: 0 }); continue; }
    // (a building takes the tiles it stands on, as many as are safe to take)
    if (S.put(k, x, z + 0.6, { rot: 0 })) for (const d of [-1, 1]) if (S.safe(x + d, z)) w.block[I(x + d, z)] = 1;
  }
  // a drawbridge where the road crosses water to the gate
  for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
    if (w.type[I(x, z)] !== T.PLANK || !w.road[I(x, z)] || w.type[I(x, z - 1)] === T.PLANK) continue;
    let n = 0; while (w.type[I(x, z + n + 1)] === T.PLANK) n++;
    if (w.type[I(x - 1, z)] === T.PLANK && w.type[I(x + 1, z)] === T.PLANK && w.type[I(x - 2, z)] !== T.PLANK) w.kit.push({ k: 'keep_drawbridge', x, z: z + n / 2, rot: 0, sx: 1.5, sz: (n + 1) / 3, solid: false, bridge: true });
  }
}
function cityStreets(S) {
  const { w, I, b, r } = S;
  for (let z = b.z0 + 2; z <= b.z1 - 2; z++) for (let x = b.x0 + 2; x <= b.x1 - 2; x++) {
    if (!w.road[I(x, z)] || !S.walk(x, z) || S.keep[I(x, z)]) continue;
    const v = r(), verge = D4.find(([dx, dz]) => w.wall?.[I(x + dx, z + dz)] === 5);
    if (v < 0.012) S.put('city_sewer_grate', x, z, { rot: 0, solid: false });
    else if (verge && v < 0.02) S.put('city_cart', x, z, { rot: Math.atan2(verge[1], verge[0]) });
    else if (verge && v < 0.024) S.put('city_gibbet', x, z, { rot: Math.atan2(-verge[0], -verge[1]) });
    else if (verge && v < 0.03) S.put(r() < 0.5 ? 'crate' : 'barrel', x, z, { rot: r() * 6 });
  }
  // the burnt yards: low walls round them
  for (let z = b.z0 + 2; z <= b.z1 - 2; z += 2) for (let x = b.x0 + 2; x <= b.x1 - 2; x += 2) {
    if (w.type[I(x, z)] !== T.DIRT || !S.walk(x, z) || w.road[I(x, z)] || r() > 0.08) continue;
    const st = D4.find(([dx, dz]) => w.road[I(x + dx, z + dz)]);
    if (st) S.put('city_wall_low', x + st[0] * 0.4, z + st[1] * 0.4, { rot: Math.atan2(st[0], st[1]) });
  }
}

// ---------------------------------------------------------------- rooms underground ----
function rooms(S) {
  const { w, I, r } = S, under = ['dungeon', 'fortress', 'delve'].includes(w.zone.kind), fire = S.fam === 'fire';
  if (!under) return;
  for (const s of w.stairs || []) {
    if (!S.walk(s.x, s.z) || S.keep[I(s.x, s.z)]) continue;
    // (a flight where the way climbs: up toward the higher side)
    const along = s.axis === 'z' ? 'x' : 'z', up = s.up > 0 ? 1 : -1, rot = along === 'z' ? (up > 0 ? Math.PI : 0) : (up > 0 ? -Math.PI / 2 : Math.PI / 2);
    w.kit.push({ k: fire ? 'fort_stair_flight' : 'crypt_stair_up', x: s.x, z: s.z, rot, s: fire ? 0.5 : 0.8, sy: 0.5, solid: false });
  }
  for (const R of w.rooms || []) {
    if (!R.tiles || !R.tiles.length || R.role === 'boss') continue;
    const edge = R.tiles.map((i) => [i % S.N, (i / S.N) | 0]).filter(([x, z]) => S.walk(x, z) && !S.keep[I(x, z)] && D4.some(([dx, dz]) => w.wall?.[I(x + dx, z + dz)]));
    const take = (n, fn) => { for (let k = 0; k < n && edge.length; k++) { const j = Math.floor(r() * edge.length); const [x, z] = edge.splice(j, 1)[0]; const d = D4.find(([dx, dz]) => w.wall?.[I(x + dx, z + dz)]); fn(x, z, d); } };
    const role = R.role;
    if (fire) {
      if (role === 'stores' || R.fight) take(1 + (R.area > 120 ? 1 : 0), (x, z, d) => S.put(r() < 0.5 ? 'fort_ore_cart' : 'volc_slag_heap', x, z, { rot: Math.atan2(d[0], d[1]) + Math.PI / 2 }));
      if (r() < 0.3) take(1, (x, z, d) => S.put('fort_anvil', x, z, { rot: Math.atan2(-d[0], -d[1]) }));
      continue;
    }
    if (role === 'tombs' || role === 'gallery') take(2, (x, z) => S.put('urn', x, z, {}));
    else if (role === 'vault' || role === 'loot') take(1, (x, z, d) => S.put('chest_large', x, z, { rot: Math.atan2(-d[0], -d[1]) }));
    else if (role === 'strong' || role === 'cellar' || role === 'dressing') take(1, (x, z, d) => S.put(r() < 0.5 ? 'lever' : 'urn', x, z, { rot: Math.atan2(-d[0], -d[1]) }));
    else if (role === 'shrine') take(2, (x, z, d) => S.put('crypt_statue_mourner', x, z, { rot: Math.atan2(-d[0], -d[1]) }));
    else if (R.fight && R.area > 90) take(1, (x, z) => S.put(r() < 0.5 ? 'crypt_bone_heap' : 'crypt_collapse', x, z, { rot: r() * 6.28 }));
    if (r() < 0.25) { const t = R.tiles[Math.floor(r() * R.tiles.length)], x = t % S.N, z = (t / S.N) | 0; if (S.walk(x, z)) S.put('grate', x, z, { solid: false }); }
  }
}

// ---------------------------------------------------------------- landmarks along the roads ----
// Every twenty-odd tiles of road something to see a little off it: a ruined farm, a cairn field, a gallows, a
// wayside grave, a burnt house, a bone field, a beached boat, by what the land is.
const MARKS = {
  stone: [['farm'], ['cairns'], ['gallows'], ['grave'], ['camp']],
  ice: [['cairns'], ['shrine'], ['camp'], ['tower']],
  sand: [['bones'], ['hoodoos'], ['camp'], ['cairns']],
  fire: [['burnt'], ['slag'], ['gallows'], ['cairns']],
};
function landmarks(S) {
  const { w, I, r } = S, kind = w.zone.kind;
  if (!['land', 'mountain', 'desert'].includes(kind)) return;
  const list = (w.look?.sea ? [['boat'], ['farm'], ['gallows'], ['grave']] : MARKS[S.fam] || MARKS.stone);
  const road = [];
  for (let z = S.b.z0 + 6; z <= S.b.z1 - 6; z++) for (let x = S.b.x0 + 6; x <= S.b.x1 - 6; x++) if (w.road[I(x, z)] && S.walk(x, z)) road.push([x, z]);
  const at = [...(w.spots || []).map((p) => [p.x, p.z])];
  for (const [x, z] of road.sort(() => r() - 0.5)) if (!at.some(([a, b2]) => Math.hypot(a - x, b2 - z) < 22) && !w.exits.some((e) => Math.hypot(e.x - x, e.z - z) < 14) && !(w.arena && Math.hypot(w.arena.x - x, w.arena.z - z) < 16) && !Object.values(w.pois).some((p) => Math.hypot(p.x - x, p.z - z) < 14)) at.push([x, z]);
  let n = 0;
  for (const [rx, rz] of at) {
    // a little off the road, on open ground
    const P = S.near({ x: rx, z: rz }, 4, 8, (x, z) => S.walk(x, z) && !w.road[I(x, z)] && !S.keep[I(x, z)] && S.near({ x, z }, 0, 2.5, (a, b2) => S.walk(a, b2)).length >= 18)[0];
    if (!P) continue;
    mark(S, list[n++ % list.length][0], P[0], P[1]);
  }
}
function mark(S, kind, x, z) {
  const { r } = S, put = (k, dx, dz, o = {}) => S.put(k, x + dx, z + dz, { rot: r() * 6.28, ...o });
  const set = {
    farm: () => { put('city_house_ruin_c', 0, -1, { rot: 0 }); put('keep_wall_broken', 2, 1, { rot: Math.PI / 2, sy: 0.7 }); put('city_cart', 2, 2, {}); put('barrel', -2, 2, {}); put('rubble', 0, 1, { solid: false }); },
    cairns: () => { for (let k = 0; k < 5; k++) put('mtn_cairn', Math.round((r() - 0.5) * 6), Math.round((r() - 0.5) * 6), { s: 0.8 + r() * 0.6 }); },
    gallows: () => { put('city_gibbet', 0, 0, {}); put('keep_hanging_cage', 2, 0, {}); put('bones', 1, 1, { solid: false }); },
    grave: () => { put('crypt_sarcophagus_open', 0, 0, {}); put('crypt_statue_mourner', 0, -2, { rot: 0 }); put('crypt_candle_stand', 1, -1, { solid: false }); },
    camp: () => { put('travel_tent', 0, -1, {}); put('travel_campfire', 0, 1, { solid: false }); put('crate', 2, 0, {}); },
    shrine: () => { put('mtn_shrine', 0, 0, { rot: 0 }); put('mtn_cairn', -2, 1, {}); put('mtn_cairn', 2, 1, {}); },
    tower: () => { put('mtn_watchtower_ruin', 0, 0, {}); put('mtn_boulders', 2, 1, {}); },
    bones: () => { put('desert_ribs', 0, 0, { solid: false }); put('desert_jars', 2, 1, {}); put('desert_column_buried', -2, -1, {}); },
    hoodoos: () => { for (let k = 0; k < 3; k++) put('desert_hoodoo', Math.round((r() - 0.5) * 5), Math.round((r() - 0.5) * 5), { s: 0.7 + r() * 0.6 }); },
    burnt: () => { put('city_house_ruin_a', 0, -1, { rot: 0 }); put('volc_charred_frame', 2, 1, { rot: 0.5 }); put('volc_ash_drift', 2, 1, { solid: false }); put('rubble', -1, 2, { solid: false }); },
    slag: () => { put('volc_slag_heap', 0, 0, {}); put('volc_smelter', 2, -1, {}); put('fort_ore_cart', -2, 1, {}); },
    boat: () => { put('coast_boat_wreck', 0, 0, {}); put('coast_net_rack', 2, -1, {}); put('coast_crab_pots', -2, 1, {}); },
  };
  (set[kind] || set.cairns)();
}

// ---------------------------------------------------------------- the named places ----
// Each place by its id: what the story says stands there. P is the place's middle; whatever the generator stood
// there for any place of its kind (a camp's tents, a ruin's pen) is taken down first where the place has its own.
const camp = (S, P, R = 5.5) => S.clear(P, R, ['tent', 'crate', 'obelisk', 'barrel']);   // (its fire stays, with its light)
// A ruin: the generator's pen taken down and this ruin's own footprint left in its floor (a house, an L, a long
// hall, a round tower's stump, a cross), the floor outside it given back to the ground round about, and what still
// stands of its walls along the footprint's edge, broken, with its door on the near side.
const SHAPE = {
  none: () => false,
  house: (dx, dz) => Math.abs(dx) <= 3 && dz >= -4 && dz <= 2,
  L: (dx, dz) => (dx >= -5 && dx <= -1 && dz >= -4 && dz <= 4) || (dx >= -5 && dx <= 5 && dz >= -4 && dz <= -1),
  long: (dx, dz) => Math.abs(dx) <= 6 && dz >= -4 && dz <= -1,
  round: (dx, dz) => Math.hypot(dx, dz + 1) <= 4.6,
  cross: (dx, dz) => (Math.abs(dx) <= 1 && Math.abs(dz) <= 5) || (Math.abs(dz + 1) <= 1 && Math.abs(dx) <= 6),
};
const ruin = (S, P, shape = 'house', wallKey = 'keep_wall_broken') => {
  const { w, I, r } = S, inside = SHAPE[shape];
  S.clear(P, 7.5, ['pillar']);
  for (let k = w.props.length - 1; k >= 0; k--) { const p = w.props[k]; if (p.kind === 'wall' && Math.abs(p.x - P.x) <= 7 && Math.abs(p.z - P.z) <= 6) { w.props.splice(k, 1); S.free(p.x, p.z); } }
  const cnt = new Map();
  for (const [x, z] of S.near(P, 8, 11, (x, z) => S.walk(x, z) && w.type[I(x, z)] !== T.RUIN && !w.road[I(x, z)])) cnt.set(w.type[I(x, z)], (cnt.get(w.type[I(x, z)]) || 0) + 1);
  const ground = cnt.size ? [...cnt].sort((a, b) => b[1] - a[1])[0][0] : T.DIRT;
  for (let dz = -6; dz <= 6; dz++) for (let dx = -7; dx <= 7; dx++) { const i = I(P.x + dx, P.z + dz); if (w.inMap(P.x + dx, P.z + dz) && w.type[i] === T.RUIN && !inside(dx, dz)) w.type[i] = ground; }
  if (shape === 'none') return;
  // the walls: every other tile of the footprint's edge, facing out, some fallen; the near side's middle open
  let far = -9; for (let dz = -6; dz <= 6; dz++) if (inside(0, dz)) far = Math.max(far, dz);
  for (let dz = -6; dz <= 6; dz++) for (let dx = -7; dx <= 7; dx++) {
    if (!inside(dx, dz) || (dx + dz) % 2) continue;
    const out = D4.find(([a, b]) => !inside(dx + a, dz + b));
    if (!out || (dz === far && Math.abs(dx) <= 1) || r() < 0.3) continue;
    const end = D4.filter(([a, b]) => !inside(dx + a, dz + b)).length >= 2;
    S.put(end && wallKey === 'keep_wall_broken' ? 'keep_wall_end' : wallKey, P.x + dx, P.z + dz, { rot: Math.atan2(out[0], out[1]), sy: end ? 0.5 + r() * 0.4 : 0.35 + r() * 0.6 });
  }
};
const ring = (S, P, R, n, fn) => { for (let k = 0; k < n; k++) { const a = k / n * 6.283 + 0.2; fn(P.x + Math.cos(a) * R, P.z + Math.sin(a) * R, a, k); } };
const bell = (S, x, z, dir, o = {}) => {
  // a Bell in its frame (only where the zone is T's), shown until it is taken
  if (S.tag !== 't') return;
  const f = S.put('plane_bell_frame', x, z, { rot: o.rot || 0, s: o.s || 1.2, own: 1 }) || S.put('plane_bell_frame', x, z, { rot: o.rot || 0, s: o.s || 1.2, own: 1, solid: false, any: true });
  S.w.kit.push({ k: 'plane_great_bell', x: f.x, z: f.z, rot: o.rot || 0, s: o.s || 1.2, y: (o.s || 1.2) * 1.55, bell: dir, solid: false });
  S.light(f.x, f.z, 3, 0xffe2a8, 8, 1);
};
const SETS = {
  // ---- Tidewrack: the Wreck on its bar, the Dead Light ----
  'tidewrack.wreck': (S, P) => {
    // the ship on her side on the bar behind the strongbox, her boat stove in, the piles of the old landing, and the
    // causeway of planks out to her over the wet sand
    const { w, I } = S;
    ruin(S, P, 'none');
    for (const [x, z, d] of S.near(P, 0, 10.5, (x, z) => S.walk(x, z) && !w.road[I(x, z)])) w.type[I(x, z)] = (x * 7 + z * 3) % 6 === 0 ? T.DIRT : T.FEN;
    S.put('coast_ship_wreck', P.x - 1, P.z - 7, { rot: 1.42, any: true });
    for (const [dx, dz] of [[-6, -3], [5, -3], [-7, 2], [6, 3], [-3, 6], [3, 7]]) S.put('coast_piles', P.x + dx, P.z + dz, { rot: dx });
    S.put('coast_boat_wreck', P.x + 5, P.z, { rot: 2.1 }); S.put('crate', P.x - 3, P.z + 1, {}); S.put('barrel', P.x - 4, P.z - 1, {}); S.put('coast_crab_pots', P.x + 2, P.z + 2, {});
    for (let k = 5; k <= 10; k += 2) S.put('coast_jetty', P.x, P.z + k, { rot: 0, sx: 0.8, sz: 0.5, y: -0.72, solid: false });
  },
  'tidewrack.light': (S, P) => {
    camp(S, P);
    S.put('coast_lighthouse_ruin', P.x, P.z - 3, { rot: 0, s: 1.3 });
    S.light(P.x, P.z - 3, 7.5, 0xffd890, 12, 1.2);
    S.put('coast_hut_stilts', P.x + 4, P.z, { rot: -0.6 }); S.put('coast_net_rack', P.x - 3, P.z + 1, { rot: 0.4 }); S.put('coast_crab_pots', P.x - 1, P.z + 3, {});
   
  },
  // ---- the mountain roads ----
  'frostgate.shrine': (S, P) => { camp(S, P); S.put('mtn_shrine', P.x, P.z - 2, { rot: 0, s: 1.3 }); for (const s of [-1, 1]) { S.put('mtn_cairn', P.x + s * 3, P.z - 1, {}); S.put('travel_torch', P.x + s * 1.5, P.z, { solid: false }); } S.put('mtn_pine_snag', P.x + 4, P.z + 3, {}); S.put('travel_tent', P.x - 4, P.z + 2, { rot: 0.5 }); },
  'frostgate.bridge': (S, P) => { for (const s of [-1, 1]) S.put('mtn_cairn', P.x + s * 2, P.z + 3, {}); },
  'skyreach.stair': (S, P) => { camp(S, P); S.put('mtn_watchtower_ruin', P.x - 3, P.z - 2, {}); S.put('keep_stair', P.x + 1, P.z - 3, { rot: Math.PI }); S.put('keep_stair', P.x + 1, P.z - 5, { rot: Math.PI, y: 1 }); S.put('mtn_cairn', P.x + 3, P.z, {}); },
  // the High Belfry: the bell hung where it would be heard, and the house Highfold built under it
  'skyreach.belfry': (S, P) => { S.clear(P, 5); S.put('city_house_front_a', P.x, P.z - 3, { rot: 0, s: 0.9 }); bell(S, P.x, P.z + 1, 'north', { s: 1.3 }); S.put('mtn_boulder_snow', P.x - 3, P.z + 2, {}); S.put('travel_torch', P.x + 2, P.z + 2, { solid: false }); },
  'caldera.rim': (S, P) => { camp(S, P); S.put('volc_basalt_columns_b', P.x - 3, P.z - 2, {}); S.put('volc_charred_frame', P.x + 3, P.z - 2, { rot: 0.4 }); S.put('volc_ash_drift', P.x - 1, P.z + 3, { solid: false }); },
  'caldera.vents': (S, P) => { S.clear(P, 4); for (let k = 0; k < 4; k++) S.put('volc_vent', P.x + (k - 1.5) * 2.5, P.z + (k % 2 ? 2 : -2), { rot: k, solid: false }); S.put('volc_lava_pool', P.x, P.z - 3, { solid: false }); S.put('volc_lava_rock_b', P.x + 3, P.z, {}); },
  'highmarch.beacon': (S, P) => { camp(S, P); S.put('mtn_watchtower_ruin', P.x, P.z - 3, { s: 1.2 }); S.put('fort_brazier_great', P.x, P.z - 0.5, {}); S.light(P.x, P.z - 0.5, 2.2, 0xff8a3a, 10, 1.2); S.put('mtn_boulders', P.x + 3, P.z + 1, {}); },
  'highmarch.span': (S, P) => { for (const s of [-1, 1]) S.put('mtn_cairn', P.x + s * 2, P.z + 2, {}); },
  // ---- the Glass Sea: the Buried Gate is the way into the Warrens ----
  'glasssea.ruin': (S, P) => {
    // the Buried Gate: the way down into the Warrens, an arch of the old city standing out of the sand over it, its
    // columns sunk to the capitals either side; where the generator stood a ruin, its stump in the dunes
    const e = S.w.exits.find((x) => x.to === 'warrens');
    ruin(S, P, 'round', 'desert_column_broken');
    if (!e) return;
    const [fx, fz] = e.face || [0, 1], px = Math.abs(fz), pz = Math.abs(fx), rot = Math.atan2(fx, fz);
    P.x = Math.round(e.x - fx * 3); P.z = Math.round(e.z - fz * 3);
    for (const pl of S.w.places || []) if (pl.name === P.name) { pl.cx = P.x; pl.cz = P.z; }
    S.w.kit.push({ k: 'desert_arch', x: e.x + fx * 0.6, z: e.z + fz * 0.6, rot: rot + Math.PI, s: 1.35, solid: false, own: 1 });
    for (const s of [-1, 1]) {
      S.put('desert_column_buried', e.x - fx * 2 + px * s * 4.2, e.z - fz * 2 + pz * s * 4.2, { rot: rot + s * 0.4, soft: true });
      S.put('desert_column_standing', e.x - fx * 1.2 + px * s * 2.8, e.z - fz * 1.2 + pz * s * 2.8, { rot, sy: 0.6 + s * 0.15, soft: true });
    }
    S.put('desert_statue_feet', e.x - fx * 4 + px * 6.5, e.z - fz * 4 + pz * 6.5, { rot, s: 0.75, soft: true });
    S.put('desert_dune', e.x - fx * 4 - px * 5, e.z - fz * 4 - pz * 5, { rot, solid: false });
  },
  'glasssea.oasis': (S, P) => { S.put('desert_well', P.x + 3, P.z + 5, { rot: 0 }); S.put('desert_awning', P.x + 5, P.z - 3, { rot: -0.5 }); S.put('desert_jars', P.x + 6, P.z - 1, {}); S.put('desert_tent', P.x - 6, P.z - 2, { rot: 0.6 }); },
  // ---- the King's Road ----
  'kingsroad.toll': (S, P) => { ruin(S, P, 'L'); S.put('city_house_ruin_b', P.x - 3, P.z - 3, { rot: 0 }); S.put('city_wall_low', P.x + 3, P.z + 1, { rot: 0 }); S.put('city_wall_low', P.x + 5, P.z + 1, { rot: 0 }); S.put('crypt_lever', P.x + 2, P.z, {}); S.put('keep_hanging_cage', P.x - 4, P.z + 1, {}); S.put('travel_signpost_c', P.x - 2, P.z + 3, {}); },
  'kingsroad.mile': (S, P) => { camp(S, P); S.put('travel_milestone', P.x, P.z - 3, { s: 2.6 }); for (const s of [-1, 1]) S.put('travel_milestone', P.x + s * 3, P.z - 2, { s: 1.3, rot: s * 0.3 }); S.put('travel_tent', P.x - 5, P.z, { rot: 1.2 }); S.put('city_cart', P.x + 4, P.z + 1, { rot: 0.4 }); },
  // ---- the Greywood and the Downs ----
  'greywood.lodge': (S, P) => { ruin(S, P, 'long'); S.put('keep_stable', P.x - 3, P.z - 3, { rot: 0 }); S.put('city_house_ruin_a', P.x + 3, P.z - 3, { rot: 0 }); S.put('mtn_boulders', P.x - 6, P.z + 2, {}); S.put('keep_weapon_rack', P.x - 3, P.z + 1, { rot: 0.3 }); S.put('coast_net_rack', P.x + 3, P.z + 1, { rot: -0.3 }); S.put('table', P.x, P.z + 2, {}); S.put('city_barrels', P.x + 4, P.z - 1, {}); },
  'greywood.stones': (S, P) => { camp(S, P); ring(S, P, 4, 7, (x, z, a, k) => S.put(k % 3 ? 'mtn_spire_a' : 'desert_obelisk', x, z, { rot: a, s: k % 3 ? 0.6 : 0.5 })); S.put('crypt_altar', P.x, P.z, { rot: 0.3, s: 0.7 }); },
  'barrowdowns.ring': (S, P) => { camp(S, P); ring(S, P, 4.5, 9, (x, z, a, k) => S.put(k % 4 === 3 ? 'crypt_pillar_broken' : 'mtn_spire_a', x, z, { rot: a + 1.57, s: 0.55 + (k % 3) * 0.08 })); },
  'barrowdowns.dig': (S, P) => { ruin(S, P, 'round', 'crypt_rubble_b'); S.put('city_house_ruin_c', P.x - 4, P.z - 4, { rot: 0.3 }); S.put('crypt_stair_down', P.x, P.z - 2, { rot: 0, solid: false }); S.put('crypt_collapse', P.x - 3, P.z - 1, {}); S.put('crypt_urns', P.x + 3, P.z, {}); S.put('crypt_chest_large', P.x + 2, P.z + 2, { rot: 0.5 }); S.put('crypt_bone_heap', P.x - 2, P.z + 2, {}); S.put('travel_tent', P.x + 4, P.z - 3, { rot: -0.4 }); },
  // ---- the Black Marches ----
  'marches.field': (S, P) => { camp(S, P); for (let k = 0; k < 9; k++) if (k !== 4) S.put(S.tag === 'v' && k % 3 === 0 ? 'keep_banner_red' : 'keep_banner_plain', P.x + (k % 3 - 1) * 2.5, P.z + (Math.floor(k / 3) - 1) * 2.5, { rot: -1.57 + (k % 2) * 0.3 }); },
  'marches.works': (S, P) => { ruin(S, P, 'house'); S.put('fort_gear', P.x - 2, P.z - 2, { rot: 0.3 }); S.put('keep_wall_broken', P.x + 2, P.z - 3, { rot: 0 }); S.put('city_cart', P.x + 3, P.z + 1, { rot: 1 }); S.put('keep_weapon_rack', P.x - 3, P.z + 2, {}); S.put('volc_charred_frame', P.x, P.z + 3, { rot: 0.2, s: 0.8 }); },
  // ---- the Ember Road ----
  'emberroad.halt': (S, P) => { ruin(S, P, 'cross'); S.put('volc_charred_frame', P.x, P.z - 3, { rot: 0 }); for (let k = -3; k <= 3; k += 2) S.put('fort_rail', P.x + k, P.z + 1, { rot: Math.PI / 2, solid: false }); S.put('fort_rail_end', P.x + 5, P.z + 1, { rot: -Math.PI / 2 }); S.put('fort_ore_cart', P.x - 1, P.z + 1, { rot: Math.PI / 2 }); S.put('volc_slag_heap', P.x - 4, P.z - 1, {}); },
  'emberroad.camp': (S, P) => { camp(S, P); S.put('city_cart', P.x - 3, P.z - 2, { rot: 0.4 }); S.put('travel_tent', P.x + 3, P.z - 3, { rot: -0.5 }); S.put('desert_awning', P.x, P.z - 4, { rot: 0 }); S.put('volc_smelter', P.x + 4, P.z + 2, { rot: -1 }); },
  // ---- keeps: the chapels and the cellars ----
  'saltthrone.chapel': (S, P) => { bell(S, P.x, P.z - 1, 'east', { s: 1.1 }); S.put('desert_salt_pillar_a', P.x - 2, P.z - 2, {}); S.put('desert_salt_pillar_a', P.x + 2, P.z - 2, {}); },
  'karnhold.undercroft': (S, P) => { S.put('crypt_urns', P.x + 2, P.z, {}); S.put('crypt_chest_large', P.x - 2, P.z + 1, {}); },
  'blackvigil.undercroft': (S, P) => { S.put('coast_crab_pots', P.x + 2, P.z, {}); S.put('city_barrels', P.x - 2, P.z, {}); },
  'seat.cells': (S, P) => { for (const d of [-2, 2]) S.put('crypt_chest_large', P.x + d, P.z - 1, { rot: 0 }); S.put('keep_shelf', P.x, P.z - 2, { rot: 0 }); },
  'redcourt.chapel': (S, P) => { for (const d of [-2, 2]) S.put('keep_curtain', P.x + d, P.z - 1, { rot: 0, solid: false }); S.put('crypt_statue_mourner', P.x, P.z - 2, { rot: 0 }); },
  'redcourt.cells': (S, P) => { for (const d of [-2, 0, 2]) S.put('keep_bench', P.x + d, P.z, { rot: 0 }); },
  // ---- the deep places ----
  'deeps.nest': (S, P) => { S.put('cave_bone_nest', P.x, P.z, { solid: false }); S.put('cave_web_b', P.x - 2, P.z - 2, { solid: false }); S.put('crypt_bone_pile', P.x + 2, P.z + 1, { solid: false }); },
  'warrens.market': (S, P) => { S.put('desert_awning', P.x - 2, P.z - 2, { rot: 0.3 }); S.put('city_stall', P.x + 2, P.z - 2, { rot: -0.3 }); S.put('desert_jars', P.x, P.z + 2, {}); S.put('cave_web_a', P.x + 3, P.z + 2, { solid: false }); },
  'sporehold.garden': (S, P) => { ring(S, P, 3, 5, (x, z, a, k) => S.put(k % 2 ? 'cave_mushroom_l' : 'cave_mushroom_m', x, z, { rot: a })); },
  'redoubt.armoury': (S, P) => { for (const d of [-2, 0, 2]) S.put('keep_weapon_rack', P.x + d, P.z - 2, { rot: 0 }); },
  'underfort.armoury': (S, P) => { for (const d of [-2, 2]) S.put(S.tag === 'v' ? 'keep_banner_red' : 'keep_banner_plain', P.x + d, P.z - 2, { rot: -1.57 }); },
  'foundry.bellows': (S, P) => { S.put('fort_gear', P.x - 2, P.z - 2, { rot: 0 }); S.put('fort_gear', P.x + 2, P.z - 2, { rot: 0.4, s: 0.7 }); S.put('volc_smelter', P.x, P.z + 2, {}); },
  'foundry.casting': (S, P) => { for (let k = -2; k <= 2; k++) S.put('fort_rail', P.x + k * 2, P.z + 3, { rot: Math.PI / 2, solid: false }); S.put('fort_ore_cart', P.x + 1, P.z + 3, { rot: Math.PI / 2 }); },
  // ---- the planes ----
  'hollowstar.orrery': (S, P) => {
    // the Orrery: a lamp of the void in the middle, its rings of shards about it, the small worlds on them
    S.clear(P, 4);
    S.put('crypt_altar', P.x, P.z, { rot: 0, s: 0.8 });
    S.w.kit.push({ k: 'plane_void_crystal', x: P.x, z: P.z, y: 0.9, s: 0.8, solid: false });
    for (const [rr, s] of [[0, 1.1], [0, 1.9], [0, 2.7]]) S.w.kit.push({ k: 'plane_shard_ring', x: P.x + rr, z: P.z, s, rot: s * 2, solid: false });
    ring(S, P, 3.5, 5, (x, z, a) => S.w.kit.push({ k: 'cave_crystal_amethyst_b', x, z, y: 1 + Math.sin(a * 3) * 0.5, s: 0.5, solid: false }));
    S.light(P.x, P.z, 2, 0xb8a0ff, 9, 1.2);
  },
  'stillwater.jetty': (S, P) => { S.put('coast_jetty', P.x, P.z + 2, { rot: 0, solid: false }); S.put('coast_piles', P.x - 1, P.z + 4, {}); },
  'stillwater.lanterns': (S, P) => { ring(S, P, 3, 6, (x, z) => S.put('city_lamp', x, z, { soft: true })); },
  'longwinter.column': (S, P) => { S.put('fort_pillar_colossal', P.x, P.z, { s: 0.9 }); ring(S, P, 2.5, 4, (x, z, a) => S.put('mtn_snow_drift_b', x, z, { rot: a, solid: false })); },
  'mourningrift.cloister': (S, P) => { ring(S, P, 3.5, 6, (x, z, a, k) => S.put(k % 2 ? 'crypt_pillar_round' : 'plane_pillar_floating', x, z, { rot: a })); },
  'threshold.queue': (S, P) => { for (let k = -3; k <= 3; k += 2) S.put('keep_bench', P.x + k, P.z + 1, { rot: 0 }); },
  'ashenplane.stacks': (S, P) => { for (let k = 0; k < 4; k++) S.put('keep_shelf', P.x - 3 + k * 2, P.z - 1, { rot: 0, soft: true }); S.put('volc_ash_drift', P.x, P.z + 2, { solid: false }); },
};

// ---------------------------------------------------------------- the arenas ----
// One for each boss, by zone. A: the arena's middle (where the boss stands), r its reach. The generator's ring of
// pillars and braziers comes down where the arena has its own; the middle is kept clear for the fight.
const strip = (S, A, R = (A.r || 7) + 2.5) => S.clear(A, R, ['pillar', 'obelisk', 'brazier', 'stalagmite', 'crystal', 'shroom', 'statue']);
const fires = (S, A, R, n, k = 'brazier') => ring(S, A, R, n, (x, z) => { if (S.put(k, x, z, { big: 1 })) S.light(x, z, 1.4, S.w.look?.fire || 0xff9a4a, 8); });
const ARENAS = {
  // the Eyrie: a crag of rock and the nest on it
  frostgate: (S, A) => { strip(S, A); ring(S, A, 8.2, 9, (x, z, a, k) => S.put(k % 3 ? 'mtn_cliff_snow' : 'mtn_spire_b', x, z, { rot: a + 1.57, s: 0.9 + (k % 2) * 0.3 })); S.put('mtn_eagle_nest', A.x, A.z - 3.5, { rot: 0, s: 1.4 }); S.put('crypt_bone_pile', A.x + 2, A.z - 2, { solid: false }); S.put('crypt_bone_pile', A.x - 3, A.z + 1, { solid: false }); },
  // the Roost: a bare ledge, bones in heaps, spires
  skyreach: (S, A) => { strip(S, A); ring(S, A, 8.5, 7, (x, z, a) => S.put('mtn_spire_b', x, z, { rot: a, s: 1.1 })); S.put('cave_bone_nest', A.x, A.z - 3, { s: 1.6, solid: false }); S.put('crypt_bone_heap', A.x + 4, A.z - 2, {}); },
  // the Wind Fort: a broken curtain round a yard, its tower stub
  highmarch: (S, A) => { strip(S, A); ring(S, A, 8, 10, (x, z, a, k) => { if (k % 5 !== 4) S.put('keep_wall_broken', x, z, { rot: a + 1.57, sy: 0.6 + (k % 3) * 0.2 }); }); S.put('mtn_watchtower_ruin', A.x - 5, A.z - 5, { s: 1.3 }); fires(S, A, 6, 3); },
  // the Fire's Heart: the island in the fire, basalt round it, the Bell of the West in its frame
  caldera: (S, A) => { strip(S, A); ring(S, A, 8, 8, (x, z, a) => S.put('volc_basalt_columns_b', x, z, { rot: a })); bell(S, A.x, A.z - 4, 'west', { s: 1.3 }); },
  // the Heir's Court: the feet of a fallen king, columns, the half-sunk seat
  glasssea: (S, A) => { strip(S, A); S.put('desert_statue_feet', A.x, A.z - 5, { rot: 0, s: 1.2 }); ring(S, A, 7.5, 8, (x, z, a, k) => S.put(k % 2 ? 'desert_column_standing' : 'desert_column_broken', x, z, { rot: a })); S.put('keep_throne_dais', A.x, A.z - 2.5, { rot: 0, s: 0.8, y: -0.5 }); },
  // the Bell Strand: a tidal flat, the drowned belfry with the Bell of the South in it
  tidewrack: (S, A) => {
    strip(S, A);
    const { w, I } = S;
    for (const [x, z] of S.near(A, 0, 9.5, (x, z) => w.inMap(x, z) && !w.wall?.[I(x, z)] && w.type[I(x, z)] !== T.WATER)) w.type[I(x, z)] = (x * 3 + z) % 5 ? T.FEN : T.DIRT;
    const b = S.put('coast_belfry_drowned', A.x, A.z - 4, { rot: 0, s: 1.1, own: 1 }) || S.put('coast_belfry_drowned', A.x, A.z - 4, { rot: 0, s: 1.1, own: 1, solid: false, any: true });
    if (S.tag === 't') S.w.kit.push({ k: 'plane_great_bell', x: b.x, z: b.z, rot: 0, s: 1.0, y: 1.8, bell: 'south', solid: false });
    S.light(b.x, b.z, 3, 0xd8e8ff, 9, 1);
    ring(S, A, 8, 8, (x, z, a, k) => S.put(k % 2 ? 'coast_piles' : 'coast_reeds_b', x, z, { rot: a, solid: false }));
    S.put('coast_boat_wreck', A.x + 6, A.z + 3, { rot: 1 });
  },
  // the Breaking Yard: the rails across it, the carts, the slag
  emberroad: (S, A) => { strip(S, A); for (const dz of [-3, 3]) for (let k = -4; k <= 4; k += 2) S.put('fort_rail', A.x + k, A.z + dz, { rot: Math.PI / 2, solid: false }); for (const dz of [-3, 3]) { S.put('fort_rail_end', A.x - 6, A.z + dz, { rot: Math.PI / 2 }); S.put('fort_ore_cart', A.x + 5, A.z + dz, { rot: Math.PI / 2 }); } S.put('volc_slag_heap', A.x - 6, A.z, {}); S.put('volc_smelter', A.x + 7, A.z - 1, { rot: -1.57 }); fires(S, A, 7.5, 4, 'brazier'); },
  // Kingsbridge: the fight is on the bridge, the river either side
  kingsroad: (S, A) => {
    // the river across the arena and the old bridge over it: the fight is on the deck and its two ends
    strip(S, A);
    const { w, I } = S;
    for (const [x, z] of S.near(A, 0, 11.5, (x, z) => w.inMap(x, z) && Math.abs(x - A.x) <= 6)) {
      const i = I(x, z), dz = Math.abs(z - A.z), dx = Math.abs(x - A.x);
      if (w.wall?.[i] || w.type[i] === T.VOID) continue;
      if (dz <= 2) { if (!w.block[i]) w.type[i] = T.PLANK; continue; }
      if (dx <= 3 && !S.keep[i] && !w.packs.some((p) => p.members.some((m) => Math.abs(m.x - x) <= 1 && Math.abs(m.z - z) <= 1))) { w.type[i] = T.WATER; w.block[i] = 1; w.h[i] = Math.min(w.h[i], w.h[I(A.x, A.z)]); }
    }
    for (let k = -1; k <= 1; k++) w.kit.push({ k: 'city_bridge', x: A.x + k * 4.33, z: A.z, rot: Math.PI / 2, sx: 2.3, sz: 1.06, y: 0.02, solid: false, bridge: true });
    for (const s of [-1, 1]) for (const dx of [-6, 6]) S.put('city_lamp', A.x + dx, A.z + s * 2.7, { solid: false, any: true });
  },
  // the White Glade: pale stones and dead trees round a bare floor
  greywood: (S, A) => { strip(S, A); ring(S, A, 7.8, 8, (x, z, a, k) => S.put(k % 2 ? 'mtn_pine_snag' : 'crypt_statue_mourner', x, z, { rot: a + Math.PI })); },
  // the Great Mound: the barrow's top, ringed by stones, its door
  barrowdowns: (S, A) => {
    // (the mound itself: its top a step and a half above the downs, its sides a half-step at a time)
    strip(S, A);
    { const { w, I } = S, h0 = w.h[I(A.x, A.z)];
      for (const [x, z, d] of S.near(A, 0, 9.5, (x, z) => w.inMap(x, z) && !w.wall?.[I(x, z)] && w.type[I(x, z)] !== T.WATER && Math.abs(w.h[I(x, z)] - h0) <= 1)) w.h[I(x, z)] = h0 + (d <= 6.5 ? 3 : d <= 8 ? 2 : 1); }
    ring(S, A, 8.3, 12, (x, z, a, k) => S.put('mtn_spire_a', x, z, { rot: a, s: 0.6 + (k % 3) * 0.1 }));
    S.put('crypt_sarcophagus_b', A.x, A.z - 4, { rot: 0, s: 1.3 }); S.put('crypt_stair_down', A.x + 6, A.z - 4, { rot: -0.8, solid: false });
    fires(S, A, 5.5, 3, 'brazier');
  },
  // the Green Hollow: a lair in the rot, bones, a broken siege engine
  marches: (S, A) => { strip(S, A); S.put('cave_bone_nest', A.x, A.z - 3, { s: 1.5, solid: false }); ring(S, A, 8, 7, (x, z, a, k) => S.put(k % 2 ? 'volc_charred_frame' : 'mtn_pine_snag', x, z, { rot: a, s: 0.7 })); S.put('fort_gear', A.x - 6, A.z - 3, { rot: 0.7 }); },
  // ---- caves ----
  deeps: (S, A) => { strip(S, A); S.put('crypt_collapse', A.x, A.z - 4, { s: 1.4 }); ring(S, A, 7, 7, (x, z, a) => S.put(S.pick(['cave_boulders_a', 'cave_boulders_b', 'cave_boulders_c']), x, z, { rot: a, solid: false })); S.put('cave_bone_nest', A.x + 3, A.z - 2, { solid: false }); },
  warrens: (S, A) => { strip(S, A); S.put('cave_bone_nest', A.x, A.z - 3, { s: 1.6, solid: false }); for (let k = 0; k < 6; k++) S.put(S.pick(['desert_jars', 'city_crates', 'city_barrels', 'crypt_urns']), A.x - 5 + k * 2, A.z - 5 + (k % 2), {}); ring(S, A, 7, 6, (x, z, a) => S.put('cave_web_a', x, z, { rot: a, solid: false })); },
  sporehold: (S, A) => { strip(S, A); ring(S, A, 7, 8, (x, z, a, k) => S.put(k % 2 ? 'cave_mushroom_l' : 'cave_mushroom_m', x, z, { rot: a, s: 1.2 })); S.put('cave_pool_rim', A.x, A.z - 3, { s: 1.5, solid: false }); },
  // ---- dungeons ----
  asur: (S, A) => { S.put('desert_statue_feet', A.x, A.z - 5, { rot: 0 }); for (const s of [-1, 1]) { S.put('desert_column_standing', A.x + s * 4, A.z - 2, {}); S.put('desert_jars', A.x + s * 5, A.z + 2, {}); } },
  vaults: (S, A) => { for (const s of [-1, 1]) { S.put('crypt_chest_large', A.x + s * 3, A.z - 3, { rot: 0 }); S.put('crypt_lever', A.x + s * 5, A.z - 1, {}); } S.put('crypt_grate', A.x, A.z, { solid: false }); },
  carrowsewers: (S, A) => { S.put('city_sewer_grate', A.x, A.z + 1, { solid: false }); for (const s of [-1, 1]) S.put('city_barrels', A.x + s * 4, A.z - 2, {}); },
  playhouse: (S, A) => { for (const s of [-1, 1]) { S.put('city_lamp', A.x + s * 6, A.z + 2, { soft: true }); S.put('crypt_statue_mourner', A.x + s * 3, A.z - 2, { rot: 0 }); } S.put('keep_banner_plain', A.x, A.z - 3, { rot: -1.57 }); },
  kingsbarrow: (S, A) => { S.put('crypt_sarcophagus_b', A.x, A.z, { rot: 0, s: 1.4 }); ring(S, A, 5, 6, (x, z, a) => S.put('crypt_urns', x, z, { rot: a })); S.put('crypt_bone_heap', A.x + 4, A.z - 4, {}); },
  lastdoor: (S, A) => { S.put('keep_great_door', A.x, A.z - 4, { rot: 0, s: 2 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) S.put('crypt_statue_mourner', A.x + s * 4, A.z + k * 3 - 2, { rot: -s * 1.57 }); S.put('keep_hanging_cage', A.x + 5, A.z - 4, {}); },
  // ---- fortresses ----
  redoubt: (S, A) => { S.put('keep_long_table', A.x, A.z - 1, { rot: 0 }); for (const s of [-1, 1]) { S.put('keep_weapon_rack', A.x + s * 5, A.z - 3, {}); S.put('fort_statue_warrior', A.x + s * 4, A.z - 4, { rot: 0 }); } },
  // the Crucible: the great pot over the fire, the channels running from it
  foundry: (S, A) => {
    S.put('fort_crucible', A.x, A.z - 4, { rot: 0, s: 2.4 }); S.light(A.x, A.z - 4, 2.5, 0xff6a20, 10, 1.4);
    for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) S.put('fort_lava_channel', A.x + s * (2 + k * 2), A.z - 3, { rot: 0, solid: false }); S.put('fort_gear', A.x + s * 6, A.z - 5, { rot: 0 }); }
  },
  underfort: (S, A) => { S.put('keep_throne_dais', A.x, A.z - 4, { rot: 0 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) S.put(S.tag === 'v' ? 'keep_banner_red' : 'keep_banner_plain', A.x + s * 4, A.z - 3 + k * 3, { rot: -1.57 * s }); for (const s of [-1, 1]) S.put('fort_pillar_colossal', A.x + s * 6, A.z - 5, {}); },
  // ---- keeps ----
  karnhold: (S, A) => { for (const s of [-1, 1]) S.put('keep_hanging_cage', A.x + s * 6, A.z - 3, {}); S.put('keep_banner_plain', A.x - 7, A.z, { rot: 1.57 }); },
  saltthrone: (S, A) => { for (const s of [-1, 1]) { S.put('desert_salt_pillar_b', A.x + s * 5, A.z - 2, {}); S.put('keep_banner_pale', A.x + s * 7, A.z - 4, { rot: -1.57 * s }); } },
  blackvigil: (S, A) => { for (const s of [-1, 1]) S.put('keep_shelf', A.x + s * 6, A.z - 4, { rot: 0 }); S.put('coast_net_rack', A.x - 5, A.z + 2, {}); },
  redcourt: (S, A) => { for (const s of [-1, 1]) { for (let k = 0; k < 3; k++) S.put('keep_bench', A.x + s * 4, A.z + k * 2, { rot: -s * 1.57 }); S.put('keep_curtain', A.x + s * 6, A.z - 3, { rot: 0, solid: false }); S.put('keep_banner_red', A.x + s * 7, A.z - 1, { rot: -1.57 * s }); } },
  seat: (S, A) => { for (const s of [-1, 1]) { S.put('fort_pillar_colossal', A.x + s * 6, A.z - 2, {}); S.put('keep_banner_red', A.x + s * 4, A.z - 4, { rot: -1.57 * s }); S.put('crypt_chest_large', A.x + s * 3, A.z - 5, { rot: 0 }); } },
  carrow: (S, A) => { for (const s of [-1, 1]) S.put('city_statue_plinth', A.x + s * 5, A.z + 2, {}); },
  // ---- the planes ----
  threshold: (S, A) => { strip(S, A); S.put('plane_cathedral_arch', A.x, A.z - 5, { rot: 0, s: 0.9 }); S.put('plane_stair_broken', A.x + 5, A.z - 3, { rot: -0.5 }); S.put('plane_stair_broken', A.x - 5, A.z - 3, { rot: 0.5 }); },
  // the Mourning Rift: the cathedral, fallen open to the void: its nave of arches, the rose window at the end,
  // pillars where the vault came down, and the black water at its heart
  mourningrift: (S, A) => {
    strip(S, A);
    const R = (A.r || 7) + 2;
    S.put('plane_rose_gable', A.x, A.z - R - 1, { rot: 0, solid: false, any: true });
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) S.put('plane_cathedral_arch', A.x + s * (R + 0.5), A.z - R + 3 + k * 5.4, { rot: s * Math.PI / 2, s: 0.95, solid: false, any: true, own: s > 0 ? 1 : 0 });
    S.put('plane_mirror_pool', A.x, A.z + 1, { s: 1.4, solid: false });
    for (let k = 0; k < 5; k++) S.w.kit.push({ k: 'plane_pillar_floating', x: A.x + (k - 2) * 3.2, z: A.z - R + 2 + (k % 2) * 3, rot: k, y: 2 + k % 3, solid: false });
  },
  ashenplane: (S, A) => { strip(S, A); S.put('volc_charred_frame', A.x, A.z - 4, { rot: 0, s: 1.2 }); S.put('volc_lava_pool', A.x, A.z, { solid: false }); ring(S, A, 7.5, 6, (x, z, a) => S.put('volc_basalt_columns_a', x, z, { rot: a })); },
  stillwater: (S, A) => { strip(S, A); S.put('plane_mirror_pool', A.x, A.z, { s: 2.2, solid: false }); ring(S, A, 7, 8, (x, z, a) => S.put('coast_piles', x, z, { rot: a })); },
  hollowstar: (S, A) => { strip(S, A); ring(S, A, 6.5, 6, (x, z, a) => S.put('plane_void_crystal', x, z, { rot: a })); S.w.kit.push({ k: 'plane_shard_ring', x: A.x, z: A.z, s: 1.6, solid: false }); },
  longwinter: (S, A) => { strip(S, A); ring(S, A, 7.5, 8, (x, z, a, k) => S.put(k % 2 ? 'cave_crystal_ice_a' : 'mtn_spire_a', x, z, { rot: a })); ring(S, A, 4, 5, (x, z, a) => S.put('mtn_snow_drift_a', x, z, { rot: a, solid: false })); },
  longdark: (S, A) => { ring(S, A, 6, 5, (x, z, a) => S.put('crypt_pillar_broken', x, z, { rot: a })); S.put('crypt_bone_heap', A.x, A.z - 4, {}); },
};

// ---------------------------------------------------------------- the Hollow ----
// The Last Toll's four frames by the inn: empty until the Bells come down, each brought Bell standing by its frame
// till they are hung together, and hung once they are (st.flags.bells).
function hollow(w) {
  const inn = w.buildings?.find((b) => b.id === 'inn');
  if (!inn) return;
  // (in a row along the lane before its door, four tiles apart, clear of the door itself and of where anyone stands)
  const I = w.I, f = inn.front, spots = [];
  const clear = (x, z) => w.inMap(x, z) && !w.block[I(x, z)] && !w.road[I(x, z)];
  const folk = (x, z) => w.stand && [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => w.stand.has(I(x + a, z + b))));
  const c = [];
  for (const dz of [2, 3]) for (let dx = -16; dx <= 16; dx++) {
    const x = f.x + dx, z = f.z + dz;
    if (Math.abs(dx) < 3 || !clear(x, z) || [-1, 1].some((a) => w.road[I(x + a, z)]) || folk(x, z)) continue;
    c.push([x, z, Math.abs(dx) + dz * 0.1]);
  }
  c.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of c) if (spots.length < 4 && !spots.some(([a, b]) => Math.abs(a - x) < 4 && Math.abs(b - z) < 3)) spots.push([x, z]);
  spots.sort((a, b) => a[0] - b[0]);
  ['north', 'east', 'south', 'west'].forEach((d, k) => {
    const s = spots[k]; if (!s) return;
    const [x, z] = s;
    w.kit.push({ k: 'plane_bell_frame', x, z, rot: 0, s: 0.85, solid: true }); w.block[I(x, z)] = 1;
    w.kit.push({ k: 'plane_great_bell', x, z, rot: 0, s: 0.85, y: 0.85 * 1.55, hung: d, solid: false });
    w.kit.push({ k: 'plane_great_bell', x: x + 1.2, z: z + 0.5, rot: 0.4, s: 0.7, brought: d, solid: false });
  });
}
