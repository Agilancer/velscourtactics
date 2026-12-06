// What every zone's generator shares: the grid a zone is laid out on, walking it, paths across it, and the last
// steps that turn a layout into the world object the rest of the game walks, fights and draws (the same shape
// world/map.js returns for the Hollow, with a zone's own things added: zone, look, wall, kit, lights, exits,
// waystone, pois, arena, warps, dist).
//
// Every zone is laid out in the middle of the same 256-square grid the Hollow uses, so a tile's number means the
// same thing everywhere; what is not part of the zone is T.VOID, which is never drawn and never walked.
import { rng32, vnoise } from '../core/util.js';
import { T, STEP } from './map.js';
import { kindOf, instOf, ENCLOSED } from './zones.js';
import { lookOf } from './looks.js';

export const N = 256;
export const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
export const fbm = (x, z, s, f = 0.03) => (vnoise(x * f, z * f, s) * 0.55 + vnoise(x * f * 2.1 + 31, z * f * 2.1, s + 1) * 0.3 + vnoise(x * f * 4.3, z * f * 4.3 + 17, s + 2) * 0.15);

export function grid(zone, seed) {
  const look = lookOf(zone), [W, D] = zone.size, ox = (N - W) >> 1, oz = (N - D) >> 1;
  const c = { N, zone, look, seed, r: rng32(seed), W, D, x0: ox, z0: oz, x1: ox + W - 1, z1: oz + D - 1, cx: ox + (W >> 1), cz: oz + (D >> 1),
    type: new Uint8Array(N * N).fill(T.VOID), h: new Int8Array(N * N), block: new Uint8Array(N * N).fill(1), road: new Uint8Array(N * N),
    region: new Uint8Array(N * N).fill(look.reg || 0), wall: new Uint8Array(N * N), keep: new Uint8Array(N * N),
    trees: [], props: [], kit: [], lights: [], chests: [], packs: [], places: [], exits: [], pois: {}, knolls: [], warps: new Map(), lair: [] };
  c.I = (x, z) => z * N + x;
  c.inMap = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
  c.inside = (x, z, m = 0) => x >= c.x0 + m && x <= c.x1 - m && z >= c.z0 + m && z <= c.z1 - m;
  c.int = (a, b) => a + Math.floor(c.r() * (b - a + 1));
  c.pick = (a) => a[Math.floor(c.r() * a.length)];
  return c;
}
// ---- laying things down ----
export function floor(c, x, z, t, hh) {
  if (!c.inside(x, z)) return;
  const i = c.I(x, z);
  c.type[i] = t; c.block[i] = 0; c.wall[i] = 0; if (hh != null) c.h[i] = hh;
}
export function rect(x0, z0, x1, z1, fn) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) fn(x, z); }
export function disc(cx, cz, r, fn) { const R = Math.ceil(r); for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const d = Math.hypot(dx, dz); if (d <= r) fn(cx + dx, cz + dz, d); } }
/** Something standing in the zone (world/structures.js draws each kind). solid: it takes its tile. */
export function kit(c, k, x, z, o = {}) {
  const p = { k, x, z, ...o };
  c.kit.push(p);
  if (o.solid !== false) for (const [tx, tz] of o.tiles || [[Math.round(x), Math.round(z)]]) if (c.inMap(tx, tz)) c.block[c.I(tx, tz)] = 1;
  return p;
}
export function light(c, x, z, y, color, reach = 7, power = 1) { c.lights.push({ x, y, z, color, reach, power }); }
/** A brazier, a torch or a lamp: the thing and its light. */
export function fire(c, x, z, k = 'brazier', o = {}) {
  kit(c, k, x, z, o);
  light(c, x, z, (c.h[c.I(Math.round(x), Math.round(z))] || 0) * STEP + (k === 'brazier' ? 1.3 : k === 'lamp' ? 2.3 : 1.7), o.color || c.look.fire || 0xff9a4a, o.reach || 8, o.power || 1);
}
export function chest(c, x, z) {
  const ch = { id: `${instOf(c.zone)}:c${c.chests.length}`, x, z };
  c.chests.push(ch); c.block[c.I(x, z)] = 1;
  return ch;
}

// ---- walking it ----
// Nobody can be left where they cannot get back from: a step up or down of three or four half-steps (a drop you
// could take but not climb) is eased to two.
export function fixSteps(c, cliff = 0) {
  for (let pass = 0; pass < 40; pass++) {
    let any = false;
    for (let z = c.z0; z <= c.z1; z++) for (let x = c.x0; x <= c.x1; x++) {
      const i = c.I(x, z);
      if (c.block[i]) continue;
      for (const [dx, dz] of D4) {
        const j = c.I(x + dx, z + dz);
        if (!c.inside(x + dx, z + dz) || c.block[j]) continue;
        const d = c.h[i] - c.h[j];
        if (d >= 3 && (!cliff || d < cliff)) { c.h[i] = c.h[j] + 2; any = true; }
      }
    }
    if (!any) break;
  }
}
/** Breadth-first from the start over what can be walked both ways (and through the warps): reach and how far. */
export function flood(c, start) {
  const reach = new Uint8Array(N * N), dist = new Int32Array(N * N).fill(-1), q = [c.I(start.x, start.z)];
  reach[q[0]] = 1; dist[q[0]] = 0;
  let far = 0;
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % N, z = (i / N) | 0;
    const step = (j) => { if (!reach[j] && !c.block[j]) { reach[j] = 1; dist[j] = dist[i] + 1; far = Math.max(far, dist[j]); q.push(j); } };
    for (const [dx, dz] of D4) {
      const X = x + dx, Z = z + dz;
      if (!c.inMap(X, Z)) continue;
      const j = c.I(X, Z);
      if (Math.abs(c.h[j] - c.h[i]) <= 2) step(j);
    }
    const w = c.warps.get(i);
    if (w != null) step(w);
  }
  c.reach = reach; c.dist = dist; c.far = far; c.start = start;
  return reach;
}
/** The cheapest way from a to b by `cost(x, z, fromX, fromZ)` (Infinity: no way through). [[x, z], ...] or null. */
export function route(c, a, b, cost) {
  const best = new Float64Array(N * N).fill(Infinity), prev = new Int32Array(N * N).fill(-1), heap = [];
  const push = (e) => { heap.push(e); for (let k = heap.length - 1; k > 0;) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let k = 0; ;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } }
    return top;
  };
  const s = c.I(a.x, a.z), e = c.I(b.x, b.z);
  best[s] = 0; push([0, s]);
  while (heap.length) {
    const [d, i] = pop();
    if (d > best[i]) continue;
    if (i === e) break;
    const x = i % N, z = (i / N) | 0;
    for (const [dx, dz] of D4) {
      const X = x + dx, Z = z + dz;
      if (!c.inside(X, Z)) continue;
      const j = c.I(X, Z), nd = d + cost(X, Z, x, z);
      if (nd < best[j]) { best[j] = nd; prev[j] = i; push([nd + (Math.abs(X - b.x) + Math.abs(Z - b.z)) * 0, j]); }
    }
  }
  if (best[e] === Infinity) return null;
  const out = [];
  for (let i = e; i >= 0; i = prev[i]) out.unshift([i % N, (i / N) | 0]);
  return out;
}

// ---- the dead ----
// Packs of two to four, harder the farther in from where you come in (by the walk, not the crow), an elite among
// every third, and the boss at home in its arena with its guard.
export function populate(c, o = {}) {
  const z = c.zone, [lo, hi] = z.level, r = c.r, mod = z.mod;
  const foes = z.foes.map(kindOf), elite = z.elite ? kindOf(z.elite) : foes[0];
  const lvlAt = (i) => Math.min(hi, lo + Math.round((hi - lo) * Math.min(1, c.dist[i] / Math.max(1, c.far * 0.92)) - 0.25 + r() * 0.5));
  const taken = new Set();
  const members = (x, zz, n, pickOne) => {
    const out = [];
    for (let t = 0; out.length < n && t < 80; t++) {
      const X = x + c.int(-2, 2), Z = zz + c.int(-2, 2), j = c.I(X, Z);
      if (!c.inside(X, Z) || !c.reach[j] || c.block[j] || taken.has(j) || c.noStand?.has(j) || Math.abs(c.h[j] - c.h[c.I(x, zz)]) > 2) continue;
      taken.add(j); out.push({ x: X, z: Z, ...pickOne(j) });
    }
    return out;
  };
  // the boss first
  if (z.boss && c.arena) {
    const a = c.arena, bk = kindOf(z.boss.kind), i = c.I(a.x, a.z);
    taken.add(i);
    const m = [{ x: a.x, z: a.z, kind: bk, level: hi, boss: true, name: z.boss.name || null, giant: z.boss.giant || 0, look: z.boss.look || null }];
    m.push(...members(a.x, a.z + 2, 2 + (mod === 'crowded' ? 1 : 0), () => ({ kind: elite, level: Math.max(lo, hi - 1) })));
    c.packs.push({ x: a.x, z: a.z, tier: 9, region: 0, lord: true, boss: true, members: m });
  }
  const want = Math.round((o.packs || 18) * (mod === 'crowded' ? 1.4 : 1)), gap = o.gap || 11, spots = [];
  const ok = o.where || (() => true);
  // (in a zone of rooms the dead keep to the rooms marked for a fight, a pack or two to each, so the quiet rooms
  // and the loot between stay quiet)
  const roomAt = o.rooms ? new Int16Array(N * N).fill(-1) : null, inRoom = new Map();
  if (roomAt) o.rooms.forEach((R, k) => { if (R.fight) for (const i of R.tiles) roomAt[i] = k; });
  for (let zz = c.z0 + 2; zz <= c.z1 - 2; zz++) for (let x = c.x0 + 2; x <= c.x1 - 2; x++) {
    const i = c.I(x, zz);
    if (!c.reach[i] || c.block[i] || c.dist[i] < (o.clear || 16) || c.noStand?.has(i) || !ok(x, zz, i) || (roomAt && roomAt[i] < 0)) continue;
    if (c.arena && Math.hypot(x - c.arena.x, zz - c.arena.z) < (c.arena.r || 6) + 7) continue;
    if (c.exits.some((e) => Math.hypot(x - e.x, zz - e.z) < 9) || (c.waystone && Math.hypot(x - c.waystone.x, zz - c.waystone.z) < 8)) continue;
    spots.push([r(), x, zz]);
  }
  // (a place the generator wants minded, a valley's chests, gets the nearest pack first)
  for (const g of o.guard || []) { let b = null, bd = 8; for (const sp of spots) { const d = Math.hypot(sp[1] - g.x, sp[2] - g.z); if (d < bd) { bd = d; b = sp; } } if (b) b[0] = -1; }
  spots.sort((a, b) => a[0] - b[0]);
  // (in a zone of rooms, if the rooms' own share leaves the zone short of `atLeast`, the fight rooms take one more
  // each, then another, so a small zone is not a quiet one)
  let n = 0;
  for (let extra = 0; extra < (roomAt ? 3 : 1); extra++) for (const [, x, zz] of spots) {
    if (n >= (extra ? Math.min(want, o.atLeast || 0) : want)) break;
    if (c.packs.some((p) => Math.hypot(p.x - x, p.z - zz) < gap)) continue;
    const i = c.I(x, zz);
    if (roomAt) { const k = roomAt[i], R = o.rooms[k]; if ((inRoom.get(k) || 0) >= (R.packs ?? (R.area > 220 ? 2 : 1)) + extra) continue; inRoom.set(k, (inRoom.get(k) || 0) + 1); }
    const base = lvlAt(i), main = foes[n % foes.length], swarm = false;
    const withElite = n % 3 === 2 || mod === 'elite';
    const m = members(x, zz, 2 + Math.floor(r() * 3) + (swarm ? 2 : 0), () => ({ kind: r() < 0.3 ? c.pick(foes) : main, level: Math.max(lo, Math.min(hi, base + (r() < 0.3 ? 1 : 0))) }));
    if (withElite && m.length) { m[0].kind = elite; m[0].level = Math.min(hi, base + 1); m[0].elite = true; }
    if (m.length) { c.packs.push({ x, z: zz, tier: 5, region: 0, members: m }); n++; }
  }
}

// ---- the last steps: the world object ----
// Round an open zone the land goes on out of reach: its rim's rock, its sea, its road, carried out past the edge
// of the view, so the camera never looks off the end of the world. None of it can be walked.
export function outland(c, M = 24) {
  const I = c.I, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  for (let z = c.z0 - M; z <= c.z1 + M; z++) for (let x = c.x0 - M; x <= c.x1 + M; x++) {
    if (!c.inMap(x, z) || c.inside(x, z)) continue;
    const j = I(cl(x, c.x0, c.x1), cl(z, c.z0, c.z1)), i = I(x, z), t = c.type[j];
    if (t === T.VOID) continue;
    const d = Math.max(c.x0 - x, x - c.x1, c.z0 - z, z - c.z1);
    c.block[i] = 1; c.keep[i] = 1; c.type[i] = t; c.h[i] = c.h[j]; c.region[i] = c.region[j];
    if (t === T.WATER || t === T.LAVA || c.road[j]) continue;
    // (the land rises away from the edge, in a slope and not a wall, heaving a little higher the further it goes, and
    // the grass by a pass gives way to rock as it climbs; world/ground.js draws ground outside the edge as one slope)
    // Past the far edges (north, west) it climbs; past the near ones it falls away, so it never stands between the
    // camera and the ground that is walked. (world/ground.js fades it into the haze as it goes.)
    const bump = vnoise(x * 0.13, z * 0.13, c.seed + 77) * 5 * Math.min(1, d / 5);
    const d0 = 1 + vnoise(x * 0.3, z * 0.3, c.seed + 78) * 3, up = Math.min(1, Math.max(0, (d - d0) / 7)), s = up * up * (3 - 2 * up);
    const far = Math.max(c.x0 - x, c.z0 - z) >= Math.max(x - c.x1, z - c.z1);
    const rise = far ? Math.round((c.block[j] ? bump : 4 + bump) * s) : -Math.min(c.h[j], Math.round((2 + bump * 0.6) * s));
    c.h[i] = c.h[j] + rise;
    if (!c.block[j] && rise >= 3) c.type[i] = c.outRock ?? t;
  }
}

export function seal(c) {
  const { type, h, block, road, reach, region, zone, look } = c, I = c.I, inMap = c.inMap;
  if (['land', 'mountain', 'desert', 'keep', 'city'].includes(zone.kind) && !look.plane) outland(c);
  // nothing may be stepped onto that cannot be walked back from
  for (let i = 0; i < N * N; i++) if (!block[i] && !reach[i]) block[i] = 1;
  for (const e of c.exits) { e.tiles = e.tiles.filter((t) => reach[I(t.x, t.z)]); if (!e.tiles.length) throw new Error(`${zone.id}: the way to ${e.to} cannot be reached`); }
  // (and whoever comes in by a way stands on ground that can be walked from, clear of the way itself)
  for (const e of c.exits) {
    const taken = (x, z) => c.exits.some((o) => o.tiles.some((t) => t.x === x && t.z === z));
    let best = null, bd = 1e9;
    for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
      const x = e.spawn.x + dx, z = e.spawn.z + dz, d = Math.abs(dx) + Math.abs(dz);
      if (d < bd && inMap(x, z) && reach[I(x, z)] && !block[I(x, z)] && !c.warps.has(I(x, z)) && !taken(x, z)) { bd = d; best = { x, z }; }
    }
    if (!best) throw new Error(`${zone.id}: nowhere to stand by the way to ${e.to}`);
    e.spawn = best;
  }
  const land = { id: zone.id, name: zone.name, sub: zone.sub };
  const pois = {};
  for (const p of zone.pois || []) { const at = c.pois[p.at] || c.pois[p.id]; if (at) pois[p.id] = { id: p.id, name: p.name, x: at.x, z: at.z }; }
  return {
    N, seed: c.seed, type, h, block, road, reach, region, trees: c.trees, buildings: [], well: { x: -9, z: -9 }, board: { x: -9, z: -9 }, decor: [], knolls: c.knolls, chests: c.chests,
    packs: c.packs, props: c.props, places: c.places, start: c.start, lisandraSpot: c.start, crypt: null,
    zone, inst: instOf(zone), look, enclosed: ENCLOSED.has(zone.kind) || !!look.dark, wall: c.wall, wallKind: c.wallKind || null, wallVar: c.wallVar || null, kit: c.kit, lights: c.lights, exits: c.exits, waystone: c.waystone || null, pois,
    arena: c.arena || null, warps: c.warps, dist: c.dist, far: c.far, bounds: { x0: c.x0, z0: c.z0, x1: c.x1, z1: c.z1 },
    // the layout, for whoever dresses it (world/structures.js, gen_sets.js): the plan's name, its rooms (with what each
    // is for), doorways and stairs, the spots left along a road for a landmark, a keep's towers and gates, the hidden
    // rooms, marks for what the plan wants along a wall (a niche, a hand), and for every tile of rock how far it is from the nearest floor (wallD: 0 floor, 255 far);
    // a plane's or palace's bridges ({ a, b: ends with heights, mid, w, broken }), and a desert's unrounded dune heights (soft: half-steps a tile, NaN where the ground is hard)
    plan: c.plan || null, rooms: c.roomList || [], doors: c.doors || [], stairs: c.stairs || [], spots: c.spots || [], bridges: c.bridges || [], soft: c.soft || null, towers: c.towers || [], gates: c.gates || [], hidden: c.hidden || [], marks: c.marks || [], wallD: wallDist(c),
    I, inMap, inTown: () => false,
    regionAt() { return land; },
    walkable(x, z) { return inMap(x, z) && !block[I(x, z)]; },
    height(x, z) { return inMap(x, z) ? h[I(x, z)] : 0; },
    y(x, z) { return (inMap(x, z) ? h[I(x, z)] : 0) * STEP; },
  };
}
// how far each tile of rock is from the nearest floor, in tiles (0 for floor itself, 255 for the far dark)
function wallDist(c) {
  const d = new Uint8Array(N * N).fill(255), q = [];
  for (let z = c.z0; z <= c.z1; z++) for (let x = c.x0; x <= c.x1; x++) { const i = c.I(x, z); if (c.type[i] !== T.VOID && !c.wall[i]) { d[i] = 0; q.push(i); } }
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % N, z = (i / N) | 0;
    if (d[i] >= 254) continue;
    for (const [dx, dz] of D8) { const X = x + dx, Z = z + dz, j = c.I(X, Z); if (c.inMap(X, Z) && d[j] === 255) { d[j] = d[i] + 1; q.push(j); } }
  }
  return d;
}
/** A way out: its trigger tiles, where you stand having come in by it, and the thing that marks it. */
export function addExit(c, def, tiles, spawn, face) {
  const mx = tiles.reduce((a, t) => a + t.x, 0) / tiles.length, mz = tiles.reduce((a, t) => a + t.z, 0) / tiles.length;
  const e = { to: def.to, depth: def.depth, via: def.via, side: def.side, back: !!def.back, x: mx, z: mz, tiles, spawn, face };
  c.exits.push(e);
  c.noStand ||= new Set();
  for (const t of tiles) c.noStand.add(c.I(t.x, t.z));
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) c.noStand.add(c.I(spawn.x + dx, spawn.z + dz));
  return e;
}
/** The walls round what can be walked: every void tile within `far` of a floor becomes wall of `kind`. o.lift: each
 *  wall stands from the floor it walls in (a room up a stair has its walls up with it). */
export function wallUp(c, kind = 1, far = 3, o = {}) {
  const near = new Uint8Array(N * N);
  let front = [];
  for (let z = c.z0; z <= c.z1; z++) for (let x = c.x0; x <= c.x1; x++) { const i = c.I(x, z); if (c.type[i] !== T.VOID && !c.wall[i]) front.push(i); }
  for (let d = 1; d <= far; d++) {
    const next = [];
    for (const i of front) { const x = i % N, z = (i / N) | 0; for (const [dx, dz] of D8) { const X = x + dx, Z = z + dz, j = c.I(X, Z); if (c.inMap(X, Z) && c.type[j] === T.VOID && !c.wall[j] && !near[j] && !c.keep[j]) { near[j] = 1; c.wall[j] = kind; if (o.lift) c.h[j] = c.h[i]; next.push(j); } } }
    front = next;
  }
}
