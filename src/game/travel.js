// Going from one zone of the world to the next: through an exit (a road's end, a cave mouth, a stair, a gate, a
// door), or from one waystone to another the party has found. The old zone's meshes and bodies are let go, the new
// one's put up (world/build.js makes it, Renderer.setWorld shows it), the party stands at the matching way in.
//
// What is kept (st, defaults in party.js migrate): st.zone, the zone the party is in ('karnhold', 'longdark@12');
// st.zones[id] = { seen, boss, way, depth }: been there, its boss is down (for good), its waystone is found, and for
// the Long Dark the deepest floor reached. Chests and the dead are in st.opened and st.slain as ever, under ids that
// carry their zone.
//
// Auto-play's share is errands() below: Auto.goals hands it what it has found and it adds the world's errands.
import { N, REGIONS } from '../world/map.js';
import { ZONES, ZONE, zoneOf, canEnter, whyShut, instFor, settleLevels, enterChain } from '../world/zones.js';
import { buildZone } from '../world/build.js';
import { Explore } from './explore.js';
import { sleep } from '../gfx/models.js';
import { save } from './party.js';
import { note } from './chronicle.js';
import { ordersOf } from './doctrine.js';
import { sfx } from '../core/audio.js';
import { music } from '../core/music.js';

const levels = (z) => `Levels ${z.level[0]} to ${z.level[1]}`;

export class Travel {
  constructor(g) { this.g = g; this.busy = false; this.saidT = 0; this.veil = null; this.bossId = null; }
  get away() { return (this.g.world.inst || 'hollow') !== 'hollow'; }
  zs(id) { const st = this.g.st; st.zones ||= {}; return (st.zones[id] ||= {}); }
  /** The sound bed of where the party is, if a zone has one of its own (core/ambience.js BEDS). */
  bed() { return this.away ? this.g.world.look?.bed || 'deep' : null; }

  // A game begun or taken up again: the zone it was put down in.
  begin(st) {
    st.zone ||= 'hollow'; st.zones ||= {};
    this.zs('hollow').seen = true; this.zs('hollow').way = true;
    settleLevels(st);                                       // (the four roads' levels, by the order they were taken)
    try { if (/[?&]open\b/.test(location.search)) st.flags.openAll = true; } catch { /* no address: no flag */ }
    if (st.zone !== (this.g.world.inst || 'hollow')) this.swap(st.zone, { pos: st.pos });
    else { this.g.explore = new Explore(this.g); this.mark(); }
  }

  // ---- the swap itself (at once: go() wraps it in a fade) ----
  // at: { from: the zone come from } to stand at the way in from there, { way: true } at the waystone, { pos } there.
  swap(inst, at = {}) {
    const g = this.g, st = g.st, old = g.explore;
    if (old) for (const list of [old.actors, old.npcs, old.foes]) for (const o of list) { sleep(o.model); g.r.units.remove(o.model); }
    enterChain(st, inst);                                   // (before it is built: its dead take the road's levels)
    const w = buildZone(inst);
    g.world = w; g.r.setWorld(w);
    st.zone = w.inst;
    let pos = at.pos && w.walkable(at.pos.x, at.pos.z) ? at.pos : null, face = null;
    if (!pos && at.way && w.waystone) pos = this.beside(w, w.waystone);
    if (!pos && at.from) { const e = w.exits.find((e) => instFor(e) === at.from) || w.exits.find((e) => e.to === String(at.from).split('@')[0]); if (e) { pos = e.spawn; face = e.face; } }
    pos ||= w.start;
    st.pos = { x: pos.x, z: pos.z };
    const ex = g.explore = new Explore(g);
    if (face) { ex.face = face; ex.leader.model.rotation.y = Math.atan2(face[0], face[1]); }
    g.r.setChests(st.opened);
    const L = ex.leader;
    g.r.follow(L.x, w.y(L.x, L.z), L.z, 0, true);
    ex.inTown = w.inTown(L.x, L.z); ex.grace = 2.5;
    g.inCrypt = g.nearCrypt(L.x, L.z);
    g.auto.reset();
    const first = this.mark();
    ex.updatePrompt(); g.ui.refresh();
    return first;
  }
  // been here; which of the dead here is the zone's boss
  mark() {
    const w = this.g.world, z = w.zone || ZONE.hollow, zs = this.zs(z.id), first = !zs.seen;
    zs.seen = true;
    if (z.depth) zs.depth = Math.max(zs.depth || 1, z.depth);
    this.bossId = null;
    if (this.away) w.packs.forEach((p, pi) => p.members.forEach((m, mi) => { if (m.boss) this.bossId = `${w.inst}:p${pi}m${mi}`; }));
    return first;
  }
  beside(w, p) {
    for (let r = 1; r < 6; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      if (w.walkable(p.x + dx, p.z + dz) && (!w.reach || w.reach[w.I(p.x + dx, p.z + dz)])) return { x: p.x + dx, z: p.z + dz };
    }
    return null;
  }

  // ---- going: the screen goes dark, the world changes behind it, the zone's name comes up ----
  fade(on) {
    if (!this.veil) {
      const v = this.veil = document.createElement('div');
      v.style.cssText = 'position:fixed;inset:0;background:#040304;opacity:0;pointer-events:none;transition:opacity .38s ease;z-index:6';
      document.body.append(v);
    }
    this.veil.style.opacity = on ? '1' : '0';
    return new Promise((res) => setTimeout(res, on ? 400 : 60));
  }
  async go(inst, at = {}) {
    const g = this.g, st = g.st;
    if (this.busy || !st || g.battle) return false;
    this.busy = true;
    if (g.explore) g.explore.busy = true;
    g.ui.setPrompt(null);
    sfx.door?.();
    await this.fade(1);
    let first = false;
    try { first = this.swap(inst, at); } finally { this.busy = false; }
    await g.warmUp(8);                                    // (its shaders and pictures got ready behind the veil)
    const z = g.world.zone;
    g.ui.banner(z.name, z.sub);
    // the first step into a new act: a piece of its song (core/music.js ACTS)
    if (first && this.away && !ZONES.some((o) => o.id !== z.id && (o.act || 1) >= (z.act || 1) && st.zones[o.id]?.seen)) music.stinger('act', z.act);
    if (first && this.away) { note(st, 'find', `Came to ${z.name}. ${levels(z)}.`); g.ui.chat.line('system', '', `${z.name}. ${levels(z)}.`); }
    save(st);
    await this.fade(0);
    return true;
  }
  /** Debug: straight to a zone, gates or no (window.game.goto('karnhold')). */
  goto(inst, at = {}) { return this.go(inst, at); }

  // The leader has stepped onto a tile (Explore.arrive): true if it has carried the party somewhere.
  arrive(L) {
    const g = this.g, st = g.st, w = g.world, ex = g.explore;
    const to = w.warps?.get(w.I(L.x, L.z));
    if (to != null) { sfx.chime?.(); ex.teleport(to % N, (to / N) | 0); ex.grace = Math.max(ex.grace, 0.6); return true; }
    const ws = w.waystone;
    if (ws && this.away && !this.zs(w.zone.id).way && Math.max(Math.abs(ws.x - L.x), Math.abs(ws.z - L.z)) <= 2) this.foundWay();
    const e = w.exits?.find((e) => e.tiles.some((t) => t.x === L.x && t.z === L.z));
    if (!e) return false;
    const inst = instFor(e), z = zoneOf(inst);
    if (!canEnter(z.id, st)) {
      if (st.clock >= this.saidT || !st.clock) { this.saidT = (st.clock || 0) + 8; g.ui.toast(whyShut(z.id, st)); }
      return false;
    }
    this.go(inst, { from: w.inst });
    return true;
  }
  foundWay() {
    const g = this.g, z = g.world.zone, zs = this.zs(z.id);
    if (zs.way) return;
    zs.way = true;
    sfx.chime?.();
    g.ui.toast('A waystone. It knows you now, and the way back.');
    note(g.st, 'find', `Found the waystone of ${z.name}.`);
    save(g.st);
  }

  // A fight is over (Explore.resume): was the zone's boss in it?
  after(slainIds) {
    const g = this.g, st = g.st, z = g.world.zone;
    if (!this.bossId || !slainIds.includes(this.bossId)) return;
    const boss = g.world.packs.flatMap((p) => p.members).find((m) => m.boss);
    if (!z.endless) this.zs(z.id).boss = true;
    setTimeout(() => g.ui.banner(z.endless ? 'The floor is quiet' : `${z.name} is quiet`, boss?.name ? `${boss.name} is down` : 'What kept it is down'), 1800);
    note(st, 'lord', `${boss?.name || 'What kept ' + z.name} is down${z.endless ? '' : `. ${z.name} is open ground now`}.`);
  }

  // ---- the waystone: rest by it, or go to another that has been found ----
  async waystone() {
    const g = this.g, st = g.st, here = g.world.zone.id;
    this.foundWay();
    const found = ZONES.filter((z) => z.id !== here && st.zones[z.id]?.way);
    const opts = [];
    if (this.away) opts.push({ name: 'Rest here till morning', desc: 'Everyone wakes whole. So does everything else.', value: 'rest' });
    for (const z of found) opts.push({ name: z.name, desc: `${z.sub}. ${levels(z)}${z.endless && st.zones[z.id].depth ? ', floor ' + st.zones[z.id].depth : ''}.`, value: z.id });
    opts.push({ name: 'Leave it', desc: found.length ? 'The stone will keep.' : 'It hums. There are others like it out there, the hum says.', value: 'no' });
    const v = await g.ui.choose('The waystone', found.length ? 'Warm under the hand. It remembers every other one you have touched.' : 'Warm under the hand. It remembers you.', opts, 8);
    if (v === 'rest') return g.rest();
    if (v && v !== 'no' && ZONE[v]) return this.toWay(v);
  }
  toWay(id) { return this.go(ZONE[id].endless ? 'longdark@' + (this.zs(id).depth || 1) : id, { way: true }); }

  // ---- auto-play: the world's errands ----
  // Where the party ought to be: a land of the Hollow's if the orders name one; else here, if here is open, not yet
  // beaten and no more than a level over the party; else the hardest zone that is; else the highest it is a match for.
  objective(lvl) {
    const st = this.g.st, o = ordersOf(st), here = this.g.world.zone?.id || 'hollow';
    if (REGIONS.some((R) => R.id === o.dest)) return 'hollow';
    const done = (z) => (z.id === 'hollow' ? lvl > z.level[1] : !z.endless && !!st.zones[z.id]?.boss);
    const open = ZONES.filter((z) => canEnter(z.id, st));
    const fit = open.filter((z) => !done(z) && z.level[0] <= lvl + 1);
    if (fit.some((z) => z.id === here)) return here;
    // (the hardest that fits, and of two alike the one this road leads on to)
    const on = ZONE[here]?.next;
    if (on && fit.some((z) => z.id === on)) return on;      // (a road is walked to its end before another is begun)
    if (fit.length) return fit.reduce((a, z) => (z.level[0] > a.level[0] || (z.level[0] === a.level[0] && z.id === on) ? z : a)).id;
    const under = open.filter((z) => z.level[0] <= lvl || z.id === 'hollow');
    return under.length ? under.reduce((a, z) => (z.level[0] > a.level[0] ? z : a)).id : here;
  }
  // the zones to pass through from one to another, by the ways between them that are open: [next, ..., to] or null
  hops(from, to) {
    const st = this.g.st, prev = { [from]: null }, q = [from];
    for (let i = 0; i < q.length; i++) {
      if (q[i] === to) { const out = []; for (let k = to; k !== from; k = prev[k]) out.unshift(k); return out; }
      for (const e of ZONE[q[i]].exits) if (!(e.to in prev) && e.to !== q[i] && canEnter(e.to, st)) { prev[e.to] = q[i]; q.push(e.to); }
    }
    return null;
  }
  // found: Auto.goals' errands by key, added to and (when it is time to move on) thinned here.
  errands(found, { hurt, lvl, fair, detail }) {
    const g = this.g, st = g.st, w = g.world, ex = g.explore, o = ordersOf(st), z = w.zone || ZONE.hollow, here = z.id, away = this.away;
    const ws = w.waystone && this.beside(w, w.waystone) ? w.waystone : null, zs = this.zs(here);
    const back = w.exits.find((e) => e.back), out = (e) => ({ targets: e.tiles, near: 0, act: null });
    const inn = ex.npcs.find((n) => n.id === 'aggie');
    const camp = away ? ws && { targets: [ws], act: () => g.rest() } : inn && { targets: [inn], act: () => g.rest() };
    if (away) {
      // rest: by the waystone, or back the way the party came if this place has none
      if (hurt) found.rest = ws ? { why: 'Making for the waystone to rest', detail, targets: [ws], act: () => { this.foundWay(); g.rest(); } }
        : back && { why: 'Falling back to rest', detail, ...out(back) };
      if (!found.rest) delete found.rest;
      if (ws && !zs.way) found.waystone = { why: 'Looking for the waystone', detail: z.name, targets: [ws], act: () => this.foundWay() };
    }
    // where to be: here, or somewhere else
    let want = this.objective(lvl), why = '';
    const low = away && o.purse !== 'save' && !o.off?.shop && (st.consum.potion || 0) < 1 && st.gold >= 150;
    if (low) { want = 'hollow'; why = 'the draughts are gone'; }
    if (want !== here) {
      const Z = ZONE[want], path = this.hops(here, want);
      why ||= here === 'hollow' ? (lvl > z.level[1] ? 'the pines have nothing left to teach' : 'the orders say so') : zs.boss ? `${z.name} is beaten` : lvl + 1 < z.level[0] ? 'this place is too much yet' : REGIONS.some((R) => R.id === o.dest) ? 'the orders name a land of the Hollow’s' : 'there is better hunting';
      let goal = null;
      if (ws && st.zones[want]?.way && (!path || path.length > 1)) goal = { targets: [ws], act: () => { this.foundWay(); this.toWay(want); } };
      else if (path) { const e = w.exits.find((e) => e.to === path[0] && !e.deeper) || (z.endless && back); if (e) goal = out(e); }
      if (!goal && ws && away) goal = { targets: [ws], act: () => { this.foundWay(); this.toWay('hollow'); } };
      if (goal) {
        found.travel = { why: `Taking the road to ${Z.name}`, detail: why, ...goal };
        if (!o.off?.travel) delete found.hunt;               // (it is time to go: the dead here can keep)
        return;
      }
    }
    if (found.hunt) return;
    // nothing fair left standing here today: a floor further down the Long Dark, or a night's sleep and they are back
    const deeper = z.endless && w.exits.find((e) => !e.back);
    const bossUp = this.bossId && ex.foes.some((f) => f.id === this.bossId);
    if (deeper && !bossUp && z.depth + 1 <= lvl + o.nerve) found.travel = { why: 'Going down a floor', detail: `floor ${z.depth + 1} of the Long Dark`, ...out(deeper) };
    else if (camp) found.travel = { why: away ? 'Making camp by the waystone' : 'Turning in at The Last Toll', detail: fair ? 'nothing here is a fair fight today' : 'nothing is left standing here today', ...camp };
  }
}
