// The keeps, each built to its own plan (zone.plan.layout, else by its look):
//   hold    Karn Hold: courts on rising ground up a mountain's flank, a gate and a ramp from each to the next, the
//           great hall in the highest, a lookout on a spur of the crag above it.
//   island  Blackvigil: a walled ring on an island in the fen, a long causeway out to it with a barbican halfway and
//           a drawbridge at the end, a water gate at the back.
//   mesa    The Salt Throne: cut into a mesa in terraces, a switchback ramp from each to the next, rooms cut into the
//           rock behind every ledge, the throne hall on the top.
//   palace  The Red Court: a palace on a rock in the void, the petition way up its middle to the Hall of Petitions,
//           halls, waiting rooms and corridors either side, courts open to the sky between.
//   nave    The Seat: one long processional nave to the throne, aisles and raised galleries either side, chapels off the
//           galleries, the counting room down a stair beneath the throne.
// Every building holds a chest. What W2 dresses is left on the world: towers, gates (and the drawbridge), doors,
// rooms with what each is for, hidden rooms.
import { vnoise } from '../core/util.js';
import { T, groundType } from './map.js';
import { N, D4, grid, floor, rect, disc, kit, fire, chest, flood, populate, seal, addExit } from './gen.js';

const ROCK_OF = [T.ROCK, T.SNOWROCK, T.REDROCK, T.ROCK, T.BASALT];
export const KEEP_PLAN = { keep_cold: 'hold', keep_fen: 'island', keep_salt: 'mesa', redcourt: 'palace', seat: 'nave' };

// ---- the builder's tools, over one zone's grid ----
function tools(c) {
  const I = c.I, K = {}, taken = new Uint8Array(N * N);
  c.towers = []; c.gates = []; c.blds = []; c.doors = []; c.hidden = []; c.rooms = [];
  K.wall = (x0, z0, x1, z1, kind, h) => rect(x0, z0, x1, z1, (x, z) => { if (!c.inside(x, z)) return; const i = I(x, z); c.wall[i] = kind; c.type[i] = T.VOID; c.block[i] = 1; c.keep[i] = 1; c.road[i] = 0; if (h != null) c.h[i] = h; });
  K.tower = (x, z, s, h) => { K.wall(x - s, z - s, x + s, z + s, 4, h); c.towers.push({ x, z, s, h }); };
  K.flat = (x0, z0, x1, z1, t, h) => rect(x0, z0, x1, z1, (x, z) => { if (!c.inside(x, z, 1)) return; floor(c, x, z, typeof t === 'function' ? t(x, z) : t, h); c.keep[I(x, z)] = 1; });
  K.isFloor = (x, z) => c.inside(x, z) && !c.block[I(x, z)] && !c.wall[I(x, z)] && c.type[I(x, z)] !== T.VOID;
  // a doorway: `axis` the way the wall runs ('x': a wall running east-west, so the door faces north-south)
  K.door = (x, z, axis, half, t, h, o = {}) => {
    for (let a = -half; a <= half; a++) { const X = x + (axis === 'x' ? a : 0), Z = z + (axis === 'x' ? 0 : a); floor(c, X, Z, t, h); c.keep[I(X, Z)] = 1; }
    if (!o.bare) kit(c, 'door', x, z, { solid: false, axis, big: half ? 1 : 0 });
    c.doors.push({ x, z, axis, w: half, hidden: !!o.bare });
  };
  // a building: floor inside at h, a wall a tile thick round it, a door on the side that faces `toward`
  K.house = (R, t, h, o = {}) => {
    K.wall(R.x0 - 1, R.z0 - 1, R.x1 + 1, R.z1 + 1, o.kind || 1, h);
    K.flat(R.x0, R.z0, R.x1, R.z1, t, h);
    rect(R.x0 - 1, R.z0 - 1, R.x1 + 1, R.z1 + 1, (x, z) => { taken[I(x, z)] = 1; });
    R.h = h; R.role = o.role || 'room'; R.mx = (R.x0 + R.x1) >> 1; R.mz = (R.z0 + R.z1) >> 1; R.fight = o.fight; R.packs = o.packs;
    const side = o.door || (o.toward ? (() => { const dx = o.toward.x - R.mx, dz = o.toward.z - R.mz; return Math.abs(dx) * (R.z1 - R.z0 + 1) > Math.abs(dz) * (R.x1 - R.x0 + 1) ? (dx > 0 ? 'e' : 'w') : (dz > 0 ? 's' : 'n'); })() : 's');
    const half = o.half ?? ((side === 'n' || side === 's' ? R.x1 - R.x0 : R.z1 - R.z0) > 12 ? 1 : 0);
    if (side !== 'none') {
      const at = side === 's' ? [R.mx, R.z1 + 1, 'x'] : side === 'n' ? [R.mx, R.z0 - 1, 'x'] : side === 'e' ? [R.x1 + 1, R.mz, 'z'] : [R.x0 - 1, R.mz, 'z'];
      K.door(at[0], at[1], at[2], half, t, h); R.door = { x: at[0], z: at[1], side };
    }
    c.blds.push(R);
    return R;
  };
  // a gate through a wall band running east-west: the passage at column x from row z0 to z1, towers either side
  K.gate = (x, z0, z1, h, o = {}) => {
    const zm = Math.round((z0 + z1) / 2);
    for (const s of [-1, 1]) K.tower(x + s * 3, zm, 1, h);
    K.flat(x - 1, z0, x + 1, z1, T.FLAGS, h);
    for (let z = z0; z <= z1; z++) for (let a = -1; a <= 1; a++) c.road[I(x + a, z)] = 1;
    if (!o.open) kit(c, 'portcullis', x, (z0 + z1) / 2, { solid: false });
    c.gates.push({ x, z: zm, axis: 'x', h, open: !!o.open, drawbridge: o.drawbridge || null, name: o.name || null });
    return { x, z: zm };
  };
  // will a building of R (and its walls, and a tile round them) stand on floor at height h, clear of roads?
  K.fits = (R, h, m = 1) => {
    for (let z = R.z0 - 1 - m; z <= R.z1 + 1 + m; z++) for (let x = R.x0 - 1 - m; x <= R.x1 + 1 + m; x++) {
      const i = I(x, z), edge = x < R.x0 - 1 || x > R.x1 + 1 || z < R.z0 - 1 || z > R.z1 + 1;
      if (!c.inside(x, z, 2) || taken[i]) return false;
      if (edge) { if (c.road[i] || c.wall[i] === 1 || c.wall[i] === 4) return false; continue; }
      if (!K.isFloor(x, z) || c.h[i] !== h || c.road[i]) return false;
    }
    return true;
  };
  // set a building of w x d down somewhere in the yard Y (against its walls, mostly), its door toward `toward`
  K.place = (Y, w, d, t, o = {}) => {
    for (let k = 0; k < 160; k++) {
      let x0 = c.int(Y.x0 + 2, Y.x1 - 2 - w), z0 = c.int(Y.z0 + 2, Y.z1 - 2 - d);
      const v = c.r();
      if (v < 0.3) x0 = c.r() < 0.5 ? Y.x0 + 2 : Y.x1 - 2 - w + 1; else if (v < 0.6) z0 = c.r() < 0.5 ? Y.z0 + 2 : Y.z1 - 2 - d + 1;
      const R = { x0, z0, x1: x0 + w - 1, z1: z0 + d - 1 };
      if (K.fits(R, Y.h, o.m ?? 1)) return K.house(R, t, Y.h, { toward: o.toward || { x: (Y.x0 + Y.x1) >> 1, z: (Y.z0 + Y.z1) >> 1 }, ...o });
    }
    return null;
  };
  // a road three wide from a to b (a corner on the way), marked so nothing is built on it
  K.path = (a, b, t = T.FLAGS) => {
    const lay = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = I(x + dx, z + dz); if (K.isFloor(x + dx, z + dz)) { c.road[i] = 1; if (t != null) c.type[i] = t; } } };
    for (let x = a.x; x !== b.x; x += Math.sign(b.x - a.x)) lay(x, a.z);
    for (let z = a.z; z !== b.z + Math.sign(b.z - a.z); z += Math.sign(b.z - a.z) || 1) { lay(b.x, z); if (z === b.z) break; }
  };
  // a ramp three wide down column x from row z (height hTop) southward one half-step a row to hBottom
  K.ramp = (x, z, hTop, hBot, dir = 1, t = T.FLAGS) => { let zz = z; for (let hh = hTop - 1; hh > hBot; hh--) { zz += dir; K.flat(x - 1, zz, x + 1, zz, t, hh); for (let a = -1; a <= 1; a++) c.road[I(x + a, zz)] = 1; } return zz; };
  K.free = (x, z) => K.isFloor(x, z) && !c.noStand?.has(I(x, z));
  // a chest in a building: in a corner clear of its door
  K.chestIn = (R) => {
    const cand = [[R.x0, R.z0], [R.x1, R.z0], [R.x0, R.z1], [R.x1, R.z1], [R.mx, R.z0], [R.x0, R.mz], [R.x1, R.mz]];
    for (const [x, z] of cand) { const i = I(x, z); if (!K.free(x, z) || !c.reach[i] || (R.door && Math.abs(R.door.x - x) + Math.abs(R.door.z - z) < 3)) continue; if (D4.filter(([dx, dz]) => K.free(x + dx, z + dz)).length < 1) continue; chest(c, x, z); return true; }
    return false;
  };
  K.room = (R, role, o = {}) => { c.rooms.push({ x0: R.x0, z0: R.z0, x1: R.x1, z1: R.z1, role, fight: o.fight ?? true, packs: o.packs ?? 1 }); };
  return K;
}
const backOf = (z) => z.exits.find((e) => e.back), onOf = (z) => z.exits.find((e) => !e.back);

// the way in at the south edge (column x), and the way on out of a building's wall
function wayIn(c, K, zone, x, zEdge, h) {
  const def = backOf(zone), gate = def.via === 'gate';
  const tiles = [-1, 0, 1].map((a) => ({ x: x + a, z: zEdge }));
  for (const t of tiles) if (!K.isFloor(t.x, t.z)) floor(c, t.x, t.z, T.ROAD, h);
  kit(c, gate ? 'exit_road' : 'exit_' + def.via, x + (gate ? 2 : 0), zEdge - (gate ? 2 : 0), { solid: gate, face: [0, 1], back: true, turn: 0 });
  return addExit(c, def, tiles, { x, z: zEdge - 5 }, [0, -1]);
}
function wayOut(c, K, zone, R, side = 'n') {
  const def = onOf(zone);
  if (!def) return null;
  const x = side === 'n' || side === 's' ? (R.x1 - 2 > R.mx + 1 ? R.x1 - 2 : R.mx) : side === 'e' ? R.x1 + 1 : R.x0 - 1;
  const z = side === 'n' ? R.z0 - 1 : side === 's' ? R.z1 + 1 : (R.z0 + 2 < R.mz - 1 ? R.z0 + 2 : R.mz);
  const along = side === 'n' || side === 's';
  const tiles = [-1, 0, 1].map((a) => ({ x: x + (along ? a : 0), z: z + (along ? 0 : a) }));
  for (const t of tiles) { floor(c, t.x, t.z, T.FLOOR, R.h); c.wall[c.I(t.x, t.z)] = 0; }
  const f = side === 'n' ? [0, -1] : side === 's' ? [0, 1] : side === 'e' ? [1, 0] : [-1, 0];
  kit(c, 'exit_' + def.via, x, z, { solid: false, face: f });
  return addExit(c, def, tiles, { x: x - f[0] * 3, z: z - f[1] * 3 }, [-f[0], -f[1]]);
}

// ---- what stands in a building, by what it is for ----
function dressHall(c, K, R, o = {}) {
  const I = c.I, mx = R.mx;
  rect(mx - 1, R.z0 + 2, mx + 1, R.z1, (x, z) => { if (!c.block[I(x, z)]) c.type[I(x, z)] = T.FLOOR2; });
  const dais = o.dais ?? 3;
  rect(R.x0, R.z0, R.x1, R.z0 + dais, (x, z) => { c.h[I(x, z)] = R.h + 1; c.type[I(x, z)] = T.FLOOR2; });
  kit(c, 'throne', mx, R.z0 + 1, { face: [0, 1], big: 1 });
  for (const s of [-3, 3]) kit(c, 'statue', mx + s, R.z0 + 1, { rot: -Math.sign(s) * 0.4 });
  const cols = o.cols ?? Math.min(5, ((R.x1 - R.x0) >> 1) - 2);
  for (let z = R.z0 + dais + 3; z <= R.z1 - 2; z += 3) for (const s of [-1, 1]) kit(c, 'pillar', mx + s * cols, z, { h: 3, big: 1 });
  for (let z = R.z0 + dais + 4; z <= R.z1 - 2; z += 6) for (const s of [-1, 1]) fire(c, mx + s * (((R.x1 - R.x0) >> 1) - 1), z, 'brazier');
  for (const s of [-2, 2]) fire(c, mx + s, R.z0 + dais + 1, 'brazier', { big: 1 });
  for (let z = R.z0 + dais + 5; z <= R.z1 - 3; z += 6) for (const s of [-1, 1]) kit(c, 'banner', mx + s * ((R.x1 - R.x0) >> 1), z, { solid: false, face: [-s, 0] });
  if (o.tables !== false) for (let z = R.z0 + dais + 6; z <= R.z1 - 3; z += 3) for (const s of [-1, 1]) if (cols > 3) kit(c, 'table', mx + s * (cols - 2), z, { long: 1 });
  c.arena = { x: mx, z: R.z0 + dais + 2, r: 7, room: R, kind: o.kind || 'hall' }; c.pois.arena = { x: mx, z: R.mz };
}
function dressRoom(c, K, R) {
  const I = c.I, ok = (x, z) => K.free(x, z) && !(R.door && Math.abs(R.door.x - x) + Math.abs(R.door.z - z) < 3);
  const put = (k, x, z, o = {}) => { if (ok(x, z)) kit(c, k, x, z, o); };
  const along = (k, every, o) => { for (let x = R.x0 + 1; x <= R.x1 - 1; x += every) put(k, x, R.z0, o); };
  switch (R.role) {
    case 'barracks': for (let x = R.x0; x <= R.x1; x += 2) { put('bench', x, R.z0, {}); put('bench', x, R.z1, {}); } put('rack', R.x1, R.mz); fire(c, R.x0 + 1, R.mz, 'brazier'); break;
    case 'stables': for (let x = R.x0 + 1; x < R.x1; x += 3) for (let z = R.z0; z <= R.z0 + 2; z++) put('post', x, z, { h: 1.1 }); put('barrel', R.x1, R.z1); put('cart', R.x0, R.z1); break;
    case 'smithy': put('forge', R.x0 + 1, R.z0 + 1, { big: 1 }); put('anvil', R.x0 + 3, R.z0 + 2); put('rack', R.x1, R.z0); put('barrel', R.x1, R.z1); fire(c, R.x0 + 1, R.z1, 'brazier'); break;
    case 'stores': for (let z = R.z0; z <= R.z1; z += 2) { put('crate', R.x0, z, { rot: z * 0.4 }); put(z % 4 ? 'barrel' : 'crate', R.x0 + 2, z); } put('shelf', R.x1, R.z0); fire(c, R.x1, R.z1, 'brazier'); break;
    case 'kitchen': put('table', R.mx, R.mz, { long: 1 }); put('barrel', R.x0, R.z0); put('barrel', R.x0 + 1, R.z0); put('shelf', R.x1, R.z0); fire(c, R.x1, R.z1, 'campfire'); break;
    case 'chapel': { rect(R.mx, R.z0 + 1, R.mx, R.z1, (x, z) => { if (!c.block[I(x, z)]) c.type[I(x, z)] = T.FLOOR2; }); put('altar', R.mx, R.z0); for (const s of [-2, 2]) fire(c, R.mx + s, R.z0, 'brazier');
      for (let z = R.z0 + 3; z <= R.z1 - 1; z += 2) for (const s of [-1, 1]) { put('bench', R.mx + s * 2, z); put('bench', R.mx + s * 3, z); } for (const s of [-4, 4]) put('statue', R.mx + s, R.z0); c.pois.chapel ||= { x: R.mx, z: R.mz }; break; }
    case 'undercroft': for (let z = R.z0 + 2; z <= R.z1 - 2; z += 3) for (let x = R.x0 + 1; x <= R.x1 - 1; x += 3) put('pillar', x, z, { h: 2.2, slim: 1 }); put('barrel', R.x0, R.z1); put('crate', R.x0 + 1, R.z1); fire(c, R.x0, R.mz, 'brazier'); c.pois.undercroft ||= { x: R.mx, z: R.mz }; c.lair.push({ x: R.mx, z: R.mz }); break;
    case 'cells': for (let x = R.x0; x <= R.x1; x += 3) { put('cage', x, R.z0); put('chains', x + 1, R.z0, { solid: false }); } fire(c, R.x1, R.z1, 'torch'); c.pois.undercroft ||= { x: R.mx, z: R.mz }; c.lair.push({ x: R.mx, z: R.mz }); break;
    case 'tower': put('rack', R.x0, R.z0); put('barrel', R.x1, R.z1); fire(c, R.x1, R.z0, 'torch'); break;
    case 'armoury': along('rack', 2); put('anvil', R.mx, R.z1); fire(c, R.x0, R.z1, 'brazier'); break;
    case 'waiting': for (let x = R.x0 + 1; x <= R.x1 - 1; x += 2) { put('bench', x, R.z0); put('bench', x, R.z1); } fire(c, R.x0, R.z0, 'lamp', { reach: 6 }); break;
    case 'petition': for (let z = R.z0 + 3; z <= R.z1 - 1; z += 2) for (let x = R.x0 + 1; x <= R.x1 - 1; x++) if (Math.abs(x - R.mx) > 1) put('bench', x, z); put('table', R.mx, R.z0, { long: 1 }); for (const s of [-1, 1]) fire(c, R.mx + s * 3, R.z0, 'brazier'); break;
    case 'gallery': for (let k = R.x1 - R.x0 > R.z1 - R.z0 ? R.x0 + 1 : R.z0 + 1, e = R.x1 - R.x0 > R.z1 - R.z0 ? R.x1 : R.z1; k < e; k += 3) { if (R.x1 - R.x0 > R.z1 - R.z0) { put('statue', k, R.z0); put('urn', k + 1, R.z1, { solid: false }); } else { put('statue', R.x0, k); put('urn', R.x1, k + 1, { solid: false }); } } c.pois.chapel ||= { x: R.mx, z: R.mz }; break;
    case 'chamber': put('table', R.mx, R.mz); put('shelf', R.x0, R.z0); put('bench', R.mx, R.mz + 1); fire(c, R.x1, R.z0, 'lamp', { reach: 6 }); break;
    case 'court': put('fountain', R.mx, R.mz, { big: 1 }); for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) put('statue', R.mx + dx, R.mz + dz); break;
    case 'counting': for (let x = R.x0 + 1; x <= R.x1 - 1; x += 3) put('table', x, R.mz); along('shelf', 2); put('chest_large', R.x1, R.z1); fire(c, R.x0, R.z1, 'lamp', { reach: 7 }); c.pois.undercroft ||= { x: R.mx, z: R.mz }; break;
    case 'shrine': put('urn', R.x0, R.z1, { solid: false }); put('urn', R.x1, R.z1, { solid: false }); put('statue', R.mx, R.z0); break;
    case 'boathouse': put('cart', R.x0, R.z0); put('barrel', R.x1, R.z0); put('crate', R.x1, R.z1); break;
    default: put('table', R.mx, R.mz); fire(c, R.x0, R.z0, 'brazier');
  }
}

// ================================================================= the plans =================================
function hold(c, K, X) {
  const { I } = c, rock = X.rock;
  // the mountain's flank, rising to the north
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); c.type[i] = rock; c.block[i] = 1; c.h[i] = Math.round(10 + (c.z1 - z) / c.D * 14 + vnoise(x * 0.11, z * 0.11, c.seed + 4) * 4); });
  const cl = (x, w) => Math.max(c.x0 + 9 + (w >> 1), Math.min(c.x1 - 9 - (w >> 1), x));
  const Zg = c.z1 - 44, s = c.r() < 0.5 ? -1 : 1;
  const w1 = c.int(50, 56), d1 = c.int(28, 31), o1 = cl(c.cx + c.int(-6, 6), w1);
  const L = { x0: o1 - (w1 >> 1), x1: o1 + (w1 >> 1), z1: Zg - 2, z0: Zg - 1 - d1, h: 6 };
  const w2 = c.int(42, 48), d2 = c.int(25, 28), o2 = cl(o1 + s * c.int(10, 14), w2);
  const M = { x0: o2 - (w2 >> 1), x1: o2 + (w2 >> 1), z1: L.z0 - 3, z0: L.z0 - 2 - d2, h: 9 };
  const w3 = c.int(38, 44), d3 = c.int(32, 35), o3 = cl(o2 - s * c.int(10, 14), w3);
  const U = { x0: o3 - (w3 >> 1), x1: o3 + (w3 >> 1), z1: M.z0 - 3, z0: Math.max(c.z0 + 22, M.z0 - 2 - d3), h: 12 };
  const yard = (x, z) => (vnoise(x * 0.16, z * 0.16, c.seed + 4) > 0.55 ? T.FLAGS : T.DIRT);
  for (const Y of [L, M, U]) K.flat(Y.x0, Y.z0, Y.x1, Y.z1, yard, Y.h);
  // the curtain round each court (two thick; where two courts meet, the wall stands from the higher)
  const band = (Y) => rect(Y.x0 - 2, Y.z0 - 2, Y.x1 + 2, Y.z1 + 2, (x, z) => { if (x >= Y.x0 && x <= Y.x1 && z >= Y.z0 && z <= Y.z1) return; const i = I(x, z); if (!c.block[i] && !c.wall[i]) return; K.wall(x, z, x, z, 3, Math.max(c.wall[i] ? c.h[i] : -99, Y.h)); });
  [L, M, U].forEach(band);
  // the approach: the road up the mountain in three legs, turning back on itself, climbing all the way to the gate
  const gx0 = Math.max(L.x0 + 6, Math.min(L.x1 - 6, o1 + c.int(-10, 10)));
  const side = c.r() < 0.5 ? -1 : 1, xA = side > 0 ? c.x1 - 12 : c.x0 + 12, xB = side > 0 ? c.x0 + 12 : c.x1 - 12, ex = Math.round((c.cx + xB) / 2) + c.int(-6, 6);
  const zA = c.z1 - 7, zB = c.z1 - 21, zC = c.z1 - 35;
  const legs = [[ex, c.z1 - 1], [ex, zA], [xA, zA], [xA, zB], [xB, zB], [xB, zC], [gx0, zC], [gx0, Zg + 1]];
  let total = 0; for (let k = 1; k < legs.length; k++) total += Math.abs(legs[k][0] - legs[k - 1][0]) + Math.abs(legs[k][1] - legs[k - 1][1]);
  let run = 0;
  for (let k = 1; k < legs.length; k++) {
    const [ax, az] = legs[k - 1], [bx, bz] = legs[k], n = Math.abs(bx - ax) + Math.abs(bz - az);
    for (let j = 0; j <= n; j++) {
      const x = ax + Math.sign(bx - ax) * Math.min(j, Math.abs(bx - ax)), z = az + Math.sign(bz - az) * Math.min(j, Math.abs(bz - az)), hh = Math.round((run + j) / total * L.h);
      for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const X2 = x + dx, Z2 = z + dz, i = I(X2, Z2); if (!c.inside(X2, Z2, 1) || c.wall[i] || (K.isFloor(X2, Z2) && c.h[i] >= hh)) continue; floor(c, X2, Z2, Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? T.ROAD : X.ground(X2, Z2), hh); c.road[i] = Math.abs(dx) <= 1 && Math.abs(dz) <= 1 ? 1 : 0; }
    }
    run += n;
  }
  // (a widening at each turn, where whoever climbs it can stand and look back)
  for (const [x, z] of [[xA, zA], [xB, zB]]) { const hh = c.h[I(x, z)]; rect(x - 5, z - 4, x + 5, z + 4, (X2, Z2) => { const i = I(X2, Z2); if (c.inside(X2, Z2, 1) && !c.wall[i] && !K.isFloor(X2, Z2)) floor(c, X2, Z2, X.ground(X2, Z2), hh); }); }
  // (the mountain's shoulders between the legs stand only a little over the road beside them, so that whoever
  // climbs sees the next leg and the gate above, not a cliff)
  {
    const dd = new Int16Array(N * N).fill(-1), top = new Int8Array(N * N), q = [], zt = L.z1 + 3;
    rect(c.x0, zt, c.x1, c.z1, (x, z) => { const i = I(x, z); if (!c.block[i] && !c.wall[i]) { dd[i] = 0; top[i] = c.h[i]; q.push(i); } });
    for (let k = 0; k < q.length; k++) {
      const i = q[k], x = i % N, z = (i / N) | 0;
      for (const [dx, dz] of D4) {
        const X2 = x + dx, Z2 = z + dz, j = I(X2, Z2);
        if (!c.inside(X2, Z2) || Z2 < zt || c.wall[j]) continue;
        if (dd[j] < 0) { dd[j] = dd[i] + 1; top[j] = top[i]; q.push(j); } else if (dd[j] === dd[i] + 1) top[j] = Math.max(top[j], top[i]);
      }
    }
    rect(c.x0, zt, c.x1, c.z1, (x, z) => { const i = I(x, z); if (dd[i] > 0 && c.block[i] && c.type[i] === rock) c.h[i] = Math.min(c.h[i], top[i] + 3 + Math.round(dd[i] * 0.7)); });
  }
  const gate = K.gate(gx0, L.z1 + 1, L.z1 + 2, L.h, { name: 'gate' });
  c.pois.gate = { x: gate.x, z: L.z1 - 2 };
  // a gate and a ramp up from each court to the next
  const between = (A, B) => { const a = Math.max(A.x0, B.x0) + 5, b = Math.min(A.x1, B.x1) - 5; return Math.round(a + (b - a) * (0.25 + c.r() * 0.5)); };
  const gx1 = between(L, M), gx2 = between(M, U);
  K.gate(gx1, M.z1 + 1, M.z1 + 2, M.h); K.ramp(gx1, M.z1 + 2, M.h, L.h, 1);
  K.gate(gx2, U.z1 + 1, U.z1 + 2, U.h); K.ramp(gx2, U.z1 + 2, U.h, M.h, 1);
  // towers where the curtain turns outward
  const tw = (x, z, h) => { for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) if (K.isFloor(x + dx, z + dz) || c.road[I(x + dx, z + dz)]) return; K.tower(x, z, 2, h); };
  for (const Y of [L, M, U]) { for (const [x, z] of [[Y.x0 - 2, Y.z0 - 2], [Y.x1 + 2, Y.z0 - 2], [Y.x0 - 2, Y.z1 + 2], [Y.x1 + 2, Y.z1 + 2]]) tw(x, z, Y.h); for (const x of [Y.x0 - 2, Y.x1 + 2]) tw(x, (Y.z0 + Y.z1) >> 1, Y.h); }
  // the roads through the courts, gate to gate to the hall's door
  const hx = Math.max(U.x0 + 12, Math.min(U.x1 - 12, o3 + c.int(-4, 4)));
  K.path({ x: gx0, z: L.z1 }, { x: gx1, z: L.z0 + 2 }); K.path({ x: gx1, z: M.z1 }, { x: gx2, z: M.z0 + 2 }); K.path({ x: gx2, z: U.z1 }, { x: hx, z: U.z0 + 24 });
  // the great hall at the top of the highest court, the undercroft beside it, the castellan's tower room
  const hall = K.house({ x0: hx - 9, x1: hx + 9, z0: U.z0 + 1, z1: U.z0 + Math.min(21, U.z1 - U.z0 - 8) }, T.FLOOR, U.h, { role: 'hall', door: 's', half: 1, fight: false });
  dressHall(c, K, hall, { kind: 'hall' });
  const us = hx > ((U.x0 + U.x1) >> 1) ? -1 : 1;
  const under = K.house({ x0: us > 0 ? hall.x1 + 3 : hall.x0 - 3 - 9, x1: us > 0 ? hall.x1 + 3 + 9 : hall.x0 - 3, z0: U.z0 + 1, z1: U.z0 + 9 }, T.FLOOR, U.h, { role: 'undercroft', door: 's' });
  K.place(U, 7, 7, T.FLOOR, { role: 'tower' });
  // the middle court: the chapel, the stores, the kitchen; the lower: barracks, stables, smithy, the well
  K.place(M, 9, 13, T.FLOOR, { role: 'chapel' }) || K.place(M, 9, 10, T.FLOOR, { role: 'chapel' });
  K.place(M, c.int(10, 12), 8, T.FLOOR, { role: 'stores' }); K.place(M, 9, 7, T.FLOOR, { role: 'kitchen' });
  K.place(L, c.int(13, 16), 7, T.FLOOR, { role: 'barracks' }); K.place(L, c.int(10, 13), 8, T.DIRT, { role: 'stables' }); K.place(L, 9, 7, T.FLOOR, { role: 'smithy' });
  K.place(L, 7, 6, T.FLOOR, { role: 'stores' });
  // the lookout: a path up the crag from the corner of the highest court away from the undercroft, a tower on a spur
  const lx = us > 0 ? U.x0 + 4 : U.x1 - 4, top = U.z0 - 3;
  rect(lx - 1, U.z0 - 2, lx + 1, U.z0 - 1, (x, z) => { floor(c, x, z, T.FLAGS, U.h); c.wall[I(x, z)] = 0; c.keep[I(x, z)] = 1; });
  // (it climbs a half-step every other row, bending as it goes, to a yard on the spur with a watchtower and a shrine)
  let zz = top, px = lx;
  for (let k = 0; k < 14 && zz > c.z0 + 22; k++, zz--) { const hh = U.h + 1 + (k >> 1); px += k % 5 === 4 ? (us > 0 ? 2 : -2) : 0; K.flat(px - 1, zz, px + 1, zz, T.FLAGS, hh); }
  const sh = U.h + 7, spur = { x0: px - 9, x1: px + 9, z0: Math.max(c.z0 + 4, zz - 13), z1: zz, h: sh };
  K.flat(spur.x0, spur.z0, spur.x1, spur.z1, X.ground, sh); K.flat(px - 1, zz, px + 1, zz, T.FLAGS, sh);
  K.tower(spur.x0 + 2, spur.z0 + 2, 1, sh); fire(c, spur.x1 - 1, spur.z1 - 1, 'brazier'); kit(c, 'banner', px, spur.z0, { solid: false });
  K.house({ x0: spur.x1 - 7, x1: spur.x1 - 2, z0: spur.z0 + 1, z1: spur.z0 + 5 }, T.FLOOR, sh, { role: 'chapel', door: 's' });
  c.spurAt = { x: spur.x0 + 5, z: spur.z1 - 3 }; K.room(spur, 'lookout', { packs: 2 });
  // the hidden room: through a gap in the middle court's curtain, a store cut into the rock
  const hs = c.r() < 0.5 ? -1 : 1, hzz = M.z0 + 6 + c.int(0, Math.max(0, M.z1 - M.z0 - 14)), hxx = hs > 0 ? M.x1 + 1 : M.x0 - 1;
  if (K.isFloor(hxx - hs, hzz)) {
    rect(Math.min(hxx, hxx + hs), hzz, Math.max(hxx, hxx + hs), hzz, (x, z) => { floor(c, x, z, T.FLOOR, M.h); c.wall[I(x, z)] = 0; });
    const HR = { x0: hs > 0 ? hxx + 2 : hxx - 6, x1: hs > 0 ? hxx + 6 : hxx - 2, z0: hzz - 2, z1: hzz + 2 };
    K.flat(HR.x0, HR.z0, HR.x1, HR.z1, T.FLOOR, M.h); c.hidden.push({ x: (HR.x0 + HR.x1) >> 1, z: hzz, from: { x: hxx - hs, z: hzz } }); c.hiddenAt = { x: hs > 0 ? HR.x1 : HR.x0, z: hzz };
  }
  for (const Y of [L, M, U]) K.room(Y, 'court', { packs: Y === L ? 3 : 2 });
  K.room({ x0: c.x0, z0: Zg + 4, x1: c.x1, z1: c.z1 }, 'approach', { packs: 3 });
  kit(c, 'well', ((L.x0 + L.x1) >> 1) + c.int(-6, 6), L.mz ?? ((L.z0 + L.z1) >> 1), {});
  for (const s2 of [-1, 1]) fire(c, gx0 + s2 * 4, L.z1 - 3, 'lamp', { reach: 8 });
  c.waystone = { x: gx0 + 5, z: L.z1 - 4 };
  X.inAt = { x: ex, z: c.z1, h: 0 }; X.under = under;
  c.spots = [{ x: xA, z: zA, kind: 'turn' }, { x: xB, z: zB, kind: 'turn' }];
}

function island(c, K, X) {
  const { I } = c;
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); c.type[i] = T.WATER; c.block[i] = 1; c.keep[i] = 1; c.h[i] = 0; });
  // the near shore of the fen, and two islets off it with walks of planks out
  const shoreZ = (x) => c.z1 - 14 + Math.round((vnoise(x * 0.07, 3, c.seed + 21) - 0.5) * 8);
  const ix0 = c.cx + c.int(-10, 10), sx0 = Math.max(c.x0 + 16, Math.min(c.x1 - 16, ix0 + c.int(-30, 30))), reach = 22 + c.int(0, 8);
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { if (z >= shoreZ(x) + Math.max(0, Math.abs(x - sx0) - reach) * 0.6 && c.inside(x, z, 1)) { floor(c, x, z, X.ground(x, z), 1); c.keep[I(x, z)] = 0; } });
  // the island and its ring
  const ix = ix0, iz = c.z0 + c.int(46, 52), rx = c.int(38, 42), rz = c.int(32, 36);
  rect(ix - rx - 3, iz - rz - 3, ix + rx + 3, iz + rz + 3, (x, z) => { const e = ((x - ix) / rx) ** 2 + ((z - iz) / rz) ** 2 + (vnoise(x * 0.1, z * 0.1, c.seed + 22) - 0.5) * 0.16; if (e <= 1 && c.inside(x, z, 2)) { floor(c, x, z, X.ground(x, z), 1); c.keep[I(x, z)] = 1; } });
  const n = c.pick([6, 7, 8]), ph = c.r() * 0.6, verts = [];
  for (let k = 0; k < n; k++) { const a = Math.PI / 2 + (k / n) * Math.PI * 2 + ph * (k ? 1 : 0) * (c.r() - 0.5), f = 0.86 + c.r() * 0.08; verts.push([a, (rx - 4) * f, (rz - 4) * f]); }
  const poly = (sh) => verts.map(([a, ax, az]) => [ix + Math.cos(a) * (ax - sh), iz + Math.sin(a) * (az - sh)]);
  const inP = (P, x, z) => { let inside = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xa, za] = P[a], [xb, zb] = P[b]; if ((za > z) !== (zb > z) && x < (xb - xa) * (z - za) / (zb - za) + xa) inside = !inside; } return inside; };
  const outer = poly(0), inner = poly(2.2);
  rect(ix - rx, iz - rz, ix + rx, iz + rz, (x, z) => { if (inP(outer, x, z) && !inP(inner, x, z)) K.wall(x, z, x, z, 3, 1); else if (inP(inner, x, z)) c.type[I(x, z)] = vnoise(x * 0.16, z * 0.16, c.seed + 4) > 0.5 ? T.FLAGS : T.DIRT; });
  for (const [x, z] of outer) K.tower(Math.round(x), Math.round(z), 2, 1);
  // the gate at the south of the ring, where the causeway comes in
  let gz = iz; while (gz < iz + rz && !c.wall[I(ix, gz)]) gz++;
  let gz1 = gz; while (c.wall[I(ix, gz1 + 1)]) gz1++;
  const gate = K.gate(ix, gz, gz1, 1, { name: 'gate', drawbridge: { x: ix, z: gz1 + 3 } });
  c.pois.gate = { x: ix, z: gz - 3 };
  // the causeway: from the shore, a bend, the barbican, the drawbridge over the last of the water
  let tipZ = gz1 + 1; while (K.isFloor(ix, tipZ + 1)) tipZ++;
  const sx = sx0, sz = shoreZ(sx) + 1;
  const b1 = { x: Math.round(sx + (ix - sx) * 0.35 + c.int(-8, 8)), z: Math.round((sz + tipZ) / 2) };
  const lay = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = I(x + dx, z + dz); if (c.wall[i] || !c.inside(x + dx, z + dz, 1)) continue; floor(c, x + dx, z + dz, T.FLAGS, 1); c.road[i] = 1; c.keep[i] = 1; } };
  const seg = (a, b) => { const L = Math.max(Math.abs(b.x - a.x), Math.abs(b.z - a.z)); for (let k = 0; k <= L; k++) lay(Math.round(a.x + (b.x - a.x) * k / L), Math.round(a.z + (b.z - a.z) * k / L)); };
  const cz = b1.z - 8, dz = Math.max(tipZ + 4, cz - 8);
  seg({ x: sx, z: sz }, { x: b1.x, z: b1.z + 6 }); seg({ x: b1.x, z: b1.z + 6 }, { x: b1.x, z: cz }); seg({ x: b1.x, z: cz }, { x: ix, z: dz }); seg({ x: ix, z: dz }, { x: ix, z: tipZ + 1 });
  // (the barbican: a yard on the causeway with its own gate; the drawbridge: planks over a cut in it)
  K.flat(b1.x - 4, b1.z - 3, b1.x + 4, b1.z + 3, T.FLAGS, 1);
  K.wall(b1.x - 5, b1.z - 4, b1.x + 5, b1.z - 4, 3, 1); K.wall(b1.x - 5, b1.z - 4, b1.x - 5, b1.z + 3, 3, 1); K.wall(b1.x + 5, b1.z - 4, b1.x + 5, b1.z + 3, 3, 1);
  K.gate(b1.x, b1.z - 4, b1.z - 4, 1, { name: 'barbican' });
  for (let z = tipZ + 1; z <= tipZ + 4; z++) for (let a = -1; a <= 1; a++) { const i = I(ix + a, z); if (!c.wall[i]) { floor(c, ix + a, z, T.PLANK, 1); c.road[i] = 1; } }
  kit(c, 'drawbridge', ix, tipZ + 2.5, { solid: false });
  K.room({ x0: b1.x - 4, z0: b1.z - 3, x1: b1.x + 4, z1: b1.z + 3 }, 'barbican', { packs: 1 });
  // islets off the shore
  for (const s of [-1, 1]) {
    const ox = Math.max(c.x0 + 10, Math.min(c.x1 - 10, sx + s * c.int(26, 40))), oz = shoreZ(ox) - c.int(12, 18);
    if (Math.abs(ox - ix) < rx && oz < iz + rz + 6) continue;
    disc(ox, oz, 5.5, (x, z) => { if (c.inside(x, z, 2) && !c.wall[I(x, z)]) { floor(c, x, z, X.ground(x, z), 1); c.keep[I(x, z)] = 0; } });
    for (let z = oz + 6; z <= c.z1 - 2 && !K.isFloor(ox, z); z++) { const i = I(ox, z); floor(c, ox, z, T.PLANK, 1); c.road[i] = 1; }
    kit(c, 'statue', ox - 2, oz - 2, { broken: 1 }); fire(c, ox + 2, oz - 2, 'lamp', { reach: 6 });
    (X.islets ||= []).push({ x: ox, z: oz }); K.room({ x0: ox - 5, z0: oz - 5, x1: ox + 5, z1: oz + 5 }, 'islet', { packs: 1 });
  }
  // inside the ring: the vigil hall (the donjon) at its heart, the chapel and the flooded stores, barracks, kitchen
  const W2 = { x0: ix - rx + 6, x1: ix + rx - 6, z0: iz - rz + 6, z1: iz + rz - 6, h: 1 };
  const hall = K.house({ x0: ix - 10, x1: ix + 10, z0: iz - 16, z1: iz + 1 }, T.FLOOR, 1, { role: 'hall', door: 's', half: 1, fight: false });
  dressHall(c, K, hall, { kind: 'hall', tables: false, cols: 6 });
  K.path({ x: ix, z: gz - 1 }, { x: ix, z: hall.z1 + 2 });
  const under = K.place(W2, c.int(11, 13), c.int(9, 10), T.FLOOR, { role: 'undercroft' });
  if (under) rect(under.x0 + 2, under.z0 + 3, under.x1 - 2, under.z1 - 2, (x, z) => { if (Math.abs(x - under.mx) > 1 && vnoise(x * 0.4, z * 0.4, c.seed + 30) > 0.42) { const i = I(x, z); c.type[i] = T.WATER; c.block[i] = 1; } });
  K.place(W2, 9, 12, T.FLOOR, { role: 'chapel' }) || K.place(W2, 9, 9, T.FLOOR, { role: 'chapel' });
  K.place(W2, c.int(12, 15), 7, T.FLOOR, { role: 'barracks' }); K.place(W2, 9, 7, T.FLOOR, { role: 'kitchen' }); K.place(W2, 8, 7, T.FLOOR, { role: 'stores' }); K.place(W2, 7, 6, T.FLOOR, { role: 'armoury' });
  kit(c, 'well', ix + c.pick([-1, 1]) * 14, iz + 8, {});
  // the water gate at the back of the ring: a jetty out into the fen, a boathouse at its end
  let wz = iz - 4; while (wz > iz - rz && !c.wall[I(ix + 6, wz)]) wz--;
  let wz0 = wz; while (c.wall[I(ix + 6, wz0 - 1)]) wz0--;
  if (wz > iz - rz + 1) {
    K.gate(ix + 6, wz0, wz, 1, { name: 'water' });
    for (let z = wz0 - 1; z >= wz0 - 9; z--) for (let a = -1; a <= 1; a++) if (c.inside(ix + 6 + a, z, 2) && !c.wall[I(ix + 6 + a, z)]) { floor(c, ix + 6 + a, z, T.PLANK, 1); c.keep[I(ix + 6 + a, z)] = 1; }
    const BH = { x0: ix + 3, x1: ix + 9, z0: wz0 - 16, z1: wz0 - 11 };
    if (c.inside(BH.x0, BH.z0, 3)) K.house(BH, T.PLANK, 1, { role: 'boathouse', door: 's' });
  }
  // a tower with a room in it, reached by a gap in the ring without a door
  const tw = c.towers.filter((t) => t.z < iz).sort((a, b) => a.x - b.x)[c.r() < 0.5 ? 0 : 1];
  if (tw) { const dx = Math.sign(ix - tw.x), dz = Math.sign(iz - tw.z); floor(c, tw.x, tw.z, T.FLOOR, 1); for (let k = 1; k <= 4; k++) { const x = tw.x + dx * k, z = tw.z + (k > 2 ? dz : 0) * (k - 2); if (c.wall[I(x, z)]) floor(c, x, z, T.FLOOR, 1); } c.hidden.push({ x: tw.x, z: tw.z }); c.hiddenAt = { x: tw.x, z: tw.z }; }
  K.room(W2, 'ward', { packs: 9 });
  K.room({ x0: c.x0, z0: c.z1 - 22, x1: c.x1, z1: c.z1 }, 'shore', { packs: 4 });
  c.waystone = { x: ix + 4, z: gz - 4 };
  X.inAt = { x: sx + c.int(-4, 4), z: c.z1, h: 1 }; X.under = under; X.road = { x: sx, z: sz };
}

function mesa(c, K, X) {
  const { I } = c, rock = X.rock;
  // the mesa: rock high over everything north of the flats
  const F = c.z1 - 20;
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => { const i = I(x, z); if (z > F) { floor(c, x, z, vnoise(x * 0.09, z * 0.09, c.seed + 5) > 0.62 ? T.ICE : X.ground(x, z), 0); c.keep[i] = 0; } else { c.type[i] = rock; c.block[i] = 1; c.h[i] = 18 + Math.round(vnoise(x * 0.12, z * 0.12, c.seed + 6) * 3); } });
  // the levels: a ledge along the face at each, the rooms cut into the rock behind it
  const lv = [], s0 = c.r() < 0.5 ? -1 : 1;
  let zTop = F;
  // (the first ledge the face's whole width, the second along one side of the mesa, the third the other, the
  // throne hall on the crown between)
  const widths = [c.W - 18, Math.round(c.W * 0.56), Math.round(c.W * 0.5)], hs = [4, 8, 12];
  for (let k = 0; k < 3; k++) {
    const w = widths[k], sd = k === 0 ? 0 : k === 1 ? s0 : -s0;
    const x0 = sd === 0 ? c.cx - (w >> 1) + c.int(-3, 3) : sd > 0 ? c.x1 - 6 - w - c.int(0, 3) : c.x0 + 6 + c.int(0, 3), ledgeD = k === 2 ? c.int(17, 19) : c.int(10, 12), bandD = k === 2 ? 0 : c.int(11, 13);
    const ledge = { x0, x1: x0 + w - 1, z1: zTop, z0: zTop - ledgeD + 1, h: hs[k] };
    const band = { x0, x1: x0 + w - 1, z1: ledge.z0 - 1, z0: ledge.z0 - bandD, h: hs[k] };
    // (a ledge is worked ground: paving, broken paving, and the mesa's own dust drifted over it)
    K.flat(ledge.x0, ledge.z0, ledge.x1, ledge.z1, (x, z) => { const v = vnoise(x * 0.2, z * 0.2, c.seed + 7); return v > 0.66 ? X.ground(x, z) : v > 0.4 ? T.FLAGS : T.RUIN; }, ledge.h);
    lv.push({ ledge, band, h: hs[k], end: k % 2 ? -s0 : s0 });
    zTop = band.z0 - 1;
  }
  // a parapet along each ledge's lip (a curtain a tile thick), towers at its ends
  for (const { ledge } of lv) { K.wall(ledge.x0, ledge.z1, ledge.x1, ledge.z1, 3, ledge.h); for (const x of [ledge.x0, ledge.x1]) K.tower(x, ledge.z1, 1, ledge.h); }
  // up from the flats: a ramp along the foot of the face, the salt gate at its top
  const L1 = lv[0].ledge, gs = c.r() < 0.5 ? -1 : 1, gx = gs > 0 ? L1.x0 + c.int(10, 16) : L1.x1 - c.int(10, 16);
  for (let k = 0; k < 10; k++) { const x = gx - gs * (10 - k), hh = Math.min(L1.h, Math.round(k * L1.h / 8)); K.flat(x, F + 1, x, F + 3, T.FLAGS, hh); for (let z = F + 1; z <= F + 3; z++) c.road[I(x, z)] = 1; }
  K.flat(gx - 1, F + 1, gx + 1, F + 3, T.FLAGS, L1.h);
  K.gate(gx, L1.z1, L1.z1, L1.h, { name: 'gate' });
  c.pois.gate = { x: gx, z: L1.z1 - 3 };
  // between the ledges: a ramp cut up through the rooms' band at one end, then the other
  for (let k = 0; k + 1 < lv.length; k++) {
    const A = lv[k], B = lv[k + 1].ledge, lo = Math.max(A.ledge.x0, B.x0) + 3, hi = Math.min(A.ledge.x1, B.x1) - 3;
    const x = k === 0 ? (s0 > 0 ? hi : lo) : Math.round((lo + hi) / 2);
    const z0 = A.band.z0, z1 = A.ledge.z0 - 1, len = z1 - z0 + 1;
    for (let z = z1, j = 0; z >= z0; z--, j++) { K.flat(x - 1, z, x + 1, z, T.FLAGS, A.h + Math.min(4, Math.round((j + 1) * 4 / len))); for (let a = -1; a <= 1; a++) c.road[I(x + a, z)] = 1; }
    A.rampX = x;
    for (const s of [-1, 1]) for (let z = z0; z <= z1; z++) if (!K.isFloor(x + s * 2, z)) K.wall(x + s * 2, z, x + s * 2, z, 1, A.h + 4);
    K.flat(x - 1, B.z1, x + 1, B.z1, T.FLAGS, B.h); for (let a = -1; a <= 1; a++) c.road[I(x + a, B.z1)] = 1;
  }
  // the rooms cut into each band: a row of them, rock between, each opening on the ledge by a door in its front wall
  const ROLES = [['cells', 'stores', 'cells', 'stores', 'chamber'], ['barracks', 'armoury', 'kitchen', 'stores', 'chamber']];
  for (let k = 0; k < 2; k++) {
    const { band, h } = lv[k], rx = lv[k].rampX, roles = ROLES[k].slice();
    let x = band.x0 + 2;
    while (x < band.x1 - 6) {
      const w = c.int(7, 12), R = { x0: x, x1: Math.min(band.x1 - 2, x + w - 1), z0: band.z0 + 1, z1: band.z1 - 1 };
      if (R.x1 - R.x0 < 5) break;
      if (rx >= R.x0 - 3 && rx <= R.x1 + 3) { x = rx + 4; continue; }
      const role = roles.shift() || 'chamber';
      K.house(R, T.FLOOR, h, { role, door: 's', kind: 1 });
      x = R.x1 + c.int(3, 5);
    }
  }
  // the top: the court before the throne hall, the hall cut into the mesa's crown, the bell loft at a corner
  const top = lv[2].ledge, hx = Math.round((top.x0 + top.x1) / 2);
  const hall = K.house({ x0: hx - 11, x1: hx + 11, z0: top.z0 - 22, z1: top.z0 - 2 }, T.FLOOR, top.h, { role: 'hall', door: 's', half: 2, fight: false });
  dressHall(c, K, hall, { kind: 'nave', dais: 4, tables: false, cols: 7 });
  const bs = c.r() < 0.5 ? -1 : 1, bell = K.house({ x0: bs > 0 ? top.x1 - 9 : top.x0 + 2, x1: bs > 0 ? top.x1 - 2 : top.x0 + 9, z0: top.z0 + 1, z1: top.z0 + 7 }, T.FLOOR, top.h, { role: 'chapel', door: 's' });
  K.tower(bs > 0 ? bell.x1 + 1 : bell.x0 - 1, bell.z0 - 1, 1, top.h);
  // the treasury behind the throne, by a narrow way without a door
  const tz = hall.z0 - 2, tx = hall.x0 + 2;
  if (tz - 5 > c.z0 + 2) { floor(c, tx, hall.z0 - 1, T.FLOOR, hall.h + 1); c.wall[I(tx, hall.z0 - 1)] = 0; K.flat(tx - 2, tz - 4, tx + 3, tz, T.FLOOR, hall.h + 1); c.hidden.push({ x: tx, z: tz - 2 }); c.hiddenAt = { x: tx + 2, z: tz - 3 }; }
  for (const L of lv) K.room(L.ledge, 'ledge', { packs: L === lv[2] ? 4 : 4 });
  K.room({ x0: c.x0, z0: F + 1, x1: c.x1, z1: c.z1 }, 'flats', { packs: 2 });
  c.waystone = { x: gx + 4 * gs, z: L1.z1 - 3 };
  X.inAt = { x: Math.max(c.x0 + 10, Math.min(c.x1 - 10, gx - gs * 20 + c.int(-6, 6))), z: c.z1, h: 0 };
  X.under = c.blds.find((b) => b.role === 'cells');
  // the flats: brine standing in pans over most of them, a dry way from the road to the foot of the ramp
  const fx = gx - gs * 10;
  rect(c.x0, F + 1, c.x1, c.z1, (x, z) => {
    const t = (c.z1 - z) / Math.max(1, c.z1 - F - 2), px = X.inAt.x + (fx - X.inAt.x) * Math.min(1, t), i = I(x, z);
    if (Math.abs(x - px) <= 4 + vnoise(z * 0.3, 1, c.seed + 41) * 3 || c.road[i] || (z <= F + 5 && Math.abs(x - (gx - gs * 5)) <= 9) || vnoise(x * 0.08, z * 0.08, c.seed + 40) < 0.45) return;
    c.type[i] = T.WATER; c.block[i] = 1; c.keep[i] = 1;
  });
}

// a plane's rock: a slab hanging in nothing, its edge ragged
function slab(c, X, R) {
  const { I } = c;
  rect(R.x0 - 6, R.z0 - 6, R.x1 + 6, R.z1 + 6, (x, z) => {
    const dx = (x - (R.x0 + R.x1) / 2) / ((R.x1 - R.x0) / 2 + 3), dz = (z - (R.z0 + R.z1) / 2) / ((R.z1 - R.z0) / 2 + 3);
    if (dx ** 4 + dz ** 4 > 1 + (vnoise(x * 0.15, z * 0.15, c.seed + 2) - 0.5) * 0.3 || !c.inside(x, z, 1)) return;
    floor(c, x, z, X.ground(x, z), 0); c.keep[I(x, z)] = 0;
  });
}

function palace(c, K, X) {
  const { I } = c;
  // the palace: wings round a court open to the void, the petition way across it on a bridge from the gate wing to
  // the Hall of Petitions; a terrace round it, the forecourt before it
  const PW = c.int(68, 72), PD = c.int(82, 88);
  const P = { x0: c.x0 + 6 + c.int(0, 4), z0: c.z0 + 8 }; P.x1 = P.x0 + PW - 1; P.z1 = P.z0 + PD - 1;
  slab(c, X, { x0: P.x0 - 2, z0: P.z0 - 2, x1: P.x1 + 2, z1: P.z1 + 3 });
  // everything inside its walls is wall until a room is cut from it
  K.wall(P.x0 - 1, P.z0 - 1, P.x1 + 1, P.z1 + 1, 1, 0);
  K.wall(P.x0 - 1, P.z0 - 1, P.x1 + 1, P.z0 - 1, 3, 0); K.wall(P.x0 - 1, P.z1 + 1, P.x1 + 1, P.z1 + 1, 3, 0); K.wall(P.x0 - 1, P.z0 - 1, P.x0 - 1, P.z1 + 1, 3, 0); K.wall(P.x1 + 1, P.z0 - 1, P.x1 + 1, P.z1 + 1, 3, 0);
  const cut = (R, t = T.FLOOR) => { rect(R.x0, R.z0, R.x1, R.z1, (x, z) => { const i = I(x, z); c.wall[i] = 0; floor(c, x, z, t, 0); c.keep[i] = 1; }); };
  const ax = Math.round((P.x0 + P.x1) / 2) + c.int(-3, 3), hd = c.int(19, 22), vw = c.int(11, 13);
  const hallR = { x0: ax - vw, x1: ax + vw, z0: P.z0, z1: P.z0 + hd - 1 };
  const ante = { x0: ax - vw, x1: ax + vw, z0: hallR.z1 + 2, z1: hallR.z1 + 4, kind: 'corr' };
  const V = { x0: ax - vw, x1: ax + vw, z0: ante.z1 + 2, z1: P.z1 - c.int(12, 15) };
  const way = { x0: ax - 2, x1: ax + 2, z0: V.z1 + 2, z1: P.z1, kind: 'way' };
  cut(hallR); cut(ante, T.FLOOR2); cut(way, T.FLOOR2);
  // (the court: open to nothing; the bridge across it)
  rect(V.x0, V.z0, V.x1, V.z1, (x, z) => { const i = I(x, z); c.wall[i] = 0; c.type[i] = T.VOID; c.block[i] = 1; c.keep[i] = 1; });
  rect(ax - 2, V.z0 - 1, ax + 2, V.z1 + 1, (x, z) => { const i = I(x, z); c.wall[i] = 0; floor(c, x, z, T.PLANK, 0); c.keep[i] = 1; c.road[i] = 1; });
  for (let z = V.z0; z <= V.z1; z += 3) for (const sx of [-3, 3]) kit(c, 'post', ax + sx, z, { h: 1.1, solid: false });
  c.bridges = [{ a: { x: ax, z: V.z1 + 1, h: 0 }, b: { x: ax, z: V.z0 - 1, h: 0 }, w: 5, court: true }];
  // the wings: each cut into rooms, a split now and then a corridor instead of a wall
  const regions = [], halls = [way, ante];
  const split = (R, depth) => {
    const w = R.x1 - R.x0 + 1, d = R.z1 - R.z0 + 1;
    if ((w < 13 && d < 13) || (w * d < 150 && c.r() < 0.6) || depth > 6 || (w < 9 || d < 9) && w * d < 220) { regions.push(R); return; }
    const alongX = w > d ? true : w < d ? false : c.r() < 0.5, len = alongX ? w : d;
    const corr = depth <= 2 && len > 26 && c.r() < 0.55, cw = corr ? 5 : 1;
    const at = Math.round(len * (0.35 + c.r() * 0.3));
    if (alongX) { const A = { ...R, x1: R.x0 + at - 1 }, B = { ...R, x0: R.x0 + at + cw }; if (corr) halls.push({ x0: R.x0 + at + 1, x1: R.x0 + at + 3, z0: R.z0, z1: R.z1, kind: 'corr' }); split(A, depth + 1); split(B, depth + 1); }
    else { const A = { ...R, z1: R.z0 + at - 1 }, B = { ...R, z0: R.z0 + at + cw }; if (corr) halls.push({ x0: R.x0, x1: R.x1, z0: R.z0 + at + 1, z1: R.z0 + at + 3, kind: 'corr' }); split(A, depth + 1); split(B, depth + 1); }
  };
  split({ x0: P.x0, x1: ax - vw - 2, z0: P.z0, z1: P.z1 }, 0); split({ x0: ax + vw + 2, x1: P.x1, z0: P.z0, z1: P.z1 }, 0);
  split({ x0: ax - vw, x1: ax - 4, z0: V.z1 + 2, z1: P.z1 }, 2); split({ x0: ax + 4, x1: ax + vw, z0: V.z1 + 2, z1: P.z1 }, 2);
  const rooms = regions.filter((R) => R.x1 - R.x0 >= 3 && R.z1 - R.z0 >= 3), corrs = halls;
  for (const R of rooms) cut(R);
  for (const H of corrs) if (H.kind === 'corr') cut(H, T.FLOOR2);
  // which touch which across a wall a tile thick (or open straight on to a corridor)
  const all = [{ ...hallR, kind: 'hall' }, ...corrs, ...rooms.map((R) => ({ ...R, kind: 'room' }))];
  all.forEach((A, k) => { A.id = k; A.mx = (A.x0 + A.x1) >> 1; A.mz = (A.z0 + A.z1) >> 1; A.nb = []; A.area = (A.x1 - A.x0 + 1) * (A.z1 - A.z0 + 1); });
  for (const A of all) for (const B of all) {
    if (A.id >= B.id) continue;
    const zo = [Math.max(A.z0, B.z0), Math.min(A.z1, B.z1)], xo = [Math.max(A.x0, B.x0), Math.min(A.x1, B.x1)];
    if ((B.x0 - A.x1 === 2 || A.x0 - B.x1 === 2) && zo[1] - zo[0] >= 0) { const x = B.x0 - A.x1 === 2 ? A.x1 + 1 : B.x1 + 1; A.nb.push({ to: B.id, x, z: Math.round((zo[0] + zo[1]) / 2), axis: 'z', span: zo }); B.nb.push({ to: A.id, x, z: Math.round((zo[0] + zo[1]) / 2), axis: 'z', span: zo }); }
    if ((B.z0 - A.z1 === 2 || A.z0 - B.z1 === 2) && xo[1] - xo[0] >= 0) { const z = B.z0 - A.z1 === 2 ? A.z1 + 1 : B.z1 + 1; A.nb.push({ to: B.id, x: Math.round((xo[0] + xo[1]) / 2), z, axis: 'x', span: xo }); B.nb.push({ to: A.id, x: Math.round((xo[0] + xo[1]) / 2), z, axis: 'x', span: xo }); }
  }
  // doors: a tree out from the petition way, then a few more; corridors open where they meet a corridor
  const wayA = all.find((A) => A.kind === 'way'), seen = new Set([wayA.id]), q = [wayA.id], hop = new Map([[wayA.id, 0]]);
  const opened = new Set(), open = (A, e, o = {}) => { const key = Math.min(A.id, e.to) + ':' + Math.max(A.id, e.to); if (opened.has(key)) return; opened.add(key); const big = A.kind !== 'room' && all[e.to].kind !== 'room'; K.door(e.x, e.z, e.axis, big ? 1 : 0, T.FLOOR, 0, { bare: o.bare || big }); };
  // (the hall opens on the way by its great door)
  const hallA = all[0];
  for (let k = 0; k < q.length; k++) {
    const A = all[q[k]];
    for (const e of A.nb.slice().sort(() => c.r() - 0.5)) { if (seen.has(e.to)) continue; seen.add(e.to); hop.set(e.to, hop.get(A.id) + 1); q.push(e.to); open(A, e); }
  }
  for (const A of all) for (const e of A.nb) if (c.r() < 0.18 && A.kind === 'room' && all[e.to].kind === 'room') open(A, e);
  K.door(ax, hallR.z1 + 1, 'x', 2, T.FLOOR2, 0);
  // what each room is: the biggest two halls of petition, the long thin one the silent gallery, those on the way
  // the waiting rooms, the deepest on the far side the withdrawing rooms; one with a single door kept hidden
  const rs = all.filter((A) => A.kind === 'room');
  const big = rs.slice().sort((a, b) => b.area - a.area);
  const role = new Map();
  for (const R of big.slice(0, 2)) role.set(R.id, 'petition');
  const thin = rs.filter((R) => !role.has(R.id)).sort((a, b) => Math.max((b.x1 - b.x0 + 1) / (b.z1 - b.z0 + 1), (b.z1 - b.z0 + 1) / (b.x1 - b.x0 + 1)) - Math.max((a.x1 - a.x0 + 1) / (a.z1 - a.z0 + 1), (a.z1 - a.z0 + 1) / (a.x1 - a.x0 + 1)))[0];
  if (thin) role.set(thin.id, 'gallery');
  const deep = rs.filter((R) => !role.has(R.id) && R.area >= 70).sort((a, b) => (hop.get(b.id) || 0) - (hop.get(a.id) || 0) || b.mz - a.mz);
  if (deep[0]) role.set(deep[0].id, 'cells');
  for (const R of rs) if (!role.has(R.id) && R.nb.some((e) => all[e.to].kind === 'way')) role.set(R.id, 'waiting');
  const courts = rs.filter((R) => !role.has(R.id) && R.area >= 100 && R.area <= 260).slice(0, 2);
  for (const R of courts) { role.set(R.id, 'court'); rect(R.x0, R.z0, R.x1, R.z1, (x, z) => { c.type[I(x, z)] = X.ground(x, z); }); }
  const leaf = rs.filter((R) => !role.has(R.id) && [...opened].filter((k) => k.split(':').map(Number).includes(R.id)).length === 1 && R.area < 90)[0];
  if (leaf) { role.set(leaf.id, 'hidden'); const d = c.doors.findLast?.((dd) => leaf.nb.some((e) => e.x === dd.x && e.z === dd.z)); if (d) { const kk = c.kit.findIndex((p) => p.k === 'door' && p.x === d.x && p.z === d.z); if (kk >= 0) c.kit.splice(kk, 1); d.hidden = true; } c.hidden.push({ x: leaf.mx, z: leaf.mz }); c.hiddenAt = { x: leaf.x0, z: leaf.z0 }; }
  for (const R of rs) if (!role.has(R.id)) role.set(R.id, c.pick(['chamber', 'chamber', 'stores', 'kitchen', 'waiting']));
  for (const R of rs) { const B = { x0: R.x0, z0: R.z0, x1: R.x1, z1: R.z1, h: 0, role: role.get(R.id), mx: R.mx, mz: R.mz, door: (() => { const e = R.nb.find((e2) => opened.has(Math.min(R.id, e2.to) + ':' + Math.max(R.id, e2.to))); return e ? { x: e.x, z: e.z } : null; })(), fight: (hop.get(R.id) || 0) % 2 === 1 || R.area > 100, packs: R.area > 180 ? 2 : 1, loot: ['petition', 'gallery', 'cells', 'stores'].includes(role.get(R.id)) || (hop.get(R.id) || 0) % 3 === 0 }; if (B.role !== 'hidden') c.blds.push(B); else c.hiddenRoom = B; }
  // the Hall of Petitions: the bench of the petitioned at its head, the rows facing it, the rail between
  const H = { ...hallR, h: 0, mx: ax, mz: (hallR.z0 + hallR.z1) >> 1, role: 'hall', door: { x: ax, z: hallR.z1 + 1 } };
  dressHall(c, K, H, { kind: 'hall', tables: false, cols: 9 });
  for (let z = H.z0 + 9; z <= H.z1 - 2; z += 2) for (let x = H.x0 + 2; x <= H.x1 - 2; x++) if (Math.abs(x - ax) > 2 && Math.abs(x - ax) !== 9 && !c.block[I(x, z)]) kit(c, 'bench', x, z, {});
  // the court gate in the garden wall before it, the walk up through the gardens
  const gz = P.z1 + 12, gwx0 = ax - 22, gwx1 = ax + 22;
  slab(c, X, { x0: gwx0 - 2, z0: P.z1, x1: gwx1 + 2, z1: c.z1 - 4 });
  K.wall(gwx0, gz, gwx1, gz, 3, 0);
  for (const x of [gwx0, gwx1]) K.tower(x, gz, 1, 0);
  const gx = ax; K.gate(gx, gz, gz, 0, { name: 'gate' }); c.pois.gate = { x: gx, z: gz - 3 };
  rect(gx - 1, gz + 1, gx + 1, c.z1 - 4, (x, z) => { if (K.isFloor(x, z)) { c.type[I(x, z)] = T.ROAD; c.road[I(x, z)] = 1; } });
  rect(gx - 2, P.z1 + 2, gx + 2, gz - 1, (x, z) => { if (K.isFloor(x, z)) { c.type[I(x, z)] = T.FLAGS; c.road[I(x, z)] = 1; } });
  K.door(ax, P.z1 + 1, 'x', 2, T.FLAGS, 0);
  K.room({ x0: c.x0, z0: P.z1 + 2, x1: c.x1, z1: c.z1 }, 'forecourt', { packs: 2 });
  for (const H2 of corrs) if (H2.kind === 'corr') K.room(H2, 'corridor', { packs: (H2.x1 - H2.x0 + 1) * (H2.z1 - H2.z0 + 1) > 120 ? 1 : 0 });
  for (const x of [P.x0 - 1, P.x1 + 1]) for (const z of [P.z0 - 1, P.z1 + 1]) K.tower(x, z, 2, 0);
  c.waystone = { x: gx + 4, z: gz + 4 };
  X.inAt = { x: gx, z: c.z1 - 4, h: 0 };
  X.under = c.blds.find((b) => b.role === 'cells');
}

function nave(c, K, X) {
  const { I } = c;
  // the rock: long and narrow under a long building, the forecourt before it
  const ax = c.x1 - 29 - c.int(0, 3), B = { x0: ax - 25, x1: ax + 25, z0: c.z0 + 10, z1: c.z1 - 40 };
  slab(c, X, { x0: B.x0 - 2, z0: c.z0 + 5, x1: B.x1 + 2, z1: B.z1 + 4 });
  slab(c, X, { x0: ax - 18, z0: B.z1 - 6, x1: ax + 18, z1: c.z1 - 4 });
  K.wall(B.x0 - 1, B.z0 - 1, B.x1 + 1, B.z1 + 1, 1, 0);
  const cut = (x0, z0, x1, z1, t, h) => rect(Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1), (x, z) => { const i = I(x, z); c.wall[i] = 0; floor(c, x, z, t, h); c.keep[i] = 1; });
  // the nave, the aisles a step up either side of its columns, the galleries over them up their stairs
  const nz0 = B.z0 + 12, nz1 = B.z1;
  cut(ax - 7, nz0, ax + 7, nz1, T.FLOOR, 0);
  rect(ax - 1, nz0, ax + 1, nz1, (x, z) => { c.type[I(x, z)] = T.FLOOR2; });
  for (const s of [-1, 1]) {
    cut(ax + s * 8, nz0 + 2, ax + s * 10, nz1, T.FLOOR, 1);
    cut(ax + s * 12, nz0, ax + s * 15, nz1 - 2, T.FLOOR2, 4);
    for (let z = nz0 + 3; z <= nz1 - 1; z += 3) kit(c, 'pillar', ax + s * 8, z, { h: 4.2, big: 1 });
    // (the stairs: at the ends and the middle, up from the aisle to the gallery)
    for (const z of [nz0 + 6, Math.round((nz0 + nz1) / 2), nz1 - 8]) { rect(ax + s * 11, z, ax + s * 11, z + 1, (x, zz) => { const i = I(x, zz); c.wall[i] = 0; floor(c, x, zz, T.FLOOR, 2); c.keep[i] = 1; }); rect(ax + s * 11, z + 2, ax + s * 11, z + 2, (x, zz) => { const i = I(x, zz); c.wall[i] = 0; floor(c, x, zz, T.FLOOR, 3); }); c.stairs = c.stairs || []; c.stairs.push({ x: ax + s * 11, z, axis: 'x', up: s }); }
  }
  // chapels off the galleries, a wall between each
  const ch = [];
  for (const s of [-1, 1]) for (let z = nz0 + 2; z + 6 <= nz1 - 2; z += 9) {
    const R = { x0: s > 0 ? ax + 17 : ax - 23, x1: s > 0 ? ax + 23 : ax - 17, z0: z, z1: z + 6 };
    if (R.x1 > B.x1 || R.x0 < B.x0) continue;
    ch.push({ R, s });
  }
  // the empty chapel takes the middle of one side, two chapels' room
  const es = c.r() < 0.5 ? -1 : 1, emz = Math.round((nz0 + nz1) / 2);
  const E = { x0: es > 0 ? ax + 17 : ax - 24, x1: es > 0 ? ax + 24 : ax - 17, z0: emz - 7, z1: emz + 7 };
  for (const { R, s } of ch) {
    if (s === es && !(R.z1 < E.z0 - 1 || R.z0 > E.z1 + 1)) continue;
    cut(R.x0, R.z0, R.x1, R.z1, T.FLOOR, 4);
    const dz = R.z0 + 3; K.door(s > 0 ? R.x0 - 1 : R.x1 + 1, dz, 'z', 1, T.FLOOR, 4);
    c.blds.push({ ...R, h: 4, role: 'shrine', mx: (R.x0 + R.x1) >> 1, mz: dz, door: { x: s > 0 ? R.x0 - 1 : R.x1 + 1, z: dz }, fight: (R.z0 >> 3) % 2 === 0 });
    kit(c, 'altar', s > 0 ? R.x1 : R.x0, dz, {}); fire(c, s > 0 ? R.x1 : R.x0, R.z0, 'lamp', { reach: 6 });
  }
  cut(E.x0, E.z0, E.x1, E.z1, T.FLOOR, 4);
  K.door(es > 0 ? E.x0 - 1 : E.x1 + 1, emz, 'z', 1, T.FLOOR, 4);
  const Eb = { ...E, h: 4, role: 'chapel', mx: (E.x0 + E.x1) >> 1, mz: emz, door: { x: es > 0 ? E.x0 - 1 : E.x1 + 1, z: emz } };
  c.blds.push(Eb); c.pois.chapel = { x: Eb.mx, z: emz };
  rect(E.x0, emz, E.x1, emz, (x, z) => { c.type[I(x, z)] = T.FLOOR2; });
  for (let x = E.x0 + 2; x <= E.x1 - 2; x += 2) for (const z of [emz - 3, emz - 5, emz + 3, emz + 5]) kit(c, 'bench', x, z, {});
  kit(c, 'altar', es > 0 ? E.x1 : E.x0, emz, {}); for (const dz of [-2, 2]) fire(c, es > 0 ? E.x1 : E.x0, emz + dz, 'brazier');
  // the throne on its dais at the head of the nave, the apse behind
  const dz0 = B.z0 + 1;
  cut(ax - 7, dz0, ax + 7, nz0 - 1, T.FLOOR2, 3);
  for (let k = 0; k < 3; k++) rect(ax - 7, nz0 + k, ax + 7, nz0 + k, (x, z) => { c.h[I(x, z)] = 2 - k; c.type[I(x, z)] = T.FLOOR2; });
  disc(ax, dz0 + 1, 6.5, (x, z) => { if (z < dz0 + 1 && c.inside(x, z, 2) && z > B.z0 - 2) { const i = I(x, z); c.wall[i] = 0; floor(c, x, z, T.FLOOR2, 3); } });
  kit(c, 'throne', ax, dz0 + 2, { face: [0, 1], big: 1 });
  for (const s of [-1, 1]) { kit(c, 'statue', ax + s * 4, dz0 + 1, {}); fire(c, ax + s * 6, nz0 - 2, 'brazier', { big: 1 }); kit(c, 'banner', ax + s * 7, dz0 + 4, { solid: false, face: [-s, 0] }); kit(c, 'curtain', ax + s * 2, dz0, {}); }
  c.arena = { x: ax, z: dz0 + 6, r: 6, room: { x0: ax - 7, x1: ax + 7, z0: dz0, z1: nz0 + 2 }, kind: 'nave' }; c.pois.arena = { x: ax, z: dz0 + 6 };
  // the counting room: down a stair from the far end of one aisle, under the throne's floor
  const us = -es, cx2 = us > 0 ? ax + 19 : ax - 19, CR = { x0: cx2 - 6, x1: cx2 + 6, z0: B.z0 + 1, z1: B.z0 + 10 };
  const sx = ax + us * 9;
  for (let k = 0; k <= 5; k++) { const z = nz0 + 1 - k; rect(sx - 1, z, sx + 1, z, (x, zz) => { const i = I(x, zz); c.wall[i] = 0; floor(c, x, zz, T.FLOOR, 1 - k); c.keep[i] = 1; }); }
  const sz = nz0 - 4;
  rect(Math.min(sx, CR.x0), sz - 1, Math.max(sx, CR.x1), sz + 1, (x, z) => { if (Math.abs(x - ax) <= 7) return; const i = I(x, z); c.wall[i] = 0; floor(c, x, z, T.FLOOR, -4); c.keep[i] = 1; });
  cut(CR.x0, CR.z0, CR.x1, CR.z1, T.FLOOR, -4);
  const cr = { ...CR, h: -4, role: 'counting', mx: cx2, mz: (CR.z0 + CR.z1) >> 1, door: { x: sx, z: sz } };
  c.blds.push(cr);
  // the narthex inside the doors, the doors, the processional way, the open gate
  K.door(ax, B.z1 + 1, 'x', 2, T.FLOOR, 0);
  const gz = c.z1 - 14;
  rect(ax - 3, B.z1 + 2, ax + 3, c.z1 - 4, (x, z) => { if (K.isFloor(x, z)) { c.type[I(x, z)] = T.FLAGS; c.road[I(x, z)] = 1; } });
  K.wall(ax - 18, gz, ax + 18, gz, 3, 0); for (const x of [ax - 18, ax + 18]) K.tower(x, gz, 2, 0);
  K.gate(ax, gz, gz, 0, { open: true, name: 'gate' });
  c.pois.gate = { x: ax, z: gz - 3 };
  for (const s of [-1, 1]) for (let z = B.z1 + 4; z < gz - 1; z += 4) { if (K.free(ax + s * 6, z)) kit(c, 'statue', ax + s * 6, z, { rot: s * 0.2 }); if (K.free(ax + s * 8, z + 2)) fire(c, ax + s * 8, z + 2, 'lamp', { reach: 7 }); }
  K.room({ x0: ax - 7, z0: nz0 + 4, x1: ax + 7, z1: nz1 }, 'nave', { packs: 4 });
  for (const s of [-1, 1]) { K.room({ x0: Math.min(ax + s * 8, ax + s * 10), x1: Math.max(ax + s * 8, ax + s * 10), z0: nz0, z1: nz1 }, 'aisle', { packs: 1 }); K.room({ x0: Math.min(ax + s * 12, ax + s * 15), x1: Math.max(ax + s * 12, ax + s * 15), z0: nz0, z1: nz1 }, 'gallery', { packs: 2 }); }
  K.room({ x0: c.x0, z0: B.z1 + 2, x1: c.x1, z1: c.z1 }, 'forecourt', { packs: 1 });
  c.waystone = { x: ax + 4, z: gz + 4 };
  X.inAt = { x: ax, z: c.z1 - 4, h: 0 };
  X.under = cr;
}

// =============================================================================================================
export function genKeep(zone, seed) {
  const c = grid(zone, seed), { look } = c, I = c.I, reg = look.reg;
  const plan = zone.plan?.layout || KEEP_PLAN[zone.biome] || ['hold', 'island', 'mesa'][seed % 3];
  c.plan = plan;
  const K = tools(c), X = { rock: ROCK_OF[reg], ground: (x, z) => groundType(reg, x, z, seed) };
  c.outRock = X.rock;
  ({ hold, island, mesa, palace, nave })[plan](c, K, X);
  // the ways in and on
  const back = wayIn(c, K, zone, X.inAt.x, X.inAt.z, X.inAt.h);
  if (!K.isFloor(back.spawn.x, back.spawn.z)) rect(X.inAt.x - 1, back.spawn.z, X.inAt.x + 1, X.inAt.z, (x, z) => { if (!c.wall[I(x, z)] && !K.isFloor(x, z)) { floor(c, x, z, T.ROAD, X.inAt.h); c.road[I(x, z)] = 1; } });
  if (X.under && onOf(zone)) {
    const side = X.under.role === 'counting' ? (X.under.x0 > c.cx ? 'e' : 'w') : 'n';
    wayOut(c, K, zone, X.under, side);
  }
  // the dressing of every building, then the land's trees
  for (const R of c.blds) if (R.role !== 'hall') dressRoom(c, K, R);
  if (c.waystone) { const w = c.waystone; if (!K.free(w.x, w.z)) { for (let k = 0; k < 25; k++) { const x = w.x + (k % 5) - 2, z = w.z + ((k / 5) | 0) - 2; if (K.free(x, z) && !c.road[I(x, z)]) { c.waystone = { x, z }; break; } } } c.block[I(c.waystone.x, c.waystone.z)] = 1; }
  const kinds = look.trees || [];
  if (kinds.length) for (let k = 0; k < 3000; k++) { const x = c.int(c.x0 + 2, c.x1 - 2), z = c.int(c.z0 + 2, c.z1 - 2), i = I(x, z); if (c.block[i] || c.keep[i] || c.road[i] || c.r() > (look.dens || 0) * 1.3) continue; c.trees.push({ id: c.trees.length, x, z, size: 1, kind: c.pick(kinds)[0], v: Math.floor(c.r() * 4), rot: c.r() * 6.28, tall: 0.85 + c.r() * 0.35 }); c.block[i] = 2; }
  flood(c, back.spawn);
  // a chest in every building, in the hidden room, on the spur and the islets; then more till there are eight
  const reached = (R) => { for (let z = R.z0; z <= R.z1; z++) for (let x = R.x0; x <= R.x1; x++) if (c.reach[I(x, z)]) return true; return false; };
  for (const R of c.blds) if (R.role !== 'hall' && R.loot !== false && reached(R)) K.chestIn(R);
  for (const p of [c.hiddenAt, c.spurAt, ...(X.islets || [])].filter(Boolean)) { for (let k = 0; k < 9; k++) { const x = p.x + (k % 3) - 1, z = p.z + ((k / 3) | 0) - 1; if (K.free(x, z) && c.reach[I(x, z)] && !c.chests.some((h) => h.x === x && h.z === z)) { chest(c, x, z); break; } } }
  if (c.arena?.room) { const R = c.arena.room; for (const [x, z] of [[R.x0, R.z0 + 1], [R.x1, R.z0 + 1]]) if (K.free(x, z) && c.reach[I(x, z)]) { chest(c, x, z); break; } }
  flood(c, back.spawn);
  // the rooms the dead keep to: the yards and courts, and every other building
  const rooms = [...c.rooms, ...c.blds.filter((R) => R.role !== 'hall').map((R) => ({ ...R, fight: R.fight ?? (((R.mx * 7 + R.mz * 3) >> 2) % 2 === 0), packs: R.packs ?? 1 }))].map((R) => {
    const tiles = []; rect(R.x0, R.z0, R.x1, R.z1, (x, z) => { const i = I(x, z); if (c.reach[i] && !c.block[i]) tiles.push(i); });
    return { ...R, tiles, area: tiles.length };
  });
  c.roomList = rooms.map((R) => ({ role: R.role, x0: R.x0, z0: R.z0, x1: R.x1, z1: R.z1, h: R.h ?? null, tiles: R.tiles, area: R.area, fight: !!R.fight, packs: R.packs, door: R.door || null }));
  populate(c, { packs: zone.packs || 22, gap: 9, clear: 14, atLeast: 19, rooms: c.roomList.filter((R) => R.tiles.length), where: (x, z, i) => !c.road[i] });
  return seal(c);
}
