// Heroes: what they are, what they wear, what they can do. Also the save.
import { CLASSES, SPELLS, TREE_SKILLS, BAR_SIZE, findSkill } from '../data/classes.js';
import { WEAPONS, itemStats, makeItem, tierForLevel, itemLevel, setWearers, starterPiece, starterBuild } from '../data/items.js';
import { shapeSkill, wornRules, augsFree } from '../data/mods.js';
import { HEROES } from '../data/cast.js';
import { QUESTS, ZOMBIES, zombieStats } from '../data/enemies.js';
import { growth, xpNeed, MAX_LEVEL } from '../data/scale.js';
import { treeOf, treeSum, startOf, pointsLeft, autoBuild } from '../data/tree.js';
import { boonSum, ordersOf, STANCES } from './doctrine.js';
import { campSum, campDefaults, studyUp, autoCut } from './camp.js';
import { fresh, skillsOpen, note } from './chronicle.js';

export const PARTY_MAX = 6;
export const SLOTS = ['weapon', 'armor', 'helm', 'ring1', 'ring2', 'amulet'];
export const SLOT_NAMES = { weapon: 'Weapon', armor: 'Armor', helm: 'Helm', ring1: 'Ring', ring2: 'Ring', amulet: 'Charm' };
const SAVE_KEY = 'velscour-tactics-save-2';

export { xpNeed, MAX_LEVEL };

/** What a hero of a level should be wearing to be no worse than plain: a weapon, armour, a helm, and a ring or (for
 * those who cast) a charm; from level 5 both, from 12 a second ring. A new game's kit and a recruit's. */
export function kitFor(h, lvl = h.lvl, rarity = 0) {
  const C = CLASSES[h.cls], t = tierForLevel(lvl), r = Math.random, caster = C.primary === 'int', cls = h.cls;
  const ringOf = { str: 'atk', dex: 'atk', vit: 'def', int: 'mag' }[C.primary];
  h.equip.weapon = makeItem(C.weapon[0], t, rarity, r, { cls, lvl });
  h.equip.armor = makeItem(C.armor, t, rarity, r, { cls, lvl });
  h.equip.helm = makeItem('helm', t, rarity, r, { cls, lvl });
  if (caster || lvl >= 5) h.equip.amulet = makeItem('amulet', t, rarity, r, { cls, lvl });
  if (!caster || lvl >= 5) h.equip.ring1 = makeItem('ring', t, rarity, r, { stat: ringOf, cls, lvl });
  if (lvl >= 12) h.equip.ring2 = makeItem('ring', t, rarity, r, { stat: /front|wall|soak/i.test(C.role) ? 'def' : 'crit', cls, lvl });
  return h;
}
/** A class's first kit (items.js STARTER_SETS): tier 2, Rare, worn from level 1, the build affix on its weapon. Ahead
 *  of what falls until about level 10; whoever starts or joins under 10 wears it. */
export function starterKit(h) {
  const C = CLASSES[h.cls], cls = h.cls, r = Math.random, caster = C.primary === 'int';
  h.equip = {};
  h.equip.weapon = starterPiece(cls, C.weapon[0], r, { mod: starterBuild(cls) });
  h.equip.armor = starterPiece(cls, C.armor, r);
  h.equip.helm = starterPiece(cls, 'helm', r);
  if (caster) h.equip.amulet = starterPiece(cls, 'amulet', r);
  else h.equip.ring1 = starterPiece(cls, 'ring', r, { stat: { str: 'atk', dex: 'atk', vit: 'def' }[C.primary] });
  return h;
}
export function newHero(id, { name, cls, g, heroId = null, lvl = 1 }) {
  const h = { id, heroId, name, cls, g, lvl, xp: 0, hp: 1, mp: 0, equip: {}, spells: [], tree: [startOf(cls)], pts: 0, bar: [], gambits: [], augs: {} };
  if (lvl < 10) starterKit(h); else kitFor(h, lvl, 1);
  fillBar(h, true);
  const s = heroStats(h);
  h.hp = s.hp; h.mp = CLASSES[cls].resource === 'rage' ? 0 : s.mp;
  h.stance = defaultStance(cls); h.seenSkills = skillsOpen(h);
  return h;
}
export function heroFromCast(heroId, lvl = 1) {
  const d = HEROES[heroId];
  const h = newHero(heroId, { name: d.name, cls: d.cls, g: d.g, heroId, lvl });
  // (one who has a way of fighting of their own comes with it: data/cast.js `stance`; the player can change it)
  if (STANCES[d.stance]) h.stance = d.stance;
  return h;
}

// What the party's boons (doctrine.js BOONS) and its camp (camp.js) add to everyone; set whenever the save is taken up
// or either changes.
let BOON = {};
export function setBoons(st) { BOON = boonSum(st); const c = campSum(st); for (const k in c) BOON[k] = (BOON[k] || 0) + c[k]; }
// How a class fights when nobody has said otherwise.
export function defaultStance(cls) {
  const role = (CLASSES[cls].role || '').toLowerCase();
  if (/front|wall|soak|guard|shield/.test(role)) return 'shield';
  if (CLASSES[cls].move <= 3 && CLASSES[cls].primary === 'int') return 'guarded';
  return 'steady';
}

// ---- the tree's sum for a hero, kept until their tree changes ----
const SUMS = new WeakMap();
export function treeFor(h) {
  const ids = treeOf(h), key = ids.length + ':' + ids[ids.length - 1];
  const c = SUMS.get(h);
  if (c && c.key === key) return c.sum;
  const sum = treeSum(ids); SUMS.set(h, { key, sum });
  return sum;
}
const PCT = { hp: 'hpPct', mp: 'mpPct', atk: 'atkPct', mag: 'magPct', def: 'defPct', res: 'resPct' };
const FLAT = ['spd', 'crit', 'leech', 'critDmg', 'dodge', 'block', 'counter', 'move', 'jump', 'mpRegen', 'hpRegen', 'healPct', 'dotPct', 'summonPct', 'statusPct', 'costPct', 'xpPct', 'goldPct'];

/** A hero's numbers: the class at their level (data/scale.js growth), what they wear, what their tree, the party's
 * boons and the camp add. Beyond the plain ones: critDmg (percent more on a crit), dodge, block, counter, mpRegen and
 * hpRegen (percent a turn), healPct, dotPct, summonPct, statusPct, costPct, xpPct, goldPct, el (percent more harm by
 * school), rs (percent less harm by school; `all` for every one), ks (the keystones' rules, read by Battle). */
export function heroStats(h) {
  const C = CLASSES[h.cls], L = h.lvl, G = growth(L);
  const [str, dex, vit, int] = C.attrs;
  const phys = C.primary === 'dex' ? dex : Math.max(str, vit * 0.75);
  const s = {
    hp: C.life[0] * G, mp: C.mana[0] + C.mana[1] * (Math.min(L, 20) - 1) + C.mana[1] * 0.25 * Math.max(0, L - 20),
    atk: phys * 0.42 * G, mag: int * 0.42 * G,
    def: (str * 0.1 + vit * 0.15) * G, res: (int * 0.15 + vit * 0.08) * G,
    spd: 5 + Math.round(dex * 0.15), crit: 5 + Math.round(dex * 0.1), leech: 0,
    move: C.move, jump: C.jump,
    critDmg: 50, dodge: 0, block: 0, counter: 0, mpRegen: 4, hpRegen: 0, healPct: 0, dotPct: 0, summonPct: 0, statusPct: 0, costPct: 0, xpPct: 0, goldPct: 0,
    el: {}, rs: {}, ks: {},
  };
  for (const slot of SLOTS) {
    const it = h.equip[slot];
    if (!it) continue;
    const st = itemStats(it);
    for (const k in st) s[k] = (s[k] || 0) + st[k];
  }
  const T = treeFor(h), A = T.add;
  for (const k in PCT) { const p = (A[PCT[k]] || 0) + (BOON[PCT[k]] || 0); s[k] = Math.round(s[k] * (1 + p / 100)); }
  for (const k of FLAT) s[k] += (A[k] || 0) + (BOON[k] || 0);
  for (const k of ['def', 'res']) if (BOON[k]) s[k] += Math.round(BOON[k] * G);
  for (const k in A) if (k.startsWith('el_')) s.el[k.slice(3)] = A[k];
  for (const k in A) if (k.startsWith('rs_')) s.rs[k.slice(3)] = (s.rs[k.slice(3)] || 0) + A[k];
  if (A.rsAll) s.rs.all = A.rsAll;
  s.ks = T.ks;
  s.spd = Math.max(1, Math.round(s.spd)); s.move = Math.max(1, s.move); s.jump = Math.max(1, s.jump);
  s.dodge = Math.max(0, Math.min(40, s.dodge)); s.block = Math.min(50, s.block); s.costPct = Math.max(-50, s.costPct);
  s.crit = Math.max(0, s.crit); s.critDmg = Math.max(0, s.critDmg); s.healPct = Math.max(-90, s.healPct);
  if (C.resource === 'rage') s.mp = 100;
  return s;
}

// ---- how strong a party is, for auto-play's choosing of fights (auto.js): how each hero stands against one of the
// dead (the blows it can take over the blows it needs, its armour and ward counted as well as its life and strength),
// set against one of the same class and level kept as most keep one (three quarters of the tree spent, Uncommon kit
// two levels behind: pace.mjs's profile a, which wins an even fight with life to spare), and the level of the dead
// the party stands against as that one stands against its own. A party in old kit with its points unspent fights as
// one some levels under its own; one left to itself, a good many (and gets less for it, but wins). ----
const REF = new Map(), DEAD = new Map();
const deadAt = (L) => { if (!DEAD.has(L)) DEAD.set(L, zombieStats(0, L)); return DEAD.get(L); };
const blow = (a, d) => 1.3 * a * a / (a + 0.5 * d);
const stand = (s, L) => { const z = deadAt(L); return (s.hp / blow(z.atk, (s.def + s.res) / 2)) / (z.hp / Math.max(blow(s.atk, z.def), blow(s.mag, z.res))); };
function refStats(cls, lvl) {
  const k = cls + ':' + lvl;
  if (!REF.has(k)) {
    const h = { id: 'ref', cls, lvl, equip: {}, spells: [], tree: [startOf(cls)], pts: -Math.round((lvl - 1) / 4), bar: [], augs: {} };
    kitFor(h, Math.max(1, lvl - 2), 1); autoBuild(h, CLASSES);
    REF.set(k, heroStats(h));
  }
  return REF.get(k);
}
let POWER = { key: '', v: null };
/** { lvl: the leader's, share: the party's strength against a party of its levels kept as most keep one (1 is as good,
 *  a half is half as much life and harm), eff: the level it fights like (never more than three over its own) }. From
 *  level 10, fewer than four in the line counts against it. */
export function partyPower(st) {
  const hs = partyHeroes(st).filter(Boolean), lvl = lead(st)?.lvl || 1;
  const key = hs.map((h) => `${h.cls}${h.lvl}:${(h.tree || []).length}:${Object.values(h.equip || {}).map((i) => (i ? i.uid + i.plus + i.tier : '')).join()}`).join('|') + BOON_KEY();
  if (POWER.key === key) return POWER.v;
  const ss = hs.map((h) => heroStats(h)), n = Math.max(1, hs.length);
  const short = hs.length < 4 && lvl >= 10 ? hs.length / 4 : 1;             // (the first levels are walked short-handed by design)
  const ours = (L) => short * ss.reduce((a, s) => a + stand(s, L), 0) / n;
  const need = hs.reduce((a, h) => a + stand(refStats(h.cls, h.lvl), h.lvl), 0) / n;
  // the highest level whose dead it stands against as well as such a party of its levels stands against theirs
  let eff = 1;
  while (eff < Math.min(MAX_LEVEL, lvl + 3) && ours(eff + 1) >= need) eff++;
  POWER = { key, v: { lvl, share: Math.sqrt(ours(lvl) / need), eff } };
  return POWER.v;
}
const BOON_KEY = () => JSON.stringify(BOON);

export function canEquip(h, it) {
  const C = CLASSES[h.cls];
  if (h.lvl < itemLevel(it)) return false;
  if (it.slot === 'weapon') return C.weapon.includes(it.kind);
  if (it.slot === 'armor') return C.armor === it.kind;
  return true;
}
/** Right for the class, whatever level it asks. */
export function fitsClass(h, it) {
  const C = CLASSES[h.cls];
  return it.slot === 'weapon' ? C.weapon.includes(it.kind) : it.slot === 'armor' ? C.armor === it.kind : true;
}
export const slotsFor = (it) => (it.slot === 'ring' ? ['ring1', 'ring2'] : [it.slot]);
/** What a piece is worth to this hero, for telling the better of two (the green arrow, the badge on the HUD). */
export function itemWorth(h, it) {
  if (!it) return 0;
  const C = CLASSES[h.cls], w = h.equip.weapon, usesMag = (w && WEAPONS[w.kind].stat === 'mag') || C.primary === 'int';
  const G = growth(h.lvl);                                   // (speed, crit and leech do not grow with level: weigh them as if they did)
  const s = itemStats(it), W = { atk: usesMag ? 0.3 : 2, mag: usesMag ? 2 : 0.3, def: 1, res: 1, hp: 0.25, mp: 0.15, spd: 3 * G, crit: 0.5 * G, leech: 0.5 * G };
  let v = 0; for (const k in s) v += s[k] * (W[k] || 0);
  return v * (1 + (it.mod ? 0.1 : 0) + (it.unique ? 0.2 : 0));     // (a rule it bends is worth something too)
}
/** Where this hero would wear it, if it's better than what's there: the slot, or null. */
export function upgradeSlot(h, it) {
  if (!canEquip(h, it)) return null;
  const slot = slotsFor(it).reduce((a, b) => (itemWorth(h, h.equip[a]) <= itemWorth(h, h.equip[b]) ? a : b));
  return itemWorth(h, it) > itemWorth(h, h.equip[slot]) * 1.02 + 0.01 ? slot : null;
}
/** Into the bag (if there's room), marked as new for the red dots unless told otherwise. */
export function addToBag(st, it, isNew = true) {
  if (st.bag.length >= st.bagSize) return false;
  st.bag.push(it);
  if (isNew) fresh(st).items[it.uid] = 1;
  return true;
}

// The plain attack, shaped like a skill so combat treats it the same.
// The plain blow grows with the hero: a figure with Mixamo takes has three of them for each class (<anim>_1, _2, _3),
// from level 1, 5 and 10.
export const basicTier = (h) => (h.lvl >= 10 ? 3 : h.lvl >= 5 ? 2 : 1);
export function basicAttack(h) {
  const w = h.equip.weapon, W = w ? WEAPONS[w.kind] : { stat: 'atk', r: [1, 1] };
  return { id: 'attack', name: 'Attack', cost: 0, r: W.r, aoe: 0, at: 'enemy', kind: W.stat === 'mag' ? 'magic' : 'phys', pow: 1, basic: true, rage: 25, anim: CLASSES[h.cls].basicAnim, move: `${CLASSES[h.cls].basicAnim}_${basicTier(h)}`, desc: 'A plain blow with what you are holding.' };
}
// ---- skills: what a hero knows (their class's, by level; what their tree has taught; their scrolls), and the eight
// of those they take into a fight (h.bar: ids, in the order the menu shows them). Choosing the bar is the player's. ----
export function knownSkills(h) {
  return [...CLASSES[h.cls].skills.filter((s) => h.lvl >= s.lvl), ...treeFor(h).grants.map((id) => TREE_SKILLS[id]).filter(Boolean), ...(h.spells || []).map((id) => SPELLS[id]).filter(Boolean)];
}
export function heroSkills(h) {
  const known = new Map(knownSkills(h).map((s) => [s.id, s])), rules = wornRules(h);
  return (h.bar || []).map((id) => known.get(id)).filter(Boolean).slice(0, BAR_SIZE).map((s) => shapeSkill(s, h, rules));
}
/** A skill as this hero has it: their rank on it (data/mods.js), then what their gear's rules do to it. */
export const skillAsHad = (h, s) => shapeSkill(s, h, wornRules(h));
/** Whatever is known and not on the bar goes on it while there is room (`best`: for someone arriving grown, their
 * eight highest). Past eight, a new skill waits for the player. Returns how many are known and left off. */
export function fillBar(h, best = false) {
  const known = knownSkills(h), ids = new Set(known.map((s) => s.id));
  h.bar = (h.bar || []).filter((id) => ids.has(id));
  const rest = known.filter((s) => !h.bar.includes(s.id));
  if (best) rest.sort((a, b) => b.lvl - a.lvl);
  while (h.bar.length < BAR_SIZE && rest.length) h.bar.push(rest.shift().id);
  if (best) h.bar.sort((a, b) => known.findIndex((s) => s.id === a) - known.findIndex((s) => s.id === b));
  return rest.length;
}
export const offBar = (h) => knownSkills(h).length - heroSkills(h).length;

// Returns the levels gained.
export function gainXp(h, n) {
  if (h.lvl >= MAX_LEVEL) { h.xp = 0; return 0; }
  h.xp += Math.max(0, Math.round(n));
  let ups = 0;
  while (h.lvl < MAX_LEVEL && h.xp >= xpNeed(h.lvl)) { h.xp -= xpNeed(h.lvl); h.lvl++; ups++; }
  if (ups) { fillBar(h); const s = heroStats(h); h.hp = s.hp; h.mp = CLASSES[h.cls].resource === 'rage' ? 0 : s.mp; }
  return ups;
}
/** More points for the tree than levels give: a quest's reward, a first lord. */
export function grantPoints(hero, n = 1) { hero.pts = (hero.pts || 0) + n; return hero.pts; }
export function grantPointsAll(st, n = 1) { for (const h of Object.values(st.heroes)) grantPoints(h, n); }
/** What is waiting on the player for this hero: { pts, up (pieces in the bag better than what is on), off (skills
 * known and not on the bar, never yet looked at) }. The HUD's badges and auto-play's reminders read it. */
export function chores(st, h) {
  return { pts: pointsLeft(h), up: st.bag.filter((it) => upgradeSlot(h, it)).length, off: Math.max(0, skillsOpen(h) - (h.seenSkills ?? skillsOpen(h))), aug: augsFree(h) };
}

export function newState({ name, cls, g }) {
  const st = {
    v: 2, name, gold: 120, heroes: {}, party: ['lead'], reserve: [], bag: [], bagSize: 24,
    gems: {}, consum: { potion: 3, ether: 1, tonic: 1 }, quests: {}, kills: {}, slain: {}, opened: {}, met: {},
    pos: null, dpad: 'A', auto: false, day: 1, flags: {}, stock: {},
  };
  st.heroes.lead = newHero('lead', { name, cls, g });
  return migrate(st);
}
export const lead = (st) => st.heroes[st.party[0]];
export const partyHeroes = (st) => st.party.map((id) => st.heroes[id]);
export const hasHero = (st, heroId) => !!st.heroes[heroId];

// Whoever joins comes a level under the leader, dressed for it, with their points to spend.
export function recruit(st, heroId) {
  if (st.heroes[heroId]) return null;
  const h = heroFromCast(heroId, Math.max(1, lead(st).lvl - (heroId === 'lisandra' ? 0 : 1)));
  st.heroes[heroId] = h;
  (st.party.length < PARTY_MAX ? st.party : st.reserve).push(heroId);
  if (heroId !== 'lisandra') fresh(st).heroes[heroId] = 1;
  wearers(st);
  return h;
}

export function restAll(st) {
  autoCut(st);
  for (const h of Object.values(st.heroes)) { const s = heroStats(h); h.hp = s.hp; h.mp = CLASSES[h.cls].resource === 'rage' ? 0 : s.mp; }
}

// ---- quests ----
export function startQuest(st, id) { if (!st.quests[id]) { st.quests[id] = { state: 'active', n: 0 }; fresh(st).quests[id] = 'new'; } }
export function questProgress(st, q) {
  const s = st.quests[q.id];
  if (!s) return 0;
  if (q.recruit) return Math.min(q.recruit, st.party.length);
  return Math.min(q.need, s.n);
}
export const questNeed = (q) => q.recruit || q.need;
export const questReady = (st, q) => st.quests[q.id]?.state === 'active' && questProgress(st, q) >= questNeed(q);
export function noteKill(st, zombieId) {
  st.kills[zombieId] = (st.kills[zombieId] || 0) + 1;
  // (enough of a kind down and it is written up: camp.js, the bestiary)
  const rank = studyUp(st, zombieId);
  if (rank) { setBoons(st); const z = ZOMBIES.find((k) => k.id === zombieId); if (z) note(st, 'quest', `The bestiary has the ${z.name} written up: study ${rank}.`); }
  for (const q of QUESTS) {
    const s = st.quests[q.id];
    if (s && s.state === 'active' && q.kill && (q.kill === 'any' || q.kill === zombieId)) s.n++;
  }
}

// ---- save ----
export function save(st) {
  // (the dots of things that are gone go with them)
  if (st.fresh?.items) { const have = new Set(st.bag.map((it) => it.uid)); for (const id in st.fresh.items) if (!have.has(id)) delete st.fresh.items[id]; }
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(st)); } catch (e) { console.warn('save failed', e); }
}
export function load() {
  try { const s = localStorage.getItem(SAVE_KEY); return s ? migrate(JSON.parse(s)) : null; } catch { return null; }
}
/** Who the finds lean to (items.js): the classes in the line now. */
export const wearers = (st) => setWearers((st.party || []).map((id) => st.heroes[id]?.cls).filter(Boolean));
/** A save from before any of these were kept is given them, so nothing has to ask whether they're there. */
export function migrate(st) {
  ordersOf(st); fresh(st); campDefaults(st);
  st.chron ||= []; st.chronN ||= st.chron.length; st.chronSeen ??= st.chronN;
  st.rivals ||= {}; st.boons ||= []; st.dread ||= 0; st.stats ||= { fights: 0, won: 0, lost: 0 };
  st.opts ||= {}; st.opts.diff ||= 'fair';
  st.zone ||= 'hollow'; st.zones ||= {};                   // (the world's zones: game/travel.js)
  st.presets ||= [];                                       // (lines saved under a name: the Party screen's Roster, ui/partyui.js)
  st.chainOrder ||= [];                                    // (the order the four roads were taken in: world/zones.js settleLevels)
  for (const id in st.zones) st.zones[id].fog ??= '';      // (the ground seen there, for the map: ui/map.js)
  st.story ||= { q: {}, flags: {}, items: {}, bosses: {}, seen: {}, lore: {}, picks: [], kills: { ...(st.kills || {}) } };   // (the story: game/quests.js)
  setBoons(st);
  for (const h of Object.values(st.heroes)) {
    h.stance ||= defaultStance(h.cls);
    h.spells ||= []; h.pts ||= 0; h.gambits ||= []; h.augs ||= {};       // (augs: a rank on a skill, data/mods.js)
    if (!h.tree?.length) h.tree = [startOf(h.cls)];
    // (a save from before the bar: whoever knew eight or fewer keeps them all; the rest the first eight)
    if (!h.bar) { h.bar = []; fillBar(h); }
    h.seenSkills ??= skillsOpen(h);
    // (numbers moved under an old save: nobody wakes with more life than they have)
    const s = heroStats(h); if (h.hp > s.hp) h.hp = s.hp; if (h.mp > s.mp) h.mp = s.mp;
  }
  wearers(st);
  st.v = 2;
  return st;
}
export function wipe() { try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to wipe */ } }
export { findSkill };
