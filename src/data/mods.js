// What changes a skill after it is learned: a hero's ranks (a choice of two for a skill, at AUG_LEVELS), the build
// affixes some finer gear carries (one rule for every skill of a sort: "charges also burn"), and the named pieces that
// bend one rule their own way. Every one of them is a change to the skill's own fields (data/classes.js), made in
// party.js heroSkills, so the fight, the dead's planning and auto-play all see the skill as it now is; none of them is a
// new kind of effect.

/** The levels at which a hero gains a rank to put on a skill: five in all. */
export const AUG_LEVELS = [130, 150, 170, 185, 200];
export const augSlots = (h) => AUG_LEVELS.filter((l) => (h.lvl || 1) >= l).length;
export const augsUsed = (h) => Object.keys(h.augs || {}).length;
export const augsFree = (h) => Math.max(0, augSlots(h) - augsUsed(h));

const hurts = (s) => s.kind === 'phys' || s.kind === 'magic';
const ACTS = ['phys', 'magic', 'heal', 'buff', 'debuff', 'cleanse'];
const stIs = (s, id) => s.st?.[0] === id || s.st2?.[0] === id;
// a status put on top: as `st` if the skill leaves none, else as `st2`
const lay = (s, st) => (!s.st ? { st } : !s.st2 ? { st2: st } : null);
const r2 = (x) => Math.round(x * 100) / 100;

// [id, name, what it does, does it fit (skill), the change (skill) -> fields]
const RANKS = [
  ['heavier', 'Heavier', 'A quarter harder.', (s) => hurts(s) && s.pow > 0, (s) => ({ pow: r2(s.pow * 1.25) })],
  ['wide', 'Wider', 'One tile wider.', (s) => s.aoe >= 1 && !s.leap && s.kind !== 'wall', (s) => ({ aoe: s.aoe + 1 })],
  ['reach', 'Further', 'Two tiles more reach.', (s) => s.r[1] >= 2 && s.at !== 'self' && !s.beam, (s) => ({ r: [s.r[0], s.r[1] + 2] })],
  ['again', 'Again', 'Lands a second time, for two fifths.', (s) => hurts(s) && !s.echo && !s.charge && (s.hits || 1) === 1, () => ({ echo: 0.4 })],
  ['ground', 'Lingering', 'The ground it lands on hurts whoever starts a turn there, for two turns.', (s) => hurts(s) && !s.zone && !s.dash && (s.aoe >= 1 || s.shape === 'line'), (s) => ({ zone: { el: s.el || 'phys', turns: 2, r: s.aoe || 0, pow: 0.4 } })],
  ['binding', 'Binding', 'May root them for a turn.', (s) => hurts(s) && !stIs(s, 'root') && !s.push && !s.pull && !(s.st && s.st2), (s) => lay(s, ['root', 1, 0.5])],
  ['cruel', 'Cruel', 'Twice as hard on anyone under a third of their life.', (s) => hurts(s) && !s.execute && !s.aoe && !s.shape, () => ({ execute: 0.33 })],
  ['jumping', 'Jumping', 'Jumps on to two more.', (s) => s.chain > 0, (s) => ({ chain: s.chain + 2 })],
  ['quick', 'Quick', 'A quarter cheaper, and back two turns sooner.', (s) => s.cost > 0 && (s.cd || 0) >= 3, (s) => ({ cost: Math.round(s.cost * 0.75), cd: s.cd - 2 })],
  ['cheap', 'Cheap', 'A third cheaper.', (s) => s.cost > 0 && !s.cd, (s) => ({ cost: Math.round(s.cost * 0.67) })],
  ['drinking', 'Drinking', 'A fifth of the harm comes back as life.', (s) => hurts(s) && !s.drain, () => ({ drain: 0.2 })],
  ['guarded', 'Guarded', 'A shield for whoever casts it.', (s) => hurts(s) && !s.shield, () => ({ shield: 0.6 })],
  ['lasting', 'Lasting', 'What it leaves lasts a turn longer.', (s) => !!s.st && s.st[1] >= 1 && s.kind !== 'trap', (s) => ({ st: [s.st[0], s.st[1] + 1, ...s.st.slice(2)] })],
  ['sure', 'Sure', 'What it leaves always takes.', (s) => !!s.st && s.st[2] < 1, (s) => ({ st: [s.st[0], s.st[1], 1, ...s.st.slice(3)] })],
  ['marking', 'Marking', 'Marks them; two turns on, the mark bursts.', (s) => (hurts(s) || s.kind === 'debuff') && !s.mark, () => ({ mark: [2, 0.8] })],
  ['thrown', 'Thrown Back', 'Two tiles further.', (s) => s.push > 0, (s) => ({ push: s.push + 2 })],
  ['quickening', 'Quickening', 'Hastens whoever casts it for two turns.', (s) => !s.self && ACTS.includes(s.kind), () => ({ self: ['haste', 2, 1] })],
  ['deeper', 'Deeper', 'Mends a third more.', (s) => s.kind === 'heal' || (s.kind === 'cleanse' && s.pow > 0), (s) => ({ pow: r2(s.pow * 1.33), ...(s.healPct ? { healPct: Math.min(0.6, r2(s.healPct * 1.33)) } : {}) })],
  ['warding', 'Warding', 'Also shields whoever it reaches.', (s) => (s.kind === 'heal' || s.kind === 'buff') && !s.shield, () => ({ shield: 0.6 })],
  ['longwall', 'Longer', 'Two more stones, and it stands a turn longer.', (s) => s.kind === 'wall', (s) => ({ wall: { ...s.wall, n: s.wall.n + 2, turns: s.wall.turns + 1 } })],
  ['deeppit', 'Deeper', 'Half as hard again, and a tile wider.', (s) => s.kind === 'trap' && s.trap, (s) => ({ trap: { ...s.trap, pow: r2((s.trap.pow || 1) * 1.5), aoe: (s.trap.aoe || 0) + 1 } })],
  ['fuller', 'Fuller', 'They come back with a fifth more of their life.', (s) => s.kind === 'revive', (s) => ({ pow: Math.min(1, r2((s.pow || 0.4) + 0.2)) })],
  ['sooner', 'Sooner', 'Brings them on further.', (s) => s.kind === 'tempo' || s.tempo > 0, (s) => ({ tempo: (s.tempo || 60) + 30 })],
];
export const RANK = Object.fromEntries(RANKS.map(([id, name, text, ok, go]) => [id, { id, name, text, ok, go }]));

const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** The two ranks a skill may take (the same two every time for the same skill). */
export function rankChoices(sk) {
  if (!sk || sk.basic) return [];
  const fit = RANKS.filter((r) => r[3](sk)).map((r) => RANK[r[0]]);
  if (fit.length <= 2) return fit;
  const h = hash(sk.id), a = h % fit.length, b = (a + 1 + ((h >>> 5) % (fit.length - 1))) % fit.length;
  return [fit[a], fit[b]];
}

// ---- build affixes: one rule for every skill of a sort, on some Rare and finer gear (items.js `it.mod`) ----
// [id, the line on the item, does a skill take it, the change]. suits: which classes it is rolled for (a class with
// at least two skills it changes).
const els = { fire: 'Fire', cold: 'Cold', storm: 'Storm', holy: 'Holy', shadow: 'Shadow', poison: 'Poison', arcane: 'Arcane', wind: 'Wind', acid: 'Acid', sound: 'Sound', blood: 'Blood' };
const BUILDS = [
  ['charge_burn', 'Charges and leaps also burn', (s) => hurts(s) && (s.dash || s.leap || s.charge) && !stIs(s, 'burn'), (s) => lay(s, ['burn', 2, 1])],
  ['shield_might', 'A shield laid also emboldens', (s) => s.shield > 0 && !stIs(s, 'might'), (s) => lay(s, ['might', 2, 1])],
  ['chain_more', 'Chains jump once more', (s) => s.chain > 0, (s) => ({ chain: s.chain + 1 })],
  ['zone_long', 'Ground you leave lasts a turn longer', (s) => !!s.zone, (s) => ({ zone: { ...s.zone, turns: s.zone.turns + 1 } })],
  ['mark_hard', 'Marks burst a third harder', (s) => !!s.mark, (s) => ({ mark: [s.mark[0], r2(s.mark[1] * 1.33)] })],
  ['heal_regen', 'Heals also mend over time', (s) => s.kind === 'heal' && !stIs(s, 'regen'), (s) => lay(s, ['regen', 2, 1])],
  ['curse_weak', 'Curses also weaken', (s) => s.kind === 'debuff' && !stIs(s, 'weaken'), (s) => lay(s, ['weaken', 2, 0.8])],
  ['leap_stun', 'Leaps and dashes may stun', (s) => hurts(s) && (s.leap || s.dash) && !stIs(s, 'stun'), (s) => lay(s, ['stun', 1, 0.35])],
  ['line_slow', 'Lines and cones also slow', (s) => hurts(s) && (s.shape === 'line' || s.shape === 'cone') && !stIs(s, 'slow'), (s) => lay(s, ['slow', 2, 1])],
  ['summon_quick', 'What you call comes quicker', (s) => s.kind === 'summon' && s.cost > 0, (s) => ({ cost: Math.round(s.cost * 0.7), ...(s.cd ? { cd: Math.max(1, s.cd - 1) } : {}) })],
  ['push_far', 'Pushes and pulls go a tile further', (s) => s.push > 0 || s.pull > 0, (s) => (s.push ? { push: s.push + 1 } : { pull: s.pull + 1 })],
  ['many_hits', 'Blows of many strikes strike once more', (s) => hurts(s) && (s.hits || 1) >= 2, (s) => ({ hits: s.hits + 1 })],
  ...Object.entries(els).map(([el, nm]) => [`el_${el}`, `${nm} skills a sixth harder`, (s) => hurts(s) && s.el === el, (s) => ({ pow: r2(s.pow * 1.16) })]),
];
export const BUILD = Object.fromEntries(BUILDS.map(([id, text, ok, go]) => [id, { id, text, ok, go }]));
/** The build affixes that change at least two of a set of skills (a class's sixteen). */
export const buildsFor = (skills) => BUILDS.filter((b) => skills.filter((s) => b[2](s)).length >= 2).map((b) => b[0]);

// ---- named pieces: one or two to each band of tiers, each bending one rule its own way. Found off elites and lords
// (items.js rollLoot), never sold. [id, name, kind, the first and last tier it falls at, what it says, the change to
// every skill it touches]. They are Legendary in all else. ----
const UNIQ = [
  ['sextons_bell', 'The Sexton’s Spare Bell', 'mace', 1, 4, 'Stuns you lay last a turn longer.', (s) => stIs(s, 'stun'), (s) => grow(s, 'stun', 1)],
  ['tinkers_thimble', 'The Tinker’s Thimble', 'ring', 1, 4, 'Every heal you give also shields.', (s) => s.kind === 'heal' && !s.shield, () => ({ shield: 0.5 })],
  ['ferrymans_pole', 'The Ferryman’s Pole', 'spear', 5, 7, 'Whoever you knock back lands hard: pushes may stun.', (s) => s.push > 0 && !stIs(s, 'stun'), (s) => lay(s, ['stun', 1, 0.5])],
  ['candlewifes_shawl', 'The Candlewife’s Shawl', 'cloth', 5, 7, 'Every fire skill you have leaves a burn.', (s) => hurts(s) && s.el === 'fire' && !stIs(s, 'burn'), (s) => lay(s, ['burn', 2, 1])],
  ['hangmans_coil', 'The Hangman’s Coil', 'amulet', 8, 10, 'Slows you lay hold them fast instead.', (s) => stIs(s, 'slow'), (s) => swap(s, 'slow', 'root', 1)],
  ['pikemans_last', 'The Pikeman’s Last Shirt', 'plate', 8, 10, 'Your lines go to the edge of the field.', (s) => hurts(s) && s.shape === 'line' && !s.beam, () => ({ beam: true })],
  ['widows_lantern', 'The Widow’s Lantern', 'staff', 11, 13, 'Marks you leave burst twice as hard, and a turn sooner.', (s) => !!s.mark, (s) => ({ mark: [Math.max(1, s.mark[0] - 1), r2(s.mark[1] * 2)] })],
  ['drovers_crook', 'The Drover’s Crook', 'wand', 11, 13, 'Your chains jump to three more.', (s) => s.chain > 0, (s) => ({ chain: s.chain + 3 })],
  ['butchers_apron', 'The Butcher’s Apron', 'leather', 14, 16, 'Every blow finishes the badly hurt: twice as hard under a fifth of their life.', (s) => hurts(s) && !s.execute, () => ({ execute: 0.2 })],
  ['abbots_ring', 'The Abbot’s Other Ring', 'ring', 14, 16, 'Bleeds and poisons you lay last twice as long.', (s) => stIs(s, 'bleed') || stIs(s, 'poison'), (s) => grow(grow(s, 'bleed', 'x2'), 'poison', 'x2')],
  ['gravediggers_spade', 'The Gravedigger’s Spade', 'axe', 17, 18, 'Ground you leave is a tile wider and lasts two turns longer.', (s) => !!s.zone, (s) => ({ zone: { ...s.zone, r: s.zone.r + 1, turns: s.zone.turns + 2 } })],
  ['quiet_mans_hood', 'The Quiet Man’s Hood', 'helm', 17, 18, 'Single blows strike a second time, for half.', (s) => hurts(s) && !s.aoe && !s.shape && !s.echo && !s.charge && (s.hits || 1) === 1, () => ({ echo: 0.5 })],
  ['last_bellfounders', 'The Last Bellfounder’s Hammer', 'mace', 19, 20, 'Everything you lay that holds them (stun, root, freeze, fear) always takes.', (s) => ['stun', 'root', 'freeze', 'fear'].some((id) => stIs(s, id)), (s) => sure(s, ['stun', 'root', 'freeze', 'fear'])],
  ['old_kings_mantle', 'The Old King’s Mantle', 'amulet', 19, 20, 'Every skill you cast hastens you for a turn.', (s) => !s.self && !s.basic && ACTS.includes(s.kind), () => ({ self: ['haste', 1, 1] })],
];
function grow(s, id, by) {
  const f = (st) => (st && st[0] === id ? [st[0], by === 'x2' ? st[1] * 2 : st[1] + by, ...st.slice(2)] : st);
  return { ...s, st: f(s.st), st2: f(s.st2) };
}
function swap(s, from, to, turns) {
  const f = (st) => (st && st[0] === from ? [to, turns, ...st.slice(2)] : st);
  return { st: f(s.st), st2: f(s.st2) };
}
function sure(s, ids) {
  const f = (st) => (st && ids.includes(st[0]) ? [st[0], st[1], 1, ...st.slice(3)] : st);
  return { st: f(s.st), st2: f(s.st2) };
}
export const UNIQUES = Object.fromEntries(UNIQ.map(([id, name, kind, t0, t1, text, ok, go]) => [id, { id, name, kind, t0, t1, text, ok, go }]));
/** The named pieces that may fall at a tier. */
export const uniquesAt = (tier) => Object.values(UNIQUES).filter((u) => tier >= u.t0 && tier <= u.t1);

/** A skill as a hero has it: their rank on it, then whatever rules their gear bends (in that order). `rules`: the build
 *  affixes and named pieces worn (ids, from wornRules). Returns the same object if nothing changes it. */
export function shapeSkill(sk, h, rules) {
  let s = sk;
  const pick = h.augs?.[sk.id];
  if (pick != null) {
    const r = rankChoices(sk)[pick];
    if (r) s = { ...s, ...r.go(s), rank: r.id };
  }
  for (const id of rules) {
    const R = BUILD[id] || UNIQUES[id];
    if (R && R.ok(s)) { const ch = R.go(s); if (ch) s = { ...s, ...ch }; }
  }
  return s;
}
/** The rules a hero's worn gear brings: every build affix (`it.mod`) and named piece (`it.unique`) on them. */
export const wornRules = (h) => Object.values(h.equip || {}).flatMap((it) => (it ? [it.mod, it.unique].filter(Boolean) : []));
/** What a rule says, for an item's lines. */
export const ruleText = (id) => BUILD[id]?.text || UNIQUES[id]?.text || '';
