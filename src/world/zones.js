// The zones: every place in the world as data. A zone is one generated map (world/gen.js makes it from its entry
// here) with its own ground and light (world/looks.js), its dead, a boss at its far end, a waystone, and ways on to
// other zones. The first map (world/map.js) is zone `hollow`, and stays as it was; each of its four road ends leads
// on down a chain of four zones, the under-road by its hill to the Middle Kingdoms, the door in the hill to the planes.
//
// A zone: { id, name, sub, act, kind, biome (a look: looks.js), level [lo, hi], size [w, d], foes [kind ids], elite,
// boss { kind, name? }, exits [{ to, side, via }], after [zone ids whose boss must be down first], gate (a story
// flag that opens it whatever else), tag ('v' or 't', never both), pois [{ id, name, at }], chests, packs, rest }.
// Ids are fixed: quests, saves and the other data key off them.
import { KIND, ZOMBIES } from '../data/enemies.js';
import { BOSS_LINES } from '../data/story_lore.js';

// kinds: land mountain desert cave dungeon keep fortress plane city (and `first` for the Hollow's own map)
export const ENCLOSED = new Set(['cave', 'dungeon', 'fortress']);
const Z = (id, name, sub, kind, biome, lo, hi, size, foes, elite, boss, extra = {}) => ({ id, name, sub, kind, biome, level: [lo, hi], size, foes, elite, boss, ...extra });
const P = (id, name, at) => ({ id, name, at });

// One chain: each zone leads on to the next. `sides` is [the side you come in by, the side you leave by].
const chain = (act, sides, list) => list.map((z, k) => ({ ...z, act: z.act ?? act, sides, prev: k ? list[k - 1].id : null, next: list[k + 1]?.id || null }));

const NORTH = chain(2, ['s', 'n'], [
  Z('frostgate', 'Frostgate Pass', 'The road goes up. Nothing else does', 'mountain', 'alpine', 20, 27, [132, 150], ['kobold', 'werewolf', 'harpy'], 'werewolf', { kind: 'harpy_queen' },
    { plan: { road: 'switchback' }, pois: [P('frostgate.shrine', 'The Wayside Shrine', 'camp'), P('frostgate.bridge', 'The Rope Bridge', 'bridge'), P('frostgate.eyrie', 'The Eyrie', 'arena')] }),
  Z('karnhold', 'Karn Hold', 'The garrison never left', 'keep', 'keep_cold', 27, 34, [150, 200], ['ghoul', 'bone_knight', 'plague_knight'], 'plague_knight', { kind: 'bone_knight', name: 'Castellan Orrin Karn' },
    { plan: { layout: 'hold' }, pois: [P('karnhold.gate', 'The Gatehouse', 'gate'), P('karnhold.hall', 'The Great Hall', 'arena'), P('karnhold.undercroft', 'The Undercroft', 'undercroft'), P('karnhold.chapel', 'The Garrison Chapel', 'chapel')] }),
  Z('deeps', 'The Deeps', 'Cold water, and something turning in it', 'cave', 'icecave', 34, 42, [132, 140], ['spider', 'kobold_armored', 'worm'], 'kobold_armored', { kind: 'worm', name: 'The Old Borer' },
    { plan: { layout: 'falls' }, pois: [P('deeps.falls', 'The Frozen Falls', 'pool'), P('deeps.nest', 'The Nest', 'side'), P('deeps.bore', 'The Bore', 'arena')] }),
  Z('skyreach', 'The Skyreach', 'Where the bell was carried, and by whom', 'mountain', 'peak', 42, 50, [140, 156], ['harpy', 'dragonling', 'goatman'], 'goatman', { kind: 'dragon_black' },
    { plan: { road: 'switchback', step: [5, 8], fork: true }, tag: 't', bell: 'north', pois: [P('skyreach.stair', 'The Thousand Steps', 'camp'), P('skyreach.belfry', 'The High Belfry', 'side'), P('skyreach.roost', 'The Roost', 'arena')] }),
]);
const EAST = chain(2, ['w', 'e'], [
  Z('glasssea', 'The Glass Sea', 'Sand that remembers being a city', 'desert', 'dunes', 20, 27, [150, 132], ['husk', 'slinger', 'kobold'], 'slinger', { kind: 'possessed_knight', name: 'The Dry King’s Heir' },
    { plan: { road: 'bend', fork: true }, tag: 'v', pois: [P('glasssea.oasis', 'The Last Well', 'oasis'), P('glasssea.ruin', 'The Buried Gate', 'ruin'), P('glasssea.court', 'The Heir’s Court', 'arena')] }),
  Z('warrens', 'The Warrens', 'Dug by small hands, a long time', 'cave', 'warren', 27, 34, [136, 128], ['goblin', 'kobold', 'spider'], 'kobold', { kind: 'goblin', name: 'King Under the Sand', look: 'goblin_red_armored' },
    { plan: { layout: 'burrow' }, pois: [P('warrens.market', 'The Thieves’ Market', 'side'), P('warrens.cistern', 'The Cistern', 'pool'), P('warrens.throne', 'The Heap', 'arena')] }),
  Z('asur', 'Sunken Asur', 'The sand took the streets. The cellars kept', 'dungeon', 'sandcrypt', 34, 42, [128, 144], ['mannequin', 'necromancer', 'ghoul'], 'necromancer', { kind: 'necro_lord' },
    { plan: { layout: 'street', hall: 'nave' }, pois: [P('asur.archive', 'The Archive', 'treasure'), P('asur.baths', 'The Baths', 'pool'), P('asur.sanctum', 'The Sanctum', 'arena')] }),
  // (the spec lists the king's possessed knights here, but the Bell of the East hangs in it: the bell is hers, so
  // his men stand down for the Hold's old bone knights)
  Z('saltthrone', 'The Salt Throne', 'A seat nobody was meant to take', 'keep', 'keep_salt', 42, 50, [128, 140], ['bone_knight', 'mannequin', 'evil_wizard'], 'evil_wizard', { kind: 'dragon_undead' },
    { plan: { layout: 'mesa' }, tag: 't', bell: 'east', pois: [P('saltthrone.gate', 'The Salt Gate', 'gate'), P('saltthrone.hall', 'The Throne Hall', 'arena'), P('saltthrone.cells', 'The Brine Cells', 'undercroft'), P('saltthrone.chapel', 'The Bell Loft', 'chapel')] }),
]);
const SOUTH = chain(2, ['n', 's'], [
  Z('blackvigil', 'Blackvigil Keep', 'They watched the water. It came anyway', 'keep', 'keep_fen', 20, 27, [128, 156], ['drowner', 'plague_knight', 'ghoul'], 'plague_knight', { kind: 'red_knight', name: 'Ser Aldous Vane' },
    { plan: { layout: 'island' }, pois: [P('blackvigil.gate', 'The Causeway Gate', 'gate'), P('blackvigil.hall', 'The Vigil Hall', 'arena'), P('blackvigil.undercroft', 'The Flooded Stores', 'undercroft'), P('blackvigil.chapel', 'The Watch Chapel', 'chapel')] }),
  Z('vaults', 'The Drowned Vaults', 'Everything worth keeping, under the tide', 'dungeon', 'vault', 27, 34, [136, 128], ['drowner', 'leechmother', 'crab'], 'leechmother', { kind: 'crab', name: 'The Great Shell' },
    { plan: { layout: 'vaults', hall: 'pit' }, pois: [P('vaults.strongroom', 'The Strongroom', 'treasure'), P('vaults.sluice', 'The Sluice', 'pool'), P('vaults.deep', 'The Deep Vault', 'arena')] }),
  Z('sporehold', 'Sporehold', 'It grows on what is left of them', 'cave', 'fungal', 34, 42, [128, 136], ['possessed', 'child', 'spider'], 'possessed', { kind: 'flesh_demon' },
    { plan: { layout: 'garden' }, pois: [P('sporehold.garden', 'The Pale Garden', 'side'), P('sporehold.nursery', 'The Nursery', 'pool'), P('sporehold.heart', 'The Heart', 'arena')] }),
  Z('tidewrack', 'The Tidewrack Coast', 'The sea gives back what it cannot use', 'land', 'coast', 42, 50, [150, 140], ['crab', 'harpy', 'werebat'], 'werebat', { kind: 'bone_hydra' },
    { plan: { road: 'bend', fork: true }, tag: 't', bell: 'south', pois: [P('tidewrack.wreck', 'The Wreck', 'ruin'), P('tidewrack.light', 'The Dead Light', 'camp'), P('tidewrack.strand', 'The Bell Strand', 'arena')] }),
]);
const WEST = chain(2, ['e', 'w'], [
  Z('emberroad', 'The Ember Road', 'The line went on. So did the fire', 'land', 'volcanic', 20, 27, [150, 136], ['cinder', 'slagback', 'dragonling'], 'slagback', { kind: 'ogre', name: 'Garran the Hauler' },
    { plan: { road: 'lake' }, pois: [P('emberroad.halt', 'Slag Halt', 'ruin'), P('emberroad.camp', 'The Haulers’ Camp', 'camp'), P('emberroad.yard', 'The Breaking Yard', 'arena')] }),
  Z('redoubt', 'The Redoubt', 'Built to hold. It is still holding', 'fortress', 'fort', 27, 34, [124, 148], ['plague_knight', 'armored_giant', 'ghoul'], 'armored_giant', { kind: 'armored_giant', name: 'The Gate Captain' },
    { plan: { layout: 'gallery', hall: 'hall' }, pois: [P('redoubt.muster', 'The Muster Hall', 'hall'), P('redoubt.span', 'The Long Span', 'bridge'), P('redoubt.armoury', 'The Armoury', 'wing'), P('redoubt.command', 'The Command Hall', 'arena')] }),
  Z('foundry', 'The Underforge', 'The fires were never let go out', 'fortress', 'forge', 34, 42, [136, 140], ['slagback', 'bone_knight', 'evil_wizard'], 'bone_knight', { kind: 'plague_giant', name: 'The Forgemaster' },
    { plan: { layout: 'shaft', hall: 'bridge' }, pois: [P('foundry.casting', 'The Casting Hall', 'hall'), P('foundry.span', 'The Slag Bridge', 'bridge'), P('foundry.bellows', 'The Bellows Room', 'wing'), P('foundry.crucible', 'The Crucible', 'arena')] }),
  Z('caldera', 'The Caldera', 'The mountain kept one bell warm', 'mountain', 'caldera', 42, 50, [140, 150], ['dragonling', 'goatman', 'cinder'], 'goatman', { kind: 'dragon_red' },
    { plan: { road: 'bend', fork: true }, tag: 't', bell: 'west', pois: [P('caldera.rim', 'The Rim', 'camp'), P('caldera.vents', 'The Vents', 'side'), P('caldera.heart', 'The Fire’s Heart', 'arena')] }),
]);
const MIDDLE = chain(3, ['s', 'n'], [
  Z('kingsroad', 'The King’s Road', 'Paved for an army that is still on it', 'land', 'temperate', 50, 56, [140, 156], ['ghoul', 'werewolf', 'bone_knight'], 'bone_knight', { kind: 'ogre', name: 'The Toll Taker' },
    { plan: { road: 'straight', fork: true }, gate: 'bells', pois: [P('kingsroad.toll', 'The Toll House', 'ruin'), P('kingsroad.mile', 'The Hundredth Milestone', 'camp'), P('kingsroad.bridge', 'Kingsbridge', 'arena')] }),
  Z('carrow', 'Carrowmere', 'A city with the lamps still trimmed', 'city', 'city', 56, 64, [120, 124], ['ghoul', 'child', 'mannequin'], 'mannequin', { kind: 'abyssal_mouth' },
    { pois: [P('carrow.gate', 'The Mere Gate', 'gate'), P('carrow.market', 'The Lamp Market', 'square'), P('carrow.steps', 'The Cathedral Steps', 'arena'), P('carrow.drain', 'The Great Drain', 'drain')] }),
  Z('carrowsewers', 'Under Carrowmere', 'Where the city put what it would not look at', 'dungeon', 'sewer', 60, 66, [144, 136], ['drowner', 'leechmother', 'child'], 'leechmother', { kind: 'crab', name: 'The Drain Mother' },
    { plan: { layout: 'sewer', hall: 'bridge' }, pois: [P('carrowsewers.cistern', 'The Cistern', 'pool'), P('carrowsewers.hoard', 'The Rakers’ Hoard', 'treasure'), P('carrowsewers.outfall', 'The Outfall', 'arena')] }),
  Z('playhouse', 'The Playhouse', 'The company is still in costume', 'dungeon', 'playhouse', 64, 70, [124, 132], ['mannequin', 'night_demon', 'child'], 'night_demon', { kind: 'night_demon', name: 'The Player King' },
    { plan: { layout: 'theatre', hall: 'stage' }, pois: [P('playhouse.wardrobe', 'The Wardrobe', 'treasure'), P('playhouse.green', 'The Green Room', 'pool'), P('playhouse.stage', 'The Stage', 'arena')] }),
  Z('greywood', 'The Greywood', 'Nothing here has put out a leaf since', 'land', 'deadwood', 66, 74, [150, 150], ['werewolf', 'gravehart', 'goatman'], 'goatman', { kind: 'gravehart' },
    { plan: { road: 'lake', fork: true }, pois: [P('greywood.lodge', 'The Hunting Lodge', 'ruin'), P('greywood.stones', 'The Hart Stones', 'camp'), P('greywood.glade', 'The White Glade', 'arena')] }),
  Z('barrowdowns', 'The Barrow Downs', 'Every hill here has a door', 'land', 'downs', 72, 80, [150, 150], ['ghoul', 'bone_knight', 'witch'], 'witch', { kind: 'necro_lord', name: 'The Barrow Wife' },
    { plan: { road: 'bend', fork: true }, pois: [P('barrowdowns.ring', 'The Standing Ring', 'camp'), P('barrowdowns.dig', 'The Robbers’ Dig', 'ruin'), P('barrowdowns.mound', 'The Great Mound', 'arena')] }),
  Z('kingsbarrow', 'Kingsbarrow', 'They buried the old kings facing the door', 'dungeon', 'crypt', 78, 86, [120, 152], ['bone_knight', 'necro_lord', 'ghoul'], 'necro_lord', { kind: 'bone_knight', name: 'The Barrow King', giant: 1.35 },
    { plan: { layout: 'galleries', hall: 'pit' }, pois: [P('kingsbarrow.gallery', 'The Kings’ Gallery', 'pool'), P('kingsbarrow.hoard', 'The Grave Goods', 'treasure'), P('kingsbarrow.tomb', 'The First Tomb', 'arena')] }),
  Z('highmarch', 'The High March', 'The border, when there was one', 'mountain', 'highland', 80, 88, [140, 156], ['goatman', 'harpy', 'armored_giant'], 'armored_giant', { kind: 'harpy_queen', name: 'The March Widow' },
    { plan: { road: 'switchback', step: [4, 7], fork: true }, pois: [P('highmarch.beacon', 'The Cold Beacon', 'camp'), P('highmarch.span', 'The March Span', 'bridge'), P('highmarch.fort', 'The Wind Fort', 'arena')] }),
  Z('underfort', 'The Underfort', 'His knights went under the hill and kept their watch', 'fortress', 'underfort', 86, 94, [140, 136], ['dread_knight', 'dread_lancer', 'armored_giant'], 'dread_lancer', { kind: 'dread_knight', name: 'The Knight Commander' },
    { plan: { layout: 'ring', hall: 'nave' }, tag: 'v', pois: [P('underfort.muster', 'The Hall of Oaths', 'hall'), P('underfort.span', 'The Oath Bridge', 'bridge'), P('underfort.armoury', 'The Banner Room', 'wing'), P('underfort.command', 'The Commander’s Seat', 'arena')] }),
  Z('marches', 'The Black Marches', 'What the war left, and what it left behind', 'land', 'blasted', 92, 100, [156, 156], ['dread_knight', 'possessed_knight', 'dragonling'], 'possessed_knight', { kind: 'dragon_green' },
    { plan: { road: 'straight', ground: 'desert', dunes: 2.5, flats: 0.52, fork: true }, tag: 'v', pois: [P('marches.field', 'The Field of Standards', 'camp'), P('marches.works', 'The Siege Works', 'ruin'), P('marches.lair', 'The Green Hollow', 'arena')] }),
]);
const PLANES = chain(4, ['s', 'n'], [
  Z('threshold', 'The Threshold', 'The first step is the same for everyone', 'plane', 'threshold', 100, 106, [128, 168], ['ghoul', 'child', 'witch'], 'witch', { kind: 'necro_lord', name: 'The Doorward' },
    { plan: { layout: 'stair' }, gate: 'act3', pois: [P('threshold.steps', 'The Worn Steps', 'first'), P('threshold.queue', 'The Waiting Place', 'mid'), P('threshold.arch', 'The Waiting Arch', 'arena')] }),
  Z('mourningrift', 'The Mourning Rift', 'A church with the roof gone and nothing over it', 'plane', 'rift', 106, 114, [140, 160], ['bone_knight', 'witch', 'night_demon'], 'night_demon', { kind: 'abyssal_mouth', name: 'The Choir' },
    { plan: { layout: 'nave' }, pois: [P('mourningrift.nave', 'The Broken Nave', 'first'), P('mourningrift.cloister', 'The Cloister', 'mid'), P('mourningrift.altar', 'The Black Altar', 'arena')] }),
  Z('ashenplane', 'The Ashen Plane', 'Where the ones who burned have been waiting', 'plane', 'ashen', 112, 120, [148, 144], ['cinder', 'slagback', 'dragonling'], 'dragonling', { kind: 'dragon_red', name: 'The Pyre' },
    { plan: { layout: 'archipelago' }, pois: [P('ashenplane.shore', 'The Cinder Shore', 'first'), P('ashenplane.stacks', 'The Stacks', 'mid'), P('ashenplane.pyre', 'The Pyre', 'arena')] }),
  Z('stillwater', 'The Still Water', 'It shows you who is behind you', 'plane', 'mirror', 118, 126, [152, 140], ['drowner', 'leechmother', 'werebat'], 'werebat', { kind: 'bone_hydra', name: 'The Reflection' },
    { plan: { layout: 'jetties' }, pois: [P('stillwater.jetty', 'The Jetty', 'first'), P('stillwater.lanterns', 'The Lantern Field', 'mid'), P('stillwater.eye', 'The Eye', 'arena')] }),
  Z('hollowstar', 'The Hollow Star', 'Something lived here before the dead came', 'plane', 'star', 124, 132, [148, 152], ['night_demon', 'flesh_demon', 'evil_wizard'], 'evil_wizard', { kind: 'flesh_demon', name: 'The Elder Thing', giant: 1.5 },
    { plan: { layout: 'shards' }, pois: [P('hollowstar.shard', 'The First Shard', 'first'), P('hollowstar.orrery', 'The Orrery', 'mid'), P('hollowstar.core', 'The Core', 'arena')] }),
  Z('longwinter', 'The Long Winter', 'The ones who froze are still on the road', 'plane', 'winter', 130, 138, [140, 148], ['rimewalker', 'driftling', 'gravehart'], 'gravehart', { kind: 'dragon_undead', name: 'The Last Frost' },
    { plan: { layout: 'floes' }, pois: [P('longwinter.drift', 'The Drift', 'first'), P('longwinter.column', 'The Stopped Column', 'mid'), P('longwinter.heart', 'The Heart of Winter', 'arena')] }),
  Z('redcourt', 'The Red Court', 'He kept a court for the ones who would not leave him', 'keep', 'redcourt', 136, 144, [132, 132], ['dread_knight', 'dread_lancer', 'possessed_knight'], 'dread_lancer', { kind: 'dread_knight', name: 'The Lord Chamberlain' },
    { plan: { layout: 'palace' }, tag: 'v', pois: [P('redcourt.gate', 'The Court Gate', 'gate'), P('redcourt.hall', 'The Hall of Petitions', 'arena'), P('redcourt.cells', 'The Withdrawing Rooms', 'undercroft'), P('redcourt.chapel', 'The Silent Gallery', 'chapel')] }),
  Z('lastdoor', 'The Last Door', 'Two hundred years of knocking', 'dungeon', 'lastdoor', 144, 148, [112, 156], ['dread_knight', 'night_demon', 'necro_lord'], 'necro_lord', { kind: 'possessed_knight', name: 'The Door’s Keeper' },
    { plan: { layout: 'hands', hall: 'nave' }, tag: 'v', act: 5, pois: [P('lastdoor.hall', 'The Hall of Hands', 'pool'), P('lastdoor.keys', 'The Key Room', 'treasure'), P('lastdoor.door', 'The Door', 'arena')] }),
  Z('seat', 'The Seat', 'He has not stood up since', 'keep', 'seat', 148, 150, [116, 164], ['dread_knight', 'dread_lancer', 'possessed_knight'], 'dread_knight', { kind: 'dread_knight', name: 'The King', giant: 1.4, final: true },
    { plan: { layout: 'nave' }, tag: 'v', act: 5, pois: [P('seat.gate', 'The Open Gate', 'gate'), P('seat.hall', 'The Seat', 'arena'), P('seat.cells', 'The Counting Room', 'undercroft'), P('seat.chapel', 'The Empty Chapel', 'chapel')] }),
  Z('longdark', 'The Long Dark', 'It does not end. Go as far as you like', 'delve', 'delve', 150, 200, [84, 92], ['night_demon', 'bone_knight', 'flesh_demon', 'evil_wizard', 'dread_knight', 'worm', 'goatman', 'necro_lord'], 'armored_giant', { kind: 'abyssal_mouth' },
    { act: 6, endless: true, pois: [P('longdark.stair', 'The Stair Down', 'first'), P('longdark.deep', 'The Deep', 'arena')] }),
]);

const HOLLOW = { id: 'hollow', name: 'Herrington Hollow', sub: 'Forty roofs, one well', act: 1, kind: 'first', biome: 'hollow', level: [1, 20], size: [256, 256], tag: 't',
  foes: [], elite: null, boss: null, sides: [null, null], prev: null, next: null,
  pois: [P('hollow.well', 'The Well', 'well'), P('hollow.inn', 'The Last Toll', 'inn'), P('hollow.crypt', 'The Old Crypt', 'crypt'), P('hollow.hill', 'The Hill', 'hill')] };

export const ZONES = [HOLLOW, ...NORTH, ...EAST, ...SOUTH, ...WEST, ...MIDDLE, ...PLANES];
// the story names whoever holds each zone (story_lore.js BOSS_LINES); the Long Dark's keepers keep their own
for (const z of ZONES) if (z.boss && BOSS_LINES[z.id]) z.boss.name = BOSS_LINES[z.id].name;
export const ZONE = Object.fromEntries(ZONES.map((z) => [z.id, z]));
// the chains by where they hang off the Hollow: a road end, the under-road, the door in the hill
export const CHAINS = { n: NORTH, e: EAST, s: SOUTH, w: WEST, under: MIDDLE, door: PLANES };
export const BELLS = ['skyreach', 'saltthrone', 'tidewrack', 'caldera'];
// which lord holds the road to each chain's first zone (data/enemies.js; main.js keeps who has fallen in st.kills)
const ROAD_LORD = { n: 'warden', e: 'dryking', s: 'abbess', w: 'stoker' };

// How one zone gives onto the next: a road between two open ones, else the mouth of whichever is the more shut in.
const VIA = { cave: 'cave', dungeon: 'stair', fortress: 'gate', keep: 'gate', plane: 'portal', city: 'gate', delve: 'stair' };
const SHUT = ['plane', 'delve', 'dungeon', 'cave', 'fortress', 'keep', 'city'];
const viaOf = (a, b) => { const k = SHUT.find((q) => a.kind === q || b.kind === q); return k ? VIA[k] : 'road'; };
const OPP = { n: 's', s: 'n', e: 'w', w: 'e' };
HOLLOW.exits = [];
for (const [side, list] of Object.entries(CHAINS)) {
  HOLLOW.exits.push({ to: list[0].id, side, via: side === 'under' ? 'stair' : side === 'door' ? 'portal' : 'road' });
  list.forEach((z, k) => {
    const back = k ? list[k - 1] : HOLLOW, on = list[k + 1];
    z.chain = side; z.step = k + 1;
    z.exits = [{ to: back.id, side: z.sides[0], via: k ? viaOf(z, back) : side === 'under' ? 'stair' : side === 'door' ? 'portal' : 'road', back: true }];
    if (on) z.exits.push({ to: on.id, side: z.sides[1], via: viaOf(z, on) });
    if (z.endless) z.exits.push({ to: z.id, side: z.sides[1], via: 'stair', deeper: true });
    // the simple rule for when a zone opens: the boss before it is down (the first of a road's chain: that road's lord)
    z.after = k ? [back.id] : side === 'under' ? BELLS : side === 'door' ? ['marches'] : [];
    if (!k && ROAD_LORD[side]) z.lord = ROAD_LORD[side];
  });
}
void OPP;

// ---- the four roads' levels: by the order they are taken ----
// The four chains of Act II can be walked in any order, so none of them has levels of its own: each takes the next
// stretch of 20 to 50 when the party first sets foot on it (st.chainOrder, in that order), so the first road taken is
// the gentlest and the last the hardest, and nothing on any of them is left far below the party. A road not yet begun
// shows the stretch it would take next. (The defs above keep the levels a lone road would have: tools, and check.mjs
// before any save, see those.)
export const ROADS = ['n', 'e', 's', 'w'];
export const roadLevels = (slot, step) => { const lo = 20 + Math.round((slot * 4 + step) * 28 / 15); return [lo, Math.min(50, lo + 3)]; };
export function settleLevels(st) {
  const order = (st.chainOrder ||= []);
  // (a save from before this: the roads already walked, the farthest along first)
  const walked = ROADS.filter((c) => !order.includes(c) && CHAINS[c].some((z) => st.zones?.[z.id]?.seen));
  walked.sort((a, b) => CHAINS[b].filter((z) => st.zones?.[z.id]?.boss).length - CHAINS[a].filter((z) => st.zones?.[z.id]?.boss).length);
  order.push(...walked);
  for (const c of ROADS) {
    const k = order.indexOf(c), slot = k >= 0 ? k : order.length;
    CHAINS[c].forEach((z, step) => { z.level = roadLevels(slot, step); });
  }
}
/** The party sets foot on a zone: the first of a road not yet begun takes the next stretch of levels. */
export function enterChain(st, id) {
  const z = ZONE[String(id).split('@')[0]];
  if (z && ROADS.includes(z.chain) && !(st.chainOrder ||= []).includes(z.chain)) st.chainOrder.push(z.chain);
  settleLevels(st);
}

// ---- the kinds of the dead a zone asks for ----
// The kinds another hand is still adding to ZOMBIES (the spec's list): until one is there, whoever stands in for it.
export const PENDING = {
  kobold: 'goblin', kobold_armored: 'goblin', child: 'gnawer', mannequin: 'possessed', night_demon: 'necromancer', goatman: 'werewolf', werebat: 'harpy',
  harpy_queen: 'harpy', dragonling: 'harpy', bone_knight: 'plague_knight', red_knight: 'plague_knight', dread_knight: 'plague_knight', dread_lancer: 'plague_knight',
  possessed_knight: 'plague_knight', necro_lord: 'necromancer', witch: 'necromancer', armored_giant: 'plague_giant', worm: 'leechmother', flesh_demon: 'plague_giant',
  ghoul: 'shambler', ogre: 'brute', evil_wizard: 'necromancer', abyssal_mouth: 'bone_golem', bone_hydra: 'bone_golem', gravehart: 'werewolf', crab: 'spider',
  dragon_black: 'bone_golem', dragon_green: 'bone_golem', dragon_red: 'bone_golem', dragon_undead: 'bone_golem',
};
// the king's own men: never in a zone that holds anything of the ringers
export const KINGS_MEN = ['dread_knight', 'dread_lancer', 'possessed_knight'];
const warned = new Set();
/** A kind id to its place in ZOMBIES; one not there yet gives its stand-in's, and says so once. */
export function kindOf(id) {
  if (KIND[id] != null) return KIND[id];
  const sub = PENDING[id];
  if (!warned.has(id)) { warned.add(id); console.warn(`zones: no kind '${id}' in ZOMBIES yet${sub ? `, using '${sub}'` : ''}`); }
  return KIND[sub] ?? 0;
}
export const kindKnown = (id) => KIND[id] != null || PENDING[id] != null;
void ZOMBIES;

// ---- the Long Dark: floor n of it is a zone of its own, made from its depth ----
const DELVE_KINDS = [['cave', 'icecave'], ['dungeon', 'crypt'], ['fortress', 'forge'], ['cave', 'fungal'], ['dungeon', 'vault'], ['plane', 'star'], ['fortress', 'underfort'], ['cave', 'warren'], ['dungeon', 'sewer'], ['plane', 'ashen'], ['dungeon', 'lastdoor'], ['plane', 'winter']];
const DELVE_MODS = [null, 'dark', 'crowded', 'rich', 'elite', null, 'flooded', 'dark'];
const ELDER = { 25: 'dragon_black', 35: 'dragon_green', 45: 'dragon_red', 50: 'dragon_undead' };
const NUMERAL = (n) => { let s = ''; for (const [v, r] of [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; } return s; };
export function delveFloor(depth) {
  const base = ZONE.longdark, d = Math.max(1, depth | 0), mix = (d * 2654435761) >>> 0;
  let [kind, biome] = DELVE_KINDS[mix % DELVE_KINDS.length];
  if ((mix >>> 20) % 9 === 4) [kind, biome] = ['desert', 'dunes'];        // (sand down there too: a desert floor, one in nine or so)
  const mod = DELVE_MODS[(mix >>> 8) % DELVE_MODS.length], lvl = Math.min(200, 150 + d);
  const foes = [0, 1, 2].map((k) => base.foes[(mix >>> (4 + k * 3)) % base.foes.length]).filter((v, k, a) => a.indexOf(v) === k);
  const bossFloor = d % 5 === 0;
  return { ...base, inst: 'longdark@' + d, depth: d, kind, biome, mod, name: `The Long Dark, ${d > 60 ? d : NUMERAL(d)}`, sub: ELDER[d] ? 'Something old is awake down here' : bossFloor ? 'A landing. Something keeps it' : base.sub,
    level: [Math.max(150, lvl - 1), lvl], size: [112 + (mix % 3) * 8, 120 + ((mix >>> 5) % 3) * 8], foes,
    boss: bossFloor ? { kind: ELDER[d] || base.foes[(mix >>> 16) % base.foes.length], name: ELDER[d] ? null : 'Keeper of the Landing', giant: ELDER[d] ? 1 : 1.3 } : null, waystone: bossFloor,
    exits: [{ to: d > 1 ? 'longdark' : 'seat', depth: d - 1, side: 's', via: d > 1 ? 'stair' : 'portal', back: true }, { to: 'longdark', depth: d + 1, side: 'n', via: 'stair' }] };
}
/** The zone an instance id names: 'karnhold', or 'longdark@12' for a floor of the Long Dark. */
export function zoneOf(inst) {
  const [id, d] = String(inst || 'hollow').split('@');
  if (id === 'longdark') return delveFloor(+d || 1);
  return ZONE[id] || HOLLOW;
}
export const instOf = (z) => z.inst || z.id;
/** The zone (an instance of one) an exit leads to. */
export const instFor = (e) => (e.to === 'longdark' ? 'longdark@' + Math.max(1, e.depth || 1) : e.to);

// ---- when a zone may be entered ----
// The story's quests open zones by setting a flag (st.flags['open_<id>'], or the zone's own `gate` flag: 'bells' for
// the under-road, 'act3' for the door), or by handing setGate() a function of their own. Until the story says, the
// plain rule holds: every boss in `after` is down (and for a road's first zone, the road's lord, or the party is past
// the Hollow's levels). st.flags.openAll (a debug flag: ?open in the address sets it) opens everything.
let storyGate = null;
export function setGate(fn) { storyGate = fn; }
export function canEnter(id, st) {
  const z = zoneOf(id);
  if (z.id === 'hollow' || !st) return true;
  const fl = st.flags || {};
  if (fl.openAll || fl['open_' + z.id] || (z.gate && fl[z.gate])) return true;
  if (st.zones?.[z.id]?.seen) return true;                     // once in, never shut out
  if (storyGate) { const v = storyGate(z.id, st, z); if (v != null) return !!v; }
  if (z.lord) return !!st.kills?.[z.lord] || (st.heroes?.[st.party?.[0]]?.lvl || 1) >= 20;
  return (z.after || []).every((p) => st.zones?.[p]?.boss);
}
/** Why not, in a line the road's end can say. */
export function whyShut(id, st) {
  const z = zoneOf(id);
  if (z.gate === 'bells') return 'The way under the hill is shut. Four bells would open it.';
  if (z.gate === 'act3') return 'The door in the hill does not open. Not yet.';
  if (z.lord) return 'The road goes on, but not while its lord stands.';
  const p = (z.after || []).find((q) => !st.zones?.[q]?.boss);
  return p ? `The way on is held. Whatever keeps ${ZONE[p].name} is still standing.` : 'The way is shut.';
}
