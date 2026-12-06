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
// (world/gen_dungeon.js: a room graph, each dungeon in its own words)
export { genDungeon } from './gen_dungeon.js';

// ---------------------------------------------------------------- fortresses ----
// (world/gen_fort.js: a gallery, a shaft or a ring of halls round a drop)
export { genFortress } from './gen_fort.js';

// ---------------------------------------------------------------- planes ----
// (world/gen_plane.js: islands laid out each plane its own way, bridges that climb and break, gates)
export { genPlane } from './gen_plane.js';
