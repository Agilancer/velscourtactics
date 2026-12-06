// One zone's world, by its id (world/zones.js): the Hollow's own map with its ways on added, or a generated one.
// The same id gives the same world every time.
import { buildWorld, TOWN, N, T } from './map.js';
import { ZONE, zoneOf, instOf } from './zones.js';
import { LOOKS } from './looks.js';
import { genOpen } from './gen_open.js';
import { genCave, genDungeon, genFortress, genPlane } from './gen_in.js';
import { genKeep, genCity } from './gen_built.js';
import { dress } from './gen_sets.js';
import { FOLK } from '../data/cast.js';

const GEN = { land: genOpen, mountain: genOpen, desert: genOpen, cave: genCave, dungeon: genDungeon, fortress: genFortress, plane: genPlane, keep: genKeep, city: genCity };
const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) % 1000003 + 17; };

export function buildZone(inst = 'hollow') {
  const zone = zoneOf(inst);
  if (zone.id === 'hollow') return hollow();
  const w = (GEN[zone.kind] || genCave)(zone, hash(instOf(zone)));
  if (zone.waystone === false) w.waystone = null;
  dress(w);           // its named places, its arena, the land's own pieces (world/gen_sets.js)
  return w;
}

// The Hollow: the first map as it always was, with what makes it a zone laid over it. Its four road ends lead on;
// the under-road and the door are by the hill nearest the town; the waystone stands in the square.
function hollow() {
  const w = buildWorld(), zone = ZONE.hollow, I = w.I;
  Object.assign(w, { zone, inst: 'hollow', look: LOOKS.hollow, enclosed: false, wall: null, kit: [], lights: [], warps: new Map(), arena: null, exits: [], pois: {}, bounds: { x0: 0, z0: 0, x1: N - 1, z1: N - 1 } });
  const ends = {
    n: { tiles: [-1, 0, 1].map((a) => ({ x: w.roads.n(1) + a, z: 1 })), spawn: { x: w.roads.n(7), z: 7 }, face: [0, 1] },
    s: { tiles: [-1, 0, 1].map((a) => ({ x: w.roads.s(N - 2) + a, z: N - 2 })), spawn: { x: w.roads.s(N - 8), z: N - 8 }, face: [0, -1] },
    e: { tiles: [-1, 0, 1].map((a) => ({ x: N - 2, z: w.roads.e(N - 2) + a })), spawn: { x: N - 8, z: w.roads.e(N - 8) }, face: [-1, 0] },
    w: { tiles: [-1, 0, 1].map((a) => ({ x: 1, z: w.roads.w(1) + a })), spawn: { x: 7, z: w.roads.w(7) }, face: [1, 0] },
  };
  // the hill: the knoll nearest the town that can be walked to
  const hill = [...w.knolls].sort((a, b) => Math.hypot(a.x - TOWN.cx, a.z - TOWN.cz) - Math.hypot(b.x - TOWN.cx, b.z - TOWN.cz))[0];
  const foot = (dx, dz) => {
    for (let d = hill.rad + 1; d < hill.rad + 9; d++) for (let a = 0; a <= 3; a++) for (const s of [1, -1]) {
      const x = hill.x + dx * d + dz * a * s, z = hill.z + dz * d + dx * a * s, i = I(x, z);
      const out = { x: x + dx * 2, z: z + dz * 2 };
      if (w.reach[i] && !w.block[i] && !w.road[i] && w.h[i] === 0 && w.reach[I(out.x, out.z)] && !w.block[I(out.x, out.z)] && !w.block[I(x + dx, z + dz)] && !ends.__used?.has(i)) { (ends.__used ||= new Set()).add(i); return { tiles: [{ x, z }], spawn: out, face: [dx, dz], at: { x: x - dx, z: z - dz } }; }
    }
    return null;
  };
  ends.under = foot(0, 1); ends.door = foot(1, 0) || foot(-1, 0);
  delete ends.__used;
  for (const def of zone.exits) {
    const e = ends[def.side];
    if (!e) continue;
    const mx = e.tiles.reduce((a, t) => a + t.x, 0) / e.tiles.length, mz = e.tiles.reduce((a, t) => a + t.z, 0) / e.tiles.length;
    w.exits.push({ to: def.to, via: def.via, side: def.side, back: false, x: mx, z: mz, tiles: e.tiles.filter((t) => w.walkable(t.x, t.z)), spawn: e.spawn, face: e.face });
    if (def.via !== 'road') w.kit.push({ k: 'exit_' + def.via, x: e.tiles[0].x, z: e.tiles[0].z, solid: false, face: [-e.face[0], -e.face[1]], hill: true });
    else {
      // a signpost by the road where it leaves the map, on whichever verge is clear
      const [fx, fz] = e.face, px = fz ? 1 : 0, pz = fx ? 1 : 0;
      for (const s of [2, -2, 3, -3]) {
        const x = Math.round(mx) + fx * 4 + px * s, z = Math.round(mz) + fz * 4 + pz * s, i = I(x, z);
        if (w.inMap(x, z) && !w.block[i] && !w.road[i] && w.type[i] !== T.WATER) { w.kit.push({ k: 'exit_road', x, z, turn: fx ? 1 : 0 }); w.block[i] = 1; break; }
      }
    }
  }
  // the waystone, in a corner of the square nobody stands in
  const stand = new Set(FOLK.filter((f) => Array.isArray(f.at)).map((f) => I(f.at[0], f.at[1])));
  for (const [dx, dz] of [[-3, 3], [3, 3], [-3, -3], [3, -3], [-2, 2], [2, 2], [-4, 0], [4, 0]]) {
    const x = TOWN.cx + dx, z = TOWN.cz + dz, i = I(x, z);
    if (w.block[i] || [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => stand.has(I(x + a, z + b)))) continue;
    w.block[i] = 1; w.waystone = { x, z }; break;
  }
  const inn = w.buildings.find((b) => b.id === 'inn');
  w.pois = { 'hollow.well': { id: 'hollow.well', name: 'The Well', x: w.well.x, z: w.well.z }, 'hollow.inn': { id: 'hollow.inn', name: 'The Last Toll', x: inn.front.x, z: inn.front.z },
    'hollow.crypt': { id: 'hollow.crypt', name: 'The Old Crypt', x: w.crypt.x, z: w.crypt.z }, 'hollow.hill': { id: 'hollow.hill', name: 'The Hill', x: hill.x, z: hill.z } };
  w.stand = stand;
  dress(w);           // the Last Toll's four bell frames (world/gen_sets.js)
  return w;
}
