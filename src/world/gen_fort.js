// Underground fortresses: halls on more than one level round a drop, in one of three shapes. A long gallery (its
// nave between raised walks, cut across by a chasm the gallery bridges, side halls off the walks); a shaft (a deep pit
// with a road spiralling down its walls in four landings, the halls off each landing at its depth, the bottom's halls
// beyond); a ring (halls round a chasm with a ledge below them, the bridge straight across). The muster hall is the
// way in at the south, the boss's hall the far end at the north; the rest is rooms and passages (world/gen_rooms.js),
// finished as the dungeons are (world/gen_dungeon.js).
import { T } from './map.js';
import { N, grid, rect, floor, kit, fire } from './gen.js';
import { planner, room, fits, put, link } from './gen_rooms.js';
import { bossHall, finishRooms } from './gen_dungeon.js';

const SPINES = ['gallery', 'shaft', 'ring'], HALLS = ['hall', 'bridge', 'nave'];

export function genFortress(zone, seed) {
  const c = grid(zone, seed), look = c.look, I = c.I;
  const spine = zone.plan?.layout || SPINES[seed % 3], hallKind = zone.plan?.hall || HALLS[(seed >> 3) % 3];
  c.plan = spine;
  const P = planner(c, { gap: 3 }), deep = look.chasm || 'void';
  const area = { x0: c.x0 + 4, z0: c.z0 + 4, x1: c.x1 - 4, z1: c.z1 - 4 };
  // the drop: lava, black water or nothing, well below every floor; nothing is built in it
  const drop = (i, below) => { c.block[i] = 1; c.keep[i] = 1; P.no[i] = 1; if (deep === 'lava') { c.type[i] = T.LAVA; c.h[i] = below - 4; } else if (deep === 'water') { c.type[i] = T.WATER; c.h[i] = below - 3; } else { c.type[i] = T.VOID; c.h[i] = below - 6; } };
  const ex = Math.round(c.x0 + c.W * (0.32 + c.r() * 0.36));
  // the muster hall, the way in, each spine's own: a narthex before the gallery, a round landing at the shaft's head,
  // a cross of a gatehall before the ring
  const [eK, eW, eD] = { gallery: ['rect', 13, 15], shaft: ['oct', 17, 13], ring: ['cross', 23, 13] }[spine] || ['rect', 19, 11];
  const entry = put(P, room(P, eK, ex - (eW >> 1), c.z1 - 6 - eD, eW, eD, { role: 'entry' }));
  const ctx = { area, entry, plan: spine, hallKind, fill: zone.endless ? 0.2 : 0.24, kinds: [['rect', 7, 12], ['oct', 9, 13], ['L', 9, 13], ['cross', 11, 13], ['rect', 4, 18]] };
  let bridgeAt = null, wing = null, hallLow = 0;

  if (spine === 'gallery') {
    // the boss's hall at the head of it all
    const hall = bossHall(c, P, hallKind, Math.round(c.x0 + c.W * (0.35 + c.r() * 0.3)), c.z0 + 6, { deep });
    ctx.hall = hall;
    // the gallery: a nave seven wide, a raised walk three wide either side, from the muster hall up toward the hall
    const gx = entry.cx + c.int(-5, 5), gz0 = hall.z1 + 6, gz1 = entry.z0 - 4, zc = Math.round(gz0 + (gz1 - gz0) * (0.38 + c.r() * 0.2)), gap = 7;
    const G1 = put(P, room(P, 'rect', gx - 6, zc + gap, 13, gz1 - (zc + gap) + 1, { role: 'gallery', packs: 2 }));
    const G2 = put(P, room(P, 'rect', gx - 6, gz0, 13, zc - 1 - gz0 + 1, { role: 'gallery', packs: 2 }));
    for (const G of [G1, G2]) for (const i of G.tiles) {
      const x = i % N, z = (i / N) | 0, side = Math.abs(x - G.cx) >= 4 && z > G.z0 + 1 && z < G.z1 - 1;
      if (!side) { c.type[i] = Math.abs(x - G.cx) <= 1 ? T.FLOOR2 : T.FLOOR; continue; }
      // the walks: up three, by stairs every so often (two steps along the walk, from the nave's side)
      const k = (z - G.z0) % 12;
      c.h[i] = k === 5 ? 1 : k === 6 ? 2 : 3;
    }
    for (const G of [G1, G2]) { G.h = 0; for (let z = G.z0 + 2; z <= G.z1 - 2; z += 4) for (const s of [-1, 1]) kit(c, 'pillar', G.cx + s * 4, z, { h: 3.2, big: 1 }); }
    // the chasm across the whole width of the place, and the gallery's bridge over it
    rect(c.x0 + 3, zc, c.x1 - 3, zc + gap - 1, (x, z) => { if (Math.abs(x - gx) <= 1) { floor(c, x, z, T.PLANK, 0); P.no[I(x, z)] = 1; } else drop(I(x, z), 0); });
    for (const s of [-1, 1]) for (const z of [zc - 1, zc + gap]) if (G1.has(gx + s * 2, z) || G2.has(gx + s * 2, z)) fire(c, gx + s * 2, z, 'brazier', { big: 1 });
    G1.links.push(G2.id); G2.links.push(G1.id);
    link(P, entry, G1, { hw: 1, bend: 0 });
    ctx.pre = new Set([G1.id, G2.id, entry.id]);
    bridgeAt = { x: gx, z: zc + (gap >> 1) };
    // side halls off the walks, level with them
    const sides = [];
    for (let t = 0; t < 60 && sides.length < 8; t++) {
      const G = c.r() < 0.5 ? G1 : G2, s = c.r() < 0.5 ? -1 : 1, w = c.int(7, 11), d = c.int(7, 11);
      const z0 = c.int(G.z0, Math.max(G.z0, G.z1 - d + 1)), x0 = s < 0 ? G.x0 - 3 - w : G.x1 + 4;
      const R = room(P, c.pick(['rect', 'oct', 'L']), x0, z0, w, d, { role: sides.length === 1 ? 'stores' : null, h: 3 });
      if (!fits(P, R, 2)) continue;
      put(P, R); sides.push(R);
      link(P, G, R, { hw: 1, bend: 0, hA: 3 });
    }
    wing = sides[0] || null;
    const north = (R) => R.cz < zc;
    ctx.joinable = (A, B) => north(A) === north(B);
    ctx.ante = G2;
    ctx.hAt = (R) => (c.r() < 0.4 ? 3 : 0);
    if (!G2.links.includes(hall.id)) link(P, G2, hall, { hw: 1, bend: 0 });
  } else if (spine === 'shaft') {
    // the shaft in the middle; round it a road down in four landings, a stair between each, a gap where it would close
    const sx = Math.round(c.cx + c.int(-6, 6)), sz = Math.round(c.cz + c.int(-4, 6)), rs = c.int(9, 11), rw = 5;
    const LV = [0, -3, -6, -9], ang = (x, z) => { const a = Math.atan2(x - sx, z - sz); return a < 0 ? a + Math.PI * 2 : a; };   // 0 at the south, round by the east
    const landings = LV.map((h, q) => { const R = room(P, 'rect', sx - rs - rw, sz - rs - rw, (rs + rw) * 2 + 1, (rs + rw) * 2 + 1, { role: 'ring', h, packs: 1 }); const lo = q * Math.PI / 2; R.has = (x, z) => { const d = Math.hypot(x - sx, z - sz), a = ang(x, z); return d > rs && d <= rs + rw && a >= lo && a < lo + Math.PI / 2; }; return R; });
    for (const R of landings) put(P, R);
    for (let z = sz - rs - rw; z <= sz + rs + rw; z++) for (let x = sx - rs - rw; x <= sx + rs + rw; x++) {
      const d = Math.hypot(x - sx, z - sz), i = I(x, z);
      if (d <= rs) { drop(i, -9); continue; }
      if (d > rs + rw) continue;
      const a = ang(x, z), q = Math.min(3, Math.floor(a / (Math.PI / 2))), arc = (a - q * Math.PI / 2) * d;   // tiles along this landing
      const toEnd = (Math.PI / 2 - (a - q * Math.PI / 2)) * d;
      if (q === 3 && toEnd < 3) { drop(i, -9); continue; }                                   // the gap where the road would meet itself
      if (q < 3 && toEnd < 3) c.h[i] = LV[q] - Math.min(3, Math.round(3 - toEnd + 0.5)); else c.h[i] = LV[q];
      c.type[i] = d < rs + 1.5 ? T.FLOOR2 : T.FLOOR;
      void arc;
    }
    for (const [q, R] of landings.entries()) { R.links.push(...landings.filter((o, k) => Math.abs(k - q) === 1).map((o) => o.id)); }
    // braziers at the shaft's lip every so often
    for (let k = 0; k < 12; k++) { const a = (k + 0.5) / 12 * Math.PI * 2, x = Math.round(sx + Math.sin(a) * (rs + 1)), z = Math.round(sz + Math.cos(a) * (rs + 1)); if (!c.block[I(x, z)] && c.type[I(x, z)] !== T.VOID) fire(c, x, z, 'brazier'); }
    bridgeAt = { x: sx, z: sz };
    // the boss's hall beyond the shaft, at the bottom's depth; the casting hall before it
    const hall = bossHall(c, P, hallKind, Math.round(c.x0 + c.W * (0.3 + c.r() * 0.4)), c.z0 + 6, { deep, h: -9 });
    ctx.hall = hall; hallLow = -9;
    // every other room takes the depth of the landing it is nearest
    ctx.hAt = (R) => { const d = Math.hypot(R.cx - sx, R.cz - sz); if (R.cz < sz - rs - rw - 2 && R.cz < hall.z1 + 24) return -9; if (d > rs + rw + 30) return R.cz > sz ? 0 : -9; return LV[Math.min(3, Math.floor(ang(R.cx, R.cz) / (Math.PI / 2)))]; };
    ctx.landings = landings; ctx.pre = new Set(landings.map((R) => R.id));
    // (the entry hall is at the top: the first landing is the way down)
    for (const R of [entry]) R.h = 0;
  } else {
    // the ring: a chasm, a ledge three below the halls going round it, the halls' own walk round that, a bridge across
    const sx = Math.round(c.cx + c.int(-5, 5)), sz = Math.round(c.cz + c.int(-3, 5)), rc = c.int(10, 13), lw = 3, ow = 6, sq = c.r() < 0.5;
    const dist = (x, z) => (sq ? Math.max(Math.abs(x - sx), Math.abs(z - sz)) : Math.hypot(x - sx, z - sz));
    const out = rc + lw + ow, Ring = room(P, 'rect', sx - out, sz - out, out * 2 + 1, out * 2 + 1, { role: 'ring', packs: 3 });
    Ring.has = (x, z) => { const d = dist(x, z); return d > rc && d <= out; };
    put(P, Ring);
    for (let z = sz - out; z <= sz + out; z++) for (let x = sx - out; x <= sx + out; x++) {
      const d = dist(x, z), i = I(x, z);
      if (d <= rc) { if (Math.abs(x - sx) <= 1) { floor(c, x, z, T.PLANK, -3); P.no[i] = 1; } else drop(i, -3); continue; }
      if (d > out) continue;
      const stair = (Math.abs(x - sx) <= 1 || Math.abs(z - sz) <= 1) && d <= rc + lw + 3;
      if (d <= rc + lw) { c.h[i] = -3; c.type[i] = T.FLOOR2; }
      else if (stair) { c.h[i] = -3 + Math.min(3, Math.round(d - (rc + lw))); c.type[i] = T.FLOOR2; }
      else { c.h[i] = 0; c.type[i] = T.FLOOR; }
    }
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2, x = Math.round(sx + Math.sin(a) * (rc + lw + 1.2)), z = Math.round(sz + Math.cos(a) * (rc + lw + 1.2)); if (!c.block[I(x, z)] && c.h[I(x, z)] === 0) (k % 2 ? fire(c, x, z, 'brazier') : kit(c, 'pillar', x, z, { h: 3.4, big: 1 })); }
    bridgeAt = { x: sx, z: sz };
    const hall = bossHall(c, P, hallKind, Math.round(c.x0 + c.W * (0.3 + c.r() * 0.4)), c.z0 + 6, { deep });
    ctx.hall = hall;
    ctx.hAt = (R) => (c.r() < 0.35 ? 3 : 0);
  }
  ctx.places = (cc) => {
    cc.pois.hall = { x: entry.cx, z: entry.cz };
    cc.pois.bridge ||= bridgeAt;
    const w = wing || P.rooms.find((R) => R.role === 'stores' || R.role === 'shelves') || P.rooms.find((R) => !R.fight && R.role && R !== entry && R !== ctx.hall);
    cc.pois.wing = w ? { x: w.cx, z: w.cz } : { x: entry.cx, z: entry.z0 };
  };
  void hallLow;
  // the muster hall's columns: down either side of the narthex, in a ring round the landing (the winch's chains in the
  // middle), at the corners of the cross
  if (spine === 'gallery') { for (let z = entry.z0 + 2; z <= entry.z1 - 2; z += 3) for (const s of [-1, 1]) kit(c, 'pillar', entry.cx + s * 4, z, { h: 3.2, big: 1 }); }
  else if (spine === 'shaft') {
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * Math.PI * 2, x = Math.round(entry.cx + Math.sin(a) * 5.5), z = Math.round(entry.cz + Math.cos(a) * 4); if (Math.abs(x - entry.cx) > 1 && entry.has(x, z)) kit(c, k % 2 ? 'pillar' : 'brazier', x, z, { h: 3.2 }); }
    kit(c, 'chains', entry.cx, entry.cz, { solid: false }); kit(c, 'grate', entry.cx, entry.cz - 1, { solid: false });
  } else if (spine === 'ring') { const ax = Math.floor(eW * 0.2), az = Math.floor(eD * 0.2) + 2; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (entry.has(entry.cx + sx * ax, entry.cz + sz * az)) kit(c, 'pillar', entry.cx + sx * ax, entry.cz + sz * az, { h: 3.4, big: 1 }); for (const s of [-1, 1]) if (entry.has(entry.cx + s * (ax + 4), entry.cz)) fire(c, entry.cx + s * (ax + 4), entry.cz, 'brazier', { big: 1 }); }
  else for (let z = entry.z0 + 2; z <= entry.z1 - 2; z += 3) for (const s of [-1, 1]) kit(c, 'pillar', entry.cx + s * 6, z, { h: 3.2 });
  return finishRooms(c, P, zone, ctx);
}
