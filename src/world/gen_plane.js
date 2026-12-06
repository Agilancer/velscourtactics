// The planes: ground hanging in nothing, each plane laid out its own way. The Threshold is a long stair of islands
// climbing to its arch; the Mourning Rift a cathedral broken into pieces (narthex, nave, transept, choir, apse) with
// its cloister off to the side; the Ashen Plane an archipelago in a sea of fire with the Stacks standing up out of it;
// the Still Water flat islands on a mirror joined by long jetties, the Lantern Field a scatter of islets; the Hollow
// Star shards at every height, mostly reached by the gates that carry you, round an orrery of rings; the Long Winter
// floes close together, bridged, and the column that froze on the road. Bridges curve, some are broken (a gate at
// either end of the break), some links are gates alone. Islands stand at different heights; a bridge climbs between.
import { vnoise } from '../core/util.js';
import { T } from './map.js';
import { N, D4, grid, rect, disc, floor, kit, light, fire, chest, flood, populate, seal, addExit } from './gen.js';

const PLAN = { threshold: 'stair', rift: 'nave', ashen: 'archipelago', mirror: 'jetties', star: 'shards', winter: 'floes' };
const backOf = (z) => z.exits.find((e) => e.back), onOf = (z) => z.exits.find((e) => !e.back);

export function genPlane(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I;
  const plan = zone.plan?.layout || PLAN[zone.biome] || ['stair', 'archipelago', 'shards', 'floes'][seed % 4];
  c.plan = plan;
  const sea = look.sea;
  if (sea) rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); c.keep[i] = 1; if (sea === 'lava') { c.type[i] = T.LAVA; c.h[i] = -3; } else { c.type[i] = T.WATER; c.h[i] = 0; } });
  const own = new Int16Array(N * N).fill(-1);                       // which island a tile is
  const isles = [], links = [];
  const X = (f) => Math.round(c.x0 + f * c.W), Zf = (f) => Math.round(c.z0 + f * c.D);
  // ---- the shapes ----
  const isle = (S) => {
    S.id = isles.length; S.tiles = []; S.h ??= 0;
    const R = Math.ceil(S.rad || Math.max(S.rx || 0, S.rz || 0, (S.w || 0) / 2, (S.d || 0) / 2)) + 3;
    const poly = S.shape === 'shard' ? Array.from({ length: S.k || 6 }, (_, k) => { const a = (k + r() * 0.6) / (S.k || 6) * Math.PI * 2; return [S.x + Math.cos(a) * S.rad * (0.65 + r() * 0.5), S.z + Math.sin(a) * S.rad * (0.65 + r() * 0.5)]; }) : null;
    const inPoly = (x, z) => { let inside = false; for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) { const [xa, za] = poly[a], [xb, zb] = poly[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) inside = !inside; } return inside; };
    for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
      const x = S.x + dx, z = S.z + dz;
      if (!c.inside(x, z, 3)) continue;
      const n = (vnoise(x * 0.33, z * 0.33, seed + 3) - 0.5) * (S.rough ?? 2.6);
      let inn;
      if (S.shape === 'rect') inn = Math.abs(dx) <= S.w / 2 + n * 0.4 && Math.abs(dz) <= S.d / 2 + n * 0.4;
      else if (S.shape === 'ellipse') inn = (dx / (S.rx + n * 0.5)) ** 2 + (dz / (S.rz + n * 0.5)) ** 2 <= 1;
      else if (S.shape === 'ring') { const d = Math.hypot(dx, dz); inn = d <= S.rad + n * 0.3 && d >= S.hole; if (inn && S.gaps) { const a = (Math.atan2(dz, dx) + Math.PI * 2) % (Math.PI * 2); inn = !S.gaps.some((g) => Math.abs(((a - g + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.22); } }
      else if (S.shape === 'shard') inn = inPoly(x, z);
      else inn = Math.hypot(dx, dz) <= S.rad + n;
      if (!inn) continue;
      const i = I(x, z);
      if (own[i] >= 0 && own[i] !== S.id) continue;
      own[i] = S.id; S.tiles.push(i);
      const d = Math.hypot(dx, dz) / Math.max(1, S.rad || S.rx || S.w / 2 || 4);
      floor(c, x, z, S.floor ?? (d < 0.42 ? T.FLOOR : vnoise(x * 0.2, z * 0.2, seed + 5) > 0.68 ? T.CAVE : T.GLOW), S.h); c.keep[i] = 0;
    }
    isles.push(S);
    return S;
  };
  // the tile of island A nearest a point
  const edgeOf = (A, p) => { let best = A.tiles[0], bd = Infinity; for (const i of A.tiles) { const d = (i % N - p.x) ** 2 + (((i / N) | 0) - p.z) ** 2; if (d < bd) { bd = d; best = i; } } return { x: best % N, z: (best / N) | 0 }; };
  const pad = (x, z) => { floor(c, x, z, T.FLOOR2, c.h[I(x, z)]); kit(c, 'warp', x, z, { solid: false }); light(c, x, z, c.h[I(x, z)] * 0.5 + 1.2, look.glow || 0xa080ff, 6, 1); };
  const warp = (a, b) => {
    // two gates, each carrying you to the step beside the other
    const nb = (p, q) => { for (const [dx, dz] of [[Math.sign(q.x - p.x), 0], [0, Math.sign(q.z - p.z)], ...D4]) { const j = I(p.x - dx, p.z - dz); if ((dx || dz) && own[j] >= 0 && !c.block[j]) return { x: p.x - dx, z: p.z - dz }; } return null; };
    const sa = nb(a, b), sb = nb(b, a);
    if (!sa || !sb) return false;
    pad(a.x, a.z); pad(b.x, b.z);
    c.warps.set(I(a.x, a.z), I(sb.x, sb.z)); c.warps.set(I(b.x, b.z), I(sa.x, sa.z));
    return true;
  };
  // a bridge from island A to island B: a curve (bend: how far its middle swings aside), `hw` either side of its line,
  // climbing evenly from A's height to B's; broken: its middle gone, a gate at either side of the gap; warp: gates only
  const bridge = (A, B, o = {}) => {
    const a = edgeOf(A, { x: B.x, z: B.z }), b = edgeOf(B, a), L = Math.hypot(b.x - a.x, b.z - a.z);
    if (o.warp || L < 1) { if (warp(edgeOf(A, b), edgeOf(B, a))) links.push({ a: A.id, b: B.id, warp: true }); return; }
    const bend = o.bend ?? (r() - 0.5) * 0.5, mx = (a.x + b.x) / 2 - (b.z - a.z) * bend, mz = (a.z + b.z) / 2 + (b.x - a.x) * bend;
    const hw = o.hw ?? 1, steps = Math.ceil(L * 2.2), gap = o.broken ? [0.42, 0.58] : null;
    const at = (t) => ({ x: (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * mx + t * t * b.x, z: (1 - t) * (1 - t) * a.z + 2 * (1 - t) * t * mz + t * t * b.z });
    const hA = c.h[I(a.x, a.z)], hB = c.h[I(b.x, b.z)];
    let ends = [null, null], prev = null;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      if (gap && t > gap[0] && t < gap[1]) continue;
      const p = at(t), hh = Math.round(hA + (hB - hA) * t), px = Math.round(p.x), pz = Math.round(p.z);
      const lay = (X, Z) => disc(X, Z, hw + 0.45, (x, z) => { const i = I(x, z); if (!c.inside(x, z, 2) || own[i] >= 0) return; floor(c, x, z, T.PLANK, hh); c.keep[i] = 0; c.road[i] = 1; own[i] = -2; });
      // (a step that went corner to corner gets the tile beside it, so it can be walked)
      if (prev && prev.x !== px && prev.z !== pz && !(gap && t > gap[0] && prev.t <= gap[0])) lay(px, prev.z);
      lay(px, pz); prev = { x: px, z: pz, t };
      if (gap) { if (t <= gap[0]) ends[0] = { x: Math.round(p.x), z: Math.round(p.z) }; else if (!ends[1]) ends[1] = { x: Math.round(p.x), z: Math.round(p.z) }; }
    }
    (c.bridges ||= []).push({ a: { x: a.x, z: a.z, h: hA }, b: { x: b.x, z: b.z, h: hB }, mid: { x: mx, z: mz }, w: hw * 2 + 1, broken: !!gap });
    if (gap && ends[0] && ends[1]) { own[I(ends[0].x, ends[0].z)] = A.id; own[I(ends[1].x, ends[1].z)] = B.id; pad(ends[0].x, ends[0].z); pad(ends[1].x, ends[1].z); const sa = at(gap[0] - 2 / steps), sb = at(gap[1] + 2 / steps); c.warps.set(I(ends[0].x, ends[0].z), I(Math.round(sb.x), Math.round(sb.z))); c.warps.set(I(ends[1].x, ends[1].z), I(Math.round(sa.x), Math.round(sa.z))); }
    links.push({ a: A.id, b: B.id });
  };
  // ---- the layouts ----
  let first, last, mid, extra = [];
  const W = c.W, D = c.D;
  if (plan === 'stair') {
    // (each landing a step higher than the last, and each landing two treads itself, its far half a step up)
    const n = 7, ph = r() * 6.28, amp = 0.22 + r() * 0.06;
    const main = [];
    for (let k = 0; k < n; k++) { const t = k / (n - 1); main.push(isle({ x: X(0.5 + Math.sin(t * Math.PI * (1.2 + r() * 0.5) + ph) * amp), z: Zf(0.9 - t * 0.78), rad: k === n - 1 ? 13 : k === 0 ? 9 : 9.5 + r() * 2.5, shape: k === 3 ? 'ellipse' : 'disc', rx: 19, rz: 11, h: k * 2, role: k === 0 ? 'first' : k === n - 1 ? 'arena' : k === 3 ? 'mid' : 'way' })); }
    for (const S of main.slice(1, -1)) for (const i of S.tiles) if (((i / N) | 0) < S.z) c.h[i] = S.h + 1;
    for (let k = 0; k + 1 < n; k++) bridge(main[k], main[k + 1], { hw: 2, bend: (r() - 0.5) * 0.3 });
    for (const k of [1, 2, 4, 5]) { const M = main[k], s = M.x > c.cx ? -1 : 1, S = isle({ x: M.x + s * c.int(22, 28), z: M.z + c.int(-8, 8), rad: 6.5 + r() * 2, h: M.h + (k % 2 ? 0 : 3), role: 'side' }); if (S.tiles.length > 30) bridge(M, S, k % 2 ? { hw: 0, bend: 0.35 } : { warp: true }); else S.dead = true; }
    first = main[0]; last = main[n - 1]; mid = main[3];
  } else if (plan === 'nave') {
    const ax = X(0.5 + (r() - 0.5) * 0.12), z = (f) => Zf(f);
    const narthex = isle({ x: ax, z: z(0.86), shape: 'rect', w: 15, d: 8, h: 0, role: 'first', rough: 1.6 });
    const naves = [0.73, 0.61, 0.49].map((f, k) => isle({ x: ax, z: z(f), shape: 'rect', w: 13, d: 12, h: k, role: 'way', rough: 1.6 }));
    const transept = isle({ x: ax, z: z(0.36), shape: 'rect', w: Math.min(W - 16, 41), d: 9, h: 3, role: 'way', rough: 1.6 });
    const choir = isle({ x: ax, z: z(0.25), shape: 'rect', w: 13, d: 10, h: 3, role: 'way', rough: 1.6 });
    const apse = isle({ x: ax, z: z(0.12), rad: 10, h: 4, role: 'arena', rough: 1.4 });
    const chain = [narthex, ...naves, transept, choir, apse];
    for (let k = 0; k + 1 < chain.length; k++) bridge(chain[k], chain[k + 1], { hw: k === 2 ? 0 : 1, bend: 0, broken: k === 1 });
    // the cloister: a square walk round an open garth, off one arm of the transept; chapels off the nave
    const s = r() < 0.5 ? -1 : 1, cx2 = ax + s * Math.round(Math.min(W / 2 - 16, 34)), cz2 = Math.round((naves[2].z + naves[1].z) / 2);
    const clo = isle({ x: cx2, z: cz2, shape: 'rect', w: 21, d: 19, h: 2, role: 'mid', rough: 1 });
    for (const i of clo.tiles) { const x = i % N, zz = (i / N) | 0; if (Math.abs(x - cx2) <= 5 && Math.abs(zz - cz2) <= 4) { c.type[i] = T.VOID; c.block[i] = 1; c.keep[i] = 1; own[i] = -1; } }
    clo.tiles = clo.tiles.filter((i) => own[i] === clo.id);
    bridge(transept, clo, { hw: 1, bend: 0.2 });
    for (const [k, N2] of naves.entries()) { const S = isle({ x: ax - s * c.int(17, 21), z: N2.z, rad: 5, h: N2.h, role: 'side', shape: k === 1 ? 'shard' : 'disc' }); bridge(N2, S, k === 1 ? { warp: true } : { hw: 0, bend: 0.25 }); }
    first = narthex; last = apse; mid = clo;
  } else if (plan === 'archipelago' || plan === 'floes') {
    // islets thrown over the whole of it, a way picked through them from the south to the north
    const fl = plan === 'floes', want = fl ? 26 : 22, gapMin = fl ? 4 : 6;
    const st = isle({ x: X(0.5 + (r() - 0.5) * 0.3), z: Zf(0.9), rad: 8.5, h: 0, role: 'first' });
    const end = isle({ x: X(0.5 + (r() - 0.5) * 0.3), z: Zf(0.11), rad: 12, h: fl ? 0 : 2, role: 'arena' });
    const pts = [];
    for (let t = 0; t < 1400 && pts.length < want; t++) {
      const rad = fl ? 5 + r() * 4 : 4 + r() * 3.5, x = c.int(c.x0 + 8, c.x1 - 8), z = c.int(c.z0 + 22, c.z1 - 20);
      if ([st, end, ...pts].some((p) => Math.hypot(p.x - x, p.z - z) < (p.rad || 6) + rad + gapMin)) continue;
      pts.push({ x, z, rad });
    }
    const small = pts.map((p) => isle({ ...p, h: fl ? 0 : c.pick([0, 0, 1, 2]), role: 'way', shape: fl ? 'shard' : 'disc', k: 7 }));
    // the stacks: a knot of the islets raised high, climbed to by ramps
    if (!fl) { const s0 = small.slice().sort((a, b) => Math.hypot(a.x - c.cx, a.z - c.cz) - Math.hypot(b.x - c.cx, b.z - c.cz)); s0.slice(0, 4).forEach((S, k) => { S.h = 4 + k * 2; for (const i of S.tiles) c.h[i] = S.h; S.role = k ? 'stack' : 'mid'; }); }
    const all = [st, ...small, end];
    // join each to its two nearest (fewer for the fire), the way through and some loops
    const done = new Set();
    for (const A of all) {
      const near = all.filter((B) => B !== A).sort((p, q) => Math.hypot(p.x - A.x, p.z - A.z) - Math.hypot(q.x - A.x, q.z - A.z)).slice(0, fl ? 3 : 2);
      for (const B of near) { const key = Math.min(A.id, B.id) + ':' + Math.max(A.id, B.id); if (done.has(key) || Math.hypot(B.x - A.x, B.z - A.z) > (fl ? 30 : 34)) continue; done.add(key); bridge(A, B, { hw: fl ? 1 : r() < 0.5 ? 0 : 1, bend: (r() - 0.5) * 0.7, broken: !fl && r() < 0.15 }); }
    }
    first = st; last = end; mid = fl ? null : small.find((S) => S.role === 'mid');
    if (fl) {
      // the column that stopped: a long floe up the middle, the frozen on it
      const col = isle({ x: X(0.5 + (r() - 0.5) * 0.2), z: Zf(0.5), shape: 'rect', w: 5, d: 30, h: 0, role: 'mid', rough: 1 });
      const near = all.filter((B) => B !== col).sort((p, q) => Math.hypot(p.x - col.x, p.z - col.z) - Math.hypot(q.x - col.x, q.z - col.z)).slice(0, 3);
      for (const B of near) bridge(col, B, { hw: 1, bend: 0.1 });
      mid = col;
    }
  } else if (plan === 'jetties') {
    // flat islands just clear of the mirror, joined by long straight jetties; the lantern islets; the Eye
    const st = isle({ x: X(0.3 + r() * 0.4), z: Zf(0.9), rad: 8, h: 1, role: 'first' });
    const hubs = [st];
    let x = st.x, z = st.z;
    for (let k = 0; k < 4; k++) {
      const vert = k % 2 === 0, nx = vert ? x : Math.max(c.x0 + 18, Math.min(c.x1 - 18, x + (x < c.cx ? 1 : -1) * c.int(26, 40))), nz = vert ? z - c.int(24, 30) : z;
      const H = isle({ x: nx, z: nz, shape: k % 2 ? 'rect' : 'disc', rad: 7, w: 14, d: 10, h: 1, role: 'way' });
      if (H.tiles.length < 40) break;
      bridge(hubs[hubs.length - 1], H, { hw: 1, bend: 0 });
      hubs.push(H); x = nx; z = nz;
    }
    const eye = isle({ x: X(0.5), z: Zf(0.13), rad: 13, h: 1, role: 'arena' });
    bridge(hubs[hubs.length - 1], eye, { hw: 1, bend: 0 });
    disc(eye.x, eye.z - 1, 4.2, (x2, z2) => { const i = I(x2, z2); c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = 0; own[i] = -1; });
    eye.tiles = eye.tiles.filter((i) => own[i] === eye.id);
    // the lantern field: islets the size of a boat, stepping stones between
    const lx = hubs[2]?.x ?? c.cx, lz = hubs[2]?.z ?? c.cz, s = lx < c.cx ? 1 : -1, field = [];
    for (let t = 0; t < 300 && field.length < 12; t++) { const px = lx + s * c.int(14, 40), pz = lz + c.int(-16, 16); if (!c.inside(px, pz, 6) || [...isles, ...field].some((p) => Math.hypot(p.x - px, p.z - pz) < (p.rad || 7) + 5)) continue; field.push(isle({ x: px, z: pz, rad: 2.4, h: 1, role: 'lantern', rough: 0.6 })); }
    const fa = [hubs[2] || hubs[1], ...field];
    for (let k = 1; k < fa.length; k++) { const B = fa[k], A = fa.slice(0, k).sort((p, q) => Math.hypot(p.x - B.x, p.z - B.z) - Math.hypot(q.x - B.x, q.z - B.z))[0]; bridge(A, B, { hw: 0, bend: 0 }); }
    for (const F of field) fire(c, F.x, F.z, 'lamp', { reach: 6, color: look.glow });
    // side islands at the ends of jetties going nowhere else
    for (const H of hubs.slice(1, 4)) { const s2 = H.x < c.cx ? -1 : 1, S = isle({ x: H.x + s2 * c.int(20, 26), z: H.z - c.int(4, 10), rad: 5.5, h: 1, role: 'side' }); if (S.tiles.length > 30) bridge(H, S, { hw: 0, bend: 0 }); }
    first = st; last = eye; mid = field[0] ? { x: field[0].x, z: field[0].z, role: 'mid' } : hubs[2];
    extra = field;
  } else {
    // shards: islands of every height and shape, most reached by gates, round an orrery of rings
    const st = isle({ x: X(0.5 + (r() - 0.5) * 0.3), z: Zf(0.9), rad: 8.5, h: 0, role: 'first', shape: 'shard', k: 7 });
    const core = isle({ x: X(0.5 + (r() - 0.5) * 0.3), z: Zf(0.12), rad: 12, h: 6, role: 'arena', shape: 'shard', k: 9, rough: 1 });
    const ox = X(0.5 + (r() - 0.5) * 0.2), oz = Zf(0.5);
    const hub = isle({ x: ox, z: oz, rad: 5, h: 4, role: 'mid', rough: 0.6 });
    const ring1 = isle({ x: ox, z: oz, shape: 'ring', rad: 11, hole: 8.5, h: 4, gaps: [0.3, 2.4, 4.4], role: 'way', rough: 0.6 });
    const ring2 = isle({ x: ox, z: oz, shape: 'ring', rad: 17.5, hole: 15, h: 6, gaps: [1.3, 3.5, 5.6], role: 'way', rough: 0.6 });
    bridge(hub, ring1, { hw: 1, bend: 0 }); bridge(ring1, ring2, { hw: 1, bend: 0 });
    const pts = [];
    for (let t = 0; t < 900 && pts.length < 12; t++) { const rad = 5 + r() * 4, x = c.int(c.x0 + 9, c.x1 - 9), z = c.int(c.z0 + 22, c.z1 - 20); if ([st, core, ring2, ...pts].some((p) => Math.hypot(p.x - x, p.z - z) < (p.rad || 8) + rad + 6)) continue; pts.push({ x, z, rad }); }
    const shards = pts.map((p) => isle({ ...p, h: c.pick([0, 2, 4, 6, 8, 10]), shape: 'shard', role: 'way', k: c.int(5, 8) }));
    // the way: start to the nearest shards by bridge where they are close, by gate where not; the rings; the core
    const all = [st, ...shards, ring2, core];
    const done = new Set();
    for (const A of all) {
      const near = all.filter((B) => B !== A).sort((p, q) => Math.hypot(p.x - A.x, p.z - A.z) - Math.hypot(q.x - A.x, q.z - A.z)).slice(0, 2);
      for (const B of near) { const key = Math.min(A.id, B.id) + ':' + Math.max(A.id, B.id); if (done.has(key)) continue; done.add(key); const L = Math.hypot(B.x - A.x, B.z - A.z) - (A.rad || 8) - (B.rad || 8); bridge(A, B, L < 14 && Math.abs(A.h - B.h) <= L ? { hw: 1, bend: (r() - 0.5) * 0.8 } : { warp: true }); }
    }
    first = st; last = core; mid = hub;
  }
  // ---- what stands on them ----
  const free = (x, z) => { const i = I(x, z); return own[i] >= 0 && !c.block[i] && !c.road[i]; };
  const spot = (S, dx, dz) => { for (let k = 0; k < 8; k++) { const x = S.x + dx + (k % 3) - 1, z = S.z + dz + ((k / 3) | 0) - 1; if (free(x, z)) return { x, z }; } return null; };
  const light2 = look.crystal ? 'crystal' : 'brazier';
  for (const S of isles) {
    const p = spot(S, 3, -3);
    if (S.role === 'side' || S.role === 'stack' && S.tiles.length > 40) { const q = spot(S, 0, -2); if (q) S.chestAt = q; if (p) fire(c, p.x, p.z, light2); const st2 = spot(S, -2, 2); if (st2) kit(c, 'statue', st2.x, st2.z, {}); }
    else if (S.role === 'way' && S.tiles.length > 50 && p) { fire(c, p.x, p.z, light2); const o = spot(S, -3, 2); if (o) kit(c, look.crystal ? 'crystal' : 'obelisk', o.x, o.z, { h: 2.4 }); }
  }
  if (plan === 'nave') for (const S of isles.filter((q) => q.shape === 'rect' && q.role === 'way')) for (let z = S.z - (S.d >> 1) + 1; z <= S.z + (S.d >> 1) - 1; z += 3) for (const s of [-1, 1]) { const x = S.x + s * ((S.w >> 1) - 1); if (free(x, z)) kit(c, 'pillar', x, z, { h: 3.4, broken: (x + z) % 3 === 0 }); }
  if (plan === 'floes' && mid) for (let z = mid.z - 13; z <= mid.z + 13; z += 2) { const x = mid.x + ((z >> 1) % 2 ? -1 : 1); if (free(x, z)) kit(c, 'statue', x, z, { rot: Math.PI }); }
  if (plan === 'stair' && mid) for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { const x = mid.x + s * 4, z = mid.z - 4 + k * 3; if (free(x, z)) kit(c, 'obelisk', x, z, { h: 1.8 }); }
  // the arena: a ring of columns, fire at its quarters
  const A = last, ac = { x: A.x, z: plan === 'jetties' ? A.z + 6 : A.z };
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.28 + 0.26, x = Math.round(ac.x + Math.cos(a) * 8.6), z = Math.round(ac.z + Math.sin(a) * 8.6); if (free(x, z) && Math.abs(x - ac.x) > 1) (k % 3 === 1 ? fire(c, x, z, light2, { big: 1 }) : kit(c, 'pillar', x, z, { h: 3.2, broken: k % 4 === 0 })); }
  c.arena = { x: ac.x, z: ac.z, r: plan === 'jetties' ? 6 : 8, kind: plan }; c.pois.arena = { ...ac };
  c.pois.first = { x: first.x, z: first.z }; c.pois.mid = mid ? { x: mid.x, z: mid.z } : { x: c.cx, z: c.cz };
  // the waystone, and lights on the first island
  c.waystone = spot(first, 4, -2) || { x: first.x + 2, z: first.z }; c.block[I(c.waystone.x, c.waystone.z)] = 1;
  for (const s of [-1, 1]) { const q = spot(first, s * 3, -4); if (q) fire(c, q.x, q.z, light2); }
  // trees of a sort
  const kinds = look.trees || [];
  if (kinds.length) for (let k = 0; k < 700; k++) { const x = c.int(c.x0 + 3, c.x1 - 3), z = c.int(c.z0 + 3, c.z1 - 3), i = I(x, z); if (c.block[i] || c.road[i] || c.type[i] !== T.GLOW || own[i] < 0 || r() > look.dens * 3 || Math.hypot(x - ac.x, z - ac.z) < 10 || Math.hypot(x - first.x, z - first.z) < 5) continue; c.trees.push({ id: c.trees.length, x, z, size: 1, kind: c.pick(kinds)[0], v: Math.floor(r() * 4), rot: r() * 6.28, tall: 0.85 + r() * 0.35 }); c.block[i] = 2; }
  // the gates in and on: at the near tip of the first island and the far tip of the last
  const gate = (def, S, dz) => {
    let z = S.z; while (own[I(S.x, z + dz)] === S.id) z += dz;
    z -= dz * 2;
    rect(S.x - 1, Math.min(z, z + dz * 2), S.x + 1, Math.max(z, z + dz * 2), (x, zz) => { floor(c, x, zz, T.FLOOR2, S.h); own[I(x, zz)] = S.id; });
    kit(c, 'exit_' + def.via, S.x, z + dz, { solid: false, face: [0, dz], back: !!def.back });
    light(c, S.x, z + dz, S.h * 0.5 + 1.6, look.glow || 0xa080ff, 8, 1.3);
    return addExit(c, def, [-1, 0, 1].map((a) => ({ x: S.x + a, z: z + dz })), { x: S.x, z: z - dz * 2 }, [0, -dz]);
  };
  const back = gate(backOf(zone), first, 1);
  if (onOf(zone)) gate(onOf(zone), last, -1);
  flood(c, back.spawn);
  // the chests: on the islands off the way, and a few more where the way is longest
  for (const S of isles) if (S.chestAt && c.reach[I(S.chestAt.x, S.chestAt.z)]) chest(c, S.chestAt.x, S.chestAt.z);
  const byFar = isles.filter((S) => S.role === 'way' || S.role === 'lantern' || S.role === 'mid').sort((p, q) => (c.dist[I(q.x, q.z)] || 0) - (c.dist[I(p.x, p.z)] || 0));
  for (const S of byFar) { if (c.chests.length >= 8) break; const q = spot(S, -2, -3); if (q && c.reach[I(q.x, q.z)] && !c.chests.some((h) => Math.hypot(h.x - q.x, h.z - q.z) < 12)) chest(c, q.x, q.z); }
  flood(c, back.spawn);
  for (const S of isles) S.fight = S.role !== 'first' && S.role !== 'lantern' && S.tiles.length > 40;
  c.roomList = isles.map((S) => ({ id: S.id, role: S.role, x0: S.x, z0: S.z, cx: S.x, cz: S.z, h: S.h, tiles: S.tiles, area: S.tiles.length, fight: S.fight, packs: S.tiles.length > 260 ? 2 : 1 }));
  void extra;
  populate(c, { packs: zone.packs || 22, gap: 9, clear: 12, rooms: c.roomList, where: (x, z, i) => !c.road[i] });
  return seal(c);
}
