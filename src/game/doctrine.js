// What the player decides while auto-play does the walking and the fighting: how each hero fights (a stance, read by
// Battle.plan), what the party is about on the road (marching orders, read by Auto.goals), what the gold is for, and
// the boons a lord's fall leaves behind. All of it is data here; the Orders screen (ui/journal.js) sets it.
import { REGIONS } from '../world/map.js';
import { growth } from '../data/scale.js';

// A hero's stance: weights on Battle.plan's scores.
//   dmg: on harm done · kill: on a finishing blow · heal: on mending · safe: how much a tile in the dead's reach is
//   shunned · ward: how much standing by the worst hurt friend is worth · thrift: how dearly mana is held
export const STANCES = {
  steady: { name: 'Steady', icon: 'role_dps', dmg: 1, kill: 1, heal: 1, safe: 0.6, ward: 0, thrift: 1,
    desc: 'Takes the best blow on offer and minds the odds.' },
  reckless: { name: 'Reckless', icon: 'school_fire', dmg: 1.3, kill: 1.6, heal: 0.6, safe: 0, ward: 0, thrift: 0.4,
    desc: 'Goes for the kill and does not count who is standing next to it.' },
  guarded: { name: 'Guarded', icon: 'guard', dmg: 0.9, kill: 1, heal: 1.2, safe: 2.2, ward: 0, thrift: 1,
    desc: 'Keeps out of reach where it can, strikes from where it is safe.' },
  shield: { name: 'Shield', icon: 'role_tank', dmg: 0.9, kill: 1, heal: 1.5, safe: 0.3, ward: 3, thrift: 1,
    desc: 'Stands by whoever is worst hurt and goes for whatever is hurting them.' },
  sparing: { name: 'Sparing', icon: 'school_utility', dmg: 1, kill: 1, heal: 1, safe: 0.8, ward: 0, thrift: 7,
    desc: 'Plain blows, and the mana kept for a lord, a crowd or a bad turn.' },
};
export const stanceOf = (h) => STANCES[h?.stance] ? h.stance : 'steady';

// The errands auto-play knows, in the order it takes them up unless told otherwise.
export const ERRANDS = {
  rest: { name: 'Rest when hurt', desc: 'Back to The Last Toll when the party is under the line below.' },
  board: { name: 'Read the bounty board', desc: 'Take what is posted, claim what is done.' },
  recruit: { name: 'Fill the line', desc: 'Ask whoever will walk with you, till there are six.' },
  story: { name: 'Follow the story', desc: 'Where the road and the companions want the party: whoever is to be spoken to, the place to be, the road there when it is open and the party is a match for it.' },
  shop: { name: 'Keep the draughts up', desc: 'Buys red and blue draughts at The Last Toll when the bag runs low, if the purse allows it (below).' },
  rival: { name: 'Settle a score', desc: 'Go back for whichever of the dead put you down, once you are a match for it.' },
  chests: { name: 'Go for chests', desc: 'The knolls’ and the ruins’, when what guards them is a fair fight.' },
  hunt: { name: 'Hunt the dead', desc: 'Bounties first, then whatever is nearest.' },
  waystone: { name: 'Find the waystone', desc: 'In a new place, the waystone first: somewhere to rest, and a way home.' },
  reserve: { name: 'Gather reserves', desc: 'With the line full, ask whoever is met a few steps off the road to wait at The Last Toll; past the Hollow, whoever waits in the place, wherever they stand.' },
  travel: { name: 'Take the roads', desc: 'On to the next place when this one is beaten or outgrown, back when it is too much, and a camp when nothing is left standing.' },
};
export const ERRAND_ORDER = ['rest', 'waystone', 'board', 'recruit', 'story', 'reserve', 'shop', 'rival', 'chests', 'hunt', 'travel'];

// Where the hunt goes.
export const DESTS = [
  { id: 'fair', name: 'Wherever is fair', desc: 'The nearest fight the party can win.' },
  { id: 'pines', name: 'The Pines', desc: 'Keep the pines thin. Slow, safe, steady.' },
  ...REGIONS.slice(1).map((R) => ({ id: R.id, name: R.name, desc: R.sub + '.' })),
  { id: 'lords', name: 'The lords', desc: 'Straight for whichever lord is nearest the party’s level.' },
];
// What the purse is for. Auto-play buys nothing else: kit, the forge and the tree are the player's own work.
export const PURSES = [
  { id: 'draughts', name: 'Draughts', desc: 'Keeps three red and two blue in the bag.' },
  { id: 'save', name: 'Save it', desc: 'Spends nothing. A bed is still four copper.' },
];
// How far above the party's level a fight may be before auto-play walks round it. The bolder, the more elites come
// out to meet you (encounter.js), and the more they leave.
export const NERVES = [{ id: 0, name: 'Careful', desc: 'Nothing above what the party is a match for (its strength, not only its level). Few elites, and no packs of five before level 8.', elite: 0.6 }, { id: 2, name: 'Fair', desc: 'Up to two levels above what the party is a match for. No packs of five before level 8.', elite: 1 },
  { id: 4, name: 'Bold', desc: 'Up to four. It will lose some. More elites, and more relics off them.', elite: 1.4 }, { id: 7, name: 'Reckless', desc: 'Up to seven above. Only for a party kept in good order.', elite: 1.8 }];
export const RETREATS = [{ id: 0.3, name: 'On their knees', desc: 'Rests under a third of their life.' }, { id: 0.5, name: 'Half spent', desc: 'Rests under half.' }, { id: 0.7, name: 'Scratched', desc: 'Rests under seven tenths. Slow, and nobody dies.' }];
// What is picked up: anything plainer is broken down for dust where it falls (the camp's bench spends dust).
export const LOOTS = [{ id: 0, name: 'Everything', desc: 'Every piece goes in the bag, while there is room.' }, { id: 1, name: 'Uncommon up', desc: 'Common pieces are broken down for dust on the spot.' },
  { id: 2, name: 'Rare up', desc: 'Common and uncommon pieces become dust.' }, { id: 3, name: 'Epic up', desc: 'Only epic pieces and better are kept.' }];

// ---- gambits: up to three standing instructions a hero follows under auto-play, each "when this, lean to that".
// tactics.js reads them: a gambit whose `when` holds multiplies the score of every plan its `do` covers. ----
export const WHENS = {
  always: { name: 'Always' },
  hurt: { name: 'When under 40% life' },
  allyHurt: { name: 'When a friend is under half' },
  crowd: { name: 'When four or more of them stand' },
  lord: { name: 'When a lord or an elite is in it' },
  fresh: { name: 'For the first two turns' },
  dry: { name: 'When under a third of mana' },
};
export const DOS = {
  heal: { name: 'mend first', desc: 'Healing and cleansing before anything else.' },
  blast: { name: 'catch as many as possible', desc: 'Blasts, lines, cones and chains over single blows.' },
  single: { name: 'bring one down', desc: 'The hardest single blow on offer.' },
  control: { name: 'hinder them', desc: 'Curses, holds, stuns, walls and delays.' },
  guard: { name: 'shield and brace', desc: 'Shields, guards and other blessings, and safer ground.' },
  spare: { name: 'plain blows only', desc: 'Nothing that costs mana unless it kills.' },
  summon: { name: 'call help', desc: 'Summons and traps first.' },
  finish: { name: 'finish the weakest', desc: 'A kill counts for double.' },
};
export const GAMBIT_MAX = 3;

export function ordersOf(st) {
  const o = (st.orders ||= {});
  const known = (o.prio || []).filter((k) => ERRANDS[k]);
  // (an errand newer than the save goes in after the one it follows by default, or at the end if that one is not there)
  o.prio = known;
  ERRAND_ORDER.forEach((k, i) => { if (o.prio.includes(k)) return; const p = o.prio.indexOf(ERRAND_ORDER[i - 1]); if (p < 0) o.prio.push(k); else o.prio.splice(p + 1, 0, k); });
  if (!DESTS.some((d) => d.id === o.dest)) o.dest = 'fair';
  if (!PURSES.some((d) => d.id === o.purse)) o.purse = 'draughts';
  if (!LOOTS.some((d) => d.id === o.loot)) o.loot = 0;
  if (!NERVES.some((d) => d.id === o.nerve)) o.nerve = 2;
  if (!RETREATS.some((d) => d.id === o.retreat)) o.retreat = 0.5;
  return o;
}

// ---- boons: what a lord's fall (or the crypt's keeper's) leaves the party. Three are offered; one is kept. ----
// `add` goes onto every hero's numbers (heroStats, through setBoons): hpPct/atkPct/magPct are percent, the rest flat.
export const BOONS = [
  { id: 'hale', name: 'Hale', desc: 'Everyone has a tenth more life.', add: { hpPct: 10 } },
  { id: 'keen', name: 'Keen', desc: 'A tenth more Attack and Magic.', add: { atkPct: 10, magPct: 10 } },
  { id: 'fleet', name: 'Fleet', desc: 'Two more Speed: turns come round sooner.', add: { spd: 2 } },
  { id: 'lucky', name: 'Lucky', desc: 'Eight more Crit, for everyone.', add: { crit: 8 } },
  { id: 'thick', name: 'Thick-skinned', desc: 'More Armor and Ward: four at level 1, and it grows with every level, as the rest of them do.', add: { def: 4, res: 4 } },
  { id: 'deep', name: 'Deep wells', desc: 'A fifth more mana.', add: { mpPct: 20 } },
  { id: 'thirst', name: 'Red thirst', desc: 'Every blow gives back a twentieth of what it takes.', add: { leech: 5 } },
  { id: 'purse', name: 'A lord’s purse', desc: 'A lord’s purse of gold, now.', gold: 600 },
  { id: 'cellar', name: 'A lord’s cellar', desc: 'Four red draughts, three blue and two bell tonics.', consum: { potion: 4, ether: 3, tonic: 2 } },
];
export const boonById = (id) => BOONS.find((b) => b.id === id);
/** Three to choose from: ones not yet held first (the one-offs may come round again). */
export function offerBoons(st, r = Math.random) {
  const held = new Set(st.boons || []);
  const pool = BOONS.filter((b) => !b.add || !held.has(b.id)).map((b) => [r(), b]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // (a purse is worth what the leader's level makes of it)
  const L = st.heroes?.[st.party?.[0]]?.lvl || 1;
  return pool.slice(0, 3).map((b) => (b.gold ? { ...b, gold: Math.round(b.gold * growth(L)), desc: `${Math.round(b.gold * growth(L))} gold, now.` } : b));
}
export function boonSum(st) {
  const sum = {};
  for (const id of st.boons || []) { const b = boonById(id); if (b?.add) for (const k in b.add) sum[k] = (sum[k] || 0) + b.add[k]; }
  return sum;
}

// ---- the kinds a fight can be (game/encounter.js makes each of them happen): the plate's title and what it asks ----
export const GOALS = {
  rout: { title: '', text: '' },
  ambush: { title: 'Ambush', text: 'They saw you first.' },
  courier: { title: 'Stop the runner', text: 'It has the pack’s takings. Put it down before it reaches the trees.' },
  rescue: { title: 'Get them home', text: 'Somebody from the Hollow is in the middle of this. Keep them breathing.' },
  holdout: { title: 'Hold the ground', text: 'More are coming. Outlast them.' },
  gate: { title: 'The dead at the gate', text: 'They have come to the Hollow. Not one gets past.' },
};

