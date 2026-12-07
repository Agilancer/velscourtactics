// Auto-play for the walking half of the game (the fighting half is Battle.plan).
// It rests when hurt, reads the bounty board, gathers a full party, spends the gold, settles scores, opens chests
// and goes looking for the dead: in the order, and to the places, the player's marching orders say (doctrine.js).
// Teach it anything new you add to the world: a new kind of errand is one more entry in goals().
import { N, TOWN } from '../world/map.js';
import { QUESTS } from '../data/enemies.js';
import { PARTY_MAX, heroStats, partyHeroes, questReady, lead, partyPower, chores } from './party.js';
import { note } from './chronicle.js';
import { tierForLevel } from '../data/items.js';
import { ordersOf, DESTS } from './doctrine.js';
import { boardOpen } from './quests.js';

export class Auto {
  constructor(g) { this.g = g; this.path = []; this.goal = null; this.holdT = 0; this.failT = 0; this.lost = []; this.apart = { day: 0, ids: new Set() }; }
  reset() { this.path = []; this.goal = null; }
  // A lost fight: where it started, and the leader's level then.
  // The second loss at a level says so, and what is put off for it, and names the work that would mend it (points on
  // the tree, ranks to place, better kit in the bag, kit worn well under the level): a toast, and a line in the
  // chronicle for whoever comes back to it.
  noteLoss(x, z) {
    const st = this.g.st, lvl = lead(st).lvl;
    this.lost.push({ x, z, lvl, zone: st.zone }); if (this.lost.length > 8) this.lost.shift();
    if (this.lost.filter((l) => l.lvl >= lvl).length === 2 && st.auto) {
      const o = ordersOf(st), hs = partyHeroes(st), c = hs.map((h) => chores(st, h)), owed = [];
      const pts = c.reduce((a, q) => a + q.pts, 0), aug = c.reduce((a, q) => a + q.aug, 0), up = c.some((q) => q.up);
      const old = hs.filter((h) => { const w = Object.values(h.equip).filter(Boolean); return w.length && w.reduce((a, it) => a + it.tier, 0) / w.length <= tierForLevel(h.lvl) - 2; });
      if (pts) owed.push(`${pts} point${pts > 1 ? 's' : ''} unspent on the tree`);
      if (aug) owed.push(`${aug} skill rank${aug > 1 ? 's' : ''} to place`);
      if (up) owed.push('better kit in the bag');
      if (old.length) owed.push(`${old.map((h) => h.name).slice(0, 2).join(' and ')}${old.length > 2 ? ' and others' : ''} in kit well under the level`);
      const t = `Two fights lost at this level. Auto-play keeps to easier ground until the party is stronger${o.dest === 'lords' ? ': the lords can wait' : ''}.`;
      this.g.ui?.toast(owed.length ? `${t} Owed: ${owed.join('; ')}.` : t);
      note(st, 'loss', owed.length ? `Two fights lost at level ${lvl}. Owed: ${owed.join('; ')}.` : `Two fights lost at level ${lvl}; auto-play keeps to easier ground.`);
    }
  }
  // A fight where nobody could get at anybody: leave those ones be for the rest of the day, or it starts over.
  noteApart(ids) {
    const day = this.g.st.day;
    if (this.apart.day !== day) this.apart = { day, ids: new Set() };
    for (const id of ids) this.apart.ids.add(id);
  }
  hold(secs = 1.2) { this.holdT = secs; this.reset(); }

  // What to do next, most pressing first. Each: { why, detail, targets: [{x,z}], act }. The errands are found by
  // key, then put in the order the player's marching orders give (game/doctrine.js: st.orders), leaving out any
  // the player has switched off.
  goals() {
    const g = this.g, st = g.st, ex = g.explore, w = g.world, o = ordersOf(st), found = {};
    const heroes = partyHeroes(st), L = ex.leader;
    const share = heroes.reduce((a, h) => a + Math.max(0, h.hp) / heroStats(h).hp, 0) / heroes.length;
    const hurt = heroes.some((h) => h.hp <= 0) || share < o.retreat;
    const npc = (id) => ex.npcs.find((n) => n.id === id);
    if (hurt && npc('aggie')) found.rest = { why: 'Heading to The Last Toll to rest', detail: heroes.some((h) => h.hp <= 0) ? 'somebody is down' : `the party is at ${Math.round(share * 100)}% of its life`, targets: [npc('aggie')], act: () => g.rest() };
    const board = QUESTS.filter((q) => q.from === 'board' && (st.quests[q.id] || boardOpen(st, q)));
    const due = board.filter((q) => questReady(st, q));
    if (!g.travel.away && (board.some((q) => !st.quests[q.id]) || due.length)) found.board = { why: 'Reading the bounty board', detail: due.length ? `${due[0].name} is done` : 'the Watch has new paper up', targets: [w.board], act: () => g.boardAuto() };
    // the line filled first; with it full, the reserves come after the story (below): in the Hollow and its lands only
    // whoever stands a few steps off the way, past it the one who waits in the place, wherever they stand
    const hire = ex.npcs.filter((n) => n.hero);
    if (hire.length && st.party.length < PARTY_MAX) found.recruit = { why: 'Looking for someone to walk with', detail: `${st.party.length} of ${PARTY_MAX} in the line`, targets: hire, act: (t) => g.recruitNpc(t, true) };
    const spare = st.party.length < PARTY_MAX ? [] : g.travel.away ? hire : hire.filter((n) => Math.max(Math.abs(n.x - L.x), Math.abs(n.z - L.z)) <= 10);
    if (spare.length) found.reserve = { why: 'Asking someone to wait at The Last Toll', detail: (t) => `${t.name} ${g.travel.away ? 'waits here' : 'is near'}, and the line is full`, targets: spare, act: (t) => g.recruitNpc(t, true) };
    // the story: who is to be spoken to, where to be, the road there (game/quests.js)
    const told = g.quests?.autoGoal();
    if (told) found.story = told;
    // the gold: only when the Hollow is not half the map away
    if (Math.hypot(L.x - TOWN.cx, L.z - TOWN.cz) < 60) {
      const p = g.shopPlan();
      if (p?.npc) found.shop = { why: 'Spending the gold', detail: p.why, targets: [p.npc], act: () => g.autoShop() };
    }
    // A fight takes in everything standing near the one that sees you, so the danger at a spot is the highest level
    // within a pack's reach of it (the crypt's keeper stands among goblins). Where a fight was lost, keep away until
    // the leader has a level more than they had then. `nerve` is how far above what the party fights like is still
    // fair: not its level but its strength (party.js partyPower: a party in old kit with its points unspent fights as
    // one some levels under its own). After a beating it is a level less for each fight lost at this level, and two
    // more from the second, so a party that keeps losing goes for easier ones. Under a careful or fair nerve a pack of
    // five is left alone until level 8.
    const lvl = partyPower(st).eff, lost = this.lost.filter((l) => l.lvl >= lead(st).lvl).length;
    const nerve = o.nerve - Math.min(5, lost + (lost >= 2 ? 2 : 0));
    const crowd = (x, z) => ex.foes.filter((f) => Math.hypot(f.x - x, f.zz - z) <= 7.5).length;
    const big = (x, z) => o.nerve <= 2 && lead(st).lvl < 8 && crowd(x, z) >= 5;
    const danger = (x, z, r = 7.5) => (big(x, z) ? 999 : ex.foes.reduce((m, f) => (Math.hypot(f.x - x, f.zz - z) <= r ? Math.max(m, f.level) : m), 0));
    const shy = (x, z) => this.lost.some((l) => lead(st).lvl <= l.lvl && (l.zone || 'hollow') === st.zone && Math.hypot(l.x - x, l.z - z) < 12);
    const apart = (f) => this.apart.day === st.day && this.apart.ids.has(f.id);
    // a score to settle: whichever named one the party is now a match for
    const rivals = ex.foes.filter((f) => f.rival && f.level <= lvl + Math.max(1, nerve - 1) && danger(f.x, f.zz) <= lvl + nerve + 1 && !apart(f));
    if (rivals.length) found.rival = { why: 'Settling a score', detail: rivals[0].z.name, targets: rivals.map((f) => ({ x: f.x, z: f.zz })), act: null, near: 3, wild: true };
    // chests: the knolls' and the crypt's, once whatever stands guard over them is a fair fight and the woods
    // round them are of the party's level
    const zone = (x, z) => (g.travel.away ? 0 : 1 + 2 * Math.max(0, Math.min(4, Math.floor((Math.hypot(x - TOWN.cx, z - TOWN.cz) - 22) / 9))));
    const shut = w.chests.filter((c) => !st.opened[c.id] && zone(c.x, c.z) <= lvl + 1 && danger(c.x, c.z, 10) <= lvl + Math.max(0, nerve - 1) && !shy(c.x, c.z));
    if (shut.length) found.chests = { why: 'Going for a chest', detail: 'what guards it is a fair fight', targets: shut, act: (c) => { if (!st.opened[c.id]) g.interact({ kind: 'chest', chest: c }); } };
    // the dead: where the orders say, the kinds a bounty wants first, and nothing too far above the party's level
    const wantedQ = QUESTS.filter((q) => st.quests[q.id]?.state === 'active' && q.kill && !questReady(st, q));
    const wanted = new Set(wantedQ.map((q) => q.kill));
    const fair = ex.foes.filter((f) => danger(f.x, f.zz) <= lvl + nerve && !shy(f.x, f.zz) && !apart(f));
    let pool = fair, detail = 'whatever is nearest and fair';
    if (o.dest === 'lords') {
      const lords = fair.filter((f) => f.z.lord || f.z.boss);
      if (lords.length) { pool = lords; detail = lords[0].z.name; } else detail = 'no lord is a fair fight yet: thinning the rest';
    } else if (o.dest !== 'fair') {
      const here = fair.filter((f) => !w.inTown(f.x, f.zz) && w.regionAt(f.x, f.zz).id === o.dest);
      const name = DESTS.find((d) => d.id === o.dest).name;
      if (here.length) { pool = here; detail = name; } else detail = `nothing fair in ${name} yet`;
    }
    const bounty = pool.filter((f) => wanted.has('any') || wanted.has(f.z.id));
    if (bounty.length) { pool = bounty; const q = wantedQ.find((q) => q.kill === bounty[0].z.id) || wantedQ[0]; detail = `${q.name.replace(/^(Bounty|Writ): /, '')}, for ${q.from === 'board' ? 'the Watch' : 'Lisandra'}`; }
    // (out in the world there is always somewhere else to be: only what is fair is hunted, and game/travel.js says
    // where to go when nothing is)
    const foes = (pool.length ? pool : fair.length ? fair : g.travel.away ? [] : ex.foes.filter((f) => !apart(f))).map((f) => ({ x: f.x, z: f.zz }));
    if (!fair.length && foes.length) detail = 'nothing out there is a fair fight: taking the least bad';
    if (foes.length) found.hunt = { why: 'Hunting the dead', detail, targets: foes, act: null, near: 3, wild: true };
    // the world past the Hollow: its waystones, the road on, the road back, a camp (game/travel.js)
    g.travel.errands(found, { hurt, lvl, fair: ex.foes.length > 0, detail: found.rest?.detail || (heroes.some((h) => h.hp <= 0) ? 'somebody is down' : `the party is at ${Math.round(share * 100)}% of its life`) });
    return o.prio.filter((k) => found[k] && !o.off?.[k]).map((k) => found[k]);
  }

  // Breadth-first from the leader to the nearest tile beside (or within `near` of) any target. wild: not a tile in
  // town, where the dead never see you (Explore.look), so one that can only be come at from the Hollow is left be.
  route(targets, near = 1, wild = false) {
    const ex = this.g.explore, L = ex.leader, w = this.g.world;
    const want = new Map();
    for (const t of targets) for (let dz = -near; dz <= near; dz++) for (let dx = -near; dx <= near; dx++) {
      if (Math.abs(dx) + Math.abs(dz) > near || (near && !dx && !dz)) continue;      // (near 0: the tile itself, a way out)
      const X = t.x + dx, Z = t.z + dz;
      if (w.inMap(X, Z) && !(wild && w.inTown(X, Z))) want.set(Z * N + X, t);
    }
    const prev = new Int32Array(N * N).fill(-2), start = L.z * N + L.x, q = [start];
    prev[start] = -1;
    for (let i = 0; i < q.length; i++) {
      const c = q[i], x = c % N, z = (c / N) | 0;
      if (want.has(c)) {
        const path = []; for (let k = c; k !== start; k = prev[k]) path.unshift({ x: k % N, z: (k / N) | 0 });
        return { path, target: want.get(c) };
      }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const X = x + dx, Z = z + dz, k = Z * N + X;
        if (!w.inMap(X, Z) || prev[k] !== -2 || !ex.way(x, z, X, Z)) continue;
        prev[k] = c;
        // (a pad that carries whoever steps on it somewhere else: the walk goes on from there)
        const far = w.warps?.get(k);
        if (far == null) q.push(k); else if (prev[far] === -2) { prev[far] = k; q.push(far); }
      }
    }
    return null;
  }

  // Called by Explore each time the leader is free to step. Returns { d: [dx,dz], jump } or null.
  next() {
    const g = this.g, ex = g.explore, L = ex.leader;
    if (this.holdT > 0 || this.failT > 0) return null;
    if (!this.goal) {
      for (const goal of this.goals()) {
        const r = this.route(goal.targets, goal.near ?? 1, goal.wild);
        if (!r) continue;
        // (a detail can name the one the road was found to: the nearest by the walk, not the first in the list)
        this.goal = { ...goal, target: r.target, detail: typeof goal.detail === 'function' ? goal.detail(r.target) : goal.detail }; this.path = r.path;
        break;
      }
      if (!this.goal) { g.ui.setAuto('Nothing left to do'); this.failT = 3; return null; }
      g.ui.setAuto(this.goal.why, this.goal.detail);
      if (this.said !== this.goal.why + this.goal.detail) { this.said = this.goal.why + this.goal.detail; g.ui.chat.line('auto', '', `${this.goal.why}${this.goal.detail ? ': ' + this.goal.detail : ''}.`); }
    }
    if (!this.path.length) {
      const goal = this.goal; this.goal = null;
      if (goal.act) goal.act(goal.target); else { this.failT = 0.6; ex.look(); }   // beside the dead and not yet seen: look again shortly
      return null;
    }
    while (this.path.length > 1 && this.path[0].x === L.x && this.path[0].z === L.z) this.path.shift();   // (carried there by a pad)
    const t = this.path[0], way = ex.way(L.x, L.z, t.x, t.z);
    if (!way || Math.abs(t.x - L.x) + Math.abs(t.z - L.z) !== 1) { this.reset(); return null; }   // something moved into the way
    this.path.shift();
    return { d: [t.x - L.x, t.z - L.z], jump: way === 'jump' };
  }
  update(dt) { if (this.holdT > 0) this.holdT -= dt; if (this.failT > 0) this.failT -= dt; }
}
