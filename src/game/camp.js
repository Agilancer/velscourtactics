// The camp: what the player sees to while auto-play does the walking and the fighting. None of it runs by itself.
//   - upgrades bought with relics (what elites and lords leave): st.camp = { id: level }
//   - expeditions: whoever is waiting at the inn sent out on the clock for gems, kit, relics or experience: st.exped
//   - the bench: three gems cut into one of the next grade, kit broken down for dust, dust spent tempering a piece up
//     a tier: st.dust
//   - the bestiary: each kind of the dead studied as the kills mount (by itself: party.js noteKill), and the one
//     choice in it the player's: what a kind's studies are for, harm against it or life for everyone (st.studyFor)
// Pure data and state here (no party.js: it reads this); ui/campui.js draws it and hands out what needs a hero.
import { ZOMBIES } from '../data/enemies.js';
import { GEMS, GEM_GRADES, makeItem, tierForLevel, rollRarity, gemGradeFor, dustFor, temperCost, temper, TIERS, itemLevel } from '../data/items.js';
import { killXp, growth } from '../data/scale.js';
import { pick } from '../core/util.js';

// add: what each level gives every hero (party.js heroStats, through campSum). The others are read where they act.
export const CAMP = {
  whetstone: { name: 'Whetstone', max: 10, add: { atkPct: 2, magPct: 2 }, desc: (n) => `${n * 2}% more Attack and Magic for everyone.` },
  wards: { name: 'Ward Posts', max: 10, add: { defPct: 3, resPct: 3 }, desc: (n) => `${n * 3}% more Armor and Ward for everyone.` },
  cots: { name: 'Cots', max: 10, add: { hpPct: 2 }, desc: (n) => `${n * 2}% more life for everyone.` },
  fire: { name: 'Cookfire', max: 10, desc: (n) => `After a fight won, everyone standing gets back ${n * 3}% of their life and mana.` },
  scouts: { name: 'Scouts', max: 10, add: { xpPct: 2 }, desc: (n) => `${n * 2}% more experience.` },
  strongbox: { name: 'Strongbox', max: 10, add: { goldPct: 4 }, desc: (n) => `${n * 4}% more gold found.` },
  ledger: { name: 'The Ledger', max: 10, desc: (n) => `Those waiting at the inn learn ${40 + n * 5}% of what the line earns.` },
  courier: { name: 'Courier', max: 5, desc: (n) => `Forge work sent for from the road costs ${50 - n * 10}% over the Hollow’s price.` },
  tents: { name: 'Spare Tents', max: 2, desc: (n) => `${1 + n} expedition${n ? 's' : ''} out at a time.` },
};
export const campLevel = (st, id) => st.camp?.[id] || 0;
export const campCost = (id, lvl) => (id === 'tents' ? 40 * (lvl + 1) * (lvl + 1) : 5 * (lvl + 1) * (lvl + 1));
export function buyCamp(st, id) {
  const C = CAMP[id], lvl = campLevel(st, id), cost = campCost(id, lvl);
  if (!C || lvl >= C.max || (st.relics || 0) < cost) return false;
  st.relics -= cost; (st.camp ||= {})[id] = lvl + 1;
  return true;
}
/** Where the forge's work is done from, and what it costs over the Hollow's price: 1 in town, more by courier. */
export const courierRate = (st) => 1 + (50 - campLevel(st, 'courier') * 10) / 100;
export const reserveShare = (st) => 0.4 + campLevel(st, 'ledger') * 0.05;

// ---- the bestiary ----
export const STUDY_AT = [8, 40, 150, 500, 1500];
export const studyRank = (st, id) => st.study?.[id] || 0;
export const studyReady = (st, id) => studyRank(st, id) < STUDY_AT.length && (st.kills?.[id] || 0) >= STUDY_AT[studyRank(st, id)];
// (nothing waits on the player here: a kind is written up as soon as enough of it is down)
export const studyDue = () => 0;
export function study(st, id) { if (!studyReady(st, id)) return false; (st.study ||= {})[id] = studyRank(st, id) + 1; return true; }
/** Every study a kill has made due, done. Returns the kinds' new ranks ({ id: rank }) or null. */
export function studyUp(st, id) {
  let n = 0;
  while (study(st, id)) n++;
  return n ? studyRank(st, id) : 0;
}
/** What a kind's studies are for: 'harm' (5% more harm against it a study, the default) or 'life' (1% more life for
 *  everyone a study, up to STUDY_LIFE_MAX from the whole bestiary). The player's to change at any time. */
export const studyFor = (st, id) => (st.studyFor?.[id] === 'life' ? 'life' : 'harm');
export function setStudyFor(st, id, what) { (st.studyFor ||= {})[id] = what; }
export const STUDY_LIFE_MAX = 25;
/** Percent more harm against a kind, for what has been learned of it. */
export const studyBonus = (st, id) => (studyFor(st, id) === 'harm' ? studyRank(st, id) * 5 : 0);
const studyLife = (st) => Math.min(STUDY_LIFE_MAX, Object.keys(st.study || {}).reduce((a, id) => a + (studyFor(st, id) === 'life' ? studyRank(st, id) : 0), 0));

/** What the camp and the bestiary add to every hero's numbers. */
export function campSum(st) {
  const sum = {};
  for (const id in CAMP) { const n = campLevel(st, id), a = CAMP[id].add; if (n && a) for (const k in a) sum[k] = (sum[k] || 0) + a[k] * n; }
  const life = studyLife(st);
  if (life) sum.hpPct = (sum.hpPct || 0) + life;
  return sum;
}

// ---- expeditions: st.exped = [{ hero, id, end }], against st.clock (seconds of play; main.js counts them) ----
export const EXPEDS = [
  { id: 'forage', name: 'Comb the treeline', mins: 10, desc: 'Ten minutes. A few gems, cut no better than the country they come from.' },
  { id: 'ruin', name: 'Pick over a ruin', mins: 30, desc: 'Half an hour. A piece of kit worth carrying and some dust.' },
  { id: 'watch', name: 'Stand a watch', mins: 60, desc: 'An hour. Experience for whoever stands it, and a few relics off what comes by.' },
  { id: 'road', name: 'Walk the long road', mins: 180, desc: 'Three hours. All of the above, and more of it.' },
];
export const expedSlots = (st) => 1 + campLevel(st, 'tents');
export const expedOf = (st, heroId) => (st.exped || []).find((e) => e.hero === heroId);
export function sendOut(st, heroId, id) {
  const E = EXPEDS.find((e) => e.id === id);
  if (!E || !st.reserve.includes(heroId) || expedOf(st, heroId) || (st.exped || []).length >= expedSlots(st)) return false;
  (st.exped ||= []).push({ hero: heroId, id, end: (st.clock || 0) + E.mins * 60 });
  return true;
}
export const expedDone = (st, e) => (st.clock || 0) >= e.end;
export const expedsDue = (st) => (st.exped || []).filter((e) => expedDone(st, e)).length;
/** What an expedition came back with (the caller puts it where it goes): { gold, gems, items, relics, dust, xp }. */
export function expedSpoils(st, e, r = Math.random) {
  const h = st.heroes[e.hero], L = h?.lvl || 1, E = EXPEDS.find((x) => x.id === e.id), k = E.mins / 10;
  const out = { gold: 0, gems: [], items: [], relics: 0, dust: 0, xp: 0 };
  const gem = () => pick(Object.keys(GEMS), r) + Math.max(0, gemGradeFor(L) - (r() < 0.6 ? 1 : 0));
  const item = (luck) => makeItem(pick(['helm', 'ring', 'amulet', 'cloth', 'leather', 'plate', 'sword', 'axe', 'mace', 'spear', 'bow', 'pistol', 'dagger', 'boomerang', 'staff', 'wand', 'lute'], r), tierForLevel(L), Math.max(1, rollRarity(L, luck, r)), r);
  if (e.id === 'forage' || e.id === 'road') for (let i = 0; i < (e.id === 'road' ? 5 : 2 + (r() < 0.5 ? 1 : 0)); i++) out.gems.push(gem());
  if (e.id === 'ruin' || e.id === 'road') { out.items.push(item(e.id === 'road' ? 2 : 1)); out.dust += Math.round((3 + tierForLevel(L)) * (e.id === 'road' ? 4 : 1.5)); }
  if (e.id === 'watch' || e.id === 'road') { out.xp = Math.round(killXp(L) * 4 * (e.id === 'road' ? 14 : 5)); out.relics = e.id === 'road' ? 6 + Math.floor(L / 25) : 2 + Math.floor(L / 50); }
  out.gold = Math.round(12 * growth(L) * k);
  return out;
}

// ---- the bench ----
export const canCombine = (st, id) => (st.gems?.[id] || 0) >= 3 && +id.slice(-1) < GEM_GRADES.length - 1;
/** The bench cuts as gems come in (party.js restAll, the bench's own page) unless the player has said to keep them
 *  as they are (st.opts.keepGems): the one choice here. Returns how many cuts were made. */
export function autoCut(st) {
  if (st.opts?.keepGems) return 0;
  let n = 0;
  for (let guard = 0; guard < 400; guard++) { const k = Object.keys(st.gems || {}).sort().find((x) => canCombine(st, x)); if (!k) break; combine(st, k); n++; }
  return n;
}
export function combine(st, id) {
  if (!canCombine(st, id)) return null;
  const up = id.slice(0, -1) + (+id.slice(-1) + 1);
  st.gems[id] -= 3; st.gems[up] = (st.gems[up] || 0) + 1;
  return up;
}
/** A piece from the bag broken down. Its gems come back. */
export function salvage(st, it) {
  const i = st.bag.indexOf(it); if (i < 0) return 0;
  st.bag.splice(i, 1);
  for (const g of it.gems || []) if (g) st.gems[g] = (st.gems[g] || 0) + 1;
  const n = dustFor(it); st.dust = (st.dust || 0) + n;
  return n;
}
export const canTemper = (st, it, lvl) => it.tier < TIERS.length - 1 && (st.dust || 0) >= temperCost(it) && lvl >= TIERS[it.tier + 1].lvl;
export function temperItem(st, it, lvl) {
  if (!canTemper(st, it, lvl)) return false;
  st.dust -= temperCost(it);
  return temper(it);
}
export { temperCost, dustFor, itemLevel };

/** Save fields this file keeps, for party.js migrate(). */
export function campDefaults(st) {
  st.relics ||= 0; st.dust ||= 0; st.camp ||= {}; st.study ||= {}; st.studyFor ||= {}; st.exped ||= []; st.clock ||= 0;
  for (const z of ZOMBIES) studyUp(st, z.id);          // (a save from before studies wrote themselves up)
}
