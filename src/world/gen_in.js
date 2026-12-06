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
// (world/gen_cave.js: chambers of the zone's own number, size and place, each kind of cave in its own shape)
export { genCave } from './gen_cave.js';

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
