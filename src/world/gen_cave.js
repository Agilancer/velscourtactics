// The caves: chambers where the rock gave, joined by the tunnels something wore between them. How many chambers,
// where and how big are the zone's own (its seed's), and each kind of cave is shaped its own way: the Deeps a fall of
// ice in terraces, chambers stepping down to cold pools; the Warrens a burrow of many small dens on narrow runs with
// the market in a dug hall; Sporehold a few great round gardens on wide wet tunnels, the nursery in a flooded one.
// The chambers are rooms to populate (the dead keep to some, the rest are quiet), and the tunnels' blind ends and the
// hidden pockets off them hold the loot.
import { vnoise } from '../core/util.js';
import { T } from './map.js';
import { N, D4, D8, fbm, grid, floor, disc, rect, kit, fire, chest, fixSteps, flood, populate, seal, addExit, wallUp } from './gen.js';

// how each kind of cave goes: chambers (how many, their radii), heights to pick from, tunnel width, extra loops
const PLANS = {
  // (and the chamber the way comes into: its size, where the waystone stands in it, its lights)
  falls: { n: [9, 12], rad: [5, 10], hs: [0, 0, 2, 4, -2, -4], wide: 1.6, loops: 3, water: 0.7, entry: { rad: 7.5, way: [-4, -3], fires: [[3, -4], [5, 1]] } },
  burrow: { n: [15, 19], rad: [3.5, 7], hs: [0, 0, 0, 1, -1, 2], wide: 1.1, loops: 5, water: 0.8, entry: { rad: 4.5, way: [2, -2], fires: [[-3, 0]], torch: true } },
  garden: { n: [7, 9], rad: [8, 12.5], hs: [0, 0, 2, -2], wide: 2.3, loops: 2, water: 0.66, entry: { rad: 8.5, way: [0, -5], fires: [], ring: true } },
  hollow: { n: [8, 11], rad: [5, 10], hs: [0, 0, 2, -2], wide: 1.6, loops: 3, water: 0.74, entry: { rad: 6, way: [3, -2], fires: [[-4, 2], [4, 2]] } },
};
const CAVE_PLAN = { icecave: 'falls', warren: 'burrow', fungal: 'garden' };
const backOf = (z) => z.exits.find((e) => e.back), onOf = (z) => z.exits.find((e) => !e.back);

export function genCave(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I;
  const plan = zone.plan?.layout || CAVE_PLAN[zone.biome] || ['falls', 'burrow', 'garden', 'hollow'][seed % 4], L = PLANS[plan];
  c.plan = plan;
  const open = new Uint8Array(N * N), hold = new Uint8Array(N * N), at = new Int16Array(N * N).fill(-1), hAt = new Int8Array(N * N);
  const lump = (x, z) => (vnoise(x * 0.45, z * 0.45, seed + 3) - 0.5) * 1.8;
  // ---- the chambers: the way in at the south, the lord's at the north, the rest wherever they fall ----
  const ch = [];
  const add = (x, z, rad, o = {}) => { const C = { id: ch.length, x, z, rad, h: 0, links: [], role: 'way', ...o }; ch.push(C); return C; };
  const EN = L.entry, entry = add(c.int(c.x0 + 22, c.x1 - 22), c.z1 - 6 - Math.ceil(EN.rad), EN.rad, { role: 'entry' });
  const arena = add(c.int(c.x0 + 24, c.x1 - 24), c.z0 + 19, 11, { role: 'arena' });
  const want = c.int(L.n[0], L.n[1]);
  for (let t = 0; t < 4000 && ch.length < want + 2; t++) {
    const rad = L.rad[0] + r() * (L.rad[1] - L.rad[0]), x = c.int(c.x0 + 6 + Math.ceil(rad), c.x1 - 6 - Math.ceil(rad)), z = c.int(c.z0 + 10 + Math.ceil(rad), c.z1 - 8 - Math.ceil(rad));
    if (ch.some((C) => Math.hypot(C.x - x, C.z - z) < C.rad + rad + (plan === 'burrow' ? 5 : 7))) continue;
    add(x, z, rad);
  }
  // (what each is for: the pool in a big one in the middle of it all, the side chamber off toward an edge)
  const mids = ch.filter((C) => C.role === 'way');
  const pool = mids.slice().sort((a, b) => Math.hypot(a.x - c.cx, a.z - c.cz) / a.rad - Math.hypot(b.x - c.cx, b.z - c.cz) / b.rad)[0];
  pool.role = 'pool';
  const side = mids.filter((C) => C !== pool).sort((a, b) => (Math.abs(b.x - c.cx) + b.rad * 2) - (Math.abs(a.x - c.cx) + a.rad * 2))[0];
  side.role = 'side';
  for (const C of ch) if (C.role === 'way' || C.role === 'side' || C.role === 'pool') C.h = c.pick(L.hs);
  // ---- the tunnels: a tree over the chambers by the nearest, then some loops ----
  const gapOf = (A, B) => Math.hypot(A.x - B.x, A.z - B.z) - A.rad - B.rad;
  const edges = [], inT = new Set([entry.id]);
  while (inT.size < ch.length) {
    let best = null;
    for (const A of ch) if (inT.has(A.id)) for (const B of ch) if (!inT.has(B.id)) { if (B === arena && A.role === 'entry') continue; const d = gapOf(A, B); if (!best || d < best[0]) best = [d, A, B]; }
    if (!best) break;
    edges.push([best[1], best[2]]); best[1].links.push(best[2].id); best[2].links.push(best[1].id); inT.add(best[2].id);
  }
  const hops = (a, b) => { const seen = new Map([[a.id, 0]]), q = [a.id]; for (let k = 0; k < q.length; k++) for (const n of ch[q[k]].links) if (!seen.has(n)) { seen.set(n, seen.get(q[k]) + 1); q.push(n); } return seen.get(b.id) ?? 99; };
  const cand = [];
  for (const A of ch) for (const B of ch) if (A.id < B.id && !A.links.includes(B.id) && gapOf(A, B) < 26) cand.push([gapOf(A, B), A, B]);
  cand.sort((a, b) => a[0] - b[0]);
  let loops = 0;
  for (const [, A, B] of cand) { if (loops >= L.loops) break; if (hops(A, B) < 4) continue; edges.push([A, B]); A.links.push(B.id); B.links.push(A.id); loops++; }
  // ---- carve ----
  for (const C of ch) disc(C.x, C.z, C.rad + 2, (x, z, d) => { if (!c.inside(x, z, 4) || d > C.rad + lump(x, z) * (C.role === 'arena' ? 0.5 : 1)) return; const i = I(x, z); open[i] = 1; hold[i] = 1; if (at[i] < 0) { at[i] = C.id; hAt[i] = C.h; } });
  const tunnel = (A, B, wide) => {
    let x = A.x, z = A.z, guard = 0;
    const L0 = Math.hypot(B.x - A.x, B.z - A.z) || 1;
    while ((Math.abs(x - B.x) > 1 || Math.abs(z - B.z) > 1) && guard++ < 800) {
      const dx = B.x - x, dz = B.z - z, ang = Math.atan2(dz, dx) + (vnoise(x * 0.09, z * 0.09, seed + 5 + A.id) - 0.5) * 2;
      x += Math.cos(ang) * 0.9; z += Math.sin(ang) * 0.9;
      const t = 1 - Math.hypot(B.x - x, B.z - z) / L0, hh = Math.round(A.h + (B.h - A.h) * Math.max(0, Math.min(1, t)));
      disc(Math.round(x), Math.round(z), wide + vnoise(x * 0.3, z * 0.3, seed + 6) * 0.8, (X, Z) => { if (!c.inside(X, Z, 4)) return; const i = I(X, Z); open[i] = 1; hold[i] = 1; if (at[i] < 0) hAt[i] = hh; });
    }
  };
  for (const [A, B] of edges) tunnel(A, B, B === arena || A === arena ? L.wide + 0.5 : L.wide);
  // blind runs off the tunnels, a few with a pocket at the end
  const spurs = [];
  for (let k = 0; k < 7; k++) {
    const C = ch[c.int(0, ch.length - 1)];
    if (C === arena || C === entry) continue;
    const a = r() * 6.28, len = 10 + r() * 12, end = { x: Math.round(C.x + Math.cos(a) * (C.rad + len)), z: Math.round(C.z + Math.sin(a) * (C.rad + len)) };
    if (!c.inside(end.x, end.z, 7) || ch.some((D) => D !== C && Math.hypot(D.x - end.x, D.z - end.z) < D.rad + 6)) continue;
    const E = { id: -1, x: end.x, z: end.z, rad: 2.5, h: C.h };
    tunnel(C, E, 0.9);
    disc(E.x, E.z, 2.4, (x, z) => { if (c.inside(x, z, 4)) { const i = I(x, z); open[i] = 1; hold[i] = 1; hAt[i] = C.h; } });
    spurs.push(E);
  }
  // (the walls not left smooth: the rock at the edge of what was carved crumbles in, or falls away into alcoves)
  const fr = new Uint8Array(N * N);
  for (let z = c.z0 + 4; z <= c.z1 - 4; z++) for (let x = c.x0 + 4; x <= c.x1 - 4; x++) { const i = I(x, z); if (hold[i]) continue; if (D8.some(([dx, dz]) => hold[I(x + dx, z + dz)]) || D8.some(([dx, dz]) => hold[I(x + dx * 2, z + dz * 2)])) { fr[i] = 1; open[i] = r() < 0.42 ? 1 : 0; } }
  for (let it = 0; it < 3; it++) { const nx = open.slice(); for (let z = c.z0 + 4; z <= c.z1 - 4; z++) for (let x = c.x0 + 4; x <= c.x1 - 4; x++) { const i = I(x, z); if (!fr[i]) continue; let n = 0; for (const [dx, dz] of D8) n += open[I(x + dx, z + dz)]; nx[i] = n >= 5 || (n === 4 && open[i]) ? 1 : 0; } open.set(nx); }
  // ---- the floor ----
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z);
    if (!open[i]) return;
    let hh = hAt[i];
    if (!hold[i]) { let best = 99; for (const [dx, dz] of D8) { const j = I(x + dx, z + dz); if (hold[j] && Math.abs(hAt[j]) < Math.abs(best)) best = hAt[j]; } hh = best === 99 ? 0 : best; }
    const n = fbm(x, z, seed + 9, 0.06), lift = !hold[i] && n > 0.62 ? 1 : 0;
    floor(c, x, z, vnoise(x * 0.14, z * 0.14, seed + 11) > 0.6 ? T.FLOOR : T.CAVE, hh + lift);
    if (!hold[i] && vnoise(x * 0.12, z * 0.12, seed + 13) > L.water && !lift) { c.type[i] = T.WATER; c.block[i] = 1; }
  });
  // what each kind makes of its chambers
  const inC = (C, f) => disc(C.x, C.z, C.rad + 1, (x, z, d) => { const i = I(x, z); if (at[i] === C.id && !c.block[i]) f(x, z, i, d); });
  if (plan === 'falls') {
    // the falls: the pool chamber's far half climbs in two ledges of ice; a chamber or two more stepped the same way
    for (const C of [pool, ...ch.filter((q) => q.role === 'way' && q.rad > 7).slice(0, 2)]) { const s = r() < 0.5 ? -1 : 1; inC(C, (x, z, i) => { const v = (z - C.z) * s; if (v < -C.rad * 0.25) c.h[i] = C.h + (v < -C.rad * 0.6 ? 4 : 2); }); C.terraced = true; }
  }
  inC(pool, (x, z, i, d) => { if (d < pool.rad * 0.42 + (vnoise(x * 0.6, z * 0.6, seed + 15) - 0.5)) { c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = pool.h - (plan === 'falls' ? 0 : 0); } });
  if (plan === 'garden') for (const C of ch.filter((q) => q.role === 'way' && q.rad > 9)) inC(C, (x, z, i, d) => { if (d < 2.2) { c.type[i] = T.WATER; c.block[i] = 1; } });
  disc(arena.x, arena.z, 7.2, (x, z, d) => { const i = I(x, z); if (open[i]) { c.type[i] = d < 3 ? T.FLOOR : T.CAVE; c.h[i] = 0; c.block[i] = 0; } });
  fixSteps(c);
  // ---- the mouths; then only what the way in can reach is kept ----
  const mouthIn = (def, x) => { let z = c.z1 - 2; while (z > entry.z && at[I(x, z)] !== entry.id) z--; const hh = c.h[I(x, z)], len = c.z1 - 1 - (z + 1); rect(x - 1, z + 1, x + 1, c.z1 - 1, (X, Z) => floor(c, X, Z, T.CAVE, hh)); kit(c, 'exit_' + def.via, x, c.z1 - 1, { solid: false, face: [0, 1], back: true }); void len; return addExit(c, def, [-1, 0, 1].map((a) => ({ x: x + a, z: c.z1 - 1 })), { x, z }, [0, -1]); };
  const back = mouthIn(backOf(zone), entry.x);
  if (onOf(zone)) {
    // the way on: out of the lord's chamber at the north, by a short run to the zone's edge
    let z = c.z0 + 2; while (z < arena.z && at[I(arena.x + 4, z)] !== arena.id) z++;
    const x = arena.x + 4, hh = c.h[I(x, z)];
    rect(x - 1, c.z0 + 1, x + 1, z - 1, (X, Z) => floor(c, X, Z, T.CAVE, hh));
    kit(c, 'exit_' + onOf(zone).via, x, c.z0 + 1, { solid: false, face: [0, -1] });
    addExit(c, onOf(zone), [-1, 0, 1].map((a) => ({ x: x + a, z: c.z0 + 1 })), { x, z: z + 1 }, [0, 1]);
  }
  flood(c, back.spawn);
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); if (c.type[i] !== T.VOID && c.type[i] !== T.WATER && !c.reach[i]) { c.type[i] = T.VOID; c.block[i] = 1; } });
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); if (c.type[i] === T.WATER && !D8.some(([dx, dz]) => c.reach[I(x + dx, z + dz)])) c.type[i] = T.VOID; });
  wallUp(c, 2, 3, { lift: true });
  // ---- what stands in it ----
  const free = (x, z) => { const i = I(x, z); return !c.block[i] && c.reach[i] && !c.noStand?.has(i); };
  const near = (C, dx, dz) => { for (let k = 0; k < 9; k++) { const x = C.x + dx + (k % 3) - 1, z = C.z + dz + ((k / 3) | 0) - 1; if (free(x, z) && at[I(x, z)] === C.id) return { x, z }; } return null; };
  const glow = look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'brazier';
  // the waystone, in the chamber the way comes into
  c.waystone = near(entry, ...EN.way) || near(entry, -EN.way[0], EN.way[1]) || near(entry, 3, -2) || { x: entry.x + 2, z: entry.z }; c.block[I(c.waystone.x, c.waystone.z)] = 1;
  for (const [dx, dz] of EN.fires) { const p = near(entry, dx, dz); if (p) fire(c, p.x, p.z, EN.torch ? 'torch' : 'brazier'); }
  if (EN.ring) for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + 0.4, p = near(entry, Math.round(Math.cos(a) * (EN.rad - 2)), Math.round(Math.sin(a) * (EN.rad - 2))); if (p && Math.abs(p.x - entry.x) > 1) kit(c, k % 3 ? 'shroom' : 'stalagmite', p.x, p.z, { s: 0.8 + (k % 3) * 0.3 }); }
  // the lord's chamber: a ring of teeth and fire, and its lair off to one side
  c.arena = { x: arena.x, z: arena.z, r: 8, kind: 'pit' };
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28 + 0.3, x = Math.round(arena.x + Math.cos(a) * 8.4), z = Math.round(arena.z + Math.sin(a) * 8.4); if (free(x, z) && k % 5) (k % 2 ? fire(c, x, z, glow, { big: 1 }) : kit(c, 'stalagmite', x, z, { h: 2.2 })); }
  { const s = arena.x > c.cx ? -1 : 1, heap = look.reg === 2, A = arena, p = (dx, dz) => ({ x: A.x + dx * s, z: A.z + dz });
    const seat = p(5, -3);
    if (free(seat.x, seat.z)) kit(c, heap ? 'throne' : look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'altar', seat.x, seat.z, { face: [-s, 1], big: 1 });
    for (const [dx, dz, k] of [[3, -5, 'crate'], [7, -1, 'barrel'], [6, -6, 'barrel'], [-6, -2, 'crate'], [-4, -6, 'barrel']]) { const q = p(dx, dz); if (free(q.x, q.z)) kit(c, heap ? k : look.crystal ? 'crystal' : 'stalagmite', q.x, q.z, { turn: dx > 0 ? 1 : 0, h: 1.4 }); }
    for (let k = 0; k < 10; k++) { const a = k * 2.4 + 0.7, d = 2.5 + (k % 4), q = { x: A.x + Math.round(Math.cos(a) * d), z: A.z + Math.round(Math.sin(a) * d) }; if (free(q.x, q.z) && Math.abs(q.x - A.x) > 1) kit(c, k % 3 ? 'bones' : 'rubble', q.x, q.z, { solid: false }); }
  }
  // each kind's chambers
  for (const C of ch) {
    if (C === arena || C === entry) continue;
    const big = C.rad > 7.5;
    if (plan === 'burrow' && C === side) {
      // the market: stalls in two rows, the takings stacked behind
      for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) { const q = near(C, k * 2, s * 2); if (q) kit(c, k % 2 ? 'stall' : 'tent', q.x, q.z, { face: [0, -s] }); }
      for (const [dx, dz] of [[-3, -4], [3, -4], [0, 4]]) { const q = near(C, dx, dz); if (q) kit(c, r() < 0.5 ? 'crate' : 'barrel', q.x, q.z, {}); }
    } else if (plan === 'garden' && (C === side || big)) {
      // the gardens: pale growth in rings and drifts
      for (let k = 0; k < (big ? 14 : 8); k++) { const a = r() * 6.28, d = 2 + r() * (C.rad - 3), q = near(C, Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)); if (q) kit(c, 'shroom', q.x, q.z, { solid: k % 3 === 0, h: 0.6 + r() * 1.4 }); }
    } else if (plan === 'falls' && C.terraced) {
      for (let k = 0; k < 6; k++) { const a = r() * 6.28, d = 2 + r() * (C.rad - 3), q = near(C, Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)); if (q) kit(c, look.crystal ? 'crystal' : 'stalagmite', q.x, q.z, { h: 1 + r() * 1.8 }); }
    } else if (plan === 'burrow') {
      // a den: bedding, bones, a pot
      const q = near(C, 1, -1); if (q) kit(c, c.pick(['crate', 'barrel', 'bones']), q.x, q.z, { solid: false });
    }
    if (big || C === side || C === pool) { const q = near(C, -2, Math.round(-C.rad * 0.5)); if (q) fire(c, q.x, q.z, glow, { color: look.crystal || look.shroom ? look.glow : look.fire }); }
  }
  // along the walls: teeth, light, loose stone
  const deadEnds = [];
  rect(c.x0 + 2, c.z0 + 2, c.x1 - 2, c.z1 - 2, (x, z) => {
    const i = I(x, z);
    if (c.block[i] || !c.reach[i] || c.dist[i] < 12 || c.noStand?.has(i)) return;
    const walls = D4.filter(([dx, dz]) => c.wall[I(x + dx, z + dz)]).length, opens = D8.filter(([dx, dz]) => !c.block[I(x + dx, z + dz)]).length;
    if (walls === 3 && c.dist[i] > 30 && at[i] < 0) deadEnds.push({ x, z });
    if (!walls || opens < 4) return;
    const v = r();
    if (v < 0.03) kit(c, 'stalagmite', x, z, { h: 0.8 + r() * 1.6 });
    else if (v < 0.05 && !c.lights.some((l) => Math.hypot(l.x - x, l.z - z) < 8)) fire(c, x, z, look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'torch', { reach: 6.5, color: look.crystal || look.shroom ? look.glow : look.fire });
    else if (v < 0.068) kit(c, look.shroom ? 'shroom' : 'rubble', x, z, { solid: false, small: 1 });
  });
  flood(c, back.spawn);
  // ---- the loot: the side chamber, the pockets at the ends of the blind runs, dead ends, then the quiet chambers ----
  const put = (p) => { if (p && free(p.x, p.z) && !c.chests.some((h) => Math.hypot(h.x - p.x, h.z - p.z) < 8)) { chest(c, p.x, p.z); return true; } return false; };
  put(near(side, 0, -2));
  for (const E of spurs) if (c.reach[I(E.x, E.z)]) put({ x: E.x, z: E.z });
  for (const d of deadEnds) { if (c.chests.length >= 7) break; put(d); }
  for (const C of ch.filter((q) => q.role === 'way').sort((a, b) => b.rad - a.rad)) { if (c.chests.length >= 7) break; put(near(C, 2, 2)); }
  flood(c, back.spawn);
  // the chambers to populate: the big ones, and every other one along the way
  const hopIn = new Map([[entry.id, 0]]), q = [entry.id];
  for (let k = 0; k < q.length; k++) for (const n of ch[q[k]].links) if (!hopIn.has(n)) { hopIn.set(n, hopIn.get(q[k]) + 1); q.push(n); }
  const rooms = ch.map((C) => {
    const tiles = []; disc(C.x, C.z, C.rad + 1, (x, z) => { const i = I(x, z); if (at[i] === C.id) tiles.push(i); });
    return { id: C.id, role: C.role, cx: C.x, cz: C.z, x0: C.x - Math.round(C.rad), z0: C.z - Math.round(C.rad), x1: C.x + Math.round(C.rad), z1: C.z + Math.round(C.rad), h: C.h, tiles, area: tiles.length,
      fight: C.role !== 'entry' && C.role !== 'arena' && (C.rad > 7.5 || (hopIn.get(C.id) || 0) % 2 === 1 || C.role === 'pool'), packs: C.rad > 9 ? 3 : C.rad > 6 ? 2 : 1 };
  });
  // (and the runs between, a pack to every stretch of them)
  const runs = []; for (let z = c.z0; z <= c.z1; z++) for (let x = c.x0; x <= c.x1; x++) { const i = I(x, z); if (hold[i] && at[i] < 0 && c.reach[i] && !c.block[i]) runs.push(i); }
  rooms.push({ id: ch.length, role: 'run', tiles: runs, area: runs.length, fight: true, packs: Math.round(runs.length / (plan === 'burrow' ? 150 : 220)) });
  c.roomList = rooms;
  c.pois = { arena: { x: arena.x, z: arena.z }, pool: { x: pool.x, z: pool.z }, side: { x: side.x, z: side.z } };
  c.lair.push({ x: side.x, z: side.z });
  populate(c, { packs: zone.packs || 20, gap: 10, clear: 14, rooms, atLeast: 18 });
  return seal(c);
}
