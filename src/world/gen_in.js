// Under the ground and off the world: caves (grown, cellular), dungeons (rooms and passages on an axis, each wing
// answered by its twin), underground fortresses (a spine of great halls, a chasm bridged, the command hall beyond)
// and planes (islands in a void, joined by bridges and by gates that carry you across). All are entered at the
// south and run north, so the tall back walls stand behind the floor and the camera looks in over the low near ones.
import { vnoise } from '../core/util.js';
import { T } from './map.js';
import { N, D4, D8, fbm, grid, floor, disc, rect, kit, light, fire, chest, fixSteps, flood, populate, seal, addExit, wallUp } from './gen.js';

// the way in at the south (a passage out through the wall) and its trigger tiles; returns where the party stands
function southDoor(c, def, x, z, len = 4, t = T.FLOOR) {
  rect(x - 1, z, x + 1, z + len, (X, Z) => floor(c, X, Z, t, c.h[c.I(x, z - 1)]));
  const tiles = [-1, 0, 1].map((a) => ({ x: x + a, z: z + len }));
  kit(c, 'exit_' + def.via, x, z + len, { solid: false, face: [0, 1], back: true });
  return addExit(c, def, tiles, { x, z: z - 1 }, [0, -1]);
}
function northDoor(c, def, x, z, len = 4, t = T.FLOOR) {
  rect(x - 1, z - len, x + 1, z, (X, Z) => floor(c, X, Z, t, c.h[c.I(x, z + 1)]));
  const tiles = [-1, 0, 1].map((a) => ({ x: x + a, z: z - len }));
  kit(c, 'exit_' + def.via, x, z - len, { solid: false, face: [0, -1] });
  return addExit(c, def, tiles, { x, z: z + 1 }, [0, 1]);
}
const backOf = (z) => z.exits.find((e) => e.back), onOf = (z) => z.exits.find((e) => !e.back);

// ---------------------------------------------------------------- caves ----
export function genCave(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I;
  const open = new Uint8Array(N * N), hold = new Uint8Array(N * N);
  rect(c.x0 + 3, c.z0 + 3, c.x1 - 3, c.z1 - 3, (x, z) => { open[I(x, z)] = r() < 0.47 ? 1 : 0; });
  for (let it = 0; it < 5; it++) {
    const nx = new Uint8Array(N * N);
    rect(c.x0 + 3, c.z0 + 3, c.x1 - 3, c.z1 - 3, (x, z) => { let n = 0; for (const [dx, dz] of D8) n += open[I(x + dx, z + dz)]; nx[I(x, z)] = n >= 5 || (n === 4 && open[I(x, z)]) ? 1 : 0; });
    open.set(nx);
  }
  const room = (cx, cz, rad, lumpy = 1.4) => disc(cx, cz, rad + 1, (x, z, d) => { if (c.inside(x, z, 3) && d <= rad + (vnoise(x * 0.5, z * 0.5, seed + 3) - 0.5) * lumpy) { open[I(x, z)] = 1; hold[I(x, z)] = 1; } });
  const tunnel = (a, b, wide = 1.5) => {
    let x = a.x, z = a.z, guard = 0;
    while ((Math.abs(x - b.x) > 1 || Math.abs(z - b.z) > 1) && guard++ < 600) {
      const dx = b.x - x, dz = b.z - z, ang = Math.atan2(dz, dx) + (vnoise(x * 0.09, z * 0.09, seed + 5) - 0.5) * 2.2;
      x += Math.cos(ang) * 0.9; z += Math.sin(ang) * 0.9;
      disc(Math.round(x), Math.round(z), wide + vnoise(x * 0.3, z * 0.3, seed + 6) * 0.9, (X, Z) => { if (c.inside(X, Z, 3)) { open[I(X, Z)] = 1; hold[I(X, Z)] = 1; } });
    }
  };
  const sd = r() < 0.5 ? -1 : 1;
  const P = { entry: { x: c.cx, z: c.z1 - 9 }, way: { x: c.cx + sd * 13, z: c.z1 - 20 }, pool: { x: c.cx - sd * 20, z: c.cz + 12 }, side: { x: c.cx + sd * 26, z: c.cz - 6 },
    mid: { x: c.cx + sd * 4, z: c.cz + 2 }, arena: { x: c.cx - sd * 8, z: c.z0 + 21 }, out: { x: c.cx - sd * 8, z: c.z0 + 7 } };
  room(P.entry.x, P.entry.z, 5); room(P.way.x, P.way.z, 4.2); room(P.pool.x, P.pool.z, 8); room(P.side.x, P.side.z, 6.5); room(P.mid.x, P.mid.z, 6); room(P.arena.x, P.arena.z, 10.5, 1); room(P.out.x, P.out.z, 3.5);
  tunnel(P.entry, P.way); tunnel(P.way, P.mid, 1.8); tunnel(P.entry, P.pool); tunnel(P.pool, P.mid); tunnel(P.mid, P.side); tunnel(P.mid, P.arena, 2); tunnel(P.pool, P.arena); tunnel(P.arena, P.out, 1.6);
  tunnel(P.side, { x: c.cx + sd * 30, z: c.z0 + 16 }); tunnel({ x: c.cx + sd * 30, z: c.z0 + 16 }, P.arena);
  // the floor: stone with drifts of the cave's other ground, ledges where the noise lifts it, pools in the low hollows
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z);
    if (!open[i]) return;
    const n = fbm(x, z, seed + 9, 0.06), lift = hold[i] ? 0 : n > 0.66 ? 2 : n > 0.6 ? 1 : 0;
    floor(c, x, z, vnoise(x * 0.14, z * 0.14, seed + 11) > 0.6 ? T.FLOOR : T.CAVE, lift);
    if (!hold[i] && vnoise(x * 0.12, z * 0.12, seed + 13) > 0.74 && lift === 0) { c.type[i] = T.WATER; c.block[i] = 1; }
  });
  disc(P.pool.x, P.pool.z, 3.8, (x, z, d) => { const i = I(x, z); if (d < 3.4 + (vnoise(x * 0.6, z * 0.6, seed + 15) - 0.5)) { c.type[i] = T.WATER; c.block[i] = 1; } });
  disc(P.arena.x, P.arena.z, 6.2, (x, z, d) => { c.type[I(x, z)] = d < 3 ? T.FLOOR : T.CAVE; c.h[I(x, z)] = 0; });
  fixSteps(c);
  // the mouths, then only what the way in can reach is kept
  const back = southDoor(c, backOf(zone), P.entry.x, P.entry.z + 5, c.z1 - 1 - (P.entry.z + 5), T.CAVE);
  if (onOf(zone)) northDoor(c, onOf(zone), P.out.x, P.out.z - 3, P.out.z - 3 - (c.z0 + 1), T.CAVE);
  flood(c, back.spawn);
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); if (c.type[i] !== T.VOID && c.type[i] !== T.WATER && !c.reach[i]) { c.type[i] = T.VOID; c.block[i] = 1; } });
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); if (c.type[i] === T.WATER && !D8.some(([dx, dz]) => c.reach[I(x + dx, z + dz)])) c.type[i] = T.VOID; });
  wallUp(c, 2, 3);
  // what stands in it: the waystone, the arena's ring, and along the walls stone teeth and whatever gives light
  c.waystone = { x: P.way.x, z: P.way.z }; c.block[I(P.way.x, P.way.z)] = 1;
  c.arena = { x: P.arena.x, z: P.arena.z, r: 8 };
  c.pois = { arena: P.arena, pool: P.pool, side: P.side };
  for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.28 + 0.3, x = Math.round(P.arena.x + Math.cos(a) * 8), z = Math.round(P.arena.z + Math.sin(a) * 8); if (!c.block[I(x, z)] && k % 5) (k % 2 ? fire(c, x, z, look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'brazier', { big: 1 }) : kit(c, 'stalagmite', x, z, { h: 2.2 })); }
  // whatever keeps the arena has made a lair of it, off to the side of the way through (which runs north from the middle)
  { const A = P.arena, at = (dx, dz) => ({ x: A.x + dx, z: A.z + dz }), free = (p) => !c.block[I(p.x, p.z)] && c.reach[I(p.x, p.z)];
    const s = sd || 1, seat = at(5 * s, -3), heap = look.reg === 2;
    if (free(seat)) kit(c, heap ? 'throne' : look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'altar', seat.x, seat.z, { face: [-s, 1], big: 1 });
    for (const [dx, dz, k] of [[3, -5, 'crate'], [7, -1, 'barrel'], [6, -6, 'barrel'], [-6, -2, 'crate'], [-4, -6, 'barrel']]) { const p = at(dx * s, dz); if (free(p)) kit(c, heap ? k : look.crystal ? 'crystal' : 'stalagmite', p.x, p.z, { turn: dx > 0 ? 1 : 0, h: 1.4 }); }
    for (let k = 0; k < 10; k++) { const a = k * 2.4 + 0.7, d = 2.5 + (k % 4); const p = at(Math.round(Math.cos(a) * d), Math.round(Math.sin(a) * d)); if (free(p) && Math.abs(p.x - A.x) > 1) kit(c, k % 3 ? 'bones' : 'rubble', p.x, p.z, { solid: false }); }
  }
  fire(c, P.entry.x - 3, P.entry.z + 2, 'brazier'); fire(c, P.entry.x + 3, P.entry.z + 2, 'brazier'); fire(c, P.way.x + 2, P.way.z - 2, 'brazier');
  if (c.reach[I(P.side.x, P.side.z)]) { chest(c, P.side.x, P.side.z - 2); fire(c, P.side.x - 3, P.side.z, look.crystal ? 'crystal' : 'brazier'); kit(c, 'bones', P.side.x + 2, P.side.z + 1, { solid: false }); c.lair.push(P.side); }
  const deadEnds = [];
  rect(c.x0 + 2, c.z0 + 2, c.x1 - 2, c.z1 - 2, (x, z) => {
    const i = I(x, z);
    if (c.block[i] || !c.reach[i] || hold[i] && c.dist[i] < 12 || c.noStand?.has(i)) return;
    const walls = D4.filter(([dx, dz]) => c.wall[I(x + dx, z + dz)]).length, opens = D8.filter(([dx, dz]) => !c.block[I(x + dx, z + dz)]).length;
    if (walls === 3 && c.dist[i] > 30) deadEnds.push({ x, z });
    if (!walls || opens < 4) return;
    const v = r();
    if (v < 0.03) kit(c, 'stalagmite', x, z, { h: 0.8 + r() * 1.6 });
    else if (v < 0.052 && !c.lights.some((l) => Math.hypot(l.x - x, l.z - z) < 7)) fire(c, x, z, look.crystal ? 'crystal' : look.shroom ? 'shroom' : 'torch', { reach: 6.5, color: look.crystal || look.shroom ? look.glow : look.fire });
    else if (v < 0.07) kit(c, look.shroom ? 'shroom' : 'rubble', x, z, { solid: false, small: 1 });
  });
  flood(c, back.spawn);
  for (const d of deadEnds.slice(0, 3)) if (c.reach[I(d.x, d.z)] && D4.some(([dx, dz]) => c.reach[I(d.x + dx, d.z + dz)] && !c.block[I(d.x + dx, d.z + dz)])) { chest(c, d.x, d.z); }
  flood(c, back.spawn);
  populate(c, { packs: zone.packs || 16, gap: 11, clear: 14 });
  return seal(c);
}

// ---------------------------------------------------------------- rooms ----
// A room: { x0, z0, x1, z1 } inside its walls. Dressed by role, everything set down in pairs about its middle.
const mid = (R) => ({ x: (R.x0 + R.x1) >> 1, z: (R.z0 + R.z1) >> 1 });
function carveRoom(c, R, t = T.FLOOR, hh = 0) { rect(R.x0, R.z0, R.x1, R.z1, (x, z) => floor(c, x, z, t, hh)); return R; }
function passage(c, a, b, wide = 1, t = T.FLOOR) {
  // an L: along x first, then z
  const x0 = Math.min(a.x, b.x), x1 = Math.max(a.x, b.x), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z, b.z);
  rect(x0, a.z - wide, x1, a.z + wide, (x, z) => { if (c.type[c.I(x, z)] === T.VOID) floor(c, x, z, t, 0); });
  rect(b.x - wide, z0, b.x + wide, z1, (x, z) => { if (c.type[c.I(x, z)] === T.VOID) floor(c, x, z, t, 0); });
}
const pair = (R, dx, fn) => { const m = mid(R); fn(m.x - dx, -1); if (dx) fn(m.x + dx, 1); };
function carpet(c, R, half = 1, from = R.z0 + 1, to = R.z1) { const m = mid(R); rect(m.x - half, from, m.x + half, to, (x, z) => { if (!c.block[c.I(x, z)]) c.type[c.I(x, z)] = T.FLOOR2; }); }
function colonnade(c, R, dx, step = 3, from = R.z0 + 2, to = R.z1 - 2, o = {}) { for (let z = from; z <= to; z += step) pair(R, dx, (x) => kit(c, 'pillar', x, z, { h: o.h || 2.8, ...o })); }
function corners(c, R, k = 'brazier', inset = 1) { for (const [x, z] of [[R.x0 + inset, R.z0 + inset], [R.x1 - inset, R.z0 + inset], [R.x0 + inset, R.z1 - inset], [R.x1 - inset, R.z1 - inset]]) if (!c.block[c.I(x, z)]) (k === 'brazier' ? fire(c, x, z, 'brazier') : kit(c, k, x, z)); }
// the boss's hall: an aisle between two rows of columns up to a dais, the seat at its back, fire at the corners
function throneHall(c, R, seat = 'throne') {
  const m = mid(R);
  carpet(c, R, 1, R.z0 + 2, R.z1);
  rect(R.x0, R.z0, R.x1, R.z0 + 3, (x, z) => { c.h[c.I(x, z)] = 1; c.type[c.I(x, z)] = T.FLOOR2; });
  rect(m.x - 3, R.z0 + 4, m.x + 3, R.z0 + 4, (x, z) => { c.type[c.I(x, z)] = T.FLOOR2; });
  kit(c, seat, m.x, R.z0 + 1, { face: [0, 1], big: 1 });
  pair(R, 3, (x, s) => kit(c, 'statue', x, R.z0 + 1, { rot: -s * 0.4 }));
  const half = (R.x1 - R.x0) >> 1;
  colonnade(c, R, Math.min(half - 2, 5), 3, R.z0 + 6, R.z1 - 2);
  if (half >= 9) colonnade(c, R, half - 1, 3, R.z0 + 6, R.z1 - 2, { h: 2.2, slim: 1 });
  pair(R, 2, (x) => fire(c, x, R.z0 + 4, 'brazier', { big: 1 }));
  pair(R, Math.min(half - 2, 5), (x) => fire(c, x, R.z1 - 1, 'brazier'));
  pair(R, half, (x, s) => kit(c, 'banner', x, R.z0 + 2, { solid: false, face: [-s, 0] }));
  c.arena = { x: m.x, z: R.z0 + 5, r: Math.min(half, 7), room: R }; c.pois.arena = { x: m.x, z: m.z };
}
function dress(c, R, role) {
  const m = mid(R), w = R.x1 - R.x0 + 1, d = R.z1 - R.z0 + 1, look = c.look;
  if (role === 'pool') {
    rect(R.x0 + 2, R.z0 + 2, R.x1 - 2, R.z1 - 2, (x, z) => { const i = c.I(x, z); c.type[i] = T.WATER; c.block[i] = 1; });
    rect(R.x0 + 1, R.z0 + 1, R.x1 - 1, R.z1 - 1, (x, z) => { const i = c.I(x, z); if (c.type[i] !== T.WATER) c.type[i] = T.FLOOR2; });
    for (const [x, z] of [[R.x0 + 1, R.z0 + 1], [R.x1 - 1, R.z0 + 1], [R.x0 + 1, R.z1 - 1], [R.x1 - 1, R.z1 - 1]]) kit(c, 'statue', x, z, { rot: Math.atan2(m.x - x, m.z - z) });
    pair(R, (w >> 1) - 1, (x) => fire(c, x, m.z, 'brazier'));
  } else if (role === 'treasure') {
    carpet(c, R, 1); chest(c, m.x, R.z0 + 1);
    pair(R, 2, (x, s) => kit(c, 'statue', x, R.z0 + 1, { rot: -s * 0.5 }));
    pair(R, (w >> 1) - 1, (x) => fire(c, x, R.z1 - 1, 'brazier'));
    c.lair.push(m);
  } else if (role === 'tombs') {
    for (let z = R.z0 + 1; z + 1 <= R.z1 - 1; z += 3) pair(R, (w >> 1) - 1, (x) => kit(c, 'sarcophagus', x, z + 0.5, { tiles: [[x, z], [x, z + 1]] }));
    carpet(c, R, 0);
    if (d >= 9) pair(R, 0, (x) => kit(c, 'altar', x, m.z, {}));
  } else if (role === 'pillars') {
    for (let z = R.z0 + 2; z <= R.z1 - 2; z += 3) for (let x = R.x0 + 2; x <= R.x1 - 2; x += 3) if (Math.abs(x - m.x) > 1) kit(c, 'pillar', x, z, { h: 2.6 });
    carpet(c, R, 1);
  } else if (role === 'stores') {
    for (let z = R.z0 + 1; z <= R.z1 - 1; z += 2) pair(R, (w >> 1) - 1, (x, s) => kit(c, (z + s) % 3 ? 'crate' : 'barrel', x, z, { rot: (z * 7 % 5) * 0.3 }));
    pair(R, (w >> 1) - 2, (x) => { if ((R.z0 + 1) % 2) kit(c, 'rack', x, R.z0 + 1, {}); });
  } else if (role === 'forge') {
    kit(c, 'forge', m.x, R.z0 + 1, { big: 1 }); light(c, m.x, R.z0 + 1, 1.2, look.fire || 0xff6a20, 9, 1.4);
    pair(R, 2, (x) => kit(c, 'anvil', x, R.z0 + 3, {}));
    pair(R, (w >> 1) - 1, (x) => kit(c, 'rack', x, m.z, {}));
    pair(R, (w >> 1) - 1, (x) => kit(c, 'barrel', x, R.z1 - 1, {}));
  } else if (role === 'stage') {
    rect(R.x0, R.z0, R.x1, R.z0 + 3, (x, z) => { c.h[c.I(x, z)] = 2; c.type[c.I(x, z)] = T.CAVE; });
    rect(m.x - 1, R.z0 + 4, m.x + 1, R.z0 + 4, (x, z) => { c.h[c.I(x, z)] = 1; c.type[c.I(x, z)] = T.CAVE; });
    for (let z = R.z0 + 6; z <= R.z1 - 1; z += 2) for (let x = R.x0 + 1; x <= R.x1 - 1; x += 1) if (Math.abs(x - m.x) > 1 && (x - R.x0) % 4 !== 3) kit(c, 'bench', x, z, { solid: true });
    pair(R, (w >> 1), (x, s) => kit(c, 'curtain', x, R.z0 + 3, { solid: false, face: [-s, 0] }));
    pair(R, (w >> 1) - 1, (x) => fire(c, x, R.z0 + 4, 'brazier'));
    pair(R, 3, (x) => fire(c, x, R.z0, 'lamp', { reach: 9 }));
    carpet(c, R, 1, R.z0 + 5, R.z1);
    c.arena = { x: m.x, z: R.z0 + 2, r: 6, room: R }; c.pois.arena = m;
  } else if (role === 'shelves') {
    for (let x = R.x0 + 2; x <= R.x1 - 2; x += 3) if (Math.abs(x - m.x) > 1) rect(x, R.z0 + 2, x, R.z1 - 2, (X, Z) => { if ((Z - R.z0) % 4 !== 1) kit(c, 'shelf', X, Z, {}); });
    pair(R, 0, (x) => kit(c, 'table', x, R.z0 + 1, {}));
  } else {
    corners(c, R, 'brazier');
    if (look.bones) pair(R, (w >> 1) - 1, (x) => kit(c, 'bones', x, m.z, { solid: false }));
  }
}

// ---------------------------------------------------------------- dungeons ----
export function genDungeon(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I, cx = c.cx;
  const rooms = [];
  const R = (x, z, hw, hd, role) => { const q = carveRoom(c, { x0: x - hw, z0: z - hd, x1: x + hw, z1: z + hd, role }); rooms.push(q); return q; };
  const door = (x, z, axis) => kit(c, 'door', x, z, { solid: false, axis });
  // the spine: the way in, then tiers of a middle room with a wing either side, the antechamber, the boss's hall
  const entry = R(cx, c.z1 - 9, 5, 3, 'entry');
  const boss = R(cx, c.z0 + 14, look.stage ? 9 : 8, 8, 'boss');
  const ante = R(cx, c.z0 + 30, 4, 3, 'ante');
  const span = (entry.z0 - 4) - (ante.z1 + 4), tiers = Math.max(2, Math.floor(span / 18)), stepZ = span / tiers;
  const roles = look.stage ? ['shelves', 'stores', 'pillars', 'treasure', 'pool', 'stores'] : look.flood ? ['pool', 'pillars', 'pool', 'stores', 'treasure', 'pool'] : ['tombs', 'pillars', 'pool', 'stores', 'treasure', 'tombs'];
  let below = entry, n = 0, pool = null, treasure = null;
  const wingsAt = [];
  for (let t = 0; t < tiers; t++) {
    const z = Math.round(entry.z0 - 4 - stepZ * (t + 0.5)), hw = c.int(3, 5), hd = c.int(3, 4);
    const centre = R(cx, z, hw, hd, 'pillars');
    passage(c, { x: cx, z: below.z0 }, { x: cx, z: centre.z1 }, 1);
    door(cx, below.z0 - 1, 'x'); door(cx, centre.z1 + 1, 'x');
    const ww = c.int(4, 6), wd = c.int(3, 5), off = hw + 8 + ww + c.int(0, 4);
    const wings = [-1, 1].map((s) => {
      const role = roles[(n + (s > 0 ? 1 : 0) * 0) % roles.length];
      const q = R(cx + s * off, z, ww, wd, role);
      passage(c, { x: cx + s * hw, z }, { x: q.x0 * (s > 0 ? 1 : 0) + q.x1 * (s > 0 ? 0 : 1), z }, 1);
      door(cx + s * (hw + 1), z, 'z'); door(s > 0 ? q.x0 - 1 : q.x1 + 1, z, 'z');
      return q;
    });
    n++;
    // an outer cell beyond one wing: a dead end with something in it
    if (t % 2 === 0) { const s = t % 4 === 0 ? 1 : -1, wq = wings[s > 0 ? 1 : 0], ox = (s > 0 ? wq.x1 : wq.x0) + s * 7; if (c.inside(ox + s * 3, z, 3)) { const cell = R(ox, z, 2, 2, 'treasure'); passage(c, { x: s > 0 ? wq.x1 : wq.x0, z }, { x: s > 0 ? cell.x0 : cell.x1, z }, 0); door(s > 0 ? cell.x0 - 1 : cell.x1 + 1, z, 'z'); treasure ||= cell; } }
    if (wingsAt.length) for (const k of [0, 1]) { const a = wingsAt[wingsAt.length - 1][k], b = wings[k], x = Math.max(a.x0 + 1, Math.min(a.x1 - 1, mid(b).x)); if (x >= b.x0 + 1 && x <= b.x1 - 1) { passage(c, { x, z: a.z0 }, { x, z: b.z1 }, 0); door(x, a.z0 - 1, 'x'); door(x, b.z1 + 1, 'x'); } }
    wingsAt.push(wings);
    for (const q of wings) if (q.role === 'pool') pool ||= q;
    for (const q of wings) if (q.role === 'treasure') treasure ||= q;
    below = centre;
  }
  passage(c, { x: cx, z: below.z0 }, { x: cx, z: ante.z1 }, 1); door(cx, below.z0 - 1, 'x'); door(cx, ante.z1 + 1, 'x');
  passage(c, { x: cx, z: ante.z0 }, { x: cx, z: boss.z1 }, 1); door(cx, boss.z1 + 1, 'x');
  for (const q of rooms) if (!['entry', 'boss', 'ante'].includes(q.role)) dress(c, q, q.role);
  corners(c, entry, 'brazier'); carpet(c, entry, 1); corners(c, ante, 'statue'); carpet(c, ante, 1);
  pair(ante, 2, (x) => fire(c, x, ante.z0 + 1, 'brazier'));
  if (look.stage) dress(c, boss, 'stage'); else throneHall(c, boss, look.bones ? 'sarcophagus_great' : look.flood ? 'altar' : 'throne');
  // the waystone, in a niche off the way in
  { const x = entry.x1 + 3, z = mid(entry).z; rect(entry.x1 + 1, z - 1, entry.x1 + 4, z + 1, (X, Z) => floor(c, X, Z, T.FLOOR2, 0)); c.waystone = { x, z }; c.block[I(x, z)] = 1; }
  const back = southDoor(c, backOf(zone), cx, entry.z1 + 1, c.z1 - 1 - (entry.z1 + 1));
  if (onOf(zone)) { const m = mid(boss); rect(m.x + 5, boss.z0 - 1, m.x + 7, boss.z0 - 1, (x, z) => floor(c, x, z, T.FLOOR, 1)); northDoor(c, onOf(zone), m.x + 6, boss.z0 - 2, boss.z0 - 2 - (c.z0 + 2)); for (const e of c.exits) if (!e.back) e.spawn = { x: m.x + 6, z: boss.z0 + 1 }; }
  // a drowned place: water lying in the low corners of its plain rooms
  if (look.flood) for (const q of rooms) if (q.role === 'pillars' || q.role === 'stores') rect(q.x0, q.z0, q.x1, q.z1, (x, z) => { const i = I(x, z); if (!c.block[i] && !c.noStand?.has(i) && Math.abs(x - mid(q).x) > 1 && vnoise(x * 0.3, z * 0.3, seed + 7) > 1 - look.flood * 0.7) { c.type[i] = T.WATER; c.block[i] = 1; } });
  wallUp(c, 1, 60);
  c.pois.pool = pool ? mid(pool) : mid(rooms[3]); c.pois.treasure = treasure ? mid(treasure) : mid(rooms[4]);
  flood(c, back.spawn);
  populate(c, { packs: zone.packs || 15, gap: 10, clear: 14, where: (x, z) => rooms.some((q) => q.role !== 'entry' && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) });
  return seal(c);
}

// ---------------------------------------------------------------- fortresses ----
export function genFortress(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I, cx = c.cx;
  const rooms = [];
  const R = (x, z0, z1, hw, role) => { const q = carveRoom(c, { x0: x - hw, z0, x1: x + hw, z1, role }); rooms.push(q); return q; };
  const door = (x, z, axis) => kit(c, 'door', x, z, { solid: false, axis, big: 1 });
  let z = c.z1 - 6;
  const muster = R(cx, z - 10, z, 7, 'muster'); z -= 11;
  rect(cx - 1, z - 2, cx + 1, z, (x, zz) => floor(c, x, zz, T.FLOOR, 0)); door(cx, z - 1, 'x'); z -= 3;
  const hallLen = Math.max(24, Math.min(34, c.D - 78));
  const hall = R(cx, z - hallLen, z, 7, 'hall'); z -= hallLen + 1;
  // the chasm, and the one span over it
  const gap = 9, zc1 = z, zc0 = z - gap + 1, deep = look.chasm;
  rect(c.x0 + 2, zc0, c.x1 - 2, zc1, (x, zz) => {
    const i = I(x, zz), ragged = Math.abs(zz - (zc0 + zc1) / 2) > gap / 2 - 1.2 && vnoise(x * 0.4, zz * 0.4, seed + 3) > 0.55 && Math.abs(x - cx) > 3;
    if (ragged) return;
    c.keep[i] = 1; c.block[i] = 1;
    if (deep === 'lava') { c.type[i] = T.LAVA; c.h[i] = -7; } else if (deep === 'water') { c.type[i] = T.WATER; c.h[i] = -5; }
  });
  rect(cx - 1, zc0 - 1, cx + 1, zc1 + 1, (x, zz) => { floor(c, x, zz, T.PLANK, 0); c.keep[I(x, zz)] = 0; });
  for (const zz of [zc1 + 1, zc0 - 1]) for (const s of [-2, 2]) { floor(c, cx + s, zz, T.FLOOR, 0); fire(c, cx + s, zz, 'brazier', { big: 1 }); }
  for (let zz = zc0 + 1; zz < zc1; zz += 2) for (const s of [-1.5, 1.5]) kit(c, 'post', cx + s, zz, { solid: false });
  c.pois.bridge = { x: cx, z: (zc0 + zc1) >> 1 };
  z = zc0 - 2;
  const fore = R(cx, z - 6, z, 6, 'fore'); z -= 7;
  rect(cx - 1, z - 2, cx + 1, z, (x, zz) => floor(c, x, zz, T.FLOOR, 0)); door(cx, z - 1, 'x'); z -= 3;
  const boss = R(cx, Math.max(c.z0 + 8, z - 18), z, 9, 'boss');
  // the wings off the great hall, each answered across the aisle
  const wingRoles = [['stores', 'stores'], [look.lavaRuns ? 'forge' : 'pillars', look.lavaRuns ? 'forge' : 'pillars'], ['treasure', 'tombs']];
  const nW = hallLen >= 30 ? 3 : 2;
  for (let k = 0; k < nW; k++) {
    const wz = Math.round(hall.z1 - (hallLen / nW) * (k + 0.5));
    [-1, 1].forEach((s, si) => {
      const q = R(cx + s * 21, wz - 4, wz + 4, 5, wingRoles[k][si]);
      rect(Math.min(cx + s * 8, cx + s * 15), wz - 1, Math.max(cx + s * 8, cx + s * 15), wz + 1, (x, zz) => floor(c, x, zz, T.FLOOR, 0));
      door(cx + s * 8, wz, 'z'); door(cx + s * 15, wz, 'z');
      if (k === 1) c.pois.wing ||= mid(q);
      // a strongroom beyond the last wing on one side
      if (k === nW - 1 && si === 0 && c.inside(cx + s * 34, wz, 4)) { const cell = R(cx + s * 32, wz - 2, wz + 2, 2, 'treasure'); rect(Math.min(cx + s * 27, cx + s * 29), wz, Math.max(cx + s * 27, cx + s * 29), wz, (x, zz) => floor(c, x, zz, T.FLOOR, 0)); door(cx + s * 28, wz, 'z'); }
    });
  }
  // the great hall: a carpet up the middle between two colonnades, fire between the columns (or running in channels)
  carpet(c, hall, 1); colonnade(c, hall, 4, 3, hall.z0 + 2, hall.z1 - 2, { h: 3.2, big: 1 });
  for (let zz = hall.z0 + 3; zz <= hall.z1 - 3; zz += 6) pair(hall, 6, (x) => fire(c, x, zz, 'brazier'));
  if (look.lavaRuns) for (const s of [-1, 1]) rect(cx + s * 2 + (s > 0 ? 0 : 0), hall.z0 + 3, cx + s * 2, hall.z1 - 3, (x, zz) => { if ((zz - hall.z0) % 9 > 1) { const i = I(x, zz); c.type[i] = T.LAVA; c.block[i] = 1; c.h[i] = -1; } });
  for (let zz = hall.z0 + 4; zz <= hall.z1 - 4; zz += 6) pair(hall, 7, (x, s) => kit(c, look.court ? 'banner' : 'rack', x, zz, { solid: false, face: [-s, 0] }));
  c.pois.hall = mid(hall);
  carpet(c, muster, 1); corners(c, muster, 'brazier'); pair(muster, 5, (x) => kit(c, 'statue', x, muster.z0 + 1, {})); pair(muster, 4, (x) => kit(c, 'pillar', x, mid(muster).z, { h: 3 }));
  carpet(c, fore, 1); corners(c, fore, 'brazier'); pair(fore, 4, (x) => kit(c, 'statue', x, mid(fore).z, {}));
  for (const q of rooms) if (!['muster', 'hall', 'fore', 'boss'].includes(q.role)) dress(c, q, q.role);
  throneHall(c, boss, 'throne');
  { const x = muster.x1 - 1, zz = muster.z0 + 3; c.waystone = { x, z: zz }; c.block[I(x, zz)] = 1; }
  const back = southDoor(c, backOf(zone), cx, muster.z1 + 1, c.z1 - 1 - (muster.z1 + 1));
  if (onOf(zone)) { const m = mid(boss); rect(m.x + 6, boss.z0 - 1, m.x + 8, boss.z0 - 1, (x, zz) => floor(c, x, zz, T.FLOOR, 1)); northDoor(c, onOf(zone), m.x + 7, boss.z0 - 2, Math.max(1, boss.z0 - 2 - (c.z0 + 2))); for (const e of c.exits) if (!e.back) e.spawn = { x: m.x + 7, z: boss.z0 + 1 }; }
  wallUp(c, 1, 3);
  flood(c, back.spawn);
  populate(c, { packs: zone.packs || 15, gap: 10, clear: 14 });
  void r;
  return seal(c);
}

// ---------------------------------------------------------------- planes ----
export function genPlane(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I, cx = c.cx;
  const sea = look.sea;
  if (sea) rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); c.keep[i] = 1; if (sea === 'lava') { c.type[i] = T.LAVA; c.h[i] = -3; } else { c.type[i] = T.WATER; c.h[i] = 0; } });
  const isles = [], nMain = 6, zA = c.z1 - 14, zB = c.z0 + 17;
  for (let k = 0; k < nMain; k++) {
    const last = k === nMain - 1, t = k / (nMain - 1);
    isles.push({ x: Math.round(cx + (k === 0 || last ? 0 : (k % 2 ? 1 : -1) * (12 + r() * 9))), z: Math.round(zA + (zB - zA) * t), rad: last ? 12.5 : k === 0 ? 8.5 : 7.5 + r() * 3, k });
  }
  const sides = [{ from: 2, x: isles[2].x + (isles[2].x > cx ? -1 : 1) * 30, z: isles[2].z - 4, rad: 6.5 }, { from: 4, x: isles[4].x + (isles[4].x > cx ? -1 : 1) * 30, z: isles[4].z + 3, rad: 6.5 }];
  const ground = (x, z, d, rad) => (d < rad * 0.42 ? T.FLOOR : vnoise(x * 0.2, z * 0.2, seed + 5) > 0.68 ? T.CAVE : T.GLOW);
  const isle = (S) => disc(S.x, S.z, S.rad + 2, (x, z, d) => { if (!c.inside(x, z, 2)) return; const e = S.rad + (vnoise(x * 0.33, z * 0.33, seed + 3) - 0.5) * 3.2; if (d <= e) { floor(c, x, z, ground(x, z, d, S.rad), 0); c.keep[I(x, z)] = 0; } });
  isles.forEach(isle); sides.forEach(isle);
  // bridges from each island to the next
  for (let k = 0; k + 1 < isles.length; k++) {
    const a = isles[k], b = isles[k + 1], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z));
    for (let s = 0; s <= n; s++) { const x = a.x + (b.x - a.x) * s / n, z = a.z + (b.z - a.z) * s / n; disc(Math.round(x), Math.round(z), 1.3, (X, Z) => { const i = I(X, Z); if (c.block[i] && c.inside(X, Z, 2)) { floor(c, X, Z, T.PLANK, 0); c.keep[i] = 0; c.road[i] = 1; } }); }
    const mx = Math.round((a.x + b.x) / 2), mz = Math.round((a.z + b.z) / 2);
    if (k === 2) c.pois.mid = { x: isles[3].x, z: isles[3].z };
    void mx; void mz;
  }
  // gates that carry you to the outlying islands and back
  const pad = (x, z) => { floor(c, x, z, T.FLOOR2, 0); kit(c, 'warp', x, z, { solid: false }); light(c, x, z, 1.2, look.glow || 0xa080ff, 6, 1); };
  for (const S of sides) {
    const M = isles[S.from], dir = S.x > M.x ? 1 : -1, ax = Math.round(M.x + dir * (M.rad - 3)), bx = Math.round(S.x - dir * (S.rad - 3));
    pad(ax, M.z); pad(bx, S.z);
    c.warps.set(I(ax, M.z), I(bx + dir, S.z)); c.warps.set(I(bx, S.z), I(ax - dir, M.z));
    floor(c, bx + dir, S.z, T.FLOOR, 0); floor(c, ax - dir, M.z, T.FLOOR, 0);
    chest(c, S.x + dir * 2, S.z - 2); fire(c, S.x + dir * 2, S.z + 2, look.crystal ? 'crystal' : 'brazier'); kit(c, 'statue', S.x, S.z - 3, {});
    c.lair.push({ x: S.x, z: S.z });
  }
  // what stands on them
  const first = isles[0], lastI = isles[nMain - 1];
  c.waystone = { x: first.x + 4, z: first.z - 2 }; c.block[I(c.waystone.x, c.waystone.z)] = 1;
  c.pois.first = { x: first.x, z: first.z };
  for (const s of [-1, 1]) { kit(c, 'pillar', first.x + s * 3, first.z + 3, { h: 3, broken: s > 0 }); fire(c, first.x + s * 3, first.z - 4, look.crystal ? 'crystal' : 'brazier'); }
  for (let k = 1; k < nMain - 1; k++) {
    const S = isles[k];
    if (k === 3 || look.nave) { for (let dz = -4; dz <= 4; dz += 2) for (const s of [-1, 1]) if (c.type[I(S.x + s * 3, S.z + dz)] !== T.VOID && !c.road[I(S.x + s * 3, S.z + dz)] && !c.block[I(S.x + s * 3, S.z + dz)]) kit(c, 'pillar', S.x + s * 3, S.z + dz, { h: 3, broken: (dz + k) % 3 === 0 }); rect(S.x - 1, S.z - 4, S.x + 1, S.z + 4, (x, z) => { if (!c.block[I(x, z)] && c.type[I(x, z)] !== T.PLANK) c.type[I(x, z)] = T.FLOOR2; }); }
    else { fire(c, S.x + 3, S.z - 3, look.crystal ? 'crystal' : 'brazier'); kit(c, look.crystal ? 'crystal' : 'obelisk', S.x - 3, S.z + 2, { h: 2.4 }); }
  }
  disc(lastI.x, lastI.z, 7, (x, z, d) => { if (!c.block[I(x, z)]) c.type[I(x, z)] = d < 3 ? T.FLOOR2 : T.FLOOR; });
  for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.28 + 0.26, x = Math.round(lastI.x + Math.cos(a) * 8.6), z = Math.round(lastI.z + Math.sin(a) * 8.6); if (!c.block[I(x, z)] && !c.road[I(x, z)] && Math.abs(x - lastI.x) > 1) (k % 3 === 1 ? fire(c, x, z, look.crystal ? 'crystal' : 'brazier', { big: 1 }) : kit(c, 'pillar', x, z, { h: 3.2, broken: k % 4 === 0 })); }
  c.arena = { x: lastI.x, z: lastI.z, r: 8 }; c.pois.arena = { x: lastI.x, z: lastI.z };
  if (!c.pois.mid) c.pois.mid = { x: isles[3].x, z: isles[3].z };
  // trees of a sort, and loose light
  const kinds = look.trees || [];
  if (kinds.length) for (let k = 0; k < 500; k++) { const x = c.int(c.x0 + 3, c.x1 - 3), z = c.int(c.z0 + 3, c.z1 - 3), i = I(x, z); if (c.block[i] || c.road[i] || c.type[i] !== T.GLOW || r() > look.dens * 3 || Math.hypot(x - lastI.x, z - lastI.z) < 10 || Math.hypot(x - first.x, z - first.z) < 5) continue; c.trees.push({ id: c.trees.length, x, z, size: 1, kind: c.pick(kinds)[0], v: Math.floor(r() * 4), rot: r() * 6.28, tall: 0.85 + r() * 0.35 }); c.block[i] = 2; }
  // the gates in and on: rings standing at the near tip of the first island and the far tip of the last
  const gate = (def, S, dz) => {
    const z = Math.round(S.z + dz * (S.rad - 2.5));
    rect(S.x - 1, Math.min(z, z + dz * 2), S.x + 1, Math.max(z, z + dz * 2), (x, zz) => floor(c, x, zz, T.FLOOR2, 0));
    kit(c, 'exit_' + def.via, S.x, z + dz, { solid: false, face: [0, dz], back: !!def.back });
    light(c, S.x, z + dz, 1.6, look.glow || 0xa080ff, 8, 1.3);
    return addExit(c, def, [-1, 0, 1].map((a) => ({ x: S.x + a, z: z + dz })), { x: S.x, z: z - dz * 2 }, [0, -dz]);
  };
  const back = gate(backOf(zone), first, 1);
  if (onOf(zone)) gate(onOf(zone), lastI, -1);
  flood(c, back.spawn);
  populate(c, { packs: zone.packs || 13, gap: 9, clear: 12, where: (x, z, i) => !c.road[i] });
  void fbm; void D4; void fixSteps;
  return seal(c);
}
