// Walking the world: the leader moves a tile at a time, the rest of the party follows in a chain,
// each copying what the one ahead did a step ago, jumps included. Townsfolk stand about; the dead watch.
import { TOWN, N, T, REGIONS, recruitSpots, zoneSpot } from '../world/map.js';
import { DPAD } from '../core/input.js';
import { makePerson, makeZombie, withOverride, hasModel, wake, sleep, shadowDisc, label, setAnim, animate } from '../gfx/models.js';
import { setGear } from '../gfx/gear.js';
import { setDye } from '../gfx/dye.js';
import { setSide } from '../gfx/outline.js';
import { lookFor, shieldFor, foeGear } from '../data/gear.js';
import { CLASSES } from '../data/classes.js';
import { FOLK, HEROES, LISANDRA_CHAT } from '../data/cast.js';
import { ZOMBIES, KIND, zombieStats } from '../data/enemies.js';
import { kindOf } from '../world/zones.js';
import { heroStats, heroSkills, basicAttack, partyHeroes } from './party.js';
import { threat } from './tactics.js';
import { sfx } from '../core/audio.js';
import { pick } from '../core/util.js';

const WALK = 0.15, HOP = 0.3;
const key = (x, z) => z * N + x;

// Which body a foe wears: a kind may have more than one look, zombie_<id>, zombie_<id>_2, _3 (tools/bm/foes.py), handed
// out by `n` so a pack doesn't come all alike.
export function foeKey(z, n = 0) {
  const k = 'zombie_' + z.id;
  let c = 1;
  while (hasModel(`${k}_${c + 1}`)) c++;
  const i = Math.abs(n) % c;
  return i ? `${k}_${i + 1}` : k;
}

/** What a tile is underfoot, for its footsteps: the roads, the square's flags, bare rock and the
 * crypt's floor ring as stone; the rest is earth, needles and moss. */
export function ground(w, x, z) {
  const t = w.inMap(x, z) ? w.type[w.I(x, z)] : T.DIRT;
  return t === T.ROAD || t === T.FLAGS || t === T.ROCK || t === T.CRYPT || t === T.DAIS || t === T.FLOOR || t === T.FLOOR2 || t === T.CAVE || t === T.GLOW ? 'stone' : 'dirt';
}
/** Whether someone clinks as they walk (mail or plate on). */
export const clinks = (h) => h?.equip?.armor?.kind === 'plate';

// Which body a hero wears: <class>_<g>_t<tier> for the armour on (1 Rusted .. 5 Mithril), the highest tier there is a
// model for at or under it; else the class's own model; else the lowest tier there is (tools/bm/heroes.py).
export function bodyKey(h) {
  const d = h.heroId && HEROES[h.heroId];
  if (d?.model) return d.model;
  const base = `${h.cls}_${h.g}`, worn = (h.equip?.armor?.tier ?? 0) + 1;
  for (let t = worn; t >= 1; t--) if (hasModel(`${base}_t${t}`)) return `${base}_t${t}`;
  if (hasModel(base)) return base;
  for (let t = worn + 1; t <= 5; t++) if (hasModel(`${base}_t${t}`)) return `${base}_t${t}`;
  return base;
}
// What a hero carries: the weapon's own look, and the shield their class bears at their armour's tier (a knife fighter's
// off hand has the knife's twin).
export function outfit(h) {
  if (CLASSES[h.cls]?.hidden) return null;                // Lisandra carries her lantern, nothing else
  const seed = [...(h.name || h.cls)].reduce((a, c) => a + c.charCodeAt(0), 0);
  const main = lookFor(h.equip?.weapon, h.cls);
  return { main, off: main?.hold === 'dagger' ? { ...main, left: true } : shieldFor(h.cls, h.equip?.armor?.tier || 0, seed) };
}
// a new body, or new gear in the hands, or new colours on the body (armour and helm: gfx/dye.js), when any of these change
const outfitSig = (h) => `${bodyKey(h)}|${h.equip?.weapon?.uid}|${h.equip?.armor?.uid}|${h.equip?.helm?.uid}`;
export const paletteOf = (h) => (h.heroId && HEROES[h.heroId]?.palette) || null;
// stowed: out of a fight, the weapon and shield put away on the back or at the hip (gfx/gear.js)
export function heroModel(h, stowed = false) {
  const m = withOverride(bodyKey(h), () => makePerson({ cls: h.cls, g: h.g }), { cls: h.cls });
  m.userData.stowed = stowed;
  setGear(m, outfit(h));
  setDye(m, h, paletteOf(h));
  m.userData.outfit = outfitSig(h);
  return setSide(m, 'party');
}

export class Explore {
  constructor(g) {
    this.g = g;
    this.actors = []; this.npcs = []; this.foes = [];
    this.npcAt = new Map(); this.foeAt = new Map();
    this.moves = []; this.step = null; this.face = [0, -1];
    this.busy = false; this.grace = 0; this.jumpQueued = false; this.chatT = 50; this.inTown = null;
    this.spawnFoes();
    this.spawnNpcs();
    this.rebuildParty();
  }

  // ---- who is standing where ----
  spawnNpcs() {
    const { world, r, st } = this.g;
    for (const n of this.npcs) { sleep(n.model); r.units.remove(n.model); }
    this.npcs = []; this.npcAt.clear();
    const away = world.inst && world.inst !== 'hollow';
    for (const f of FOLK) {
      if (away ? !this.waitsHere(f) : f.zone) continue;   // the Hollow's folk stay in the Hollow; a zone's own wait in it
      const hero = f.hero && HEROES[f.hero];
      const gone = f.hero && st.heroes[f.hero];
      if (gone && !f.sub) continue;                       // a recruit who has joined is no longer standing about
      const who = gone ? f.sub : f;
      const name = who.name || hero.name, title = who.title || hero.title;
      const look = who.look || { cls: hero.cls, g: hero.g };
      let x, z;
      if (f.zone) {                                       // past the Hollow, by a safe place in the zone (zoneSpot)
        let by; [x, z, by] = this.zoneSpot();
        const zs = st.zones?.[world.zone.id]; if (zs && by && !world.zone.endless) zs.meet = by;    // (the Roster's hint)
      }
      else if (f.land) {                                  // out in a land, by its road (landSpots)
        const reg = REGIONS.findIndex((R) => R.id === f.land), all = FOLK.filter((o) => o.land === f.land);
        [x, z] = this.landSpots(reg, all.length)[all.indexOf(f)] || [world.start.x, world.start.z];
      } else if (typeof f.at === 'string') { const b = world.buildings.find((b) => b.id === f.at); x = b.front.x; z = b.front.z; } else [x, z] = f.at;
      [x, z] = this.nearestFree(x, z);
      // townsfolk wear bm's bodies where the manifest has one for them (folk_<id>, tools/bm/folk.py)
      // (asleep: a body is loaded when the party comes near and freed when it has gone, in update)
      const model = gone || !f.hero ? withOverride(who.model || 'folk_' + (gone ? f.id + '_sub' : f.id), () => makePerson({ ...look, small: f.small }), { asleep: true })
        : withOverride(bodyKey({ heroId: f.hero, cls: hero.cls, g: hero.g }), () => makePerson(look), { asleep: true, cls: hero.cls });
      // a recruit waiting to be asked has the plainest of their class's weapons on them, and their own colours
      if (f.hero && !gone) {
        model.userData.stowed = true;
        setGear(model, outfit({ cls: hero.cls, name, equip: { weapon: { kind: CLASSES[hero.cls].weapon[0], tier: 0 } } }));
        setDye(model, null, hero.palette || null);
      }
      model.position.set(x, world.y(x, z), z);
      model.rotation.y = typeof f.at === 'string' ? 0 : f.land || f.zone ? ((x * 7 + z * 3) % 8) * Math.PI / 4 : Math.PI / 4;
      model.add(shadowDisc());
      const canJoin = f.hero && !gone;
      const tag = label(name, { size: 34, color: f.shop ? '#ffe2a0' : canJoin ? '#9fd6ff' : '#e9dcc4' });
      tag.position.y = (model.userData.height || 1.6) / model.scale.y + 0.45;
      model.add(tag);
      r.units.add(model);
      const npc = { f, id: f.id, name, title, x, z, model, tag, shop: f.shop, hero: canJoin ? f.hero : null, lines: who.lines || [hero?.ask], li: 0 };
      this.npcs.push(npc); this.npcAt.set(key(x, z), npc);
    }
    if (!away) this.spawnWatch();
  }
  // The Frozen Border Fort's garrison, still on what is left of its wall (the story says "There are men on the wall.
  // None of them turns."): a few of the Waste's dead stood on the tallest stretches, facing out, at rest. They are
  // not foes and say nothing (in this.npcs so they wake, sleep and go with the rest, but nowhere one can talk to).
  spawnWatch() {
    const { world, r, st } = this.g, fort = world.places?.find((p) => p.region === 1 && p.w);
    if (!fort || !world.props || KIND.rimewalker == null || st.kills?.warden) return;     // (relieved with him)
    const edge = (p) => p.x === fort.x || p.z === fort.z || p.x === fort.x + fort.w - 1 || p.z === fort.z + fort.d - 1;
    const walls = world.props.filter((p) => p.kind === 'wall' && p.h >= 1.4 && p.x >= fort.x && p.x < fort.x + fort.w && p.z >= fort.z && p.z < fort.z + fort.d && edge(p)).sort((a, b) => b.h - a.h);
    const on = [];
    for (const p of walls) if (on.length < 4 && on.every((o) => Math.abs(o.x - p.x) + Math.abs(o.z - p.z) >= 4)) on.push(p);
    const z = ZOMBIES[KIND.rimewalker];
    on.forEach((p, k) => {
      const model = withOverride(foeKey(z, k + 1), () => makeZombie(z), { asleep: true });
      setGear(model, foeGear(z.id, k + 1));
      model.position.set(p.x, world.y(p.x, p.z) + p.h, p.z);
      model.rotation.y = Math.atan2(p.x - fort.cx, p.z - fort.cz);          // facing out over the wall, every one
      model.add(shadowDisc(0.34 * z.scale));
      setAnim(model, 'idle');
      r.units.add(model);
      this.npcs.push({ id: 'fortwatch' + k, name: '', title: '', x: p.x, z: p.z, model, still: true, lines: [], li: 0 });
    });
  }
  // where the recruits of a land stand (world/map.js recruitSpots), worked out once a world
  landSpots(reg, n) {
    this._spots ||= {};
    return (this._spots[reg + ':' + n] ||= recruitSpots(this.g.world, reg, n));
  }
  // the names over the townsfolk and the waiting are put away in a fight: one standing off the field, at the screen's
  // edge, reads as one of the fight's own, under the HUD's buttons
  tags(on) { for (const n of this.npcs) if (n.tag) n.tag.visible = on; }
  // one who waits past the Hollow (FOLK `zone`, and `depth` down the Long Dark) waits in this world, and where. Down
  // the Long Dark, the shallowest not yet met of those whose floor the party has reached waits on whichever floor it
  // is on: a floor gone past by the waystone is not someone lost for good.
  waitsHere(f) {
    const z = this.g.world.zone, st = this.g.st;
    if (!f.zone || f.zone !== z?.id) return false;
    if (f.depth == null) return true;
    const first = FOLK.filter((o) => o.zone === f.zone && o.depth != null && o.depth <= (z.depth || 0) && !(o.hero && st.heroes[o.hero])).sort((a, b) => a.depth - b.depth)[0];
    return first === f;
  }
  zoneSpot() { const w = this.g.world; return (this._zspot ||= zoneSpot(w) || [w.start.x, w.start.z]).slice(); }
  // (never where one of the party stands; foes: nor where one of the dead does)
  nearestFree(x, z, foes = false) {
    const w = this.g.world;
    for (let rad = 0; rad < 6; rad++) for (let dz = -rad; dz <= rad; dz++) for (let dx = -rad; dx <= rad; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== rad) continue;
      const X = x + dx, Z = z + dz;
      if (!w.walkable(X, Z) || this.npcAt.has(key(X, Z)) || (foes && this.foeAt.has(key(X, Z)))) continue;
      if (!this.actors.some((a) => a.model.visible && a.x === X && a.z === Z)) return [X, Z];
    }
    return [x, z];
  }

  spawnFoes() {
    const { world, r, st } = this.g;
    for (const f of this.foes) { sleep(f.model); r.units.remove(f.model); }
    this.foes = []; this.foeAt.clear();
    // the bolder the dead (st.dread), the stronger those in the pines: a level for every quarter of it
    // (a zone's own dead are known by the zone as well, so the same pack number in two zones is two packs; and the
    // Hollow's dread is the Hollow's)
    const away = world.inst && world.inst !== 'hollow', pre = away ? world.inst + ':' : '';
    const bold = away ? 0 : Math.floor((st.dread || 0) / 25);
    // (a zone's pack put down and back after a night is not the same pack: its rank and file are drawn again from the
    // zone's kinds, and about one in five comes back a level or two up; a lord, a boss or the crypt's own do not change)
    const pool = away ? (world.zone?.foes || []).map(kindOf).filter((k) => ZOMBIES[k]) : [], eliteK = world.zone?.elite ? kindOf(world.zone.elite) : null;
    const roll = (a, b) => { let h = 2166136261; for (const c of `${a}|${b}|${st.day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0); };
    world.packs.forEach((p, pi) => {
      const back = pool.length && !p.lord && !p.boss && !p.crypt && p.members.some((m, mi) => st.slain[`${pre}p${pi}m${mi}`] != null);
      const rise = back && roll(world.inst, pi) % 5 === 0 ? 1 + (roll(pi, world.inst) % 2) : 0;
      p.members.forEach((m, mi) => {
        const id = `${pre}p${pi}m${mi}`;
        if (st.slain[id] != null && st.day <= st.slain[id]) return;
        const elite = m.kind === eliteK;
        const kind = back && !elite ? pool[roll(id, 'k') % pool.length] : m.kind;
        this.addFoe(id, kind, m.level + rise + (p.lord || p.crypt ? 0 : bold), m.x, m.z, pi * 3 + mi, kind === m.kind ? m : { ...m, kind });
      });
    });
  }
  // One of the dead, standing in the world. One with a score to settle (st.rivals) has its name over its head and
  // the level it has earned.
  addFoe(id, kind, level, x, zz, n = 0, m = null) {
    const { world, r, st } = this.g, rival = st.rivals?.[id];
    // a zone's boss is its kind with a name of its own, and is not coming back (Battle keeps `boss` down for good)
    const z = m?.boss ? { ...ZOMBIES[kind], boss: true, ambush: false, name: m.name || ZOMBIES[kind].name, zone: world.zone?.id || null } : ZOMBIES[kind];
    const model = withOverride(foeKey(z, n), () => makeZombie(z), { asleep: true });
    setGear(model, foeGear(z.id, n));
    setSide(model, 'foe');
    model.position.set(x, world.y(x, zz), zz);
    model.rotation.y = Math.random() * 6.28;
    // (a boss stands half as tall again as the tallest of its zone's dead, a dragon, the crab or the last king twice;
    // a boss the zone names as a giant is as big as it says)
    if (m?.giant) model.scale.multiplyScalar(m.giant);
    else if (m?.boss) {
      const tall = Math.max(1, ...(world.zone?.foes || []).map((k) => ZOMBIES[KIND[k] ?? k]?.scale || 1));
      const big = /dragon|crab|hydra/.test(z.id) || world.zone?.id === 'seat' ? 2 : 1.5;
      model.scale.multiplyScalar(Math.max(1, Math.min(2.6, tall * big / (z.scale || 1))));
    }
    model.add(shadowDisc(0.34 * z.scale));
    if (z.ambush && !rival) setAnim(model, 'dead');             // lurkers lie in the needles
    if (rival) {
      const tag = label(rival.first, { size: 36, color: '#ff8a76' });
      tag.position.y = (model.userData.height || 1.6) / model.scale.y + 0.5;
      model.add(tag);
      level = Math.max(level, rival.lvl);
    }
    r.units.add(model);
    // (zoneElite: one a zone set by its boss to be an elite, world/gen.js: encounter.js may make it one for sure)
    const foe = { id, kind, z: rival ? { ...z, ambush: false, name: rival.name } : z, level, x, z0: zz, zt: zz, hx: x, hz: zz, model, t: 1 + Math.random() * 4, alive: true, rival: !!rival, zoneElite: !!m?.elite };
    foe.zz = zz;
    this.foes.push(foe); this.foeAt.set(key(x, zz), foe);
    return foe;
  }

  // The party's bodies, each on a tile of its own. keep: the party has only changed (someone joined, left or moved in
  // the line), so whoever was walking stays where they stand and a newcomer falls in from where they were waiting,
  // or at the tail. places: where each stands (hero -> { x, z, rot }: a fight over, they have walked back to the line).
  // Otherwise (a new game, carried somewhere) the line forms up behind the leader.
  rebuildParty(keep = false, places = null) {
    const { r, st, world } = this.g;
    const was = new Map();
    if (places) for (const [hero, at] of places) if (!at.unseen) was.set(hero, at);
    if (keep && !this.step) for (const a of this.actors) if (a.model.visible) was.set(a.hero, { x: a.x, z: a.z, rot: a.model.rotation.y });
    for (const a of this.actors) { sleep(a.model); r.units.remove(a.model); }
    this.actors = []; this.moves = []; this.step = null;
    const p = st.pos || world.start;
    st.pos = { x: p.x, z: p.z };
    const taken = new Set([key(p.x, p.z)]), spots = [];
    const open = (x, z) => this.free(x, z) && !taken.has(key(x, z));
    // a tile beside (x, z) the line can stand on and walk from, the one behind the way it faces first
    const beside = (x, z) => {
      const [fx, fz] = this.face;
      for (const [dx, dz] of [[-fx, -fz], [-fz, fx], [fz, -fx], [fx, fz]]) if ((dx || dz) && open(x + dx, z + dz) && this.way(x + dx, z + dz, x, z) === 'walk') return { x: x + dx, z: z + dz };
      return null;
    };
    st.party.forEach((id, i) => {
      const hero = st.heroes[id], old = was.get(hero);
      let at = null;
      // (a place is only kept, or walked in from, if there is a walk from it to the one ahead: see trail)
      const ahead = this.actors[i - 1];
      if (i === 0) at = { x: p.x, z: p.z };
      else if (old && !taken.has(key(old.x, old.z)) && this.walk(old, ahead)) at = old;
      else {
        // someone who was standing about nearby walks in from there
        const npc = keep && this.npcs.find((n) => n.hero === id);
        if (npc && Math.abs(npc.x - p.x) <= 3 && Math.abs(npc.z - p.z) <= 3 && !taken.has(key(npc.x, npc.z)) && this.walk(npc, ahead)) at = { x: npc.x, z: npc.z, rot: npc.model.rotation.y };
        for (let k = spots.length - 1; k >= 0 && !at; k--) at = beside(spots[k].x, spots[k].z);   // else behind the last in line
      }
      const model = heroModel(hero, true);
      model.add(shadowDisc());
      const t = at || p;
      model.position.set(t.x, world.y(t.x, t.z), t.z);
      model.visible = !!at;                               // (nowhere to stand: on the leader's tile, unseen, till the line moves)
      if (at) { taken.add(key(t.x, t.z)); spots.push(t); }
      if (i === 0) model.rotation.y = old ? old.rot : Math.atan2(this.face[0], this.face[1]);
      else if (at) { const dx = spots[0].x - t.x, dz = spots[0].z - t.z; model.rotation.y = at.rot ?? (dx || dz ? Math.atan2(dx, dz) : Math.atan2(this.face[0], this.face[1])); }
      r.units.add(model);
      this.actors.push({ hero, model, x: t.x, z: t.z });
    });
    this.trail();
  }
  // The trail the line follows, tail first: each takes the next tile of it once the one ahead has gone on (march), so
  // it starts as their places with, between any two not side by side, the walk from the one to the other. a.i is
  // where on it each stands. (Called again when what stands about has changed: Game.partyChanged.)
  trail() {
    this.moves = [];
    let hop = false;
    for (let k = this.actors.length - 1; k >= 0; k--) {
      const a = this.actors[k];
      this.moves.push({ x: a.x, z: a.z, jump: hop }); a.i = this.moves.length - 1;
      const path = (k && this.walk(a, this.actors[k - 1])) || [];
      hop = !!path.length && path[path.length - 1].jump;
      this.moves.push(...path.slice(0, -1));
    }
  }
  // A walk from a to b a tile at a time, as the party goes (each { x, z, jump }: how it is stepped onto), [] if they
  // are the one tile, null if there is none close by.
  walk(a, b, far = 10) {
    const seen = new Set([key(a.x, a.z)]), q = [{ x: a.x, z: a.z, d: 0 }];
    for (let i = 0; i < q.length; i++) {
      const c = q[i];
      if (c.x === b.x && c.z === b.z) { const out = []; for (let t = c; t.from; t = t.from) out.unshift({ x: t.x, z: t.z, jump: t.jump }); return out; }
      if (c.d >= far) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = c.x + dx, Z = c.z + dz, way = !seen.has(key(X, Z)) && this.way(c.x, c.z, X, Z);
        if (!way) continue;
        seen.add(key(X, Z)); q.push({ x: X, z: Z, d: c.d + 1, from: c, jump: way === 'jump' });
      }
    }
    return null;
  }
  // A hero who has changed weapon or armour is dressed again: a new body for a new armour tier, new gear in the hands.
  redress(a) {
    const r = this.g.r, old = a.model, m = heroModel(a.hero, true);
    m.add(shadowDisc());
    m.position.copy(old.position); m.rotation.copy(old.rotation); m.visible = old.visible;
    sleep(old); r.units.remove(old); r.units.add(m); a.model = m;
  }
  get leader() { return this.actors[0]; }
  // Whoever in the party is speaking gestures while they do.
  speak(name, on) {
    for (const a of this.actors) if (a.model.visible && a.hero.name.split(' ')[0] === name.split(' ')[0]) setAnim(a.model, on ? 'talk' : 'idle');
  }

  free(x, z) {
    const w = this.g.world;
    return w.walkable(x, z) && !this.npcAt.has(key(x, z)) && !this.foeAt.has(key(x, z));
  }
  // Can the party go from a to the next tile b? Returns false, 'walk' or 'jump'.
  way(ax, az, bx, bz) {
    if (!this.free(bx, bz)) return false;
    const dh = this.g.world.height(bx, bz) - this.g.world.height(ax, az);
    if (dh >= -1 && dh <= 1) return 'walk';
    if (dh >= -4 && dh <= 2) return 'jump';
    return false;
  }

  // ---- moving ----
  tryMove(dx, dz, jump) {
    const L = this.leader, tx = L.x + dx, tz = L.z + dz;
    this.face = [dx, dz];
    L.model.rotation.y = Math.atan2(dx, dz);
    const way = this.way(L.x, L.z, tx, tz);
    if (way === 'walk' || (way === 'jump' && jump)) return this.startStep(tx, tz, jump || false);
    if (jump) return this.startStep(L.x, L.z, true);     // nowhere to go: hop on the spot
    if (way === 'jump' && !this.hinted) { this.hinted = true; this.g.ui.toast('Too steep to walk. Jump it.'); }
    return false;
  }
  startStep(tx, tz, jump) {
    const w = this.g.world;
    // A hop on the spot is copied by everyone at once; a step is copied one tile later by each in turn.
    const spot = tx === this.leader.x && tz === this.leader.z;
    if (!spot) {
      this.moves.push({ x: tx, z: tz, jump });
      // (kept short, but never shorter than the last in line still has to walk)
      while (this.moves.length > 16 && this.actors[this.actors.length - 1].i > 0) { this.moves.shift(); for (const a of this.actors) a.i--; }
    }
    this.march(spot);
    this.step = { t: 0, dur: jump ? HOP : WALK, hop: jump };
    const L = this.leader, under = ground(w, tx, tz), mail = clinks(L.hero);
    if (jump) sfx.jump(ground(w, L.x, L.z), mail); else sfx.step(under, mail, !!this.g.st.auto);
    return true;
  }
  // Everyone's next step: the next tile of the trail for each, if the one ahead is off it (spot: a hop where they stand).
  march(spot) {
    const w = this.g.world;
    this.actors.forEach((a, k) => {
      const mv = !spot && a.i < (k ? this.actors[k - 1].i - 1 : this.moves.length - 1) ? this.moves[++a.i] : null;
      a.from = { x: a.x, y: w.y(a.x, a.z), z: a.z };
      if (spot) { a.to = a.from; a.hop = a.model.visible; }
      else if (mv) { a.to = { x: mv.x, y: w.y(mv.x, mv.z), z: mv.z }; a.hop = mv.jump; a.model.visible = true; }
      else { a.to = a.from; a.hop = false; }
      const dx = a.to.x - a.x, dz = a.to.z - a.z;
      if (dx || dz) a.model.rotation.y = Math.atan2(dx, dz);
      if (a.hop) setAnim(a.model, 'jump'); else if (dx || dz) setAnim(a.model, 'walk');
    });
  }
  // Whoever is behind their place in the line (a newcomer walking in, the line after a change) comes up a tile
  // while the leader stands.
  closeUp() {
    if (!this.actors.some((a, k) => k && a.i < this.actors[k - 1].i - 1)) return false;
    this.march(false);
    this.step = { t: 0, dur: WALK, hop: false, behind: true };
    return true;
  }
  hopInPlace() { if (!this.step && !this.busy) this.startStep(this.leader.x, this.leader.z, true); }

  update(dt) {
    const g = this.g, st = g.st;
    for (const a of this.actors) if (a.model.userData.outfit !== outfitSig(a.hero)) this.redress(a);
    for (const a of this.actors) animate(a.model, dt);
    const L = this.leader;
    this.rouse();
    for (const n of this.npcs) if (Math.abs(n.x - L.x) < 22 && Math.abs(n.z - L.z) < 22) animate(n.model, dt);
    this.updateFoes(dt);
    if (this.grace > 0) this.grace -= dt;

    if (this.step) {
      const s = this.step;
      s.t = Math.min(1, s.t + dt / s.dur);
      for (const a of this.actors) {
        const t = s.t, hop = a.hop ? Math.sin(Math.PI * t) * 0.75 : 0;
        a.model.position.set(a.from.x + (a.to.x - a.from.x) * t, a.from.y + (a.to.y - a.from.y) * t + hop, a.from.z + (a.to.z - a.from.z) * t);
      }
      if (s.t >= 1) {
        for (const a of this.actors) { a.x = a.to.x; a.z = a.to.z; }
        this.step = null;
        if (s.hop) sfx.land(ground(g.world, L.x, L.z), clinks(L.hero));
        if (!s.behind) this.arrive();                     // (the leader has gone nowhere)
      }
    }
    let moved = false;
    if (!this.step && !this.busy && g.mode === 'explore') {
      let d = null, jump = this.jumpQueued;
      const held = g.input.dir();
      if (held) { d = DPAD[st.dpad][held]; g.autoPause(); }
      else if (st.auto) { const a = g.auto.next(); if (a) { d = a.d; jump = jump || a.jump; } }
      this.jumpQueued = false;
      if (d) moved = this.tryMove(d[0], d[1], jump);
      else if (jump) moved = this.startStep(L.x, L.z, true);
    }
    if (!this.step && !this.busy && !moved && !this.closeUp()) for (const a of this.actors) if (a.model.userData.anim?.state === 'walk') setAnim(a.model, 'idle');
    // Lisandra has opinions about the walk
    if (g.mode === 'explore' && st.heroes.lisandra && st.party.includes('lisandra')) {
      this.chatT -= dt;
      if (this.chatT <= 0) { this.chatT = 55 + Math.random() * 40; g.ui.toast(LISANDRA_CHAT[(st.flags.chat = ((st.flags.chat || 0) + 1)) % LISANDRA_CHAT.length], 'Lisandra'); }
    }
    g.r.follow(L.model.position.x, g.world.y(L.x, L.z), L.model.position.z, dt);
    g.r.updateFade(this.actors.filter((a) => a.model.visible).map((a) => ({ x: a.model.position.x, z: a.model.position.z, y: a.model.position.y })));
  }

  arrive() {
    const g = this.g, L = this.leader, w = g.world;
    g.st.pos = { x: L.x, z: L.z };
    const town = w.inTown(L.x, L.z);
    const land = w.regionAt(L.x, L.z);
    if (g.travel.arrive(L)) return;                       // through an exit, or onto a pad that carries the party off
    if (this.inTown !== null && town !== this.inTown) g.ui.banner(town ? 'Herrington Hollow' : land.name, town ? 'Forty roofs, one well' : land.sub);
    else if (this.land && land !== this.land && !town) { g.ui.banner(land.name, land.sub); setTimeout(() => g.banter.say(land.id, { force: true }), 1600); }
    this.inTown = town; this.land = land;
    this.updatePrompt();
    this.look();
  }

  // ---- talking to things ----
  thingAt(x, z) {
    const w = this.g.world, n = this.npcAt.get(key(x, z));
    if (n) return { kind: 'npc', npc: n, text: `Talk to ${n.name}` };
    if (x === w.board.x && z === w.board.z) return { kind: 'board', text: 'Read the bounty board' };
    if (x === w.well.x && z === w.well.z) return { kind: 'well', text: 'Look down the well' };
    const c = w.chests.find((c) => c.x === x && c.z === z);
    if (c && !this.g.st.opened[c.id]) return { kind: 'chest', chest: c, text: 'Open the chest' };
    if (w.waystone && x === w.waystone.x && z === w.waystone.z) return { kind: 'waystone', text: 'Touch the waystone' };
    return null;
  }
  nearThing() {
    const L = this.leader;
    const front = this.thingAt(L.x + this.face[0], L.z + this.face[1]);
    if (front) return front;
    for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const t = this.thingAt(L.x + dx, L.z + dz); if (t) return t; }
    return null;
  }
  // Only those near enough to be seen have their bodies: the rest of the world's sleep (gfx/models.js) till the party
  // comes their way, and go back to sleep a little farther off than they woke. The reach grows as the view is drawn out.
  rouse() {
    const L = this.leader, near = 9 + this.g.r.zoom, far = near + 6;
    const one = (model, x, z) => { const d = Math.max(Math.abs(x - L.x), Math.abs(z - L.z)); if (d <= near) wake(model); else if (d > far) sleep(model); };
    for (const n of this.npcs) one(n.model, n.x, n.z);
    for (const f of this.foes) one(f.model, f.x, f.zz);
  }
  updatePrompt() { const t = this.nearThing(); this.g.ui.setPrompt(t ? t.text : null); }
  interact() {
    if (this.step || this.busy || this.g.mode !== 'explore') return;
    const t = this.nearThing();
    if (!t) return;
    if (t.kind === 'npc') { const n = t.npc, L = this.leader; n.model.rotation.y = Math.atan2(L.x - n.x, L.z - n.z); }
    this.g.interact(t);
  }

  // ---- the dead ----
  updateFoes(dt) {
    const g = this.g, L = this.leader, w = g.world;
    for (const f of this.foes) {
      if (Math.abs(f.x - L.x) > 24 || Math.abs(f.zz - L.z) > 24) continue;
      animate(f.model, dt);
      if (f.tw) {
        f.tw.t = Math.min(1, f.tw.t + dt / 0.6);
        const t = f.tw.t;
        f.model.position.set(f.tw.x0 + (f.x - f.tw.x0) * t, w.y(f.x, f.zz), f.tw.z0 + (f.zz - f.tw.z0) * t);
        if (t >= 1) { f.tw = null; setAnim(f.model, 'idle'); if (g.mode === 'explore') this.look(); }
        continue;
      }
      if (g.mode !== 'explore' || this.busy || f.z.ambush) continue;
      f.t -= dt;
      if (f.t > 0) continue;
      f.t = 1.5 + Math.random() * 4;
      const [dx, dz] = pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const nx = f.x + dx, nz = f.zz + dz;
      if (Math.abs(nx - f.hx) > 3 || Math.abs(nz - f.hz) > 3 || !this.free(nx, nz) || w.height(nx, nz) !== w.height(f.x, f.zz)) continue;
      if (this.actors.some((a) => a.x === nx && a.z === nz)) continue;
      this.foeAt.delete(key(f.x, f.zz));
      f.tw = { t: 0, x0: f.x, z0: f.zz };
      f.x = nx; f.zz = nz;
      this.foeAt.set(key(nx, nz), f);
      f.model.rotation.y = Math.atan2(dx, dz);
      setAnim(f.model, 'walk');
    }
  }
  // Does anything dead see the leader?
  look() {
    if (this.busy || this.grace > 0 || this.g.mode !== 'explore') return;
    const L = this.leader;
    if (this.g.world.inTown(L.x, L.z)) return;           // nothing from the woods follows you into town
    for (const f of this.foes) {
      const d = Math.hypot(f.x - L.x, f.zz - L.z);
      if (d <= f.z.sight && this.sees(f, L)) { this.alert(f); return; }
    }
  }
  // nothing sees through a wall (the zones that have them: world.wall)
  sees(f, L) {
    const w = this.g.world;
    if (!w.wall) return true;
    const ax = f.x, az = f.zz ?? f.z, bx = L.x, bz = L.zz ?? L.z, n = Math.max(Math.abs(bx - ax), Math.abs(bz - az));
    for (let i = 1; i < n; i++) if (w.wall[w.I(Math.round(ax + (bx - ax) * i / n), Math.round(az + (bz - az) * i / n))]) return false;
    return true;
  }
  alert(f) {
    const g = this.g, L = this.leader;
    this.busy = true; g.mode = 'alert';
    g.ui.setPrompt(null);
    for (const a of this.actors) setAnim(a.model, 'idle');
    f.model.rotation.y = Math.atan2(L.x - f.x, L.z - f.zz);
    setAnim(f.model, 'idle');
    const bang = label('!', { size: 90, color: '#ff3a2a', bg: null, scale: 2.2 });
    bang.position.y = 2.1;
    f.model.add(bang);
    sfx.alert(g.world.inTown(L.x, L.z, 16));
    const near = this.foes.filter((o) => o === f || ((Math.hypot(o.x - f.x, o.zz - f.zz) <= 7.5 || Math.hypot(o.x - L.x, o.zz - L.z) <= 6.5) && (this.sees(o, f) || this.sees(o, L))));
    // how it looks, before a blow is struck: the dead's weight against the party's
    const T = threat(partyHeroes(g.st).map((h) => { const s = heroStats(h); return { s, hp: Math.min(s.hp, h.hp ?? s.hp), skills: heroSkills(h), basic: basicAttack(h) }; }),
      near.map((o) => { const s = zombieStats(o.kind, o.level); return { s, hp: s.hp, lord: !!o.z.lord, boss: !!o.z.boss, skills: o.z.skills.filter((sk) => !sk.lvl || o.level >= sk.lvl) }; }));
    const rival = near.find((o) => o.rival);
    g.ui.banner(rival ? rival.z.name : 'Seen!', `${near.length > 1 ? near.length + ' of the dead' : f.z.name + ' · level ' + f.level} · it looks ${T.word.toLowerCase()}`, true);
    if (rival) g.banter.say('rival', { t: rival.z.name.split(',')[0], force: true });
    if (g.st.auto && T.i >= 3) g.ui.chat.line('auto', '', `Taking a fight that looks ${T.word.toLowerCase()}. (Orders: how bold.)`);
    setTimeout(() => {
      f.model.remove(bang);
      for (const o of near) setAnim(o.model, 'idle');
      g.startBattle(near, f);
    }, 1100);
  }

  // After a fight: clear away the fallen, stand the party back up in a chain (where they walked back to: places).
  resume(pos, slainIds, graceSecs = 2, places = null) {
    const { r } = this.g;
    this.foes = this.foes.filter((f) => {
      if (!slainIds.includes(f.id)) { f.model.visible = true; f.model.position.set(f.x, this.g.world.y(f.x, f.zz), f.zz); return true; }
      sleep(f.model); r.units.remove(f.model); this.foeAt.delete(key(f.x, f.zz)); return false;
    });
    this.g.st.pos = { x: pos.x, z: pos.z };
    this.rebuildParty(false, places);
    this.busy = false; this.grace = graceSecs;
    this.g.travel.after(slainIds);
    this.inTown = this.g.world.inTown(pos.x, pos.z);
    this.updatePrompt();
  }
  teleport(x, z) { this.g.st.pos = { x, z }; this.rebuildParty(); this.inTown = this.g.world.inTown(x, z); this.g.r.follow(x, this.g.world.y(x, z), z, 0, true); this.updatePrompt(); }
}

export { TOWN };
