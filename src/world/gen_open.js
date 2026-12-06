// Open country: land, mountain and desert. Noise for the heights, the look's ground over it, a road from the way in
// to the way on, and along it a waystone camp, the zone's named places, the dead, and at the far end the arena where
// its boss stands. A mountain is terraces five half-steps apart (too much to jump): the road climbs them by stairs
// cut into each cliff, and other stairs lead to the terraces the road leaves out. A desert is dunes, salt flats,
// mesas and an oasis; a coast has the sea down two sides.
import { vnoise } from '../core/util.js';
import { T, groundType } from './map.js';
import { N, D4, fbm, grid, floor, disc, rect, kit, light, fire, chest, fixSteps, flood, route, populate, seal, addExit } from './gen.js';

const ROCK_OF = [T.ROCK, T.SNOWROCK, T.REDROCK, T.ROCK, T.BASALT];
const IN = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] };

export function genOpen(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, reg = look.reg, kind = zone.kind;
  const I = c.I, mountain = kind === 'mountain', desert = kind === 'desert';
  const [s0, s1] = zone.sides, vert = s0 === 's' || s0 === 'n';
  const rock = look.face ?? ROCK_OF[reg]; c.outRock = rock;
  // a point on a side: t along it (0..1), `inset` tiles in from the edge
  const sideAt = (s, t, inset) => (s === 's' ? { x: Math.round(c.x0 + t * (c.W - 1)), z: c.z1 - inset } : s === 'n' ? { x: Math.round(c.x0 + t * (c.W - 1)), z: c.z0 + inset }
    : s === 'e' ? { x: c.x1 - inset, z: Math.round(c.z0 + t * (c.D - 1)) } : { x: c.x0 + inset, z: Math.round(c.z0 + t * (c.D - 1)) });
  // how far along the way through a tile is (0 at the way in, 1 at the far side), and a point by (along, across)
  const along = (x, z) => (s0 === 's' ? (c.z1 - z) / c.D : s0 === 'n' ? (z - c.z0) / c.D : s0 === 'e' ? (c.x1 - x) / c.W : (x - c.x0) / c.W);
  const at = (a, across) => {
    const p = s0 === 's' ? [c.x0 + across * c.W, c.z1 - a * c.D] : s0 === 'n' ? [c.x0 + across * c.W, c.z0 + a * c.D] : s0 === 'e' ? [c.x1 - a * c.W, c.z0 + across * c.D] : [c.x0 + a * c.W, c.z0 + across * c.D];
    return { x: Math.round(p[0]), z: Math.round(p[1]) };
  };
  const tE = 0.35 + r() * 0.3, tX = 0.35 + r() * 0.3;
  const E = sideAt(s0, tE, 0), X = sideAt(s1, tX, 0);
  const edge = (x, z) => Math.min(x - c.x0, c.x1 - x, z - c.z0, c.z1 - z);

  // ---- heights and ground ----
  const K = 4, lvl = new Int8Array(N * N);
  const levelAt = (x, z) => Math.max(0, Math.min(K, Math.floor(along(x, z) * (K + 0.6) + (fbm(x, z, seed + 5, 0.028) - 0.5) * 2.6)));
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z), n = fbm(x, z, seed + 3, 0.035);
    let t = look.base ?? groundType(reg, x, z, seed), hh = 0;
    if (mountain) {
      lvl[i] = levelAt(x, z); hh = lvl[i] * 5;
      const m = vnoise(x * 0.11, z * 0.11, seed + 8);
      if (look.base === T.ROCK) t = m > 0.72 ? T.DIRT : T.ROCK;
      else if (look.base === T.GRASS3) t = lvl[i] >= 2 ? (m > 0.5 ? T.ROCK : T.MOSS) : m > 0.6 ? T.MOSS : T.GRASS3;
      if (look.snowline != null && lvl[i] + (m - 0.5) * 1.4 >= look.snowline) t = m > 0.74 ? T.ICE : T.SNOW;
    } else if (desert) {
      const flat = fbm(x, z, seed + 41, 0.022) > 0.6;
      if (flat) t = T.ICE;                                             // salt, by the look's own picture
      else hh = Math.sin(x * 0.21 + z * 0.09 + vnoise(x * 0.05, z * 0.05, seed + 6) * 7) > 0.55 && n > 0.42 ? 1 : 0;
    } else {
      hh = n > 0.66 ? 2 : n > 0.56 ? 1 : 0;
      if (look.base === T.GRASS2) t = vnoise(x * 0.09, z * 0.09, seed + 8) > 0.7 ? T.MOSS : n > 0.5 ? T.GRASS3 : T.GRASS2;
      if (look.base === T.GRASS3) t = n > 0.6 ? T.MOSS : vnoise(x * 0.1, z * 0.1, seed + 8) > 0.66 ? T.FEN : T.GRASS3;
    }
    floor(c, x, z, t, hh);
  });
  // the sea, down the two sides the road does not use (a coast): deep water, then a strand
  const seaSides = look.sea === true ? ['n', 's', 'e', 'w'].filter((s) => s !== s0 && s !== s1).slice(0, 1).concat(s1) : [];
  const seaGap = (x, z) => {
    let d = Infinity;
    for (const s of seaSides) d = Math.min(d, (s === 's' ? c.z1 - z : s === 'n' ? z - c.z0 : s === 'e' ? c.x1 - x : x - c.x0) - 12 - (fbm(x, z, seed + 51, 0.05) - 0.5) * 16);
    return d;
  };
  // the rim: the ground rises to a wall of rock all round (or falls to the sea), cut only where the road comes through
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z), sg = seaGap(x, z);
    if (sg < 0) { c.type[i] = T.WATER; c.block[i] = 1; c.h[i] = 0; c.keep[i] = 1; lvl[i] = 0; return; }
    if (sg < 5) { c.type[i] = T.SAND; c.h[i] = 0; lvl[i] = 0; c.keep[i] = sg < 1.5 ? 1 : 0; }
    const d = edge(x, z) - (vnoise(x * 0.12, z * 0.12, seed + 9) - 0.5) * 3;
    if (d < 5 && sg > 8) { c.block[i] = 1; c.h[i] = Math.min(100, c.h[i] + 5 + Math.round((5 - d) * 1.6)); c.type[i] = rock; c.keep[i] = 1; }
  });
  // the passes: the rim opened where the road comes in and goes on
  const pass = (P, s) => {
    const [dx, dz] = IN[s], base = mountain ? levelAt(P.x + dx * 9, P.z + dz * 9) : 0;
    for (let k = -1; k <= 12; k++) disc(P.x + dx * k, P.z + dz * k, k < 9 ? 3.2 : 4.5, (x, z) => {
      if (!c.inside(x, z)) return;
      const i = I(x, z);
      if (c.type[i] === T.WATER) return;
      c.block[i] = 0; c.keep[i] = 0; lvl[i] = base; c.h[i] = mountain ? base * 5 : 0;
      if (c.type[i] === rock && !mountain) c.type[i] = look.base ?? groundType(reg, x, z, seed);
    });
  };
  pass(E, s0); pass(X, s1);

  // ---- the places ----
  const flat = (cx, cz, rad, t, hh) => disc(cx, cz, rad, (x, z, d) => {
    if (!c.inside(x, z, 2)) return;
    const i = I(x, z);
    c.block[i] = 0; c.h[i] = hh; c.keep[i] = 1; if (mountain) lvl[i] = Math.round(hh / 5);
    if (t != null && d <= rad - 1.2) c.type[i] = t;
  });
  const levelH = (p) => (mountain ? levelAt(p.x, p.z) * 5 : 0);
  // the arena: a paved round at the far end, a ring of stones about it with four ways in
  const side = r() < 0.5 ? -1 : 1;
  const A = at(0.84, 0.5 + side * (0.12 + r() * 0.1));
  {
    const hh = levelH(A);
    flat(A.x, A.z, 9.5, null, hh);
    disc(A.x, A.z, 6.4, (x, z, d) => { c.type[I(x, z)] = d < 2.6 ? T.RUIN : T.FLAGS; });
    for (let k = 0; k < 16; k++) {
      if (k % 4 === 0) continue;
      const a = (k / 16) * Math.PI * 2, x = Math.round(A.x + Math.cos(a) * 7.6), z = Math.round(A.z + Math.sin(a) * 7.6);
      kit(c, k % 4 === 2 ? 'obelisk' : 'pillar', x, z, { h: 2.2 + (k % 4 === 2 ? 0.9 : 0), broken: k % 3 === 0 });
    }
    for (const [dx, dz] of [[5, 5], [-5, 5], [5, -5], [-5, -5]]) fire(c, A.x + dx, A.z + dz, 'brazier');
    c.arena = { x: A.x, z: A.z, r: 7 }; c.pois.arena = A;
    if (look.lava >= 0.5) {                                             // a caldera: the arena is an island in the fire
      disc(A.x, A.z, 14.5, (x, z, d) => {
        const i = I(x, z);
        if (d < 9.2 + (vnoise(x * 0.3, z * 0.3, seed + 12) - 0.5) * 1.5 || !c.inside(x, z, 6)) return;
        c.type[i] = T.LAVA; c.block[i] = 1; c.h[i] = hh - 2; c.keep[i] = 1;
      });
    }
  }
  // the waystone's camp, a little way in
  const Wp = at(0.15, tE + (tE > 0.5 ? -0.09 : 0.09));
  { const hh = levelH(Wp); flat(Wp.x, Wp.z, 4.2, desert ? null : T.DIRT, hh); c.waystone = { x: Wp.x, z: Wp.z }; c.block[I(Wp.x, Wp.z)] = 1; fire(c, Wp.x + 2, Wp.z - 2, 'campfire', { reach: 9 }); kit(c, 'tent', Wp.x - 2, Wp.z - 2, { rot: 0.6 }); }
  // the named places along the way
  const spots = [[0.36, -side], [0.56, side], [0.68, -side]];
  const feature = (p, n) => {
    const [a, sd] = spots[n % spots.length], P = at(a + (r() - 0.5) * 0.06, 0.5 + sd * (0.16 + r() * 0.1)), hh = levelH(P);
    c.pois[p.at] ||= P;
    if (p.at === 'camp') {
      flat(P.x, P.z, 5.2, desert ? null : T.DIRT, hh);
      fire(c, P.x, P.z, 'campfire', { reach: 9 });
      for (const [dx, dz, rot] of [[-3, -2, 0.5], [3, -2, -0.5], [0, -4, 0]]) kit(c, 'tent', P.x + dx, P.z + dz, { rot });
      kit(c, 'crate', P.x + 3, P.z + 2); kit(c, 'crate', P.x - 3, P.z + 2, { rot: 0.6 }); kit(c, 'obelisk', P.x, P.z + 4, { h: 2.4 });
      c.lair.push(P);
    } else if (p.at === 'ruin') {
      const w = 13, d = 11, x0 = P.x - 6, z0 = P.z - 5, gate = P.x;
      flat(P.x, P.z, 10, null, hh);
      rect(x0, z0, x0 + w - 1, z0 + d - 1, (x, z) => {
        const i = I(x, z), dx = x - x0, dz = z - z0, ed = dx === 0 || dz === 0 || dx === w - 1 || dz === d - 1;
        c.type[i] = T.RUIN;
        const open = (dz === d - 1 && Math.abs(x - gate) <= 1) || (dx === 0 && dz === 5) || (dz === 0 && dx === 9);
        if (ed && !open && r() < 0.8) { c.block[i] = 1; c.props.push({ kind: 'wall', x, z, tex: look.wall.tex, look: look.prop, h: 1.1 + r() * 1.5 }); }
      });
      for (const [dx, dz] of [[3, 3], [3, 4], [9, 6], [9, 7]]) { c.block[I(x0 + dx, z0 + dz)] = 1; c.props.push({ kind: 'wall', x: x0 + dx, z: z0 + dz, tex: look.wall.tex, look: look.prop, h: 0.9 + r() * 0.8 }); }
      for (const [dx, dz] of [[2, 8], [10, 2]]) kit(c, 'pillar', x0 + dx, z0 + dz, { h: 2.4, broken: true });
      chest(c, P.x, z0 + 2);
      c.places.push({ name: p.name, region: 0, x: x0, z: z0, w, d, cx: P.x, cz: P.z });
      c.lair.push(P);
    } else if (p.at === 'oasis') {
      disc(P.x, P.z, 8.5, (x, z, dd0) => {
        if (!c.inside(x, z, 6)) return;
        const dd = dd0 + (vnoise(x * 0.5, z * 0.5, seed + 31) - 0.5) * 2, i = I(x, z);
        c.h[i] = 0;
        if (dd < 3.4) { c.type[i] = T.WATER; c.block[i] = 1; c.keep[i] = 1; } else if (dd < 7) { c.type[i] = T.OASIS; c.block[i] = 0; if (dd < 4.6) c.keep[i] = 1; }
      });
      c.oasis = P;
    } else if (p.at === 'side') {
      flat(P.x, P.z, 4.5, mountain ? null : T.RUIN, hh);
      chest(c, P.x, P.z - 1);
      for (const [dx, dz] of [[-3, 0], [3, 0]]) kit(c, 'statue', P.x + dx, P.z + dz, { rot: dx > 0 ? -0.6 : 0.6 });
      fire(c, P.x, P.z + 3, 'brazier');
      c.lair.push(P);
    }
  };
  (zone.pois || []).filter((p) => !['arena', 'bridge'].includes(p.at)).forEach(feature);
  // a mountain's gorge across the way, for the road to bridge
  let gorgeAt = null;
  if (mountain) {
    const a0 = 0.5, G = at(a0, 0.5), gl = levelAt(G.x, G.z);
    const line = (x, z) => (along(x, z) - a0) * (vert ? c.D : c.W) + (vnoise((vert ? x : z) * 0.05, 3, seed + 14) - 0.5) * 14;
    rect(c.x0 + 5, c.z0 + 5, c.x1 - 5, c.z1 - 5, (x, z) => {
      const d = Math.abs(line(x, z)), i = I(x, z);
      if (d > 7.5 || c.keep[i]) return;
      lvl[i] = gl; c.h[i] = gl * 5;
      if (d < 2.1) { c.block[i] = 1; c.h[i] = gl * 5 - 9; c.type[i] = rock; c.keep[i] = 2; }
    });
    gorgeAt = line;
  }
  // desert mesas and the land's knolls, off the road's line
  const lumps = [];
  for (let tries = 0; tries < 900 && lumps.length < (desert ? 7 : mountain ? 0 : 9); tries++) {
    const cx = c.int(c.x0 + 16, c.x1 - 16), cz = c.int(c.z0 + 16, c.z1 - 16), rad = desert ? c.int(5, 9) : c.int(3, 5);
    let bad = lumps.some((k) => Math.hypot(k.x - cx, k.z - cz) < 22);
    for (let dz = -rad - 3; dz <= rad + 3 && !bad; dz++) for (let dx = -rad - 3; dx <= rad + 3; dx++) { const i = I(cx + dx, cz + dz); if (c.keep[i] || c.block[i]) { bad = true; break; } }
    if (bad) continue;
    disc(cx, cz, rad, (x, z, d0) => {
      const dd = d0 + (vnoise(x * 0.6, z * 0.6, seed + 7) - 0.5) * 1.6, i = I(x, z);
      if (dd > rad) return;
      if (desert) { c.h[i] = dd < rad - 1.2 ? 4 : 2; c.type[i] = dd < rad - 1.2 ? T.REDROCK : T.CLAY; }
      else { c.h[i] = dd < rad - 3.2 ? 5 : dd < rad - 1.6 ? 4 : 2; c.type[i] = c.h[i] >= 4 ? rock : (reg === 1 ? T.SNOW : reg === 4 ? T.ASH : reg === 2 ? T.CLAY : T.MOSS); }
      c.keep[i] = 3;
    });
    lumps.push({ x: cx, z: cz, rad });
  }
  c.knolls.push(...lumps);
  // fire in the ground (the Reach's kin), water in the low places (a coast, a fen)
  rect(c.x0 + 8, c.z0 + 8, c.x1 - 8, c.z1 - 8, (x, z) => {
    const i = I(x, z);
    if (c.keep[i] || c.block[i]) return;
    if (look.lava && vnoise(x * 0.1, z * 0.1, seed + 13) > 0.8 - look.lava * 0.08) { c.type[i] = T.LAVA; c.block[i] = 1; c.h[i] -= 1; c.keep[i] = 1; }
    else if (reg === 3 && !mountain && vnoise(x * 0.13, z * 0.13, seed + 13) > 0.72 && c.h[i] === 0) { c.type[i] = T.WATER; c.block[i] = 1; c.keep[i] = 1; }
  });

  // ---- the roads ----
  const pathCost = (wide) => (x, z, fx, fz) => {
    const i = I(x, z), j = I(fx, fz);
    if (edge(x, z) < 1 && !(Math.hypot(x - E.x, z - E.z) < 6 || Math.hypot(x - X.x, z - X.z) < 6)) return Infinity;
    if (c.keep[i] === 3 || c.type[i] === T.RUIN && c.block[i]) return Infinity;
    let k = 1 + vnoise(x * 0.07, z * 0.07, seed + 17) * 3.5;
    if (c.keep[i] === 2 || c.type[i] === T.WATER || c.type[i] === T.LAVA) k += c.type[i] === T.WATER && c.keep[i] && seaGap(x, z) < 0 ? Infinity : 14;   // a bridge
    else if (c.block[i]) return Infinity;
    if (mountain) { const d = Math.abs(lvl[i] - lvl[j]); if (d > 1) return Infinity; if (d) k += 26; if (c.keep[i] !== 2 && c.keep[j] !== 2 && false) k += 0; }
    if (c.road[i]) k *= 0.35;
    void wide;
    return k;
  };
  const bridges = [];
  const lay = (pts, wide, t) => {
    let path = [];
    for (let k = 0; k + 1 < pts.length; k++) { const seg = route(c, pts[k], pts[k + 1], pathCost(wide)); if (!seg) return null; path = path.concat(k ? seg.slice(1) : seg); }
    // stairs up a mountain's cliffs: four steps cut into the higher side wherever the way changes level
    if (mountain) for (let k = 0; k + 1 < path.length; k++) {
      const a = I(...path[k]), b = I(...path[k + 1]);
      if (lvl[a] === lvl[b] || c.keep[a] === 2 || c.keep[b] === 2) continue;
      const up = lvl[b] > lvl[a], base = Math.min(lvl[a], lvl[b]) * 5;
      for (let s = 0; s < 4; s++) {
        const q = path[up ? k + 1 + s : k - s];
        if (!q) break;
        const i = I(...q);
        if (lvl[i] !== Math.max(lvl[a], lvl[b]) || c.keep[i] === 2) break;
        c.h[i] = Math.min(c.h[i], base + 1 + s); c.keep[i] = 4;
      }
    }
    let last = null;
    path.forEach(([x, z], k) => {
      const i = I(x, z), gap = c.keep[i] === 2 || c.type[i] === T.WATER || c.type[i] === T.LAVA;
      if (gap) {                                                         // a bridge's deck, at the bank's height
        const hh = last != null ? last : c.h[i];
        for (let d = -wide; d <= wide; d++) { const X2 = x + (path[k + 1] && path[k + 1][0] !== x || path[k - 1] && path[k - 1][0] !== x ? 0 : d), Z2 = z + (X2 === x && d ? (path[k + 1] && path[k + 1][0] !== x || path[k - 1] && path[k - 1][0] !== x ? d : 0) : 0), j = I(X2, Z2); if (c.keep[j] === 2 || c.type[j] === T.WATER || c.type[j] === T.LAVA) { c.type[j] = T.PLANK; c.block[j] = 0; c.h[j] = hh; c.road[j] = 1; c.keep[j] = 5; } }
        if (!bridges.length || Math.hypot(bridges[bridges.length - 1].x - x, bridges[bridges.length - 1].z - z) > 8) bridges.push({ x, z });
        return;
      }
      if (!mountain && last != null) c.h[i] = Math.max(last - 1, Math.min(last + 1, c.h[i]));
      last = c.h[i];
      for (let dz = -wide; dz <= wide; dz++) for (let dx = -wide; dx <= wide; dx++) {
        const j = I(x + dx, z + dz);
        if (!c.inside(x + dx, z + dz) || c.keep[j] === 2 || c.keep[j] === 3 || c.keep[j] === 5 || c.type[j] === T.WATER || c.type[j] === T.LAVA) continue;
        if ((dx || dz) && (c.keep[j] === 4 || (mountain && lvl[j] !== lvl[i]))) continue;
        if (dx || dz) { if (c.block[j] && c.keep[j]) continue; c.h[j] = c.h[i]; if (c.keep[i] === 4) c.keep[j] = 4; }
        c.block[j] = 0; c.road[j] = 1;
        if (c.type[j] !== T.FLAGS && c.type[j] !== T.RUIN) c.type[j] = t;
      }
    });
    return path;
  };
  const Ein = { x: E.x + IN[s0][0] * 6, z: E.z + IN[s0][1] * 6 }, Xin = { x: X.x + IN[s1][0] * 6, z: X.z + IN[s1][1] * 6 };
  const gateOf = (P, rad) => { const q = at(along(P.x, P.z) - rad / (vert ? c.D : c.W), 0); return vert ? { x: P.x, z: q.z } : { x: q.x, z: P.z }; };
  const main = lay([E, Ein, { x: Wp.x + (vert ? 0 : 0), z: Wp.z + 2 }, at(0.5, 0.5), zone.next ? Xin : gateOf(A, 9), ...(zone.next ? [X] : [])], 1, T.ROAD);
  if (!main) throw new Error(zone.id + ': no way through for the road');
  if (zone.next) lay([gateOf(A, 9), main[Math.floor(main.length * 0.72)].reduce ? { x: main[Math.floor(main.length * 0.72)][0], z: main[Math.floor(main.length * 0.72)][1] } : A], 0, T.DIRT);
  lay([gateOf(A, 9), { x: A.x, z: A.z }], 0, T.FLAGS);
  for (const k in c.pois) {
    if (k === 'arena') continue;
    const P = c.pois[k], m = main[Math.floor(main.length * Math.max(0.1, Math.min(0.9, along(P.x, P.z))))];
    const to = k === 'oasis' ? { x: P.x, z: P.z + 5 } : k === 'ruin' ? { x: P.x, z: P.z + 6 } : { x: P.x, z: P.z + 1 };
    lay([{ x: m[0], z: m[1] }, to], 0, T.DIRT);
  }
  if (bridges.length) { c.pois.bridge = bridges[0]; for (const b of bridges) for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const j = I(b.x + dx, b.z + dz); if (!c.block[j] && !c.road[j] && c.type[j] !== T.PLANK) fire(c, b.x + dx, b.z + dz, 'torch', { reach: 6 }); } }
  else if (zone.pois?.some((p) => p.at === 'bridge')) c.pois.bridge = at(0.5, 0.5);
  void gorgeAt;
  if (!mountain) fixSteps(c);

  // ---- more stairs: every broad terrace the road left out gets its own way up ----
  const start = { x: E.x + IN[s0][0] * 5, z: E.z + IN[s0][1] * 5 };
  flood(c, start);
  if (mountain) for (let pass2 = 0; pass2 < 14; pass2++) {
    let cut = false;
    const order = [];
    for (let z = c.z0 + 8; z <= c.z1 - 8; z++) for (let x = c.x0 + 8; x <= c.x1 - 8; x++) order.push([r(), x, z]);
    order.sort((a, b) => a[0] - b[0]);
    for (const [, x, z] of order) {
      const i = I(x, z);
      if (!c.reach[i] || c.keep[i] || c.road[i]) continue;
      for (const [dx, dz] of D4) {
        const run = [1, 2, 3, 4, 5, 6].map((s) => I(x + dx * s, z + dz * s));
        if (c.reach[run[4]] || c.reach[run[5]] || run.some((j) => c.block[j] || c.keep[j] || lvl[j] !== lvl[i] + 1)) continue;
        // wide enough to be worth it: the terrace beyond has room
        let room = 0;
        for (let a = -4; a <= 4; a++) for (let b = 5; b <= 10; b++) { const j = I(x + dx * b + dz * a, z + dz * b + dx * a); if (c.inside(x + dx * b + dz * a, z + dz * b + dx * a) && !c.block[j] && lvl[j] === lvl[i] + 1) room++; }
        if (room < 34) continue;
        for (let s = 0; s < 4; s++) for (const a of [0, 1]) { const j = I(x + dx * (s + 1) + dz * a, z + dz * (s + 1) + dx * a); if (lvl[j] === lvl[i] + 1 && !c.keep[j]) { c.h[j] = lvl[i] * 5 + 1 + s; c.keep[j] = 4; c.type[j] = T.DIRT; } }
        cut = true; break;
      }
      if (cut) break;
    }
    if (!cut) break;
    flood(c, start);
  }

  // ---- what grows and stands ----
  const nearRoad = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) if (c.road[I(x + dx, z + dz)]) return true; return false; };
  const kinds = look.trees || [], total = kinds.reduce((a, k) => a + k[1], 0);
  const treeKindAt = (x, z) => { if (c.type[I(x, z)] === T.OASIS) return 'palm'; let v = r() * total; for (const [k, wgt] of kinds) { if ((v -= wgt) <= 0) return k; } return 'oak'; };
  const canTree = (x, z, s) => {
    for (let dz = 0; dz < s; dz++) for (let dx = 0; dx < s; dx++) {
      const X2 = x + dx, Z2 = z + dz, i = I(X2, Z2);
      if (!c.inside(X2, Z2, 1) || c.block[i] || (c.keep[i] && c.type[i] !== T.OASIS) || nearRoad(X2, Z2) || c.h[i] !== c.h[I(x, z)] || Math.hypot(X2 - start.x, Z2 - start.z) < 5) return false;
    }
    return true;
  };
  if (total || c.oasis) for (const [s, tries] of [[2, c.W * c.D * 0.22], [1, c.W * c.D * 0.6]]) for (let k = 0; k < tries; k++) {
    const x = c.int(c.x0, c.x1), z = c.int(c.z0, c.z1), i = I(x, z), oas = c.type[i] === T.OASIS;
    const want = oas ? 0.5 : (0.04 + 0.9 * Math.max(0, fbm(x, z, seed + 9, 0.05) - 0.3)) * (look.dens || 0) * (edge(x, z) < 12 ? 1.8 : 1);
    if (r() > want || !canTree(x, z, oas || desert ? 1 : s)) continue;
    const sz = oas || desert ? 1 : s;
    c.trees.push({ id: c.trees.length, x, z, size: sz, kind: treeKindAt(x, z), v: Math.floor(r() * 4), rot: r() * 6.28, tall: 0.85 + r() * 0.35 });
    for (let dz = 0; dz < sz; dz++) for (let dx = 0; dx < sz; dx++) c.block[I(x + dx, z + dz)] = 2;
  }
  if (look.spire) for (let k = 0; k < c.W * c.D * 0.05; k++) {
    const x = c.int(c.x0 + 6, c.x1 - 6), z = c.int(c.z0 + 6, c.z1 - 6), i = I(x, z);
    if (c.block[i] || c.keep[i] || nearRoad(x, z) || r() > (reg === 4 ? 0.3 : 0.16)) continue;
    c.block[i] = 1; c.props.push({ kind: 'spire', x, z, tex: 'tex/granite_1_c.webp', look: look.spire, h: 1.2 + r() * 2.4 });
  }
  if (look.barrows) for (const k of lumps) { kit(c, 'obelisk', k.x + k.rad + 1, k.z, { h: 2 }); kit(c, 'obelisk', k.x - k.rad - 1, k.z, { h: 1.7, broken: true }); }

  // ---- the ways in and on, the dead, the chests ----
  flood(c, start);
  const exitAt = (def, P, s) => {
    const [dx, dz] = IN[s], tiles = [];
    for (let a = -1; a <= 1; a++) { const x = P.x + (dx ? 0 : a), z = P.z + (dz ? 0 : a); if (c.reach[I(x, z)]) tiles.push({ x, z }); }
    const e = addExit(c, def, tiles, { x: P.x + dx * 5, z: P.z + dz * 5 }, [-dx, -dz]);
    kit(c, 'signpost', P.x + dx * 3 + (dx ? 0 : 2), P.z + dz * 3 + (dz ? 0 : 2), { turn: dx ? 1 : 0 });
    for (const sd of [-3, 3]) { const x = P.x + dx * 2 + (dx ? 0 : sd), z = P.z + dz * 2 + (dz ? 0 : sd); if (c.inside(x, z, 1)) fire(c, x, z, 'torch', { reach: 6 }); }
    return e;
  };
  for (const def of zone.exits) exitAt(def, def.back ? E : X, def.back ? s0 : s1);
  flood(c, start);
  for (const k of lumps) if (c.reach[I(k.x, k.z)] && !c.block[I(k.x, k.z)]) chest(c, k.x, k.z);
  // a land with no knolls (the mountains) still hides a chest or two: as far off the road as open ground goes
  if (c.chests.length < 2) {
    const off = new Int32Array(N * N).fill(-1), q = [];
    for (let i = 0; i < N * N; i++) if (c.road[i] && c.reach[i]) { off[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % N, z = (i / N) | 0; for (const [dx, dz] of D4) { const j = I(x + dx, z + dz); if (c.inMap(x + dx, z + dz) && c.reach[j] && off[j] < 0) { off[j] = off[i] + 1; q.push(j); } } }
    const open = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = I(x + dx, z + dz); if (!c.reach[j] || c.block[j] || c.h[j] !== c.h[I(x, z)]) return false; } return true; };
    const put = [];
    for (let k = q.length - 1; k >= 0 && c.chests.length < 3; k--) {
      const i = q[k], x = i % N, z = (i / N) | 0;
      if (off[i] < 8 || !open(x, z) || put.some((p) => Math.hypot(p.x - x, p.z - z) < 30) || c.exits.some((e) => Math.hypot(e.x - x, e.z - z) < 12) || (c.arena && Math.hypot(c.arena.x - x, c.arena.z - z) < (c.arena.r || 6) + 3)) continue;
      put.push({ x, z }); chest(c, x, z);
    }
  }
  populate(c, { packs: zone.packs || 26, gap: 13, clear: 18, where: (x, z, i) => !c.road[i] && !(c.keep[i] === 4) });
  return seal(c);
}
void light;
