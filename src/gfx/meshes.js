// Solid things a spell throws: rocks, shards, blades, bones. The meshes are Hollowbound's (its src/gfx/meshes3d.js,
// copied whole below: flat-shaded, about one unit in radius, neutral colours a tint makes any school's, and a glow
// mask in each vertex's alpha that lights a meteor's cracks, a shard's core, a blade's edge). What follows them is
// this game's: each turned into a THREE.BufferGeometry, a small lit material that reads the mask, and spawnMesh(),
// which throws one (Hollowbound's fx3d.js spawnMesh, on FX.timed).
import * as THREE from 'three';

// ---------------------------------------------------------------- Hollowbound's meshes3d.js
const TAU = Math.PI * 2;
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), L(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
    L(L(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), L(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v), w);
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

/** Collects flat-shaded triangles. Colours are [r, g, b, glowMask]. */
class Soup {
  constructor() { this.v = []; this.c = []; }
  tri(a, b, c, ca, cb = ca, cc = cb) { this.v.push(a, b, c); this.c.push(ca, cb, cc); return this; }
  quad(a, b, c, d, ca, cb = ca, cc = cb, cd = cc) { return this.tri(a, b, c, ca, cb, cc).tri(a, c, d, ca, cc, cd); }
  model(name) {
    const n = this.v.length, vtx = new Float32Array(n * 12), jc = new ArrayBuffer(n * 12), c8 = new Uint8Array(jc), idx = new Uint16Array(n);
    let rad = 0;
    for (let t = 0; t < n; t += 3) {
      const a = this.v[t], b = this.v[t + 1], c = this.v[t + 2], u = sub(b, a), w = sub(c, a), nr = norm([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]);
      for (let k = 0; k < 3; k++) {
        const p = this.v[t + k], col = this.c[t + k], o = (t + k) * 12;
        vtx[o] = p[0]; vtx[o + 1] = p[1]; vtx[o + 2] = p[2]; vtx[o + 3] = nr[0]; vtx[o + 4] = nr[1]; vtx[o + 5] = nr[2]; vtx[o + 8] = 1;
        for (let e = 0; e < 4; e++) c8[o + 8 + e] = Math.max(0, Math.min(255, Math.round((col[e] ?? 0) * 255)));
        idx[t + k] = t + k; rad = Math.max(rad, Math.hypot(p[0], p[1], p[2]));
      }
    }
    return { procedural: true, nodes: [{ name: 'root', mesh: 0, skin: -1 }], byName: { root: 0 }, parent: new Int16Array([-1]), order: new Int16Array([0]),
      rest: new Float32Array([0, 0, 0, 0, 0, 0, 1, 1, 1, 1]), pal: new Uint16Array([0]), ibm: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
      prims: [{ name, mesh: name, part: 0, vtx, jc, idx, count: n, material: 0 }],
      materials: [{ name, color: [1, 1, 1, 1], tex: -1, emissive: [0, 0, 0], etex: -1, mask: false, blend: false, cutoff: 0, doubleSided: true }], images: [], clips: {}, extras: {}, rad };
  }
}

/** An icosphere's faces, subdivided n times: [[a, b, c], ...] of unit vectors. */
function icosphere(n) {
  const t = (1 + Math.sqrt(5)) / 2, V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map(f => f.map(i => V[i]));
  for (let k = 0; k < n; k++) { const G = []; for (const [a, b, c] of F) { const ab = norm(mixv(a, b, 0.5)), bc = norm(mixv(b, c, 0.5)), ca = norm(mixv(c, a, 0.5)); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = G; }
  return F;
}
function rock(seed, crag, cracks, cool) {
  const S = new Soup(), sx = 0.92 + hash(seed, 1, 2) * 0.2, sy = 0.82 + hash(seed, 3, 4) * 0.2;
  const disp = (p) => {
    const big = noise3(p[0] * 1.6 + seed, p[1] * 1.6, p[2] * 1.6), fine = noise3(p[0] * 4.2, p[1] * 4.2 + seed, p[2] * 4.2);
    const cell = Math.abs(noise3(p[0] * 2.6 + 9, p[1] * 2.6 + seed * 3, p[2] * 2.6) - 0.5) * 2;             // 0 along the cracks
    const crack = Math.max(0, 1 - cell / 0.2);
    const r = 0.74 + crag * (big - 0.5) * 0.7 + crag * (fine - 0.5) * 0.22 - crack * cracks * 0.13;
    return { p: [p[0] * r * sx, p[1] * r * sy, p[2] * r], crack, h: big };
  };
  for (const f of icosphere(2)) {
    const d = f.map(disp), col = d.map((q) => { const m = q.crack * cracks, k = cool ? 0.34 + q.h * 0.32 : 0.2 + q.h * 0.24; return cool ? [k * 1.02 * (1 - m * 0.6), k * 1.0 * (1 - m * 0.6), k * 0.98 * (1 - m * 0.6), 0] : [k * (1 - m * 0.6) * 1.08, k * 0.86 * (1 - m * 0.7), k * 0.78 * (1 - m * 0.75), Math.min(1, m * 1.5)]; });
    S.tri(d[0].p, d[1].p, d[2].p, col[0], col[1], col[2]);
  }
  return S;
}
/** A faceted spike from a ring at z0 (radius r) to a point at z1, and back to a blunt butt. */
function spike(S, at, dir, len, r, sides, tw, light, dark) {
  const d = norm(dir), up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], a = norm([d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]]), b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const P = (u, ang, rr) => [at[0] + d[0] * u + (a[0] * Math.cos(ang) + b[0] * Math.sin(ang)) * rr, at[1] + d[1] * u + (a[1] * Math.cos(ang) + b[1] * Math.sin(ang)) * rr, at[2] + d[2] * u + (a[2] * Math.cos(ang) + b[2] * Math.sin(ang)) * rr];
  const tip = P(len, 0, 0), butt = P(-len * 0.12, 0, 0), sh = len * 0.3;
  for (let i = 0; i < sides; i++) {
    const a0 = tw + i / sides * TAU, a1 = tw + (i + 1) / sides * TAU, w0 = r * (0.8 + 0.4 * hash(i, sides, len)), w1 = r * (0.8 + 0.4 * hash((i + 1) % sides, sides, len));
    const p0 = P(sh, a0, w0), p1 = P(sh, a1, w1), q0 = P(0, a0, w0 * 0.72), q1 = P(0, a1, w1 * 0.72), c = i % 2 ? light : dark;
    S.tri(p0, p1, tip, [c[0], c[1], c[2], 0.15], [c[0], c[1], c[2], 0.15], [1, 1, 1, 0.9]);
    S.quad(q0, q1, p1, p0, [dark[0] * 0.8, dark[1] * 0.8, dark[2] * 0.8, 0.55], undefined, [c[0], c[1], c[2], 0.2], [c[0], c[1], c[2], 0.2]);
    S.tri(q1, q0, butt, [dark[0] * 0.6, dark[1] * 0.6, dark[2] * 0.6, 0.6]);
  }
  return S;
}
/** A flat outline (points in the xy plane) as a plate: `mid` is the inner outline where it is thickest, bevelled to the edge. */
function plate(pts, mid, th, face, edge) {
  const S = new Soup(), n = pts.length, c = [0, 0];
  for (const p of pts) { c[0] += p[0] / n; c[1] += p[1] / n; }
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n], pi = mid ? mid[i] : mixv(p, c, 0.45), qi = mid ? mid[(i + 1) % n] : mixv(q, c, 0.45);
    for (const s of [1, -1]) {
      const z = s * th, A = [p[0], p[1], 0], B = [q[0], q[1], 0], C = [qi[0], qi[1], z], D = [pi[0], pi[1], z], O = [c[0], c[1], z];
      const e = [edge[0], edge[1], edge[2], 0.9], f = [face[0], face[1], face[2], 0.1], f2 = [face[0] * 0.8, face[1] * 0.8, face[2] * 0.8, 0];
      if (s > 0) { S.quad(A, B, C, D, e, e, f, f); S.tri(D, C, O, f, f, f2); } else { S.quad(B, A, D, C, e, e, f, f); S.tri(C, D, O, f, f, f2); }
    }
  }
  return S;
}

/** The Paladin's hammer (Velscour's hammer3d.js, the same prisms): an octagonal head along x with flared striking faces
 *  and a gold band carrying a glowing cross on each flat side (+-z, toward the viewer), a turned haft down -y with gold
 *  rings, a leather grip and a pommel. Origin = the tumbling pivot near its centre of mass; ~24 units end to end.
 *  `light`: Judgement's hammer of light (pale gold all over). The cross carries the glow mask (o.glow lights it). */
function hammer(light) {
  const S = new Soup(), hx = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
  const C = light ? { steel: '#fff2c0', gold: '#ffd860', wood: '#f0c050', grip: '#e8b040', cross: '#ffffff' } : { steel: '#c2cad6', gold: '#d8a838', wood: '#6a4426', grip: '#3e2c22', cross: '#fff6c0' };
  const col = (k, g = 0) => { const c = hx(C[k]); return [c[0], c[1], c[2], g]; };
  const P = (x, y, z) => [x, z + 3, y];      // Velscour's (x, y = the cross's side, z = up the haft) -> ours (y up, z to the viewer), pivot 3 down
  const poly = (pts, c, ctr) => {            // a convex face, wound to face away from its part's centre
    const n = (() => { let a = [0, 0, 0]; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a[0] += (p[1] - q[1]) * (p[2] + q[2]); a[1] += (p[2] - q[2]) * (p[0] + q[0]); a[2] += (p[0] - q[0]) * (p[1] + q[1]); } return a; })();
    const fc = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
    const out = (n[0] * (fc[0] - ctr[0]) + n[1] * (fc[1] - ctr[1]) + n[2] * (fc[2] - ctr[2])) >= 0, q = out ? pts : pts.slice().reverse();
    for (let i = 1; i < q.length - 1; i++) S.tri(q[0], q[i], q[i + 1], c);
  };
  const prism = (axis, a0, a1, r0, r1, sides, k, rot = 0.5) => {
    const ring = (a, r) => Array.from({ length: sides }, (_, i) => { const th = (i + rot) * TAU / sides, c = Math.cos(th) * r, s2 = Math.sin(th) * r; return axis === 'x' ? P(a, c, s2) : P(c, s2, a); });
    const A = ring(a0, r0), B = ring(a1, r1), ctr = axis === 'x' ? P((a0 + a1) / 2, 0, 0) : P(0, 0, (a0 + a1) / 2), c = col(k);
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; poly([A[i], A[j], B[j], B[i]], c, ctr); }
    poly(A, c, ctr); poly(B, c, ctr);
  };
  const R = 3.3, RB = 3.65, ry = RB * Math.cos(Math.PI / 8) + 0.05;
  prism('x', -7.4, -5, 4.1, 3.4, 8, 'steel'); prism('x', -5, -2.6, R, R, 8, 'steel'); prism('x', -2.6, 2.6, RB, RB, 8, 'gold');
  prism('x', 2.6, 5, R, R, 8, 'steel'); prism('x', 5, 7.4, 3.4, 4.1, 8, 'steel');
  prism('z', -3.2, -5.2, 1.85, 1.4, 6, 'gold'); prism('z', -5.2, -9.6, 1.25, 1.25, 6, 'wood'); prism('z', -9.6, -10.3, 1.5, 1.5, 6, 'gold');
  prism('z', -10.3, -14.4, 1.35, 1.35, 6, 'grip'); prism('z', -14.4, -15.3, 1.4, 1.95, 6, 'gold'); prism('z', -15.3, -16.4, 1.95, 0.9, 6, 'gold');
  for (const side of [1, -1]) for (const [x0, z0, x1, z1] of [[-0.45, -1.25, 0.45, 1.25], [-1.7, 0.15, 1.7, 0.75]]) {      // the cross, just proud of the band
    const y = side * (ry + 0.06), q = [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
    poly(q, col('cross', 1), P(0, 0, (z0 + z1) / 2));
  }
  return S;
}

/** The Dragoon's sky lance (after the lance Velscour paints in lancefx.js: a leaf blade, swept-back wings at its base, a
 *  diamond butt), point along +z, 2 units long, the blade's flats toward +-x (the viewer, once it is turned in profile).
 *  Pale steel-blue so `tint` makes it any leap's colour; the edges, the shaft's core and the wings carry the glow mask. */
function skylance() {
  const S = new Soup(), L = [0.94, 0.97, 1], M = [0.6, 0.69, 0.86], D = [0.3, 0.37, 0.58];
  const c4 = (c, g) => [c[0], c[1], c[2], g];
  const face = (pts, cols, ctr) => {        // a convex face wound to look away from `ctr`; cols: one colour or one a corner
    const n = [0, 0, 0], fc = [0, 0, 0], N = pts.length;
    for (let i = 0; i < N; i++) { const p = pts[i], q = pts[(i + 1) % N]; n[0] += (p[1] - q[1]) * (p[2] + q[2]); n[1] += (p[2] - q[2]) * (p[0] + q[0]); n[2] += (p[0] - q[0]) * (p[1] + q[1]); fc[0] += p[0] / N; fc[1] += p[1] / N; fc[2] += p[2] / N; }
    const out = n[0] * (fc[0] - ctr[0]) + n[1] * (fc[1] - ctr[1]) + n[2] * (fc[2] - ctr[2]) >= 0, per = Array.isArray(cols[0]);
    const P = out ? pts : pts.slice().reverse(), C = per ? (out ? cols : cols.slice().reverse()) : null;
    for (let i = 1; i < N - 1; i++) S.tri(P[0], P[i], P[i + 1], per ? C[0] : cols, per ? C[i] : cols, per ? C[i + 1] : cols);
  };
  const ring = (z, r, n, rot) => Array.from({ length: n }, (_, i) => { const a = (i + rot) / n * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z]; });
  const tube = (z0, r0, z1, r1, n, cf, rot = 0.5) => { const A = ring(z0, r0, n, rot), B = ring(z1, r1, n, rot), ctr = [0, 0, (z0 + z1) / 2]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; face([A[i], A[j], B[j], B[i]], cf(i), ctr); } };
  const cone = (z0, r0, zt, n, cf, rot = 0.5) => { const A = ring(z0, r0, n, rot), ctr = [0, 0, z0 + (zt - z0) * 0.3]; for (let i = 0; i < n; i++) face([A[i], A[(i + 1) % n], [0, 0, zt]], cf(i), ctr); };
  const alt = (a, b, ga = 0.2, gb = 0.2) => (i) => (i % 2 ? c4(b, gb) : c4(a, ga));
  // the diamond butt, the shaft with a core of light, the bound grip between two rings, the collar under the blade
  cone(-0.86, 0.075, -1, 4, alt(L, M, 0.7, 0.4), 0); cone(-0.86, 0.075, -0.72, 4, alt(M, D, 0.3, 0.2), 0);
  tube(-0.78, 0.038, 0.44, 0.038, 6, (i) => (i % 3 === 0 ? c4(L, 0.95) : i % 3 === 1 ? c4(M, 0.3) : c4(D, 0.15)));
  tube(-0.3, 0.052, -0.02, 0.052, 6, alt(D, [0.26, 0.3, 0.46], 0, 0));
  tube(-0.34, 0.068, -0.3, 0.068, 6, alt(L, M, 0.5, 0.5)); tube(-0.02, 0.068, 0.02, 0.068, 6, alt(L, M, 0.5, 0.5));
  tube(0.4, 0.045, 0.455, 0.085, 8, alt(L, M, 0.6, 0.4)); tube(0.455, 0.085, 0.51, 0.045, 8, alt(M, L, 0.4, 0.6));
  // the leaf blade: a diamond section, bright along both edges and at the point
  const prof = [[0.5, 0.036, 0.036], [0.6, 0.13, 0.046], [0.74, 0.1, 0.036], [1, 0, 0]];
  for (let k = 0; k < prof.length - 1; k++) {
    const [z0, w0, t0] = prof[k], [z1, w1, t1] = prof[k + 1], ctr = [0, 0, (z0 + z1) / 2];
    for (const sy of [1, -1]) for (const sx of [1, -1]) {
      const e0 = [0, sy * w0, z0], r0 = [sx * t0, 0, z0], r1 = [sx * t1, 0, z1], e1 = [0, sy * w1, z1], f = sy > 0 ? M : D, tip = k === prof.length - 2;
      if (tip) face([e0, r0, [0, 0, 1]], [c4(L, 1), c4(f, 0.15), c4(L, 1)], ctr);
      else face([e0, r0, r1, e1], [c4(L, 1), c4(f, 0.12), c4(f, 0.12), c4(L, 1)], ctr);
    }
  }
  // swept-back wings at the blade's base, and a smaller pair behind them
  for (const [za, zb, zc, wa, wb, th] of [[0.5, 0.2, 0.36, 0.04, 0.29, 0.026], [0.33, 0.12, 0.23, 0.035, 0.18, 0.02]]) for (const sy of [1, -1]) {
    const A = [0, sy * wa, za], B = [0, sy * wb, zb], C = [0, sy * wa, zc], ctr = [0, sy * (wa + wb) * 0.36, (za + zb + zc) / 3];
    for (const sx of [1, -1]) { const R = [sx * th, ctr[1], ctr[2]]; face([A, B, R], [c4(L, 0.9), c4(L, 1), c4(M, 0.25)], ctr); face([B, C, R], [c4(L, 1), c4(D, 0.4), c4(M, 0.25)], ctr); face([C, A, R], [c4(D, 0.3), c4(M, 0.3), c4(M, 0.25)], ctr); }
  }
  return S;
}

export const MESHES = {
  skylance: () => skylance().model('skylance'),
  hammer: () => hammer(false).model('hammer'),
  hammer_light: () => hammer(true).model('hammer_light'),
  meteor: () => rock(3, 1, 1, false).model('meteor'),
  boulder: () => rock(11, 0.6, 0.35, true).model('boulder'),
  shard: () => spike(new Soup(), [0, 0, -0.75], [0, 0, 1], 1.75, 0.3, 6, 0.3, [0.86, 0.95, 1], [0.55, 0.74, 0.92]).model('shard'),
  crystal: () => {
    const S = new Soup(), L = [0.86, 0.95, 1], D = [0.52, 0.72, 0.92];
    spike(S, [0, 0, 0], [0.05, 1, 0.05], 1.0, 0.17, 6, 0.2, L, D);
    spike(S, [0.14, 0, 0.06], [0.55, 1, 0.2], 0.66, 0.13, 5, 1.1, L, D); spike(S, [-0.14, 0, -0.03], [-0.6, 1, 0.1], 0.72, 0.14, 5, 2.0, L, D);
    spike(S, [0.03, 0, 0.14], [0.1, 1, 0.9], 0.5, 0.12, 5, 0.6, L, D); spike(S, [-0.03, 0, -0.14], [-0.2, 1, -0.8], 0.46, 0.12, 5, 2.9, L, D);
    return S.model('crystal');
  },
  blade: () => {       // a crescent: outer arc of radius 1, inner arc pulled toward the back, horns at both ends, a ridge between
    const S = new Soup(), N = 14, a0 = -2.25, a1 = 2.25, th = 0.08, O = [], I = [];
    for (let i = 0; i <= N; i++) { const a = a0 + (a1 - a0) * i / N, w = Math.sin(Math.PI * i / N); O.push([Math.cos(a), Math.sin(a), 0]); I.push([Math.cos(a) * (1 - 0.46 * w) + 0.16 * w, Math.sin(a) * (1 - 0.3 * w), 0]); }
    const e = [0.95, 0.97, 1, 0.9], f = [0.62, 0.66, 0.72, 0.1], bk = [0.42, 0.45, 0.52, 0];
    for (let i = 0; i < N; i++) for (const z of [th, -th]) {
      const m0 = mixv(O[i], I[i], 0.55), m1 = mixv(O[i + 1], I[i + 1], 0.55); m0[2] = z * Math.sin(Math.PI * i / N); m1[2] = z * Math.sin(Math.PI * (i + 1) / N);
      S.quad(O[i], O[i + 1], m1, m0, e, e, f, f); S.quad(m0, m1, I[i + 1], I[i], f, f, bk, bk);
    }
    return S.model('blade');
  },
  boomerang: () => {   // two tapered arms meeting at an elbow
    const pts = [[-0.98, -0.62], [-0.86, -0.82], [0.0, -0.18], [0.86, -0.82], [0.98, -0.62], [0.16, 0.42], [0, 0.5], [-0.16, 0.42]];
    const mid = [[-0.86, -0.66], [-0.82, -0.7], [0, 0.08], [0.82, -0.7], [0.86, -0.66], [0.1, 0.2], [0, 0.24], [-0.1, 0.2]];
    return plate(pts, mid, 0.09, [0.7, 0.62, 0.5], [0.98, 0.95, 0.85]).model('boomerang');
  },
  chakram: () => {     // a war ring: a flat hoop with eight swept teeth on its rim, a ridge between two bevels (Velscour's boomerang3d.js chakram)
    const S = new Soup(), N = 48, th = 0.07, e = [0.97, 0.98, 1, 0.9], f = [0.66, 0.7, 0.76, 0.1], bk = [0.46, 0.5, 0.58, 0];
    const ro = (i) => { const u = ((i / N) * 8) % 1; return 0.8 + 0.2 * Math.pow(1 - u, 2.2); }, P = (i, r, z) => { const a = i / N * TAU; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
    for (let i = 0; i < N; i++) for (const z of [th, -th]) {
      const a = [P(i, ro(i), 0), P(i + 1, ro(i + 1) < ro(i) ? ro(i + 1) : ro(i + 1), 0)], m = [P(i, 0.68, z), P(i + 1, 0.68, z)], c = [P(i, 0.52, 0), P(i + 1, 0.52, 0)];
      if (z > 0) { S.quad(a[0], a[1], m[1], m[0], e, e, f, f); S.quad(m[0], m[1], c[1], c[0], f, f, bk, bk); } else { S.quad(a[1], a[0], m[0], m[1], e, e, f, f); S.quad(m[1], m[0], c[0], c[1], f, f, bk, bk); }
    }
    return S.model('chakram');
  },
  ring: () => {
    const S = new Soup(), N = 20, M = 6, R = 0.86, r = 0.13;
    const P = (i, j) => { const a = i / N * TAU, b = j / M * TAU, rr = R + Math.cos(b) * r; return [Math.cos(a) * rr, Math.sin(b) * r, Math.sin(a) * rr]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = j === 1 || j === 0 ? 0.95 : 0.72, g = j === 0 || j === M - 1 ? 0.8 : 0.25, c = [k, k, k, g]; S.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c); }
    return S.model('ring');
  },
  bone: () => {
    const S = new Soup(), N = 7, prof = [[-1, 0.0], [-0.98, 0.17], [-0.84, 0.25], [-0.7, 0.17], [-0.58, 0.1], [0, 0.085], [0.58, 0.1], [0.7, 0.17], [0.84, 0.25], [0.98, 0.17], [1, 0.0]];
    for (let s = 0; s < prof.length - 1; s++) for (let i = 0; i < N; i++) {
      const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, [z0, r0] = prof[s], [z1, r1] = prof[s + 1];
      // the two knuckles of each end: the ring is squeezed into a figure of eight near the ends
      const kn = (z, a) => 1 + 0.32 * Math.max(0, (Math.abs(z) - 0.62) / 0.38) * Math.cos(2 * a);
      const P = (z, r, a) => [Math.cos(a) * r * kn(z, a), Math.sin(a) * r * (2 - kn(z, a)) * 0.9, z];
      const k = 0.8 + 0.14 * hash(s, i, 5), c = [k, k * 0.96, k * 0.84, 0];
      if (r0 === 0) S.tri(P(z0, 0, 0), P(z1, r1, a1), P(z1, r1, a0), c); else if (r1 === 0) S.tri(P(z0, r0, a0), P(z0, r0, a1), P(z1, 0, 0), c);
      else S.quad(P(z0, r0, a0), P(z0, r0, a1), P(z1, r1, a1), P(z1, r1, a0), c);
    }
    return S.model('bone');
  },
};
const built = new Map();
/** The model for a procedural mesh name (built on first use), or null. */
export function meshModel(name) {
  if (!MESHES[name]) return null;
  if (!built.has(name)) built.set(name, MESHES[name]());
  return built.get(name);
}

// ---------------------------------------------------------------- this game's
const geos = new Map();
/** A mesh by name as a BufferGeometry: position, normal, and colour whose alpha is the glow mask. Built once. */
export function meshGeo(name) {
  if (geos.has(name)) return geos.get(name);
  const m = meshModel(name); if (!m) return null;
  const p = m.prims[0], n = p.count, pos = new Float32Array(n * 3), nrm = new Float32Array(n * 3), col = new Float32Array(n * 4), c8 = new Uint8Array(p.jc);
  for (let i = 0; i < n; i++) {
    pos.set(p.vtx.subarray(i * 12, i * 12 + 3), i * 3); nrm.set(p.vtx.subarray(i * 12 + 3, i * 12 + 6), i * 3);
    for (let e = 0; e < 4; e++) col[i * 4 + e] = c8[i * 12 + 8 + e] / 255;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  // every mesh the same size in the hand (half a tile across at scale 1), whatever its maker's units were
  g.computeBoundingSphere();
  const k = 0.5 / Math.max(g.boundingSphere.radius, 1e-4); g.translate(-g.boundingSphere.center.x, -g.boundingSphere.center.y, -g.boundingSphere.center.z); g.scale(k, k, k);
  g.computeBoundingSphere();
  geos.set(name, g);
  return g;
}
export const MESH_NAMES = Object.keys(MESHES);

const MV = /* glsl */`
attribute vec4 color;
varying vec4 vCol; varying vec3 vN;
void main() { vCol = color; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const MF = /* glsl */`
uniform vec3 uTint, uGlow; uniform float uGlowK, uAlpha, uLit;
varying vec4 vCol; varying vec3 vN;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // a key from up and to the left of the view, a cool fill from under it: faceted, as the meshes are
  float key = max(dot(n, normalize(vec3(0.25, 0.85, 0.45))), 0.0), fill = max(dot(n, normalize(vec3(0.6, -0.3, -0.7))), 0.0);
  vec3 lit = vCol.rgb * uTint * mix(vec3(1.0), vec3(0.24, 0.25, 0.3) + key * vec3(1.05, 1.0, 0.92) + fill * vec3(0.12, 0.16, 0.24), uLit);
  vec3 c = lit + uGlow * vCol.a * uGlowK;
  gl_FragColor = vec4(c, uAlpha);
  #include <colorspace_fragment>
}`;
/** A material for one thrown mesh. tint: its surface; glow: what its mask lights (and how hard). */
export function meshMat({ tint = 0xffffff, glow = 0x000000, glowK = 1, lit = 1, add = false } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(tint) }, uGlow: { value: new THREE.Color(glow) }, uGlowK: { value: glowK }, uAlpha: { value: 1 }, uLit: { value: lit } },
    vertexShader: MV, fragmentShader: MF, side: THREE.DoubleSide, transparent: true, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

const FWD = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3(), qSpin = new THREE.Quaternion(), eul = new THREE.Euler();
/**
 * Throws a mesh. fx: the FX (its timed() and group). o: mesh, at {x,y,z}, vel {x,y,z}, g (fall), drag, life, scale (and
 * scale2 to grow or shrink to), spin [x,y,z] radians a second (or a number: about its own z), rot [x,y,z] to start
 * from, aim (its +z kept along its flight), tint, glow, glowK, lit, add, fade (seconds out), fadeIn, ground (a y it
 * stops at), bounce (0..1), rest (seconds it lies there before going), follow(e, dt) (to steer it: set e.pos),
 * trail(e, dt), onLand(e), onEnd(e). Returns the mover: { obj, pos, vel, t, dead, kill() }.
 */
export function spawnMesh(fx, o) {
  const geo = meshGeo(o.mesh); if (!geo) return null;
  const mat = meshMat(o), obj = new THREE.Mesh(geo, mat);
  obj.renderOrder = 6; fx.group.add(obj);
  const sp = typeof o.spin === 'number' ? [0, 0, o.spin] : o.spin || null;
  const e = { obj, mat, pos: new THREE.Vector3(o.at.x, o.at.y, o.at.z), vel: new THREE.Vector3(o.vel?.x || 0, o.vel?.y || 0, o.vel?.z || 0), t: 0, life: o.life ?? 1, rot: o.rot ? o.rot.slice() : sp ? sp.map((v) => (v ? Math.random() * 6 : 0)) : [0, 0, 0], spin: sp, landed: false, dead: false, o };
  const s0 = o.scale ?? 0.3, s1 = o.scale2 ?? s0, fade = o.fade ?? 0.15;
  let gone = false;
  const end = () => { if (gone) return; gone = true; e.dead = true; fx.group.remove(obj); mat.dispose(); o.onEnd?.(e); };
  e.kill = () => { tm.dur = 0; };
  const place = () => {
    const k = Math.min(1, e.t / e.life);
    obj.position.copy(e.pos); obj.scale.setScalar(s0 + (s1 - s0) * k);
    if (o.aim && e.vel.lengthSq() > 1e-6) { obj.quaternion.setFromUnitVectors(FWD, dir.copy(e.vel).normalize()); if (e.spin) obj.quaternion.multiply(qSpin.setFromEuler(eul.set(e.rot[0], e.rot[1], e.rot[2]))); }
    else obj.rotation.set(e.rot[0], e.rot[1], e.rot[2]);
    mat.uniforms.uAlpha.value = (o.alpha ?? 1) * Math.min(1, o.fadeIn ? e.t / o.fadeIn : 1, (e.life - e.t) / Math.max(0.001, fade));
  };
  const tm = fx.timed(e.life, (k, dt) => {
    e.t += dt;
    if (!e.landed) {
      if (o.follow) o.follow(e, dt);
      else {
        e.vel.y -= (o.g || 0) * dt;
        if (o.drag) e.vel.multiplyScalar(Math.max(0, 1 - o.drag * dt));
        e.pos.addScaledVector(e.vel, dt);
      }
      if (e.spin) { e.rot[0] += e.spin[0] * dt; e.rot[1] += e.spin[1] * dt; e.rot[2] += e.spin[2] * dt; }
      if (o.ground != null && e.pos.y <= o.ground && e.vel.y <= 0) {
        e.pos.y = o.ground;
        if (o.bounce && Math.abs(e.vel.y) > 1.2) { e.vel.y *= -o.bounce; e.vel.x *= 0.7; e.vel.z *= 0.7; if (e.spin) e.spin = e.spin.map((s) => s * 0.6); o.onBounce?.(e); }
        else { e.landed = true; o.onLand?.(e); if (!o.rest) { tm.dur = 0; return; } e.life = Math.min(e.life, e.t + o.rest); tm.dur = Math.min(tm.dur, tm.t + o.rest); }
      }
      o.trail?.(e, dt);
    }
    place();
  }, end);
  place();
  e.timer = tm;
  return e;
}
