// The tree: one web of some four hundred and fifty nodes that every hero shares. Six lands lie round a small square in
// the middle, one for each family of classes, and each is laid out its own way: the Chapel is a cloister walked round,
// the Forge a hammer and its sparks, the Barrow a maze of passages, the Wildwood a spread of roots, the Gale a road
// that switches back on itself, the Observatory stars joined by long lines. Each class starts in its family's land and
// may walk anywhere from there: a point a level, and whatever grantPoints (game/party.js) hands out.
// Small nodes are a little of something; a notable is a good deal more; a keystone (five or six steps out from the
// nearest start) changes a rule of the fight and costs something for it. A hero holds three keystones at most.
// Nothing is written out node by node: LANDS says what each land holds, and the shape functions under it lay the land
// out (positions, edges). tools/check.mjs walks it; tools/pace.mjs measures what it adds.
//
// A node: { id, x, y, kind: 'start' | 'small' | 'notable' | 'keystone', name, add: { stat: amount }, ks, grant,
// sector (the land's index, -1 for the square), cls }. `add` keys are the ones party.js heroStats sums: hpPct mpPct
// atkPct magPct defPct resPct (percent), spd crit critDmg leech dodge block counter move jump (flat), mpRegen hpRegen
// (percent of the bar a turn), healPct dotPct summonPct statusPct costPct xpPct goldPct, rsAll (percent less harm from
// every element), el_<school> (percent more harm done with it) and rs_<school> (percent less harm taken from it).

const LABEL = {
  hpPct: ['% Life', 1], mpPct: ['% Mana', 1], atkPct: ['% Attack', 1], magPct: ['% Magic', 1], defPct: ['% Armor', 1], resPct: ['% Ward', 1],
  spd: [' Speed', 0], crit: ['% Crit', 0], critDmg: ['% harm on a crit', 0], leech: ['% Leech', 0], dodge: ['% chance to dodge a blow', 0],
  block: ['% chance to block half a blow', 0], counter: ['% chance to answer a close blow', 0], move: [' Move', 0], jump: [' Jump', 0],
  mpRegen: ['% of mana back each turn', 0], hpRegen: ['% of life back each turn', 0], healPct: ['% mending done', 0], dotPct: ['% harm from burns, poisons, bleeds and ground', 0],
  summonPct: ['% to what your summons have', 0], statusPct: ['% chance for your statuses to take', 0], costPct: ['% skill cost', 0],
  xpPct: ['% experience', 0], goldPct: ['% gold found', 0], rsAll: ['% less harm from every element', 0],
};
const SCHOOLS = { fire: 'fire', cold: 'cold', storm: 'storm', holy: 'holy', shadow: 'shadow', poison: 'poison', arcane: 'arcane', acid: 'acid', blood: 'blood', wind: 'wind', sound: 'sound', light: 'spirit', phys: 'plain blows' };
export function addLine(k, v) {
  const sg = v > 0 ? '+' : '';
  if (k.startsWith('el_')) return `${sg}${v}% harm with ${SCHOOLS[k.slice(3)] || k.slice(3)}`;
  if (k.startsWith('rs_')) return v > 0 ? `${v}% less harm from ${SCHOOLS[k.slice(3)] || k.slice(3)}` : `${-v}% more harm from ${SCHOOLS[k.slice(3)] || k.slice(3)}`;
  if (k === 'crit' && v <= -100) return 'No critical blows';
  if (k === 'dodge' && v <= -100) return 'Cannot dodge';
  const L = LABEL[k]; return L ? `${sg}${v}${L[0]}` : `${k} ${v}`;
}
const descOf = (add) => Object.entries(add || {}).map(([k, v]) => addLine(k, v)).join(', ');

// The keystones: what each does, in the player's words (Battle has the other half of a rule: search for `ks.` there;
// a keystone with no rule there is all in its numbers), its numbers (`add`, the cost among them) and the classes it
// is built for (autoBuild only reaches for those). A hero holds KEYSTONE_MAX of them at most.
export const KEYSTONE_MAX = 3;
export const KEYSTONES = {
  warden: 'Friends standing beside this hero take 15% less harm. This hero does a fifth less.',
  steadfast: 'Cannot be stunned, frozen, frightened or charmed. One less Speed and one less Move.',
  iron: 'Half as much Armor and Ward again, and a tenth more life. Cannot dodge, and one less Speed.',
  pyre: 'Burns this hero lays do twice the harm. A quarter less Ward, and fire does them a fifth more.',
  executioner: 'Half as much harm again to anything under a third of its life. A fifth less Armor and Ward.',
  firstStrike: 'Starts every fight most of the way to a turn. A fifth less life.',
  glass: 'A quarter more Attack and Magic. A quarter less life and a fifth less Armor.',
  vampire: 'Ten more Leech. Mending from anyone else is halved.',
  lastStand: 'Under a third of their own life: 30% more harm done, 20% less taken. A sixth less life.',
  linger: 'Statuses this hero lays on the other side last a turn longer. A tenth less harm done.',
  summoner: 'Summons have half as much again of everything. The hero’s own blows do a quarter less.',
  undying: 'Once a fight, a blow that would kill leaves one life instead. Their own mending is two fifths weaker.',
  deadeye: 'Blows from four tiles off or more do 25% more harm. A third less Armor, and one less Move.',
  echo: 'A skill that costs mana or rage has one chance in four to land a second time at half strength. Skills cost a third more.',
  overcharge: 'A critical blow shocks what it strikes. Crits do a third less extra harm.',
  swift: 'Two more Speed and one more Move. A quarter less life and a fifth less Armor.',
  elementalist: 'Striking a weakness does 30% more again, and a resisted blow loses half as much. Plain blows do a quarter less.',
  frostbind: 'Blows of cold have one chance in five to freeze. Fire does a third less for them, and a fifth more to them.',
  commander: 'Friends within two tiles of this hero do 10% more harm. A sixth less life.',
};
// [name, flag, add (the price is in it), the classes it suits]
const KS = {
  warden: ['Aegis of Faith', { defPct: 6, atkPct: -20, magPct: -20 }, ['paladin', 'lancer', 'slime_lord', 'doorkeeper']],
  steadfast: ['Unmoved', { hpPct: 8, spd: -1, move: -1 }, ['lancer', 'paladin', 'death_knight', 'slime_lord']],
  iron: ['Iron Skin', { defPct: 50, resPct: 50, hpPct: 10, dodge: -100, spd: -1 }, ['lancer', 'paladin', 'dragon_knight', 'slime_lord', 'death_knight']],
  pyre: ['Pyre', { el_fire: 10, resPct: -25, rs_fire: -20 }, ['dragon_knight', 'wizard', 'gunner']],
  executioner: ['Reckoning', { atkPct: 6, defPct: -20, resPct: -20 }, ['barbarian', 'ninja', 'death_knight']],
  firstStrike: ['First Strike', { spd: 1, hpPct: -20 }, ['dragoon', 'ninja', 'boomerang_knight']],
  glass: ['Glass Heart', { atkPct: 25, magPct: 25, hpPct: -25, defPct: -20 }, ['barbarian', 'dragoon', 'wizard', 'arcane_sorcerer', 'gunner', 'ranger']],
  vampire: ['Blood Rites', { leech: 10 }, ['death_knight', 'barbarian', 'necromancer']],
  lastStand: ['Death’s Door', { hpPct: -16 }, ['necromancer', 'barbarian', 'death_knight']],
  linger: ['Lingering', { statusPct: 6, atkPct: -10, magPct: -10 }, ['carrion_witch', 'necromancer', 'bard']],
  summoner: ['Many Hands', { summonPct: 20, atkPct: -25, magPct: -25 }, ['totem_master', 'necromancer', 'ranger']],
  undying: ['Undying', { hpPct: 6, healPct: -40 }, ['slime_lord', 'death_knight', 'paladin', 'lancer']],
  deadeye: ['Deadeye', { critDmg: 15, defPct: -33, move: -1 }, ['ranger', 'gunner', 'arcane_sorcerer']],
  echo: ['Echo', { atkPct: 4, magPct: 4, costPct: 33 }, ['boomerang_knight', 'bard', 'wizard']],
  overcharge: ['Overcharge', { crit: 4, critDmg: -33 }, ['gunner', 'ninja', 'boomerang_knight']],
  swift: ['Wind-Born', { spd: 2, move: 1, hpPct: -25, defPct: -20 }, ['ninja', 'boomerang_knight', 'dragoon', 'bard']],
  elementalist: ['Elementalist', { magPct: 4, el_phys: -25 }, ['arcane_sorcerer', 'wizard', 'totem_master']],
  frostbind: ['Frostbind', { el_cold: 10, el_fire: -33, rs_fire: -20 }, ['wizard', 'death_knight']],
  commander: ['Conductor', { magPct: 4, hpPct: -16 }, ['bard', 'totem_master', 'lancer', 'doorkeeper']],
};
export const KEYSTONE_SUITS = Object.fromEntries(Object.entries(KS).map(([k, v]) => [k, v[2]]));

// The six lands. classes: who starts there (in the order of the starts their shape lays down). pal: what a small node
// of each letter gives. notables: [name, add, grant] in the order the shape asks for them; ks: the keystones' flags
// likewise. hub: the notable on the square at the land's foot, and the skill it teaches anyone who walks there.
const LANDS = [
  { name: 'The Chapel', classes: ['paladin', 'lancer', 'doorkeeper'], shape: 'cloister',
    pal: { a: ['defPct', 3], b: ['hpPct', 2], c: ['healPct', 3], d: ['el_holy', 4], e: ['resPct', 3], f: ['block', 1], g: ['atkPct', 2], h: ['magPct', 2] },
    notables: [['Consecrated Ground', { el_holy: 10, healPct: 8 }], ['Blessed Steel', { defPct: 10, block: 3 }], ['Laying of Hands', { healPct: 14, hpRegen: 1 }],
      ['Tower Guard', { block: 5, defPct: 6 }], ['Unbroken Line', { hpPct: 8, hpRegen: 0.5 }], ['Answer in Kind', { counter: 8, atkPct: 5 }],
      ['Lantern Oil', { el_holy: 8, magPct: 5 }], ['The Long Watch', { resPct: 10, rsAll: 3 }], ['The Vigil Kept', { hpPct: 4 }, 'second_wind'],
      ['Choir Loft', { healPct: 8, magPct: 4 }], ['Bell Tower', { resPct: 6, statusPct: 6 }], ['Sanctified Arms', { atkPct: 6, el_holy: 6 }]],
    ks: ['steadfast', 'warden', 'iron'], hub: ['The Square', 'rally', { hpPct: 4 }] },
  { name: 'The Forge', classes: ['dragoon', 'dragon_knight', 'barbarian'], shape: 'hammer',
    pal: { a: ['atkPct', 2], b: ['hpPct', 2], c: ['el_fire', 4], d: ['critDmg', 4], e: ['crit', 1], f: ['el_storm', 4], g: ['defPct', 3] },
    notables: [['Wyrmfire', { el_fire: 10, dotPct: 8 }], ['Scaled Hide', { defPct: 8, resPct: 8 }], ['Dragon Heart', { hpPct: 8, hpRegen: 0.5 }],
      ['Heavy Hand', { atkPct: 6, critDmg: 10 }], ['Thick Hide', { hpPct: 10 }], ['War Path', { spd: 1, atkPct: 3 }],
      ['Falling Spear', { crit: 4, critDmg: 8 }], ['Sky-Born', { jump: 1, dodge: 4 }], ['Thunder Dive', { el_storm: 10, atkPct: 4 }],
      ['Bellows', { el_fire: 6, crit: 3 }], ['Quench', { defPct: 6, hpPct: 5 }], ['Hot Iron', { atkPct: 5, el_fire: 5 }],
      ['Slag Heap', { defPct: 5, rsAll: 3 }], ['Tempering', { atkPct: 4, crit: 2 }]],
    ks: ['pyre', 'executioner', 'firstStrike', 'glass'], hub: ['The Mason’s Yard', 'stone_wall', { defPct: 5 }] },
  { name: 'The Barrow', classes: ['death_knight', 'necromancer', 'carrion_witch'], shape: 'maze',
    pal: { a: ['atkPct', 2], b: ['magPct', 2], c: ['el_shadow', 4], d: ['el_cold', 4], e: ['el_poison', 4], f: ['leech', 1], g: ['summonPct', 4], h: ['statusPct', 3], i: ['hpPct', 2], j: ['dotPct', 4] },
    notables: [['Rime-Bound', { el_cold: 10, statusPct: 5 }], ['Blood Price', { leech: 3, hpPct: 5 }], ['Grave Cold', { el_shadow: 8, resPct: 8 }],
      ['Bone Deep', { el_shadow: 10, magPct: 4 }], ['Grave Company', { summonPct: 16 }], ['Red Thread', { leech: 2, el_blood: 10 }],
      ['Rot', { el_poison: 10, dotPct: 8 }], ['Old Tongue', { statusPct: 10 }], ['Crow-Black', { el_shadow: 8, statusPct: 4 }],
      ['Cold Comfort', { hpPct: 6, el_cold: 6 }], ['Black Candles', { magPct: 6, mpRegen: 1 }]],
    ks: ['vampire', 'lastStand', 'linger'], hub: ['The Chain Gate', 'chain_hook', { atkPct: 4 }] },
  { name: 'The Wildwood', classes: ['ranger', 'totem_master', 'slime_lord'], shape: 'roots',
    pal: { a: ['hpPct', 2], b: ['summonPct', 4], c: ['atkPct', 2], d: ['magPct', 2], e: ['el_poison', 4], f: ['el_acid', 4], g: ['crit', 1], h: ['el_storm', 4], i: ['healPct', 3] },
    notables: [['Steady Aim', { crit: 4, atkPct: 4 }], ['Pack Bond', { summonPct: 16 }], ['Barbed', { statusPct: 6, dotPct: 8 }],
      ['Carved Deep', { summonPct: 18 }], ['Ancestral Care', { healPct: 12 }], ['Sky Father', { el_storm: 10, magPct: 3 }],
      ['Royal Jelly', { hpPct: 10, hpRegen: 1 }], ['Caustic', { el_acid: 10, dotPct: 6 }], ['Brood', { summonPct: 14, hpPct: 4 }],
      ['Deep Roots', { hpPct: 6, rsAll: 3 }], ['Old Growth', { hpPct: 6, defPct: 6 }], ['Thornwall', { defPct: 5, counter: 4 }],
      ['Mycelium', { summonPct: 8, hpRegen: 0.5 }], ['Wolf Moon', { crit: 3, atkPct: 4 }], ['Mossbed', { hpPct: 5, healPct: 6 }]],
    ks: ['deadeye', 'summoner', 'undying'], hub: ['The Stopped Clock', 'time_lock', { magPct: 4 }] },
  { name: 'The Gale', classes: ['ninja', 'boomerang_knight', 'gunner'], shape: 'switchback',
    pal: { a: ['atkPct', 2], b: ['dodge', 1], c: ['crit', 1], d: ['critDmg', 4], e: ['el_wind', 4], f: ['el_storm', 4], g: ['el_fire', 4], h: ['hpPct', 2], i: ['el_poison', 4] },
    notables: [['Throat Cut', { critDmg: 16 }], ['Veil', { dodge: 3 }, 'smoke_veil'], ['Envenomed', { el_poison: 10, dotPct: 8 }],
      ['Tailwind', { el_wind: 10, spd: 1 }], ['Clean Return', { crit: 4, critDmg: 8 }], ['Sidestep', { dodge: 5 }],
      ['Black Powder', { el_fire: 8, atkPct: 4 }], ['Galvanic', { el_storm: 10 }], ['Clockwork', { summonPct: 16 }],
      ['Light Feet', { dodge: 3, hpPct: 4 }], ['Quick Hands', { spd: 1, crit: 2 }], ['Crosswind', { el_wind: 6, dodge: 2 }], ['Spent Brass', { atkPct: 4, critDmg: 6 }]],
    ks: ['swift', 'echo', 'overcharge'], hub: ['The Drum', 'battle_trance', { spd: 1 }] },
  { name: 'The Observatory', classes: ['wizard', 'arcane_sorcerer', 'bard'], shape: 'stars',
    pal: { a: ['magPct', 2], b: ['mpPct', 3], c: ['el_fire', 4], d: ['el_cold', 4], e: ['el_storm', 4], f: ['el_arcane', 4], g: ['el_sound', 4], h: ['mpRegen', 0.5], i: ['hpPct', 2], j: ['costPct', -2] },
    notables: [['Kindling', { el_fire: 10, magPct: 3 }], ['Hoarfrost', { el_cold: 10, statusPct: 4 }], ['Stormcall', { el_storm: 10, magPct: 3 }],
      ['Star-Read', { el_arcane: 10, magPct: 3 }], ['Deep Sky', { mpPct: 10, mpRegen: 1 }], ['Alignment', { crit: 4, critDmg: 8 }],
      ['Encore', { healPct: 10, costPct: -5 }], ['Perfect Pitch', { el_sound: 10, statusPct: 4 }], ['Quick Tempo', { spd: 1, mpRegen: 0.5 }],
      ['Long Lens', { magPct: 5, hpPct: 4 }], ['Orrery', { resPct: 8, rsAll: 3 }], ['The Lantern Room', { magPct: 4, mpPct: 6 }]],
    ks: ['frostbind', 'commander', 'elementalist'], hub: ['The Glasshouse', 'arcane_barrier', { resPct: 5 }] },
];
// the middle of the square: open to anyone who walks that far
const CORE = ['The Hollow’s Own', { move: 1, hpPct: 4 }];
const SMALL_NAME = { hpPct: 'Life', mpPct: 'Mana', atkPct: 'Attack', magPct: 'Magic', defPct: 'Armor', resPct: 'Ward', crit: 'Precision', critDmg: 'Cruelty', leech: 'Thirst', dodge: 'Footwork',
  block: 'Shield Arm', counter: 'Riposte', healPct: 'Mending', dotPct: 'Slow Harm', summonPct: 'Command', statusPct: 'Insistence', costPct: 'Thrift', mpRegen: 'Clear Head', hpRegen: 'Hardiness',
  xpPct: 'Study', goldPct: 'Sharp Eyes', rsAll: 'Temper', spd: 'Quickness' };
const smallName = (k) => (k.startsWith('el_') ? `${(SCHOOLS[k.slice(3)] || '').replace(/^./, (c) => c.toUpperCase())} Lore` : SMALL_NAME[k] || 'Node');

// ---- laying it out ----
// A land is drawn in its own polar frame: r out from the middle of the wheel, f degrees round from the land's own
// middle line (the six lands' middles are sixty degrees apart; a land keeps within about 27 degrees of its own).
// A spec says what a node is: a palette letter; 'N' (the land's next notable), 'K' (its next keystone), 'S' (its next
// start), '*' (a gate to the square), '<' or '>' (a road to the land before or after, in the order they are laid).
// How much of each the small nodes and notables really give against what LANDS writes (tools/pace.mjs is what this
// was set by: a hero's tree at level 200 comes to a little under twice the life and harm they would have without it).
const TAKE = { hpPct: 0.5, atkPct: 0.4, magPct: 0.4, defPct: 0.6, resPct: 0.6, critDmg: 0.5, crit: 0.6, leech: 0.7, healPct: 0.8, dotPct: 0.8 };
const taken = (add) => { const o = {}; for (const k in add) { const f = k.startsWith('el_') ? 0.4 : TAKE[k] ?? 1; o[k] = f === 1 ? add[k] : Math.max(1, Math.round(add[k] * f)); } return o; };
function build() {
  const nodes = [], edges = [], TAU = Math.PI * 2;
  const link = (a, b) => { if (a !== b && !edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a))) edges.push([a, b]); };
  const roads = LANDS.map(() => ({ in: [], out: [] })), gates = LANDS.map(() => []);
  LANDS.forEach((land, li) => {
    const th = -Math.PI / 2 + TAU * li / LANDS.length, P = (r, f) => [Math.cos(th + f * Math.PI / 180) * r, Math.sin(th + f * Math.PI / 180) * r];
    let nN = 0, nK = 0, nS = 0, n = 0;
    const pos = new Map();
    const make = (spec, r, f) => {
      const id = `l${li}_${n++}`, [x, y] = P(r, f), o = { id, x: Math.round(x), y: Math.round(y), sector: li, add: {} };
      if (spec === 'N') { const [name, add, grant] = land.notables[nN++ % land.notables.length]; Object.assign(o, { kind: 'notable', name, add: taken(add), grant }); }
      else if (spec === 'K') { const flag = land.ks[nK++]; const [name, add] = KS[flag]; Object.assign(o, { kind: 'keystone', name, ks: flag, add: { ...add } }); }
      else if (spec === 'S') { const cls = land.classes[nS++]; Object.assign(o, { kind: 'start', name: land.name, cls }); }
      else {
        const [k, v] = land.pal[spec] || land.pal.b || land.pal.a;
        Object.assign(o, { kind: 'small', name: smallName(k), add: taken({ [k]: v }) });
        if (spec === '*') gates[li].push(id);
        if (spec === '<') roads[li].in.push(id);
        if (spec === '>') roads[li].out.push(id);
      }
      nodes.push(o); pos.set(id, [r, f]); return id;
    };
    // a run of nodes from `from` (an id, or null) to the point (r, f): one node per spec, spaced evenly, the last at the point
    const run = (from, r1, f1, specs) => {
      const s = [...specs], ids = [];
      const [r0, f0] = from ? pos.get(from) : [r1, f1];
      s.forEach((sp, i) => { const t = from ? (i + 1) / s.length : 1; ids.push(make(sp, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t)); });
      let prev = from; for (const id of ids) { if (prev) link(prev, id); prev = id; }
      return ids;
    };
    const at = (spec, r, f) => make(spec, r, f);
    const join = (a, b, specs = '') => { const [r1, f1] = pos.get(b); const s = [...specs]; if (!s.length) { link(a, b); return []; } const [r0, f0] = pos.get(a); const ids = s.map((sp, i) => make(sp, r0 + (r1 - r0) * (i + 1) / (s.length + 1), f0 + (f1 - f0) * (i + 1) / (s.length + 1))); let p = a; for (const id of ids) { link(p, id); p = id; } link(p, b); return ids; };
    // a little ring round (r, f): `specs` round it, the first nearest the middle of the wheel
    const ring = (r, f, rad, specs, rot = 0) => {
      const s = [...specs], ids = [], [cx, cy] = P(r, f);
      s.forEach((sp, i) => {
        const a = th + f * Math.PI / 180 + Math.PI + rot + TAU * i / s.length, x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
        const rr = Math.hypot(x, y), ff = (Math.atan2(y, x) - th) * 180 / Math.PI; ids.push(make(sp, rr, ((ff + 540) % 360) - 180));
      });
      ids.forEach((id, i) => link(id, ids[(i + 1) % ids.length]));
      return ids;
    };
    SHAPES[land.shape]({ at, run, join, ring, link });
  });
  // the roads between lands: each land's '>' to the next one's '<', in order
  const far = (id) => { const nd = nodes.find((q) => q.id === id); return -Math.hypot(nd.x, nd.y); };
  for (const r of roads) { r.in.sort((a, b) => far(a) - far(b)); r.out.sort((a, b) => far(a) - far(b)); }
  LANDS.forEach((_, li) => { const o = roads[li].out, inn = roads[(li + 1) % LANDS.length].in; for (let k = 0; k < Math.min(o.length, inn.length); k++) link(o[k], inn[k]); });
  // the square: a notable at the foot of each land, joined round, and the Hollow's Own in the middle
  const hub = LANDS.map((land, li) => {
    const a = -Math.PI / 2 + TAU * li / LANDS.length, [name, grant, add] = land.hub, id = 'c' + li;
    nodes.push({ id, x: Math.round(Math.cos(a) * 190), y: Math.round(Math.sin(a) * 190), kind: 'notable', name, grant, add: { ...add }, sector: -1 });
    for (const g of gates[li]) link(g, id);
    return id;
  });
  hub.forEach((id, i) => link(id, hub[(i + 1) % hub.length]));
  nodes.push({ id: 'core', x: 0, y: 0, kind: 'notable', name: CORE[0], add: { ...CORE[1] }, sector: -1 });
  for (const id of hub) link('core', id);
  return { nodes, edges };
}

// The six shapes. Each lays down its land's three starts, the notables and keystones in the order LANDS lists them,
// two roads to each neighbour ('<' toward the land before, '>' toward the one after, outer road first) and a gate
// or two to the square ('*').
const SHAPES = {
  // The Chapel: a cloister walk with a start on three of its sides and a garden in the middle; the keystones out past
  // its corners and its head, side chapels off its flanks, a crypt under its foot.
  cloister({ at, run, join, ring, link }) {
    // the walk: its head (outer side, the paladin's), its two flanks (the lancer's, the doorkeeper's), its foot
    const head = [-20, -15, -10, -5, 0, 5, 10, 15, 20].map((f, i) => at(i === 0 || i === 8 ? 'N' : i === 4 ? 'S' : 'abeaeabea'[i], 960, f));
    const left = [880, 800, 720].map((r, i) => at(i === 1 ? 'S' : 'b', r, -20));
    const right = [880, 800, 720].map((r, i) => at(i === 1 ? 'S' : 'b', r, 20));
    const foot = [-20, -13, -7, 0, 7, 13, 20].map((f, i) => at(i === 3 ? 'N' : i === 0 || i === 6 ? 'g' : 'cfhcfh'[i - 1], 640, f));
    const walk = [...head, ...right, ...foot.slice().reverse(), ...left.slice().reverse()];
    for (let i = 0; i < walk.length; i++) link(walk[i], walk[(i + 1) % walk.length]);
    // the garden: a notable in the middle, a path to it from each start and from the foot
    const mid = at('N', 810, 0);
    join(left[1], mid, 'dh'); join(right[1], mid, 'dg'); join(head[4], mid, 'a'); join(foot[3], mid, 'c');
    // the keystones: past the head-left corner (five from the lancer), past the head-right (five from the
    // doorkeeper), and up a crooked path from the head (five from the paladin)
    run(head[0], 1200, -25, 'beK');
    run(head[8], 1200, 25, 'eaK');
    const h1 = run(head[4], 1100, 3, 'aN'); run(h1[1], 1290, -2, 'beK');
    // the bell towers above the head, either side of that path
    const bt = run(head[2], 1080, -11, 'hN'); link(bt[1], h1[0]);
    const bt2 = run(head[6], 1080, 11, 'gN'); link(bt2[1], h1[0]);
    // side chapels: a ring on each flank, a notable at the far side
    const lc = ring(800, -26.5, 50, 'baNa', 0), rc = ring(800, 26.5, 50, 'baNa', 0);
    link(left[1], lc[1]); link(right[1], rc[3]);
    // the crypt under the foot: two vaults
    const lv = ring(530, -12, 44, 'fcNa', 0.5); link(lv[0], foot[1]); link(lv[1], foot[2]);
    const rv = ring(530, 12, 44, 'fcNa', -0.5); link(rv[0], foot[5]); link(rv[2], foot[4]);
    // the roads to the neighbours: from the side chapels (outer) and the corners of the foot (inner)
    run(lc[2], 1000, -28, 'b<'); run(foot[0], 580, -27, 'e<');
    run(rc[2], 1000, 28, 'b>'); run(foot[6], 580, 27, 'e>');
    // the way down to the square, with a notable halfway
    run(foot[3], 380, 0, 'aNb*');
  },
  // The Forge: a hammer. Its haft runs from the square to the head; the head is a bar across, the dragoon where haft
  // meets head, the dragon knight and the barbarian at the bar's ends; sparks fly off the head in forks, the
  // keystones at their tips; the face of the hammer is a second bar under it, the bellows and the tub at its foot.
  hammer({ at, run, join, ring, link }) {
    const haft = run(null, 400, 0, '*'); const h2 = run(haft[0], 760, 0, 'bNab');
    const s2 = run(h2[3], 860, 0, 'S');
    const barL = run(s2[0], 860, -22, 'acdS'); const barR = run(s2[0], 860, 22, 'gbaS');
    // sparks: each end's own fork out to the rim, a notable where it splits, the keystone two further on
    const fl = run(barL[3], 1000, -24.5, 'cN'); run(fl[1], 1200, -26, 'baK'); run(fl[1], 1120, -17, 'cN');
    const fr = run(barR[3], 1000, 24.5, 'aN'); run(fr[1], 1200, 26, 'gdK'); run(fr[1], 1120, 17, 'aN');
    const fm = run(s2[0], 990, 0, 'eN'); const fm2 = run(fm[1], 1100, -6, 'f'); run(fm2[0], 1260, -9, 'eK');
    const fm3 = run(fm[1], 1100, 6, 'd'); run(fm3[0], 1260, 9, 'aK');
    link(fm2[0], fm3[0]);
    // the face: a second bar under the head, notables at its ends, and its sparks toward the square
    const face = run(h2[1], 660, -18, 'abN'); const face2 = run(h2[1], 660, 18, 'gbN');
    link(face[2], barL[1]); link(face2[2], barR[1]);
    // the bellows and the quench tub, low down either side of the haft
    const bl = ring(530, -11, 42, 'cNa', 0.6); link(bl[0], haft[0]); link(bl[2], h2[0]);
    const br = ring(530, 11, 42, 'gNb', -0.6); link(br[0], haft[0]); link(br[2], h2[0]);
    // the anvil's horns out past the head's ends, and the roads
    const hl = run(barL[2], 760, -25, 'dfN'); const hr = run(barR[2], 760, 25, 'efN');
    run(fl[0], 990, -28, 'a<'); run(hl[2], 580, -27, 'b<');
    run(fr[0], 990, 28, 'a>'); run(hr[2], 580, 27, 'b>');
    // the chimney: up the middle between the sparks, a notable at its top
    const ch = run(fm[0], 1050, 0, 'g'); void ch;
    // the quench tubs, between the haft and the face
    const q1 = ring(705, -9, 30, 'ebN', 0); link(q1[0], h2[2]); link(q1[1], face[1]);
    const q2 = ring(705, 9, 30, 'dbN', 0); link(q2[0], h2[2]); link(q2[2], face2[1]);
  },
  // The Barrow: passages. A grid of five lanes by six rungs with only some ways open, notables in the dead ends,
  // the starts in three chambers and the keystones in crypts at the ends of long passages.
  maze({ at, run, join, ring, link }) {
    const F = [-20, -10, 0, 10, 20], R = [500, 600, 700, 800, 900, 1000];
    // what stands at each crossing, rows from the inner rung out, five lanes to a row (a gap is solid rock)
    const M = ['ib*bi', 'cgagc', 'Sj hi', 'faSje', 'NcbdS', 'dNiNe'];
    const id = M.map((row, ri) => [...row].map((c, fi) => (c === ' ' ? null : at(c, R[ri], F[fi]))));
    // the open ways: along each rung ('-' to the next lane round) and out along each lane ('|' to the next rung out)
    const H = ['-  -', '----', '-  -', '--- ', '-  -', ' - -'], V = ['|| ||', '|||||', '| |||', '||| |', '| | |'];
    H.forEach((row, ri) => [...row].forEach((c, fi) => { if (c === '-' && id[ri][fi] && id[ri][fi + 1]) link(id[ri][fi], id[ri][fi + 1]); }));
    V.forEach((row, ri) => [...row].forEach((c, fi) => { if (c === '|' && id[ri][fi] && id[ri + 1][fi]) link(id[ri][fi], id[ri + 1][fi]); }));
    // (the starts: the death knight in lane 0 rung 2, the necromancer lane 2 rung 3, the carrion witch lane 4 rung 4)
    // the crypts: a keystone at the end of a passage out past the last rung
    const k1 = run(id[5][0], 1110, -22, 'f'); run(k1[0], 1210, -21, 'iK');          // blood rites
    const k2 = run(id[5][2], 1120, 0, 'c'); run(k2[0], 1300, 2, 'hK');                // death's door
    const k3 = run(id[5][4], 1090, 22, 'h'); run(k3[0], 1300, 21, 'jiK');              // lingering
    // ossuaries off the side lanes and between the crypts: rings, a notable in each
    const lo = ring(750, -26, 46, 'jNg', 0); link(lo[0], id[2][0]); link(lo[2], id[3][0]);
    const ro = ring(750, 26, 46, 'jNe', 0); link(ro[0], id[2][4]); link(ro[2], id[3][4]);
    const mo = ring(1080, -11, 42, 'bNa', 0); link(mo[0], id[5][1]);
    const mo2 = ring(1080, 11, 42, 'aNb', 0); link(mo2[0], id[5][3]);
    const g1 = ring(1185, -11, 36, 'cNd', 0); link(g1[0], mo[1]);
    const g2 = ring(1185, 11, 36, 'eNc', 0); link(g2[0], mo2[2]);
    // the roads out
    run(id[4][0], 960, -27, 'i<'); run(id[1][0], 570, -27, 'i<');
    run(id[4][4], 960, 27, 'i>'); run(id[1][4], 570, 27, 'i>');
    run(id[0][2], 400, 0, 'N*'); run(id[0][0], 430, -15, 'i'); run(id[0][4], 430, 15, 'i');
  },
  // The Wildwood: roots. From the square a trunk; from each start roots fork outward and fork again, a notable
  // where each splits, the keystones at the ends of the longest; fairy rings on the flanks.
  roots({ at, run, join, ring, link }) {
    const trunk = run(null, 400, 0, '*'); const t2 = run(trunk[0], 600, 0, 'aN');
    const s1 = run(t2[1], 760, -16, 'cS'); const s2 = run(t2[1], 780, 0, 'aS'); const s3 = run(t2[1], 760, 16, 'aS');
    // the ranger's roots: out and to one side, splitting twice
    const a = run(s1[1], 880, -20, 'gN'); run(a[1], 1110, -25, 'cgaK'); const a2 = run(a[1], 1030, -12, 'eN'); run(a2[1], 1160, -15, 'cN');
    // the totem master's: straight out, splitting into three
    const b = run(s2[1], 920, 0, 'dN'); run(b[1], 1090, -4, 'hbN'); run(b[1], 1150, 4, 'bdhK'); const b3 = run(b[1], 1030, 9, 'iN');
    // the slime lord's: out and to the other side
    const c = run(s3[1], 880, 20, 'fN'); run(c[1], 1110, 25, 'aaiK'); const c2 = run(c[1], 1030, 13, 'aN'); run(c2[1], 1170, 16, 'fN');
    // where roots of two meet underground
    link(a2[1], b[0]); link(c2[1], b3[0]);
    // the low roots, either side of the trunk
    const lr = run(t2[0], 560, -18, 'bdN'); const rr = run(t2[0], 560, 18, 'bcN');
    link(lr[2], s1[0]); link(rr[2], s3[0]);
    // a fairy ring on each flank
    const fl = ring(700, -25, 46, 'eaiN', 0.4); link(fl[0], lr[2]);
    const fr = ring(700, 25, 46, 'faiN', -0.4); link(fr[0], rr[2]);
    // the roads
    run(fl[3], 970, -28, 'a<'); run(lr[1], 500, -27, 'a<');
    run(fr[3], 970, 28, 'a>'); run(rr[1], 500, 27, 'a>');
    // the crown, high over the totem master's root
    const cr = run(b[0], 1000, -9, 'g'); link(cr[0], a[1]);
        run(lr[0], 450, -14, 'ba'); run(rr[0], 450, 14, 'ba');
  },
  // The Gale: a road that switches back on itself as it climbs, the starts at three of its bends, little loops at the
  // others, and the keystones out on the ends of spurs.
  switchback({ at, run, join, ring, link }) {
    const g = run(null, 400, 0, '*');
    const z1 = run(g[0], 510, 20, 'ahbN');                     // up to one side
    const z2 = run(z1[3], 630, -20, 'abhcS');                 // back across: the ninja at the bend
    const z3 = run(z2[4], 750, 20, 'deacS');                  // across again: the boomerang knight
    const z4 = run(z3[4], 870, -20, 'gfhgS');                 // and back: the gunner
    const z5 = run(z4[4], 1000, 20, 'cNaeN');                 // and once more, at the top
    // spurs to the keystones
    const k1 = run(z2[4], 790, -27, 'bN'); run(k1[1], 960, -26.5, 'iaK');           // wind-born: five from the ninja
    run(z5[4], 1220, 23, 'aeK');                                                     // echo: up past the boomerang knight's bend
    const k3 = run(z5[1], 1140, -4, 'cd'); run(k3[1], 1260, -1, 'K');              // overcharge: off the top road
    // loops at the turns
    const l1 = ring(560, -24, 42, 'bNd', 0); link(l1[0], z2[3]);
    const l2 = ring(780, 26, 42, 'fNa', 0); link(l2[0], z3[4]);
    const l3 = ring(1080, -22, 44, 'gNh', 0); link(l3[0], z4[4]);
    // the roads
    run(l3[1], 1070, -28.5, 'h<'); run(z1[0], 470, -26, 'h<');
    run(l2[1], 990, 28, 'h>'); run(z1[3], 560, 27, 'h>');
    // shortcuts across the switchbacks
    join(z2[1], z4[2], 'a'); join(z3[2], z5[2]);
    const l4 = ring(1125, 11, 40, 'cfNa', 0); link(l4[0], z5[3]);
  },
  // The Observatory: stars. Five little rings (constellations), each with a bright notable at its middle, joined by
  // long single lines; the starts on three of the rings; the keystones out past the rim on lines of their own.
  stars({ at, run, join, ring, link }) {
    const g = run(null, 400, 0, '*'); const g2 = run(g[0], 540, 0, 'iN');
    const C = (r, f, specs, rot = 0, rad = 52) => { const rr = ring(r, f, rad, specs, rot); const mid = at('N', r, f); link(mid, rr[0]); link(mid, rr[Math.floor(rr.length / 2)]); return rr; };
    const w = C(760, -15, 'Sacda', 0, 58), s = C(800, 13, 'Sfabf', 0, 58), b = C(970, -1, 'Sgihg', 0, 58);
    // (the wizard's ring, the astronomer's, and the bard's further out)
    const lo = C(1100, -19, 'acea', 0.3), ro = C(1100, 18, 'afha', -0.3);
    link(g2[1], w[0]); link(g2[1], s[0]);
    join(w[2], b[4], 'e'); join(s[3], b[1], 'b'); join(w[1], lo[0], 'j'); join(s[4], ro[0], 'j'); join(b[2], lo[1], 'a'); join(b[3], ro[3], 'a');
    // keystones: frostbind past the wizard's side, the conductor past the bard's, the elementalist past the astronomer's
    run(lo[2], 1260, -24, 'dK'); run(b[2], 1250, 1, 'giK'); run(ro[2], 1260, 23, 'fK');
    // the little star between the two lower rings
    const m = ring(625, 0, 28, 'bjh', 0); link(m[0], g2[1]); link(m[1], s[0]); link(m[2], w[0]);
    const lf = C(1165, -9, 'bia', 0, 46); link(lf[0], b[3]); link(lf[2], lo[1]);
    // the roads
    run(lo[3], 1000, -28, 'i<'); run(w[3], 640, -28, 'i<');
    run(ro[1], 1000, 28, 'i>'); run(s[1], 640, 28, 'i>');
  },
};

const built = build();
export const NODES = built.nodes, EDGES = built.edges;
export const NODE = new Map(NODES.map((nd) => [nd.id, nd]));
export const ADJ = new Map(NODES.map((nd) => [nd.id, []]));
for (const [a, b] of EDGES) { ADJ.get(a).push(b); ADJ.get(b).push(a); }
export const STARTS = Object.fromEntries(NODES.filter((nd) => nd.kind === 'start').map((nd) => [nd.cls, nd.id]));
/** The lands, for the tree's screen: name, and the angle of its middle line. */
export const LAND_INFO = LANDS.map((L, i) => ({ name: L.name, angle: -Math.PI / 2 + Math.PI * 2 * i / LANDS.length, classes: L.classes }));
export const SECTOR_NAMES = LANDS.map((L) => L.name);
/** What a node does, in a line or two (the skill it teaches is named by whoever shows it). */
export function nodeDesc(nd) {
  const out = [];
  if (nd.kind === 'start') out.push('Where this class begins.');
  if (nd.ks) { out.push(KEYSTONES[nd.ks]); const d = descOf(nd.add); if (d) out.push(`(${d}.)`); return out.join(' '); }
  const d = descOf(nd.add); if (d) out.push(d + '.');
  return out.join(' ');
}

// ---- a hero's own: h.tree is the list of node ids taken (the start first), h.pts what quests have added ----
export const startOf = (cls) => STARTS[cls] || STARTS.paladin;
export const treeOf = (h) => (h.tree?.length ? h.tree : [startOf(h.cls)]);
export const pointsTotal = (h) => Math.max(0, h.lvl - 1) + (h.pts || 0);
export const pointsSpent = (h) => treeOf(h).length - 1;
export const pointsLeft = (h) => Math.max(0, pointsTotal(h) - pointsSpent(h));
export const keystonesHeld = (h) => treeOf(h).filter((id) => NODE.get(id)?.kind === 'keystone').length;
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
/** The nodes to take, in order, to reach `id` from what is held (the shortest way, never through a keystone); [] if
 *  it is held, null if there is none. */
export function pathTo(h, id) {
  const have = new Set(treeOf(h));
  if (have.has(id)) return [];
  const prev = new Map(), q = [...have];
  for (const s of q) prev.set(s, null);
  for (let i = 0; i < q.length; i++) {
    for (const nb of ADJ.get(q[i]) || []) {
      if (prev.has(nb)) continue;
      prev.set(nb, q[i]);
      if (nb === id) { const out = []; for (let c = id; c && !have.has(c); c = prev.get(c)) out.unshift(c); return out; }
      if (NODE.get(nb).kind !== 'keystone') q.push(nb);
    }
  }
  return null;
}
/** Whether this node may be taken at all, keystones counted: '' if so, else why not. */
export function whyNot(h, id) {
  return NODE.get(id)?.kind === 'keystone' && keystonesHeld(h) >= KEYSTONE_MAX ? `A hero holds ${KEYSTONE_MAX} keystones at most. Give one back first.` : '';
}
/** Takes the nodes (as many as there are points for, and no keystone past the third). Returns how many were taken. */
export function allocate(h, ids) {
  h.tree = [...treeOf(h)];
  let n = 0;
  for (const id of ids) {
    if (pointsLeft(h) <= 0 || h.tree.includes(id) || !(ADJ.get(id) || []).some((nb) => h.tree.includes(nb)) || whyNot(h, id)) break;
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
// again and again, and only the keystones built for the class. Auto-play never spends points (that is the player's
// work); tools/pace.mjs uses this to measure a tended party, and the tree's Suggest button lights its next step.
const WORTH = { hpPct: 1, defPct: 0.35, resPct: 0.35, crit: 1, critDmg: 0.25, leech: 1.2, dodge: 0.8, block: 0.6, spd: 6, hpRegen: 3, rsAll: 0.7, move: 8, jump: 1, statusPct: 0.2, dotPct: 0.2, counter: 0.3, mpRegen: 1, mpPct: 0.1, costPct: -0.2 };
function worthFor(h, CLS) {
  const C = CLS[h.cls], mag = C.primary === 'int' || C.basic === 'mag';
  const els = new Set(C.skills.map((s) => s.el).filter(Boolean)), summons = C.skills.some((s) => s.kind === 'summon'), heals = C.skills.some((s) => s.kind === 'heal');
  return (nd) => {
    if (nd.kind === 'keystone' && !(KEYSTONE_SUITS[nd.ks] || []).includes(h.cls)) return -99;
    let v = nd.kind === 'keystone' ? 14 : 0;
    for (const k in nd.add) {
      const a = nd.add[k];
      if (nd.kind === 'keystone' && a < 0) continue;            // (a keystone built for the class is worth its price to it)
      if (k === 'atkPct') v += a * (mag ? 0.25 : 1.2); else if (k === 'magPct') v += a * (mag ? 1.2 : 0.15);
      else if (k.startsWith('el_')) v += els.has(k.slice(3)) ? a * 0.45 : 0;
      else if (k === 'summonPct') v += summons ? a * 0.2 : 0; else if (k === 'healPct') v += heals ? a * 0.3 : 0;
      else v += a * (WORTH[k] || 0);
    }
    return v;
  };
}
/** The next way autoBuild would take for this hero (node ids), or [] when there is nothing worth the walk. Points
 *  are not needed: the Suggest button shows the way whether or not the hero can pay for it yet. */
export function nextStep(h, CLS, budget = 6) {
  const worth = worthFor(h, CLS), have = new Set(treeOf(h)), prev = new Map(), dist = new Map(), q = [...have];
  for (const s of q) { prev.set(s, null); dist.set(s, 0); }
  let best = null;
  for (let i = 0; i < q.length; i++) {
    const c = q[i], d = dist.get(c);
    if (d >= budget || (d && NODE.get(c).kind === 'keystone')) continue;
    for (const nb of ADJ.get(c)) {
      if (prev.has(nb)) continue;
      prev.set(nb, c); dist.set(nb, d + 1); q.push(nb);
      if (whyNot(h, nb)) continue;
      let sum = 0; for (let x = nb; x && !have.has(x); x = prev.get(x)) sum += worth(NODE.get(x));
      const v = sum / (d + 1) + (d === 0 ? 0.01 : 0);
      if (!best || v > best.v) best = { v, id: nb };
    }
  }
  if (!best || best.v <= 0) return [];
  const path = []; for (let x = best.id; x && !have.has(x); x = prev.get(x)) path.unshift(x);
  return path;
}
export function autoBuild(h, CLS) {
  h.tree = [...treeOf(h)];
  for (let guard = 0; guard < 500 && pointsLeft(h) > 0; guard++) {
    const path = nextStep(h, CLS, Math.min(6, pointsLeft(h)));
    if (!path.length || !allocate(h, path)) break;
  }
  return h;
}
