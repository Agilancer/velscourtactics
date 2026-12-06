// Rooms and the ways between them, for every zone built of rooms (dungeons, underground fortresses, a palace's
// halls): rooms of many shapes (square, round, eight-sided, L, cross, long galleries, a nave with its apse) packed
// into the rock with rock left between them, joined by a tree of passages with a loop or two put back, each passage
// turning where it must to go round what is in its way, a doorway wherever it leaves a room, a stair wherever it
// climbs. What each room is for (the way in, a fight, a quiet one, loot, a hidden one) is decided by where it falls
// in the tree.
import { T } from './map.js';
import { D4, floor, rect, kit, addExit } from './gen.js';

const MASK = {
  rect: () => () => true,
  round: (R) => { const mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2, rx = R.w / 2, rz = R.d / 2; return (x, z) => ((x - mx) / rx) ** 2 + ((z - mz) / rz) ** 2 <= 1.1; },
  oct: (R) => { const k = Math.max(1, Math.floor(Math.min(R.w, R.d) / 3.4)); return (x, z) => Math.min(x - R.x0, R.x1 - x) + Math.min(z - R.z0, R.z1 - z) >= k; },
  L: (R) => { const sx = R.corner & 1, sz = R.corner >> 1, hx = R.x0 + (R.w >> 1), hz = R.z0 + (R.d >> 1); return (x, z) => !((sx ? x > hx : x < hx) && (sz ? z > hz : z < hz)); },
  cross: (R) => { const mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2, ax = Math.max(1, R.w * 0.2), az = Math.max(1, R.d * 0.2); return (x, z) => Math.abs(x - mx) <= ax || Math.abs(z - mz) <= az; },
  apse: (R) => { const mx = (R.x0 + R.x1) / 2, rx = R.w / 2, cz = R.z0 + rx; return (x, z) => z >= cz || ((x - mx) / rx) ** 2 + ((z - cz) / rx) ** 2 <= 1.05; },
};

/** A planner over a zone's grid: the rooms put down so far, which tile is whose, the passages, doors and stairs. */
export function planner(c, o = {}) {
  return { c, rooms: [], occ: new Int16Array(c.N * c.N).fill(-1), corr: new Uint8Array(c.N * c.N), no: new Uint8Array(c.N * c.N), doors: [], stairs: [], links: [], ct: o.ct ?? T.FLOOR, gap: o.gap ?? 3 };
}
/** A room (not yet put down): `kind` one of rect round oct L cross apse; x0, z0 its top-left; w, d its size. */
export function room(P, kind, x0, z0, w, d, o = {}) {
  const R = { id: -1, kind, x0: Math.round(x0), z0: Math.round(z0), w, d, corner: o.corner ?? P.c.int(0, 3), h: o.h ?? 0, t: o.t ?? T.FLOOR, role: o.role || null, tiles: [], links: [], ...o };
  R.x1 = R.x0 + w - 1; R.z1 = R.z0 + d - 1;
  const m = (MASK[kind] || MASK.rect)(R);
  R.has = (x, z) => x >= R.x0 && x <= R.x1 && z >= R.z0 && z <= R.z1 && m(x, z);
  return R;
}
/** Is there room for it: rock all round, `gap` tiles of it at least, and the zone's edge kept clear. */
export function fits(P, R, gap = P.gap) {
  const c = P.c;
  if (!c.inside(R.x0, R.z0, 3) || !c.inside(R.x1, R.z1, 3)) return false;
  for (let z = R.z0 - gap; z <= R.z1 + gap; z++) for (let x = R.x0 - gap; x <= R.x1 + gap; x++) {
    if (!c.inMap(x, z)) return false;
    const i = c.I(x, z);
    if (P.occ[i] >= 0 || P.corr[i] || P.no[i] || c.type[i] !== T.VOID) return false;
  }
  return true;
}
/** Put a room down: its floor carved at its height, its tiles its own. */
export function put(P, R) {
  const c = P.c;
  R.id = P.rooms.length;
  for (let z = R.z0; z <= R.z1; z++) for (let x = R.x0; x <= R.x1; x++) if (R.has(x, z)) { floor(c, x, z, R.t, R.h); P.occ[c.I(x, z)] = R.id; R.tiles.push(c.I(x, z)); }
  R.area = R.tiles.length;
  // its middle: the room's own tile nearest the middle of its box
  const mx = (R.x0 + R.x1) / 2, mz = (R.z0 + R.z1) / 2;
  let best = R.tiles[0], bd = 1e9;
  for (const i of R.tiles) { const x = i % c.N, z = (i / c.N) | 0, d = (x - mx) ** 2 + (z - mz) ** 2; if (d < bd) { bd = d; best = i; } }
  R.cx = best % c.N; R.cz = (best / c.N) | 0;
  P.rooms.push(R);
  return R;
}
/** Try to put a room of this kind and size somewhere in `area` ({x0, z0, x1, z1}); the room, or null. */
export function scatter(P, kind, w, d, area, o = {}, tries = 50) {
  const c = P.c;
  for (let t = 0; t < tries; t++) {
    const x0 = c.int(area.x0, Math.max(area.x0, area.x1 - w + 1)), z0 = c.int(area.z0, Math.max(area.z0, area.z1 - d + 1));
    const R = room(P, kind, x0, z0, w, d, o);
    if (fits(P, R, o.gap ?? P.gap)) return put(P, R);
  }
  return null;
}
// how far apart two rooms are: the rock between their boxes
const apart = (A, B) => Math.max(0, B.x0 - A.x1, A.x0 - B.x1) + Math.max(0, B.z0 - A.z1, A.z0 - B.z1) + 0.15 * Math.hypot(A.cx - B.cx, A.cz - B.cz);

/** The tree of ways between the rooms (shortest first), and `loops` more put back where the tree goes the long way
 *  round. Pairs it must not join (`apartOk(A, B)` false) are left out. Returns [[A, B], ...]. */
export function tree(P, rooms, loops = 2, apartOk = () => true) {
  const n = rooms.length, inT = new Uint8Array(n), edges = [], adj = rooms.map(() => []), at = new Map(rooms.map((R, k) => [R.id, k]));
  if (!n) return edges;
  // (rooms already joined, a gallery to its bridge's far end, come into the tree together, at no cost)
  for (const [k, R] of rooms.entries()) for (const j of R.links) if (at.has(j)) adj[k].push(at.get(j));
  const take = (k) => { const q = [k]; inT[k] = 1; while (q.length) { const a = q.pop(); for (const b of adj[a]) if (!inT[b]) { inT[b] = 1; q.push(b); } } };
  take(0);
  for (;;) {
    let best = null, bd = Infinity;
    for (let a = 0; a < n; a++) if (inT[a]) for (let b = 0; b < n; b++) if (!inT[b] && apartOk(rooms[a], rooms[b])) { const d = apart(rooms[a], rooms[b]); if (d < bd) { bd = d; best = [a, b]; } }
    if (!best) break;
    edges.push(best); adj[best[0]].push(best[1]); adj[best[1]].push(best[0]); take(best[1]);
  }
  const hops = (a, b) => { const seen = new Int16Array(n).fill(-1), q = [a]; seen[a] = 0; for (let k = 0; k < q.length; k++) for (const j of adj[q[k]]) if (seen[j] < 0) { seen[j] = seen[q[k]] + 1; q.push(j); } return seen[b] < 0 ? 99 : seen[b]; };
  const extra = [];
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (!edges.some(([p, q]) => (p === a && q === b) || (p === b && q === a)) && apartOk(rooms[a], rooms[b])) extra.push([apart(rooms[a], rooms[b]), a, b]);
  extra.sort((x, y) => x[0] - y[0]);
  for (const [d, a, b] of extra) {
    if (loops <= 0 || d > 26) break;
    if (hops(a, b) < 4) continue;
    edges.push([a, b]); adj[a].push(b); adj[b].push(a); loops--;
  }
  return edges.map(([a, b]) => [rooms[a], rooms[b]]);
}

// the tiles along a way that turns at each of `pts` (axis-aligned runs)
function trace(pts) {
  const out = [];
  for (let k = 0; k + 1 < pts.length; k++) {
    const a = pts[k], b = pts[k + 1], sx = Math.sign(b.x - a.x), sz = Math.sign(b.z - a.z), ax = sx ? 'z' : 'x';
    let x = a.x, z = a.z;
    if (!out.length) out.push([x, z, ax]);
    while (x !== b.x || z !== b.z) { if (x !== b.x) x += sx; else z += sz; out.push([x, z, ax]); }
  }
  return out;
}
/** A passage from room A to room B, `hw` tiles either side of its middle line (0: one tile wide, 1: three), along
 *  whichever of a few shapes (straight, an L, a Z with its jog here or there) cuts through least that is not its own.
 *  `bend`: the chance it jogs even when it could run straight. Returns the passage's middle line, or null. */
export function link(P, A, B, o = {}) {
  const c = P.c, hw = o.hw ?? 1, t = o.t ?? P.ct, I = c.I;
  // (it leaves A from A's tile nearest B, and comes into B at B's tile nearest that: a ring or a gallery is left on
  // the side that faces where the passage goes, at the height the floor is there)
  const near = (R, p) => { let best = R.tiles[0], bd = Infinity; for (const i of R.tiles) { const d = (i % c.N - p.x) ** 2 + (((i / c.N) | 0) - p.z) ** 2; if (d < bd && !P.no[i] && !c.block[i]) { bd = d; best = i; } } return { x: best % c.N, z: (best / c.N) | 0 }; };
  const a = o.from || near(A, { x: B.cx, z: B.cz }), b = o.to || near(B, a);
  const cands = [];
  const ox0 = Math.max(A.x0, B.x0) + 1 + hw, ox1 = Math.min(A.x1, B.x1) - 1 - hw, oz0 = Math.max(A.z0, B.z0) + 1 + hw, oz1 = Math.min(A.z1, B.z1) - 1 - hw;
  const bend = c.r() < (o.bend ?? 0.35);
  if (ox1 >= ox0 && !bend) { const x = c.int(ox0, ox1); cands.push([{ x, z: a.z }, { x, z: b.z }]); }
  if (oz1 >= oz0 && !bend) { const z = c.int(oz0, oz1); cands.push([{ x: a.x, z }, { x: b.x, z }]); }
  cands.push([a, { x: b.x, z: a.z }, b], [a, { x: a.x, z: b.z }, b]);
  for (let k = 0; k < 3; k++) {
    const mx = Math.round(a.x + (b.x - a.x) * (0.25 + c.r() * 0.5)), mz = Math.round(a.z + (b.z - a.z) * (0.25 + c.r() * 0.5));
    if (Math.abs(b.x - a.x) > 4) cands.push([a, { x: mx, z: a.z }, { x: mx, z: b.z }, b]);
    if (Math.abs(b.z - a.z) > 4) cands.push([a, { x: a.x, z: mz }, { x: b.x, z: mz }, b]);
  }
  let best = null, bc = Infinity;
  for (const pts of cands) {
    const line = trace(pts);
    let cost = 0;
    for (const [x, z] of line) {
      if (!c.inside(x, z, 2)) { cost = Infinity; break; }
      const i = I(x, z), r = P.occ[i];
      if (P.no[i]) { cost = Infinity; break; }
      if (r >= 0 && r !== A.id && r !== B.id) { cost += 80; continue; }
      if (r === A.id || r === B.id) continue;
      if (P.corr[i]) { cost += 0.4; continue; }
      cost += 1;
      for (let dz = -hw - 1; dz <= hw + 1; dz++) for (let dx = -hw - 1; dx <= hw + 1; dx++) { const q = P.occ[I(x + dx, z + dz)]; if (q >= 0 && q !== A.id && q !== B.id) cost += 1.5; }
    }
    // (a straight one must touch both rooms)
    if (pts.length === 2 && (!line.some(([x, z]) => A.has(x, z)) || !line.some(([x, z]) => B.has(x, z)))) cost = Infinity;
    if (cost < bc) { bc = cost; best = line; }
  }
  if (!best || bc === Infinity) return null;
  // cut it: only rock and other passages are cut, never another room's floor; it climbs evenly from A's height to B's
  const own = (x, z) => A.has(x, z) || B.has(x, z);
  let k0 = best.findIndex(([x, z]) => !A.has(x, z)), k1 = best.length - 1;
  while (k1 > 0 && B.has(best[k1][0], best[k1][1])) k1--;
  if (k0 < 0) k0 = 0;
  const n = Math.max(1, k1 - k0 + 1), hA = o.hA ?? c.h[I(a.x, a.z)], hB = o.hB ?? c.h[I(b.x, b.z)];
  let last = null;
  best.forEach(([x, z, ax], k) => {
    if (own(x, z) && (k < k0 || k > k1)) return;
    const hh = k < k0 ? hA : k > k1 ? hB : Math.round(hA + (hB - hA) * (k - k0 + 1) / (n + 1));
    for (let dz = -hw; dz <= hw; dz++) for (let dx = -hw; dx <= hw; dx++) {
      const X = x + dx, Z = z + dz, i = I(X, Z);
      if (!c.inside(X, Z, 1) || P.occ[i] >= 0 || P.no[i]) continue;
      if (c.type[i] !== T.VOID && !P.corr[i]) continue;
      floor(c, X, Z, t, hh); P.corr[i] = 1;
    }
    if (last != null && hh !== last) P.stairs.push({ x, z, axis: ax, up: hh > last ? 1 : -1 });
    last = hh;
  });
  // the doorways: where it leaves A, and where it comes into B
  if (!o.hidden) {
    const d0 = best[k0], d1 = best[k1];
    if (d0 && !A.has(d0[0], d0[1]) && P.occ[c.I(d0[0], d0[1])] < 0) P.doors.push({ x: d0[0], z: d0[1], axis: d0[2], w: hw, a: A.id, b: B.id });
    if (d1 && k1 !== k0 && !B.has(d1[0], d1[1]) && P.occ[c.I(d1[0], d1[1])] < 0) P.doors.push({ x: d1[0], z: d1[1], axis: d1[2], w: hw, a: B.id, b: A.id });
  }
  A.links.push(B.id); B.links.push(A.id);
  P.links.push({ a: A.id, b: B.id, line: best, hidden: !!o.hidden, hw });
  return best;
}
/** How many rooms from `from` each room is, over the ways cut so far (rooms joined by a passage). */
export function hopsFrom(P, from) {
  const d = P.rooms.map(() => -1), q = [from.id];
  d[from.id] = 0;
  for (let k = 0; k < q.length; k++) for (const j of P.rooms[q[k]].links) if (d[j] < 0) { d[j] = d[q[k]] + 1; q.push(j); }
  return d;
}
/** Tiles of a room that stand clear of its walls by `m` and of its doorways: [[x, z], ...]. */
export function inner(P, R, m = 1) {
  const c = P.c, out = [];
  for (const i of R.tiles) {
    const x = i % c.N, z = (i / c.N) | 0;
    let ok = true;
    for (let dz = -m; dz <= m && ok; dz++) for (let dx = -m; dx <= m; dx++) if (!R.has(x + dx, z + dz)) { ok = false; break; }
    if (ok) out.push([x, z]);
  }
  return out;
}
/** The tiles of a room along its walls (a wall beside them, in D4), clear of doorways: [[x, z, dx, dz], ...] with
 *  dx, dz pointing at the wall. */
export function rim(P, R) {
  const c = P.c, out = [];
  for (const i of R.tiles) {
    const x = i % c.N, z = (i / c.N) | 0;
    for (const [dx, dz] of D4) {
      const j = c.I(x + dx, z + dz);
      if (c.type[j] === T.VOID && !P.corr[j]) { if (!P.doors.some((d) => Math.abs(d.x - x) + Math.abs(d.z - z) <= 2)) out.push([x, z, dx, dz]); break; }
    }
  }
  return out;
}

/** The way in at the south: a passage from (x, z) down to the zone's edge, its trigger tiles at the end, the mark of
 *  the way; returns the exit (whoever comes in stands at (x, z - 1)). */
export function wayIn(c, def, x, z, t = T.FLOOR) {
  const len = c.z1 - 1 - z, hh = c.h[c.I(x, z - 1)];
  rect(x - 1, z, x + 1, z + len, (X, Z) => floor(c, X, Z, t, hh));
  kit(c, 'exit_' + def.via, x, z + len, { solid: false, face: [0, 1], back: true });
  return addExit(c, def, [-1, 0, 1].map((a) => ({ x: x + a, z: z + len })), { x, z: z - 1 }, [0, -1]);
}
/** The way on at the north, out of room R at column x (from the room's topmost tile there up to the zone's edge). */
export function wayOut(c, def, R, x, t = T.FLOOR) {
  let z = R.z0;
  while (z <= R.z1 && !R.has(x, z)) z++;
  const hh = c.h[c.I(x, z)], len = z - 1 - (c.z0 + 1);
  rect(x - 1, z - 1 - len, x + 1, z - 1, (X, Z) => floor(c, X, Z, t, hh));
  kit(c, 'exit_' + def.via, x, z - 1 - len, { solid: false, face: [0, -1] });
  return addExit(c, def, [-1, 0, 1].map((a) => ({ x: x + a, z: z - 1 - len })), { x, z: z + 1 }, [0, 1]);
}
