// Open country: land, mountain and desert. Noise for the heights, the look's ground over it, a road from the way in
// to the way on, and along it a waystone camp, the zone's named places, the dead, and at the far end the arena where
// its boss stands. The road's shape is the zone's plan (zones.js `plan.road`): straight, a long bend, switchbacks, or a
// loop round a lake; a fork (`plan.fork`) leads off it to a walled valley with chests in it. Every twenty paces or so
// along the road a patch is kept clear for a landmark (`spots`, which world/gen_sets.js builds on). A mountain is
// terraces three to eight half-steps apart, each its own (too much to jump): the road climbs them by stairs cut into
// each cliff, and other stairs lead to the terraces the road leaves out; a gorge crosses it, deep under its bridge. A
// desert (or a land laid as one, `plan.ground`) is smooth dunes no steeper than a half-step a tile (their unrounded
// heights are `soft`, for the ground to be drawn by), salt flats, mesas and an oasis; a coast has the sea down two sides.
import { vnoise } from '../core/util.js';
import { T, groundType } from './map.js';
import { N, D4, fbm, grid, floor, disc, rect, kit, light, fire, chest, fixSteps, flood, route, populate, seal, addExit } from './gen.js';

const ROCK_OF = [T.ROCK, T.SNOWROCK, T.REDROCK, T.ROCK, T.BASALT];
const IN = { s: [0, -1], n: [0, 1], e: [-1, 0], w: [1, 0] };

// (a land whose road cannot be laid by one roll of the seed is laid by the next: the same id still makes the same land)
export function genOpen(zone, seed) {
  for (let t = 0; ; t++) {
    try { return genOpen1(zone, seed + t * 7919); } catch (e) { if (t >= 3 || !/no way through|cannot be reached/.test(e.message)) throw e; }
  }
}

function genOpen1(zone, seed) {
  const c = grid(zone, seed), { r, look } = c, reg = look.reg, kind = zone.kind, plan = zone.plan || {};
  // (a land laid as a desert: the Glass Sea, the Black Marches by its plan, a floor of the Long Dark)
  const I = c.I, mountain = kind === 'mountain', desert = kind === 'desert' || plan.ground === 'desert';
  const [s0, s1] = zone.sides || ['s', 'n'], vert = s0 === 's' || s0 === 'n';
  // (a road goes on if the zone has a way on: the next zone of its road, or a stair down in the Long Dark)
  const goesOn = !!zone.next || zone.exits.some((e) => !e.back);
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
  // the road's shape: straight through, a long bend, switchbacks up a mountain's terraces, a loop round a lake; and
  // perhaps a fork off it to a walled valley with something kept in it (zones.js `plan.road`, `plan.fork`)
  const roadKind = plan.road || (mountain ? (r() < 0.65 ? 'switchback' : 'bend') : desert || look.sea ? (r() < 0.5 ? 'bend' : 'straight') : ['lake', 'bend', 'straight'][c.int(0, 2)]);
  const lake = roadKind === 'lake' && !look.sea && !desert && !mountain;
  const wantFork = plan.fork ?? (Math.min(c.W, c.D) >= 120 && r() < 0.6);
  const soft = desert ? new Float32Array(N * N).fill(NaN) : null;
  const flatT = look.glass ?? (reg === 2 ? T.ICE : reg === 4 ? T.ASH : T.CLAY), duneAmp = plan.dunes ?? 4.5, flatAt = plan.flats ?? 0.6;

  // ---- heights and ground ----
  // (a mountain's terraces: each a climb of its own from the one below, three half-steps to eight)
  const K = 4, lvl = new Int8Array(N * N), HL = [0];
  for (let k = 1; k <= K; k++) HL.push(HL[k - 1] + (mountain ? c.int(plan.step?.[0] ?? 3, plan.step?.[1] ?? 8) : 5));
  const stepOf = (lo) => HL[lo + 1] - HL[lo], lvlOfH = (hh) => { let b = 0; for (let k = 0; k <= K; k++) if (Math.abs(HL[k] - hh) < Math.abs(HL[b] - hh)) b = k; return b; };
  const levelAt = (x, z) => Math.max(0, Math.min(K, Math.floor(along(x, z) * (K + 0.6) + (fbm(x, z, seed + 5, 0.028) - 0.5) * 2.6)));
  rect(c.x0, c.z0, c.x1, c.z1, (x, z) => {
    const i = I(x, z), n = fbm(x, z, seed + 3, 0.035);
    let t = look.base ?? groundType(reg, x, z, seed), hh = 0;
    if (mountain) {
      lvl[i] = levelAt(x, z); hh = HL[lvl[i]];
      const m = vnoise(x * 0.11, z * 0.11, seed + 8);
      if (look.base === T.ROCK) t = m > 0.72 ? T.DIRT : T.ROCK;
      else if (look.base === T.GRASS3) t = lvl[i] >= 2 ? (m > 0.5 ? T.ROCK : T.MOSS) : m > 0.6 ? T.MOSS : T.GRASS3;
      if (look.snowline != null && lvl[i] + (m - 0.5) * 1.4 >= look.snowline) t = m > 0.74 ? T.ICE : T.SNOW;
    } else if (desert) {
      // salt flats (or a pan of ash), and between them dunes: long ridges across one wind, their crests wandering,
      // dying away toward the flats; a smooth field, rounded to half-steps no steeper than one a tile
      const fl = fbm(x, z, seed + 41, 0.022);
      if (plan.ground === 'desert') t = groundType(2, x, z, seed);
      if (fl > flatAt) t = flatT;
      else {
        const u = x * 0.8 + z * 0.6 + vnoise(x * 0.03, z * 0.03, seed + 6) * 22, ridge = Math.pow(0.5 + 0.5 * Math.sin(u * 0.26), 1.7);
        const fade = Math.min(1, (flatAt - fl) / 0.14), d = duneAmp * ridge * fade * (0.55 + 0.7 * n);
        soft[i] = d; hh = Math.round(d);
      }
    } else {
      hh = n > 0.66 ? 2 : n > 0.56 ? 1 : 0;
      if (look.base === T.GRASS2) t = vnoise(x * 0.09, z * 0.09, seed + 8) > 0.7 ? T.MOSS : n > 0.5 ? T.GRASS3 : T.GRASS2;
      if (look.base === T.GRASS3) t = n > 0.6 ? T.MOSS : vnoise(x * 0.1, z * 0.1, seed + 8) > 0.66 ? T.FEN : T.GRASS3;
    }
    floor(c, x, z, t, hh);
  });
  if (desert) {
    for (let z = c.z0 + 1; z <= c.z1; z++) for (let x = c.x0 + 1; x <= c.x1; x++) { const i = I(x, z); c.h[i] = Math.min(c.h[i], c.h[i - 1] + 1, c.h[i - N] + 1); }
    for (let z = c.z1 - 1; z >= c.z0; z--) for (let x = c.x1 - 1; x >= c.x0; x--) { const i = I(x, z); c.h[i] = Math.min(c.h[i], c.h[i + 1] + 1, c.h[i + N] + 1); }
  }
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
      c.block[i] = 0; c.keep[i] = 0; lvl[i] = base; c.h[i] = mountain ? HL[base] : 0;
      if (c.type[i] === rock && !mountain) c.type[i] = look.base ?? groundType(reg, x, z, seed);
    });
  };
  pass(E, s0); pass(X, s1);

  // ---- the places ----
  const flat = (cx, cz, rad, t, hh) => disc(cx, cz, rad, (x, z, d) => {
    if (!c.inside(x, z, 2)) return;
    const i = I(x, z);
    c.block[i] = 0; c.h[i] = hh; c.keep[i] = 1; if (mountain) lvl[i] = lvlOfH(hh);
    if (t != null && d <= rad - 1.2) c.type[i] = t;
  });
  const levelH = (p) => (mountain ? HL[levelAt(p.x, p.z)] : 0);
  // the arena: a paved round at the far end, a ring of stones about it with four ways in
  const side = r() < 0.5 ? -1 : 1;
  const A = at(0.79 + r() * 0.08, 0.5 + side * (0.08 + r() * 0.17));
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
  const Wp = at(0.12 + r() * 0.07, tE + (tE > 0.5 ? -0.09 : 0.09));
  { const hh = levelH(Wp); flat(Wp.x, Wp.z, 4.2, desert ? null : T.DIRT, hh); c.waystone = { x: Wp.x, z: Wp.z }; c.block[I(Wp.x, Wp.z)] = 1; fire(c, Wp.x + 2, Wp.z - 2, 'campfire', { reach: 9 }); kit(c, 'tent', Wp.x - 2, Wp.z - 2, { rot: 0.6 }); }
  // the named places along the way
  // (where along the way and how far off it each stands is the seed's: a lake or a gorge keeps its own stretch)
  const gorgeA = 0.45 + r() * 0.1, lakeA = lake ? 0.3 + r() * 0.05 : -1;
  const AL = mountain ? [[0.27, 0.35], [gorgeA + 0.12, gorgeA + 0.17], [0.71, 0.76]] : lake ? [[0.5, 0.56], [0.62, 0.67], [0.71, 0.76]] : [[0.3, 0.4], [0.5, 0.57], [0.65, 0.73]];
  const fspots = AL.map(([a0, a1], k) => [a0 + r() * (a1 - a0), k % 2 ? side : -side]);
  const feature = (p, n) => {
    const [a, sd] = fspots[n % fspots.length], P = at(a, 0.5 + sd * (0.13 + r() * 0.15)), hh = levelH(P);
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
  // a lake across the way, long with the road, for the road to go round both sides of (fire, where the land burns)
  let lakeAt = null;
  if (lake) {
    const L = at(lakeA, 0.5 + (r() - 0.5) * 0.08), R = Math.round(Math.min(c.W, c.D) * (0.05 + r() * 0.02)), wet = look.lava ? T.LAVA : T.WATER;
    for (let dz = -R * 2 - 4; dz <= R * 2 + 4; dz++) for (let dx = -R * 2 - 4; dx <= R * 2 + 4; dx++) {
      const x = L.x + dx, z = L.z + dz, i = I(x, z);
      if (!c.inside(x, z, 8) || c.keep[i]) continue;
      const d = (vert ? Math.hypot(dx, dz / 1.5) : Math.hypot(dx / 1.5, dz)) + (vnoise(x * 0.2, z * 0.2, seed + 63) - 0.5) * 3;
      if (d < R) { c.type[i] = wet; c.block[i] = 1; c.h[i] = look.lava ? -1 : 0; c.keep[i] = 1; }
      else if (d < R + 3) { c.h[i] = 0; c.block[i] = 0; if (!look.lava && reg !== 4) c.type[i] = d < R + 1.5 && reg !== 1 ? T.FEN : c.type[i]; }
    }
    lakeAt = { x: L.x, z: L.z, r: R };
  }
  // the fork's valley: a round of open ground walled in rock off one side of the way, its one mouth toward the road
  let vale = null;
  if (wantFork) {
    const RV = Math.max(6, Math.min(10, Math.round(Math.min(c.W, c.D) * 0.065))), wid = vert ? c.W : c.D, off = (RV + 9) / wid;
    const cands = [];
    for (const a of mountain ? [0.26, 0.74, 0.3, 0.7] : [0.46, 0.56, 0.4, 0.62, 0.34]) for (const s of [side, -side]) cands.push([r(), at(a, s > 0 ? 1 - off : off)]);
    cands.sort((a, b) => a[0] - b[0]);
    const clear = (P) => [A, Wp, ...Object.values(c.pois)].every((q) => Math.hypot(q.x - P.x, q.z - P.z) > RV + 17) && (!lakeAt || Math.hypot(lakeAt.x - P.x, lakeAt.z - P.z) > RV + lakeAt.r * 1.5 + 10)
      && (!mountain || Math.abs(along(P.x, P.z) - gorgeA) > 0.22) && [E, X].every((q) => Math.hypot(q.x - P.x, q.z - P.z) > RV + 18);
    const V = cands.map((q) => q[1]).find(clear);
    if (V) {
      const hh = levelH(V), dir = vert ? [Math.sign(c.cx - V.x) || 1, 0] : [0, Math.sign(c.cz - V.z) || 1];
      for (let dz = -RV - 5; dz <= RV + 5; dz++) for (let dx = -RV - 5; dx <= RV + 5; dx++) {
        const x = V.x + dx, z = V.z + dz, i = I(x, z);
        if (!c.inside(x, z, 2)) continue;
        const d = Math.hypot(dx, dz) + (vnoise(x * 0.25, z * 0.25, seed + 67) - 0.5) * 2.4;
        const mouth = dx * dir[0] + dz * dir[1] > 0 && Math.abs(dx * dir[1] - dz * dir[0]) <= 2;
        if (d < RV || (mouth && d < RV + 4)) { c.block[i] = 0; c.h[i] = hh; c.keep[i] = d < RV ? 0 : 1; if (mountain) lvl[i] = lvlOfH(hh); if (soft) soft[i] = NaN; if (c.type[i] === rock) c.type[i] = look.base ?? groundType(reg, x, z, seed); }
        else if (d < RV + 4) { c.block[i] = 1; c.h[i] = hh + 5 + Math.round((d - RV) * 1.4); c.type[i] = rock; c.keep[i] = 1; if (soft) soft[i] = NaN; }
      }
      vale = { x: V.x, z: V.z, r: RV, dir, mouth: { x: V.x + dir[0] * (RV + 5), z: V.z + dir[1] * (RV + 5) } };
    }
  }
  // a mountain's gorge across the way, for the road to bridge
  let gorgeAt = null;
  if (mountain) {
    const a0 = gorgeA, G = at(a0, 0.5), gl = levelAt(G.x, G.z);
    const line = (x, z) => (along(x, z) - a0) * (vert ? c.D : c.W) + (vnoise((vert ? x : z) * 0.05, 3, seed + 14) - 0.5) * 14;
    rect(c.x0 + 5, c.z0 + 5, c.x1 - 5, c.z1 - 5, (x, z) => {
      const d = Math.abs(line(x, z)), i = I(x, z);
      if (d > 3.4 + stepOf(Math.max(0, gl - 1)) + 2.5 || c.keep[i]) return;      // (banks broad enough for a stair up to them)
      lvl[i] = gl; c.h[i] = HL[gl];
      if (d < 3.4) { c.block[i] = 1; c.h[i] = HL[gl] - 10 - Math.round((3.4 - d) * 2); c.type[i] = rock; c.keep[i] = 2; }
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
    let hb = 0;                                                         // (a mesa stands up out of the dunes round it)
    if (desert) disc(cx, cz, rad, (x, z) => { hb = Math.max(hb, c.h[I(x, z)]); });
    disc(cx, cz, rad, (x, z, d0) => {
      const dd = d0 + (vnoise(x * 0.6, z * 0.6, seed + 7) - 0.5) * 1.6, i = I(x, z);
      if (dd > rad) return;
      if (desert) { c.h[i] = hb + (dd < rad - 1.2 ? 4 : 2); c.type[i] = dd < rad - 1.2 ? (reg === 2 ? T.REDROCK : rock) : (reg === 2 ? T.CLAY : flatT); if (soft) soft[i] = NaN; }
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
    if (mountain) { const d = Math.abs(lvl[i] - lvl[j]); if (d > 1) return Infinity; if (d) k += 26; }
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
      const up = lvl[b] > lvl[a], lo = Math.min(lvl[a], lvl[b]), base = HL[lo];
      for (let s = 0; s < stepOf(lo) - 1; s++) {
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
  // (a way point stands on open ground: the nearest such tile to where it was meant)
  const open = (P) => {
    for (let d = 0; d < 9; d++) for (let a = -d; a <= d; a++) for (const [x, z] of [[P.x + a, P.z - d], [P.x + a, P.z + d], [P.x - d, P.z + a], [P.x + d, P.z + a]]) {
      const i = I(x, z);
      if (c.inside(x, z, 6) && !c.block[i] && c.keep[i] !== 2 && c.keep[i] !== 3) return { x, z };
    }
    return P;
  };
  const nearOn = (path, P, from = 0) => { let b = from, bd = Infinity; for (let k = from; k < path.length; k++) { const d = Math.hypot(path[k][0] - P.x, path[k][1] - P.z); if (d < bd) { bd = d; b = k; } } return b; };
  const sb = r() < 0.5 ? -1 : 1, via = [], turns = [];
  if (roadKind === 'switchback') {
    // back and forth across each terrace, a stair at every turn (a turn is a spot for something to stand)
    [[0.26, sb], [0.36, -sb], [gorgeA, 0], [gorgeA + 0.12, sb], [0.7, -sb]].forEach(([a, s]) => { const P = open(at(a, 0.5 + s * 0.3)); via.push(P); if (s) turns.push(P); });
  } else if (roadKind === 'bend') via.push(open(at(0.3 + r() * 0.08, 0.5 + sb * 0.2)), open(at(0.58 + r() * 0.08, 0.5 - sb * 0.2)));
  else if (lakeAt) {
    const off = (lakeAt.r * 1.5 + 9) / (vert ? c.D : c.W), wide = (lakeAt.r + 6) / (vert ? c.W : c.D), ac = along(lakeAt.x, lakeAt.z), mid = vert ? (lakeAt.x - c.x0) / c.W : (lakeAt.z - c.z0) / c.D;
    via.push(open(at(ac - off, mid)), open(at(ac, mid + sb * wide)), open(at(ac + off, mid)));
  } else via.push(open(at(0.5, 0.5)));
  const main = lay([E, Ein, open({ x: Wp.x, z: Wp.z + 2 }), ...via, goesOn ? Xin : gateOf(A, 9), ...(goesOn ? [X] : [])], 1, T.ROAD);
  if (!main) throw new Error(zone.id + ': no way through for the road');
  // the lake's far side: the second arm of the loop
  const arm = lakeAt && lay([via[0], open(at(along(lakeAt.x, lakeAt.z), (vert ? (lakeAt.x - c.x0) / c.W : (lakeAt.z - c.z0) / c.D) - sb * (lakeAt.r + 6) / (vert ? c.W : c.D))), via[2]], 1, T.ROAD);
  if (goesOn) { const k = nearOn(main, gateOf(A, 9), Math.floor(main.length * 0.4)); lay([gateOf(A, 9), { x: main[k][0], z: main[k][1] }], 0, T.DIRT); }
  lay([gateOf(A, 9), { x: A.x, z: A.z }], 0, T.FLAGS);
  for (const k in c.pois) {
    if (k === 'arena') continue;
    const P = c.pois[k], m = main[nearOn(main, P)];
    const to = k === 'oasis' ? { x: P.x, z: P.z + 5 } : k === 'ruin' ? { x: P.x, z: P.z + 6 } : { x: P.x, z: P.z + 1 };
    lay([{ x: m[0], z: m[1] }, to], 0, T.DIRT);
  }
  // the fork: a track off the road to the valley's mouth and in
  if (vale) { const m = main[nearOn(main, vale.mouth)]; if (!lay([{ x: m[0], z: m[1] }, vale.mouth, { x: vale.x, z: vale.z }], 0, T.DIRT)) vale = null; }
  if (bridges.length) { c.pois.bridge = bridges[0]; for (const b of bridges) for (const [dx, dz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) { const j = I(b.x + dx, b.z + dz); if (!c.block[j] && !c.road[j] && c.type[j] !== T.PLANK) fire(c, b.x + dx, b.z + dz, 'torch', { reach: 6 }); } }
  else if (zone.pois?.some((p) => p.at === 'bridge')) c.pois.bridge = at(0.5, 0.5);
  void gorgeAt;
  // (the dunes settle to the roads cut through them: no bank steeper than a half-step a tile)
  if (desert) for (let pass = 0; pass < 6; pass++) {
    let any = false;
    for (let z = c.z0 + 1; z < c.z1; z++) for (let x = c.x0 + 1; x < c.x1; x++) {
      const i = I(x, z);
      if (Number.isNaN(soft[i]) || c.road[i] || c.block[i] || c.keep[i]) continue;
      let lo = -99, hi = 99;
      for (const j of [i - 1, i + 1, i - N, i + N]) if (!c.block[j] && (c.road[j] || c.keep[j])) { lo = Math.max(lo, c.h[j] - 1); hi = Math.min(hi, c.h[j] + 1); }
      for (const j of [i - 1, i + 1, i - N, i + N]) if (!c.block[j] && !c.road[j] && !c.keep[j]) { lo = Math.max(lo, c.h[j] - 1); hi = Math.min(hi, c.h[j] + 1); }
      const v = lo > hi ? c.h[i] : Math.max(lo, Math.min(hi, c.h[i]));
      if (v !== c.h[i]) { c.h[i] = v; any = true; }
    }
    if (!any) break;
  }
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
      if (!c.reach[i] || c.keep[i] || c.road[i] || lvl[i] >= K) continue;
      const n = stepOf(lvl[i]) + 1;
      for (const [dx, dz] of D4) {
        const run = Array.from({ length: n }, (_, s) => I(x + dx * (s + 1), z + dz * (s + 1)));
        if (c.reach[run[n - 2]] || c.reach[run[n - 1]] || run.some((j) => c.block[j] || c.keep[j] || lvl[j] !== lvl[i] + 1)) continue;
        // wide enough to be worth it: the terrace beyond has room
        let room = 0;
        for (let a = -4; a <= 4; a++) for (let b = n - 1; b <= n + 4; b++) { const j = I(x + dx * b + dz * a, z + dz * b + dx * a); if (c.inside(x + dx * b + dz * a, z + dz * b + dx * a) && !c.block[j] && lvl[j] === lvl[i] + 1) room++; }
        if (room < 34) continue;
        for (let s = 0; s < stepOf(lvl[i]) - 1; s++) for (const a of [0, 1]) { const j = I(x + dx * (s + 1) + dz * a, z + dz * (s + 1) + dx * a); if (lvl[j] === lvl[i] + 1 && !c.keep[j]) { c.h[j] = HL[lvl[i]] + 1 + s; c.keep[j] = 4; c.type[j] = T.DIRT; } }
        cut = true; break;
      }
      if (cut) break;
    }
    if (!cut) break;
    flood(c, start);
  }

  // ---- the spots: every twenty paces or so along the road a patch off it kept clear for something to stand there
  // (world/gen_sets.js builds on them: a ruined farm, a cairn field, a gallows hill), and the turns of the
  // switchbacks, the lake, the valley; each { x, z on the road, at: the patch, kind, side, along } ----
  c.spots = [];
  const near = (x, z, list, d) => list.some((q) => Math.hypot(q.x - x, q.z - z) < d);
  const patch = (cx, cz) => {
    const h0 = c.h[I(cx, cz)];                                           // (level ground: a ledge above the road will do)
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
      const x = cx + dx, z = cz + dz, i = I(x, z);
      if (!c.inside(x, z, 6) || c.block[i] || c.road[i] || c.keep[i] || c.type[i] === T.WATER || c.type[i] === T.LAVA || Math.abs(c.h[i] - h0) > 1) return false;
    }
    return true;
  };
  const avoid = [E, X, { x: A.x, z: A.z }, Wp, ...Object.values(c.pois)];
  for (const path of [main, ...(arm ? [arm] : [])]) for (let k = 10, n = 0, step = 4; k < path.length - 8; k += step) {
    const [x, z] = path[k], [xa, za] = path[Math.max(0, k - 3)], [xb, zb] = path[Math.min(path.length - 1, k + 3)];
    step = 4;
    if (near(x, z, avoid, 11) || near(x, z, c.spots, 15)) continue;
    const L = Math.hypot(xb - xa, zb - za) || 1, px = -(zb - za) / L, pz = (xb - xa) / L;
    let got = null;
    for (const sd of n % 2 ? [1, -1] : [-1, 1]) { for (const d of [6, 7, 8, 5, 9, 10, 4, 11, 12]) { const cx = Math.round(x + px * sd * d), cz = Math.round(z + pz * sd * d); if (patch(cx, cz)) { got = { cx, cz, sd }; break; } } if (got) break; }
    if (!got) continue;
    disc(got.cx, got.cz, 3, (x2, z2) => { const i = I(x2, z2); if (!c.keep[i] && !c.road[i]) c.keep[i] = 6; });
    c.spots.push({ x, z, at: { x: got.cx, z: got.cz }, kind: n % 2 ? 'cluster' : 'landmark', side: got.sd, along: +along(x, z).toFixed(2) });
    n++; step = 18;
  }
  for (const P of turns) { const k = nearOn(main, P); c.spots.push({ x: main[k][0], z: main[k][1], kind: 'turn', along: +along(P.x, P.z).toFixed(2) }); }
  if (lakeAt) c.spots.push({ x: lakeAt.x, z: lakeAt.z, r: lakeAt.r, kind: 'lake', along: +along(lakeAt.x, lakeAt.z).toFixed(2) });
  if (vale) c.spots.push({ x: vale.x, z: vale.z, r: vale.r, mouth: vale.mouth, kind: 'vale', along: +along(vale.x, vale.z).toFixed(2) });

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
    // the way on looks like what it is (world/kitmap.js): a signpost where a road goes on, a cave's mouth, a stair
    // down, a gate in the pass; whoever leaves walks through it
    if (def.via === 'road') kit(c, 'exit_road', P.x + dx * 3 + (dx ? 0 : 2), P.z + dz * 3 + (dz ? 0 : 2), { turn: dx ? 1 : 0 });
    else kit(c, 'exit_' + def.via, P.x, P.z, { solid: false, face: [-dx, -dz] });
    for (const sd of [-3, 3]) { const x = P.x + dx * 2 + (dx ? 0 : sd), z = P.z + dz * 2 + (dz ? 0 : sd); if (c.inside(x, z, 1)) fire(c, x, z, 'torch', { reach: 6 }); }
    return e;
  };
  for (const def of zone.exits) exitAt(def, def.back ? E : X, def.back ? s0 : s1);
  flood(c, start);
  for (const k of lumps) if (c.reach[I(k.x, k.z)] && !c.block[I(k.x, k.z)]) chest(c, k.x, k.z);
  // what the valley keeps: a chest at its back, a cache to one side, and something minding them
  if (vale) for (const [b, a] of [[-(vale.r - 3), 0], [-1, vale.r - 3]]) {
    const x0 = vale.x + vale.dir[0] * b + vale.dir[1] * a, z0 = vale.z + vale.dir[1] * b + vale.dir[0] * a;
    put: for (let d = 0; d <= 2; d++) for (let dz = -d; dz <= d; dz++) for (let dx = -d; dx <= d; dx++) { const x = x0 + dx, z = z0 + dz, i = I(x, z); if (c.reach[i] && !c.block[i] && !c.road[i]) { chest(c, x, z); break put; } }
  }
  // a land with no knolls (the mountains) still hides a chest or three: as far off the road as open ground goes
  if (c.chests.length < 5) {
    const off = new Int32Array(N * N).fill(-1), q = [];
    for (let i = 0; i < N * N; i++) if (c.road[i] && c.reach[i]) { off[i] = 0; q.push(i); }
    for (let k = 0; k < q.length; k++) { const i = q[k], x = i % N, z = (i / N) | 0; for (const [dx, dz] of D4) { const j = I(x + dx, z + dz); if (c.inMap(x + dx, z + dz) && c.reach[j] && off[j] < 0) { off[j] = off[i] + 1; q.push(j); } } }
    const open = (x, z) => { for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = I(x + dx, z + dz); if (!c.reach[j] || c.block[j] || c.h[j] !== c.h[I(x, z)]) return false; } return true; };
    const put = [];
    for (let k = q.length - 1; k >= 0 && put.length < (mountain ? 3 : 2) && c.chests.length < 6; k--) {
      const i = q[k], x = i % N, z = (i / N) | 0;
      if (off[i] < 8 || !open(x, z) || put.some((p) => Math.hypot(p.x - x, p.z - z) < 30) || c.exits.some((e) => Math.hypot(e.x - x, e.z - z) < 12) || (c.arena && Math.hypot(c.arena.x - x, c.arena.z - z) < (c.arena.r || 6) + 3)) continue;
      put.push({ x, z }); chest(c, x, z);
    }
  }
  populate(c, { packs: zone.packs || 26, gap: 13, clear: 18, guard: vale ? [vale] : [], where: (x, z, i) => !c.road[i] && !(c.keep[i] === 4) });
  // the dunes' own smooth heights, for the ground to be drawn by (NaN where the ground is hard: the rest is the tiles')
  if (soft) {
    for (let i = 0; i < N * N; i++) {
      if (Number.isNaN(soft[i])) continue;
      if (c.type[i] === rock || c.keep[i] === 3 || c.type[i] === T.WATER) soft[i] = NaN;
      else soft[i] = c.road[i] ? c.h[i] : Math.max(c.h[i] - 0.5, Math.min(c.h[i] + 0.5, soft[i]));
    }
    c.soft = soft;
  }
  return seal(c);
}
void light;
