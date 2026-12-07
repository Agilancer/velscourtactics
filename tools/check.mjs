// Sanity checks that need no browser: the world builds, every class and item is well formed.
import { buildWorld, recruitSpots, zoneSpot, REGIONS, TOWN, N } from '../src/world/map.js';
import { CLASSES, CLASS_IDS, SPELLS, SUMMONS, STATUS, SKILL_LEVELS, COMBOS, TREE_SKILLS, BAR_SIZE } from '../src/data/classes.js';
import { WEAPONS, ARMORS, TIERS, RARITY, GEM_GRADES, GEM_LEVEL, makeItem, itemName, itemStats, itemLevel, tierForLevel, temper, rollLoot } from '../src/data/items.js';
import { ZOMBIES, QUESTS, zombieStats, LORD_KIT, KIND, RIVAL_NAMES, ELITE } from '../src/data/enemies.js';
import { MAX_LEVEL, xpNeed, growth, DIFFS } from '../src/data/scale.js';
import { NODES, EDGES, NODE, ADJ, STARTS, KEYSTONES, treeSum, pathTo, allocate, canRefund, pointsLeft, autoBuild } from '../src/data/tree.js';
import { CAMP, EXPEDS, campDefaults, campSum, expedSpoils } from '../src/game/camp.js';
import * as CAST from '../src/data/cast.js';
import { STANCES, ERRANDS, ERRAND_ORDER, DESTS, PURSES, BOONS, GOALS, WHENS, DOS, LOOTS, NERVES, ordersOf } from '../src/game/doctrine.js';
const { FOLK, HEROES, BANTER, STRAYS } = CAST;
import { newState, heroStats, recruit, heroSkills, knownSkills, kitFor, canEquip, gainXp, migrate, grantPoints, SLOTS } from '../src/game/party.js';
import { readFileSync } from 'fs';
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.error('FAIL', m); } };
const w = buildWorld();
console.log('trees', w.trees.length, 'packs', w.packs.length, 'foes', w.packs.reduce((a, p) => a + p.members.length, 0), 'chests', w.chests.length, 'start', w.start);
const kinds = new Set(w.packs.flatMap((p) => p.members.map((m) => m.kind)));
// (the Hollow's map holds the kinds it was made with; those added since are out in the zones: checked with them, below)
const HOLLOW_KINDS = 26;
ok(kinds.size === HOLLOW_KINDS, 'every kind of the Hollow’s dead is out there: ' + [...kinds].sort((a, b) => a - b));
ok(w.places.length === 5, 'four ruins and the oasis: ' + w.places.map((p) => p.name));
for (const p of w.packs) for (const m of p.members) ok(ZOMBIES[m.kind] && w.reach[w.I(m.x, m.z)] && w.walkable(m.x, m.z), `pack member at ${m.x},${m.z} stands where it can be reached`);
for (const c of w.chests) { let near = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (w.reach[w.I(c.x + dx, c.z + dz)]) near = true; ok(near || !c.id.startsWith('place'), 'chest can be opened: ' + c.id); }
const woods = w.packs.filter((p) => !p.crypt);
const woodKinds = new Set(woods.flatMap((p) => p.members.map((m) => m.kind)));
console.log('kinds in the woods', ZOMBIES.map((z, k) => `${z.id} ${woods.reduce((a, p) => a + p.members.filter((m) => m.kind === k).length, 0)}`).join(', '));
ZOMBIES.slice(0, HOLLOW_KINDS).forEach((z, k) => ok(z.boss ? !woodKinds.has(k) : woodKinds.has(k), z.boss ? `${z.id} keeps to the crypt` : `${z.id} is in the woods`));
for (const z of ZOMBIES) {
  for (const s of z.skills) {
    ok(['phys', 'magic', 'debuff', 'heal', 'buff', 'summon', 'wall'].includes(s.kind) && (s.kind !== 'debuff' || s.st || s.mark) && (s.kind !== 'wall' || (s.at === 'tile' && s.wall?.n >= 1 && s.wall.turns >= 1)), `${z.id} ${s.id} is something Battle knows how to do`);
    for (const st of [s.st, s.st2]) if (st) ok(STATUS[st[0]], `${z.id} ${s.id} status ${st[0]}`);
    if (s.kind === 'summon') ok(KIND[s.call] != null && !ZOMBIES[KIND[s.call]].lord && !ZOMBIES[KIND[s.call]].boss && s.lvl, `${z.id} ${s.id} calls up one of the dead`);
    if (s.kind === 'heal') ok(s.pow > 0 || s.healPct > 0, `${z.id} ${s.id} mends something`);
    if (s.kind === 'buff') ok(s.st, `${z.id} ${s.id} does something for them`);
    if (s.zone) ok(s.zone.turns > 0 && s.zone.pow > 0, `${z.id} ${s.id} zone`);
  }
  // (whatever its level, it has something to hit with)
  ok(z.skills.some((s) => (s.lvl || 1) <= 1 && (s.kind === 'phys' || s.kind === 'magic')), `${z.id} can strike at level 1`);
  ok(Array.isArray(z.weak) && Array.isArray(z.resist) && !z.weak.some((e) => z.resist.includes(e)), `${z.id} weak and resist`);
}
for (const id in ELITE) ok(ELITE[id].name, 'elite ' + id);
// the crypt: walkable to, in by the gate, its keeper on the dais, nothing in it seeing out through a wall
const c = w.crypt;
console.log('crypt at', c.x, c.z, 'gate', c.gate, 'chest', c.chest.x, c.chest.z);
ok(Math.hypot(c.x - TOWN.cx, c.z - TOWN.cz) > 45, 'the crypt is far from the Hollow');
for (const [x, z, what] of [[c.gate.x, c.gate.z + 3, 'the way to the gate'], [c.gate.x, c.gate.z, 'the gate'], [c.x, c.z + 4, 'the yard'], [c.x, c.z, 'the dais'], [c.chest.x, c.chest.z + 1, 'the chest']]) ok(w.reach[w.I(x, z)], `${what} can be reached on foot`);
ok(w.chests.some((ch) => ch.id === c.chest.id) && !w.walkable(c.chest.x, c.chest.z), 'the crypt has its chest');
const cp = w.packs.find((p) => p.crypt);
ok(cp && cp.members.some((m) => ZOMBIES[m.kind].boss), 'the Bone Golem keeps the crypt');
for (let z = 0; z < w.N; z++) for (let x = 0; x < w.N; x++) {
  if (!w.reach[w.I(x, z)] || Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) <= c.r || (Math.abs(x - c.gate.x) <= 1 && z - c.gate.z >= 0 && z - c.gate.z <= 1)) continue;
  // a crypt member can stand anywhere on the dais (it can't step down off it to wander)
  for (const m of cp.members) for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    if (Math.hypot(c.x + dx - x, c.z + dz - z) <= ZOMBIES[m.kind].sight) { ok(false, `${x},${z} outside the crypt is in sight of the dais`); dz = dx = 9; }
  }
}
// one walk in: the gate's tiles are open, the wall either side is not
ok(w.walkable(c.gate.x - 1, c.gate.z) && w.walkable(c.gate.x + 1, c.gate.z) && !w.walkable(c.gate.x - 2, c.gate.z) && !w.walkable(c.gate.x + 2, c.gate.z), 'the gate is three tiles wide in a wall');
ok(w.reach[w.I(TOWN.cx, TOWN.cz + 1)], 'the square can be reached from the start');
for (const edge of [[w.start.x, N - 2], [TOWN.cx, 1], [N - 2, TOWN.cz], [1, TOWN.cz]]) { let hit = false; for (let d = -8; d <= 8; d++) { if (w.reach[w.I(edge[0] + (edge[1] === N - 2 || edge[1] === 1 ? d : 0), edge[1] + (edge[0] === N - 2 || edge[0] === 1 ? d : 0))]) hit = true; } ok(hit, 'road reaches edge ' + edge); }
ok(CLASS_IDS.length === 17, 'seventeen classes');
for (const id in CLASSES) {
  const C = CLASSES[id];
  ok(C.skills.length === SKILL_LEVELS.length && SKILL_LEVELS.length >= 16, id + ' has sixteen skills');
  if (C.points) ok(C.skills.some((s) => s.spend), id + ' has something to spend its points on');
  if (!C.hidden) ok(C.skills.map((s) => s.lvl).join() === SKILL_LEVELS.join(), `${id} opens a skill at each of ${SKILL_LEVELS}`);
  for (const wk of C.weapon) ok(WEAPONS[wk], id + ' weapon ' + wk); ok(ARMORS[C.armor], id + ' armor');
}
// what the player reads is this game's own: no skill keeps a name lifted from another game (ids may)
const LIFTED = /^(lay on hands|consecration|divine storm|judgment|living bomb|frost nova|ice lance|frozen orb|combustion|deep freeze|armageddon|army of the dead|death grip|death coil|death strike|obliterate|remorseless winter|anti-magic shell|gorefiend.s grasp|soul reaper|apocalypse|bone spear|corpse explosion|bone armor|raise skeleton|raise ghoul|multi-?shot|strafe|explosive trap|bloodlust|windfury totem|healing totem|searing totem|earth shock|lava burst|rebirth|spirit walk|gungnir|vanish|eviscerate|shadow ?step|smoke bomb|shield slam|renew|starfall|icebound fortitude|blood boil|frost strike|chains of ice|plague strike|defile|pandemic|locust swarm|blade barrier|war cry|leap attack|rallying cry|whirlwind|heroic leap|fist of the heavens|guardian angel|holy shield|crusader.s charge|sanctuary|conviction|nevermore|bullet hell|blast tags)$/i;
for (const id in CLASSES) for (const s of CLASSES[id].skills) ok(!LIFTED.test(s.name), `${id} ${s.id}: "${s.name}" is another game's name`);
// every skill is something Battle knows how to do, and everything it names exists
const seen = new Set();
for (const s of [...Object.values(CLASSES).flatMap((C) => C.skills), ...Object.values(SPELLS), ...Object.values(TREE_SKILLS)]) {
  const t = 'skill ' + s.id;
  ok(!seen.has(s.id), t + ' has an id of its own'); seen.add(s.id);
  ok(['phys', 'magic', 'heal', 'buff', 'debuff', 'summon', 'trap', 'cleanse', 'revive', 'tempo', 'wall'].includes(s.kind), t + ' kind ' + s.kind);
  ok(s.desc && s.name && s.cost >= 0, t + ' is named and told');
  ok(['enemy', 'ally', 'self', 'tile', 'fallen'].includes(s.at), t + ' aimed at ' + s.at);
  ok(Array.isArray(s.r) && s.r[0] <= s.r[1] && s.aoe >= 0, t + ' range and blast');
  for (const st of [s.st, s.st2, s.self]) if (st) ok(STATUS[st[0]] && st[1] > 0 && st[2] > 0 && st[2] <= 1, `${t} status ${st}`);
  if (s.kind === 'debuff') ok(s.st || s.delay || s.mark, t + ' does something to them');
  if (s.kind === 'buff') ok(s.st || s.shield || s.tempo, t + ' does something for them');
  // the second eight's fields (battle.js does each; tactics.js scores and words each)
  if (s.kind === 'wall') ok(s.at === 'tile' && s.wall?.n >= 1 && s.wall.turns >= 1, t + ' wall');
  if (s.zone) ok(s.zone.turns >= 1 && s.zone.pow > 0 && s.zone.r >= 0 && (!s.zone.st || STATUS[s.zone.st[0]]) && ['phys', 'magic', 'heal'].includes(s.kind), t + ' zone');
  if (s.shield) ok(s.shield > 0, t + ' shield');
  if (s.mark) ok(s.mark[0] >= 1 && s.mark[1] > 0 && ['phys', 'magic', 'debuff'].includes(s.kind), t + ' mark');
  if (s.pullAll) ok(s.pullAll >= 1 && ['phys', 'magic'].includes(s.kind) && s.at === 'enemy', t + ' draws them in');
  if (s.beam) ok(s.shape === 'line', t + ' beam is a line');
  if (s.leap) ok(s.at === 'tile' && s.aoe >= 1 && ['phys', 'magic'].includes(s.kind) && s.r[0] >= 1, t + ' leap');
  if (s.charge) ok(s.charge > 1 && ['phys', 'magic'].includes(s.kind) && s.at === 'enemy', t + ' held blow');
  if (s.echo) ok(s.echo > 0 && s.echo < 1 && ['phys', 'magic'].includes(s.kind), t + ' echo');
  if (s.cd) ok(s.cd >= 1 && s.cd <= 8, t + ' cooldown');
  if (s.healPct) ok(s.healPct > 0 && s.healPct <= 0.6, t + ' share of life');
  if (s.kind === 'summon') ok(SUMMONS[s.summon] && s.at === 'tile', t + ' summons ' + s.summon);
  if (s.kind === 'trap') ok(s.trap && s.trap.pow > 0 && s.at === 'tile' && (!s.trap.st || STATUS[s.trap.st[0]]), t + ' trap');
  if (s.kind === 'revive') ok(s.at === 'fallen' && s.pow > 0, t + ' stands up the fallen');
  if (s.kind === 'tempo') ok(s.at === 'ally' && s.tempo > 0, t + ' brings a turn forward');
  if (s.blink) ok(s.at === 'tile' && s.r[0] >= 1, t + ' steps to a tile');
  if (s.shape) ok(['line', 'cone'].includes(s.shape) && !s.aoe && s.at === 'enemy', t + ' shape ' + s.shape);
  if (s.push || s.pull) ok(!(s.push && s.pull) && ['phys', 'magic'].includes(s.kind), t + ' pushes or pulls');
  if (s.chain) ok(s.chain > 0 && !s.aoe, t + ' chains');
  if (s.dash) ok(s.dash === true || s.dash === 'behind', t + ' dash');
  if (s.hpCost) ok(s.hpCost > 0 && s.hpCost < 0.5, t + ' life cost');
}
for (const k in SUMMONS) { const d = SUMMONS[k]; ok(['phys', 'magic', 'heal', 'buff'].includes(d.kind) && d.r[0] <= d.r[1] && (d.kind !== 'buff' || STATUS[d.st?.[0]]), 'summon ' + k); }
for (const f of FOLK) {
  if (f.hero) ok(HEROES[f.hero], 'hero ' + f.hero);
  if (f.zone) ok(!f.land && !f.at, `${f.id} waits in a zone, and only there`);         // (checked with the zones, below)
  else if (f.land) ok(REGIONS.some((R) => R.id === f.land), `${f.id} stands in a land there is (${f.land})`);
  else if (typeof f.at === 'string') ok(w.buildings.find((b) => b.id === f.at), 'building ' + f.at);
  else ok(w.walkable(f.at[0], f.at[1]), `${f.id} stands on a free tile ${f.at}`);
}
// the recruits out in the lands each have a tile of their own, on ground the start can reach
REGIONS.forEach((R, reg) => {
  const n = FOLK.filter((f) => f.land === R.id).length;
  if (!n) return;
  const spots = recruitSpots(w, reg, n);
  ok(spots.length === n, `${R.id} has room for its ${n} recruits (${spots.length})`);
  for (const [x, z] of spots) ok(w.walkable(x, z) && w.reach[w.I(x, z)], `${R.id} recruit at ${x},${z} can be walked to`);
});
// a recruit's body is one the manifest has
const MANIFEST = JSON.parse(readFileSync(new URL('../assets/models/manifest.json', import.meta.url), 'utf8'));
for (const id in HEROES) if (HEROES[id].model) ok(MANIFEST[HEROES[id].model], `${id} wears ${HEROES[id].model}`);
// the recruits past the Hollow (FOLK `zone`): one in every zone but the Hollow and the Long Dark, three down the Long Dark,
// each in one of bm's hero bodies of their build and colours there are, and none of them saying anything of the other side
{ const { ZONES, ZONE } = await import('../src/world/zones.js');
  const dye = readFileSync(new URL('../src/gfx/dye.js', import.meta.url), 'utf8'), from = dye.indexOf('export const PALETTES');
  const PALETTES = new Set([...dye.slice(from, dye.indexOf('};', from)).matchAll(/(\w+):\s*\{/g)].map((m) => m[1]));
  const zf = FOLK.filter((f) => f.zone), here = (id) => zf.filter((f) => f.zone === id).length;
  for (const z of ZONES) if (z.id !== 'hollow' && z.id !== 'longdark') ok(here(z.id) === 1, `one recruit waits in ${z.id} (${here(z.id)})`);
  ok(zf.filter((f) => f.zone === 'longdark').map((f) => f.depth).sort((a, b) => a - b).join() === '5,10,20', 'three recruits wait down the Long Dark, on floors 5, 10 and 20');
  for (const f of zf) {
    const h = HEROES[f.hero], z = ZONE[f.zone];
    ok(z && f.zone !== 'hollow' && (f.zone === 'longdark' ? Number.isInteger(f.depth) && f.depth >= 1 : f.depth == null), `${f.id} waits in a zone there is (${f.zone}${f.depth ? '@' + f.depth : ''})`);
    if (!h) continue;
    ok(CLASS_IDS.includes(h.cls) && h.cls !== 'doorkeeper', `${f.id}: one of the classes`);
    ok(MANIFEST[h.model] && /^hero_\w+_([mf])\d$/.exec(h.model)?.[1] === h.g, `${f.id} wears one of bm's hero bodies of their build (${h.model}, ${h.g})`);
    ok(PALETTES.has(h.palette), `${f.id}'s colours are a palette there is (${h.palette})`);
    ok(h.ask && h.join && h.barks?.length >= 2 && h.barks.length <= 3 && h.win?.length === 2, `${f.id}: an ask, a join, two or three barks, two wins`);
    const said = [h.name, h.title, h.ask, h.join, ...h.barks, ...h.win];
    ok(!said.some((l) => /velscour|tessariel/i.test(l)), `${f.id} names neither of them`);
    if (z?.tag === 'v') ok(!said.some((l) => /\bbells?\b|\bringers?\b|\bbelfr/i.test(l)), `${f.id}: nothing of the ringers in a place of the king's`);
    if (z?.tag === 't') ok(!said.some((l) => /\bkings?\b|\bking’s\b|\bcrown\b|\bthrones?\b/i.test(l)), `${f.id}: nothing of the king where a bell hangs`);
  }
  // nobody in one of bm's bodies wears the same one in the same colours as another
  const worn = new Map();
  for (const id in HEROES) { const h = HEROES[id]; if (!h.palette) continue; const k = h.model + ' in ' + h.palette; ok(!worn.has(k), `${id} and ${worn.get(k)} both wear ${k}`); worn.set(k, id); } }
for (const q of QUESTS) if (q.kill && q.kill !== 'any') ok(ZOMBIES.find((z) => z.id === q.kill), 'quest kind ' + q.kill);
const st = newState({ name: 'Test', cls: 'paladin', g: 'm' });
for (const h in HEROES) recruit(st, h);
for (const h of Object.values(st.heroes)) { const s = heroStats(h); ok(s.hp > 0 && s.atk > 0 && heroSkills(h).length >= 1, h.name + ' stats'); }
console.log('paladin L1', heroStats(st.heroes.lead), 'shambler L1', zombieStats(0, 1), 'brute L9', zombieStats(4, 9), 'bone golem L11', zombieStats(ZOMBIES.findIndex((z) => z.boss), 11));
console.log(itemName(makeItem('sword', 2, 3)), itemStats(makeItem('plate', 1, 1)));
// ---- what auto-play and the fights are told by: combos, lords' kits, stances, orders, boons, banter ----
for (const c of COMBOS) ok(STATUS[c.need] && c.mult > 1 && typeof c.when === 'function' && (!c.st || STATUS[c.st[0]]) && (!c.spread || STATUS[c.spread[0]]), 'combo ' + c.id);
for (const z of ZOMBIES) if (z.lord || z.boss) ok(LORD_KIT[z.id], z.id + ' has a lord\'s kit');
for (const id in LORD_KIT) {
  const k = LORD_KIT[id];
  ok(KIND[id] != null && k.big.pow > 1 && k.big.aoe >= 1 && k.cry.length === 3 && STATUS[k.hazard] && (!k.big.st || STATUS[k.big.st[0]]), 'lord kit ' + id);
  for (const a of k.adds) ok(KIND[a] != null && !ZOMBIES[KIND[a]].lord, `${id} calls ${a}`);
}
ok(new Set(RIVAL_NAMES).size === RIVAL_NAMES.length && RIVAL_NAMES.length >= 12, 'rival names');
for (const id in STANCES) ok(['dmg', 'kill', 'heal', 'safe', 'ward', 'thrift'].every((k) => typeof STANCES[id][k] === 'number') && STANCES[id].desc, 'stance ' + id);
ok(ERRAND_ORDER.length === Object.keys(ERRANDS).length && ERRAND_ORDER.every((k) => ERRANDS[k]), 'every errand has its place in the order');
ok(DESTS.length === REGIONS.length + 2 && PURSES.length >= 2 && LOOTS.length >= 3 && NERVES.every((n) => n.elite > 0), 'somewhere to go, what the purse is for, what is picked up');
ok(Object.keys(WHENS).length >= 5 && Object.keys(DOS).length >= 6 && Object.values(DOS).every((d) => d.name && d.desc), 'gambits');
{ const o = ordersOf({ orders: { prio: ['hunt', 'nonsense'], dest: 'nowhere' } }); ok(o.prio.length === ERRAND_ORDER.length && o.prio[0] === 'hunt' && o.dest === 'fair', 'orders mend themselves'); }
ok(new Set(BOONS.map((b) => b.id)).size === BOONS.length && BOONS.every((b) => b.add || b.gold || b.consum), 'boons');
for (const k of ['rout', 'ambush', 'courier', 'rescue', 'holdout', 'gate']) ok(GOALS[k], 'fight kind ' + k);
for (const ev of ['walk', 'seen', 'grave', 'easy', 'kill', 'crit', 'low', 'down', 'healed', 'combo', 'windup', 'call', 'won', 'close', 'lost', 'rival', 'rivalDown', 'chest', 'rest', 'shop', 'dread', 'lord', ...REGIONS.map((R) => R.id)])
  ok(BANTER[ev] && (Array.isArray(BANTER[ev]) ? BANTER[ev].length : BANTER[ev].any?.length), 'banter for ' + ev);
for (const k in BANTER.walk) ok(k === 'any' || HEROES[k] || CLASSES[k], 'banter.walk.' + k + ' is somebody');
ok(STRAYS.length >= 3 && STRAYS.every((d) => d.name && d.cry && d.thanks && CLASSES[d.look.cls]), 'strays');
// the V and T rule: nothing said anywhere names both of them
(function both(v, where) {
  if (typeof v === 'string') ok(!(/velscour/i.test(v) && /tessariel/i.test(v)), 'a line names both V and T: ' + where);
  else if (v && typeof v === 'object') for (const k in v) both(v[k], where + '.' + k);
})({ ...CAST, QUESTS, LORD_KIT }, 'data');
// ---- levels to 200: the curve, the kit, the tree, the camp ----
ok(MAX_LEVEL === 200, 'the cap is 200');
for (let L = 1; L < MAX_LEVEL; L++) ok(xpNeed(L + 1) > xpNeed(L) && growth(L + 1) > growth(L), 'the curve climbs at ' + L);
for (const d of DIFFS) ok(d.hp > 0 && d.atk > 0 && d.xp > 0 && d.desc, 'difficulty ' + d.id);
for (const L of [1, 50, 100, 150, 200, 230]) for (let k = 0; k < ZOMBIES.length; k++) { const s = zombieStats(k, L); ok(s.hp > 0 && s.atk > 0 && s.xp > 0 && Number.isFinite(s.hp + s.atk + s.def + s.res), `${ZOMBIES[k].id} at ${L}`); }
ok(zombieStats(0, 200).hp > zombieStats(0, 100).hp * 2 && zombieStats(0, 100).hp > zombieStats(0, 30).hp * 2, 'the dead get harder the further out');
ok(TIERS.length >= 20 && TIERS[0].lvl === 1 && TIERS[TIERS.length - 1].lvl <= MAX_LEVEL && TIERS.every((t, i) => !i || (t.lvl > TIERS[i - 1].lvl && t.mult > TIERS[i - 1].mult)), 'gear tiers climb to the cap');
ok(RARITY.length >= 6 && GEM_GRADES.length === GEM_LEVEL.length, 'rarities and gem grades');
{ const it = makeItem('sword', 3, 2), was = itemStats(it).atk; ok(temper(it) && it.tier === 4 && itemStats(it).atk > was, 'a piece can be tempered up a tier'); }
for (const L of [1, 60, 200]) { const l = rollLoot(L, Math.random, { sure: true, luck: 2 }); ok(l.items.length === 1 && l.gold > 0 && itemLevel(l.items[0]) <= L, 'loot at ' + L); }
// everyone starts dressed for their level, with a bar of skills, and can wear what they are given
for (const id of CLASS_IDS) for (const L of [1, 40, 120, 200]) {
  const h = kitFor({ id: 't', cls: id, lvl: L, equip: {}, spells: [], tree: [STARTS[id]], pts: 0 }, L, 1);
  ok(h.equip.weapon && h.equip.armor && h.equip.helm && (h.equip.ring1 || h.equip.amulet), `${id} at ${L} has a starter kit`);
  for (const sl of SLOTS) if (h.equip[sl]) ok(canEquip(h, h.equip[sl]), `${id} at ${L} can wear their ${sl}`);
}
{ const s2 = newState({ name: 'T', cls: 'wizard', g: 'f' }), h = s2.heroes.lead;
  ok(heroSkills(h).length === 1 && h.bar.length === 1, 'a new hero has one skill on the bar');
  gainXp(h, 1e12); ok(h.lvl === MAX_LEVEL && knownSkills(h).length === 16 && heroSkills(h).length === BAR_SIZE, 'at the cap: sixteen known, eight on the bar');
  ok(pointsLeft(h) === MAX_LEVEL - 1, 'a point a level'); grantPoints(h, 3); ok(pointsLeft(h) === MAX_LEVEL + 2, 'and what quests add');
  const bare = heroStats(h).mag; autoBuild(h, CLASSES); ok(pointsLeft(h) === 0 && heroStats(h).mag > bare * 1.3, 'the tree makes a wizard a better one');
  // an old save: no tree, no bar, no camp
  const old = JSON.parse(JSON.stringify(s2)); for (const o of Object.values(old.heroes)) { delete o.tree; delete o.bar; delete o.pts; delete o.gambits; } delete old.camp; delete old.relics; delete old.opts;
  migrate(old); ok(old.heroes.lead.tree.length === 1 && old.heroes.lead.bar.length === BAR_SIZE && old.relics === 0 && old.opts.diff === 'fair', 'an old save is given what it lacks'); }
// the tree: one web, every class with a start, nothing cut off, every keystone a rule or a skill
ok(NODES.length >= 400, `the tree has ${NODES.length} nodes`);
ok(new Set(NODES.map((n) => n.id)).size === NODES.length, 'tree ids are their own');
for (const id of [...CLASS_IDS, ...Object.keys(CLASSES)]) ok(STARTS[id] && NODE.get(STARTS[id]).kind === 'start', id + ' has a place to start on the tree');
{ const seenN = new Set([NODES[0].id]), q = [NODES[0].id]; for (let i = 0; i < q.length; i++) for (const nb of ADJ.get(q[i])) if (!seenN.has(nb)) { seenN.add(nb); q.push(nb); }
  ok(seenN.size === NODES.length, `the tree is one web (${seenN.size} of ${NODES.length} reached)`); }
for (const n of NODES) {
  ok(ADJ.get(n.id).length >= 1, 'no orphan: ' + n.id);
  ok(n.name && Number.isFinite(n.x + n.y) && ['start', 'small', 'notable', 'keystone'].includes(n.kind), 'node ' + n.id);
  if (n.ks) ok(KEYSTONES[n.ks], `keystone ${n.id} rule ${n.ks}`);
  if (n.grant) ok(TREE_SKILLS[n.grant], `node ${n.id} teaches ${n.grant}`);
  if (n.kind !== 'start') ok(n.ks || n.grant || Object.keys(n.add).length, 'node does something: ' + n.id);
}
for (const [a, b] of EDGES) ok(NODE.has(a) && NODE.has(b) && a !== b, `edge ${a} ${b}`);
for (const k in KEYSTONES) ok(NODES.some((n) => n.ks === k), 'keystone on the tree: ' + k);
for (const k in TREE_SKILLS) ok(NODES.some((n) => n.grant === k), 'tree skill is taught somewhere: ' + k);
{ const h = { cls: 'ninja', lvl: 30, tree: [STARTS.ninja], pts: 0 }, far = pathTo(h, STARTS.wizard);
  ok(far && far.length > 5 && allocate(h, far.slice(0, 3)) === 3 && !canRefund(h, h.tree[1]) && canRefund(h, h.tree[3]), 'paths, taking and giving back');
  ok(treeSum(h.tree).add && pointsLeft(h) === 26, 'points are counted'); }
// the camp
{ const cs = { heroes: { a: { lvl: 50 } }, reserve: ['a'], kills: {} }; campDefaults(cs); ok(cs.relics === 0 && cs.exped.length === 0, 'camp defaults');
  cs.camp = { whetstone: 2, cots: 1 }; const sum = campSum(cs); ok(sum.atkPct === 4 && sum.hpPct === 2, 'camp upgrades add up');
  for (const E of EXPEDS) { const sp = expedSpoils(cs, { hero: 'a', id: E.id }); ok(sp.gold > 0 && (sp.gems.length || sp.items.length || sp.xp), 'expedition ' + E.id); }
  for (const id in CAMP) ok(CAMP[id].max >= 1 && CAMP[id].desc(1), 'camp ' + id); }
// ---- the world's zones (world/zones.js, world/build.js): each one made and walked ----
{ const { ZONES, ZONE, CHAINS, PENDING, KINGS_MEN, BELLS, canEnter, zoneOf, instFor } = await import('../src/world/zones.js');
  const { buildZone } = await import('../src/world/build.js');
  const { kitPick, wallKeys } = await import('../src/world/kitmap.js'), kitUsed = new Set();
  const known = (id) => KIND[id] != null || PENDING[id];
  const say = console.warn; console.warn = () => {};                   // (kindOf says once which kinds are stand-ins: listed below instead)
  const pend = new Set(), out = new Set(w.packs.flatMap((p) => p.members.map((m) => m.kind))); let packs = 0;
  for (const z of ZONES) {
    ok(!(z.tag && !['v', 't'].includes(z.tag)), `${z.id}: tagged v or t or neither`);
    for (const id of [...z.foes, z.elite, z.boss?.kind].filter(Boolean)) { ok(known(id), `${z.id}: the kind ${id} exists or is pending`); if (KIND[id] == null) pend.add(id); }
    if (z.tag === 't') ok(!z.foes.some((f) => KINGS_MEN.includes(f)) && !KINGS_MEN.includes(z.boss?.kind), `${z.id}: none of the king's men where a bell hangs`);
    for (const e of z.exits) if (e.to !== z.id) ok(ZONE[e.to]?.exits.some((b) => b.to === z.id), `${z.id}: the way to ${e.to} comes back`);
    ok(z.pois.length >= 2 && z.pois.every((p) => p.id.startsWith(z.id + '.')), `${z.id}: its places are named`);
  }
  for (const b of BELLS) ok(ZONE[b]?.tag === 't', `a bell hangs in ${b}`);
  for (const c in CHAINS) for (let i = 1; i < CHAINS[c].length; i++) { const a = ZONE[CHAINS[c][i - 1].id || CHAINS[c][i - 1]], b = ZONE[CHAINS[c][i].id || CHAINS[c][i]]; ok(b.level[0] >= a.level[0] && b.level[1] >= a.level[1], `levels rise along the ${c} chain: ${a.id} to ${b.id}`); }
  for (const inst of [...ZONES.map((z) => (z.endless ? 'longdark@1' : z.id)), 'longdark@5', 'longdark@12', 'longdark@40']) {
    const w = buildZone(inst), z = w.zone, t0 = Date.now();
    const walk = []; for (let i = 0; i < w.N * w.N; i++) if (!w.block[i] && w.type[i] !== 25 && w.walkable(i % w.N, (i / w.N) | 0)) walk.push(i);
    if (inst !== 'hollow') ok(walk.every((i) => w.reach[i]), `${inst}: every tile that can be stood on can be reached (${walk.filter((i) => !w.reach[i]).length} cannot)`);
    ok(w.reach[w.I(w.start.x, w.start.z)], `${inst}: the way in is reached`);
    for (const e of w.exits) {
      ok(e.tiles.length && e.tiles.every((t) => w.reach[w.I(t.x, t.z)]) && w.reach[w.I(e.spawn.x, e.spawn.z)], `${inst}: the way to ${e.to} can be walked to`);
      if (inst !== 'hollow' && !z.endless && e.to !== 'longdark') ok(buildZoneOnce(e.to).exits.some((b) => instFor(b) === inst), `${inst}: ${e.to} has the way back`);
    }
    ok(w.exits.length === z.exits.length, `${inst}: an exit for every way out (${w.exits.length} of ${z.exits.length})`);
    ok(w.packs.every((p) => p.members.every((m) => w.reach[w.I(m.x, m.z)] && ZOMBIES[m.kind] && m.level >= 1)), `${inst}: the dead stand where they can be come at`);
    if (inst !== 'hollow') {
      const boss = w.packs.flatMap((p) => p.members).filter((m) => m.boss), landing = !z.endless || z.depth % 5 === 0;
      if (!landing) ok(!boss.length, `${inst}: no boss between the landings`);
      else ok(boss.length === 1 && w.arena && Math.hypot(boss[0].x - w.arena.x, boss[0].z - w.arena.z) <= (w.arena.r || 6) + 1, `${inst}: one boss, in its arena`);
      if (landing) ok(boss[0]?.level === Math.max(...w.packs.flatMap((p) => p.members.map((m) => m.level))), `${inst}: nothing outranks the boss`);
      // the dead grow with the walk in: the near third against the far third
      const far = (m) => w.dist[w.I(m.x, m.z)], all = w.packs.slice(1).map((p) => [far(p.members[0]), p.members[0].level]).sort((a, b) => a[0] - b[0]), third = Math.max(1, (all.length / 3) | 0);
      const mean = (l) => l.reduce((a, v) => a + v[1], 0) / l.length;
      ok(all.length < 6 || mean(all.slice(-third)) >= mean(all.slice(0, third)), `${inst}: the dead are stronger further in`);
      ok((w.waystone || !landing) && w.chests.length >= 1 && w.chests.every((c) => c.id.startsWith(inst + ':')), `${inst}: a waystone, and chests of its own`);
      ok(Object.keys(w.pois).length === z.pois.length || z.endless, `${inst}: its places are on the map`);
      ok(w.lights.length <= 400, `${inst}: lights (${w.lights.length})`);
    } else ok(w.waystone && w.exits.length === 6, 'the Hollow has its waystone and six ways out');
    packs += w.packs.length;
    for (const p of w.packs) for (const m of p.members) out.add(m.kind);
    // the prop kit: every piece placed (world/kitmap.js says which piece each thing is), and V's and T's apart
    const keys = new Set(wallKeys(w)); if (w.waystone) keys.add('travel_waystone');
    for (const p of w.kit) { const k = kitPick(p, w); if (k) keys.add(k[0]); }
    for (const k of keys) kitUsed.add(k);
    ok(!keys.has('keep_banner_red') || z.tag === 'v', `${inst}: V's banner only where the zone is V's`);
    ok(!['keep_banner_pale', 'plane_bell_frame', 'plane_great_bell'].some((k) => keys.has(k)) || z.tag === 't', `${inst}: T's bells and banners only where the zone is T's`);
    void t0;
  }
  function buildZoneOnce(id) { buildZoneOnce.c ||= {}; return (buildZoneOnce.c[id] ||= buildZone(id)); }
  // where the recruits past the Hollow stand (world/map.js zoneSpot): ground the way in reaches, clear of the dead and the arena
  for (const f of FOLK.filter((f) => f.zone && ZONE[f.zone])) {
    const inst = f.zone === 'longdark' ? 'longdark@' + f.depth : f.zone, zw = buildZoneOnce(inst), at = zoneSpot(zw);
    ok(at && zw.walkable(at[0], at[1]) && zw.reach[zw.I(at[0], at[1])], `${f.id} has a tile of their own in ${inst}`);
    if (!at) continue;
    const foe = Math.min(...zw.packs.flatMap((p) => p.members).map((m) => Math.hypot(m.x - at[0], m.z - at[1])));
    { let o = 0; for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if ((dx || dz) && zw.walkable(at[0] + dx, at[1] + dz)) o++;
      ok(o >= 6, `${f.id} stands on open ground in ${inst}, not in a way one tile wide (${o} of 8 round walkable)`);
      ok(typeof at[2] === 'string' && at[2].length > 0, `${f.id}'s place in ${inst} has a name for the Roster's hint`); }
    ok(foe >= 4 && !(zw.arena && Math.hypot(zw.arena.x - at[0], zw.arena.z - at[1]) <= (zw.arena.r || 7)) && !zw.exits.some((e) => e.tiles.some((t) => t.x === at[0] && t.z === at[1])), `${f.id} stands clear of the dead, the arena and the ways out in ${inst} (the dead ${foe.toFixed(1)} off)`);
  }
  console.warn = say;
  { const cat = JSON.parse(readFileSync(new URL('../assets/props/kit/catalog.json', import.meta.url), 'utf8')).map((e) => e.key), unused = cat.filter((k) => !kitUsed.has(k));
    ok(!unused.length, `every piece of the prop kit stands somewhere in the world: unused ${unused.length}: ${unused.join(', ')}`); }
  ok(ZOMBIES.every((z, k) => out.has(k)), 'every kind of the dead stands somewhere in the world: missing ' + ZOMBIES.filter((z, k) => !out.has(k)).map((z) => z.id));
  // the gates: nothing past the Hollow at the start; a road opens with its lord down; the debug flag opens all
  const st0 = { flags: {}, zones: {}, kills: {}, heroes: { a: { lvl: 1 } }, party: ['a'] };
  ok(ZONES.filter((z) => z.id !== 'hollow').every((z) => !canEnter(z.id, st0)) && canEnter('hollow', st0), 'a new game is kept to the Hollow');
  ok(canEnter('frostgate', { ...st0, kills: { warden: 1 } }) && !canEnter('karnhold', { ...st0, kills: { warden: 1 } }) && canEnter('karnhold', { ...st0, zones: { frostgate: { boss: true } } }), 'a road opens with its lord, the next zone with the last boss');
  ok(ZONES.every((z) => canEnter(z.id, { ...st0, flags: { openAll: true } })) && zoneOf('longdark@7').depth === 7, 'the debug flag opens everything');
  ok(ERRANDS.travel && ERRANDS.waystone, 'auto-play knows the roads');
  console.log('zones', ZONES.length, 'packs out in the world', packs, 'kinds still stand-ins:', [...pend].join(', ') || 'none'); }
// ---- the story (data/story*.js, game/quests.js): every quest's references resolve, and the rules for its words ----
{ const S = await import('../src/data/story.js');
  const { ZONE, ZONES, PENDING } = await import('../src/world/zones.js');
  const { QUESTS: STORY, QUEST, LORE, STORY_NPCS, STORY_ITEMS, OPENING_CHOICE, BOSS_LINES } = S;
  const TYPES = ['go', 'find', 'talk', 'kill', 'boss', 'bring', 'have', 'wait', 'choice'];
  const kindOk = (k) => k === 'any' || KIND[k] != null || PENDING[k] != null;
  // (the Hollow's ruins and square, and the story's own places in its pines, are found by the engine from its map:
  // game/quests.js locate, HOLLOW_SPOTS)
  const { HOLLOW_SPOTS } = await import('../src/game/quests.js');
  const poiOk = (p) => !!ZONE[p.split('.')[0]]?.pois.some((o) => o.id === p) || ['fort', 'court', 'abbey', 'halt', 'square', 'cellar', ...Object.keys(HOLLOW_SPOTS)].some((n) => p === 'hollow.' + n);
  { const { buildZone } = await import('../src/world/build.js'), { Quests } = await import('../src/game/quests.js'), hw = buildZone('hollow');
    const qs = new Quests({ world: hw, st: { zone: 'hollow' }, explore: null });
    for (const n in HOLLOW_SPOTS) { const p = qs.locate('hollow.' + n); ok(p && hw.reach[hw.I(p.x, p.z)] && !hw.inTown(p.x, p.z, 4), `the Hollow's place ${n} is somewhere the party can walk to, out in the pines (${p && [p.x, p.z]})`); } }
  ok(STORY.length === Object.keys(QUEST).length, 'story quest ids are unique');
  // what a condition may name: a choice and its options, a flag something sets, an item something gives
  const choices = {}, flags = new Set(), given = new Set(), takes = new Set();
  const addChoice = (c, where) => {
    ok(c.id && !choices[c.id], `${where}: a choice id of its own (${c.id})`); choices[c.id] = new Set(c.options.map((o) => o.id)); flags.add(c.id);
    ok(c.clock === undefined || c.clock === false, `${where}: a choice's clock is left alone or false`);
    for (const o of c.options) { for (const k in o.set || {}) flags.add(k); for (const k of [o.give].flat().filter(Boolean)) given.add(k); for (const k of [o.take].flat().filter(Boolean)) takes.add(k); }
  };
  addChoice(OPENING_CHOICE, 'the opening');
  for (const q of STORY) for (const st of q.steps) {
    for (const k in st.set || {}) flags.add(k);
    for (const k of [st.give].flat().filter(Boolean)) given.add(k);
    for (const k of [st.take].flat().filter(Boolean)) takes.add(k);
    if (st.choice) addChoice(st.choice, q.id);
  }
  for (const q of STORY) for (const k in q.reward?.set || {}) flags.add(k);
  const condOk = (c, where) => {
    if (!c) return;
    for (const t0 of c.split(/[|&]/)) {
      const t = t0.trim().replace(/^!/, '');
      const most = /^(\d+)\+:(.*)$/.exec(t);              // 'N+:a,b,c': at least N of them
      if (most) { const terms = most[2].split(',').map((x) => x.trim()).filter(Boolean); ok(+most[1] >= 1 && +most[1] <= terms.length, `${where}: ${t} asks for no more than it lists`); for (const x of terms) condOk(x, where); continue; }
      if (t.startsWith('hero:') || t.startsWith('has:')) ok(HEROES[t.split(':')[1]], `${where}: ${t} is one of the heroes`);
      else if (t.startsWith('done:')) ok(QUEST[t.slice(5)], `${where}: ${t} is a quest`);
      else if (t.startsWith('item:')) ok(given.has(t.slice(5)), `${where}: ${t} is given somewhere`);
      else if (t.includes('=')) { const [k, v] = t.split('='); ok(choices[k]?.has(v), `${where}: ${t} is a choice and one of its options`); }
      else ok(flags.has(t), `${where}: the flag ${t} is set somewhere`);
    }
  };
  const scene = (sc, where) => { for (const l of sc || []) { ok(Array.isArray(l) && typeof l[0] === 'string' && typeof l[1] === 'string' && l[1].length && l.length <= 3, `${where}: a line is [who, text, when?]`); condOk(l[2], where); } };
  for (const o of OPENING_CHOICE.options) scene(o.scene, 'opening.' + o.id);
  const sides = {};
  for (const q of STORY) {
    const at = q.id;
    ok(['main', 'side', 'companion'].includes(q.line) && q.name && q.steps.length && q.done, `${at}: a line, a name, steps and a last word`);
    for (const a of [q.after].flat().filter(Boolean)) ok(QUEST[a], `${at}: comes after ${a}, which is a quest`);
    if (q.line === 'main' && q.id !== 'm01') ok(q.after, `${at}: the main road leads to it`);
    if (q.hero) ok(HEROES[q.hero], `${at}: ${q.hero} is one of the heroes`);
    if (q.zone) ok(ZONE[q.zone], `${at}: the zone ${q.zone}`);
    if (q.at) ok(poiOk(q.at), `${at}: met at ${q.at}, which is a place`);
    if (q.line === 'side') sides[q.zone || q.at?.split('.')[0]] = (sides[q.zone || q.at?.split('.')[0]] || 0) + 1;
    condOk(q.when, at);
    scene(q.offer, at + '.offer'); scene(q.intro, at + '.intro'); scene(q.outro, at + '.outro');
    for (const z of [q.reward?.open].flat().filter(Boolean)) ok(ZONE[z], `${at}: opens ${z}, which is a zone`);
    if (q.reward?.recruit) ok(HEROES[q.reward.recruit], `${at}: recruits one of the heroes`);
    q.steps.forEach((st, i) => {
      const w = `${at}#${i}`;
      ok(TYPES.includes(st.t) && st.say, `${w}: a kind of step, in words`);
      if (st.zone) ok(ZONE[st.zone], `${w}: the zone ${st.zone}`);
      if (st.poi) ok(poiOk(st.poi) && (!st.zone || st.poi.startsWith(st.zone + '.')), `${w}: the place ${st.poi}, in its zone`);
      if (['go', 'find'].includes(st.t)) ok(st.zone || st.poi, `${w}: somewhere to be`);
      if (st.t === 'talk') ok(st.npc && (STORY_NPCS[st.npc] || FOLK[st.npc] || HEROES[st.npc] || st.zone || st.poi), `${w}: somebody to talk to, somewhere`);
      if (st.t === 'kill') ok([st.kind].flat().every(kindOk) && st.n > 0, `${w}: kills of a kind there is`);
      if (st.t === 'boss') { ok(st.zone && ZONE[st.zone] && (st.zone === 'hollow' ? KIND[st.kind] != null : !st.kind || kindOk(st.kind)), `${w}: a boss of a zone`); ok(st.zone === 'hollow' || ZONE[st.zone].boss, `${w}: ${st.zone} has a boss`); }
      if (st.t === 'bring') ok(given.has(st.item), `${w}: brings ${st.item}, which is given somewhere`);
      if (st.t === 'have') ok(st.hero ? HEROES[st.hero] : st.party > 0, `${w}: a hero or a party to have`);
      if (st.t === 'wait') ok(st.days > 0, `${w}: days to wait`);
      if (st.banter) ok(BANTER[st.banter], `${w}: the banter event ${st.banter}`);
      for (const z of [st.open].flat().filter(Boolean)) ok(ZONE[z], `${w}: opens ${z}, which is a zone`);
      condOk(st.when, w);
      for (const k of ['scene', 'before', 'after', 'then']) scene(st[k], `${w}.${k}`);
      if (st.choice) { ok(st.choice.options.length >= 2 && st.choice.options.every((o) => o.id && o.name && o.desc), `${w}: a choice of two or more, each with its words`); for (const o of st.choice.options) { scene(o.scene, `${w}.${o.id}`); condOk(o.when, `${w}.${o.id}`); } ok(!st.choice.options[0].when, `${w}: the first option (auto-play's) is always there`); }
      // a place of the king's shows nothing of the ringers
      if (ZONE[st.zone]?.tag === 'v') for (const k of ['scene', 'before', 'after', 'then']) for (const l of st[k] || []) ok(!/\bbells?\b|\bringers?\b|\bbelfr/i.test(l[1]), `${w}: a line in ${st.zone} speaks of the ringers: ${l[1].slice(0, 60)}`);
    });
  }
  for (const k of given) ok(STORY_ITEMS[k], `the story item ${k} has a name`);
  for (const k of takes) ok(given.has(k), `the story item ${k} is given before it is taken`);
  for (const z of ZONES) ok((sides[z.id] || 0) >= 2, `${z.id}: two side quests or more (${sides[z.id] || 0})`);
  ok(new Set(LORE.map((l) => l.id)).size === LORE.length && LORE.every((l) => poiOk(l.at) && l.text), 'lore: each at a place, with its words');
  for (const l of LORE) { condOk(l.when, l.id); if (ZONE[l.at.split('.')[0]].tag === 'v') ok(!/\bbells?\b|\bringers?\b/i.test(l.text), `${l.id}: lore in a place of the king's speaks of the ringers`); }
  for (const id in STORY_NPCS) { const n = STORY_NPCS[id]; ok(ZONE[n.zone] && (!n.poi || poiOk(n.poi)), `story npc ${id} stands somewhere`); }
  for (const id in BOSS_LINES) ok(ZONE[id] && BOSS_LINES[id].cry.length === 3, `boss lines for ${id}`);
  // every zone's keeper fights as a lord: its kind's kit, or the zone's own
  { const { ZONE_KIT } = await import('../src/data/enemies.js');
    for (const z of ZONES) if (z.boss) ok(ZONE_KIT[z.id] || LORD_KIT[z.boss.kind], `${z.id}: its keeper has a lord's kit`);
    for (const id in ZONE_KIT) { const k = ZONE_KIT[id]; ok(ZONE[id]?.boss && k.big && STATUS[k.hazard] && k.adds.every((a) => KIND[a] != null), `zone kit ${id}`); } }
  // the words: the V and T rule, and none of the habits the story was told to keep out of it
  const all = [];
  (function walk(v, where) { if (typeof v === 'string') all.push([v, where]); else if (v && typeof v === 'object') for (const k in v) walk(v[k], where + '.' + k); })(S, 'story');
  for (const [v, where] of all) {
    ok(!(/velscour/i.test(v) && /tessariel/i.test(v)), 'a story line names both V and T: ' + where);
    ok(!/—|\btapestry\b|\btestament to\b|\bechoes of\b|\bwhispers of\b|\bnot just\b|\bbut rather\b/i.test(v), `${where}: a habit the story keeps out: ${v.slice(0, 70)}`);
  }
  // every line the story says, with the quest it is in and the zone it is said in: [who, text, quest id, zone]
  const said = [];
  { const put = (sc, q, z) => { for (const l of sc || []) if (Array.isArray(l)) said.push([l[0], l[1], q, z]); };
    for (const o of OPENING_CHOICE.options) put(o.scene, 'opening', 'hollow');
    for (const q of STORY) {
      for (const k of ['offer', 'intro', 'outro']) put(q[k], q.id, q.zone || null);
      for (const s of q.steps) { const z = s.zone || q.zone || null; for (const k of ['scene', 'before', 'after', 'then']) put(s[k], q.id, z); for (const o of s.choice?.options || []) put(o.scene, q.id, z); }
    } }
  // whose side the story's people are on (STORY_NPCS side): one of the ringers' people ('t') never stands, is sent for
  // or speaks at a place of the king's ('v'), nor one of his household at one of theirs. (A companion goes everywhere.)
  { const TITLE = new Set(['The', 'A', 'Dame', 'Sister', 'Master', 'Ser', 'Brother', 'Mother', 'Old', 'Magister', 'Lady', 'Lord']);
    const sideOf = new Map(), other = (t) => (t === 't' ? 'v' : 't');
    for (const id in STORY_NPCS) {
      const n = STORY_NPCS[id];
      ok(n.side === undefined || n.side === 't' || n.side === 'v', `story npc ${id}: its side is 't' or 'v'`);
      if (!n.side) continue;
      ok(ZONE[n.zone]?.tag !== other(n.side), `story npc ${id} (${n.side}) stands in ${n.zone}, a place of the other side`);
      if (HEROES[id]) continue;
      const w0 = n.name.split(' ');
      for (const nm of [n.name, TITLE.has(w0[0]) ? w0[w0.length - 1] : w0[0]]) sideOf.set(nm, n.side);
    }
    for (const q of STORY) q.steps.forEach((s, i) => { const z = s.zone || q.zone, n = STORY_NPCS[s.npc]; if (n?.side && ZONE[z]?.tag === other(n.side)) ok(false, `${q.id}#${i}: ${s.npc} (${n.side}) is sent for at ${z}, a place of the other side`); });
    for (const [who, text, q, z] of said) if (sideOf.has(who) && ZONE[z]?.tag === other(sideOf.get(who))) ok(false, `${q}: ${who} (${sideOf.get(who)}) speaks at ${z}, a place of the other side: ${text.slice(0, 50)}`); }
  // the voice: numbers (a warning, with the counts) and contractions (a report for whoever is checking the voice pass)
  { const NUM = ['two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'hundred', 'thousand'];
    const words = [...said.map((l) => [l[1], l[2]]), ...(function cast(v, out = []) { if (typeof v === 'string') out.push([v, 'cast']); else if (v && typeof v === 'object') for (const k in v) cast(v[k], out); return out; })({ OPENING: CAST.OPENING, HEROES, FOLK, BANTER, STRAYS, LISANDRA_CHAT: CAST.LISANDRA_CHAT, WELL_LINES: CAST.WELL_LINES })];
    const count = {}, where = {}, kept = { 'forty-three': 0, 'two hundred years': 0 };
    for (const [t0, q] of words) {
      let t = t0.toLowerCase();
      t = t.replace(/forty[- ]three/g, () => { kept['forty-three']++; return ' '; }).replace(/two hundred years/g, () => { kept['two hundred years']++; return ' '; });
      for (const m of t.matchAll(/\b[a-z]+\b|\b\d[\d,]*\b/g)) { const w = m[0].replace(/,/g, ''); if (!NUM.includes(w) && !/^\d+$/.test(w)) continue; count[w] = (count[w] || 0) + 1; ((where[w] ||= new Set())).add(q); }
    }
    const over = Object.entries(count).filter(([, n]) => n > 6).sort((a, b) => b[1] - a[1]);
    console.log(`numbers in the story and cast (kept apart: forty-three ${kept['forty-three']}, "two hundred years" ${kept['two hundred years']}):`, Object.entries(count).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n}`).join(', '));
    for (const [w, n] of over) console.log(`WARN the number ${w} comes up ${n} times (six at most): ${[...where[w]].join(' ')}`);
    for (const w of ['eleven', 'nineteen']) if (count[w]) console.log(`  ${w} (kept for ${w === 'eleven' ? 'the fen villages and the prince’s days' : 'the train'}) is in: ${[...where[w]].join(' ')}`);
    const CONTR = /\b(?:[a-z]+n['’]t|i['’]m|(?:i|you|we|they|he|she|it|that|there|who|what|where|here|how)['’](?:ll|ve|re|d)|(?:it|he|she|that|there|what|who|where|here|let|how|nobody|everyone|everybody|somebody|someone|nothing|something)['’]s)\b/i;
    const TITLED = /^(The|Dame|Sister|Master|Ser|Magister|Brother|Lady|Lord|Mother|Old) /;
    const by = {};
    for (const [who, text] of said) { if (!who) continue; const k = TITLED.test(who) ? who : who.split(' ')[0]; const b = (by[k] ||= [0, 0]); b[0]++; if (CONTR.test(text)) b[1]++; }
    console.log('contractions, by speaker (lines, share with one):', Object.entries(by).filter(([, b]) => b[0] >= 12).sort((a, b) => b[1][0] - a[1][0]).map(([k, b]) => `${k} ${b[0]} ${Math.round(100 * b[1] / b[0])}%`).join(', ')); }
  // the Watch's paper: plain words, and the far lands' papers held back for the party that has been there
  const { boardOpen } = await import('../src/game/quests.js');
  for (const q of QUESTS) ok(!/—|\b[A-Z]{4,}\b/.test(q.text + q.done), `${q.id}: the board's paper is in plain words`);
  for (const q of QUESTS.filter((q) => q.lvl != null)) ok(ZONES.some((z) => z.foes.includes(q.kill) || z.boss?.kind === q.kill), `${q.id}: its kind walks somewhere out in the world`);
  const lv = (n, zones = {}) => ({ heroes: { a: { lvl: n } }, party: ['a'], zones, quests: {} });
  ok(boardOpen(lv(1), QUESTS.find((q) => q.id === 'b_shambler')) && !boardOpen(lv(1), QUESTS.find((q) => q.id === 'b_kobold')) && !boardOpen(lv(40), QUESTS.find((q) => q.id === 'b_kobold')) && boardOpen(lv(18, { frostgate: { seen: 1 } }), QUESTS.find((q) => q.id === 'b_kobold')), 'the board keeps the far lands’ papers back');
  console.log('story', STORY.length, 'quests:', ['main', 'companion', 'side'].map((l) => `${STORY.filter((q) => q.line === l).length} ${l}`).join(', '), '·', LORE.length, 'lore ·', Object.keys(choices).length, 'choices'); }
console.log(bad ? bad + ' FAILED' : 'all good'); process.exit(bad ? 1 : 0);
