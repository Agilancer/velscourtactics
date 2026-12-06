// Gear, gems and the small things in your pockets. Tier and rarity names and colours are VELSCOUR's for the first
// five; the tiers go on from there to level 195, each with the level a hero must be to wear it.
import { uid, pick, rint } from '../core/util.js';
import { rollLook, rollSkin, skinOf } from './gear.js';
import { growth } from './scale.js';
import { CLASSES } from './classes.js';
import { BUILD, buildsFor, UNIQUES, uniquesAt, ruleText } from './mods.js';

// [name, the level it asks]. A tier is worth what its level is (scale.js growth) a little less than in step (growth to
// the power 0.76): kit is most of a hero's numbers early and about a third of them by 200, where the tree and the
// level carry the rest (tools/pace.mjs prints it).
const TIER_LIST = [['Rusted', 1], ['Iron', 3], ['Steel', 5], ['Tempered', 8], ['Mithril', 11], ['Gravesteel', 15], ['Bellbronze', 20],
  ['Cold Iron', 26], ['Wyrmbone', 33], ['Starmetal', 41], ['Ashforged', 50], ['Saltglass', 60], ['Hallowed', 71], ['Oathbound', 83],
  ['Nightsilver', 96], ['Sunsteel', 110], ['Deepforged', 125], ['Stormwrought', 141], ['Kingsgrave', 158], ['Doorwarden', 176], ['Tollwrought', 195]];
// mult: what a tier's numbers are, by the level it comes in at (a tenth more than the last at least). The first five
// were a staircase once (1, 1.6, 2.3, 3.2, 4.3: half again every two or three levels), which made kit two levels
// behind worth a third less at some levels and the same at others; they now climb as the rest do. worth: what it costs
// and sells for, the old staircase kept, so that the first shops' prices stand.
const OLD_WORTH = [1, 1.6, 2.3, 3.2, 4.3];
export const TIERS = [];
for (const [name, lvl] of TIER_LIST) {
  const i = TIERS.length, mult = +(i ? Math.max(TIERS[i - 1].mult * 1.1, 1.9 * growth(lvl) ** 0.76) : 1.9 * growth(lvl) ** 0.76).toFixed(2);
  TIERS.push({ name, lvl, mult, worth: i < 5 ? OLD_WORTH[i] : Math.max(mult, TIERS[i - 1].worth * 1.1) });
}
// base: how much more a piece's own numbers are for its rarity. Mythic falls only from elites and lords, far out.
export const RARITY = [
  { name: 'Common', color: '#e8e8e8', affixes: 0, sockets: 1, base: 1 },
  { name: 'Uncommon', color: '#4fd65a', affixes: 1, sockets: 2, base: 1.05 },
  { name: 'Rare', color: '#4f8dff', affixes: 2, sockets: 3, base: 1.1 },
  { name: 'Epic', color: '#b45cff', affixes: 3, sockets: 4, base: 1.16 },
  { name: 'Legendary', color: '#ff9a2a', affixes: 4, sockets: 4, base: 1.22 },
  { name: 'Mythic', color: '#ff4a6a', affixes: 5, sockets: 5, base: 1.3 },
];

// stat: which of the wielder's numbers a plain attack uses. r: reach in tiles. A tier past the fifth is named for its
// metal and one of the five shapes ('Starmetal Longsword').
export const WEAPONS = {
  sword: { stat: 'atk', r: [1, 1], pow: 6, names: ['Shortsword', 'Arming Sword', 'Longsword', 'Gallows Cleaver', 'Runeblade'] },
  axe: { stat: 'atk', r: [1, 1], pow: 7, names: ['Hatchet', 'Bearded Axe', 'War Axe', 'Headsman', 'Executioner'] },
  mace: { stat: 'atk', r: [1, 1], pow: 6, names: ['Club', 'Chapel Mace', 'Bell Hammer', 'Ossuary Mace', 'Reliquary Mace'] },
  spear: { stat: 'atk', r: [1, 2], pow: 5, names: ['Spear', 'Boar Spear', 'Partisan', 'Wyrm Pike', 'Dragon Lance'] },
  bow: { stat: 'atk', r: [2, 5], pow: 5, names: ['Short Bow', 'Hunting Bow', 'Longbow', 'Horn Bow', 'Matriarchal Bow'] },
  pistol: { stat: 'atk', r: [2, 4], pow: 6, names: ['Flintlock', 'Dragoon Pistol', 'Wheel-lock', 'Brass Repeater', 'Dragon Pistol'] },
  dagger: { stat: 'atk', r: [1, 1], pow: 6, names: ['Skinning Knife', 'Hooked Knife', 'Kris', 'Viper Fang', 'Red Fang'] },
  boomerang: { stat: 'atk', r: [1, 3], pow: 5, names: ['Throwing Stick', 'Hooked Rang', 'Steel Rang', 'Chakram', 'Moon Glaive'] },
  staff: { stat: 'mag', r: [1, 3], pow: 6, names: ['Quarterstaff', 'Ash Staff', 'Grave Iron Staff', 'Bone-Shod Staff', 'Elder Staff'] },
  wand: { stat: 'mag', r: [1, 4], pow: 5, names: ['Twig Wand', 'Yew Wand', 'Bone Wand', 'Candle Wand', 'Unearthed Wand'] },
  lute: { stat: 'mag', r: [1, 3], pow: 5, names: ['Lute', 'Travelling Lute', 'Gittern', 'Mourner’s Lute', 'Lute of Ages'] },
};
export const ARMORS = {
  cloth: { def: 2, res: 4, hp: 0, names: ['Robe', 'Shroud Silk Robe', 'Scholar’s Robe', 'Vigil Robe', 'Ancient Vestment'] },
  leather: { def: 3, res: 2.5, hp: 4, names: ['Leather Armor', 'Studded Leather', 'Hunter’s Coat', 'Brigandine', 'Wyrmhide'] },
  plate: { def: 5, res: 1, hp: 8, names: ['Chain Mail', 'Breastplate', 'Plate Armor', 'Templar Plate', 'Ancient Armor'] },
};
export const HELMS = { names: ['Cap', 'Coif', 'Kettle Helm', 'Barbute', 'Great Helm'] };
export const RING_NAMES = ['Tin Ring', 'Iron Band', 'Signet', 'Mourning Ring', 'Bellfounder’s Ring'];
export const AMULET_NAMES = ['Tooth on a String', 'Copper Charm', 'Saint’s Medal', 'Reliquary Locket', 'Wingbell'];
const nameAt = (names, tier) => (tier < 5 ? names[tier] : `${TIERS[tier].name} ${names[tier % 5]}`);

export const STAT_NAMES = { hp: 'Life', mp: 'Mana', atk: 'Attack', mag: 'Magic', def: 'Armor', res: 'Ward', spd: 'Speed', crit: 'Crit %', leech: 'Leech %' };
// the stats that go by level (a tier's multiplier); the rest (speed, crit, leech) grow slowly, or they would run away
const SCALED = { hp: 1, mp: 1, atk: 1, mag: 1, def: 1, res: 1 };
const flat = (tier) => 1 + Math.min(20, tier) * 0.12;

// [name, isPrefix, stat, amount at the first tier]. Kept small against a piece's own numbers, so a Common piece of the
// level is not far behind a Rare one: a find's worth is mostly its tier, its rarity a little more, its affixes flavour.
// (Speed is rolled seldom, LEAN below, as every point of it is about a turn more in ten.)
export const AFFIXES = [
  ['Vicious', true, 'atk', 0.5], ['Sage’s', true, 'mag', 0.5], ['Stalwart', true, 'def', 0.45], ['Warding', true, 'res', 0.45],
  ['Swift', true, 'spd', 0.4], ['Keen', true, 'crit', 1], ['of the Bear', false, 'hp', 2.25], ['of the Well', false, 'mp', 6],
  ['of the Leech', false, 'leech', 1], ['of the Hollow', false, 'res', 0.6], ['of the Anvil', false, 'def', 0.6], ['of the Pines', false, 'spd', 0.35],
];

// Eight grades of gem. The first three are the old ones; the rest are cut from them at the camp's bench (three make
// one of the next grade) or bought once the leader is of the level in GEM_LEVEL.
export const GEM_GRADES = ['Chipped', 'Flawed', 'Flawless', 'Radiant', 'Royal', 'Star', 'Hallowed', 'Perfect'];
export const GEM_LEVEL = [1, 5, 11, 26, 50, 83, 125, 170];
const gemVals = (a, flatStat) => GEM_GRADES.map((_, g) => (g < 3 ? a[g] : flatStat ? a[2] + (g - 2) : Math.round(a[0] * growth(GEM_LEVEL[g]) * 1.1)));
export const GEMS = {
  ruby: { name: 'Ruby', stat: 'atk', vals: gemVals([2, 4, 7]), color: '#d83a3a' },
  sapphire: { name: 'Sapphire', stat: 'mag', vals: gemVals([2, 4, 7]), color: '#3a6ad8' },
  emerald: { name: 'Emerald', stat: 'hp', vals: gemVals([12, 24, 40]), color: '#3ab85a' },
  topaz: { name: 'Topaz', stat: 'spd', vals: gemVals([1, 2, 3], true), color: '#e8c040' },
  amethyst: { name: 'Amethyst', stat: 'res', vals: gemVals([2, 4, 7]), color: '#a050d8' },
  diamond: { name: 'Diamond', stat: 'def', vals: gemVals([2, 4, 7]), color: '#d8e8f0' },
};
export const GEM_PRICE = GEM_GRADES.map((_, g) => (g < 3 ? [45, 130, 340][g] : Math.round(60 * growth(GEM_LEVEL[g]) * (1 + g * 0.5))));
export const gemInfo = (id) => {
  const g = GEMS[id.slice(0, -1)], grade = +id.slice(-1);
  return { ...g, grade, id, full: `${GEM_GRADES[grade]} ${g.name}`, val: g.vals[grade], price: GEM_PRICE[grade] };
};
/** The best grade of gem to be had at a level (a shop's shelf, a body's pockets). */
export const gemGradeFor = (lvl) => { let g = 0; for (let i = 0; i < GEM_LEVEL.length; i++) if (lvl >= GEM_LEVEL[i]) g = i; return g; };

export const CONSUMABLES = {
  potion: { name: 'Red Draught', price: 25, desc: 'Mends 45% of one friend’s life. Red for blood.' },
  ether: { name: 'Blue Draught', price: 35, desc: 'Gives back 45% of mana. Blue for wits.' },
  tonic: { name: 'Bell Tonic', price: 90, desc: 'Gets a fallen friend back up with a third of their life.' },
};
/** What a draught costs where the leader is now: the Hollow's prices go up with the company it keeps. */
export const consumPrice = (k, lvl) => Math.round(CONSUMABLES[k].price * (1 + (growth(lvl) - 1) * 0.5));

// kind: a weapon type, an armor weight, 'helm', 'ring' or 'amulet'. fix: { stat } pins what a ring is of; { cls } says
// who it is for (its affixes lean their way, and a build affix it rolls suits them); { mod } gives it that build affix;
// { lvl } is the level it was made or found at, which lifts it within its tier toward the next (so that a piece from
// two levels ago is a little behind, not a whole tier behind or not at all).
export function makeItem(kind, tier = 0, rarity = 0, r = Math.random, fix = null) {
  tier = Math.max(0, Math.min(TIERS.length - 1, tier)); rarity = Math.max(0, Math.min(RARITY.length - 1, rarity));
  const T = TIERS[tier], it = { uid: uid('i'), kind, tier, rarity, plus: 0, affixes: [], gems: [], sockets: 0, base: {} };
  if (fix?.cls) it.for = fix.cls;
  const m = T.mult * RARITY[rarity].base * withinTier(tier, fix?.lvl);
  // a weapon's look (data/gear.js) is rolled apart from `r`, so seeded loot stays what it was
  if (WEAPONS[kind]) { it.slot = 'weapon'; it.base[WEAPONS[kind].stat] = Math.round(WEAPONS[kind].pow * m); it.baseName = nameAt(WEAPONS[kind].names, tier); it.look = rollLook(kind, tier); }
  else if (ARMORS[kind]) {
    const a = ARMORS[kind]; it.slot = 'armor'; it.baseName = nameAt(a.names, tier);
    it.base.def = Math.round(a.def * m); it.base.res = Math.round(a.res * m); if (a.hp) it.base.hp = Math.round(a.hp * m);
  } else if (kind === 'helm') { it.slot = 'helm'; it.baseName = nameAt(HELMS.names, tier); it.base.def = Math.round(1.6 * m); it.base.hp = Math.round(5 * m); }
  else if (kind === 'ring') {
    it.slot = 'ring'; it.baseName = nameAt(RING_NAMES, tier);
    const s = fix?.stat || pick(['atk', 'mag', 'def', 'res', 'spd', 'crit'], r);
    it.base[s] = Math.max(1, Math.round(s === 'spd' ? 0.7 * flat(tier) : s === 'crit' ? 3 * flat(tier) : 1.6 * m));
  } else if (kind === 'amulet') { it.slot = 'amulet'; it.baseName = nameAt(AMULET_NAMES, tier); it.base.hp = Math.round(8 * m); it.base.mp = Math.round(5 * (1 + tier * 0.6)); }
  // what it looks like worn (data/gear.js, gfx/dye.js), rolled apart from `r` like a weapon's
  if (it.slot === 'armor' || it.slot === 'helm') it.skin = rollSkin(rarity);
  for (let k = 0; k < RARITY[rarity].affixes; k++) addAffix(it, r);
  if (it.slot !== 'ring' && it.slot !== 'amulet') it.sockets = r() < 0.35 + rarity * 0.15 ? 1 : 0;
  // a build affix (data/mods.js): one rule for every skill of a sort, on some Rare pieces and more of the finer ones
  if (fix?.mod) it.mod = fix.mod;
  else if (rarity >= 2 && r() < BUILD_CHANCE[rarity]) it.mod = rollBuild(it.for, r);
  delete it.for;
  return it;
}
const BUILD_CHANCE = [0, 0, 0.2, 0.35, 0.6, 1];
/** How far a piece made at level `lvl` stands above its tier's first: by the level, as tiers go, never past the next. */
export const withinTier = (tier, lvl) => {
  const T = TIERS[tier], next = TIERS[tier + 1]?.mult || T.mult * 1.1;
  return lvl > T.lvl ? Math.min(next / T.mult, (growth(lvl) / growth(T.lvl)) ** 0.76) : 1;
};
const CLASS_BUILDS = {};
/** A build affix for a class (one that changes at least two of its skills), or any if none is named. */
export function rollBuild(cls, r = Math.random) {
  const C = CLASSES[cls];
  const list = C ? (CLASS_BUILDS[cls] ||= buildsFor(C.skills)) : Object.keys(BUILD);
  return pick(list.length ? list : Object.keys(BUILD), r);
}
/** A named piece (data/mods.js UNIQUES) at a tier: Legendary in all else. */
export function makeUnique(id, tier, r = Math.random) {
  const U = UNIQUES[id];
  const it = makeItem(U.kind, Math.max(U.t0, Math.min(U.t1, tier)), 4, r, { mod: null });
  delete it.mod; it.unique = id; it.name = U.name;
  return it;
}
// Each class's first kit: tier 2, Rare, worn from level 1, its affixes the class's own and a build affix that suits its
// first skills. It stays ahead of what falls until about level 10.
export const STARTER_SETS = {
  paladin: 'The Chapel’s Spare Kit', ranger: 'The Poacher’s Own', wizard: 'The Apprentice’s Leavings', necromancer: 'The Sexton’s Cast-Offs',
  barbarian: 'The Pit Fighter’s Kit', dragoon: 'The Wyrm-Watch Issue', totem_master: 'The Carver’s Bundle', death_knight: 'The Black Muster Issue',
  arcane_sorcerer: 'The Stargazer’s Leavings', carrion_witch: 'The Hedge Kit', bard: 'The Busker’s Road Kit', slime_lord: 'The Bog-Keeper’s Gear',
  boomerang_knight: 'The Drover’s Kit', lancer: 'The Gate Guard’s Issue', dragon_knight: 'The Hearth-Knight’s Kit', gunner: 'The Powder Monkey’s Kit',
  ninja: 'The Night Work Kit', doorkeeper: 'The Porter’s Keys',
};
/** The build affix that changes most of a class's first skills (those by level 24). */
export function starterBuild(cls) {
  const C = CLASSES[cls], early = C.skills.filter((s) => s.lvl <= 24);
  const score = (id) => early.filter((s) => BUILD[id].ok(s)).length * 10 + C.skills.filter((s) => BUILD[id].ok(s)).length;
  return buildsFor(C.skills).sort((a, b) => score(b) - score(a))[0] || null;
}
/** One piece of a class's first kit. */
export function starterPiece(cls, kind, r = Math.random, fix = {}) {
  const it = makeItem(kind, 2, 2, r, { ...fix, cls, mod: fix.mod || null });
  if (!fix.mod) delete it.mod;
  it.req = 1; it.set = cls;
  return it;
}

// ---- who a find is for: affixes lean to the wearer's class (a gunner's pistol never rolls Magic, a wizard's staff
// never Attack), and finds lean to the party's own weapons and weights (setWearers, from party.js) ----
let WEARERS = [];
/** The classes in the party now (party.js keeps it current); finds lean their way. */
export const setWearers = (classes) => { WEARERS = (classes || []).filter((c) => CLASSES[c]); };
const LEAN = {
  atk: { atk: 4, crit: 2.5, spd: 0.25, hp: 1.5, def: 1, res: 0.7, leech: 1.5, mp: 0.3, mag: 0 },
  mag: { mag: 4, mp: 2, crit: 1.5, spd: 0.25, res: 1.5, hp: 1, def: 0.7, leech: 0.3, atk: 0 },
  wall: { def: 3, res: 2, hp: 3, atk: 2, spd: 0.2, crit: 0.7, leech: 1, mp: 0.3, mag: 0 },
};
const leanOf = (cls) => { const C = CLASSES[cls]; if (!C) return null; if (C.primary === 'vit') return LEAN.wall; return LEAN[WEAPONS[C.weapon[0]]?.stat === 'mag' || C.basic === 'mag' ? 'mag' : 'atk']; };
const weighted = (pool, w, r) => {
  const ws = pool.map((a) => (w ? w[a[2]] ?? 1 : 1)), sum = ws.reduce((x, y) => x + y, 0);
  if (sum <= 0) return pick(pool, r);
  let x = r() * sum;
  for (let i = 0; i < pool.length; i++) { x -= ws[i]; if (x <= 0) return pool[i]; }
  return pool[pool.length - 1];
};

export function addAffix(it, r = Math.random, cls = it.for) {
  const have = new Set(it.affixes.map((a) => a[0])), wst = WEAPONS[it.kind]?.stat;
  // (a weapon never armour; a blade never Magic, a staff never Attack)
  const pool = AFFIXES.filter((a) => !have.has(a[0]) && !(it.slot === 'weapon' && (a[2] === 'def' || a[2] === 'res'))
    && !(wst === 'atk' && (a[2] === 'mag' || a[2] === 'mp')) && !(wst === 'mag' && a[2] === 'atk'));
  if (!pool.length) return false;
  const a = weighted(pool, leanOf(cls), r);
  // (by the tier's own numbers, as the piece's are)
  const by = a[2] === 'mp' ? 1 + it.tier * 0.6 : SCALED[a[2]] ? TIERS[it.tier].mult : flat(it.tier);
  it.affixes.push([a[0], a[1], a[2], Math.max(1, Math.ceil(a[3] * by * (0.8 + r() * 0.4)))]);
  return true;
}

export function itemName(it) {
  if (it.name) return `${it.name}${it.plus ? ' +' + it.plus : ''}`;
  const pre = it.affixes.find((a) => a[1]), suf = it.affixes.find((a) => !a[1]);
  return `${pre ? pre[0] + ' ' : ''}${it.baseName}${suf ? ' ' + suf[0] : ''}${it.plus ? ' +' + it.plus : ''}`;
}
/** The level a hero must be to wear it. */
export const itemLevel = (it) => it.req || TIERS[it.tier]?.lvl || 1;

export function itemStats(it) {
  const s = {};
  const mul = 1 + 0.03 * it.plus;      // (+10 is about a third more: the forge tops a piece up, it does not make it another)
  for (const k in it.base) s[k] = Math.round(it.base[k] * mul);
  for (const a of it.affixes) s[a[2]] = (s[a[2]] || 0) + a[3];
  for (const g of it.gems) if (g) { const gi = gemInfo(g); s[gi.stat] = (s[gi.stat] || 0) + gi.val; }
  return s;
}

export function itemValue(it) {
  const base = it.slot === 'weapon' ? 40 : it.slot === 'armor' ? 36 : it.slot === 'helm' ? 24 : 55;
  return Math.round(base * TIERS[it.tier].worth * (1 + it.rarity * 0.7) * (1 + it.plus * 0.25) + it.sockets * 30);
}
export const sellValue = (it) => Math.round(itemValue(it) * 0.4);
export const enhanceCost = (it) => Math.round(itemValue(it) * 0.35 * (1 + it.plus * 0.5)) + 20;
export const enchantCost = (it) => Math.round(itemValue(it) * 0.5) + 60;
export const socketCost = (it) => Math.round(120 * (it.sockets + 1) * (it.sockets + 1) * (1 + TIERS[it.tier].worth * 0.25));
export const maxSockets = (it) => (it.slot === 'ring' || it.slot === 'amulet' ? 1 : RARITY[it.rarity].sockets);
/** The dust a piece comes to at the camp's bench (game/camp.js), and what tempering it up a tier costs. */
export const dustFor = (it) => Math.max(1, Math.round((1 + it.tier) * (1 + it.rarity * 1.5) * (1 + it.plus * 0.2)));
export const temperCost = (it) => Math.round((it.tier + 2) * 6 * (1 + it.rarity * 0.6));
/** Raised a tier, keeping what it is: its rarity, its affixes (grown to match), its +, its gems. */
export function temper(it) {
  if (it.tier >= TIERS.length - 1) return false;
  const was = TIERS[it.tier].mult, now = TIERS[it.tier + 1].mult, k = now / was;
  it.tier++;
  for (const s in it.base) it.base[s] = SCALED[s] ? Math.max(it.base[s] + 1, Math.round(it.base[s] * k)) : it.base[s];
  for (const a of it.affixes) if (SCALED[a[2]] && a[2] !== 'mp') a[3] = Math.max(a[3] + 1, Math.round(a[3] * k));
  const names = it.slot === 'weapon' ? WEAPONS[it.kind].names : it.slot === 'armor' ? ARMORS[it.kind].names : it.slot === 'helm' ? HELMS.names : it.slot === 'ring' ? RING_NAMES : AMULET_NAMES;
  it.baseName = nameAt(names, it.tier);
  return true;
}

export function itemLines(it) {
  const s = itemStats(it), out = [], sk = skinOf(it);
  for (const k in s) out.push(`+${s[k]} ${STAT_NAMES[k]}`);
  if (it.mod) out.push(ruleText(it.mod));
  if (it.unique) out.push(ruleText(it.unique));
  if (it.set) out.push(`Part of ${(STARTER_SETS[it.set] || 'an old kit').replace(/^The /, 'the ')}`);
  if (itemLevel(it) > 1) out.push(`Needs level ${itemLevel(it)}`);
  if (sk) out.push(`${sk.name} cut`);
  if (it.sockets) out.push('Sockets: ' + Array.from({ length: it.sockets }, (_, i) => (it.gems[i] ? gemInfo(it.gems[i]).full : 'empty')).join(', '));
  return out;
}

export const tierForLevel = (lvl) => { let t = 0; for (let i = 0; i < TIERS.length; i++) if (lvl >= TIERS[i].lvl) t = i; return t; };

/** How fine a find is: mostly plain, better from elites and lords (`luck` 0..2) and from far out. Mythic past level 60. */
export function rollRarity(level, luck = 0, r = Math.random) {
  const x = r() / (1 + luck * 0.9 + Math.min(0.6, level / 250));
  if (x < 0.004 && level >= 60 && luck > 0) return 5;
  return x < 0.012 ? 4 : x < 0.05 ? 3 : x < 0.17 ? 2 : x < 0.5 ? 1 : 0;
}
// What a dead thing leaves behind. opts: luck (an elite 1, a lord 2), sure (it always leaves a piece), gold (a share more).
export function rollLoot(level, r = Math.random, opts = {}) {
  const out = { gold: Math.round(rint(6, 11, r) * growth(level) * (1 + (opts.gold || 0))), items: [], gems: [] };
  if (opts.sure || r() < 0.13) {
    const tier = Math.max(0, tierForLevel(level) - (!opts.luck && r() < 0.4 ? 1 : 0));
    const kinds = [...Object.keys(WEAPONS), ...Object.keys(ARMORS), ...Object.keys(ARMORS), 'helm', 'helm', 'helm', 'ring', 'ring', 'amulet'];
    const rar = rollRarity(level, opts.luck || 0, r), named = uniquesAt(tier);
    // (an elite's or a lord's Epic or finer may be one of the named pieces of its band)
    if (opts.luck && rar >= 3 && named.length && r() < 0.3) out.items.push(makeUnique(pick(named, r).id, tier, r));
    else {
      // two finds in three are for someone in the party, and half of those in their own weapon or weight
      const who = WEARERS.length && r() < 0.67 ? pick(WEARERS, r) : null, C = CLASSES[who];
      const kind = C && r() < 0.5 ? pick([...C.weapon, C.armor], r) : pick(kinds, r);
      out.items.push(makeItem(kind, tier, rar, r, { cls: who, lvl: tier === tierForLevel(level) ? level : 0 }));
    }
  }
  if (r() < 0.12 + (opts.luck || 0) * 0.2) out.gems.push(pick(Object.keys(GEMS), r) + Math.max(0, gemGradeFor(level) - (r() < 0.75 ? 1 : 0)));
  return out;
}
