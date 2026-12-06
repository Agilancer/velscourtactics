// Which piece of the prop kit (assets/props/kit, catalog.json) a thing in a zone is drawn as: by what the thing is
// (world/gen.js `kit`), where it stands (the zone's kind and its family of looks) and what the thing itself asks for
// (big, broken, shut, its height). Kept apart from world/structures.js, which draws them, so tools/check.mjs can ask
// the same questions in node and fail when a piece of the kit stands nowhere in the world.
//
// A thing whose `k` is itself a catalog key (`coast_jetty`, `plane_great_bell`) is that piece as it is.
// Options: fit (scale to the thing's own `h`), max (no taller than), s (scale), sy (height scale), spin (turned by
// where it stands), rot (turned by), own (one mesh that goes see-through when someone stands behind it), y (lift).

export const PREFIX = /^(keep|crypt|fort|cave|mtn|desert|coast|volc|city|plane|travel)_/;

/** The zone's family of looks: ice, sand, fire, plane or stone. */
export function familyOf(w) {
  const b = w.zone.biome, k = w.zone.kind;
  if (/ice|winter|alpine|peak|cold/.test(b)) return 'ice';
  if (/dunes|salt|sandcrypt|warren/.test(b)) return 'sand';
  if (k === 'fortress' || /forge|caldera|volcanic|ashen|blasted/.test(b)) return 'fire';
  if (k === 'plane' || w.look?.plane) return 'plane';
  return 'stone';
}
const UNDER = new Set(['dungeon', 'fortress', 'cave', 'delve']);
const OPEN = new Set(['land', 'mountain', 'desert', 'hollow']);
/** Where a thing stands, in a word: 'under' (dungeons, fortresses, caves), 'built' (keeps, the city), 'open', 'plane'. */
export function placeOf(w) { const k = w.zone.kind; return UNDER.has(k) ? 'under' : k === 'plane' ? 'plane' : OPEN.has(k) ? 'open' : 'built'; }
const alt = (p, list) => list[(Math.abs(Math.round(p.x) * 7 + Math.round(p.z) * 13)) % list.length];

const KIT = {
  pillar: (p, w, f, at) => (p.broken ? [alt(p, f === 'sand' ? ['desert_column_broken', 'desert_column_buried'] : at === 'plane' ? ['plane_pillar_floating', 'crypt_pillar_broken'] : ['crypt_pillar_broken']), { h: 0, spin: 1 }]
    : f === 'fire' ? [p.big ? 'fort_pillar_colossal' : 'fort_pillar_square', { fit: 1 }] : f === 'sand' ? ['desert_column_standing', { fit: 1 }]
      : at === 'plane' ? [w.zone.biome === 'rift' || w.look?.nave ? 'plane_pillar_floating' : 'plane_thorn_pillar', { fit: 1 }] : f === 'ice' && at === 'open' ? ['mtn_spire_a', { fit: 1 }]
        : [p.slim ? 'crypt_pillar_square' : 'crypt_pillar_round', { fit: 1 }]),
  obelisk: (p, w, f) => (f === 'sand' ? ['desert_obelisk', { fit: 1 }] : f === 'ice' ? ['mtn_cairn', { s: 1.4 }] : f === 'plane' ? ['plane_void_crystal', { fit: 1 }] : ['travel_milestone', { s: 1.6 }]),
  statue: (p, w, f, at) => (w.zone.kind === 'city' ? ['city_statue_plinth', { max: 2.6 }] : f === 'fire' || w.zone.kind === 'keep' ? ['fort_statue_warrior', { max: 2.8 }]
    : f === 'sand' && p.big ? ['desert_statue_feet', {}] : f === 'ice' && at === 'open' ? ['mtn_shrine', { s: 1.3 }] : ['crypt_statue_mourner', { max: 2.6 }]),
  brazier: (p, w, f) => [p.big || f === 'fire' ? 'fort_brazier_great' : 'keep_brazier', { max: p.big ? 1.8 : 1.3 }],
  // (a torch by a wall is a sconce on it; out of doors a staked torch; in a crypt a candle stand)
  torch: (p, w, f, at) => (p.wall ? ['keep_sconce', {}] : at === 'under' && f !== 'fire' ? ['crypt_candle_stand', { max: 1.6 }] : ['travel_torch', {}]),
  lamp: (p, w, f, at) => (w.zone.kind === 'city' ? ['city_lamp', { max: 2.9 }] : at === 'plane' ? ['plane_void_crystal', { max: 2.6 }] : p.wall ? ['keep_sconce', { s: 1.2 }] : f === 'fire' ? ['fort_brazier_great', { max: 2 }] : ['travel_torch', { s: 1.3 }]),
  campfire: () => ['travel_campfire', {}],
  sconce: () => ['keep_sconce', {}],
  crystal: (p, w, f) => [alt(p, f === 'ice' ? ['cave_crystal_ice_a', 'cave_crystal_ice_b'] : f === 'sand' ? ['cave_crystal_amber_a', 'cave_crystal_amber_b'] : w.zone.kind === 'plane' ? ['plane_void_crystal', 'cave_crystal_amethyst_b'] : ['cave_crystal_amethyst_a', 'cave_crystal_amethyst_b']), { s: p.big ? 1.6 : 1.2, spin: 1 }],
  shroom: (p) => [p.small ? 'cave_mushroom_s' : alt(p, ['cave_mushroom_m', 'cave_mushroom_l', 'cave_mushroom_m']), { spin: 1, s: p.big ? 1.3 : 1 }],
  stalagmite: (p) => [alt(p, ['cave_stalagmite_a', 'cave_stalagmite_b', 'cave_stalagmite_c']), { spin: 1, fit: 0.9 }],
  rubble: (p) => [p.big ? 'crypt_collapse' : alt(p, ['crypt_rubble_a', 'crypt_rubble_b', 'crypt_rubble_a']), { spin: 1 }],
  bones: (p, w, f) => [p.big ? 'crypt_bone_heap' : f === 'sand' && p.open ? 'desert_ribs' : 'crypt_bone_pile', { spin: 1 }],
  tent: (p, w, f) => (f === 'sand' ? ['desert_tent', {}] : ['travel_tent', {}]),
  crate: (p, w) => [w.look?.coast ? 'coast_crab_pots' : 'city_crates', { max: 1.1 }],
  barrel: (p, w, f) => [f === 'sand' ? 'desert_jars' : 'city_barrels', { max: 1.1 }],
  rack: () => ['keep_weapon_rack', { max: 1.8 }],
  sarcophagus: (p) => [alt(p, ['crypt_sarcophagus_a', 'crypt_sarcophagus_a', 'crypt_sarcophagus_open']), {}],
  sarcophagus_great: () => ['crypt_sarcophagus_b', { s: 1.35 }],
  altar: () => ['crypt_altar', {}], throne: () => ['keep_throne_dais', {}], table: () => ['keep_long_table', { s: 0.6 }],
  bench: () => ['keep_bench', {}], curtain: () => ['keep_curtain', {}], shelf: () => ['keep_shelf', {}],
  banner: (p, w) => [w.zone.tag === 'v' ? 'keep_banner_red' : w.zone.tag === 't' ? 'keep_banner_pale' : 'keep_banner_plain', { rot: -Math.PI / 2 }],
  forge: () => ['fort_forge', { max: 2.8 }], anvil: () => ['fort_anvil', {}],
  well: (p, w, f) => [f === 'sand' ? 'desert_well' : 'keep_well', {}], fountain: () => ['city_fountain', {}], stall: (p, w, f) => [f === 'sand' ? 'desert_awning' : 'city_stall', {}],
  warp: () => ['plane_shard_ring', { s: 0.6 }],
  post: (p, w, f, at) => (at === 'under' || f === 'fire' ? ['fort_rail_end', {}] : ['coast_piles', { s: 0.8 }]),
  // the doorways: an arch through the wall underground and in a house, the great door in a keep's hall, the
  // gatehouse over a keep's or the city's gate, the iron gate in a fortress
  door: (p, w, f, at) => (at === 'built' && p.big && !p.shut ? ['keep_great_door', { sx: 1.45 }] : at === 'under' && f === 'fire' && p.big ? ['fort_colonnade', { s: 0.82 }] : ['crypt_arch', { sx: p.big ? 2.3 : 1.35, sy: 1.15 }]),
  portcullis: (p, w, f, at) => (at === 'under' || f === 'fire' && at !== 'built' ? ['fort_gate_iron', { s: 0.95 }] : ['keep_gatehouse', { s: 1.55 }]),
  drawbridge: () => ['keep_drawbridge', { s: 1.45 }],
  stair: (p, w, f, at) => [at === 'under' ? (f === 'fire' ? 'fort_stair_flight' : 'crypt_stair_up') : 'keep_stair', {}],
  lever: () => ['crypt_lever', {}], chains: () => ['crypt_chains', {}], grate: (p, w) => [w.zone.kind === 'city' ? 'city_sewer_grate' : 'crypt_grate', {}],
  urn: (p) => [alt(p, ['crypt_urn_a', 'crypt_urn_b', 'crypt_urns']), { spin: 1 }],
  web: (p) => [p.corner ? 'cave_web_b' : 'cave_web_a', {}],
  cage: () => ['keep_hanging_cage', {}], gibbet: () => ['city_gibbet', {}], cart: (p, w, f, at) => [at === 'under' ? 'fort_ore_cart' : 'city_cart', {}],
  chest_large: () => ['crypt_chest_large', {}],
  signpost: () => ['travel_signpost_a', {}], exit_road: (p) => [alt(p, ['travel_signpost_b', 'travel_signpost_c', 'travel_signpost_a']), {}],
  exit_cave: (p, w) => [w.zone.kind === 'cave' ? 'cave_mouth' : 'travel_cave_mouth', { own: 1 }],
  exit_stair: (p, w, f, at) => [at === 'under' && f !== 'fire' ? 'crypt_stair_down' : 'travel_stair_portal', { own: 1 }],
  exit_gate: (p, w, f) => [f === 'ice' && w.zone.kind === 'mountain' ? 'mtn_pass_gate' : 'travel_zone_gate', { own: 1, s: 0.9 }],
  exit_portal: () => ['plane_portal_arch', { own: 1 }],
  waystone: () => ['travel_waystone', { own: 1, s: 1.1 }],
};

/** [catalog key, options] for a thing, or null when it is not drawn (or not a piece of the kit). */
export function kitPick(p, w, fam = familyOf(w), at = placeOf(w)) {
  if (p.hide) return null;
  const f = KIT[p.k];
  if (f) return f(p, w, fam, at);
  if (PREFIX.test(p.k)) return [p.k, {}];
  return null;
}

/** The pieces the walls of a zone are built from (world/structures.js lays them by the zone's walls, not as things). */
export function wallKeys(w) {
  const fam = familyOf(w), at = placeOf(w), keys = new Set(), has = new Set();
  if (w.wall) for (let i = 0; i < w.wall.length; i++) if (w.wall[i]) has.add(w.wall[i]);
  const keep = w.zone.kind === 'keep' || w.zone.kind === 'city';
  if (has.has(1) && at === 'under' && w.zone.kind !== 'cave') {
    if (fam === 'fire') keys.add('fort_wall').add('fort_colonnade').add('fort_gear');
    else keys.add('crypt_wall_long').add('crypt_wall_block').add('crypt_niche_wall').add('crypt_ossuary_wall').add('crypt_door_wood').add('crypt_door_iron').add('crypt_door_barred').add('crypt_chains');
  }
  if (keep || has.has(3) || has.has(4)) keys.add('keep_wall_straight').add('keep_wall_corner').add('keep_wall_crenel').add('keep_wall_arrowslit').add('keep_wall_end').add('keep_buttress');
  if (has.has(4)) keys.add('keep_tower_round').add('keep_tower_square').add('keep_tower_roof').add('keep_tower_roof_square');
  if (has.has(5)) keys.add('city_house_front_a').add('city_house_front_b').add('city_house_front_c').add('city_house_ruin_a').add('city_house_ruin_b').add('city_house_ruin_c').add('plane_rose_gable').add('keep_wall_broken');
  if (has.has(2)) keys.add('cave_stalactite_a').add('cave_stalactite_b');
  return [...keys];
}
