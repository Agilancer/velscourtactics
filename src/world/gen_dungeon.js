// Dungeons: rooms packed into the rock and joined by a tree of passages with loops put back (world/gen_rooms.js), each
// dungeon in its own words. Sunken Asur is a street choked with sand and the house cellars that open off it; the
// Drowned Vaults are strongrooms and flooded halls; the sewers under Carrowmere are channels with walkways, crossings
// and cisterns; the Playhouse is its auditorium with the stage, the wings and the passages behind; Kingsbarrow is long
// galleries of niches and the tombs off them; the Last Door is the Hall of Hands and the door at its end. The boss
// waits in one of a few kinds of hall (a nave with its apse, a pit, a bridge over a drop, the stage, a throne hall),
// always at the far end; the way in is at the south, and the rooms alternate between the dead, quiet and loot.
import { vnoise } from '../core/util.js';
import { T } from './map.js';
import { N, D4, grid, rect, disc, floor, kit, fire, chest, flood, populate, seal, wallUp } from './gen.js';
import { planner, room, fits, put, scatter, tree, link, hopsFrom, inner, rim, wayIn, wayOut } from './gen_rooms.js';

export const DUNGEON_PLAN = { sandcrypt: 'street', vault: 'vaults', sewer: 'sewer', playhouse: 'theatre', crypt: 'galleries', lastdoor: 'hands' };
const HALL = { street: 'nave', vaults: 'pit', sewer: 'bridge', theatre: 'stage', galleries: 'pit', hands: 'nave' };
// the way in, each dungeon's own: [shape, width, depth] (a stair hall drifted with sand, an eight-sided strongroom's
// lobby, a culvert with its channel across, the playhouse's round foyer, a cruciform chapel, a long narrow approach)
const ENTRY = { street: ['rect', 11, 13], vaults: ['oct', 15, 11], sewer: ['rect', 19, 7], theatre: ['round', 15, 11], galleries: ['cross', 17, 13], hands: ['rect', 9, 15], crypt: ['rect', 13, 9] };
const backOf = (z) => z.exits.find((e) => e.back), onOf = (z) => z.exits.find((e) => !e.back);

// ---------------------------------------------------------------- the boss's halls ----
// Each returns the hall (a room, put down) and sets the arena. x: its middle; z0: its north edge.
export function bossHall(c, P, kind, x, z0, o = {}) {
  const look = c.look, I = c.I, b = o.h || 0;
  if (kind === 'pit') {
    // a round hall with a bowl sunk in its middle, stepped down to a floor four half-steps below
    const rad = o.r || 10, R = put(P, room(P, 'round', x - rad, z0, rad * 2 + 1, rad * 2 + 1, { role: 'boss', t: T.FLOOR, h: b }));
    const m = { x: R.x0 + rad, z: R.z0 + rad };
    for (const i of R.tiles) { const X = i % N, Z = (i / N) | 0, d = Math.hypot(X - m.x, Z - m.z); const hh = d < 3.6 ? -4 : d < 7.6 ? -Math.round(7.6 - d) : 0; c.h[i] = b + Math.max(-4, hh); c.type[i] = d < 3.6 ? T.FLOOR2 : d < 7.6 ? T.CAVE : T.FLOOR; }
    R.h = b;
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + 0.39, X = Math.round(m.x + Math.cos(a) * (rad - 1.2)), Z = Math.round(m.z + Math.sin(a) * (rad - 1.2)); if (R.has(X, Z) && Z < m.z + rad - 2) (k % 2 ? fire(c, X, Z, 'brazier', { big: 1 }) : kit(c, 'pillar', X, Z, { h: 3.2, big: 1 })); }
    c.arena = { x: m.x, z: m.z, r: 7, room: R, kind: 'pit' };
    return R;
  }
  if (kind === 'bridge') {
    // a long hall that is all drop but for a bridge up its middle to a dais at its far end
    const w = o.w || 19, d = o.d || 26, R = put(P, room(P, 'rect', x - (w >> 1), z0, w, d, { role: 'boss', h: b }));
    const m = R.cx, deep = o.deep || look.chasm || 'void';
    for (const i of R.tiles) {
      const X = i % N, Z = (i / N) | 0;
      if (Z <= R.z0 + 6) { c.type[i] = Z <= R.z0 + 1 ? T.FLOOR2 : T.FLOOR; continue; }       // the dais
      if (Z >= R.z1 - 2) continue;                                                           // the near landing
      if (Math.abs(X - m) <= 1) { c.type[i] = T.PLANK; continue; }                           // the bridge
      c.block[i] = 1; c.keep[i] = 1;
      if (deep === 'lava') { c.type[i] = T.LAVA; c.h[i] = b - 7; } else if (deep === 'water') { c.type[i] = T.WATER; c.h[i] = b - 5; } else { c.type[i] = T.VOID; c.h[i] = b - 6; }
    }
    for (const s of [-1, 1]) { fire(c, m + s * 3, R.z1 - 1, 'brazier', { big: 1 }); fire(c, m + s * 4, R.z0 + 6, 'brazier', { big: 1 }); kit(c, 'pillar', R.x0 + 1 + (s > 0 ? w - 3 : 0), R.z0 + 1, { h: 3.4, big: 1 }); }
    for (let Z = R.z0 + 8; Z < R.z1 - 3; Z += 4) for (const s of [-1.6, 1.6]) kit(c, 'post', m + s, Z, { solid: false });
    c.arena = { x: m, z: R.z0 + 3, r: 6, room: R, kind: 'bridge' }; c.pois.bridge = { x: m, z: (R.z0 + R.z1) >> 1 };
    return R;
  }
  if (kind === 'nave') {
    // a nave: two rows of columns up to an apse, the seat on a dais in the apse
    const w = o.w || 15, d = o.d || 26, R = put(P, room(P, 'apse', x - (w >> 1), z0, w, d, { role: 'boss', h: b }));
    const m = R.cx, apse = R.z0 + (w >> 1);
    for (const i of R.tiles) { const X = i % N, Z = (i / N) | 0; if (Z <= apse - 1) { c.h[i] = b + 1; c.type[i] = T.FLOOR2; } else if (Math.abs(X - m) <= 1) c.type[i] = T.FLOOR2; }
    for (let Z = apse + 3; Z <= R.z1 - 2; Z += 3) for (const s of [-1, 1]) kit(c, 'pillar', m + s * ((w >> 1) - 2), Z, { h: 3.4, big: 1 });
    kit(c, o.seat || 'throne', m, R.z0 + 1, { face: [0, 1], big: 1 });
    for (const s of [-1, 1]) { fire(c, m + s * 2, apse, 'brazier', { big: 1 }); fire(c, m + s * ((w >> 1) - 1), R.z1 - 1, 'brazier'); kit(c, 'banner', R.x0 + (s > 0 ? w - 1 : 0), apse + 3, { solid: false, face: [-s, 0] }); }
    c.arena = { x: m, z: apse + 2, r: 6, room: R, kind: 'nave' };
    return R;
  }
  // a throne hall: an aisle between columns up to the dais
  const w = o.w || 17, d = o.d || 20, R = put(P, room(P, 'rect', x - (w >> 1), z0, w, d, { role: 'boss', h: b }));
  const m = R.cx;
  for (const i of R.tiles) { const X = i % N, Z = (i / N) | 0; if (Z <= R.z0 + 3) { c.h[i] = b + 1; c.type[i] = T.FLOOR2; } else if (Math.abs(X - m) <= 1) c.type[i] = T.FLOOR2; }
  kit(c, o.seat || 'throne', m, R.z0 + 1, { face: [0, 1], big: 1 });
  for (const s of [-1, 1]) kit(c, 'statue', m + s * 3, R.z0 + 1, { rot: -s * 0.4 });
  for (let Z = R.z0 + 6; Z <= R.z1 - 2; Z += 3) for (const s of [-1, 1]) kit(c, 'pillar', m + s * 5, Z, { h: 3, big: 1 });
  for (const s of [-1, 1]) { fire(c, m + s * 2, R.z0 + 4, 'brazier', { big: 1 }); fire(c, m + s * 7, R.z1 - 1, 'brazier'); }
  c.arena = { x: m, z: R.z0 + 5, r: 7, room: R, kind: 'hall' };
  return R;
}

// ---------------------------------------------------------------- dressing ----
// A room's things by what it is for; `free` keeps the walk through it open (solid things only along its walls or in
// its clear middle, never in a doorway).
function dressRoom(c, P, R, plan) {
  const look = c.look, I = c.I, role = R.role, free = (x, z) => !c.block[I(x, z)] && !c.noStand?.has(I(x, z));
  const mid = inner(P, R, 1), edge = rim(P, R).filter(([x, z]) => free(x, z));
  const torch = look.crystal ? 'crystal' : 'brazier';
  const spread = (list, n, fn) => { for (let k = 0; k < n && list.length; k++) { const j = Math.floor(c.r() * list.length); fn(...list[j]); list.splice(j, 1); } };
  const lit = () => { const L = edge.filter(([x, z]) => !c.lights.some((l) => Math.hypot(l.x - x, l.z - z) < 6)); spread(L, Math.max(1, Math.round(R.area / 70)), (x, z) => fire(c, x, z, R.area > 60 ? 'brazier' : 'torch', { reach: 7 })); };
  if (role === 'entry') {
    rect(R.cx - 1, R.z0, R.cx + 1, R.z1, (x, z) => { if (R.has(x, z)) c.type[I(x, z)] = T.FLOOR2; });
    const off = mid.filter(([x, z]) => Math.abs(x - R.cx) > 2 && free(x, z));
    if (plan === 'sewer') {
      // the channel across the culvert, a plank crossing in the middle of it
      for (const [x, z] of inner(P, R, 0)) if (z === R.cz && Math.abs(x - R.cx) > 1 && !P.doors.some((d) => Math.abs(d.x - x) + Math.abs(d.z - z) <= 2)) { const i = I(x, z); c.type[i] = T.WATER; c.block[i] = 1; } else if (z === R.cz && Math.abs(x - R.cx) <= 1) c.type[I(x, z)] = T.PLANK;
    } else if (plan === 'street') {
      for (const [x, z] of off) if (vnoise(x * 0.4, z * 0.4, c.seed + 21) > 0.5) c.type[I(x, z)] = T.SAND;
      spread(off.slice(), 3, (x, z) => kit(c, 'rubble', x, z, { solid: false }));
    } else if (plan === 'galleries') spread(edge.filter(([x]) => Math.abs(x - R.cx) > 3), 4, (x, z) => kit(c, 'sarcophagus', x, z, { rot: Math.atan2(R.cx - x, R.cz - z) }));
    else if (plan === 'vaults') spread(edge.filter(([x]) => Math.abs(x - R.cx) > 2), 3, (x, z) => kit(c, c.r() < 0.5 ? 'urn' : 'cage', x, z, { rot: Math.atan2(R.cx - x, R.cz - z) }));
    else if (plan === 'theatre') { for (const [x, z] of off) if ((z - R.z0) % 3 === 1 && Math.abs(x - R.cx) > 3 && Math.abs(x - R.cx) < 6) kit(c, 'bench', x, z, { rot: 0 }); }
    else if (plan === 'hands') for (const [x, z, dx, dz] of rim(P, R)) if ((z & 1) && dx) (c.marks ||= []).push({ k: 'hands', x, z, dx, dz });
    lit(); return;
  }
  if (role === 'loot' || role === 'vault' || role === 'hidden') {
    // (chests are set down later, once it is known what can be walked)
    if (role !== 'hidden') { lit(); spread(edge.filter(([x, z]) => free(x, z)), 2, (x, z) => kit(c, look.bones ? 'sarcophagus' : 'statue', x, z, { rot: Math.atan2(R.cx - x, R.cz - z) })); }
    else spread(mid.slice(), 3, (x, z) => kit(c, c.r() < 0.5 ? 'bones' : 'rubble', x, z, { solid: false }));
    return;
  }
  if (role === 'pool') {
    for (const [x, z] of inner(P, R, 2)) { if (Math.hypot(x - R.cx, z - R.cz) < Math.min(R.w, R.d) / 2 - 2) { const i = I(x, z); c.type[i] = T.WATER; c.block[i] = 1; } }
    for (const [x, z] of mid) if (c.type[I(x, z)] !== T.WATER) c.type[I(x, z)] = T.FLOOR2;
    lit(); return;
  }
  if (role === 'shelves') { for (const [x, z, dx, dz] of edge) if ((x + z) % 3) kit(c, 'shelf', x, z, { face: [-dx, -dz] }); if (mid.length) kit(c, 'table', R.cx, R.cz, {}); lit(); return; }
  if (role === 'stores') { spread(edge.slice(), Math.round(edge.length * 0.4), (x, z) => kit(c, c.r() < 0.5 ? 'crate' : 'barrel', x, z, { rot: c.r() * 3 })); lit(); return; }
  if (role === 'tombs') { for (const [x, z, dx, dz] of edge) if ((x * 3 + z) % 3 === 0) kit(c, 'sarcophagus', x, z, { face: [dx, dz] }); if (R.area > 80) kit(c, 'altar', R.cx, R.cz, {}); lit(); return; }
  if (role === 'shrine') { kit(c, 'altar', R.cx, R.cz, {}); for (const s of [-1, 1]) if (free(R.cx + s * 2, R.cz)) fire(c, R.cx + s * 2, R.cz, torch); return; }
  if (role === 'pillars') { for (const [x, z] of mid) if ((x - R.cx) % 3 === 0 && (z - R.cz) % 3 === 0 && Math.abs(x - R.cx) > 1 && free(x, z)) kit(c, 'pillar', x, z, { h: 2.8 }); lit(); return; }
  // a room the dead are in: what is lying about, and a light or two
  lit();
  spread(mid.filter(([x, z]) => free(x, z)), Math.round(R.area / 40), (x, z) => kit(c, look.bones && c.r() < 0.6 ? 'bones' : 'rubble', x, z, { solid: false }));
}

// ---------------------------------------------------------------- the plans ----
// Each lays its own rooms (the hall and the way in are down already) and says which room the plan's places are.
const PLANS = {
  // Kingsbarrow: long galleries with a niche every other tile, the tombs off them
  galleries(c, P, ctx) {
    const { area } = ctx, out = [];
    for (let k = 0; k < 7; k++) {
      const along = c.r() < 0.6, len = c.int(18, 30);
      const G = scatter(P, 'rect', along ? 3 : len, along ? len : 3, area, { role: 'gallery', packs: 2 }, 80);
      if (G) out.push(G);
    }
    for (let k = 0; k < 6; k++) { const s = c.int(9, 13); scatter(P, c.pick(['oct', 'round', 'cross']), s, s, area, { role: 'tombs' }); }
    ctx.pool = out.sort((a, b) => b.area - a.area)[0];
    ctx.kinds = [['rect', 5, 9], ['oct', 7, 11], ['L', 7, 11], ['round', 7, 9]];
  },
  // Sunken Asur: the street, winding north through the sand, and the cellars that open off it
  street(c, P, ctx) {
    const { area, entry, hall } = ctx, I = c.I;
    const pts = [{ x: entry.cx, z: entry.z0 - 4 }];
    let x = entry.cx, z = entry.z0 - 4, vert = true;
    while (z > hall.z1 + 10) {
      if (vert) z = Math.max(hall.z1 + 8, z - c.int(12, 20));
      else { const nx = Math.max(area.x0 + 8, Math.min(area.x1 - 8, x + (c.r() < 0.5 ? -1 : 1) * c.int(10, 22))); x = Math.abs(nx - x) < 6 ? x + (x < c.cx ? 12 : -12) : nx; }
      pts.push({ x, z }); vert = !vert;
    }
    pts.push({ x: hall.cx, z }, { x: hall.cx, z: hall.z1 + 4 });
    const runs = [];
    for (let k = 0; k + 1 < pts.length; k++) { const a = pts[k], b = pts[k + 1]; runs.push({ x0: Math.min(a.x, b.x) - 3, z0: Math.min(a.z, b.z) - 3, x1: Math.max(a.x, b.x) + 3, z1: Math.max(a.z, b.z) + 3 }); }
    const S = room(P, 'rect', Math.min(...runs.map((q) => q.x0)), Math.min(...runs.map((q) => q.z0)), 1, 1, { role: 'street', t: T.CAVE, packs: 4 });
    S.x1 = Math.max(...runs.map((q) => q.x1)); S.z1 = Math.max(...runs.map((q) => q.z1)); S.w = S.x1 - S.x0 + 1; S.d = S.z1 - S.z0 + 1;
    S.has = (X, Z) => runs.some((q) => X >= q.x0 && X <= q.x1 && Z >= q.z0 && Z <= q.z1) && !entry.has(X, Z) && !hall.has(X, Z);
    put(P, S);
    // (the street runs straight on from the way in and up to the hall's door: it is the hall's antechamber)
    S.links.push(entry.id, hall.id); entry.links.push(S.id); hall.links.push(S.id);
    ctx.ante = S; ctx.pre = new Set([S.id, entry.id, hall.id]);
    // the sand: drifts lifted a half-step, the old paving where it shows through
    for (const i of S.tiles) { const X = i % N, Z = (i / N) | 0, n = vnoise(X * 0.18, Z * 0.18, c.seed + 21); c.type[i] = n < 0.36 ? T.FLOOR : T.CAVE; c.h[i] = n > 0.7 ? 1 : 0; }
    ctx.street = S;
    // the cellars: down a few steps from a door in the street's wall
    const sides = [];
    for (const i of S.tiles) { const X = i % N, Z = (i / N) | 0; for (const [dx, dz] of D4) if (!S.has(X + dx, Z + dz) && P.occ[I(X + dx, Z + dz)] < 0) sides.push([X, Z, dx, dz]); }
    let n = 0;
    for (let t = 0; t < 220 && n < 16; t++) {
      const [X, Z, dx, dz] = c.pick(sides), w = c.int(5, 9), d = c.int(5, 8), off = 3;
      const x0 = dx ? (dx > 0 ? X + off : X - off - w + 1) : X - c.int(1, w - 2), z0 = dz ? (dz > 0 ? Z + off : Z - off - d + 1) : Z - c.int(1, d - 2);
      const R = room(P, c.r() < 0.25 ? 'L' : 'rect', x0, z0, w, d, { role: 'cellar', h: -2 });
      if (!fits(P, R, 2)) continue;
      put(P, R); n++;
      // its door: a short stair straight down from the street
      link(P, S, R, { hw: 0, bend: 0 });
    }
    ctx.kinds = [['rect', 6, 10], ['L', 8, 11], ['oct', 8, 11]];
    ctx.roles = ['pool', 'shelves'];
  },
  // the Drowned Vaults: flooded halls (a walk round the edge and a causeway across) and strongrooms behind narrow ways
  vaults(c, P, ctx) {
    const { area } = ctx, I = c.I, halls = [];
    for (let k = 0; k < 4; k++) { const w = c.int(15, 19), d = c.int(11, 15), H = scatter(P, 'rect', w, d, area, { role: 'flooded', packs: 2 }, 80); if (H) halls.push(H); }
    for (const H of halls) {
      const across = H.w > H.d;
      for (const i of H.tiles) { const X = i % N, Z = (i / N) | 0, e = Math.min(X - H.x0, H.x1 - X, Z - H.z0, H.z1 - Z); if (e < 2 || (across ? Math.abs(Z - H.cz) <= 1 : Math.abs(X - H.cx) <= 1)) continue; c.type[i] = T.WATER; c.block[i] = 1; }
      for (let X = H.x0 + 4; X <= H.x1 - 4; X += 4) for (const Z of [H.z0 + 3, H.z1 - 3]) if (c.type[I(X, Z)] === T.WATER) kit(c, 'pillar', X, Z, { h: 3, broken: (X + Z) % 3 === 0 });
    }
    for (let k = 0; k < 9; k++) { const s = c.int(5, 7); scatter(P, 'rect', s, s, area, { role: 'strong', gap: 3 }); }
    ctx.pool = halls[0]; ctx.narrow = (R) => R.role === 'strong';
    ctx.kinds = [['rect', 7, 11], ['oct', 9, 11], ['L', 8, 11]];
  },
  // under Carrowmere: a winding channel of water with walkways either side, junctions and cisterns off it
  sewer(c, P, ctx) {
    const { area, entry, hall } = ctx, I = c.I;
    const J = [{ x: entry.cx + c.int(-6, 6), z: entry.z0 - 7 }];
    let x = J[0].x, z = J[0].z, vert = true;
    while (z > hall.z1 + 16) {
      if (vert) z = Math.max(hall.z1 + 12, z - c.int(20, 30));
      else { const nx = Math.max(area.x0 + 14, Math.min(area.x1 - 14, x + (c.r() < 0.5 ? -1 : 1) * c.int(18, 30))); x = Math.abs(nx - x) < 14 ? x + (x < c.cx ? 20 : -20) : nx; }
      J.push({ x, z }); vert = !vert;
    }
    const chans = [], juncs = [];
    const junc = (p) => { const R = room(P, c.r() < 0.5 ? 'oct' : 'round', p.x - 4, p.z - 4, 9, 9, { role: 'junction' }); if (!fits(P, R, 1)) return null; put(P, R); juncs.push(R); return R; };
    const chan = (a, b) => {
      const v = a.x === b.x, R = v ? room(P, 'rect', a.x - 3, Math.min(a.z, b.z) + 5, 7, Math.abs(a.z - b.z) - 9, { role: 'channel', axis: 'z', packs: 2 }) : room(P, 'rect', Math.min(a.x, b.x) + 5, a.z - 3, Math.abs(a.x - b.x) - 9, 7, { role: 'channel', axis: 'x', packs: 2 });
      if (R.w < 2 || R.d < 2 || !fits(P, R, 0)) return null;
      put(P, R); chans.push(R); return R;
    };
    let prev = junc(J[0]);
    for (let k = 1; k < J.length && prev; k++) { const q = junc(J[k]); if (!q) break; const ch = chan(J[k - 1], J[k]); if (ch) { ch.links.push(prev.id, q.id); prev.links.push(ch.id); q.links.push(ch.id); } prev = q; }
    // side channels off the junctions, each to a cistern
    for (const Q of juncs.slice(0, -1)) {
      if (c.r() < 0.2) continue;
      const s = c.r() < 0.5 ? -1 : 1, len = c.int(14, 22), cx = Q.cx + s * (len + 4);
      const ci = room(P, 'round', cx - 6, Q.cz - 6, 13, 13, { role: 'cistern', packs: 1 });
      const ch = room(P, 'rect', Math.min(Q.cx, cx) + (s > 0 ? 5 : 7), Q.cz - 3, len - 7, 7, { role: 'channel', axis: 'x', packs: 1 });
      if (ch.w < 3 || !fits(P, ci, 2) || !fits(P, ch, 0)) continue;
      put(P, ci); put(P, ch); chans.push(ch); ch.links.push(Q.id, ci.id); Q.links.push(ch.id); ci.links.push(ch.id);
    }
    // the water: three tiles of it down the middle of each channel, a crossing every seven tiles, a sump in each junction
    for (const R of chans) for (const i of R.tiles) {
      const X = i % N, Z = (i / N) | 0, m = R.axis === 'z' ? X - R.x0 : Z - R.z0, along = R.axis === 'z' ? Z - R.z0 : X - R.x0;
      if (m >= 2 && m <= 4) { if (along % 7 === 3) { c.type[i] = T.PLANK; continue; } c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = -1; } else c.type[i] = T.FLOOR2;
    }
    for (const R of P.rooms.filter((q) => q.role === 'cistern')) disc(R.cx, R.cz, 3.6, (X, Z) => { const i = I(X, Z); if (R.has(X, Z)) { c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = -1; } });
    for (const R of juncs) { const i = I(R.cx, R.cz); c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = -1; }
    ctx.pool = P.rooms.find((q) => q.role === 'cistern') || juncs[1];
    ctx.kinds = [['rect', 6, 10], ['oct', 8, 11], ['L', 8, 11], ['round', 8, 10]];
    ctx.pre = new Set([...chans, ...juncs].map((q) => q.id));
  },
  // the Playhouse: wings either side of the stage, the passage behind it, and the company's rooms
  theatre(c, P, ctx) {
    const { hall, area } = ctx, I = c.I, sz = hall.z0;
    for (const s of [-1, 1]) {
      const x0 = s < 0 ? hall.x0 - 3 - 7 : hall.x1 + 3, W = room(P, 'rect', x0, sz, 7, 8, { role: 'wing', h: 2, t: T.CAVE });
      if (!fits(P, W, 2)) continue;
      put(P, W);
      // straight through to the stage's side, level with it
      rect(s < 0 ? W.x1 + 1 : hall.x1 + 1, sz + 2, s < 0 ? hall.x0 - 1 : W.x0 - 1, sz + 4, (X, Z) => { floor(c, X, Z, T.CAVE, 2); P.corr[I(X, Z)] = 1; });
      W.links.push(hall.id); hall.links.push(W.id);
      ctx.wings = (ctx.wings || []).concat(W);
    }
    // behind the stage: one passage from wing to wing
    if (ctx.wings?.length === 2) { const [A, B] = ctx.wings; rect(A.cx, sz - 3, B.cx, sz - 2, (X, Z) => { if (c.type[I(X, Z)] === T.VOID) { floor(c, X, Z, T.CAVE, 2); P.corr[I(X, Z)] = 1; } }); for (const W of ctx.wings) rect(W.cx, sz - 3, W.cx + 1, sz - 1, (X, Z) => { if (c.type[I(X, Z)] === T.VOID) { floor(c, X, Z, T.CAVE, 2); P.corr[I(X, Z)] = 1; } }); ctx.back = { x: hall.cx, z: sz - 3 }; }
    for (const [kind, w, d, role] of [['rect', 9, 7, 'shelves'], ['rect', 10, 8, 'pool'], ['L', 9, 9, 'stores'], ['rect', 6, 5, 'dressing'], ['rect', 6, 5, 'dressing'], ['rect', 6, 5, 'dressing'], ['oct', 11, 11, null]]) scatter(P, kind, w, d, area, { role });
    ctx.kinds = [['rect', 6, 9], ['L', 8, 10], ['rect', 8, 11]];
  },
  // the Last Door: the Hall of Hands, long and pillared, straight up to the door; the key room and the cells off it
  hands(c, P, ctx) {
    const { hall, entry } = ctx;
    const len = Math.max(26, Math.min(44, entry.z0 - hall.z1 - 30)), H = put(P, room(P, 'rect', hall.cx - 4, hall.z1 + 4, 9, len, { role: 'hands', packs: 3 }));
    for (let Z = H.z0 + 2; Z <= H.z1 - 2; Z += 3) for (const s of [-1, 1]) kit(c, 'pillar', H.cx + s * 3, Z, { h: 3.2 });
    for (let Z = H.z0 + 1; Z <= H.z1; Z++) c.type[c.I(H.cx, Z)] = T.FLOOR2;
    ctx.ante = H; ctx.pool = H;
    ctx.kinds = [['rect', 5, 8], ['oct', 7, 11], ['round', 7, 9], ['cross', 9, 11]];
  },
  crypt(c, P, ctx) { ctx.kinds = [['rect', 6, 11], ['oct', 7, 11], ['L', 8, 12], ['round', 7, 10], ['cross', 9, 12], ['rect', 3, 18]]; },
};

// ---------------------------------------------------------------- the dungeon ----
export function genDungeon(zone, seed) {
  const c = grid(zone, seed), { look } = c, I = c.I;
  const plan = zone.plan?.layout || DUNGEON_PLAN[zone.biome] || 'crypt';
  const hallKind = zone.plan?.hall || (zone.endless ? ['nave', 'pit', 'bridge', 'hall'][seed % 4] : HALL[plan] || 'hall');
  c.plan = plan;
  const P = planner(c, { gap: 3 }), big = c.W * c.D;
  // the way in at the south, somewhere along it; the boss's hall at the north, somewhere else along it
  const ex = Math.round(c.x0 + c.W * (0.3 + c.r() * 0.4)), hx = Math.round(c.x0 + c.W * (0.3 + c.r() * 0.4));
  const [eK, eW, eD] = ENTRY[plan] || ENTRY.crypt, entry = put(P, room(P, eK, ex - (eW >> 1), c.z1 - 6 - eD, eW, eD, { role: 'entry' }));
  let hall;
  if (hallKind === 'stage') hall = theatreHall(c, P, hx, c.z0 + 8);
  else hall = bossHall(c, P, hallKind, hx, c.z0 + 6, { seat: look.bones ? 'sarcophagus_great' : look.flood ? 'altar' : 'throne', deep: look.flood ? 'water' : undefined });
  const area = { x0: c.x0 + 4, z0: c.z0 + 4, x1: c.x1 - 4, z1: c.z1 - 4 };
  const ctx = { area, entry, hall };
  (PLANS[plan] || PLANS.crypt)(c, P, ctx);
  ctx.plan = plan; ctx.hallKind = hallKind;
  return finishRooms(c, P, zone, ctx);
}

/** The second half of every zone of rooms: the rock filled with rooms till the floor is big enough, the tree of ways
 *  with its loops, a hidden room or two, what each room is for, its things, the waystone, the ways in and on, the
 *  walls, the chests and the dead. ctx: { entry, hall, hallKind, area, kinds, ante?, pre?, narrow?, wings?, back?,
 *  roles?, treasure?, pool?, plan, fill?, loops?, places? (sets the zone's own places) }. */
export function finishRooms(c, P, zone, ctx) {
  const { look } = c, I = c.I, seed = c.seed, big = c.W * c.D, { entry, hall, hallKind, area, plan } = ctx;
  // the antechamber before the hall (unless the plan has one)
  const ante = ctx.ante || put(P, (() => { for (let t = 0; t < 40; t++) { const w = c.int(9, 13), d = c.int(7, 9), R = room(P, c.pick(['rect', 'oct']), hall.cx - (w >> 1) + c.int(-4, 4), hall.z1 + 4 + c.int(0, 3), w, d, { role: 'ante', h: hall.h }); if (fits(P, R)) return R; } return room(P, 'rect', hall.cx - 3, hall.z1 + 4, 7, 5, { role: 'ante', h: hall.h }); })());
  // and the rest of the rock filled with rooms till the floor is big enough
  const want = big * (ctx.fill ?? (zone.endless ? 0.2 : 0.26));
  let got = P.rooms.reduce((a, R) => a + R.area, 0), miss = 0;
  while (got < want && miss < 60) {
    const [kind, a, b] = c.pick(ctx.kinds), w = c.int(a, b), d = kind === 'rect' && a < 5 ? c.int(16, 24) : c.int(a, b);
    const R = scatter(P, kind, c.r() < 0.5 ? w : d, c.r() < 0.5 ? d : w, area, {}, 20);
    if (R && ctx.hAt) { R.h = ctx.hAt(R); for (const i of R.tiles) c.h[i] = R.h; }
    if (R) { got += R.area; miss = 0; } else miss++;
  }
  // the tree of ways and its loops: the hall only by its antechamber (and a theatre's wings)
  const joinable = (A, B) => (![A, B].includes(hall) || [A, B].includes(ante) || (ctx.wings || []).some((W) => [A, B].includes(W))) && Math.abs(A.h - B.h) <= 3 && (!ctx.joinable || ctx.joinable(A, B));
  const pre = ctx.pre || new Set();
  for (const [A, B] of tree(P, P.rooms.filter((R) => R !== hall), ctx.loops ?? (plan === 'galleries' || plan === 'sewer' ? 3 : 2), joinable)) {
    if (pre.has(A.id) && pre.has(B.id) && A.links.includes(B.id)) continue;
    const narrow = ctx.narrow?.(A) || ctx.narrow?.(B);
    link(P, A, B, { hw: narrow ? 0 : 1 });
  }
  if (!ante.links.includes(hall.id)) link(P, ante, hall, { hw: 1, bend: 0 });
  // a hidden room: off some quiet corner, by a way too narrow to notice
  const hops = hopsFrom(P, entry);
  for (let t = 0, made = 0; t < 30 && made < (big > 12000 ? 2 : 1); t++) {
    const H = scatter(P, c.pick(['round', 'rect', 'oct']), c.int(5, 7), c.int(5, 7), area, { role: 'hidden' }, 10);
    if (!H) continue;
    const from = P.rooms.filter((R) => R !== H && R !== hall && R !== entry && R.role !== 'hidden' && hops[R.id] > 1).sort((a, b) => Math.hypot(a.cx - H.cx, a.cz - H.cz) - Math.hypot(b.cx - H.cx, b.cz - H.cz))[0];
    if (from) { H.h = from.h; for (const i of H.tiles) c.h[i] = H.h; }
    if (from && link(P, from, H, { hw: 0, hidden: true, bend: 1 })) { made++; (c.hidden ||= []).push({ x: H.cx, z: H.cz, from: from.id }); }
  }
  // what each room is for: dead ends hold loot, the rest take turns between the dead and quiet, the big ones always fight
  const h2 = hopsFrom(P, entry);
  const extraRoles = (ctx.roles || []).slice();
  for (const R of P.rooms) {
    if (R === hall || R === entry) { R.fight = false; continue; }
    if (R.role === 'hidden') { R.fight = false; continue; }
    if (R === ante) { R.fight = true; continue; }
    const dead = R.links.length === 1 && R.area < 90;
    if (!R.role && dead) R.role = h2[R.id] > 3 && c.r() < 0.4 ? 'vault' : 'loot';
    if (R.role === 'strong' || R.role === 'cellar') R.loot = dead || c.r() < 0.3;
    if (!R.role) R.role = extraRoles.shift() || null;
    R.fight = ['loot', 'shrine', 'shelves', 'pool', 'junction', 'dressing', 'wing'].includes(R.role) ? false : R.role === 'vault' || ['street', 'gallery', 'channel', 'flooded', 'hands', 'cistern'].includes(R.role) || R.area > 150 || h2[R.id] % 2 === 1;
    if (!R.fight && !R.role) R.role = c.pick(plan === 'galleries' ? ['tombs', 'shrine'] : plan === 'sewer' ? ['stores', 'shrine'] : plan === 'vaults' ? ['stores', 'pool'] : ['shrine', 'stores', 'pillars']);
  }
  // the plan's places
  const byRole = (r) => P.rooms.filter((R) => R.role === r);
  const loot = [...byRole('vault'), ...byRole('loot')].sort((a, b) => h2[b.id] - h2[a.id]);
  ctx.treasure ||= byRole('shelves')[0] || loot[0] || byRole('strong')[0] || P.rooms[2];
  ctx.pool ||= byRole('pool')[0] || P.rooms[3];
  if (ctx.treasure.role !== 'shelves' && ctx.treasure.role !== 'vault') ctx.treasure.role = 'vault';
  // ---- dressing, the doorways, the plan's own touches ----
  for (const d of P.doors) kit(c, 'door', d.x, d.z, { solid: false, axis: d.axis, big: d.w ? 1 : 0 });
  for (const R of P.rooms) if (R !== hall) dressRoom(c, P, R, plan);
  if (plan === 'galleries') niches(c, P);
  if (plan === 'hands') for (const [x, z, dx, dz] of rim(P, ctx.ante)) if ((z & 1) && dx) (c.marks ||= []).push({ k: 'hands', x, z, dx, dz });
  if (look.flood) for (const R of P.rooms) if (R.fight && R.role !== 'flooded' && R.role !== 'channel' && R !== ante) for (const [x, z] of inner(P, R, 1)) { const i = I(x, z); if (!c.block[i] && Math.abs(x - R.cx) > 1 && vnoise(x * 0.3, z * 0.3, seed + 7) > 1 - look.flood * 0.6) { c.type[i] = T.WATER; c.block[i] = 1; } }
  // the waystone, in the way in's corner; the ways in and on
  { const t = entry.tiles.map((i) => [i % N, (i / N) | 0]).filter(([x, z]) => Math.abs(x - entry.cx) > 2 && !c.block[I(x, z)] && entry.has(x - 1, z) && entry.has(x + 1, z) && entry.has(x, z - 1) && entry.has(x, z + 1))
      .sort((a, b) => Math.hypot(a[0] - entry.x0 - 2, a[1] - entry.z0 - 2) - Math.hypot(b[0] - entry.x0 - 2, b[1] - entry.z0 - 2))[0] || [entry.x0 + 2, entry.z0 + 2];
    c.waystone = { x: t[0], z: t[1] }; c.block[I(t[0], t[1])] = 1; }
  const back = wayIn(c, backOf(zone), entry.cx, entry.z1 + 1);
  if (onOf(zone)) {
    const col = hall.kind === 'apse' || hall.kind === 'round' ? hall.cx + 4 * (c.r() < 0.5 ? -1 : 1) : hall.x1 - 2;
    if (hallKind === 'stage' && ctx.back) { const e = wayOut(c, onOf(zone), { x0: ctx.back.x - 2, x1: ctx.back.x + 2, z0: ctx.back.z, z1: ctx.back.z + 1, has: (X, Z) => Z >= ctx.back.z && Z <= ctx.back.z + 1 }, ctx.back.x, T.CAVE); e.spawn = { x: ctx.back.x, z: ctx.back.z + 1 }; }
    else wayOut(c, onOf(zone), hall, col);
  }
  wallUp(c, 1, 60, { lift: true });
  flood(c, back.spawn);
  // the chests: one in every dead end, the vaults two, the hidden rooms one, and caches in quiet rooms to make six
  const chestIn = (R) => {
    const spots = rim(P, R).filter(([x, z]) => c.reach[I(x, z)] && !c.block[I(x, z)] && !c.noStand?.has(I(x, z)) && D4.some(([dx, dz]) => c.reach[I(x + dx, z + dz)] && !c.block[I(x + dx, z + dz)] && R.has(x + dx, z + dz)));
    if (!spots.length) return false;
    const [x, z] = spots.sort((a, b) => (a[1] - b[1]) || (a[0] - b[0]))[0];
    chest(c, x, z); return true;
  };
  for (const R of [...byRole('hidden'), ...byRole('vault'), ...loot.filter((q) => q.role === 'loot'), ...P.rooms.filter((q) => q.loot)]) { if (c.chests.length >= 12) break; chestIn(R); if (R.role === 'vault') chestIn(R); }
  for (const R of P.rooms.filter((q) => !q.fight && q !== entry && q !== hall)) { if (c.chests.length >= 7) break; if (!c.chests.some((ch) => R.has(ch.x, ch.z))) chestIn(R); }
  flood(c, back.spawn);
  c.pois.treasure = { x: ctx.treasure.cx, z: ctx.treasure.cz }; c.pois.pool = { x: ctx.pool.cx, z: ctx.pool.cz }; c.pois.arena ||= { x: c.arena.x, z: c.arena.z };
  ctx.places?.(c, P, ctx);
  c.roomList = P.rooms; c.doors = P.doors; c.stairs = P.stairs;
  const fightRooms = P.rooms.filter((R) => R.fight).length;
  populate(c, { packs: zone.packs || Math.max(16, Math.min(30, Math.round(fightRooms * 1.2))), gap: 8, clear: 12, rooms: P.rooms, atLeast: 16 });
  return seal(c);
}

// the Playhouse's auditorium: the stage across its north end, the pit below it, the seats climbing away to the south
function theatreHall(c, P, x, z0) {
  const w = 27, d = 28, R = put(P, room(P, 'rect', x - 13, z0, w, d, { role: 'boss', h: 0 })), I = c.I, m = R.cx;
  for (const i of R.tiles) {
    const X = i % N, Z = (i / N) | 0, k = Z - R.z0;
    if (k <= 5) { c.h[i] = 2; c.type[i] = T.CAVE; continue; }                                  // the stage
    if (k === 6 && Math.abs(X - m) <= 2) { c.h[i] = 1; c.type[i] = T.CAVE; continue; }          // its steps
    if (k <= 8) { c.h[i] = 0; c.type[i] = T.FLOOR; continue; }                                  // the pit
    const tier = Math.min(3, Math.floor((k - 9) / 2) + 1);                                      // the seats
    c.h[i] = tier; c.type[i] = Math.abs(X - m) <= 1 || X === R.x0 || X === R.x1 ? T.FLOOR2 : T.FLOOR;
    if ((k - 9) % 2 === 0 && Math.abs(X - m) > 1 && X > R.x0 + 1 && X < R.x1 - 1 && k < d - 2) kit(c, 'bench', X, Z, { face: [0, -1] });
  }
  for (const s of [-1, 1]) { kit(c, 'curtain', m + s * 12, R.z0 + 4, { solid: false, face: [-s, 0] }); kit(c, 'curtain', m + s * 8, R.z0, { solid: false, face: [0, 1] }); fire(c, m + s * 11, R.z0 + 6, 'brazier'); fire(c, m + s * 4, R.z0 + 5, 'lamp', { reach: 9 }); }
  c.arena = { x: m, z: R.z0 + 3, r: 6, room: R, kind: 'stage' };
  return R;
}

// Kingsbarrow's niches: every other tile along a gallery's long walls, one tile into the rock, and someone in each
function niches(c, P) {
  const I = c.I;
  for (const G of P.rooms.filter((R) => R.role === 'gallery')) {
    const along = G.d > G.w;
    for (let k = 1; k < (along ? G.d : G.w) - 1; k += 2) for (const s of [-1, 1]) {
      const x = along ? (s < 0 ? G.x0 - 1 : G.x1 + 1) : G.x0 + k, z = along ? G.z0 + k : (s < 0 ? G.z0 - 1 : G.z1 + 1);
      const bx = x + (along ? s : 0), bz = z + (along ? 0 : s), i = I(x, z);
      if (c.type[i] !== T.VOID || P.corr[i] || P.occ[i] >= 0 || c.type[I(bx, bz)] !== T.VOID || P.corr[I(bx, bz)] || P.occ[I(bx, bz)] >= 0) continue;
      if (P.doors.some((d) => Math.abs(d.x - x) + Math.abs(d.z - z) <= 2)) continue;
      floor(c, x, z, T.FLOOR, G.h);
      kit(c, (k + s) % 4 === 1 ? 'sarcophagus' : 'bones', x, z, { face: along ? [-s, 0] : [0, -s] });
      (c.marks ||= []).push({ k: 'niche', x, z, dx: along ? s : 0, dz: along ? 0 : s });
    }
  }
}
