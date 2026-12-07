// The fight. It happens where everyone is standing: the walk stops, the party is placed round the
// leader, and then it is turns, Final Fantasy Tactics style. Speed fills each unit's clock; a turn is
// a move and an act in either order; height, facing and reach all matter.
//
// What a turn does is decided here; how it looks (the circles, the cut-ins, the numbers) is show.js.
// Beyond the plain blows and spells a skill may: push or pull (`push`, `pull`: tiles; into a wall or a body
// hurts), chain from one body to the next (`chain`), run in a straight line or fan out in a cone (`shape`),
// leave a trap on a tile (kind 'trap'), step through the air to where it is aimed (`blink`), land behind its
// target (`dash: 'behind'`), finish the badly hurt (`execute`), put someone's turn back (`delay`) or bring an
// ally's forward (kind 'tempo'), clear what ails them (kind 'cleanse'), stand the fallen up (kind 'revive'),
// or cost life as well as mana (`hpCost`). A status may be a ward that soaks harm, a doom that falls when it
// runs out, a riposte, a taunt, or the wyrm.
// And, from the second eight skills on (data/classes.js): ground that stays and works on whoever starts a turn on it
// (`zone`), walls (kind 'wall'), shields, marks that burst, everything near a point dragged to it (`pullAll`), a line
// to the field's edge (`beam`), a jump that lands hard (`leap`), a blow held a turn (`charge`), a second lesser blow
// (`echo`), cooldowns (`cd`), and points built and spent (`build`, `spend`). A hero's tree adds rules of its own:
// search for `ks.` (data/tree.js KEYSTONES says each in words).
import { el, esc, manhattan, clamp } from '../core/util.js';
import { CLASSES, STATUS, SUMMONS, COMBOS, comboFor, POINTS } from '../data/classes.js';
import { CONSUMABLES, rollLoot, itemName, RARITY, dustFor } from '../data/items.js';
import { zombieStats, ZOMBIES, KIND } from '../data/enemies.js';
import { gapXp, diffOf, growth } from '../data/scale.js';
import { HEROES } from '../data/cast.js';
import { heroStats, heroSkills, basicAttack, gainXp, noteKill, partyHeroes, addToBag } from './party.js';
import { ordersOf } from './doctrine.js';
import { campLevel, reserveShare, studyBonus } from './camp.js';
import * as field from './field.js';
import { plan as tacPlan, intent, threat, isGreat } from './tactics.js';
import * as enc from './encounter.js';
import { skillArt } from '../ui/art.js';
import { pipRow, statusSvg } from '../ui/statusicons.js';
import { note } from './chronicle.js';
import { heroModel, ground, clinks } from './explore.js';
import { stowGear } from '../gfx/gear.js';
import { withOverride, sleep, wake, shadowDisc, setAnim, setRest, animate, canPlay, blowTimes } from '../gfx/models.js';
import { palOf } from '../gfx/fx.js';
import { Vector3 as THREE_V3 } from 'three';
import { setSide } from '../gfx/outline.js';
import { DPAD } from '../core/input.js';
import { sfx } from '../core/audio.js';
import { music } from '../core/music.js';
import { Show } from './show.js';
import { CombatLog } from '../ui/combatlog.js';

const K = (x, z) => x + ',' + z;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const ITEM_SKILLS = {
  potion: { id: 'item_potion', item: 'potion', name: CONSUMABLES.potion.name, cost: 0, r: [0, 1], aoe: 0, at: 'ally', kind: 'item' },
  ether: { id: 'item_ether', item: 'ether', name: CONSUMABLES.ether.name, cost: 0, r: [0, 1], aoe: 0, at: 'ally', kind: 'item' },
  tonic: { id: 'item_tonic', item: 'tonic', name: CONSUMABLES.tonic.name, cost: 0, r: [1, 1], aoe: 0, at: 'fallen', kind: 'item' },
};
const tally = () => ({ dealt: 0, taken: 0, healed: 0, kills: 0, low: 1 });
const lifeCost = (u, sk) => (sk.hpCost ? Math.max(1, Math.round(u.maxhp * sk.hpCost)) : 0);
/** What a skill costs this one, after what their tree takes off it. */
export const costOf = (u, sk) => (sk.cost ? Math.max(1, Math.round(sk.cost * (1 + (u.s.costPct || 0) / 100))) : 0);
const POINT_MAX = 5;
const DOT_SHARE = 0.35;        // a poison, a burn, a bleed: this much of the blow that laid it, each turn it lasts
const power = (u) => Math.max(u.s.atk, u.s.mag);

export class Battle {
  constructor(g, foes, alerted, opts = {}) {
    this.opts = opts; this.hazards = []; this.zones = []; this.walls = []; this.wallSet = new Set(); this.call = { cd: 0, left: 0, mode: null, focus: null };
    this.g = g; this.st = g.st; this.w = g.world; this.r = g.r;
    this.units = []; this.over = false; this.lock = false; this.xp = 0; this.slain = [];
    this.sel = { mode: 'place' }; this.active = null; this.cursor = null; this.hover = null;
    this.camAt = null;            // where a big skill wants the camera (show.js sets it)
    this.traps = [];              // { owner, side, x, z, sk }
    this.batch = false;           // a multi-hit skill is landing: its blows are summed in the log, not listed
    const L = g.explore.leader;
    this.origin = { x: L.x, z: L.z };
    // the field: a square round the leader, stretched to take in every foe
    let x0 = L.x - 8, x1 = L.x + 8, z0 = L.z - 8, z1 = L.z + 8;
    for (const f of foes) { x0 = Math.min(x0, f.x - 2); x1 = Math.max(x1, f.x + 2); z0 = Math.min(z0, f.zz - 2); z1 = Math.max(z1, f.zz + 2); }
    this.b = { x0: Math.max(0, x0), x1: Math.min(this.w.N - 1, x1), z0: Math.max(0, z0), z1: Math.min(this.w.N - 1, z1) };
    this.tiles = [];
    for (let z = this.b.z0; z <= this.b.z1; z++) for (let x = this.b.x0; x <= this.b.x1; x++) this.tiles.push({ x, z });

    // the dead who are near but not in this fight still stand where they stood: nobody walks through them
    this.aside = new Set(g.explore.foes.filter((f) => !foes.includes(f)).map((f) => f.zz * this.w.N + f.x));
    // where each of the party stood in the line when it was seen: they walk from there to their places (enter), and
    // back to it once it's over (close). (One with nowhere to stand in the line waited on the leader's tile, unseen.)
    this.home = new Map(g.explore.actors.map((a) => [a.hero, a.model.visible ? { x: a.x, z: a.z, rot: a.model.rotation.y } : { x: L.x, z: L.z, rot: a.model.rotation.y, unseen: true }]));
    this.alerted = alerted;
    for (const a of g.explore.actors) a.model.visible = false;
    for (const f of foes) this.addFoe(f);
    // where the party may be placed: a few steps round the leader (this.spots, and for each of them see setOut)
    this.setOut(partyHeroes(this.st).map((h) => this.addHero(h, L.x, L.z)), L);
    for (const u of this.units) if (u.side === 'party') this.faceTo(u, alerted.x, alerted.zz);

    const hs = this.units.filter((u) => u.hero);
    this.norm = Math.max(1, hs.reduce((a, u) => a + u.maxhp, 0) / hs.length / 60);   // what one point of life is worth to the AI's sums
    enc.setup(this);
    this.threat = threat(this.units.filter((u) => u.hero), this.units.filter((u) => u.side === 'foe'));
    this.buildHud();
    enc.begin(this);
    this.cursor = { x: L.x, z: L.z };
    this.enter().then(() => { if (!this.over) { if (this.st.auto || this.goal.kind === 'ambush') this.begin(); else this.showPlacement(); } });
  }

  // ---- units ----
  addHero(h, x, z) {
    const s = heroStats(h), C = CLASSES[h.cls], rage = C.resource === 'rage';
    const model = heroModel(h, true); model.add(shadowDisc()); this.r.units.add(model);   // (drawn once in place: enter)
    const u = { id: h.id, side: 'party', hero: h, name: h.name, lvl: h.lvl, x, z, s, hp: Math.max(1, Math.min(h.hp, s.hp)), mp: rage ? 0 : Math.min(h.mp, s.mp), maxhp: s.hp, maxmp: s.mp,
      skills: heroSkills(h), basic: basicAttack(h), ct: s.ks.firstStrike ? 70 + Math.random() * 10 : Math.random() * 30, st: [], cd: {}, pts: 0, ptsKind: C.points || null, tally: tally(), model, alive: true, ai: false, rage, color: C.color, face: [0, -1] };
    this.place(u); this.units.push(u); return u;
  }
  addFoe(f) {
    // (its body, if it was asleep: one drawn in from past where the dead are woken by the party's nearness would fight
    // the whole fight as a ring and a bar)
    wake(f.model);
    const s = zombieStats(f.kind, f.level, diffOf(this.st));
    // (the dead start a little ahead of the party: it was they who saw you)
    const u = { id: f.id, side: 'foe', foe: f, zdef: f.z, name: f.z.name, lvl: f.level, x: f.x, z: f.zz, s, hp: s.hp, mp: 0, maxhp: s.hp, maxmp: 0,
      skills: f.z.skills.filter((sk) => !sk.lvl || f.level >= sk.lvl), basic: null, cd: {}, pts: 0, rival: !!f.rival, ct: f.z.ambush ? 100 : 25 + Math.random() * 35, st: [], tally: tally(), model: f.model, alive: true, ai: true, undead: !f.z.living, color: '#9aa88a', face: [0, 1] };
    enc.makeElite(this, u);
    this.place(u); this.units.push(u); return u;
  }
  addSummon(caster, kind, x, z) {
    const d = SUMMONS[kind];
    for (const o of this.units) if (o.alive && o.owner === caster.id && o.kind === kind) this.kill(o, null, true);   // one of each at a time
    // no more of them at once than three (the oldest goes)
    const mine = this.units.filter((o) => o.alive && o.owner === caster.id);
    if (mine.length >= 3) this.kill(mine[0], null, true);
    const pow = power(caster), m = 1 + (caster.s.summonPct || 0) / 100;
    const s = { hp: Math.round(caster.maxhp * d.hp * m), mp: 0, atk: Math.round(pow * d.atk * m), mag: Math.round(pow * d.atk * m), def: Math.round(caster.s.def * 0.7 * m), res: Math.round(caster.s.res * 0.7 * m), spd: caster.s.spd, move: d.move, jump: d.jump, crit: 3, leech: 0, rs: {}, el: caster.s.el || {}, ks: {} };
    const model = setSide(withOverride(d.model), caster.side); model.add(shadowDisc(0.3)); this.r.units.add(model);
    if (d.scale) model.scale.multiplyScalar(d.scale);
    const friendly = d.kind === 'heal' || d.kind === 'buff';
    const basic = { id: 'attack', name: d.kind === 'heal' ? 'Mend' : d.kind === 'buff' ? 'Quicken' : 'Attack', cost: 0, r: d.r, aoe: 0, at: friendly ? 'ally' : 'enemy', kind: d.kind, pow: 1, basic: true, el: d.el, chain: d.chain, st: d.st };
    const u = { id: caster.id + '_' + kind, side: caster.side, owner: caster.id, kind, summon: true, name: d.name, lvl: caster.lvl, x, z, s, hp: s.hp, mp: 0, maxhp: s.hp, maxmp: 0,
      skills: [], basic, ct: 40, st: d.taunt ? [{ id: 'taunt', turns: 99 }] : [], cd: {}, pts: 0, tally: tally(), model, alive: true, ai: true, undead: kind === 'skeleton' || kind === 'ghoul', color: caster.color, face: caster.face };
    this.place(u); this.units.push(u); this.addBar(u); return u;
  }
  // for the sounds: what a unit strikes with (its weapon, or the dead's own claws, teeth and chains),
  // and whether it clinks as it moves (mail or plate on, or chains)
  weaponOf(u, sk) {
    if (u.hero) return u.hero.equip.weapon?.kind || 'sword';
    if (u.summon) return { wolf: 'bite', dire_wolf: 'bite', ghoul: 'bite', squire: 'sword', captain: 'sword', reaver: 'sword', turret: 'pistol' }[u.kind] || 'claw';
    return { chain_sweep: 'chain', slam: 'slam', bite: 'bite' }[sk.id] || 'claw';
  }
  clinks(u) { return u.hero ? clinks(u.hero) : u.zdef?.id === 'brute'; }
  place(u) { u.model.visible = true; u.model.position.set(u.x, this.w.y(u.x, u.z), u.z); }
  faceTo(u, x, z) { const dx = x - u.x, dz = z - u.z; if (!dx && !dz) return; u.face = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)]; u.model.rotation.y = Math.atan2(dx, dz); }
  unitAt(x, z) { return this.units.find((u) => u.alive && u.x === x && u.z === z); }
  trapAt(x, z) { return this.traps.find((p) => p.x === x && p.z === z); }
  inBounds(x, z) { return x >= this.b.x0 && x <= this.b.x1 && z >= this.b.z0 && z <= this.b.z1; }
  open(x, z) { return this.inBounds(x, z) && this.w.walkable(x, z) && !this.wallSet.has(K(x, z)) && !this.g.explore.npcAt.has(z * this.w.N + x) && !this.aside.has(z * this.w.N + x); }
  has(u, id) { return u.st.some((s) => s.id === id); }
  // whose side u is fighting on this turn: its own, unless it has been charmed
  sd(u) { return u.turned ? (u.side === 'foe' ? 'party' : 'foe') : u.side; }
  foesOf(u) { const me = this.sd(u); return this.units.filter((o) => o.alive && o !== u && o.side !== me); }
  friendsOf(u) { const me = this.sd(u); return this.units.filter((o) => o.alive && (o === u || o.side === me)); }
  // nobody can pick out someone unseen with a blow meant for one
  hidden(o, u, sk) { return o.side !== this.sd(u) && !sk.aoe && !sk.shape && this.has(o, 'stealth'); }
  // lords, the keepers and the great bodies (`huge`) are not knocked about or drawn in
  unmoved(u) { return !!(u.zdef?.boss || u.zdef?.lord || u.zdef?.huge); }
  // a skill aimed at friends rather than foes
  good(sk) { return ['heal', 'buff', 'cleanse', 'revive', 'tempo'].includes(sk.kind) || (sk.kind === 'item' && sk.at !== 'fallen'); }
  // the log's way of naming someone
  nm(u) { return `<b class="${u.side}" style="color:${u.color}">${esc(u.name)}</b>`; }

  // tiles within n steps of a point, ignoring units (for placement)
  flood(x, z, n) {
    const seen = new Map([[K(x, z), { x, z, d: 0 }]]), q = [{ x, z, d: 0 }];
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; if (c.d >= n) continue;
      for (const [dx, dz] of DIRS) {
        const X = c.x + dx, Z = c.z + dz;
        if (seen.has(K(X, Z)) || !this.open(X, Z) || Math.abs(this.w.height(X, Z) - this.w.height(c.x, c.z)) > 2) continue;
        const t = { x: X, z: Z, d: c.d + 1 }; seen.set(K(X, Z), t); q.push(t);
      }
    }
    return q;
  }
  moveRange(u) { return this.has(u, 'root') || u.held ? 0 : this.has(u, 'slow') ? Math.ceil(u.s.move / 2) : u.s.move; }
  // where a unit can walk this turn: Map of key -> {x, z, d, prev}
  reach(u) {
    const start = { x: u.x, z: u.z, d: 0, prev: null }, seen = new Map([[K(u.x, u.z), start]]), q = [start], n = this.moveRange(u);
    for (let i = 0; i < q.length; i++) {
      const c = q[i]; if (c.d >= n) continue;
      for (const [dx, dz] of DIRS) {
        const X = c.x + dx, Z = c.z + dz;
        if (seen.has(K(X, Z)) || !this.open(X, Z)) continue;
        const dh = this.w.height(X, Z) - this.w.height(c.x, c.z);
        if (dh > u.s.jump || dh < -u.s.jump - 2) continue;
        const o = this.unitAt(X, Z);
        if (o && o.side !== this.sd(u)) continue;
        const t = { x: X, z: Z, d: c.d + 1, prev: c, taken: !!o }; seen.set(K(X, Z), t); q.push(t);
      }
    }
    for (const [k, t] of seen) if (t.taken) seen.set(k, { ...t, pass: true });
    return seen;
  }
  rangeTiles(sk, x, z) {
    const out = [], straight = sk.shape === 'line' || sk.shape === 'cone';
    for (let dz = -sk.r[1]; dz <= sk.r[1]; dz++) for (let dx = -sk.r[1]; dx <= sk.r[1]; dx++) {
      const d = Math.abs(dx) + Math.abs(dz);
      if (d < sk.r[0] || d > sk.r[1] || !this.inBounds(x + dx, z + dz) || (straight && dx && dz)) continue;
      out.push({ x: x + dx, z: z + dz });
    }
    return out;
  }
  aoeTiles(sk, x, z) {
    const out = [], a = sk.aoe || 0;
    for (let dz = -a; dz <= a; dz++) for (let dx = -a; dx <= a; dx++) if (Math.abs(dx) + Math.abs(dz) <= a && this.inBounds(x + dx, z + dz)) out.push({ x: x + dx, z: z + dz });
    return out;
  }
  // the tiles a skill aimed at (x,z) covers: its blast, or a line out from the caster, or a widening cone
  shapeTiles(u, sk, x, z) {
    if (sk.shape !== 'line' && sk.shape !== 'cone') return this.aoeTiles(sk, x, z);
    const dx = Math.sign(x - u.x), dz = Math.sign(z - u.z), out = [];
    if (!dx && !dz) return out;
    if (sk.shape === 'line') {
      for (let i = Math.max(1, sk.r[0]); i <= (sk.beam ? 99 : sk.r[1]); i++) {
        const X = u.x + dx * i, Z = u.z + dz * i;
        if (!this.inBounds(X, Z) || (!sk.beam && (!this.w.walkable(X, Z) || this.wallSet.has(K(X, Z))))) break;   // a trunk or a wall stops it (a beam goes on to the field's edge)
        out.push({ x: X, z: Z });
      }
    } else {
      for (let i = 1; i <= sk.r[1]; i++) for (let j = 1 - i; j <= i - 1; j++) {
        const X = u.x + dx * i + dz * j, Z = u.z + dz * i + dx * j;
        if (this.inBounds(X, Z)) out.push({ x: X, z: Z });
      }
    }
    return out;
  }
  // who a skill aimed at (x,z) would touch. A chain's extra links come after the rest (out.links says where).
  affected(u, sk, x, z) {
    if (sk.at === 'fallen') return this.units.filter((o) => !o.alive && o.hero && o.side === u.side && o.x === x && o.z === z && !this.unitAt(x, z));
    if (sk.kind === 'summon' || sk.kind === 'trap' || sk.kind === 'wall') return [];
    const good = this.good(sk), out = [], me = this.sd(u), mine = (o) => o === u || o.side === me;
    for (const t of this.shapeTiles(u, sk, x, z)) {
      const o = this.unitAt(t.x, t.z);
      if (!o || mine(o) !== good || (o === u && sk.kind === 'tempo') || this.hidden(o, u, sk)) continue;
      out.push(o);
    }
    out.links = out.length;
    if (sk.chain && out.length) {
      let last = out[out.length - 1];
      for (let i = 0; i < sk.chain; i++) {
        const next = this.units.filter((o) => o.alive && mine(o) === good && !out.includes(o) && manhattan(o.x, o.z, last.x, last.z) <= 2)
          .sort((a, b) => manhattan(a.x, a.z, last.x, last.z) - manhattan(b.x, b.z, last.x, last.z))[0];
        if (!next) break;
        out.push(next); last = next;
      }
    }
    return out;
  }
  // how hard the i-th one is struck: a chain loses a quarter at each jump
  falloff(list, i) { return i >= list.links ? 0.75 ** (i - list.links + 1) : 1; }
  validTarget(u, sk, x, z) {
    if (sk.kind === 'summon' || sk.kind === 'trap' || sk.blink || sk.leap) return this.open(x, z) && !this.unitAt(x, z) && !this.trapAt(x, z);
    if (sk.kind === 'wall') return this.wallTiles(u, sk, x, z).length > 0;
    if (sk.pullAll) return this.pulled(u, sk, x, z).length > 0 || this.affected(u, sk, x, z).length > 0;
    return this.affected(u, sk, x, z).length > 0;
  }
  // a wall's tiles: across the caster's line to the aimed tile, as many as are free
  wallTiles(u, sk, x, z) {
    const dx = x - u.x, dz = z - u.z, along = Math.abs(dx) >= Math.abs(dz) ? [0, 1] : [1, 0], n = sk.wall?.n || 3, out = [];
    for (let i = -Math.floor(n / 2); i <= Math.floor(n / 2); i++) {
      const X = x + along[0] * i, Z = z + along[1] * i;
      if (this.open(X, Z) && !this.unitAt(X, Z) && !this.trapAt(X, Z)) out.push({ x: X, z: Z });
    }
    return out;
  }
  // who a drawing-in skill aimed at (x,z) would move: the other side within `pullAll` of it, but not on it
  pulled(u, sk, x, z) {
    const me = this.sd(u);
    return this.units.filter((o) => o.alive && o !== u && o.side !== me && !this.unmoved(o) && manhattan(o.x, o.z, x, z) <= sk.pullAll && manhattan(o.x, o.z, x, z) > (sk.aoe || 0));
  }

  // ---- numbers ----
  // What a blow would do. `sure` leaves out luck (for forecasts and the AI).
  damage(a, t, sk, sure = false, from = a, mult = 1) {
    const magic = sk.kind === 'magic', A = Math.max(1, magic ? Math.max(a.s.mag, a.s.atk * 0.8) : Math.max(a.s.atk, a.s.mag * 0.6));
    // armour is weighed against the blow: one as strong as the armour is thick loses a third
    let v = A * sk.pow * mult * A / (A + 0.5 * Math.max(0, magic ? t.s.res : t.s.def));
    if (this.has(a, 'might')) v *= 1.3;
    if (this.has(a, 'wyrm')) v *= 1.3;
    if (this.has(a, 'berserk')) v *= 1.4;
    if (this.has(a, 'stealth')) v *= 1.3;
    if (this.has(a, 'weaken')) v *= 0.7;
    if (this.has(t, 'guard')) v *= 0.6;
    if (this.has(t, 'wyrm')) v *= 0.75;
    if (this.has(t, 'curse')) v *= 1.3;
    if (this.has(t, 'mark')) v *= 1.2;
    if (this.has(t, 'berserk')) v *= 1.2;
    if (this.has(t, 'shock') && (magic || sk.el === 'storm')) v *= 1.25;
    if (sk.el === 'holy' && t.undead) v *= 1.5;
    if (t.bulwark) v *= 0.12;   // a lord warded by its court (encounter.js: the shield way)
    // the school: what the striker has learned of it, and what the struck is weak to or shrugs off
    const school = sk.el || (magic ? 'arcane' : 'phys'), K2 = a.s.ks || {}, TK = t.s.ks || {};
    if (a.s.el?.[school]) v *= 1 + a.s.el[school] / 100;
    let rs = (t.s.rs?.[school] || 0) + (school !== 'phys' ? t.s.rs?.all || 0 : 0);
    if (K2.elementalist) rs = rs < 0 ? rs - 30 : rs / 2;
    if (rs) v *= Math.max(0.2, 1 - rs / 100);
    if (t.zdef && a.side === 'party') { const k = studyBonus(this.st, t.zdef.id); if (k) v *= 1 + k / 100; }
    const under = t.hp / t.maxhp;
    if (sk.execute && under <= sk.execute) v *= 2;
    if (K2.executioner && under < 1 / 3) v *= 1.5;
    if (K2.deadeye && manhattan(from.x, from.z, t.x, t.z) >= 4) v *= 1.15;
    if (K2.lastStand && a.hp < a.maxhp / 3) v *= 1.3;
    if (TK.lastStand && under < 1 / 3) v *= 0.8;
    if (sk.spend) v *= 1 + 0.25 * (a.spendN ?? a.pts ?? 0);
    for (const o of this.units) {
      if (!o.alive || !o.hero) continue;
      if (o !== a && o.side === a.side && o.s.ks.commander && manhattan(o.x, o.z, from.x, from.z) <= 2) { v *= 1.1; break; }
    }
    for (const o of this.units) if (o.alive && o.hero && o !== t && o.side === t.side && o.s.ks.warden && manhattan(o.x, o.z, t.x, t.z) <= 1) { v *= 0.85; break; }
    const combo = comboFor(sk, (id) => this.has(t, id));
    if (combo) v *= combo.mult;
    const dx = from.x - t.x, dz = from.z - t.z, dot = Math.sign(dx) * t.face[0] + Math.sign(dz) * t.face[1];
    let side = '';
    if (!sk.aoe && !sk.shape) { if (dot < 0) { v *= 1.25; side = 'back'; } else if (dot === 0) { v *= 1.1; side = 'side'; } }
    const dh = this.w.height(from.x, from.z) - this.w.height(t.x, t.z);
    if (dh >= 2) v *= 1.15; else if (dh <= -2) v *= 0.9;
    const single = !sk.aoe && !sk.shape, blind = single && this.has(a, 'blind') ? 0.45 : 0, dodge = single ? (t.s.dodge || 0) / 100 : 0, block = (t.s.block || 0) / 100;
    let crit = false, miss = false, blocked = false;
    if (sure) v *= (1 - blind) * (1 - dodge) * (1 - block / 2);
    else {
      v *= 0.92 + Math.random() * 0.16;
      if (Math.random() < blind || Math.random() < dodge) miss = true;
      else if (Math.random() < block) { v *= 0.5; blocked = true; }
      if (!miss && Math.random() * 100 < (a.s.crit || 0)) { v *= 1 + (a.s.critDmg ?? 50) / 100; crit = true; }
    }
    if (this.has(t, 'stasis')) v = 0;
    return { n: miss ? 0 : Math.max(this.has(t, 'stasis') ? 0 : 1, Math.round(v)), crit, side, combo, miss, blocked, weak: rs < 0, resist: rs > 0 };
  }
  // What a mending would give t (a share of their own life, or by the mender's strength).
  healing(a, sk, t = a) {
    let v = sk.healPct ? t.maxhp * sk.healPct : Math.max(a.s.mag, a.s.atk * 0.7) * sk.pow + 4 + a.lvl;
    v *= 1 + (a.s.healPct || 0) / 100;
    if (t !== a && t.s.ks?.vampire) v *= 0.5;
    return Math.round(v);
  }
  // harm that is not a blow (a doom, a zone, a mark): its maker's strength then, against the ward of whoever it falls on
  through(amt, raw, t) { return Math.max(1, Math.round(amt * raw / (raw + 0.5 * Math.max(0, t.s.res)))); }

  // ---- doing things ----
  // A pause in the fight, on its clock: shorter under auto-play, twice as long at 1x as at 2x (Game.pace).
  wait(ms) { return new Promise((r) => setTimeout(r, ms / ((this.st.auto ? 1.7 : 1) * this.g.pace))); }
  // Something a moment from now, on the fight's clock.
  later(fn, ms) { return setTimeout(fn, ms / this.g.pace); }
  // A pause that keeps time with the clips (they run on the fight's clock, auto-play or not): to the moment a blow lands.
  clipWait(ms) { return new Promise((r) => setTimeout(r, ms / this.g.pace)); }
  say(text, cls = '') { this.chron.add(text, cls); }
  float(u, text, cls = '') { this.show.word(u, text, cls); }
  // A status taking hold. st: [id, turns, chance, strength]; `loud` says so when it fails (for a curse that was the point).
  addStatus(t, st, by = null, loud = false) {
    if (!st || !t.alive || !STATUS[st[0]]) return false;
    const S = STATUS[st[0]], hostile = !!S.bad && by && by.side !== t.side;
    let chance = st[2];
    if (hostile) {
      chance *= 1 + (by.s.statusPct || 0) / 100;
      if (S.cc && (t.lord || t.zdef?.boss)) chance *= 0.5;          // a lord is hard to stop
      if (t.hexproof) chance *= 0.5;
      // nobody is held turn after turn: whoever has just come out of it shrugs off the next
      if (S.cc && (t.ccFree > 0 || (t.s.ks?.steadfast && st[0] !== 'stasis'))) chance = 0;
    }
    if (Math.random() > chance) { if (loud || (hostile && chance === 0)) { this.show.status(t, st[0], false); this.say(`${this.nm(t)} shrugs off ${esc(S.name.toLowerCase())}.`, 'st'); } return false; }
    const turns = st[1] + (hostile && by.s.ks?.linger ? 1 : 0);
    let s = t.st.find((o) => o.id === st[0]);
    if (s) s.turns = Math.max(s.turns, turns); else { s = { id: st[0], turns }; t.st.push(s); }
    const pow = by ? power(by) : 12 * growth(t.lvl);
    if (S.doom) { s.amt = Math.round(pow * (st[3] || 2)); s.raw = pow; s.by = by?.id; }
    if (S.soak) s.amt = Math.max(s.amt || 0, Math.round(pow * (st[3] || 1.5) + t.maxhp * 0.1));
    if (S.dot) {
      s.dp = (1 + (by?.s.dotPct || 0) / 100) * (st[0] === 'burn' && by?.s.ks?.pyre ? 2 : 1); s.by = by?.id;
      // a turn's harm: about a third of the blow that laid it (this.lastHit), or for one laid without a blow (a song, a
      // zone, a burst) a third of a plain one from whoever laid it; ground that does it on its own takes its old share
      // of life. (A lord or keeper takes at least half of that share: see run.)
      const hit = this.lastHit || (by ? this.damage(by, t, { id: 'dot', kind: by.s.mag > by.s.atk ? 'magic' : 'phys', pow: 1, r: [1, 1], aoe: 0, shape: 'dot' }, true).n : 0);
      s.per = Math.max(s.per || 0, by ? Math.max(1, Math.round(hit * DOT_SHARE)) : Math.ceil(t.maxhp * S.dot));
    }
    this.show.status(t, st[0], true);
    this.say(`${this.nm(t)}: <span style="color:${S.color}">${esc(S.name)}</span>${s.amt && S.soak ? ` (${s.amt})` : ''}`, 'st');
    return true;
  }
  // Harm landing. cls: crit | back | side | wall | dot. Returns what got through a ward.
  hurt(t, n, by, cls = '', h = 0, note = '') {
    if (!t.alive || n <= 0) return 0;
    if (this.has(t, 'stasis')) { this.show.word(t, 'Untouched', 'resist'); return 0; }
    for (const ward of t.st.filter((s) => STATUS[s.id]?.soak)) {
      const soak = Math.min(n, ward.amt || 0), W = STATUS[ward.id];
      ward.amt -= soak; n -= soak;
      if (soak) this.show.word(t, `${W.name} −${soak}`, 'good', W.color);
      if (ward.amt <= 0) { t.st = t.st.filter((s) => s !== ward); this.show.word(t, `${W.name} breaks`, 'bad'); }
      if (n <= 0) return 0;
    }
    // a blow that would have been the last: held off by a status, or once a fight by a keystone
    if (n >= t.hp && t.hp > 0) {
      if (this.has(t, 'undying')) n = t.hp - 1;
      else if (t.s.ks?.undying && !t.cheated) { t.cheated = true; n = t.hp - 1; this.show.word(t, 'Not yet', 'good'); this.say(`${this.nm(t)} will not go down.`, 'st'); }
      if (n <= 0) return 0;
    }
    // being struck wakes the charmed and shows the hidden
    if (cls !== 'dot' && (this.has(t, 'charm') || this.has(t, 'stealth'))) t.st = t.st.filter((s) => s.id !== 'charm' && s.id !== 'stealth');
    t.hp = Math.max(0, t.hp - n);
    t.tally.taken += n; if (by?.tally) by.tally.dealt += n;
    if (t.hp > 0) t.tally.low = Math.min(t.tally.low, t.hp / t.maxhp);
    if (cls === 'crit' || cls === 'wall') this.direct(t.model.position, 0.8, 560);
    if (t.hero && t.hp > 0 && t.hp < t.maxhp * 0.25 && !t.saidLow) { t.saidLow = true; this.g.banter.say('low', { who: t.hero, chance: 0.7 }); }
    else if (cls === 'crit' && by?.hero) this.g.banter.say('crit', { who: by.hero, chance: 0.3 });
    if (cls === 'dot' && this.ticking && this.active === t) { this.ticking.n += n; if (note) this.ticking.what.push(note); }
    else {
      this.show.num(t, n, cls === 'crit' ? 'crit' : cls === 'dot' ? 'tick' : 'dmg', ['back', 'side', 'wall'].includes(cls) ? cls : '', h);
      if (cls === 'dot') this.show.dot(t);
    }
    if (cls === 'dot' && this.ticking && this.active === t) { /* told once, summed, when the turn's start is done */ }
    else if (!this.batch || cls === 'thorn') this.say(`${this.nm(t)} takes <b class="dmg">${n}</b>${cls === 'crit' ? ' <i>critical</i>' : cls === 'back' ? ' <i>from behind</i>' : ''}${note ? ` <i>${esc(note)}</i>` : ''}`, cls === 'dot' ? 'tick' : 'hit');   // (a tick, in the log and in the air: 'dot' is the red badge's class, css/hud.css)
    setAnim(t.model, 'hit', 0.3);
    if (t.rage) t.mp = Math.min(100, t.mp + 10);
    if (t.hp <= 0) this.kill(t, by);
    // thorns: a share of a blow goes back to whoever struck it
    if (by && by !== t && by.alive && cls !== 'dot' && cls !== 'wall' && cls !== 'thorn' && this.has(t, 'thorns') && by.side !== t.side) this.hurt(by, Math.max(1, Math.round(n * 0.2)), t, 'thorn', 0, 'thorns');
    return n;
  }
  mend(t, n, L = null, by = null) {
    if (!t.alive) return 0;
    const v = Math.max(0, Math.min(n, t.maxhp - t.hp));
    t.hp += v;
    if (by?.tally) by.tally.healed += v;
    if (t.hp > t.maxhp * 0.4) t.saidLow = false;
    this.show.heal(t, v, L);
    if (v && !this.batch) this.say(`${this.nm(t)} recovers <b class="heal">${v}</b>`, 'heal');
    return v;
  }
  // a turn brought forward (n > 0) or put back (n < 0)
  tempo(t, n) {
    if (!t.alive || !n) return;
    if (n > 0) t.ct = Math.min(160, n >= 100 ? Math.max(100, t.ct + n) : t.ct + n);
    else t.ct = Math.max(-60, t.ct + n);
    this.show.tempo(t, n > 0);
    this.say(`${this.nm(t)} ${n > 0 ? 'moves up the order' : 'loses time'}.`, 'st');
    this.drawOrder();
  }
  cleanse(t) {
    const bad = t.st.filter((s) => STATUS[s.id]?.bad);
    if (!bad.length) return 0;
    if (bad.some((s) => STATUS[s.id].cc)) t.ccFree = 2;
    t.st = t.st.filter((s) => !STATUS[s.id]?.bad);
    this.show.cleanse(t);
    this.say(`${this.nm(t)} is clear of it.`, 'heal');
    return bad.length;
  }
  revive(t, frac) {
    t.alive = true; t.st = []; t.ct = 0;
    t.hp = Math.max(1, Math.round(t.maxhp * frac)); if (t.hero) t.hero.hp = t.hp;
    setAnim(t.model, 'revive');
    this.show.revive(t); this.float(t, 'Up!', 'good');
    this.direct(t.model.position, 0.8, 700);
    sfx.revive(t.model.position);
    this.say(`${this.nm(t)} gets back up.`, 'heal');
  }
  kill(u, by, quiet = false) {
    if (!u.alive) return;
    u.alive = false; u.hp = 0; u.st = []; u.turned = false;
    if (u.held) { u.held = null; this.r.clearHighlights('!held'); }
    setAnim(u.model, 'dead');
    if (by?.tally && by !== u) by.tally.kills++;
    // a lord's great blow dies with it, and the ground it turned goes back (only its own turns counted that down)
    if (u.wind || this.hazards.some((h) => h.by === u.id)) { u.wind = null; this.hazards = this.hazards.filter((h) => h.by !== u.id); enc.drawMarks(this); }
    enc.onDeath(this, u);
    if (!quiet && !u.summon) {
      const last = u.side === 'foe' && !this.units.some((o) => o.alive && o.side === 'foe');
      this.direct(u.model.position, last ? 0.66 : 0.78, last ? 1200 : 620);
      if (last) this.r.fx.slow(0.22, 0.9);
      if (u.hero) this.g.banter.say('down', { t: u.name.split(' ')[0], not: u.hero, force: true });
      else if (u.ward) this.g.banter.say('down', { t: u.name, force: true });
      else if (u.side === 'foe' && by?.hero) this.g.banter.say(u.rival ? 'rivalDown' : 'kill', { who: by.hero, t: u.name, chance: u.rival || u.lord ? 1 : 0.3, force: !!u.rival });
    }
    if (!quiet) { sfx.die(u.side === 'foe' ? 'foe' : u.summon ? 'summon' : 'hero', u.model.position, this.clinks(u)); this.show.death(u); this.say(`${this.nm(u)} ${u.side === 'foe' ? 'goes down and stays down.' : u.summon ? 'is gone.' : 'has fallen.'}`, 'kill'); }
    if (u.summon) this.later(() => { sleep(u.model); this.r.units.remove(u.model); }, 700);
    if (u.side === 'foe' && by && by.hero && by.alive) this.later(() => { if (by.alive && !this.over) setAnim(by.model, 'taunt'); }, 520);
    if (u.side === 'foe') {
      this.xp += u.s.xp; this.slain.push(u); noteKill(this.st, u.zdef.id);
      // a pack is back another day; a lord or the keeper, put down, stays down
      if (!u.foe.extra) this.st.slain[u.id] = u.zdef.lord || u.zdef.boss ? 1e9 : this.st.day;
      const bursts = u.zdef.burst || u.eliteBurst;
      if (bursts) {
        const what = bursts === true ? 'poison' : bursts;
        this.say(`${this.nm(u)} bursts.`, 'kill');
        sfx.squelch(u.model.position);
        this.show.burstOpen(u, what);
        for (const o of this.units) if (o.alive && o.side !== 'foe' && manhattan(o.x, o.z, u.x, u.z) <= 1) { this.hurt(o, this.burstHarm(u), null); this.addStatus(o, [what, 3, 1], u); }
      }
    }
    if (u.hero) u.hero.hp = 0;
  }
  // a doom running out: it falls on them (and, primed, on whoever of theirs stands close)
  async doomFalls(u, s) {
    const S = STATUS[s.id], by = this.units.find((o) => o.id === s.by) || null, amt = s.amt || 20;
    const through = (t) => this.through(amt, s.raw || amt / 2, t);
    this.say(`${S.blast ? 'It goes off' : s.id === 'mark' ? 'The mark bursts' : 'The doom falls'} on ${this.nm(u)}.`, 'kill');
    this.show.doomFall(u, !!S.blast);
    await this.wait(320);
    this.hurt(u, through(u), by, 'crit');
    if (S.blast) for (const o of this.units) if (o !== u && o.alive && o.side === u.side && manhattan(o.x, o.z, u.x, u.z) <= S.blast) this.hurt(o, Math.max(1, Math.round(through(o) * 0.6)), by);
    await this.wait(260);
  }

  async moveTo(u, tile) {
    const path = []; for (let t = tile; t && t.prev; t = t.prev) path.unshift(t);
    setAnim(u.model, 'walk');
    for (const t of path) {
      const fx = u.model.position.x, fy = u.model.position.y, fz = u.model.position.z, ty = this.w.y(t.x, t.z), hop = Math.abs(ty - fy) > 0.3 ? 0.5 : 0;
      u.model.rotation.y = Math.atan2(t.x - fx, t.z - fz); u.face = [Math.sign(Math.round(t.x - fx)), Math.sign(Math.round(t.z - fz))];
      if (hop) sfx.jump(ground(this.w, t.x, t.z), this.clinks(u)); else sfx.tread(ground(this.w, t.x, t.z), this.clinks(u), u.model.position);
      await this.g.tween(hop ? 0.22 : 0.12, (k) => u.model.position.set(fx + (t.x - fx) * k, fy + (ty - fy) * k + Math.sin(Math.PI * k) * hop, fz + (t.z - fz) * k));
      u.x = t.x; u.z = t.z;
      if (hop) this.show.step(u);
      if (this.traps.length && await this.springTrap(u)) break;     // a trap stops the walk where it is
    }
    if (u.alive) setAnim(u.model, 'idle');
    u.moved = true;
  }

  // A walk that isn't a turn's (into place as the fight starts, back to the line once it's over): a tile at a time at
  // the pace the line keeps outside a fight. loud: their steps are heard (one of them is enough).
  async stroll(u, path, loud = false) {
    if (!path.length) return;
    const m = u.model, p = m.position;
    setAnim(m, 'walk');
    for (const t of path) {
      const fx = p.x, fy = p.y, fz = p.z, ty = this.w.y(t.x, t.z), hop = Math.abs(ty - fy) > 0.3 ? 0.5 : 0, d = Math.hypot(t.x - fx, t.z - fz);
      if (d > 0.01) m.rotation.y = Math.atan2(t.x - fx, t.z - fz);
      if (loud) { if (hop) sfx.jump(ground(this.w, t.x, t.z), this.clinks(u)); else sfx.tread(ground(this.w, t.x, t.z), this.clinks(u), p); }
      await this.g.tween((hop ? 0.3 : 0.15) * Math.max(1, d), (k) => p.set(fx + (t.x - fx) * k, fy + (ty - fy) * k + Math.sin(Math.PI * k) * hop, fz + (t.z - fz) * k));
    }
    setAnim(m, 'idle');
  }
  // The way on foot for a stroll, from where u stands to `to`: round the dead and whatever else stands about, up and
  // down what the line could walk or jump, on the field or just off it. Straight there if there is none.
  wayTo(u, to) {
    const N = this.w.N, b = this.b, from = { x: Math.round(u.model.position.x), z: Math.round(u.model.position.z) };
    const ok = (x, z) => x >= Math.max(0, b.x0 - 6) && x <= Math.min(N - 1, b.x1 + 6) && z >= Math.max(0, b.z0 - 6) && z <= Math.min(N - 1, b.z1 + 6)
      && this.w.walkable(x, z) && !this.g.explore.npcAt.has(z * N + x) && !this.aside.has(z * N + x)
      && !this.units.some((o) => o.alive && o.side === 'foe' && o.x === x && o.z === z);
    const prev = new Map([[K(from.x, from.z), null]]), q = [from];
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (c.x === to.x && c.z === to.z) { const out = []; for (let t = c; prev.get(K(t.x, t.z)); t = prev.get(K(t.x, t.z))) out.unshift(t); return out; }
      for (const [dx, dz] of DIRS) {
        const X = c.x + dx, Z = c.z + dz;
        if (prev.has(K(X, Z)) || !ok(X, Z)) continue;
        const dh = this.w.height(X, Z) - this.w.height(c.x, c.z);
        if (dh > 2 || dh < -4) continue;
        prev.set(K(X, Z), c); q.push({ x: X, z: Z });
      }
    }
    return [{ x: to.x, z: to.z }];
  }
  // The fight starts where everyone stands: each of the party walks from their place in the line to the one set out
  // for them (setOut), the gear still put away, and draws it there, facing the one that saw them.
  async enter() {
    this.sel = { mode: 'enter' };
    const hs = this.units.filter((u) => u.hero), a = this.alerted;
    const ways = hs.map((u) => {
      const h = this.home.get(u.hero) || { ...this.origin, rot: u.model.rotation.y };
      stowGear(u.model, true);
      u.model.position.set(h.x, this.w.y(h.x, h.z), h.z); u.model.rotation.y = h.rot;
      return this.wayTo(u, u);
    });
    const far = ways.reduce((m, w, i) => (w.length > ways[m].length ? i : m), 0);
    let drawn = false;
    await Promise.all(hs.map((u, i) => this.stroll(u, ways[i], i === far).then(() => {
      stowGear(u.model, false);
      if (!drawn) { drawn = true; sfx.unsheath(); }
      this.place(u); this.faceTo(u, a.x, a.zz);
    })));
  }

  async act(u, sk, tx, tz, opts = {}) {
    this.faceTo(u, tx, tz);
    const held = opts.held || null;                      // a blow held from last turn, landing now: paid for then
    if (held) { /* nothing more to pay */ }
    else if (sk.item) this.st.consum[sk.item]--;
    else if (u.side === 'party' && !u.summon) u.mp = Math.max(0, u.mp - costOf(u, sk));
    if (!held && sk.cd) u.cd[sk.id] = sk.cd + 1;
    // (when each skill was last used, for the AI's soft cooldown on blessings; and how many great skills the party has opened)
    if (!held && !sk.item) { (u.cast ||= {})[sk.id] = u.turnN || 0; if (isGreat(u, sk)) this.greatN = (this.greatN || 0) + 1; }
    if (!held && u.ptsKind && !sk.item && !sk.charge) { if (sk.spend) { u.spendN = u.pts; u.pts = 0; } else u.pts = Math.min(POINT_MAX, u.pts + 1 + (sk.build || 0)); }
    if (sk.charge && !held) return this.hold(u, sk, tx, tz);
    const base = held ? sk.charge : 1;
    const blood = held ? 0 : lifeCost(u, sk);
    if (blood) { u.hp = Math.max(1, u.hp - blood); this.show.num(u, blood, 'tick'); }
    this.say(`${this.nm(u)} · <b class="sk">${esc(sk.name)}</b>`, 'act');
    if (u.hero && HEROES[u.hero.heroId] && Math.random() < 0.16) this.g.ui.toast(HEROES[u.hero.heroId].barks[Math.floor(Math.random() * HEROES[u.hero.heroId].barks.length)], u.name);
    const L = this.show.look(u, sk);
    await this.show.begin(u, sk, L, tx, tz);
    const from = { x: u.x, z: u.z };
    if (sk.blink) { await this.blinkTo(u, tx, tz, L); from.x = u.x; from.z = u.z; }
    else if (sk.leap) { await this.leapTo(u, tx, tz, L); from.x = u.x; from.z = u.z; }
    else if (sk.dash) {                                   // land beside the target (or behind it)
      let best = null;
      const tgt = this.unitAt(tx, tz);
      if (sk.dash === 'behind' && tgt) {
        const X = tgt.x - tgt.face[0], Z = tgt.z - tgt.face[1];
        if (this.open(X, Z) && (!this.unitAt(X, Z) || this.unitAt(X, Z) === u)) best = { x: X, z: Z };
      }
      if (!best) for (const [dx, dz] of DIRS) {
        const X = tx + dx, Z = tz + dz;
        if (!this.open(X, Z) || (this.unitAt(X, Z) && this.unitAt(X, Z) !== u)) continue;
        const d = manhattan(X, Z, u.x, u.z);
        if (!best || d < best.d) best = { x: X, z: Z, d };
      }
      if (best && (best.x !== u.x || best.z !== u.z)) {
        const fx = u.x, fz = u.z, fy = u.model.position.y, ty = this.w.y(best.x, best.z), up = L.big ? 3.8 : 2.2;
        sfx.jump(ground(this.w, u.x, u.z), this.clinks(u));
        let n = 0;
        await this.g.tween(L.big ? 0.5 : 0.36, (k) => {
          u.model.position.set(fx + (best.x - fx) * k, fy + (ty - fy) * k + Math.sin(Math.PI * k) * up, fz + (best.z - fz) * k);
          if (n++ % 2 === 0) this.show.streak(u);
        });
        u.x = best.x; u.z = best.z; from.x = u.x; from.z = u.z; this.faceTo(u, tx, tz);
        sfx.land(ground(this.w, u.x, u.z), this.clinks(u));
        this.show.land2(u, L);
      }
    }
    const spell = sk.kind !== 'phys', fall = spell ? 'cast' : 'attack';
    // the skill's own move if the figure has it (a Mixamo take), else the shared one it had before, else cast or attack
    setAnim(u.model, sk.item ? 'item' : [sk.move || 'sk_' + sk.id, sk.anim].find((s) => canPlay(u.model, s)) || sk.anim || fall, 0.5, fall);
    // the blow lands when the clip says it does: the wait below and the swing's own reach (show.travel) come to that
    // (the reach is a wait() of show.travel's, which auto-play shortens; the clip it is timed against plays on regardless)
    const blows = sk.item ? null : blowTimes(u.model), reach = (L.go === 'melee' ? (sk.dash ? 60 : 170) : L.go === 'thrust' ? 110 : 0) / (this.st.auto ? 1.7 : 1);
    const at = u.model.position, kind = this.weaponOf(u, sk);
    const sound = () => {
      if (sk.item) { if (sk.item !== 'tonic') sfx.drink(at); }
      else if (sk.kind === 'heal' || sk.kind === 'cleanse' || sk.kind === 'revive') sfx.heal(at);
      else if (sk.kind === 'buff' || sk.kind === 'tempo') sfx.buff(at);
      else if (sk.kind === 'debuff') sfx.debuff(at);
      else if (sk.kind === 'summon' || sk.kind === 'wall') sfx.summon(at);
      else if (spell) sfx.cast(sk, at, kind);
      else sfx.swing(kind, at, sk.el);
    };
    // a long wind-up swishes as the blade comes down, not as the arm goes back
    if (blows && blows[0] > 0.35) setTimeout(sound, (blows[0] - 0.2) * 1000 / this.g.pace); else sound();
    if (blows) await this.clipWait(Math.max(0, blows[0] * 1000 - reach)); else await this.wait(200);
    if (sk.kind === 'summon') {
      await this.show.travel(u, sk, L, tx, tz, []);
      this.show.land(u, sk, L, tx, tz);
      await this.wait(260);
      if (sk.call) {                                       // the dead calling up more of the dead
        const a = enc.spawnFoe(this, KIND[sk.call], Math.max(1, u.lvl - 2), tx, tz); a.ct = 40; a.calledBy = u.id;
        this.say(`${this.nm(a)} answers ${this.nm(u)}.`, 'st'); this.drawOrder();
      } else {
        const s = this.addSummon(u, sk.summon, tx, tz); this.faceTo(s, tx + u.face[0], tz + u.face[1]);
        this.float(s, s.name, 'good'); this.say(`${this.nm(s)} answers.`, 'st');
      }
    } else if (sk.kind === 'wall') {
      const tiles = this.wallTiles(u, sk, tx, tz);
      await this.show.travel(u, sk, L, tx, tz, []);
      this.show.land(u, sk, L, tx, tz);
      field.addWall(this, u, sk, tiles);
      this.say(`${this.nm(u)} raises ${esc(sk.name.toLowerCase())}: nothing walks through.`, 'st');
    } else if (sk.kind === 'trap') {
      await this.show.travel(u, sk, L, tx, tz, []);
      this.placeTrap(u, sk, tx, tz);
    } else if (sk.kind === 'item') {
      const ts = this.affected(u, sk, tx, tz);
      if (ts[0] && ts[0] !== u) await this.show.travel(u, sk, L, tx, tz, ts);
      for (const t of ts) {
        if (sk.item === 'potion') this.mend(t, Math.round(t.maxhp * 0.45), L);
        else if (sk.item === 'ether') { const v = Math.min(t.maxmp - t.mp, Math.round(t.maxmp * 0.45)); t.mp += v; this.show.mana(t, v); this.say(`${this.nm(t)} gets <b class="mana">${v}</b> mana back`, 'heal'); }
        else this.revive(t, 1 / 3);
      }
    } else {
      // a second, lesser landing: the skill's own (`echo`), or one time in four the Echo keystone's
      const echo = sk.echo || (u.s.ks?.echo && sk.cost && !sk.basic && this.hurts(sk) && Math.random() < 0.25 ? 0.5 : 0);
      const hits = sk.hits || 1, all = hits + (echo ? 1 : 0), tally = new Map();
      let last = [];
      this.batch = hits > 1;
      if (sk.pullAll) { await this.drawIn(u, sk, tx, tz); await this.wait(120); }
      for (let h = 0; h < all; h++) {
        const targets = this.affected(u, sk, tx, tz), hm = base * (h >= hits ? echo : 1);
        if (h && !targets.length) break;
        if (h >= hits) { this.float(u, 'Again', 'good'); await this.wait(260); }
        last = targets;
        await this.show.travel(u, sk, L, tx, tz, targets, h);
        this.show.land(u, sk, L, tx, tz);
        let crit = false, blocked = false;
        for (let i = 0; i < targets.length; i++) {
          const t = targets[i], mult = this.falloff(targets, i) * hm;
          if (!t.alive && sk.at !== 'fallen') continue;
          if (i >= targets.links) { this.show.hop(targets[i - 1], t, L); await this.wait(110); }
          if (sk.kind === 'heal') { const was = t.hp; this.mend(t, Math.round(this.healing(u, sk, t) * mult), L, u); this.addStatus(t, sk.st, u); if (sk.shield) this.addStatus(t, ['shield', 3, 1, sk.shield], u); if (t.hero && t !== u && was < t.maxhp * 0.4) this.g.banter.say('healed', { who: t.hero, chance: 0.5 }); }
          else if (sk.kind === 'buff') { this.addStatus(t, sk.st, u); this.addStatus(t, sk.st2, u); if (sk.shield) this.addStatus(t, ['shield', 3, 1, sk.shield], u); if (sk.tempo) this.tempo(t, sk.tempo); }
          else if (sk.kind === 'debuff') { this.addStatus(t, sk.st, u, true); this.addStatus(t, sk.st2, u, true); if (sk.mark) this.addStatus(t, ['mark', sk.mark[0], 1, sk.mark[1]], u); if (sk.delay) this.tempo(t, -sk.delay); }
          else if (sk.kind === 'cleanse') { const n = this.cleanse(t); if (sk.pow || sk.healPct) this.mend(t, Math.round(this.healing(u, sk, t) * mult), L); else if (!n) this.float(t, 'Clear', 'good'); }
          else if (sk.kind === 'revive') this.revive(t, sk.pow || 0.4);
          else if (sk.kind === 'tempo') this.tempo(t, sk.tempo || 60);
          else {
            const d = this.damage(u, t, sk, false, from, mult);
            if (d.miss) { this.show.word(t, this.has(u, 'blind') ? 'Missed' : 'Dodged', 'resist'); if (!this.batch) this.say(`${this.nm(t)} is not where the blow lands.`, 'st'); continue; }
            crit ||= d.crit;
            if (d.blocked || (sk.kind === 'phys' && !d.crit && !d.side && this.clinks(t) && Math.random() < 0.6)) blocked = true;   // (met head on, on mail)
            this.show.hit(u, t, sk, L, d, h);
            if (h === 0 && (d.weak || d.resist)) this.show.word(t, d.weak ? 'Weak to it' : 'Resists', d.weak ? 'combo' : 'resist');
            const got = this.hurt(t, d.n, u, d.crit ? 'crit' : d.side, h, d.blocked ? 'blocked' : '');
            tally.set(t, (tally.get(t) || 0) + got);
            const take = (sk.drain || 0) + (u.s.leech || 0) / 100;
            if (take && u.alive && got) this.mend(u, Math.max(1, Math.round(got * take)), { el: 'blood' });
            this.lastHit = d.n; this.addStatus(t, sk.st, u); this.addStatus(t, sk.st2, u); this.lastHit = 0;
            if (sk.mark && t.alive && h === 0) this.addStatus(t, ['mark', sk.mark[0], 1, sk.mark[1]], u);
            if (sk.delay && t.alive) this.tempo(t, -sk.delay);
            if (d.crit && u.s.ks?.overcharge && t.alive) this.addStatus(t, ['shock', 2, 1], u);
            if (d.combo) this.comboLands(u, t, d.combo);
            else if (sk.el === 'cold' && t.alive) { if (u.s.ks?.frostbind && Math.random() < 0.2) this.addStatus(t, ['freeze', 1, 1], u); else this.addStatus(t, ['rime', 2, 0.7], u); }
          }
        }
        if (targets.length && (sk.kind === 'phys' || sk.kind === 'magic')) {
          const where = targets[0].model.position;
          if (sk.kind === 'magic') sfx.burst(sk, where, crit); else sfx.hit({ kind, el: sk.el, crit, blocked, at: where });
        }
        if (sk.allyHeal) for (const t of this.aoeTiles(sk, tx, tz)) { const o = this.unitAt(t.x, t.z); if (o && o.side === u.side && o.hp < o.maxhp) this.mend(o, Math.round(Math.max(u.s.mag, u.s.atk * 0.7) * sk.allyHeal * (1 + (u.s.healPct || 0) / 100)), L); }
        if (h < all - 1 && h < hits - 1) { if (blows?.[h + 1] != null) await this.clipWait(Math.max(40, (blows[h + 1] - blows[h]) * 1000 - reach)); else await this.wait(170); }
      }
      this.batch = false;
      if (hits > 1) for (const [t, n] of tally) if (n > 0) { this.show.total(t, n, hits); this.say(`${this.nm(t)} takes <b class="dmg">${n}</b> in ${hits} blows`, 'hit'); }
      // pushed, pulled, and anyone with a riposte ready
      if ((sk.push || sk.pull) && !this.over) { await this.wait(120); await this.shoveAll(u, sk, last.filter((t) => t.alive), tx, tz); }
      if (sk.kind === 'phys' && !sk.aoe && !sk.shape && last.length === 1) {
        const t = last[0];
        if (t.alive && u.alive && manhattan(t.x, t.z, u.x, u.z) <= 1 && !this.has(t, 'stun') && !this.has(t, 'freeze') && (this.has(t, 'counter') || Math.random() * 100 < (t.s.counter || 0))) await this.counterBlow(t, u);
      }
      // what it leaves on the ground, and a shield for the one who struck
      if (sk.zone && !this.over) field.addZone(this, u, sk, sk.shape ? this.shapeTiles(u, sk, tx, tz) : this.aoeTiles({ aoe: sk.zone.r ?? sk.aoe ?? 0 }, sk.at === 'self' ? u.x : tx, sk.at === 'self' ? u.z : tz));
      if (sk.shield && this.hurts(sk) && u.alive) this.addStatus(u, ['shield', 3, 1, sk.shield], u);
    }
    u.spendN = null;
    if (this.has(u, 'stealth') && this.hurts(sk)) u.st = u.st.filter((s) => s.id !== 'stealth');
    if (sk.self && u.alive) this.addStatus(u, sk.self, u);
    if (u.rage && sk.rage) u.mp = Math.min(100, u.mp + sk.rage);
    u.acted = true;
    await this.wait(240);
    this.show.end();
    await this.wait(220);
    this.checkOver();
  }
  hurts(sk) { return sk.kind === 'phys' || sk.kind === 'magic'; }
  // A blow held: aimed this turn, landing at the start of the next (on the one it was aimed at, wherever they have
  // got to; or on the ground it was aimed at). Whoever holds one stands still till then.
  async hold(u, sk, tx, tz) {
    const t = !sk.aoe && !sk.shape ? this.unitAt(tx, tz) : null;
    u.held = { sk, x: tx, z: tz, unit: t };
    this.say(`${this.nm(u)} · <b class="sk">${esc(sk.name)}</b> <i>held: it lands next turn</i>`, 'act');
    setAnim(u.model, sk.kind === 'phys' ? 'guard' : 'cast', 0.6, 'cast');
    this.float(u, sk.name + '…', 'good');
    sfx.buff(u.model.position);
    this.r.clearHighlights('!held');
    this.r.highlight(t ? [{ x: t.x, z: t.z }] : this.shapeTiles(u, sk, tx, tz), u.side === 'party' ? 'aoe' : 'danger', '!held');
    u.acted = true;
    await this.wait(420);
  }
  async release(u) {
    const h = u.held; u.held = null;
    this.r.clearHighlights('!held');
    if (h.unit && !h.unit.alive) { this.float(u, 'Nothing to hit', 'resist'); return; }
    const x = h.unit ? h.unit.x : h.x, z = h.unit ? h.unit.z : h.z;
    if (h.sk.shape && !this.shapeTiles(u, h.sk, x, z).length) return;
    await this.act(u, h.sk, x, z, { held: true });
    u.acted = false;
    u.cd[h.sk.id] = Math.max(u.cd[h.sk.id] || 0, 2);
  }
  // a jump to the aimed tile, to land in the middle of them
  async leapTo(u, x, z, L) {
    const fx = u.x, fz = u.z, fy = u.model.position.y, ty = this.w.y(x, z);
    sfx.jump(ground(this.w, u.x, u.z), this.clinks(u));
    let n = 0;
    await this.g.tween(0.55, (k) => {
      const gx = fx + (x - fx) * k, gz = fz + (z - fz) * k;
      u.model.position.set(gx, fy + (ty - fy) * k + Math.sin(Math.PI * k) * 4.5, gz);
      if (n++ % 2 === 0) this.show.streak(u);
      this.show.spell('leapShadow', { g: { x: gx, y: this.w.y(Math.round(gx), Math.round(gz)), z: gz }, k });   // its shadow runs along the ground under it
    });
    u.x = x; u.z = z; this.place(u);
    sfx.land(ground(this.w, x, z), this.clinks(u));
    this.show.land2(u, L); this.r.fx.shake(0.3);
    this.show.spell('leapLand', { g: { x, y: ty, z }, el: L?.el || 'earth', s: 1 + (L?.big || 0) * 0.25 });
  }
  // everyone of theirs near the aimed tile dragged in toward it, nearest first
  async drawIn(u, sk, tx, tz) {
    const list = this.pulled(u, sk, tx, tz).sort((a, b) => manhattan(a.x, a.z, tx, tz) - manhattan(b.x, b.z, tx, tz));
    for (const t of list) {
      for (let i = 0; i < sk.pullAll && t.alive; i++) {
        const dx = tx - t.x, dz = tz - t.z;
        if (Math.abs(dx) + Math.abs(dz) <= 0) break;
        const dirs = Math.abs(dx) >= Math.abs(dz) ? [[Math.sign(dx), 0], [0, Math.sign(dz)]] : [[0, Math.sign(dz)], [Math.sign(dx), 0]];
        const dir = dirs.find(([a, b]) => (a || b) && this.open(t.x + a, t.z + b) && !this.unitAt(t.x + a, t.z + b) && this.w.height(t.x + a, t.z + b) - this.w.height(t.x, t.z) <= 1);
        if (!dir) break;
        await this.shove(t, dir, 1, u, true);
      }
    }
  }
  // A combo set off (data/classes.js COMBOS): the mark is spent, and what it leaves is left.
  comboLands(u, t, c) {
    this.show.word(t, c.name + '!', 'combo', c.color);
    this.say(`<b style="color:${c.color}">${esc(c.name)}!</b> ${this.nm(u)} sets it off on ${this.nm(t)}.`, 'hit');
    this.r.fx.flash(c.color, 0.22); this.r.fx.shake(0.2);
    this.direct(t.model.position, 0.8, 620);
    if (c.eats) { if (STATUS[c.need]?.cc) t.ccFree = 2; t.st = t.st.filter((s) => s.id !== c.need); }
    if (c.st && t.alive) this.addStatus(t, c.st, u);
    if (c.spread) for (const o of this.units) if (o.alive && o !== t && o.side === t.side && manhattan(o.x, o.z, t.x, t.z) <= 1) this.addStatus(o, c.spread, u);
    this.combos = (this.combos || 0) + 1;
    if (u.hero) this.g.banter.say('combo', { chance: 0.6 });
  }
  // The camera leans in on something worth seeing (a crit, a kill, a body through a wall), then lets go. Under
  // auto-play by default; `opts.director` in the save says always or never.
  direct(pos, zoom = 0.78, ms = 650) {
    const o = this.st.opts.director || 'auto';
    if (o === 'off' || (o === 'auto' && !this.st.auto) || this.over) return;
    this.camAt = { x: pos.x, y: pos.y, z: pos.z }; this.r.fx.zoom(zoom, 9);
    clearTimeout(this.dirT);
    this.dirT = this.later(() => { if (!this.over) { this.r.fx.zoom(1, 4); this.camAt = null; } }, ms);
  }
  badTiles(u) { return enc.badTiles(this, u); }
  // what whoever is up means to do, under the turn order
  setIntent(u, text) { this.intentEl.innerHTML = text ? `<b style="color:${u.color}">${esc(u.hero ? u.name.split(' ')[0] : u.name)}</b> · ${esc(text)}` : ''; }

  // ---- the player's one call under auto-play: focus one of the dead, go all out, or hold the line ----
  drawCall() {
    const c = this.call, e = this.callEl;
    e.innerHTML = '';
    if (!this.st.auto || this.over || this.sel.mode === 'place' || this.sel.mode === 'enter') return;
    const btn = (label, fn, cls = '') => { const x = el('button', 'btn ' + cls, label); x.onclick = () => { sfx.ui(); fn(); }; e.append(x); return x; };
    if (c.open) {
      btn('Focus one', () => { c.open = false; c.picking = true; this.drawCall(); });
      btn('All out', () => this.makeCall('allout'));
      btn('Hold the line', () => this.makeCall('hold'));
      btn('✕', () => { c.open = false; this.drawCall(); });
    } else if (c.picking) { e.append(el('small', '', 'Tap one of the dead')); btn('✕', () => { c.picking = false; this.drawCall(); }); }
    else if (c.left > 0) btn(`${c.mode === 'focus' ? 'Focus: ' + esc(c.focus?.name || '') : c.mode === 'allout' ? 'All out' : 'Holding'} · ${c.left}`, () => {}, 'spent');
    else if (c.cd > 0) btn(`Call it · ${c.cd}`, () => {}, 'spent').title = 'Comes back after a few of your turns';
    else btn('Call it', () => { c.open = true; this.drawCall(); }, 'main').title = 'Your one call (C)';
  }
  makeCall(mode, focus = null) {
    const c = this.call, n = Math.max(2, this.units.filter((u) => u.hero && u.alive).length);
    Object.assign(c, { open: false, picking: false, mode, focus, left: n, cd: n + 5 });
    const words = mode === 'focus' ? `Everyone on ${focus.name}!` : mode === 'allout' ? 'All out! Spend it!' : 'Hold the line! Close up!';
    this.say(`<b>You call it:</b> ${esc(words)}`, 'sys');
    this.g.ui.banner(mode === 'focus' ? 'Focus' : mode === 'allout' ? 'All out' : 'Hold the line', words);
    if (focus) this.show.word(focus, 'Marked', 'bad');
    this.g.banter.say('call', { chance: 0.8, force: true });
    this.drawCall();
  }
  callKey() { const c = this.call; if (!this.st.auto || this.over || c.left > 0 || c.cd > 0) return; c.open = !c.open; c.picking = false; this.drawCall(); }

  // a riposte: struck in the open by someone standing close, they strike back
  async counterBlow(t, u) {
    const sk = { id: 'riposte', name: 'Riposte', kind: 'phys', pow: 0.9, r: [1, 1], aoe: 0 };
    await this.wait(200);
    this.faceTo(t, u.x, u.z);
    this.float(t, 'Riposte', 'good');
    this.say(`${this.nm(t)} answers in kind.`, 'act');
    setAnim(t.model, 'attack', 0.5, 'attack');
    const kind = this.weaponOf(t, sk), blows = blowTimes(t.model);
    sfx.swing(kind, t.model.position);
    if (blows) await this.clipWait(blows[0] * 1000); else await this.wait(180);
    const d = this.damage(t, u, sk, false, t);
    this.show.hit(t, u, sk, this.show.look(t, sk), d);
    sfx.hit({ kind, crit: d.crit, at: u.model.position });
    this.hurt(u, d.n, t, d.crit ? 'crit' : d.side);
    await this.wait(200);
  }
  // a trap on a tile: two each at most, the oldest goes when a third is set
  placeTrap(u, sk, x, z) {
    const mine = this.traps.filter((p) => p.owner === u.id);
    if (mine.length >= 2) { const old = mine[0]; this.traps = this.traps.filter((p) => p !== old); this.show.trapGone(old.x, old.z, null, true); }
    this.traps.push({ owner: u.id, side: u.side, x, z, sk });
    this.show.trapMark(x, z, palOf(sk.trap?.el || 'phys').mid);
    this.say(`${this.nm(u)} leaves a ${esc(sk.name.toLowerCase())} in the grass.`, 'st');
  }
  // someone walking (or knocked) onto the other side's trap: it goes off, and they stop there
  async springTrap(u) {
    const p = this.traps.find((q) => q.x === u.x && q.z === u.z && q.side !== u.side);
    if (!p) return false;
    this.traps = this.traps.filter((q) => q !== p);
    const T = p.sk.trap || {}, by = this.units.find((o) => o.id === p.owner);
    const sk = { id: p.sk.id, name: p.sk.name, kind: T.kind || 'phys', pow: T.pow || 1, el: T.el, aoe: T.aoe || 0, shape: 'trap', r: [0, 0] };
    setAnim(u.model, 'idle');
    this.show.trapGone(p.x, p.z, T.el || 'phys');
    this.say(`${this.nm(u)} finds the ${esc(p.sk.name.toLowerCase())}.`, 'kill');
    await this.wait(140);
    const hit = T.aoe ? this.aoeTiles(sk, p.x, p.z).map((t) => this.unitAt(t.x, t.z)).filter((o) => o && o.side !== p.side) : [u];
    for (const o of hit) {
      const d = this.damage(by || u, o, sk, false, o);
      this.hurt(o, d.n, by, d.crit ? 'crit' : '');
      this.lastHit = d.n; this.addStatus(o, T.st, by); this.lastHit = 0;
    }
    await this.wait(260);
    return true;
  }
  // stepping through the air to the aimed tile
  async blinkTo(u, x, z, L) {
    this.show.vanish(u, L);
    u.model.visible = false;
    await this.wait(220);
    u.x = x; u.z = z; this.place(u);
    this.show.appear(u, L);
    await this.wait(180);
  }
  // Everyone a pushing (or pulling) skill reached, moved in turn: the farthest first, so nobody blocks a friend.
  async shoveAll(u, sk, targets, tx, tz) {
    const pull = !!sk.pull, n = sk.pull || sk.push, aimed = sk.aoe && sk.at !== 'self';
    const moves = targets.map((t) => {
      const O = pull ? (aimed ? { x: tx, z: tz } : u) : (!aimed || (t.x === tx && t.z === tz) ? u : { x: tx, z: tz });
      const dx = t.x - O.x, dz = t.z - O.z, d = Math.abs(dx) + Math.abs(dz);
      if (!d) return null;
      let dir = Math.abs(dx) >= Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      if (pull) dir = [-dir[0], -dir[1]];
      return { t, dir, d, n: pull ? Math.min(n, d - 1) : n };
    }).filter((m) => m && m.n > 0).sort((a, b) => (pull ? a.d - b.d : b.d - a.d));
    for (const m of moves) await this.shove(m.t, m.dir, m.n, u, pull);
  }
  // One body knocked n tiles. Into a wall, a rise or another body, it hurts (the other body too); off a drop, the fall does.
  async shove(t, [dx, dz], n, by, pull = false) {
    if (!t.alive) return;
    if (this.unmoved(t)) { this.float(t, 'Unmoved', 'resist'); return; }
    let went = 0;
    for (let i = 0; i < n && t.alive; i++) {
      const X = t.x + dx, Z = t.z + dz, blocker = this.unitAt(X, Z), h0 = this.w.height(t.x, t.z);
      if (!this.open(X, Z) || blocker || this.w.height(X, Z) - h0 > 1) {
        if (!pull) {
          const hard = Math.max(1, Math.round(t.maxhp * 0.08 * (n - i)));
          this.show.thump(t, blocker);
          this.say(`${this.nm(t)} is slammed into ${blocker ? this.nm(blocker) : 'the ground'}.`, 'hit');
          this.hurt(t, hard, by, 'wall');
          if (blocker) this.hurt(blocker, Math.max(1, Math.round(hard * 0.6)), by, 'wall');
        }
        break;
      }
      const drop = h0 - this.w.height(X, Z), p0 = t.model.position.clone(), ty = this.w.y(X, Z);
      this.show.shove(t);
      await this.g.tween(drop > 0 ? 0.16 : 0.09, (k) => t.model.position.set(p0.x + dx * k, p0.y + (ty - p0.y) * k * k + (drop > 0 ? Math.sin(Math.PI * k) * 0.25 : 0), p0.z + dz * k));
      t.x = X; t.z = Z; went++;
      if (drop >= 3) { this.show.land2(t); this.hurt(t, Math.max(1, Math.round(t.maxhp * 0.05 * drop)), by, 'wall', 0, 'from the fall'); }
      if (this.traps.length && await this.springTrap(t)) break;
    }
    if (went && t.alive) this.place(t);
  }

  // ---- the clock ----
  speed(u) { return u.s.spd * (this.has(u, 'slow') ? 0.7 : 1) * (this.has(u, 'haste') ? 1.3 : 1) * (this.has(u, 'berserk') ? 1.15 : 1); }
  nextUp() {
    for (;;) {
      let best = null;
      for (const u of this.units) if (u.alive && u.ct >= 100 && (!best || u.ct > best.ct)) best = u;
      if (best) return best;
      for (const u of this.units) if (u.alive) u.ct += this.speed(u);
    }
  }
  order(n = 9) {
    const cts = new Map(this.units.filter((u) => u.alive).map((u) => [u, u.ct])), out = [];
    if (this.active && this.active.alive) { out.push(this.active); cts.set(this.active, cts.get(this.active) - 100); }
    for (let guard = 0; out.length < n && guard < 4000; guard++) {
      let best = null;
      for (const [u, c] of cts) if (c >= 100 && (!best || c > cts.get(best))) best = u;
      if (best) { out.push(best); cts.set(best, cts.get(best) - 100); } else for (const [u, c] of cts) cts.set(u, c + this.speed(u));
    }
    return out;
  }

  begin() {
    this.sel = { mode: 'wait' };
    this.r.clearHighlights();
    this.menuEl.innerHTML = '';
    const n = this.foesOf({ side: 'party' }).length, T = this.threat, G = this.goal;
    this.show.splash(G.title || 'Battle', `${n} of the dead · ${T.word}`, 'start');
    this.say(`<b>The fight begins.</b> ${n} of the dead. It looks: <span class="threat t${T.i}">${T.word}</span>${G.title ? ` <b>${esc(G.title)}.</b> ${esc(G.text)}` : ''}`, 'sys');
    this.g.banter.say(T.i >= 4 ? 'grave' : T.i <= 0 ? 'easy' : 'seen', { chance: T.i >= 4 ? 1 : 0.6 });
    this.drawCall();
    this.run();
  }
  async run() {
    await this.wait(900);
    while (!this.over) {
      const u = this.nextUp();
      this.active = u; u.moved = false; u.acted = false; u.turnN = (u.turnN || 0) + 1;
      this.r.acting = u.model;                          // (gfx/outline.js lights them a little brighter)
      this.drawOrder();
      this.show.turn(u);
      // what was done to them last turn comes due
      let skip = null;
      field.age(this, u);
      for (const id in u.cd) if (u.cd[id] > 0) u.cd[id]--;
      if (u.ccFree > 0) u.ccFree--;
      // a little mana back (and life, for those whose tree gives it)
      if (u.hero && !u.rage && u.s.mpRegen) u.mp = Math.min(u.maxmp, u.mp + Math.max(1, Math.round(u.maxmp * u.s.mpRegen / 100)));
      if (u.s.hpRegen && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + Math.max(1, Math.round(u.maxhp * u.s.hpRegen / 100)));
      const lordly = u.zdef?.lord || u.zdef?.boss;
      // what eats at them this turn (statuses, the ground) is shown and told as one sum
      this.ticking = { n: 0, what: [] };
      for (const s of [...u.st]) {
        const S = STATUS[s.id];
        if (!S) { u.st = u.st.filter((o) => o !== s); continue; }
        // (a lord or keeper takes at least half the old share of its life, however weak the hand that laid it)
        if (S.dot) this.hurt(u, Math.max(1, Math.ceil(Math.max(s.per ?? u.maxhp * S.dot, lordly ? u.maxhp * S.dot * 0.5 : 0) * (s.dp || 1))), this.units.find((o) => o.id === s.by) || null, 'dot', 0, S.name.toLowerCase());
        if (S.hot && u.alive) this.mend(u, Math.ceil(u.maxhp * S.hot), { el: 'light' });
        if (S.skip) skip = S;
        if (--s.turns <= 0) { u.st = u.st.filter((o) => o !== s); if (S.cc) u.ccFree = 2; if (S.doom && u.alive) await this.doomFalls(u, s); }
      }
      // the ground they are standing on, if somebody has left something there (fouled ground bites its own side too,
      // at half, and lays nothing on them: where a zone goes is a choice with a cost)
      if (u.alive) for (const z of field.zonesAt(this, u.x, u.z)) {
        if (!u.alive) break;
        if (z.heal) { if (z.side === u.side) this.mend(u, Math.round(z.raw * z.pow * 1.2), { el: z.el }); continue; }
        const own = z.side === u.side, by = this.units.find((o) => o.id === z.owner) || null;
        this.hurt(u, Math.max(1, Math.round(this.through(z.raw * z.pow * z.dp, z.raw, u) * (own ? 0.5 : 1))), own ? null : by, 'dot', 0, z.name.toLowerCase());
        if (u.alive && !own) this.addStatus(u, z.st, by);
      }
      const tk = this.ticking; this.ticking = null;
      if (tk.n > 0) { this.show.num(u, tk.n, 'tick'); this.show.dot(u); this.say(`${this.nm(u)} takes <b class="dmg">${tk.n}</b> <i>${esc([...new Set(tk.what)].join(', '))}</i>`, 'tick'); }
      this.checkOver();
      if (this.over) break;
      if (!u.alive) continue;
      if (await enc.turnStart(this, u)) break;
      if (!u.alive) continue;
      if (skip) { if (u.held) { u.held = null; this.r.clearHighlights('!held'); } this.float(u, skip.name, 'bad'); this.say(`${this.nm(u)} loses the turn: ${esc(skip.name.toLowerCase())}.`, 'st'); u.ct -= 100; await this.wait(500); continue; }
      if (u.held) { await this.release(u); if (this.over) break; if (!u.alive) continue; }
      u.turned = this.has(u, 'charm');
      if (u.turned) { this.float(u, 'Charmed', 'bad'); this.say(`${this.nm(u)} turns on their own.`, 'st'); }
      if (this.has(u, 'fear')) { u.acted = true; this.float(u, 'Afraid', 'bad'); }
      if (u.flee) await enc.fleeTurn(this, u);
      else if (u.kit && !u.turned && await enc.lordTurn(this, u)) { /* its turn went on its own business */ }
      else if (u.ai || this.st.auto || u.turned) await this.aiTurn(u); else await this.playerTurn(u);
      u.turned = false;
      this.setIntent(u, '');
      u.ct -= u.moved && u.acted ? 100 : u.moved || u.acted ? 80 : 60;
      if (u.hero) { const c = this.call; if (c.left > 0 && --c.left === 0) { c.mode = null; c.focus = null; } if (c.cd > 0) c.cd--; this.drawCall(); }
      this.r.clearHighlights(); this.menuEl.innerHTML = '';
      if (this.stalemate()) this.finish('apart');
    }
  }
  // A fight nobody can win, once every side is the AI's (the party on Auto). Over when, with nothing changed since,
  // every one of them has had a turn and found no way to get at anybody; or when nobody has been hurt or mended for
  // a long while; or, at the very last, after more turns than any real fight takes.
  stalemate() {
    const live = this.units.filter((o) => o.alive), hp = live.map((o) => o.id + ':' + o.hp).join();
    const all = hp + '|' + live.map((o) => o.x + ',' + o.z).join();
    if (all !== this.sig) { this.sig = all; for (const o of this.units) o.stuck = false; }
    if (hp !== this.hpSig) { this.hpSig = hp; this.quiet = 0; } else this.quiet = (this.quiet || 0) + 1;
    this.turns = (this.turns || 0) + 1;
    if (!this.st.auto || this.over) return false;
    return (!this.walls.length && live.every((o) => o.stuck)) || this.quiet > 25 * live.length || this.turns > 1500;
  }
  checkOver() {
    if (this.over) return;
    const foes = this.units.some((u) => u.alive && u.side === 'foe'), us = this.units.some((u) => u.alive && u.hero);   // (sides as they are, whoever is charmed)
    if (this.call.focus && !this.call.focus.alive) { this.call.focus = null; if (this.call.mode === 'focus') this.call.left = 0; }
    if (!foes) this.finish('win'); else if (!us) this.finish('lose');
  }

  // ---- the player's turn ----
  playerTurn(u) {
    return new Promise((res) => { this.turnDone = res; this.showMenu(); });
  }
  afterAction() {
    this.lock = false;
    const u = this.active;
    if (this.over || !u.alive || (u.moved && u.acted)) { this.sel = { mode: 'wait' }; this.r.clearHighlights(); this.turnDone?.(); this.turnDone = null; }
    else if (this.st.auto && this.turnDone) this.takeOver();   // Auto came on while that was being done: the rest is the AI's
    else this.showMenu();
  }
  // Auto was switched on while the menu was up: let the AI finish this turn.
  async takeOver() {
    if (this.over) { if (this.done) setTimeout(this.done, 2200); return; }   // (or with the fight over: the window shuts itself)
    this.drawCall();
    if (this.sel.mode === 'place') { this.begin(); return; }
    if (!this.turnDone || this.lock) return;
    this.lock = true; this.menuEl.innerHTML = ''; this.r.clearHighlights();
    await this.aiTurn(this.active);
    this.active.moved = this.active.acted = true;
    this.afterAction();
  }
  showMenu() {
    const u = this.active, m = this.menuEl;
    this.sel = { mode: 'menu' };
    this.r.clearHighlights(); this.infoEl.innerHTML = '';
    this.cursor = { x: u.x, z: u.z };
    m.innerHTML = '';
    const btn = (text, fn, off, sub, sk) => { const b = el('button', 'bt-btn' + (off ? ' off' : '') + (sk ? ' has-ic' : ''), (sk ? `<img class="bt-ic" src="${skillArt(sk)}" alt="" draggable="false">` : '') + esc(text) + (sub ? `<small>${esc(sub)}</small>` : '')); if (!off) b.onclick = () => { sfx.ui(); fn(); }; m.append(b); return b; };
    m.append(el('div', 'bt-who', `<b style="color:${u.color}">${esc(u.name)}</b><span>Lv ${u.lvl} ${esc(CLASSES[u.hero.cls].name)}</span>`));
    btn('Move', () => this.cmdMove(), u.moved || this.moveRange(u) === 0, u.moved ? 'done' : `${this.moveRange(u)} tiles`);
    btn('Attack', () => this.cmdSkill(u.basic), u.acted, '', u.basic);
    const can = new Set(this.usable(u));
    if (u.ptsKind) m.append(el('div', 'bt-pts', `${POINTS[u.ptsKind] || 'Points'} ${'●'.repeat(u.pts)}${'○'.repeat(POINT_MAX - u.pts)}`));
    for (const sk of u.skills) {
      const blood = lifeCost(u, sk), cost = costOf(u, sk), cd = u.cd[sk.id] > 0 ? `ready in ${u.cd[sk.id]}` : '';
      const price = cd || [cost ? `${cost} ${u.rage ? 'rage' : 'mp'}` : '', blood ? `${blood} life` : '', sk.spend ? 'spends points' : ''].filter(Boolean).join(' · ') || 'free';
      btn(sk.name, () => this.cmdSkill(sk), u.acted || !can.has(sk), price, sk).title = sk.desc || '';
    }
    for (const id in ITEM_SKILLS) if (this.st.consum[id] > 0) btn(CONSUMABLES[id].name, () => this.cmdSkill(ITEM_SKILLS[id]), u.acted, 'x' + this.st.consum[id]).title = CONSUMABLES[id].desc;
    btn('Wait', () => this.afterActionForce());
    btn('Flee', () => this.finish('flee')).classList.add('dim');
  }
  afterActionForce() { const u = this.active; u.moved = u.moved || false; this.sel = { mode: 'wait' }; this.r.clearHighlights(); this.turnDone?.(); this.turnDone = null; }
  cmdMove() {
    const u = this.active;
    const R = [...this.reach(u).values()].filter((t) => t.d > 0 && !t.pass);
    this.sel = { mode: 'move', tiles: R };
    this.r.clearHighlights(); this.r.highlight(R, 'move');
    this.backButton('Choose where to stand.');
  }
  cmdSkill(sk) {
    const u = this.active;
    if (sk.at === 'self') { this.sel = { mode: 'target', sk, tiles: [{ x: u.x, z: u.z }] }; this.cursor = { x: u.x, z: u.z }; }
    else this.sel = { mode: 'target', sk, tiles: this.rangeTiles(sk, u.x, u.z) };
    this.r.clearHighlights();
    this.r.highlight(this.sel.tiles, this.good(sk) || sk.kind === 'summon' || sk.kind === 'trap' || sk.kind === 'wall' || sk.kind === 'revive' || sk.blink || sk.at === 'fallen' ? 'heal' : 'attack');
    this.backButton(`${sk.name}: ${sk.desc || 'choose a target.'}`);
    this.preview(this.cursor.x, this.cursor.z);
  }
  backButton(text) {
    this.menuEl.innerHTML = '';
    this.menuEl.append(el('div', 'bt-hint', esc(text)));
    const b = el('button', 'bt-btn', 'Back'); b.onclick = () => this.back(); this.menuEl.append(b);
    if (this.sel.mode === 'target' && this.sel.sk.at === 'self') { const c = el('button', 'bt-btn', 'Confirm'); c.onclick = () => this.tile(this.active.x, this.active.z); this.menuEl.prepend(c); }
  }
  back() { if (this.lock) return; if (this.sel.mode === 'move' || this.sel.mode === 'target') { sfx.ui(); this.showMenu(); } }
  // show what aiming here would do
  preview(x, z) {
    this.r.clearHighlights('aoe');
    this.infoEl.innerHTML = '';
    const u = this.active, s = this.sel;
    if (s.mode !== 'target' || !s.tiles.some((t) => t.x === x && t.z === z)) return;
    const sk = s.sk;
    this.r.highlight(sk.kind === 'wall' ? this.wallTiles(u, sk, x, z) : this.shapeTiles(u, sk, x, z), 'aoe', 'aoe');
    const hit = this.affected(u, sk, x, z);
    const lines = hit.map((t, i) => {
      const mult = this.falloff(hit, i);
      if (sk.kind === 'phys' || sk.kind === 'magic') {
        const d = this.damage(u, t, sk, true, u, mult * (sk.charge || 1)), n = Math.round(d.n * (sk.hits || 1) * (1 + (sk.echo || 0)));
        return `${esc(t.name)}: <b class="dmg">-${n}</b>${sk.charge ? ' next turn' : ''}${d.side ? ' (' + d.side + ')' : ''}${d.weak ? ' (weak to it)' : d.resist ? ' (resists)' : ''}${n >= t.hp ? ' <b>kills</b>' : ''}${(sk.push || sk.pull) && this.unmoved(t) ? ' · unmoved' : sk.push ? ` · knocked ${sk.push}` : sk.pull ? ' · dragged' : ''}${sk.delay ? ' · delayed' : ''}`;
      }
      if (sk.kind === 'heal') return `${esc(t.name)}: <b class="heal">+${Math.min(Math.round(this.healing(u, sk, t) * mult), t.maxhp - t.hp)}</b>`;
      if (sk.kind === 'revive' || sk.at === 'fallen') return `${esc(t.name)}: <b class="heal">back on their feet</b>`;
      if (sk.kind === 'cleanse') return `${esc(t.name)}: cleared${sk.pow ? ` <b class="heal">+${Math.min(this.healing(u, sk, t), t.maxhp - t.hp)}</b>` : ''}`;
      if (sk.kind === 'tempo') return `${esc(t.name)}: acts sooner`;
      return `${esc(t.name)}${sk.st ? ': ' + STATUS[sk.st[0]].name + ' ' + Math.round(sk.st[2] * 100) + '%' : ''}${sk.delay ? ' · delayed' : ''}`;
    });
    if (sk.kind === 'trap') lines.push('A trap goes here.');
    if (sk.kind === 'wall') lines.push('The wall goes here.');
    if (sk.pullAll) { const n = this.pulled(u, sk, x, z).length; if (n) lines.push(`${n} more dragged in first.`); }
    if (sk.zone) lines.push(`The ground stays ${sk.zone.heal ? 'hallowed' : 'bad'} for ${sk.zone.turns} turns.`);
    if ((sk.blink || sk.leap) && this.validTarget(u, sk, x, z)) lines.unshift(`${esc(u.name)} ${sk.leap ? 'lands' : 'steps'} here.`);
    if (lines.length) this.infoEl.innerHTML = lines.join('<br>');
  }
  // a tile was chosen (by click, tap, or the d-pad and A)
  async tile(x, z) {
    if (this.lock || this.over) return;
    const s = this.sel, u = this.active;
    if (this.call.picking) { const o = this.unitAt(x, z); if (o && o.side === 'foe') this.makeCall('focus', o); else sfx.deny(); return; }
    if (s.mode === 'place') return this.placeAt(x, z);
    if (s.mode === 'menu') { const o = this.unitAt(x, z); if (o) this.inspect(o); return; }
    if (s.mode === 'move') {
      const t = s.tiles.find((t) => t.x === x && t.z === z);
      if (!t) return sfx.deny();
      this.lock = true; this.r.clearHighlights();
      await this.moveTo(u, t);
      this.afterAction();
    } else if (s.mode === 'target') {
      if (!s.tiles.some((t) => t.x === x && t.z === z) || !this.validTarget(u, s.sk, x, z)) return sfx.deny();
      this.lock = true; this.r.clearHighlights(); this.infoEl.innerHTML = ''; this.menuEl.innerHTML = '';
      await this.act(u, s.sk, x, z);
      this.afterAction();
    }
  }
  inspect(o) {
    const st = o.st.map((s) => `<span style="color:${STATUS[s.id].color}">${STATUS[s.id].name} ${s.turns}${s.amt ? ' (' + s.amt + ')' : ''}</span>`).join(' ');
    this.infoEl.innerHTML = `<b>${esc(o.name)}</b> Lv ${o.lvl}<br>Life ${o.hp}/${o.maxhp}${o.maxmp ? ` · ${o.rage ? 'Rage' : 'Mana'} ${o.mp}/${o.maxmp}` : ''}<br>Atk ${o.s.atk} · Mag ${o.s.mag} · Arm ${o.s.def} · Ward ${o.s.res} · Spd ${o.s.spd}<br>Move ${o.s.move} · Jump ${o.s.jump}${o.zdef?.weak?.length ? `<br>Weak to ${o.zdef.weak.join(', ')}` : ''}${o.zdef?.resist?.length ? ` · Resists ${o.zdef.resist.join(', ')}` : ''}${o.elite ? `<br><b>${esc(o.elite.join(', '))}</b>` : ''}${st ? '<br>' + st : ''}${o.zdef ? `<br><i>${esc(o.zdef.blurb)}</i>` : ''}`;
  }

  // ---- placing the party before it starts ----
  // The spots round the leader, and the ones each hero may start on: those they could walk from to strike one of the
  // dead. (The spots are found climbing two, and someone who jumps one shouldn't be set down in a hollow they can't
  // get out of.) Fewest choices first, each to the nearest spot left that will do; the spots reach three steps out,
  // or as far as six if that's what it takes to give everyone who could have one a spot that will do.
  setOut(heroes, L) {
    const at = (t) => K(t.x, t.z), steps = new Map();
    for (const u of heroes) u.alive = false;            // (out of each other's way while it's worked out)
    for (const u of heroes) steps.set(u, this.strikeSteps(u, this.usable(u), this.foesOf(u)));
    const far = this.flood(L.x, L.z, 6).filter((t) => !this.unitAt(t.x, t.z)), some = heroes.filter((u) => far.some((t) => steps.get(u).has(at(t))));
    let spots, fits, where;
    for (let n = 3; n <= 6; n++) {
      spots = this.flood(L.x, L.z, n).filter((t) => !this.unitAt(t.x, t.z));
      fits = new Map(heroes.map((u) => { const ok = spots.filter((t) => steps.get(u).has(at(t))); return [u, new Set((ok.length ? ok : spots).map(at))]; }));
      const taken = new Set();
      where = new Map();
      for (const u of [...heroes].sort((a, b) => fits.get(a).size - fits.get(b).size)) {
        const s = spots.find((t) => !taken.has(at(t)) && fits.get(u).has(at(t))) || spots.find((t) => !taken.has(at(t))) || spots[spots.length - 1];
        taken.add(at(s)); where.set(u, s);
      }
      if (some.every((u) => steps.get(u).has(at(where.get(u))))) break;
    }
    for (const u of heroes) { const s = where.get(u); u.alive = true; u.x = s.x; u.z = s.z; this.place(u); }
    this.spots = spots; this.fits = fits;
  }
  fitsAt(u, x, z) { return !this.fits?.has(u) || this.fits.get(u).has(K(x, z)); }
  showPlacement() {
    this.sel = { mode: 'place', pick: this.units.find((u) => u.hero) };
    setAnim(this.sel.pick.model, 'point');            // the leader sets the line
    this.drawPlacement();
    this.g.ui.banner('Place your party', 'Tap one of yours, then a green tile');
  }
  drawPlacement() {
    const m = this.menuEl, s = this.sel;
    this.r.clearHighlights(); this.r.highlight(this.spots.filter((t) => !s.pick || this.fitsAt(s.pick, t.x, t.z)), 'place');
    m.innerHTML = '';
    m.append(el('div', 'bt-hint', 'The dead have seen you. Set your line: choose one of yours, then a green tile.'));
    for (const u of this.units.filter((u) => u.hero)) {
      const b = el('button', 'bt-btn' + (s.pick === u ? ' sel' : ''), `${esc(u.name)}<small>${esc(CLASSES[u.hero.cls].name)}</small>`);
      b.onclick = () => { s.pick = u; this.cursor = { x: u.x, z: u.z }; this.drawPlacement(); };
      m.append(b);
    }
    const go = el('button', 'bt-btn go', 'Begin'); go.onclick = () => { sfx.ui(); this.begin(); }; m.append(go);
    if (s.pick) this.r.setTurnRing(s.pick.x, s.pick.z);
  }
  placeAt(x, z) {
    const s = this.sel, o = this.unitAt(x, z);
    if (o && o.hero && o !== s.pick && !this.spots.some((t) => t.x === x && t.z === z && s.pick)) { s.pick = o; return this.drawPlacement(); }
    if (!this.spots.some((t) => t.x === x && t.z === z)) { if (o && o.hero) { s.pick = o; this.drawPlacement(); } return; }
    if (!s.pick) return;
    // not into a hollow they couldn't get out of (nor, swapping, the other one)
    if (!this.fitsAt(s.pick, x, z) || (o && o.hero && o !== s.pick && !this.fitsAt(o, s.pick.x, s.pick.z))) return sfx.deny();
    if (o && o.hero && o !== s.pick) { o.x = s.pick.x; o.z = s.pick.z; this.place(o); }
    else if (o && o !== s.pick) return sfx.deny();
    s.pick.x = x; s.pick.z = z; this.place(s.pick);
    sfx.ui(); this.drawPlacement();
  }

  // ---- the AI: used by the dead, by summons, and by the party when Auto is on ----
  // what u could use now (the party's skills cost mana or rage, some life too; the plain blow costs nothing), and for
  // a hero whatever draughts are left in the bag
  usable(u) {
    if (this.has(u, 'fear')) return [];
    const mute = this.has(u, 'silence');                   // silenced: a hero has only the plain blow, the dead only tooth and claw
    const out = [u.basic, ...u.skills].filter((sk) => sk && !(u.cd[sk.id] > 0) && !(mute && !sk.basic && (u.side !== 'foe' || sk.kind !== 'phys'))
      && !(u.turned && !this.hurts(sk))
      && (u.side === 'foe' || u.summon || sk.basic || (costOf(u, sk) <= u.mp && (!sk.hpCost || u.hp > lifeCost(u, sk)))));
    if (u.hero && u.side === 'party' && !u.turned) for (const id in ITEM_SKILLS) if (this.st.consum[id] > 0) out.push(ITEM_SKILLS[id]);
    return out;
  }
  // Every skill from every tile in reach, at every target it could take, scored; the best is done.
  // (the scoring is game/tactics.js: stances, the player's call, bad ground, combos, shoves)
  plan(u) { return tacPlan(this, u); }
  // How many steps each tile of the field is from the nearest place u could strike one of them from with one of
  // `skills`, walking as u walks (up no more than its jump, past friends but never through foes). Map key -> steps;
  // a tile that isn't in it has no way there. One that can't move only counts where it already stands.
  strikeSteps(u, skills, foes) {
    const out = new Map(), q = [], jump = u.s.jump;
    const free = (x, z) => this.open(x, z) && (!this.unitAt(x, z) || this.unitAt(x, z) === u);
    const clear = (x, z, f, from) => {                    // a line from (x,z) to f with nothing in the way
      const sx = Math.sign(f.x - x), sz = Math.sign(f.z - z), d = manhattan(x, z, f.x, f.z);
      for (let i = from; i < d; i++) if (!this.w.walkable(x + sx * i, z + sz * i)) return false;
      return true;
    };
    for (const sk of skills) {
      if ((sk.kind !== 'phys' && sk.kind !== 'magic') || sk.blink || !(sk.at === 'enemy' || sk.leap || (sk.at === 'self' && sk.aoe))) continue;
      const far = sk.at === 'self' ? sk.aoe : sk.r[1] + (sk.leap ? sk.aoe : 0), near = sk.at === 'self' ? 1 : Math.max(1, sk.r[0]);
      for (const f of foes) for (let dz = -far; dz <= far; dz++) for (let dx = -far; dx <= far; dx++) {
        const x = f.x - dx, z = f.z - dz, k = K(x, z), a = Math.abs(dx), b = Math.abs(dz);   // (dx,dz): from the tile to f
        if (out.has(k) || !free(x, z)) continue;
        if (sk.shape === 'cone') { if (!(Math.max(a, b) <= far && Math.min(a, b) < Math.max(a, b))) continue; }
        else if (a + b < near || a + b > far || (sk.shape === 'line' && ((a && b) || !clear(x, z, f, near)))) continue;
        if (u.s.move <= 0 && (x !== u.x || z !== u.z)) continue;
        out.set(k, 0); q.push({ x, z });
      }
    }
    if (u.s.move <= 0) return out;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], n = out.get(K(c.x, c.z)) + 1, h = this.w.height(c.x, c.z);
      for (const [dx, dz] of DIRS) {
        const X = c.x + dx, Z = c.z + dz, k = K(X, Z);
        if (out.has(k) || !this.open(X, Z)) continue;
        const o = this.unitAt(X, Z);
        if (o && o.side !== this.sd(u)) continue;
        const up = h - this.w.height(X, Z);              // what the step from there to here climbs
        if (up > jump || up < -jump - 2) continue;
        out.set(k, n); q.push({ x: X, z: Z });
      }
    }
    return out;
  }
  // what one of the bursting dead going off does to whoever stands next to it (the dead's own are spared)
  burstHarm(o) { return Math.max(1, Math.round(o.s.atk * 0.35)); }
  // What putting o down is worth over the blow itself. One that bursts is worth less put down from beside it (or by
  // landing beside it), so from further off is better; and not at all if the burst would finish u, unless o is the last.
  killWorth(u, sk, o, foes) {
    const worth = 14 + (o.elite ? 6 : 0);
    if (!(o.zdef?.burst || o.eliteBurst) || (!sk.dash && manhattan(u.x, u.z, o.x, o.z) > 1) || foes.length === 1) return worth;
    return this.burstHarm(o) >= u.hp ? -Infinity : 4;
  }
  async aiTurn(u) {
    this.r.setTurnRing(u.x, u.z);
    await this.wait(240);
    let p = this.plan(u);
    this.setIntent(u, intent(this, u, p));
    // the camera takes in both of them, the one acting and where it means to act (update: frame)
    this.frame = p.sk && p.x != null && (p.x !== u.x || p.z !== u.z) ? { a: u, x: p.x, z: p.z } : null;
    u.stuck = !!p.stuck;                                  // (forgotten as soon as anything changes: see stalemate)
    if (p.tile && (p.tile.x !== u.x || p.tile.z !== u.z) && !u.moved) {
      this.r.setTurnRing(null);
      await this.moveTo(u, p.tile);
      if (u.x !== p.tile.x || u.z !== p.tile.z) p = u.alive && !this.over ? this.plan(u) : {};   // a trap stopped them short
    }
    if (!u.alive) return;
    if (p.sk && !this.over) await this.act(u, p.sk, p.x, p.z);
    else if (!p.sk && !u.acted && !u.moved) await this.wait(120);
    // a second look: having moved, there may still be something worth doing from here; having acted where it stood
    // (a song, a shield), the walk in toward them is still to make
    if (!this.over && u.alive && !u.acted) { const q = this.plan(u); if (q.sk && (!q.tile || (q.tile.x === u.x && q.tile.z === u.z))) await this.act(u, q.sk, q.x, q.z); }
    else if (!this.over && u.alive && u.acted && !u.moved && !u.held && this.moveRange(u) > 0) { const q = this.plan(u); if (q.tile && (q.tile.x !== u.x || q.tile.z !== u.z)) await this.moveTo(u, q.tile); }
    this.frame = null;
  }
  // Where on the screen nothing of the HUD sits: the screen less what runs along its top (the turn strip, the intent,
  // the party's plates, the purse) and its foot (the log, the call, the pad and buttons). Looked up twice a second.
  safeRect() {
    const now = performance.now();
    if (this.safeAt && now - this.safeAt < 500) return this.safe;
    this.safeAt = now;
    const W = innerWidth, H = innerHeight;
    let top = 0, bot = H;
    const sel = '.bt-order, .bt-intent, .bt-goal, .bt-call, .bt-log, #hud-party, #party, .party, #purse, .purse, #buttons, .hud-btns, #dpad, .dpad, #ab, .ab, #tracker';
    for (const e of document.querySelectorAll(sel)) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || r.width > W * 0.9 && r.height > H * 0.5) continue;
      if ((r.top + r.bottom) / 2 < H / 2) top = Math.max(top, Math.min(r.bottom, H * 0.4)); else bot = Math.min(bot, Math.max(r.top, H * 0.6));
    }
    return (this.safe = { x0: 0, x1: W, y0: top, y1: bot, W, H });
  }
  // The camera on the one acting and its mark together: the middle of the two at the middle of the safe rect, zoomed
  // (a little either way) so that both, head to foot, sit inside it.
  framing() {
    const f = this.frame, m = f.a.model.position, h = f.a.model.userData.height || 1.5, gy = this.w.y(f.x, f.z), r = this.r, S = this.safeRect();
    const pts = [[m.x, m.y, m.z], [m.x, m.y + h, m.z], [f.x, gy, f.z], [f.x, gy + 1.6, f.z]].map((q) => r.project(q[0], q[1], q[2]));
    const xs = pts.map((q) => q.x), ys = pts.map((q) => q.y), w = Math.max(...xs) - Math.min(...xs), hh = Math.max(...ys) - Math.min(...ys);
    const fit = Math.max(w / Math.max(120, S.x1 - S.x0 - 140), hh / Math.max(120, S.y1 - S.y0 - 90));
    const want = clamp(r.fx.zoomNow * fit, 0.82, 1.15);
    if (Math.abs(want - r.fx.zoomTo) > 0.04) r.fx.zoom(want, 2.5);
    // the camera looks at the middle, slid so that the middle lands at the safe rect's middle
    const cx = (S.x0 + S.x1) / 2, cy = (S.y0 + S.y1) / 2, wpp = (r.cam.right - r.cam.left) / S.W;
    r.cam.updateMatrixWorld();
    const right = (this.camRight ||= new THREE_V3()).setFromMatrixColumn(r.cam.matrixWorld, 0);
    const mx = (m.x + f.x) / 2, my = (m.y + gy) / 2 + 0.6, mz = (m.z + f.z) / 2, k = -(cx - S.W / 2) * wpp;
    return { x: mx + right.x * k, y: my + right.y * k, z: mz + right.z * k, shift: (cy - S.H / 2) / S.H };
  }

  // ---- the end ----
  finish(how) {
    if (this.over) return;
    this.over = true; this.sel = { mode: 'over' };
    this.r.clearHighlights(); this.r.setCursor(null); this.r.setTurnRing(null); this.r.acting = null;
    this.menuEl.innerHTML = ''; this.infoEl.innerHTML = ''; this.callEl.innerHTML = ''; this.setIntent(null, '');
    clearTimeout(this.dirT);
    const st = this.st, lines = [];
    const heroes = this.units.filter((u) => u.hero);
    const where = this.w.inTown(this.origin.x, this.origin.z, 6) ? 'at the edge of the Hollow' : 'in ' + this.w.regionAt(this.origin.x, this.origin.z).name;
    const names = (list) => { const m = new Map(); for (const u of list) m.set(u.zdef.name, (m.get(u.zdef.name) || 0) + 1); return [...m].map(([k, n]) => (n > 1 ? `${n} ${ZOMBIES.find((z) => z.name === k)?.plural || k}` : /^The |,/.test(k) ? k : `a ${k}`)).join(', '); };
    const mvp = [...heroes].sort((a, b) => (b.tally.dealt + b.tally.healed) - (a.tally.dealt + a.tally.healed))[0];
    const fell = heroes.filter((u) => !u.alive), closest = [...heroes].filter((u) => u.alive).sort((a, b) => a.tally.low - b.tally.low)[0];
    st.stats.fights++;
    this.report = { how, kind: this.goal.kind, lords: this.slain.filter((u) => u.lord).map((u) => u.zdef.id), rivals: this.slain.filter((u) => u.rival).map((u) => u.id), where };
    for (const u of heroes) { u.hero.hp = u.alive ? u.hp : 0; if (!u.rage) u.hero.mp = u.mp; }
    let sub, hold = 0;
    if (how === 'win' || how === 'apart') {
      if (how === 'win') {
        sfx.win(); music.stinger('triumph'); sub = `Won · ${this.slain.length} put down`;
        this.r.fx.stop(0.18); this.r.fx.flash('#fff3d0', 0.45); this.show.end();
        this.show.splash('Victory', `${this.slain.length} put down`, 'win'); hold = 1300;
        // (not all on one beat: four bows in unison look drilled)
        heroes.filter((u) => u.alive).forEach((u, i) => {
          setRest(u.model, canPlay(u.model, 'easy') ? 'easy' : 'idle');     // at ease, the gear still in hand
          const go = () => { setAnim(u.model, 'cheer'); this.show.cheer(u); };
          if (i) setTimeout(go, 100 + Math.random() * 300); else go();
        });
      } else {
        // a stalemate (see stalemate): what was put down still counts, and nobody is stood back up for free
        sfx.sheath(); this.show.end(); sub = 'No way across';
        lines.push('Neither side could get at the other. You leave them standing where they are. They were not going anywhere.');
      }
      let gold = 0, relics = 0, dust = 0, gems = 0; const got = [];
      // what the orders say is not worth carrying (doctrine.js LOOTS) is broken down for dust where it lies; so is
      // anything there is no room for
      const keep = ordersOf(st).loot || 0, purse = 1 + (heroes[0]?.s.goldPct || 0) / 100;
      for (const f of this.slain) {
        if (f.calledBy) continue;                           // (what the dead called up mid-fight leaves nothing)
        const big = f.zdef.lord || f.zdef.boss, luck = big ? 2 : f.elite ? 1 : 0;
        const loot = rollLoot(f.lvl, Math.random, { luck, sure: big || (f.elite && Math.random() < 0.5), gold: (big ? 4 : f.elite ? 1 : 0) }); gold += Math.round(loot.gold * purse);
        if (big) relics += 8 + Math.floor(f.lvl / 10); else if (f.elite) relics += 1 + (f.elite.length > 1 ? 1 : 0) + (Math.random() < f.lvl / 200 ? 1 : 0);
        for (const it of loot.items) {
          if (it.rarity >= keep && addToBag(st, it)) got.push(`<span style="color:${RARITY[it.rarity].color}">${esc(itemName(it))}</span>`);
          else dust += dustFor(it);
        }
        for (const gm of loot.gems) { st.gems[gm] = (st.gems[gm] || 0) + 1; gems++; }
      }
      if (gems) got.push(gems > 1 ? `${gems} gems` : 'a gem');
      st.gold += gold; st.relics = (st.relics || 0) + relics; st.dust = (st.dust || 0) + dust; if (how === 'win') st.stats.won++;
      // experience: each hero's own, by how far the dead were above or below them (data/scale.js gapXp)
      const xpFor = (h, share = 1) => Math.round(this.slain.reduce((a, f) => a + f.s.xp * (f.calledBy ? 0.25 : 1) * gapXp(f.lvl, h.lvl), 0) * share * (1 + (heroStats(h).xpPct || 0) / 100));
      this.xp = heroes[0] ? xpFor(heroes[0].hero) : 0;
      if (this.slain.length) lines.push(`${heroes[0]?.name.split(' ')[0] || 'Your leader'} earns <b>${this.xp}</b> experience, the rest by their level. You find <b>${gold}</b> gold${relics ? ` and <b>${relics}</b> relic${relics > 1 ? 's' : ''}` : ''}.`);
      if (got.length) lines.push('Found: ' + got.join(', '));
      if (dust) lines.push(`Broken down for <b>${dust}</b> dust: what your orders said to leave, or the bag had no room for.`);
      if (how === 'win') {
        lines.push(...enc.spoils(this));
        // who did the work, and how near it came
        const chips = [];
        if (mvp && mvp.tally.dealt + mvp.tally.healed > 0) chips.push(`<span>Did the most: <b style="color:${mvp.color}">${esc(mvp.name.split(' ')[0])}</b> ${mvp.tally.dealt ? mvp.tally.dealt + ' dealt' : ''}${mvp.tally.healed ? ' ' + mvp.tally.healed + ' mended' : ''}</span>`);
        if (closest && closest.tally.low < 0.35) chips.push(`<span>Closest call: <b style="color:${closest.color}">${esc(closest.name.split(' ')[0])}</b> at ${Math.max(1, Math.round(closest.tally.low * closest.maxhp))} life</span>`);
        if (this.combos) chips.push(`<span>Combos: <b>${this.combos}</b></span>`);
        if (chips.length) lines.push(`<span class="mvp">${chips.join('')}</span>`);
        note(st, this.slain.some((u) => u.lord) ? 'lord' : 'fight', `${this.slain.some((u) => u.lord) ? 'Brought down' : 'Put down'} ${names(this.slain) || 'nothing, but held the ground'} ${where}.${fell.length ? ` ${fell.map((u) => u.name.split(' ')[0]).join(' and ')} fell and ${fell.length > 1 ? 'were' : 'was'} carried.` : ''}${mvp ? ` ${mvp.name.split(' ')[0]} did the most of it.` : ''}${closest && closest.tally.low < 0.2 ? ` ${closest.name.split(' ')[0]} finished on ${Math.max(1, Math.round(closest.tally.low * closest.maxhp))} life.` : ''}`);
        if (got.length) note(st, 'find', `Found on them: ${got.map((g) => g.replace(/<[^>]+>/g, '')).join(', ')}.`);
        this.report.close = !!fell.length || (closest && closest.tally.low < 0.2);
      } else note(st, 'fight', `Neither side could get at the other ${where}. Left them standing.`);
      const fire = how === 'win' ? campLevel(st, 'fire') * 0.03 : 0;
      for (const u of heroes) {
        const ups = this.slain.length ? gainXp(u.hero, xpFor(u.hero, u.alive ? 1 : 0.5)) : 0;
        if (ups) { lines.push(`<b style="color:${u.color}">${esc(u.name)}</b> reaches level ${u.hero.lvl}. A point for the tree.`); note(st, 'level', `${u.name} reached level ${u.hero.lvl}.`); sfx.level(); setTimeout(() => this.show.levelUp(u), 700); }
        if (how === 'win' && u.hero.hp <= 0) u.hero.hp = Math.max(1, Math.round(heroStats(u.hero).hp * 0.25));
        else if (fire && !ups) { const S2 = heroStats(u.hero); u.hero.hp = Math.min(S2.hp, Math.round(u.hero.hp + S2.hp * fire)); if (!u.rage) u.hero.mp = Math.min(S2.mp, Math.round(u.hero.mp + S2.mp * fire)); }
      }
      // those waiting at the inn learn a share of it (the camp's ledger raises the share)
      if (this.slain.length) for (const id of st.reserve) { const h = st.heroes[id]; if (h && gainXp(h, xpFor(h, reserveShare(st)))) note(st, 'level', `${h.name}, at the inn, reached level ${h.lvl}.`); }
      const who = how === 'win' && heroes.find((u) => u.alive && HEROES[u.hero.heroId]);
      if (who) { const w = HEROES[who.hero.heroId].win; lines.push(`<i>“${esc(w[Math.floor(Math.random() * w.length)])}”</i> — ${esc(who.name)}`); }
      this.say(how === 'win' ? `<b>The dead lie still.</b> ${this.xp} experience, ${gold} gold${relics ? `, ${relics} relics` : ''}.` : '<b>Nobody can get at anybody.</b> You leave them to it.', 'sys');
    } else if (how === 'lose') {
      sfx.lose(); music.stinger('fell'); sub = 'Lost · you wake at The Last Toll';
      this.show.end();
      const lost = Math.round(st.gold * 0.2); st.gold -= lost; st.stats.lost++;
      // whichever of them did the most of it has a score with the party now (main.js makes it a rival)
      const killer = this.units.filter((u) => u.side === 'foe' && !u.foe.extra && !u.gone).sort((a, b) => (b.alive - a.alive) || b.tally.dealt - a.tally.dealt)[0];
      if (killer) this.report.killer = { id: killer.id, kind: killer.zdef.id, lvl: killer.lvl, x: killer.foe.hx ?? killer.x, z: killer.foe.hz ?? killer.z, rival: killer.rival, lord: !!killer.lord };
      note(st, 'loss', `Lost to ${names(this.units.filter((u) => u.side === 'foe' && u.alive)) || 'the dead'} ${where}. Carried back to The Last Toll, ${lost} gold the lighter.`);
      lines.push(`Somebody carried you back to the Hollow. It cost you <b>${lost}</b> gold and most of your pride.`);
    } else { sfx.sheath(); this.show.end(); note(st, 'fight', `Ran from a fight ${where}.`); sub = 'You run'; lines.push('You get clear. They are still standing where you left them.'); }
    // a small window with what happened, not a title card
    this.resultEl.innerHTML = `<h3>${esc(sub)}</h3>${lines.map((l) => `<p>${l}</p>`).join('')}`;
    const b = el('button', 'btn', 'Continue');
    const done = this.done = () => { if (this.closed) return; this.closed = true; this.close(how); };
    b.onclick = done; this.resultEl.append(b);
    setTimeout(() => this.resultEl.classList.add('show'), hold);
    if (st.auto) setTimeout(done, 2200 + hold);
  }
  // Unless they were carried off it, the party puts its gear away and walks back to the line as it stood when the dead
  // saw them (this.home), and the walk goes on from there.
  async close(how) {
    this.r.shift = 0; this.camAt = null;
    this.show.clear(); field.clear(this);
    for (const u of this.units) if (u.model.userData.wyrmBase) u.model.scale.setScalar(u.model.userData.wyrmBase);
    const hs = this.units.filter((u) => u.hero);
    for (const u of this.units) if (u.side === 'party' && !u.hero) { sleep(u.model); this.r.units.remove(u.model); }   // (what was called up, and a ward)
    enc.cleanup(this);
    this.chron.remove();
    this.hud.remove();
    if (how !== 'lose') await this.walkBack(hs);
    for (const u of hs) { sleep(u.model); this.r.units.remove(u.model); }
    const standing = this.units.filter((u) => u.side === 'foe' && u.alive && u.foe).map((u) => u.id);
    this.g.endBattle(how, this.origin, this.slain.map((f) => f.id), { ...this.report, standing }, how === 'lose' ? null : this.home);
  }
  async walkBack(hs) {
    const down = hs.filter((u) => !u.alive);
    for (const u of hs) { setRest(u.model, 'idle'); stowGear(u.model, true); if (u.alive) setAnim(u.model, 'idle'); }   // (done cheering)
    sfx.sheath();
    if (down.length) { for (const u of down) setAnim(u.model, 'revive'); await this.clipWait(1100); }   // (the fallen are got up first)
    this.active = hs[0];                                  // (the camera keeps to the leader)
    const ways = hs.map((u) => { const h = this.home.get(u.hero); return h ? this.wayTo(u, h) : []; });
    const far = ways.reduce((m, w, i) => (w.length > ways[m].length ? i : m), 0);
    await Promise.all(hs.map((u, i) => this.stroll(u, ways[i], i === far).then(() => { const h = this.home.get(u.hero); if (h) u.model.rotation.y = h.rot; })));
  }

  // ---- HUD ----
  buildHud() {
    this.hud = el('div', 'bt-hud');
    this.orderEl = el('div', 'bt-order'); this.menuEl = el('div', 'bt-menu'); this.infoEl = el('div', 'bt-info');
    this.bars = el('div', 'bt-bars'); this.floats = el('div', 'bt-floats'); this.resultEl = el('div', 'bt-result panel');
    this.hud.append(this.bars, this.floats, this.orderEl);
    this.chron = new CombatLog(this.hud);
    this.intentEl = el('div', 'bt-intent'); this.goalEl = el('div', 'bt-goal'); this.callEl = el('div', 'bt-call');
    this.hud.append(this.intentEl, this.goalEl, this.infoEl, this.menuEl, this.callEl, this.resultEl);
    document.getElementById('ui').append(this.hud);
    for (const u of this.units) this.addBar(u);
    this.show = new Show(this);
  }
  // The numbers, skill names and bands over the field are CSS animations timed for 2x: at 1x they play at half.
  paceWords() {
    const rate = this.g.pace;
    if (rate === 1 && this.wordPace === 1) return;
    this.wordPace = rate;
    for (const e of [this.floats, ...this.hud.querySelectorAll(':scope > .sk-ban, :scope > .cutin, :scope > .splash')])
      for (const a of e.getAnimations?.({ subtree: true }) || []) if (a.playbackRate !== rate) a.playbackRate = rate;
  }
  addBar(u) { u.bar = el('div', 'ubar ' + u.side, '<i></i><b></b><div class="upips"></div>'); this.bars.append(u.bar); }
  // The row of signs under a bar, redrawn when what they are under changes; and whether the party could set off a
  // combo on them now (a status a combo needs, and a hero with a blow that meets it): their outline takes its colour.
  drawPips(u) {
    const sig = u.st.map((s) => s.id + s.turns).join() + (u.bulwark ? '!' : '');
    if (sig === u.pipSig) return;
    u.pipSig = sig;
    u.bar.children[2].innerHTML = pipRow(u);
    let primed = null;
    if (u.side === 'foe' && u.st.length) {
      const blows = this.units.filter((o) => o.alive && o.hero).flatMap((o) => [o.basic, ...o.skills].filter((k) => k && (k.kind === 'phys' || k.kind === 'magic')));
      const c = COMBOS.find((q) => u.st.some((s) => s.id === q.need) && blows.some((k) => q.when(k)));
      primed = c ? c.color : null; u.model.userData.primedEl = c ? { icebreak: 'cold', shatter: 'cold', flashfire: 'fire', rebuke: 'holy', conduct: 'storm', overload: 'arcane', dread: 'shadow', ambush: 'ash' }[c.id] || 'gold' : null;
    }
    u.model.userData.primed = primed;
    u.bar.classList.toggle('primed', !!primed); if (primed) u.bar.style.setProperty('--pc', primed);
  }
  // A card for whoever is tapped (or under the pointer) while auto-play has the fight: what they are under and for how
  // long, and what they mean to do next (the AI's own plan, worked out once a turn).
  showCard(o) {
    if (!o || !o.alive) { this.cardEl?.classList.add('hide'); this.cardFor = null; return; }
    const e = (this.cardEl ||= this.hud.appendChild(el('div', 'bt-card hide')));
    this.cardFor = o;
    let next = '';
    if (o !== this.active) {
      const key = o.id + ':' + this.turns;
      if (o.cardKey !== key) {
        o.cardKey = key;
        const mv = o.moved, ac = o.acted;
        o.moved = o.acted = false;
        try { const p = this.plan(o); o.cardNext = intent(this, o, p); o.cardSk = p.sk; } catch { o.cardNext = ''; o.cardSk = null; } finally { o.moved = mv; o.acted = ac; }
      }
      next = o.cardNext;
    } else next = this.intentEl.textContent.split(' · ').slice(1).join(' · ');
    if (o.wind) next = `winding up ${o.kit?.big?.name || 'a great blow'}: off the marked ground`;
    const sts = [...o.st].sort((a, b) => (STATUS[b.id]?.bad ? 1 : 0) - (STATUS[a.id]?.bad ? 1 : 0)).map((s) => `<li class="${STATUS[s.id]?.bad ? 'bad' : 'good'}">${statusSvg(s.id)}<span>${esc(STATUS[s.id]?.name || s.id)}</span><b>${s.turns < 50 ? s.turns + (s.turns === 1 ? ' turn' : ' turns') : ''}</b></li>`).join('');
    const sk = o.cardSk && !o.wind ? `<img src="${skillArt(o.cardSk)}" alt="" draggable="false">` : '';
    e.innerHTML = `<h4 style="color:${o.color}">${esc(o.name)}<small>Lv ${o.lvl}</small></h4><div class="life"><i style="width:${(100 * o.hp / o.maxhp).toFixed(1)}%"></i><span>${o.hp} / ${o.maxhp}</span></div>`
      + (o.bulwark ? '<p class="court">Warded by its court: little gets through while they stand.</p>' : '')
      + (sts ? `<ul>${sts}</ul>` : '<p class="none">Nothing on them.</p>')
      + (next ? `<p class="next">${sk}<span><em>Next</em> ${esc(next)}</span></p>` : '');
    e.classList.remove('hide');
  }
  drawOrder() {
    this.orderEl.innerHTML = '';
    // (a hero by their first name; one of the dead by its kind, its last word: not "The" nor an elite's word)
    const tag = (u) => (u.hero ? u.name.split(' ')[0] : (u.zdef?.name || u.name).replace(/^The /, '').split(' ').pop());
    this.order().forEach((u, i) => this.orderEl.append(el('div', 'ord ' + u.side + (i === 0 ? ' now' : '') + (u.elite?.length ? ' elite' : '') + (u.lord ? ' lord' : ''), `<span style="border-color:${u.color}">${esc(tag(u))}</span>`)));
  }
  pointer(px, py, click) {
    if (this.over) return;
    const t = this.r.pick(px, py, this.tiles);
    if (!t) return;
    if (!this.hover || this.hover.x !== t.x || this.hover.z !== t.z) { this.hover = t; this.cursor = { x: t.x, z: t.z }; this.preview(t.x, t.z); }
    // under auto-play (or between the player's turns) a tap, or the pointer resting on someone, opens their card
    if (this.st.auto || this.sel.mode === 'wait' || !this.sel.mode) {
      const o = this.unitAt(t.x, t.z);
      if (o) { if (click || this.cardFor !== o) this.showCard(o); } else if (click || this.cardFor) this.showCard(null);
      if (this.st.auto) return;
    }
    if (click) this.tile(t.x, t.z);
  }
  dir(d) {
    if (this.over || !this.cursor) return;
    const [dx, dz] = DPAD[this.st.dpad][d];
    const x = clamp(this.cursor.x + dx, this.b.x0, this.b.x1), z = clamp(this.cursor.z + dz, this.b.z0, this.b.z1);
    this.cursor = { x, z }; this.preview(x, z);
    const o = this.unitAt(x, z); if (o && this.sel.mode !== 'target') this.inspect(o);
  }
  confirm() { if (this.cursor) this.tile(this.cursor.x, this.cursor.z); }

  // dt is the fight's clock (slowed at 1x); cam is the frame's own, so the camera keeps up with the player's cursor
  update(dt, cam = dt) {
    this.show.tick(dt); field.tick(this, dt);
    this.paceWords();
    for (const u of this.units) {
      animate(u.model, dt);
      // the wyrm: a quarter as big again while it lasts
      if (u.alive) {
        const m = u.model, ud = m.userData;
        if (this.has(u, 'wyrm') && !ud.wyrmBase) ud.wyrmBase = m.scale.x;
        if (ud.wyrmBase) {
          const want = ud.wyrmBase * (this.has(u, 'wyrm') ? 1.25 : 1);
          m.scale.setScalar(m.scale.x + (want - m.scale.x) * Math.min(1, dt * 6));
          if (!this.has(u, 'wyrm') && Math.abs(m.scale.x - want) < 0.002) { m.scale.setScalar(want); ud.wyrmBase = 0; }
        }
      }
      if (!u.bar) continue;
      // (each bar's styles written only when they change: a style written every frame has the page work out its
      // layout again every frame, for a dozen bars that have not moved)
      const bs = (u.barSt ||= {});
      if (!u.alive) { if (bs.d !== 'none') u.bar.style.display = bs.d = 'none'; continue; }
      const p = this.r.project(u.model.position.x, u.model.position.y + (u.model.userData.height || 1.5) + 0.12, u.model.position.z);
      if (bs.d !== '') u.bar.style.display = bs.d = '';
      const tr = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`, hw = (100 * u.hp / u.maxhp).toFixed(1) + '%', mw = u.maxmp ? (100 * u.mp / u.maxmp).toFixed(1) + '%' : '0';
      if (bs.tr !== tr) u.bar.style.transform = bs.tr = tr;
      if (bs.hw !== hw) u.bar.children[0].style.width = bs.hw = hw;
      if (bs.mw !== mw) u.bar.children[1].style.width = bs.mw = mw;
      this.drawPips(u);
    }
    if (this.cardFor && (this.cardT = (this.cardT || 0) + cam) > 0.4) { this.cardT = 0; this.showCard(this.cardFor.alive ? this.cardFor : null); }
    // how each of them stands while waiting: reeling if stunned, bent double if nearly done for, braced if guarding
    if (!this.over) for (const u of this.units) if (u.alive) setRest(u.model, this.has(u, 'stun') || this.has(u, 'freeze') || this.has(u, 'stasis') ? 'stunned' : u.hp < u.maxhp * 0.3 ? 'wounded' : this.has(u, 'guard') ? 'guard' : canPlay(u.model, 'ready') ? 'ready' : 'idle');
    const a = this.active, mode = this.sel.mode;
    const framed = !this.camAt && this.frame?.a.alive && mode !== 'over' && mode !== 'menu' && mode !== 'target' && mode !== 'move' ? this.framing() : null;
    if (!framed && this.framedZoom) { this.framedZoom = false; if (!this.camAt) this.r.fx.zoom(1, 3); }
    if (framed) this.framedZoom = true;
    const focus = framed || (this.camAt ? this.camAt : (mode === 'target' || mode === 'move' || mode === 'place' || mode === 'menu') && this.cursor ? { x: this.cursor.x, y: this.w.y(this.cursor.x, this.cursor.z), z: this.cursor.z } : a ? a.model.position : this.origin);
    this.r.follow(focus.x, focus.y || 0, focus.z, cam * (this.camAt ? 1.4 : framed ? 0.8 : 0.6));
    // whoever is moving or swinging sits a quarter of the screen down, under their skill's name (framed: where the
    // safe rect's middle is)
    const low = framed ? framed.shift : !this.camAt && focus === a?.model.position && mode !== 'over' ? 0.25 : 0;
    this.r.shift += (low - this.r.shift) * (1 - Math.exp(-cam * 4));
    const ban = this.show.ban;
    if (ban?.b.isConnected) {
      const m = ban.u.model, p = this.r.project(m.position.x, m.position.y + (m.userData.height || 1.5) + 0.12, m.position.z);
      // (over their head, but never up over the turn strip: it hangs from just under it when they stand high)
      const now = performance.now();
      if (!this.stripT || now - this.stripT > 500) { this.stripT = now; this.stripB = this.hud.querySelector(':scope > .bt-order')?.getBoundingClientRect().bottom || 0; ban.h = ban.b.offsetHeight || 34; }
      ban.b.style.left = p.x + 'px'; ban.b.style.top = Math.max(p.y, this.stripB + (ban.h || 34) + 16) + 'px';
    }
    if (this.cursor && mode !== 'wait' && mode !== 'over' && mode !== 'enter') this.r.setCursor(this.cursor.x, this.cursor.z); else this.r.setCursor(null);
    if (a && a.alive && mode !== 'place' && mode !== 'over') this.r.setTurnRing(Math.round(a.model.position.x), Math.round(a.model.position.z));
    this.r.updateFade(this.units.filter((u) => u.alive).map((u) => ({ x: u.model.position.x, z: u.model.position.z, y: u.model.position.y })), this.b);
  }
}
