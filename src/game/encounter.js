// What makes one fight unlike the last. Three things, all hung on Battle (b) from here:
//   - the fight's kind (b.goal): a plain rout, an ambush (the dead go first), a runner to stop before it gets clear,
//     a stray from the Hollow to get home alive, or ground to hold while more of them come
//   - a lord's own business (data/enemies.js LORD_KIT): a great blow wound up a turn ahead on marked ground, a court
//     called at two thirds, the ground itself turning at one third
//   - hazards: tiles that do something to whoever stands on them when their turn comes
// The AI reads all of it through Battle.badTiles and the marks on units (courier, ward): tactics.js.
import { manhattan, pick, esc } from '../core/util.js';
import { ZOMBIES, KIND, LORD_KIT, ZONE_KIT, ELITE, eliteChance } from '../data/enemies.js';
import { BOSS_LINES, HOLLOW_LORDS } from '../data/story_lore.js';
import { growth, diffOf } from '../data/scale.js';
import { STATUS } from '../data/classes.js';
import { STRAYS, RUNNER } from '../data/cast.js';
import { makeItem, tierForLevel, itemName } from '../data/items.js';
import { foeGear } from '../data/gear.js';
import { makePerson, makeZombie, withOverride, shadowDisc, setAnim, sleep } from '../gfx/models.js';
import { setGear } from '../gfx/gear.js';
import { setSide } from '../gfx/outline.js';
import { foeKey } from './explore.js';
import { lead, addToBag } from './party.js';
import { note } from './chronicle.js';
import { GOALS, NERVES, ordersOf } from './doctrine.js';
import { sfx } from '../core/audio.js';
import * as field from './field.js';

const K = (x, z) => x + ',' + z;
/** What kind of fight this pack makes of it. Lords, the keeper and anything with a score to settle are fought plain. */
export function pickKind(st, foes) {
  if (foes.some((f) => f.z.lord || f.z.boss || f.rival) || (st.stats?.fights || 0) < 2) return 'rout';
  const r = Math.random();
  if (r < 0.1) return 'ambush';
  if (r < 0.21 && foes.length >= 2) return 'courier';
  if (r < 0.32) return 'rescue';
  if (r < 0.41 && lead(st).lvl >= 3 && foes.length <= 4) return 'holdout';
  return 'rout';
}

// ---- elites: some of a pack, further out and on the harder settings, are more than their kind (data/enemies.js
// ELITE). Which ones is fixed by who they are, so the same pack has the same elite in it tomorrow. Worth twice the
// experience, better finds, and relics for the camp. ----
function hash(s) { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; }
export function makeElite(b, u) {
  const f = u.foe, z = u.zdef;
  if (!f || f.extra || z.lord || z.boss || u.rival) return;
  const d = diffOf(b.st), bold = NERVES.find((n) => n.id === ordersOf(b.st).nerve)?.elite || 1, hard = { gentle: 0.6, fair: 1, hard: 1.4, grim: 1.8 }[d.id] || 1;
  const r = hash(f.id + ':' + z.id);
  if (r >= eliteChance(u.lvl) * bold * hard) return;
  const ids = Object.keys(ELITE), first = ids[Math.floor(hash(f.id + 'a') * ids.length)];
  const second = u.lvl >= 60 && hash(f.id + 'b') < 0.4 ? ids[Math.floor(hash(f.id + 'c') * ids.length)] : null;
  u.elite = [];
  for (const id of new Set([first, second].filter(Boolean))) {
    const E = ELITE[id]; u.elite.push(E.name);
    if (E.hp) { u.s.hp = Math.round(u.s.hp * E.hp); }
    if (E.atk) { u.s.atk = Math.round(u.s.atk * E.atk); u.s.mag = Math.round(u.s.mag * E.atk); }
    if (E.spd) u.s.spd += E.spd;
    if (E.leech) u.s.leech = E.leech;
    if (E.rs) Object.assign(u.s.rs, E.rs);
    if (E.hexproof) u.hexproof = true;
    if (E.burst) u.eliteBurst = E.burst;
    if (E.st) u.st.push({ id: E.st, turns: 99 });
    if (E.shield) u.st.push({ id: 'shield', turns: 99, amt: Math.round(u.s.hp * E.shield) });
    if (E.scale && !u.model.userData.eliteScaled) { u.model.userData.eliteScaled = E.scale; u.model.scale.multiplyScalar(E.scale); }
  }
  // (an elite is a fifth more of everything besides, so the plain ones among them are still worth the name)
  u.s.hp = Math.round(u.s.hp * 1.5); u.s.atk = Math.round(u.s.atk * 1.12); u.s.mag = Math.round(u.s.mag * 1.12);
  u.hp = u.maxhp = u.s.hp; u.s.xp *= 2;
  u.name = `${u.elite.join(' ')} ${z.name}`; u.color = '#ffd27a';
}

// One more of the dead walking into a fight already begun (a wave, a lord's court).
export function spawnFoe(b, kind, level, x, z) {
  const zd = ZOMBIES[kind], n = (b.extraN = (b.extraN || 0) + 1);
  const model = withOverride(foeKey(zd, n), () => makeZombie(zd));
  setGear(model, foeGear(zd.id, n));
  setSide(model, 'foe');
  model.add(shadowDisc(0.34 * zd.scale));
  b.r.units.add(model);
  const u = b.addFoe({ id: `x${n}`, kind, z: zd, level, x, zz: z, model, extra: true });
  b.addBar(u);
  b.show.appear(u, { el: 'shadow', big: 0 });
  return u;
}
// free ground nearest a point (within the field), for whoever is arriving
function freeNear(b, x, z, n = 1, far = 6) {
  const out = [];
  for (let rad = 1; rad <= far && out.length < n; rad++) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
    if (Math.abs(dx) + Math.abs(dz) !== rad || out.length >= n) continue;
    const X = x + dx, Z = z + dz;
    if (b.open(X, Z) && !b.unitAt(X, Z) && !b.trapAt(X, Z) && !out.some((o) => o.x === X && o.z === Z)) out.push({ x: X, z: Z });
  }
  return out;
}

// A lord's kit: its kind's own, or for a zone's keeper the zone's (ZONE_KIT), and the words the story gives it.
function lordKit(z) {
  const zone = z.boss && z.zone, base = (zone && ZONE_KIT[zone]) || LORD_KIT[z.id];
  if (!base) return null;
  const cry = (zone && BOSS_LINES[zone]?.cry) || HOLLOW_LORDS[z.id]?.cry || base.cry;
  return cry === base.cry ? base : { ...base, cry };
}

export function setup(b) {
  const kind = b.opts.kind || 'rout', o = (b.goal = { kind, ...GOALS[kind] });
  const foes = b.units.filter((u) => u.side === 'foe'), L = b.origin;
  for (const u of foes) {
    const kit = lordKit(u.zdef);
    if (kit) { u.kit = kit; u.lord = true; u.phase = 0; u.windT = 2; u.lordTurns = 0; }
  }
  if (kind === 'ambush') for (const u of foes) u.ct = 100 + Math.random() * 20;
  if (kind === 'courier') {
    const c = [...foes].sort((a, c2) => c2.s.spd - a.s.spd)[0];
    c.courier = true; c.flee = true; c.name = 'The runner'; c.color = '#ffd27a';
    o.who = c;
  }
  if (kind === 'rescue') {
    const d = pick(STRAYS), lvl = lead(b.st).lvl;
    const cx = foes.reduce((a, f) => a + f.x, 0) / foes.length, cz = foes.reduce((a, f) => a + f.z, 0) / foes.length;
    // between the party and the dead, nearer the party
    const spot = b.flood(L.x, L.z, 5).filter((t) => t.d >= 3 && !b.unitAt(t.x, t.z)).sort((a, c2) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(c2.x - cx, c2.z - cz))[0] || freeNear(b, L.x, L.z)[0];
    if (!spot) { o.kind = 'rout'; o.title = ''; return; }
    const model = setSide(withOverride('folk_' + d.id, () => makePerson(d.look)), 'party');
    model.add(shadowDisc()); b.r.units.add(model);
    const G = growth(lvl), hp = Math.round(60 * G);
    const u = { id: 'ward', side: 'party', ward: true, flee: true, stray: d, name: d.name, lvl, x: spot.x, z: spot.z, hp, mp: 0, maxhp: hp, maxmp: 0,
      s: { hp, mp: 0, atk: 0, mag: 0, def: Math.round(3 * G), res: Math.round(3 * G), spd: 6, move: 3, jump: 1, crit: 0, leech: 0, rs: {}, ks: {} },
      skills: [], basic: null, cd: {}, ct: 50, st: [], tally: { dealt: 0, taken: 0, healed: 0, kills: 0, low: 1 }, model, alive: true, ai: true, color: '#9fd6ff', face: [0, 1] };
    b.place(u); b.units.push(u);
    o.who = u;
  }
  if (kind === 'holdout' || kind === 'gate') { o.rounds = kind === 'gate' ? 4 : 5; o.round = 0; o.waves = kind === 'gate' ? [2, 3] : [2, 4]; }
}
/** After the HUD is up: the goal's plate, and whoever needs a bar. */
export function begin(b) {
  const o = b.goal;
  if (o.kind === 'rescue' && o.who) { b.addBar(o.who); b.later(() => b.g.ui.speak(o.who.name, o.who.stray.cry, { big: true }), 900); }
  drawGoal(b);
}
export function drawGoal(b) {
  const o = b.goal;
  if (!b.goalEl) return;
  let sub = o.text;
  if (o.kind === 'courier') sub = !o.who.alive ? (o.who.gone ? 'It got away.' : 'Stopped.') : o.text;
  if (o.kind === 'rescue') sub = o.who.alive ? `${o.who.name}: ${o.who.hp}/${o.who.maxhp}` : `${o.who.name} is dead.`;
  if (o.rounds) sub = o.round > o.rounds ? 'Held.' : `Round ${Math.max(1, o.round)} of ${o.rounds}${o.waves.some((w) => w > o.round) ? ' · more are coming' : ''}`;
  b.goalEl.innerHTML = o.title ? `<b>${esc(o.title)}</b><span>${esc(sub)}</span>` : '';
}

// ---- tiles to keep off: what the AI is told (key -> how much it's shunned) ----
export function badTiles(b, u) {
  const out = new Map();
  if (!u.lord) for (const h of b.hazards) out.set(K(h.x, h.z), 8);
  // ground the other side has fouled (and a blow of theirs held over a tile)
  // (and our own, which bites us at half: Battle.run)
  for (const z of b.zones) if (!z.heal) for (const t of z.tiles) out.set(K(t.x, t.z), Math.max(out.get(K(t.x, t.z)) || 0, z.side !== b.sd(u) ? 6 : 3));
  for (const o of b.units) if (o.alive && o.held && !o.held.unit && o.side !== b.sd(u)) for (const t of b.shapeTiles(o, o.held.sk, o.held.x, o.held.z)) out.set(K(t.x, t.z), 30);
  for (const o of b.units) if (o.alive && o.wind && o.side !== u.side) for (const t of o.wind.tiles) out.set(K(t.x, t.z), 40);
  return out;
}
export function drawMarks(b) {
  b.r.clearHighlights('!haz'); b.r.clearHighlights('!wind');
  b.r.highlight(b.hazards, 'hazard', '!haz');
  for (const o of b.units) if (o.alive && o.wind) b.r.highlight(o.wind.tiles, 'danger', '!wind');
}
export function clearMarks(b) { b.r.clearHighlights('!haz'); b.r.clearHighlights('!wind'); }
function addHazards(b, lord, n) {
  const st = lord.kit.hazard, near = b.foesOf(lord).filter((o) => !o.ward);
  const pool = [];
  for (const o of near) for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = o.x + dx, Z = o.z + dz; if (b.open(X, Z) && !b.hazards.some((h) => h.x === X && h.z === Z) && !pool.some((p) => p.x === X && p.z === Z)) pool.push({ x: X, z: Z }); }
  for (let i = 0; i < n && pool.length; i++) { const t = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; b.hazards.push({ ...t, st, turns: 4, by: lord.id }); }
  drawMarks(b);
}

/** The start of anybody's turn: the ground under them, and the fight's own clock. Returns true if the fight ended. */
export async function turnStart(b, u) {
  const o = b.goal;
  const h = b.hazards.find((q) => q.x === u.x && q.z === u.z);
  if (h && !u.lord && u.alive) {
    b.say(`The ground has ${b.nm(u)}: ${esc(STATUS[h.st].name.toLowerCase())}.`, 'st');
    b.addStatus(u, [h.st, 2, 1]);
    b.hurt(u, Math.max(1, Math.round(u.maxhp * 0.04)), null, 'dot', 0, 'the ground');
    if (!u.alive) { b.checkOver(); return b.over; }
  }
  if (o.rounds && u.hero && u === b.units.find((q) => q.hero && q.alive)) {
    o.round++;
    if (o.round > o.rounds) { drawGoal(b); b.held = true; b.say('<b>The dead think better of it</b> and go back into the trees.', 'sys'); b.finish('win'); return true; }
    if (o.waves.includes(o.round)) await wave(b);
    drawGoal(b);
  }
  if (o.kind === 'rescue' || o.kind === 'courier') drawGoal(b);
  return b.over;
}
async function wave(b) {
  const foes = b.units.filter((q) => q.side === 'foe' && !q.lord), base = foes.filter((q) => q.alive);
  const kinds = [...new Set(foes.map((q) => q.foe.kind))], lvl = Math.round(foes.reduce((a, q) => a + q.lvl, 0) / Math.max(1, foes.length)) || lead(b.st).lvl;
  // from the field's edge, on the side the dead came from
  const cx = base.length ? base[0].x : b.b.x0, cz = base.length ? base[0].z : b.b.z0;
  const edge = b.tiles.filter((t) => (t.x === b.b.x0 || t.x === b.b.x1 || t.z === b.b.z0 || t.z === b.b.z1) && b.open(t.x, t.z) && !b.unitAt(t.x, t.z))
    .sort((a, c) => manhattan(a.x, a.z, cx, cz) - manhattan(c.x, c.z, cx, cz));
  const n = Math.min(2, edge.length);
  if (!n || !kinds.length) return;
  b.say('<b>More of them</b> come out of the trees.', 'sys');
  b.g.ui.banner('More of them', 'Out of the trees', true);
  sfx.alert(false);
  for (let i = 0; i < n; i++) { const t = edge[i * 2] || edge[i]; const u = spawnFoe(b, pick(kinds), lvl, t.x, t.z); u.ct = 40; }
  b.drawOrder();
  await b.wait(700);
}

// ---- whoever runs rather than fights: the stray makes for the party, the runner for the trees ----
export async function fleeTurn(b, u) {
  const foes = b.foesOf(u), R = [...b.reach(u).values()].filter((t) => !t.pass || (t.x === u.x && t.z === u.z));
  const nearFoe = (t) => foes.reduce((m, f) => Math.min(m, manhattan(t.x, t.z, f.x, f.z)), 99);
  const edge = (t) => Math.min(t.x - b.b.x0, b.b.x1 - t.x, t.z - b.b.z0, b.b.z1 - t.z);
  let best = null, bv = -1e9;
  for (const t of R) {
    let v;
    if (u.courier) v = -edge(t) * 2 + Math.min(4, nearFoe(t)) * 0.6;
    else {
      const friends = b.friendsOf(u).filter((f) => f.hero);
      v = Math.min(5, nearFoe(t)) * 1.2 - friends.reduce((m, f) => Math.min(m, manhattan(t.x, t.z, f.x, f.z)), 99) * 0.7;
    }
    if (b.hazards.some((h) => h.x === t.x && h.z === t.z)) v -= 6;
    if (v > bv) { bv = v; best = t; }
  }
  b.setIntent(u, u.courier ? 'making for the trees' : 'keeping behind you');
  if (best && (best.x !== u.x || best.z !== u.z)) await b.moveTo(u, best);
  u.moved = u.acted = true;
  if (u.courier && u.alive && edge(u) === 0) {
    u.alive = false; u.gone = true; u.model.visible = false; if (u.bar) u.bar.style.display = 'none';
    b.float(u, 'Gone', 'bad');
    b.say(`<b>${esc(RUNNER.away)}</b>`, 'sys');
    drawGoal(b);
    b.checkOver();
  }
  await b.wait(160);
}

// ---- a lord's turn. Not every lord fights the same three beats: each has a way of its own (SCRIPTS), chosen for it in
// SCRIPT_OF (or by its kit's `script`), and a shape to its great blow (`shape`):
//   court   adds at two thirds, the ground turning at one third (the old way, kept for a few)
//   flee    at half its life it goes, to the far side of the field, puts a wall between, and mends there with company
//   shield  at seven tenths its court comes, and nothing much gets through to it while any of them stands
//   twin    winds up every other turn, and from two thirds on two blows at once
//   lines   from three quarters on curses the ground in lines across the field, two at once from two fifths
//   waves   calls its own in waves from the field's edge (four fifths, a half, a quarter), and again when they are all down
// shapes: blast (round the aimed tile), lane (three wide, from the lord out to the edge), cross (a plus through the aimed
// tile), ring (all round the lord itself: step away). Whatever the shape, it winds up when it would catch two or more of
// them, moving first if it must; it waits a turn or two for that before it settles for one. Returns true when the turn is spent.
export const SCRIPTS = ['court', 'flee', 'shield', 'twin', 'lines', 'waves'];
const SCRIPT_OF = {
  warden: ['waves', 'blast'], dryking: ['shield', 'ring'], abbess: ['lines', 'cross'], stoker: ['twin', 'lane'], bone_golem: ['court', 'blast'],
  harpy_queen: ['flee', 'blast'], red_knight: ['lines', 'lane'], necro_lord: ['shield', 'blast'], flesh_demon: ['waves', 'ring'], abyssal_mouth: ['twin', 'ring'],
  bone_hydra: ['twin', 'cross'], gravehart: ['court', 'lane'], dragon_black: ['flee', 'cross'], dragon_green: ['lines', 'blast'], dragon_red: ['twin', 'lane'],
  dragon_undead: ['shield', 'cross'],
  karnhold: ['court', 'lane'], deeps: ['lines', 'cross'], glasssea: ['flee', 'blast'], warrens: ['waves', 'blast'], vaults: ['shield', 'lane'], emberroad: ['twin', 'lane'],
  redoubt: ['shield', 'blast'], foundry: ['lines', 'cross'], kingsroad: ['waves', 'ring'], carrowsewers: ['lines', 'blast'], playhouse: ['flee', 'ring'],
  kingsbarrow: ['shield', 'cross'], underfort: ['twin', 'lane'], redcourt: ['waves', 'cross'], lastdoor: ['court', 'ring'], seat: ['twin', 'cross'],
};
const SHAPES = ['blast', 'lane', 'cross', 'ring'];
/** How a lord fights: [script, shape], from its kit if it says, else SCRIPT_OF, else fixed by its name. */
export function scriptOf(u) {
  const z = u.zdef, key = (z.boss && z.zone && SCRIPT_OF[z.zone]) ? z.zone : z.id, k = u.kit || {};
  const [sc, sh] = SCRIPT_OF[key] || [SCRIPTS[Math.floor(hash(key + 's') * SCRIPTS.length)], SHAPES[Math.floor(hash(key + 'h') * SHAPES.length)]];
  return [SCRIPTS.includes(k.script) ? k.script : sc, SHAPES.includes(k.shape) ? k.shape : sh];
}
// the tiles a lord standing at (lx,lz) would mark, aiming at (cx,cz)
function pattern(b, u, shape, lx, lz, cx, cz) {
  const big = u.kit.big, out = [], seen = new Set();
  const add = (x, z) => { const k = K(x, z); if (!seen.has(k) && b.inBounds(x, z) && b.w.walkable(x, z) && !(x === lx && z === lz)) { seen.add(k); out.push({ x, z }); } };
  if (shape === 'ring') { for (const t of b.aoeTiles({ aoe: Math.max(2, big.aoe) }, lx, lz)) add(t.x, t.z); return out; }
  if (shape === 'cross') { add(cx, cz); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i <= 3; i++) add(cx + dx * i, cz + dz * i); return out; }
  if (shape === 'lane') {
    const dx = Math.sign(cx - lx), dz = Math.sign(cz - lz), d = Math.abs(cx - lx) >= Math.abs(cz - lz) ? [dx, 0] : [0, dz];
    if (!d[0] && !d[1]) return out;
    for (let i = 1; i <= big.r[1] + 2; i++) for (let j = -1; j <= 1; j++) add(lx + d[0] * i + d[1] * j, lz + d[1] * i + d[0] * j);
    return out;
  }
  for (const t of b.aoeTiles(big, cx, cz)) add(t.x, t.z);
  return out;
}
// how much of theirs a pattern catches (a hero counts whole, a summon or the stray half)
const caught = (b, u, tiles) => tiles.reduce((a, t) => { const o = b.unitAt(t.x, t.z); return a + (o && o.side !== u.side ? (o.hero ? 1 : 0.5) : 0); }, 0);
// the best great blow from anywhere it could walk to this turn: { t (where to stand), tiles, x, z, n }
function bestBlow(b, u, shape, skip = null) {
  const foes = b.foesOf(u), big = u.kit.big;
  const R = u.moved ? [{ x: u.x, z: u.z, d: 0 }] : [...b.reach(u).values()].filter((t) => !t.pass || (t.x === u.x && t.z === u.z));
  let best = null;
  for (const t of R) {
    const aims = shape === 'ring' ? [{ x: t.x, z: t.z }] : foes.filter((o) => manhattan(o.x, o.z, t.x, t.z) <= big.r[1] + (shape === 'lane' ? 2 : 1));
    for (const c of aims) {
      let tiles = pattern(b, u, shape, t.x, t.z, c.x, c.z);
      if (skip) tiles = tiles.filter((q) => !skip.has(K(q.x, q.z)));
      // (judged from where it would stand: a hero it would walk past isn't where the blow lands)
      const n = caught(b, u, tiles) - t.d * 0.01;
      if (!best || n > best.n) best = { t, tiles, x: c.x, z: c.z, n };
    }
  }
  return best;
}
async function phase(b, u, n, cry) {
  u.phase = n;
  if (cry) { b.say(`<b>${esc(cry)}</b>`, 'sys'); b.g.ui.banner(u.name, cry, true); }
  setAnim(u.model, 'taunt', 0.6, 'cast'); sfx.alert(false);
  await b.wait(500);
}
// its own called up round it (or from the field's edge): `court` marks them as its, for the shield to count
function callCourt(b, u, n, fromEdge = false) {
  const kinds = u.kit.adds.filter((id) => KIND[id] != null);
  if (!kinds.length) return 0;
  let spots;
  if (fromEdge) {
    const foes = b.foesOf(u), cx = foes.reduce((a, o) => a + o.x, 0) / Math.max(1, foes.length), cz = foes.reduce((a, o) => a + o.z, 0) / Math.max(1, foes.length);
    spots = b.tiles.filter((t) => (t.x === b.b.x0 || t.x === b.b.x1 || t.z === b.b.z0 || t.z === b.b.z1) && b.open(t.x, t.z) && !b.unitAt(t.x, t.z))
      .sort((a, c) => manhattan(a.x, a.z, u.x, u.z) - manhattan(c.x, c.z, u.x, u.z) + (manhattan(c.x, c.z, cx, cz) - manhattan(a.x, a.z, cx, cz)) * 0.3).filter((t, i) => i % 2 === 0).slice(0, n);
  } else spots = freeNear(b, u.x, u.z, n, 4);
  spots.forEach((t, i) => { const a = spawnFoe(b, KIND[kinds[i % kinds.length]], Math.max(1, u.lvl - 2), t.x, t.z); a.ct = 60; a.court = u.id; });
  b.drawOrder();
  return spots.length;
}
const courtUp = (b, u) => b.units.some((o) => o.alive && o.court === u.id);
// the shield: while any of its court stands it takes a tenth of what it is dealt (Battle.damage reads `bulwark`)
function breakBulwark(b, u) {
  if (!u.bulwark) return;
  u.bulwark = false;
  b.say(`<b>The ward goes out of ${esc(u.name)}.</b> Its court is down.`, 'sys');
  b.show.word(u, 'Unwarded', 'bad'); b.r.fx.flash('#d8c8ff', 0.2);
  b.addStatus(u, ['curse', 2, 1], null);
}
/** Someone has gone down: a lord whose court is gone loses its ward. */
export function onDeath(b, o) {
  if (!o.court) return;
  const L = b.units.find((q) => q.id === o.court);
  if (L && L.alive && L.bulwark && !courtUp(b, L)) breakBulwark(b, L);
}
// ground cursed in a line through as many of them as it can find: a row or a column across the field
function curseLines(b, u, n) {
  const foes = b.foesOf(u), lines = [];
  for (const o of foes) { lines.push({ row: true, k: o.z }); lines.push({ row: false, k: o.x }); }
  const score = (L) => foes.filter((o) => (L.row ? o.z === L.k : o.x === L.k)).length;
  lines.sort((a, c) => score(c) - score(a));
  const taken = [];
  for (const L of lines) {
    if (taken.length >= n) break;
    if (taken.some((q) => q.row === L.row && q.k === L.k)) continue;
    taken.push(L);
    const from = L.row ? b.b.x0 : b.b.z0, to = L.row ? b.b.x1 : b.b.z1;
    for (let i = from; i <= to; i++) {
      const x = L.row ? i : L.k, z = L.row ? L.k : i;
      if (b.w.walkable(x, z) && !(x === u.x && z === u.z) && !b.hazards.some((h) => h.x === x && h.z === z)) b.hazards.push({ x, z, st: u.kit.hazard, turns: 3, by: u.id });
    }
  }
  drawMarks(b);
  return taken.length;
}
// gone, to the far side of the field, with a wall between and some of its own about it
async function flee(b, u) {
  const foes = b.foesOf(u), cx = foes.reduce((a, o) => a + o.x, 0) / Math.max(1, foes.length), cz = foes.reduce((a, o) => a + o.z, 0) / Math.max(1, foes.length);
  const spot = b.tiles.filter((t) => b.open(t.x, t.z) && !b.unitAt(t.x, t.z) && !b.trapAt(t.x, t.z) && freeNear(b, t.x, t.z, 3, 2).length >= 2)
    .sort((a, c) => Math.hypot(c.x - cx, c.z - cz) - Math.hypot(a.x - cx, a.z - cz))[0];
  if (!spot) return;
  const L = { el: u.kit.big.el || 'shadow', big: 1 };
  b.show.vanish(u, L); u.model.visible = false;
  await b.wait(320);
  u.x = spot.x; u.z = spot.z; b.place(u); b.faceTo(u, Math.round(cx), Math.round(cz));
  b.show.appear(u, L);
  b.direct(u.model.position, 0.8, 800);
  // a wall two tiles out toward them, across their way
  const dx = Math.sign(cx - spot.x), dz = Math.sign(cz - spot.z), d = Math.abs(cx - spot.x) >= Math.abs(cz - spot.z) ? [dx, 0] : [0, dz];
  const wsk = { id: 'lords_wall', name: 'its wall', el: L.el === 'phys' ? null : L.el, wall: { n: 5, turns: 3 } };
  const tiles = b.wallTiles(spot, wsk, spot.x + d[0] * 2, spot.z + d[1] * 2);
  if (tiles.length) field.addWall(b, u, wsk, tiles);
  callCourt(b, u, 1);
  b.addStatus(u, ['regen', 3, 1], u);
  b.say(`${b.nm(u)} is across the field before anyone sees it go, behind a wall.`, 'st');
  await b.wait(400);
}
export async function lordTurn(b, u) {
  const kit = u.kit, frac = u.hp / u.maxhp, [script, shape] = (u.script ||= scriptOf(u));
  u.lordTurns++;
  // the ground it has turned goes back, in time
  for (const h of b.hazards) if (h.by === u.id) h.turns--;
  if (b.hazards.some((h) => h.turns <= 0)) { b.hazards = b.hazards.filter((h) => h.turns > 0); drawMarks(b); }
  // its phases, by its way
  if (script === 'court') {
    if (u.phase < 1 && frac <= 0.66) { await phase(b, u, 1, kit.cry[1]); callCourt(b, u, kit.adds.length); b.addStatus(u, ['might', 3, 1], u); await b.wait(500); }
    if (u.phase < 2 && frac <= 0.33) { await phase(b, u, 2, kit.cry[2]); b.r.fx.shake(0.3); b.r.fx.flash('#ff6a4a', 0.25); addHazards(b, u, 5); b.addStatus(u, ['haste', 4, 1], u); await b.wait(400); }
    else if (u.phase >= 2 && u.lordTurns % 3 === 0) addHazards(b, u, 2);
  } else if (script === 'flee') {
    if (u.phase < 1 && frac <= 0.5) { await phase(b, u, 1, kit.cry[1]); u.wind = null; drawMarks(b); await flee(b, u); u.windT = 2; u.moved = u.acted = true; return true; }
    if (u.phase < 2 && frac <= 0.25) { await phase(b, u, 2, kit.cry[2]); addHazards(b, u, 4); b.addStatus(u, ['haste', 3, 1], u); }
  } else if (script === 'shield') {
    if (u.phase < 1 && frac <= 0.7) {
      await phase(b, u, 1, kit.cry[1]);
      if (callCourt(b, u, kit.adds.length + 1)) { u.bulwark = true; b.show.word(u, 'Warded by its court', 'good'); b.say(`Nothing much gets through to ${b.nm(u)} while its court stands.`, 'st'); }
      await b.wait(400);
    }
    if (u.phase < 2 && frac <= 0.3) { await phase(b, u, 2, kit.cry[2]); addHazards(b, u, 4); }
    if (u.bulwark && !courtUp(b, u)) breakBulwark(b, u);
  } else if (script === 'twin') {
    if (u.phase < 1 && frac <= 0.66) { await phase(b, u, 1, kit.cry[1]); b.addStatus(u, ['might', 3, 1], u); }
    if (u.phase < 2 && frac <= 0.33) { await phase(b, u, 2, kit.cry[2]); callCourt(b, u, kit.adds.length); }
  } else if (script === 'lines') {
    if (u.phase < 1 && frac <= 0.75) { await phase(b, u, 1, kit.cry[2]); curseLines(b, u, 1); }
    else if (u.phase >= 1 && u.lordTurns % 3 === 0) curseLines(b, u, u.phase >= 2 ? 2 : 1);
    if (u.phase < 2 && frac <= 0.4) { await phase(b, u, 2, kit.cry[1]); callCourt(b, u, kit.adds.length); curseLines(b, u, 2); }
  } else if (script === 'waves') {
    const at = [0.8, 0.55, 0.3];
    if (u.phase < at.length && frac <= at[u.phase]) { await phase(b, u, u.phase + 1, u.phase === 0 ? kit.cry[1] : null); b.say('<b>More of them</b> come in from the edge of the field.', 'sys'); callCourt(b, u, 2, true); u.quiet = 0; await b.wait(300); }
    else if (u.phase >= 1 && !courtUp(b, u) && ++u.quiet >= 3) { u.quiet = 0; callCourt(b, u, 1, true); b.say(`${b.nm(u)} calls, and something answers from the trees.`, 'st'); }
    if (u.phase >= 3 && u.lordTurns % 3 === 0) addHazards(b, u, 2);
  }
  if (u.wind) { await strike(b, u); return true; }
  if (--u.windT <= 0) {
    // where its great blow would catch two or more of them, walking there first if it must (one will do once it has waited)
    let best = bestBlow(b, u, shape);
    const two = script === 'twin' && u.phase >= 1;
    if (best && (best.n >= 2 || (best.n >= 1 && u.windT <= -2))) {
      if (best.t.x !== u.x || best.t.z !== u.z) { await b.moveTo(u, best.t); if (!u.alive) return true; best = bestBlow(b, u, shape) || best; }
      let tiles = best.tiles;
      if (two) { const more = bestBlow(b, u, shape === 'ring' ? 'blast' : shape, new Set(tiles.map((t) => K(t.x, t.z)))); if (more && more.n >= 1) tiles = [...tiles, ...more.tiles]; }
      u.wind = { x: best.x, z: best.z, tiles };
      b.faceTo(u, best.x, best.z);
      setAnim(u.model, 'cast', 0.8, 'attack');
      b.setIntent(u, `winding up ${kit.big.name}${two ? ', twice over' : ''}`);
      b.float(u, kit.big.name + '…', 'bad');
      b.say(`<b>${esc(kit.cry[0])}</b> The marked ground is where it lands.`, 'sys');
      b.g.ui.banner(kit.big.name, shape === 'ring' ? 'Get away from it' : 'Get off the marked ground', true);
      b.r.fx.shake(0.16); sfx.alert(false);
      drawMarks(b);
      b.direct(u.model.position, 0.8, 900);
      b.g.banter.say('windup', { chance: 0.8 });
      await b.wait(900);
      u.moved = u.acted = true;
      return true;
    }
    // (not yet: it fights as it would, and looks again next turn; the longer it waits the less it asks)
  }
  return false;
}
async function strike(b, u) {
  const sk = u.kit.big, w = u.wind, [script] = u.script || ['court'];
  u.wind = null; u.windT = script === 'twin' ? 2 : 3;
  b.faceTo(u, w.x, w.z);
  b.say(`${b.nm(u)} · <b class="sk">${esc(sk.name)}</b>`, 'act');
  const L = b.show.look(u, sk);
  try { b.show.banner(u, sk, L); } catch { /* the name is in the log either way */ }
  setAnim(u.model, 'attack', 0.6, 'attack');
  b.camAt = b.show.ground(w.x, w.z);
  await b.wait(380);
  try { b.show.land(u, sk, L, w.x, w.z); b.show.windLand?.(u, w, L); } catch { /* no picture for it: the numbers still land */ }
  b.r.fx.shake(0.4); b.r.fx.flash('#ffd0a0', 0.3); b.r.fx.stop(0.08);
  sfx.burst(sk, b.show.ground(w.x, w.z), true);
  let n = 0;
  for (const t of w.tiles) {
    const o = b.unitAt(t.x, t.z);
    if (!o || o.side === u.side) continue;
    n++;
    const d = b.damage(u, o, sk, false, u);
    b.hurt(o, d.n, u, d.crit ? 'crit' : '');
    b.lastHit = d.n; b.addStatus(o, sk.st, u); b.lastHit = 0;
  }
  if (!n) b.say('It lands on nobody.', 'st');
  clearMarks(b); drawMarks(b);
  u.moved = u.acted = true;
  await b.wait(500);
  b.show.end();
  b.checkOver();
}

/** When it's won: what the fight's kind adds to the spoils. Returns lines for the result. */
export function spoils(b) {
  const o = b.goal, st = b.st, lines = [], lvl = lead(st).lvl;
  if (o.kind === 'courier' && o.who && !o.who.gone) {
    const gold = Math.round(70 * growth(lvl)), it = makeItem(pick(['ring', 'amulet', 'ring']), tierForLevel(lvl), 2);
    st.gold += gold; const kept = addToBag(st, it);
    lines.push(`${RUNNER.caught} <b>${gold}</b> gold${kept ? ` and a <b>${esc(itemName(it))}</b>` : ''}.`);
    note(st, 'find', `Stopped a runner with the pack’s takings: ${gold} gold${kept ? ' and a ' + itemName(it) : ''}.`);
  } else if (o.kind === 'courier') note(st, 'fight', 'A runner got clear with whatever it was carrying.');
  if (o.kind === 'rescue' && o.who) {
    if (o.who.alive) {
      const gold = Math.round(90 * growth(lvl)); st.gold += gold;
      lines.push(`<i>“${esc(o.who.stray.thanks)}”</i> — ${esc(o.who.name)}. <b>${gold}</b> gold.`);
      note(st, 'join', `Got ${o.who.name} home to the Hollow alive. ${gold} gold, pressed on you.`);
      st.dread = Math.max(0, st.dread - 3);
    } else { lines.push(`${esc(o.who.name)} did not come home.`); note(st, 'fall', `${o.who.name} of the Hollow died in the pines, in the middle of your fight.`); st.dread = Math.min(100, st.dread + 4); }
  }
  if (o.rounds && b.held) { const gold = Math.round(60 * growth(lvl)); st.gold += gold; lines.push(`You held. <b>${gold}</b> gold from the Watch, for the ground.`); }
  return lines;
}
export function cleanup(b) {
  clearMarks(b);
  for (const u of b.units) if (u.foe?.extra) { sleep(u.model); b.r.units.remove(u.model); }
  // (an elite's size is the fight's, not the body's)
  for (const u of b.units) if (u.model.userData.eliteScaled) { u.model.scale.multiplyScalar(1 / u.model.userData.eliteScaled); u.model.userData.eliteScaled = 0; }
}
