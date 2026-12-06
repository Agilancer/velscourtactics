// Built above ground: keeps and a dead city. A keep stands in its land: a road up to the gatehouse, a curtain wall
// with towers at its corners, an outer ward (stores, stables, the well), a second wall and gate, and in the inner
// ward the great hall on the keep's axis with the chapel and the undercroft either side. A city is streets on a
// grid inside its wall: the avenue from the gate to the market, the market's square, the steps at the far end.
import { vnoise } from '../core/util.js';
import { T, groundType } from './map.js';
import { N, grid, floor, disc, rect, kit, light, fire, chest, flood, populate, seal, addExit } from './gen.js';

const ROCK_OF = [T.ROCK, T.SNOWROCK, T.REDROCK, T.ROCK, T.BASALT];
const mid = (R) => ({ x: (R.x0 + R.x1) >> 1, z: (R.z0 + R.z1) >> 1 });
// a wall of `kind` over a rectangle (the ground under a wall is not drawn)
function wallRect(c, x0, z0, x1, z1, kind, v = 0) { rect(x0, z0, x1, z1, (x, z) => { if (!c.inside(x, z)) return; const i = c.I(x, z); c.wall[i] = kind; c.type[i] = T.VOID; c.block[i] = 1; c.keep[i] = 1; if (c.wallVar) c.wallVar[i] = v; }); }
// a building: floor inside, a wall one tile thick round it, doors where asked
function house(c, R, t, doors, kind = 1) {
  wallRect(c, R.x0 - 1, R.z0 - 1, R.x1 + 1, R.z1 + 1, kind);
  rect(R.x0, R.z0, R.x1, R.z1, (x, z) => { floor(c, x, z, t, 0); c.keep[c.I(x, z)] = 1; });
  for (const d of doors) { for (let a = -(d.half ?? 0); a <= (d.half ?? 0); a++) { const x = d.x + (d.axis === 'x' ? a : 0), z = d.z + (d.axis === 'x' ? 0 : a); floor(c, x, z, t, 0); c.keep[c.I(x, z)] = 1; } kit(c, 'door', d.x, d.z, { solid: false, axis: d.axis, big: d.half ? 1 : 0 }); }
  return R;
}
const pair = (R, dx, fn) => { const m = mid(R); fn(m.x - dx, -1); if (dx) fn(m.x + dx, 1); };

// (the keeps: world/gen_keep.js, each built to a plan of its own)
export { genKeep } from './gen_keep.js';

export function genCity(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, I = c.I, cx = c.cx;
  c.wallVar = new Uint8Array(N * N);
  const X0 = c.x0 + 3, X1 = c.x1 - 4, Z0 = c.z0 + 3, Z1 = c.z1 - 4;
  rect(X0, Z0, X1 + 1, Z1 + 1, (x, z) => floor(c, x, z, T.DIRT, 0));
  wallRect(c, X0, Z0, X1 + 1, Z0 + 1, 3); wallRect(c, X0, Z1, X1 + 1, Z1 + 1, 3); wallRect(c, X0, Z0, X0 + 1, Z1 + 1, 3); wallRect(c, X1, Z0, X1 + 1, Z1 + 1, 3);
  for (const [x, z] of [[X0, Z0], [X1, Z0], [X0, Z1], [X1, Z1], [cx - 6, Z1], [cx + 5, Z1]]) wallRect(c, x - 2, z - 2, x + 3, z + 3, 4);
  // streets: the avenue up the middle, lanes beside it, cross streets, the market and the steps
  const street = (x0, z0, x1, z1, t = T.ROAD) => rect(x0, z0, x1, z1, (x, z) => { if (x > X0 + 1 && x < X1 && z > Z0 + 1 && z < Z1) { floor(c, x, z, t, 0); c.road[I(x, z)] = 1; } });
  const xs = [cx - 40, cx - 20, cx + 20, cx + 40].filter((x) => x > X0 + 8 && x < X1 - 8), zs = [];
  for (let z = Z1 - 16; z > Z0 + 34; z -= 18) zs.push(z);
  street(cx - 2, Z0 + 16, cx + 2, Z1 + 1);
  for (const x of xs) street(x - 1, Z0 + 3, x + 1, Z1 - 2);
  for (const z of zs) street(X0 + 2, z - 1, X1 - 1, z + 1);
  street(X0 + 2, Z1 - 3, X1 - 1, Z1 - 2, T.DIRT); street(X0 + 2, Z0 + 2, X1 - 1, Z0 + 3, T.DIRT);
  const mz = zs[Math.floor(zs.length / 2)], market = { x0: cx - 11, z0: mz - 8, x1: cx + 11, z1: mz + 8 };
  street(market.x0, market.z0, market.x1, market.z1, T.FLAGS);
  const steps = { x0: cx - 13, z0: Z0 + 4, x1: cx + 13, z1: Z0 + 21 };
  street(steps.x0, steps.z0, steps.x1, steps.z1, T.FLAGS);
  // the blocks between: houses shoulder to shoulder, here and there one fallen in that can be walked into
  const free = (x, z) => c.type[I(x, z)] === T.DIRT && !c.road[I(x, z)] && !c.wall[I(x, z)];
  const seen = new Uint8Array(N * N);
  let style = 1;
  const ruins = [];
  for (let z = Z0 + 2; z < Z1; z++) for (let x = X0 + 2; x < X1; x++) {
    if (!free(x, z) || seen[I(x, z)]) continue;
    let x1 = x; while (free(x1 + 1, z) && !seen[I(x1 + 1, z)]) x1++;
    let z1 = z; const rowFree = (zz) => { for (let a = x; a <= x1; a++) if (!free(a, zz) || seen[I(a, zz)]) return false; return true; };
    while (rowFree(z1 + 1)) z1++;
    rect(x, z, x1, z1, (a, b) => { seen[I(a, b)] = 1; });
    const bw = x1 - x + 1, bd = z1 - z + 1;
    if (bw < 4 || bd < 4) continue;
    // cut the block into house plots along its longer side
    const along = bw >= bd, len = along ? bw : bd;
    for (let p = 0; p < len;) {
      const wide = Math.min(len - p, c.int(5, 8)), last = len - (p + wide) < 4 ? len - p : wide;
      const R = along ? { x0: x + p, z0: z, x1: x + p + last - 1, z1 } : { x0: x, z0: z + p, x1, z1: z + p + last - 1 };
      p += last;
      const ruin = r() < 0.2 && R.x1 - R.x0 >= 4 && R.z1 - R.z0 >= 4;
      if (ruin) {
        wallRect(c, R.x0, R.z0, R.x1, R.z1, 1);
        const In = { x0: R.x0 + 1, z0: R.z0 + 1, x1: R.x1 - 1, z1: R.z1 - 1 };
        rect(In.x0, In.z0, In.x1, In.z1, (a, b) => floor(c, a, b, T.FLOOR, 0));
        // a gap in whichever wall gives on a street
        const m = mid(R);
        for (const [dx, dz, gx, gz] of [[0, 1, m.x, R.z1], [1, 0, R.x1, m.z], [0, -1, m.x, R.z0], [-1, 0, R.x0, m.z]]) if (c.road[I(gx + dx, gz + dz)]) { floor(c, gx, gz, T.FLOOR, 0); if (r() < 0.6) floor(c, gx + (dz ? 1 : 0), gz + (dx ? 1 : 0), T.FLOOR, 0); break; }
        kit(c, 'rubble', In.x0, In.z0, { solid: false }); kit(c, 'crate', In.x1, In.z0, { rot: 0.4 });
        ruins.push(In);
      } else {
        wallRect(c, R.x0, R.z0, R.x1, R.z1, 5, style++);
        if (style > 250) style = 1;
      }
    }
  }
  // the gate, the lamps up the avenue, the market, the steps
  rect(cx - 1, Z1, cx + 1, Z1 + 1, (x, z) => { floor(c, x, z, T.ROAD, 0); c.road[I(x, z)] = 1; c.wall[I(x, z)] = 0; });
  kit(c, 'portcullis', cx, Z1 + 0.5, { solid: false });
  c.pois.gate = { x: cx, z: Z1 - 3 };
  for (let z = Z1 - 5; z > steps.z1 + 2; z -= 7) for (const s of [-3, 3]) if (!c.block[I(cx + s, z)] && !(z > market.z0 - 1 && z < market.z1 + 1)) fire(c, cx + s, z, 'lamp', { reach: 8 });
  { const m = mid(market); kit(c, 'fountain', m.x, m.z, { tiles: [[m.x, m.z], [m.x + 1, m.z], [m.x - 1, m.z], [m.x, m.z + 1], [m.x, m.z - 1]] });
    for (const [dx, dz, turn] of [[-7, -5, 0], [7, -5, 0], [-7, 5, 2], [7, 5, 2], [-8, 0, 1], [8, 0, 3]]) kit(c, 'stall', m.x + dx, m.z + dz, { turn, tiles: turn % 2 ? [[m.x + dx, m.z + dz], [m.x + dx, m.z + dz + 1]] : [[m.x + dx, m.z + dz], [m.x + dx + 1, m.z + dz]] });
    for (const [dx, dz] of [[-10, -7], [10, -7], [-10, 7], [10, 7]]) fire(c, m.x + dx, m.z + dz, 'lamp', { reach: 9 });
    c.pois.square = m; c.waystone = { x: m.x + 4, z: m.z + 4 }; c.block[I(m.x + 4, m.z + 4)] = 1; }
  { // the steps: three broad flights up to a colonnade before the great doors
    const R = steps, m = mid(R);
    rect(R.x0, R.z0, R.x1, R.z0 + 9, (x, z) => { c.h[I(x, z)] = z <= R.z0 + 5 ? 3 : z <= R.z0 + 7 ? 2 : 1; c.type[I(x, z)] = z <= R.z0 + 5 ? T.FLOOR2 : T.FLAGS; });
    wallRect(c, R.x0, Z0 + 2, R.x1, R.z0 + 1, 5, 251);
    for (let x = R.x0 + 1; x <= R.x1 - 1; x += 3) if (Math.abs(x - m.x) > 2) kit(c, 'pillar', x, R.z0 + 3, { h: 3.6, big: 1 });
    kit(c, 'door', m.x, R.z0 + 2, { solid: false, axis: 'x', big: 1, shut: 1 });
    for (const s of [-1, 1]) { fire(c, m.x + s * 4, R.z0 + 5, 'brazier', { big: 1 }); kit(c, 'statue', m.x + s * 9, R.z0 + 8, { rot: -s * 0.3 }); fire(c, m.x + s * 12, R.z1 - 1, 'lamp', { reach: 9 }); }
    c.arena = { x: m.x, z: R.z0 + 12, r: 8 }; c.pois.arena = { x: m.x, z: R.z0 + 12 };
  }
  for (const In of ruins.slice(0, 5)) { const m = mid(In); if (!c.block[I(m.x, In.z0)] ) chest(c, m.x, In.z0); }
  for (const In of ruins) c.lair.push(mid(In));
  // dead trees where a yard was
  for (let k = 0; k < 500; k++) { const x = c.int(X0 + 3, X1 - 3), z = c.int(Z0 + 3, Z1 - 3), i = I(x, z); if (c.block[i] || c.road[i] || c.type[i] !== T.DIRT || r() > 0.5) continue; c.trees.push({ id: c.trees.length, x, z, size: 1, kind: 'dead', v: Math.floor(r() * 4), rot: r() * 6.28, tall: 0.85 + r() * 0.35 }); c.block[i] = 2; }
  // the ways: the gate back, the great drain on
  const defs = zone.exits, backDef = defs.find((e) => e.back), onDef = defs.find((e) => !e.back);
  kit(c, 'exit_road', cx + 3, Z1 - 1, { solid: true, face: [0, 1], back: true, turn: 0 });
  const back = addExit(c, backDef, [-1, 0, 1].map((a) => ({ x: cx + a, z: Z1 + 1 })), { x: cx, z: Z1 - 4 }, [0, -1]);
  if (onDef) {
    const dz = zs[zs.length - 1], dx = X1 - 2;
    rect(dx - 3, dz - 2, dx, dz + 2, (x, z) => { floor(c, x, z, T.FLAGS, 0); c.road[I(x, z)] = 1; c.wall[I(x, z)] = 0; });
    kit(c, 'exit_' + onDef.via, dx, dz, { solid: false, face: [1, 0] });
    for (const s of [-2, 2]) fire(c, dx - 3, dz + s, 'lamp', { reach: 7 });
    addExit(c, onDef, [-1, 0, 1].map((a) => ({ x: dx, z: dz + a })), { x: dx - 4, z: dz }, [-1, 0]);
    c.pois.drain = { x: dx - 2, z: dz };
  }
  // the country outside the walls, none of it walked; the road runs on out of the gate
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z);
    if (c.type[i] !== T.VOID || c.wall[i]) return;
    const road = Math.abs(x - cx) <= 1 && z > Z1;
    c.type[i] = road ? T.ROAD : vnoise(x * 0.2, z * 0.2, seed + 3) > 0.55 ? T.MOSS : T.GRASS3; c.road[i] = road ? 1 : 0; c.block[i] = 1;
  });
  flood(c, back.spawn);
  populate(c, { packs: zone.packs || 20, gap: 12, clear: 16 });
  void light; void disc;
  return seal(c);
}
