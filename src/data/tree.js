// The tree: one web of some five hundred nodes that every hero shares, laid out as a wheel. Each class starts at its own
// place on the rim (its sector is themed for it) and may walk anywhere from there: a point a level, and whatever
// grantPoints (game/party.js) hands out. Small nodes are a few percent of something; a notable is a good deal more; a
// keystone changes a rule of the fight (Battle reads `ks` flags off a unit's stats) or teaches a skill
// (data/classes.js TREE_SKILLS). Nothing here is written out node by node: SECTORS and the few lists under it say
// what each part of the wheel is about, and build() lays it out (positions, edges). tools/check.mjs walks it.
//
// A node: { id, x, y, kind: 'start' | 'small' | 'notable' | 'keystone', name, desc, add: { stat: amount }, ks, grant,
// sector, cls }. `add` keys are the ones party.js heroStats sums: hpPct mpPct atkPct magPct defPct resPct (percent),
// spd crit critDmg leech dodge block counter move jump (flat), mpRegen hpRegen (percent of the bar a turn), healPct
// dotPct summonPct statusPct costPct xpPct goldPct, rsAll (percent less harm from every element) and el_<school>
// (percent more harm done with it).

const LABEL = {
  hpPct: ['% Life', 1], mpPct: ['% Mana', 1], atkPct: ['% Attack', 1], magPct: ['% Magic', 1], defPct: ['% Armor', 1], resPct: ['% Ward', 1],
  spd: [' Speed', 0], crit: ['% Crit', 0], critDmg: ['% harm on a crit', 0], leech: ['% Leech', 0], dodge: ['% chance to dodge a blow', 0],
  block: ['% chance to block half a blow', 0], counter: ['% chance to answer a close blow', 0], move: [' Move', 0], jump: [' Jump', 0],
  mpRegen: ['% of mana back each turn', 0], hpRegen: ['% of life back each turn', 0], healPct: ['% mending done', 0], dotPct: ['% harm from burns, poisons, bleeds and ground', 0],
  summonPct: ['% to what your summons have', 0], statusPct: ['% chance for your statuses to take', 0], costPct: ['% skill cost', 0],
  xpPct: ['% experience', 0], goldPct: ['% gold found', 0], rsAll: ['% less harm from every element', 0],
};
const SCHOOLS = { fire: 'fire', cold: 'cold', storm: 'storm', holy: 'holy', shadow: 'shadow', poison: 'poison', arcane: 'arcane', acid: 'acid', blood: 'blood', wind: 'wind', sound: 'sound', light: 'spirit' };
export function addLine(k, v) {
  if (k.startsWith('el_')) return `+${v}% harm with ${SCHOOLS[k.slice(3)] || k.slice(3)}`;
  const L = LABEL[k]; return L ? `${v > 0 ? '+' : ''}${v}${L[0]}` : `${k} ${v}`;
}
const descOf = (add) => Object.entries(add || {}).map(([k, v]) => addLine(k, v)).join(', ');
const SMALL_NAME = { hpPct: 'Life', mpPct: 'Mana', atkPct: 'Attack', magPct: 'Magic', defPct: 'Armor', resPct: 'Ward', crit: 'Precision', critDmg: 'Cruelty', leech: 'Thirst', dodge: 'Footwork',
  block: 'Shield Arm', counter: 'Riposte', healPct: 'Mending', dotPct: 'Slow Harm', summonPct: 'Command', statusPct: 'Insistence', costPct: 'Thrift', mpRegen: 'Clear Head', hpRegen: 'Hardiness',
  xpPct: 'Study', goldPct: 'Sharp Eyes', rsAll: 'Temper', spd: 'Quickness' };
const smallName = (k) => (k.startsWith('el_') ? `${(SCHOOLS[k.slice(3)] || '').replace(/^./, (c) => c.toUpperCase())} Lore` : SMALL_NAME[k] || 'Node');

// What a rule-changing keystone does, in the player's words (Battle has the other half: search for `ks.`).
export const KEYSTONES = {
  warden: 'Friends standing beside this hero take 15% less harm.',
  steadfast: 'Cannot be stunned, frozen, frightened or charmed. One less Speed.',
  pyre: 'Burning this hero causes does twice the harm.',
  vampire: 'Ten more Leech. Mending from anyone else is halved.',
  executioner: 'Half as much harm again to anything under a third of its life.',
  firstStrike: 'Starts every fight most of the way to a turn.',
  undying: 'Once a fight, a blow that would kill leaves one life instead.',
  echo: 'A skill that costs mana or rage has one chance in four to land a second time at half strength.',
  deadeye: 'Blows from four tiles off or more do 15% more harm.',
  overcharge: 'A critical blow shocks what it strikes.',
  commander: 'Friends within two tiles of this hero do 10% more harm.',
  summoner: 'Summons have half as much again of everything.',
  linger: 'Statuses this hero lays on the other side last a turn longer.',
  lastStand: 'Under a third of their own life: 30% more harm done, 20% less taken.',
  elementalist: 'Striking a weakness does 30% more again, and a resisted blow loses half as much.',
  frostbind: 'Blows of cold have one chance in five to freeze.',
};

// The wheel, sector by sector, clockwise from the top. main: the stat down the spoke. a, b, c: the three clusters
// (outermost first): [small stat, small amount, notable name, notable add]. ks: [name, flag or null, add, grant].
const SECTORS = [
  { cls: 'paladin', name: 'The Chapel', main: 'atkPct', off: 'defPct', a: ['el_holy', 5, 'Consecrated Ground', { el_holy: 15, healPct: 10 }], b: ['defPct', 4, 'Blessed Steel', { defPct: 12, block: 4 }], c: ['healPct', 4, 'Laying of Hands', { healPct: 15, hpRegen: 1 }], ks: ['Aegis of Faith', 'warden', { defPct: 5 }] },
  { cls: 'lancer', name: 'The Shield Wall', main: 'atkPct', off: 'defPct', a: ['block', 1, 'Tower Guard', { block: 6, defPct: 10 }], b: ['hpPct', 3, 'Unbroken Line', { hpPct: 12, hpRegen: 1 }], c: ['counter', 2, 'Answer in Kind', { counter: 10, atkPct: 6 }], ks: ['Unmoved', 'steadfast', { spd: -1, hpPct: 8 }] },
  { cls: 'dragon_knight', name: 'The Forge', main: 'atkPct', off: 'defPct', a: ['el_fire', 5, 'Wyrmfire', { el_fire: 15, dotPct: 10 }], b: ['resPct', 4, 'Scaled Hide', { defPct: 8, resPct: 8 }], c: ['hpPct', 3, 'Dragon Heart', { hpPct: 10, hpRegen: 1 }], ks: ['Pyre', 'pyre', { el_fire: 8 }] },
  { cls: 'death_knight', name: 'The Barrow', main: 'atkPct', off: 'defPct', a: ['el_cold', 5, 'Rime-Bound', { el_cold: 15, statusPct: 6 }], b: ['leech', 1, 'Blood Price', { leech: 4, hpPct: 6 }], c: ['el_shadow', 5, 'Grave Cold', { el_shadow: 12, resPct: 8 }], ks: ['Blood Rites', 'vampire', { leech: 10 }] },
  { cls: 'barbarian', name: 'The War Camp', main: 'atkPct', off: 'hpPct', a: ['critDmg', 5, 'Heavy Hand', { atkPct: 10, critDmg: 15 }], b: ['hpPct', 3, 'Thick Hide', { hpPct: 14 }], c: ['atkPct', 3, 'War Path', { spd: 1, atkPct: 5 }], ks: ['Reckoning', 'executioner', { atkPct: 5 }] },
  { cls: 'dragoon', name: 'The Aerie', main: 'atkPct', off: 'hpPct', a: ['crit', 1, 'Falling Spear', { crit: 5, critDmg: 15 }], b: ['dodge', 1, 'Sky-Born', { jump: 1, dodge: 4 }], c: ['el_storm', 5, 'Thunder Dive', { el_storm: 12, atkPct: 5 }], ks: ['First Strike', 'firstStrike', { spd: 1 }] },
  { cls: 'slime_lord', name: 'The Mire', main: 'hpPct', off: 'atkPct', a: ['hpPct', 3, 'Royal Jelly', { hpPct: 15, hpRegen: 1 }], b: ['el_acid', 5, 'Caustic', { el_acid: 15, dotPct: 8 }], c: ['summonPct', 5, 'Brood', { summonPct: 20 }], ks: ['Undying', 'undying', { hpPct: 6 }] },
  { cls: 'boomerang_knight', name: 'The Gale', main: 'atkPct', off: 'hpPct', a: ['el_wind', 5, 'Tailwind', { el_wind: 15, spd: 1 }], b: ['crit', 1, 'Clean Return', { crit: 5, critDmg: 12 }], c: ['dodge', 1, 'Sidestep', { dodge: 6 }], ks: ['Echo', 'echo', { atkPct: 4 }] },
  { cls: 'ninja', name: 'The Shadow', main: 'atkPct', off: 'hpPct', a: ['critDmg', 5, 'Throat Cut', { critDmg: 25 }], b: ['dodge', 1, 'Smoke and Silence', { dodge: 6, spd: 1 }], c: ['el_poison', 5, 'Envenomed', { el_poison: 12, dotPct: 12 }], ks: ['Veil', null, { dodge: 4 }, 'smoke_veil'] },
  { cls: 'ranger', name: 'The Wildwood', main: 'atkPct', off: 'hpPct', a: ['crit', 1, 'Steady Aim', { crit: 6, atkPct: 6 }], b: ['summonPct', 5, 'Pack Bond', { summonPct: 20 }], c: ['statusPct', 3, 'Barbed', { statusPct: 8, dotPct: 10 }], ks: ['Deadeye', 'deadeye', { critDmg: 20 }] },
  { cls: 'gunner', name: 'The Powder Works', main: 'atkPct', off: 'hpPct', a: ['el_fire', 5, 'Black Powder', { el_fire: 12, atkPct: 6 }], b: ['el_storm', 5, 'Galvanic', { el_storm: 15 }], c: ['summonPct', 5, 'Clockwork', { summonPct: 20 }], ks: ['Overcharge', 'overcharge', { crit: 4 }] },
  { cls: 'bard', name: 'The Stage', main: 'magPct', off: 'hpPct', a: ['healPct', 4, 'Encore', { healPct: 12, costPct: -6 }], b: ['el_sound', 5, 'Perfect Pitch', { el_sound: 15, statusPct: 6 }], c: ['mpRegen', 0.5, 'Quick Tempo', { spd: 1, mpRegen: 1 }], ks: ['Conductor', 'commander', { magPct: 4 }] },
  { cls: 'totem_master', name: 'The Spirit Lodge', main: 'magPct', off: 'hpPct', a: ['summonPct', 5, 'Carved Deep', { summonPct: 25 }], b: ['healPct', 4, 'Ancestral Care', { healPct: 14 }], c: ['el_storm', 5, 'Sky Father', { el_storm: 14 }], ks: ['Many Hands', 'summoner', { summonPct: 50 }] },
  { cls: 'carrion_witch', name: 'The Rookery', main: 'magPct', off: 'resPct', a: ['el_poison', 5, 'Rot', { el_poison: 15, dotPct: 10 }], b: ['statusPct', 3, 'Old Tongue', { statusPct: 10 }], c: ['el_shadow', 5, 'Crow-Black', { el_shadow: 14 }], ks: ['Lingering', 'linger', { statusPct: 5 }] },
  { cls: 'necromancer', name: 'The Ossuary', main: 'magPct', off: 'resPct', a: ['el_shadow', 5, 'Bone Deep', { el_shadow: 15 }], b: ['summonPct', 5, 'Grave Company', { summonPct: 20 }], c: ['el_blood', 5, 'Red Thread', { leech: 3, el_blood: 12 }], ks: ['Death’s Door', 'lastStand', { hpPct: 5 }] },
  { cls: 'arcane_sorcerer', name: 'The Observatory', main: 'magPct', off: 'resPct', a: ['el_arcane', 5, 'Star-Read', { el_arcane: 15 }], b: ['mpPct', 4, 'Deep Sky', { mpPct: 15, mpRegen: 1 }], c: ['crit', 1, 'Alignment', { crit: 5, critDmg: 12 }], ks: ['Elementalist', 'elementalist', { magPct: 4 }] },
  { cls: 'wizard', name: 'The Tower', main: 'magPct', off: 'resPct', a: ['el_fire', 5, 'Kindling', { el_fire: 15 }], b: ['el_cold', 5, 'Hoarfrost', { el_cold: 15, statusPct: 5 }], c: ['el_storm', 5, 'Stormcall', { el_storm: 15 }], ks: ['Frostbind', 'frostbind', { el_cold: 8 }] },
  { cls: 'doorkeeper', name: 'The Door', main: 'magPct', off: 'resPct', a: ['el_holy', 5, 'Lantern Oil', { el_holy: 12, healPct: 8 }], b: ['resPct', 4, 'The Long Watch', { resPct: 12, rsAll: 4 }], c: ['costPct', -2, 'Old Habits', { costPct: -8, mpRegen: 1 }], ks: ['Second Wind', null, { hpPct: 5 }, 'second_wind'] },
];
// the middle of the wheel: six notables that each teach something anyone can use, round one keystone
const CENTRE = [['The Square', 'rally', { hpPct: 5 }], ['The Mason’s Yard', 'stone_wall', { defPct: 6 }], ['The Chain Gate', 'chain_hook', { atkPct: 5 }],
  ['The Stopped Clock', 'time_lock', { magPct: 5 }], ['The Glasshouse', 'arcane_barrier', { resPct: 6 }], ['The Drum', 'battle_trance', { spd: 1 }]];
const SMALL_AMT = { hpPct: 3, mpPct: 4, atkPct: 3, magPct: 3, defPct: 4, resPct: 4, crit: 1 };

function build() {
  const nodes = [], edges = [], n = SECTORS.length, TAU = Math.PI * 2;
  const add = (id, x, y, kind, o) => { nodes.push({ id, x: Math.round(x), y: Math.round(y), kind, add: {}, ...o }); return id; };
  const link = (a, b) => edges.push([a, b]);
  const small = (id, x, y, k, v, sector) => add(id, x, y, 'small', { name: smallName(k), add: { [k]: v }, sector });
  const ang = (i) => -Math.PI / 2 + TAU * i / n;
  const at = (i, r, off = 0) => { const a = ang(i); return [Math.cos(a) * r - Math.sin(a) * off, Math.sin(a) * r + Math.cos(a) * off]; };
  const arc = (i, r, f) => { const a = ang(i) + (TAU / n) * f; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const SP = [800, 700, 600, 500, 400, 300, 200];
  SECTORS.forEach((S, i) => {
    const p = `s${i}_`;
    add(p + 'start', ...at(i, 900), 'start', { name: S.name, cls: S.cls, sector: i });
    // the spoke: its own stat, life, its guard, by turns, in to the middle
    const pattern = [S.main, 'hpPct', S.off, S.main, 'crit', S.main === 'hpPct' ? S.off : 'hpPct', S.main];
    SP.forEach((r, k) => { small(p + 'p' + k, ...at(i, r), pattern[k], SMALL_AMT[pattern[k]] || 3, i); link(k ? p + 'p' + (k - 1) : p + 'start', p + 'p' + k); });
    // three clusters off it, on alternate sides: three small ones and the notable at the far end
    [['a', 0, 1, 45, 40, 28], ['b', 2, -1, 38, 31, 24], ['c', 4, 1, 28, 23, 18]].forEach(([c, k, side, d0, step, wide]) => {
      const [stat, amt, name, nadd] = S[c], r = SP[k];
      small(p + c + 0, ...at(i, r, side * d0), stat, amt, i);
      small(p + c + 1, ...at(i, r + wide, side * (d0 + step)), stat, amt, i);
      small(p + c + 2, ...at(i, r - wide, side * (d0 + step)), stat, amt, i);
      add(p + c + 'n', ...at(i, r, side * (d0 + step * 2)), 'notable', { name, add: nadd, sector: i });
      link(p + 'p' + k, p + c + 0); link(p + c + 0, p + c + 1); link(p + c + 0, p + c + 2); link(p + c + 1, p + c + 'n'); link(p + c + 2, p + c + 'n');
    });
    // the rings that join it to the next sector round: the rim, an outer ring, a middle one, and the hub
    const q = `s${(i + 1) % n}_`;
    const ring = (tag, r, from, to, k1, v1, k2, v2) => {
      small(p + tag + 0, ...arc(i, r, 1 / 3), k1, v1, i); small(p + tag + 1, ...arc(i, r, 2 / 3), k2, v2, i);
      link(from, p + tag + 0); link(p + tag + 0, p + tag + 1); link(p + tag + 1, to);
    };
    ring('r', 900, p + 'start', q + 'start', 'defPct', 3, 'resPct', 3);
    ring('o', 700, p + 'p1', q + 'p1', 'hpPct', 2, 'rsAll', 1);
    ring('m', 500, p + 'p3', q + 'p3', i % 2 ? 'xpPct' : 'mpPct', i % 2 ? 1 : 3, i % 2 ? 'mpRegen' : 'goldPct', i % 2 ? 0.5 : 2);
    link(p + 'p6', q + 'p6');
    // the keystone, out past the rim between this start and the next
    const [kname, flag, kadd, grant] = S.ks;
    add(p + 'k', ...arc(i, 1010, 0.5), 'keystone', { name: kname, ks: flag || undefined, grant, add: kadd || {}, sector: i });
    link(p + 'r0', p + 'k'); link(p + 'r1', p + 'k');
  });
  CENTRE.forEach(([name, grant, cadd], j) => {
    const a = -Math.PI / 2 + TAU * (j + 0.5) / CENTRE.length;
    add('c' + j, Math.cos(a) * 100, Math.sin(a) * 100, 'notable', { name, grant, add: cadd, sector: -1 });
    for (let k = 0; k < 3; k++) link('c' + j, `s${j * 3 + k}_p6`);
  });
  CENTRE.forEach((_, j) => link('c' + j, 'c' + ((j + 1) % CENTRE.length)));
  add('core', 0, 0, 'keystone', { name: 'The Hollow’s Own', add: { move: 1, hpPct: 5 }, sector: -1 });
  CENTRE.forEach((_, j) => link('core', 'c' + j));
  return { nodes, edges };
}

const built = build();
export const NODES = built.nodes, EDGES = built.edges;
export const NODE = new Map(NODES.map((nd) => [nd.id, nd]));
export const ADJ = new Map(NODES.map((nd) => [nd.id, []]));
for (const [a, b] of EDGES) { ADJ.get(a).push(b); ADJ.get(b).push(a); }
export const STARTS = Object.fromEntries(NODES.filter((nd) => nd.kind === 'start').map((nd) => [nd.cls, nd.id]));
export const SECTOR_NAMES = SECTORS.map((S) => S.name);
/** What a node does, in a line or two (the skill it teaches is named by whoever shows it). */
export function nodeDesc(nd) {
  const out = [];
  if (nd.kind === 'start') out.push('Where this class begins.');
  if (nd.ks) out.push(KEYSTONES[nd.ks]);
  const d = descOf(nd.add); if (d) out.push(d + '.');
  return out.join(' ');
}

// ---- a hero's own: h.tree is the list of node ids taken (the start first), h.pts what quests have added ----
export const startOf = (cls) => STARTS[cls] || STARTS.paladin;
export const treeOf = (h) => (h.tree?.length ? h.tree : [startOf(h.cls)]);
export const pointsTotal = (h) => Math.max(0, h.lvl - 1) + (h.pts || 0);
export const pointsSpent = (h) => treeOf(h).length - 1;
export const pointsLeft = (h) => Math.max(0, pointsTotal(h) - pointsSpent(h));
/** Everything the taken nodes come to: { add: { stat: sum }, ks: { flag: true }, grants: [skill ids] }. */
export function treeSum(ids) {
  const add = {}, ks = {}, grants = [];
  for (const id of ids) {
    const nd = NODE.get(id); if (!nd) continue;
    for (const k in nd.add) add[k] = (add[k] || 0) + nd.add[k];
    if (nd.ks) ks[nd.ks] = true;
    if (nd.grant) grants.push(nd.grant);
  }
  return { add, ks, grants };
}
/** The nodes to take, in order, to reach `id` from what is held (the shortest way); [] if it is held, null if there is none. */
export function pathTo(h, id) {
  const have = new Set(treeOf(h));
  if (have.has(id)) return [];
  const prev = new Map(), q = [...have];
  for (const s of q) prev.set(s, null);
  for (let i = 0; i < q.length; i++) {
    for (const nb of ADJ.get(q[i]) || []) {
      if (prev.has(nb)) continue;
      prev.set(nb, q[i]); q.push(nb);
      if (nb === id) { const out = []; for (let c = id; c && !have.has(c); c = prev.get(c)) out.unshift(c); return out; }
    }
  }
  return null;
}
/** Takes the nodes (as many as there are points for). Returns how many were taken. */
export function allocate(h, ids) {
  h.tree = [...treeOf(h)];
  let n = 0;
  for (const id of ids) {
    if (pointsLeft(h) <= 0 || h.tree.includes(id) || !(ADJ.get(id) || []).some((nb) => h.tree.includes(nb))) break;
    h.tree.push(id); n++;
  }
  return n;
}
/** Whether a taken node can be given back: not the start, and nothing held would be cut off from the start by it. */
export function canRefund(h, id) {
  const have = treeOf(h);
  if (id === have[0] || !have.includes(id)) return false;
  const left = new Set(have); left.delete(id);
  const seen = new Set([have[0]]), q = [have[0]];
  for (let i = 0; i < q.length; i++) for (const nb of ADJ.get(q[i])) if (left.has(nb) && !seen.has(nb)) { seen.add(nb); q.push(nb); }
  return seen.size === left.size;
}
export function refund(h, id) { if (!canRefund(h, id)) return false; h.tree = treeOf(h).filter((x) => x !== id); return true; }
/** What it costs in gold to give back one node, and all of them. */
export const refundCost = (h) => 10 + h.lvl * 4;
export const respecCost = (h) => Math.round(pointsSpent(h) * refundCost(h) * 0.6);
export function respec(h) { h.tree = [startOf(h.cls)]; }

// How a careful player might spend a hero's points: the way to whichever node is worth most for the steps it takes,
// again and again. Auto-play never calls this (spending points is the player's work): tools/pace.mjs does, to measure
// a tended party against the dead, and the tree screen offers it nowhere.
const WORTH = { hpPct: 0.9, defPct: 0.35, resPct: 0.35, crit: 1, critDmg: 0.25, leech: 1.2, dodge: 0.8, block: 0.6, spd: 6, hpRegen: 3, rsAll: 0.7, move: 8, statusPct: 0.2, dotPct: 0.2, counter: 0.3, mpRegen: 1, mpPct: 0.1, costPct: -0.2 };
export function autoBuild(h, CLS) {
  const C = CLS[h.cls], mag = C.primary === 'int' || C.basic === 'mag';
  const els = new Set(C.skills.map((s) => s.el).filter(Boolean)), summons = C.skills.some((s) => s.kind === 'summon'), heals = C.skills.some((s) => s.kind === 'heal');
  const worth = (nd) => {
    let v = nd.kind === 'keystone' ? 6 : 0;
    for (const k in nd.add) {
      const a = nd.add[k];
      if (k === 'atkPct') v += a * (mag ? 0.25 : 1.2); else if (k === 'magPct') v += a * (mag ? 1.2 : 0.15);
      else if (k.startsWith('el_')) v += els.has(k.slice(3)) ? a * 0.45 : 0;
      else if (k === 'summonPct') v += summons ? a * 0.2 : 0; else if (k === 'healPct') v += heals ? a * 0.3 : 0;
      else v += a * (WORTH[k] || 0);
    }
    return v;
  };
  h.tree = [...treeOf(h)];
  for (let guard = 0; guard < 400 && pointsLeft(h) > 0; guard++) {
    const have = new Set(h.tree), prev = new Map(), dist = new Map(), q = [...have];
    for (const s of q) { prev.set(s, null); dist.set(s, 0); }
    let best = null;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], d = dist.get(c);
      if (d >= Math.min(6, pointsLeft(h))) continue;
      for (const nb of ADJ.get(c)) {
        if (prev.has(nb)) continue;
        prev.set(nb, c); dist.set(nb, d + 1); q.push(nb);
        let sum = 0; for (let x = nb; x && !have.has(x); x = prev.get(x)) sum += worth(NODE.get(x));
        const v = sum / (d + 1) + (d === 0 ? 0.01 : 0);
        if (!best || v > best.v) best = { v, id: nb };
      }
    }
    if (!best) break;
    const path = []; for (let x = best.id; x && !have.has(x); x = prev.get(x)) path.unshift(x);
    if (!allocate(h, path)) break;
  }
  return h;
}
