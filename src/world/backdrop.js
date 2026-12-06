// The world past where anyone walks. In the open country the land's own high ground stands past the far edges of a
// zone (north and west: the top of the screen, where nothing it hides is ever walked): snow peaks, bare peaks, mesas,
// smoking cones, low hills under trees, a city's roofs, sea stacks over the water, all going grey into the zone's
// mist as they go back. On the planes a sky of the void's own colours hangs behind everything, and islands and
// pillars drift far below. In the Hollow, pines go dark into the night past its edge, and each road ends at a gate.
// A look names its backdrop (`backdrop` in looks.js); planes have the void's.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { N, T, STEP } from './map.js';
import { SUNK } from './ground.js';
import { rng32, vnoise } from '../core/util.js';

const TAU = Math.PI * 2;
// (a thing h tall hides the ground behind it, away from the camera, for h / HIDE tiles along the diagonal)
const HIDE = (16.5 / Math.hypot(20, 20)) * Math.SQRT2;

// what each backdrop is made of: its rock (a few shades), snow and where it starts, the mist at its foot
const KINDS = {
  snowpeaks: { rock: [0x3e4450, 0x474d5a, 0x373c47, 0x50566a], snow: 0xc8d0dc, snowline: 0.5, rings: 'peak' },
  peaks: { rock: [0x4a4a46, 0x54524c, 0x42423e, 0x3e4436], snow: 0xc4c8d0, snowline: 0.82, rings: 'peak' },
  volcano: { rock: [0x2e2622, 0x3a2e28, 0x26201c, 0x443630], rings: 'peak', crater: true },
  mesas: { rock: [0xb4643c, 0xc8844c, 0x9c5232, 0xd8a472], rings: 'mesa' },
  hills: { rock: [0x3e4632, 0x46503a, 0x38402e, 0x4c4a3a], rings: 'hill', trees: 0x1c261c },
  sea: { rock: [0x3c4044, 0x484c50, 0x34383c], rings: 'stack' },
  skyline: { rock: [0x3a3c44, 0x44464c, 0x34363c], roof: 0x2a2629, glow: 0xffb860 },
};
const RINGS = {
  peak: [[0, 1], [0.28, 0.74], [0.55, 0.46], [0.8, 0.2]],
  mesa: [[0, 1.4], [0.18, 1.12], [0.26, 1.0], [0.95, 0.9], [1, 0.86]],
  hill: [[0, 1], [0.4, 0.82], [0.75, 0.52], [0.95, 0.22]],
  stack: [[0, 1], [0.5, 0.85], [0.9, 0.7]],
};

// ---- triangles, coloured, with how far each point is into the mist ----
class Heap {
  constructor() { this.p = []; this.c = []; this.m = []; }
  tri(a, b, c, col, ma, mb = ma, mc = ma) {
    this.p.push(...a, ...b, ...c);
    for (let k = 0; k < 3; k++) this.c.push(col.r, col.g, col.b);
    this.m.push(ma, mb, mc);
  }
  quad(a, b, c, d, col, ma, mb, mc, md) { this.tri(a, b, c, col, ma, mb, mc); this.tri(a, c, d, col, ma, mc, md); }
  mesh(mat) {
    if (!this.p.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('mist', new THREE.Float32BufferAttribute(this.m, 1));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.frustumCulled = false; m.matrixAutoUpdate = false;
    return m;
  }
}
// a faceted surface that goes into the mist (the colour as the screen shows it, as the fog's is)
function mistMat(mist, basic = false) {
  const m = basic ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
  const s = `vec3(${[16, 8, 0].map((b) => (((mist >> b) & 255) / 255).toFixed(4)).join(', ')})`;
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float mist;\nvarying float vMist;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMist = mist;');
    // (the sun's play across the facets held down, so a range reads as one far shape and not as cut paper)
    if (!basic) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse *= 0.5;\nreflectedLight.indirectDiffuse += diffuseColor.rgb * 0.22;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMist;').replace('#include <fog_fragment>', `#include <fog_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, ${s}, vMist);`);
  };
  m.customProgramCacheKey = () => 'mist' + mist + basic;
  return m;
}

const C = new THREE.Color(), col = (hex, k = 1) => C.set(hex).multiplyScalar(k);

// One landform: rings of points about a leaning spine, each smaller and broken by noise, closed by a point or a flat
// top (a mesa's, banded), coloured face by face: snow on what faces up above the snowline.
function landform(h, rnd, x, y, z, R, H, K, mist0) {
  const rings = RINGS[K.rings], n = K.rings === 'mesa' ? 9 : 7 + Math.floor(rnd() * 3);
  const lx = (rnd() - 0.5) * R * 0.7, lz = (rnd() - 0.5) * R * 0.7, a0 = rnd() * TAU;
  const ang = Array.from({ length: n }, (_, s) => a0 + (s / n) * TAU + (rnd() - 0.5) * (2.4 / n));
  const flat = K.rings === 'mesa';
  const P = rings.map(([hf, rf]) => ang.map((a) => {
    const rr = R * rf * (flat ? 0.88 + rnd() * 0.22 : 0.68 + rnd() * 0.6);
    const yy = y + H * hf * (hf && !flat ? 0.86 + rnd() * 0.26 : 1);
    return [x + lx * hf + Math.cos(a) * rr, yy, z + lz * hf + Math.sin(a) * rr];
  }));
  const mistAt = (p) => Math.min(0.94, mist0 + 0.42 * Math.pow(1 - Math.min(Math.max((p[1] - y) / H, 0), 1), 2.2));
  const face = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, up = Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
    const hf = ((a[1] + b[1] + c[1]) / 3 - y) / H;
    let hex = K.rock[Math.floor(rnd() * K.rock.length)], k = 0.92 + rnd() * 0.16;
    if (flat) hex = K.rock[Math.floor(hf * 7 + vnoise(x * 0.3, hf * 3, 5) * 2) % K.rock.length];
    if (K.snow && hf > K.snowline + (rnd() - 0.5) * 0.2 && up > 0.38) { hex = K.snow; k = 0.9 + up * 0.12; }
    h.tri(a, b, c, col(hex, k), mistAt(a), mistAt(b), mistAt(c));
  };
  for (let r = 0; r + 1 < P.length; r++) for (let s = 0; s < n; s++) {
    const a = P[r][s], b = P[r][(s + 1) % n], c = P[r + 1][(s + 1) % n], d = P[r + 1][s];
    face(a, b, c); face(a, c, d);
  }
  const L = P[P.length - 1];
  const top = flat ? [L.reduce((v, p) => v + p[0], 0) / n, L[0][1], L.reduce((v, p) => v + p[2], 0) / n]
    : [x + lx, y + H, z + lz];
  if (K.crater) top[1] = y + H * 0.72;                         // a cone's crater, sunk in its top
  for (let s = 0; s < n; s++) {
    if (flat) h.tri(L[s], L[(s + 1) % n], top, col(K.rock[3], 1.05), mistAt(L[s]), mistAt(L[(s + 1) % n]), mistAt(top));
    else face(L[s], L[(s + 1) % n], top);
  }
  return { top, ring: L };
}
// a pine as a dark spike of three cones
function pine(h, rnd, x, y, z, H, hex, mist) {
  for (let k = 0; k < 3; k++) {
    const y0 = y + H * (0.18 + k * 0.24), y1 = y0 + H * 0.42, r0 = H * (0.3 - k * 0.07);
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * TAU, b = ((s + 1) / 5) * TAU;
      h.tri([x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0], [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0], [x, y1, z], col(hex, 0.85 + rnd() * 0.3), mist);
    }
  }
}
// a house of the far city: a box with a pitched roof, or a tower with a spire; a lit window now and then
function building(h, glow, rnd, x, y, z, K, mist, tall) {
  const w = tall ? 1.6 + rnd() : 2 + rnd() * 2.5, d = tall ? w : 2 + rnd() * 2, H = tall ? 7 + rnd() * 6 : 2.4 + rnd() * 3.2;
  const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + H;
  const wall = col(K.rock[Math.floor(rnd() * K.rock.length)]).clone(), m = mist;
  h.quad([x1, y, z0], [x1, y, z1], [x1, y1, z1], [x1, y1, z0], wall, m, m, m, m);
  h.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], wall, m, m, m, m);
  h.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], wall, m, m, m, m);
  h.quad([x0, y, z0], [x1, y, z0], [x1, y1, z0], [x0, y1, z0], wall, m, m, m, m);
  const roof = col(K.roof, 0.9 + rnd() * 0.2).clone();
  if (tall) {                                                    // a spire
    const t = [x, y1 + w * (1.6 + rnd() * 1.4), z];
    h.tri([x0, y1, z0], [x1, y1, z0], t, roof, m); h.tri([x1, y1, z0], [x1, y1, z1], t, roof, m);
    h.tri([x1, y1, z1], [x0, y1, z1], t, roof, m); h.tri([x0, y1, z1], [x0, y1, z0], t, roof, m);
  } else if (rnd() < 0.5) {                                      // a ridge along x
    const ry = y1 + d * 0.45;
    h.quad([x0, y1, z0], [x1, y1, z0], [x1, ry, z], [x0, ry, z], roof, m, m, m, m);
    h.quad([x0, y1, z1], [x1, y1, z1], [x1, ry, z], [x0, ry, z], roof, m, m, m, m);
    h.tri([x0, y1, z0], [x0, y1, z1], [x0, ry, z], wall, m); h.tri([x1, y1, z0], [x1, y1, z1], [x1, ry, z], wall, m);
  } else {                                                       // along z
    const ry = y1 + w * 0.45;
    h.quad([x0, y1, z0], [x0, y1, z1], [x, ry, z1], [x, ry, z0], roof, m, m, m, m);
    h.quad([x1, y1, z0], [x1, y1, z1], [x, ry, z1], [x, ry, z0], roof, m, m, m, m);
    h.tri([x0, y1, z0], [x1, y1, z0], [x, ry, z0], wall, m); h.tri([x0, y1, z1], [x1, y1, z1], [x, ry, z1], wall, m);
  }
  // windows, on the two faces the camera sees
  const lit = col(K.glow).clone();
  for (let k = 0; k < (tall ? 3 : 2); k++) {
    if (rnd() > 0.35) continue;
    const wy = y + 0.8 + rnd() * (H - 1.4), s = 0.16;
    if (rnd() < 0.5) { const wz = z0 + 0.4 + rnd() * (d - 0.8); glow.quad([x1 + 0.03, wy, wz - s], [x1 + 0.03, wy, wz + s], [x1 + 0.03, wy + s * 2, wz + s], [x1 + 0.03, wy + s * 2, wz - s], lit, m * 0.6, m * 0.6, m * 0.6, m * 0.6); }
    else { const wx = x0 + 0.4 + rnd() * (w - 0.8); glow.quad([wx - s, wy, z1 + 0.03], [wx + s, wy, z1 + 0.03], [wx + s, wy + s * 2, z1 + 0.03], [wx - s, wy + s * 2, z1 + 0.03], lit, m * 0.6, m * 0.6, m * 0.6, m * 0.6); }
  }
}

// ---- the kit's own pieces (assets/props/kit), loaded here with their colours and unlit glow ----
const kits = new Map(), kitMaps = new Map();
// (every kit file carries its own copy of the pictures it shares with the rest, under the picture's name: one of each)
const oneMap = (t) => { if (!t?.name) return t; const k = kitMaps.get(t.name); if (k && k !== t) { t.dispose(); t.image?.close?.(); return k; } kitMaps.set(t.name, t); return t; };
function loadPiece(key) {
  if (!kits.has(key)) kits.set(key, new GLTFLoader().loadAsync(`assets/props/kit/${key}.glb`).then((gltf) => {
    const parts = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
      g.userData.keep = true;
      const src = o.material, glow = /glow/.test(src.name || ''), map = oneMap(src.map);
      const m = glow ? new THREE.MeshBasicMaterial({ map, color: src.color, fog: false })
        : new THREE.MeshLambertMaterial({ map, color: src.color, vertexColors: !!g.attributes.color });
      parts.push({ g, m });
    });
    return parts;
  }).catch(() => null));
  return kits.get(key);
}
function piece(land, key, x, y, z, { rot = 0, s = 1, sy = s } = {}) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z); grp.rotation.y = rot; grp.scale.set(s, sy, s);
  land.add(grp);
  loadPiece(key).then((parts) => { if (parts) for (const p of parts) { const m = new THREE.Mesh(p.g, p.m); m.frustumCulled = false; grp.add(m); } });
  return grp;
}

// ---- the void's sky: two layers of cloud in its colours, and stars, drawn behind everything and drifting as the
// camera moves ----
const SKY_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.99999, 1.0); }`;
const SKY_FRAG = /* glsl */`
uniform sampler2D uNoise;
uniform vec3 uBase, uA, uB;
uniform vec2 uPan;
uniform float uTime, uAspect;
varying vec2 vUv;
float fbm(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * texture2D(uNoise, p).r; p = p * 2.03 + 0.171; a *= 0.5; } return v; }
void main() {
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  vec2 p1 = q * 0.55 + uPan * 0.004, p2 = q * 0.9 + uPan * 0.011 + 5.3;
  float n1 = fbm(p1 * 0.6 + uTime * 0.0015), n2 = fbm(p2 * 0.7 - n1 * 0.5 - uTime * 0.002), lane = fbm(p1 * 1.6 + 7.0);
  vec3 c = uBase;
  c = mix(c, uA, smoothstep(0.42, 0.82, n1) * 0.7);
  c = mix(c, uB, smoothstep(0.5, 0.86, n2) * 0.55);
  c *= 0.62 + 0.62 * smoothstep(0.28, 0.72, lane);
  vec2 sp = (q + uPan * 0.002) * 140.0, cell = floor(sp);
  float h = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
  float st = step(0.982, h) * smoothstep(0.32, 0.0, length(fract(sp) - 0.5 - (vec2(h, fract(h * 13.7)) - 0.5) * 0.4)) * (0.55 + 0.45 * sin(uTime * 1.3 + h * 60.0));
  c += vec3(0.75, 0.8, 0.95) * st;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

// ---- where a backdrop may stand: past a far edge (north or west), or in the void with nothing walked behind it ----
export function buildBackdrop(r) {
  const w = r.world, look = w.look || {}, land = r.land;
  const hollow = !w.zone || w.zone.id === 'hollow';
  const kind = hollow ? 'pines' : look.plane ? 'void' : look.dark ? null : look.backdrop;
  const anim = [];
  let sky = null;
  if (hollow) hollowEdge(r, w, land);
  if (!kind) return null;
  const rnd = rng32((w.seed || 7) * 31 + 5), mist = look.fog ? look.fog[0] : look.sky ?? 0x07060a;
  const I = (x, z) => z * N + x, inMap = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
  const drawn = (x, z) => inMap(x, z) && w.type[I(x, z)] !== T.VOID;
  // the height of the ground at a point, or of the nearest drawn ground on the line toward the camera
  const groundAt = (x, z) => {
    for (let k = 0; k < 40; k++) { const X = Math.round(x + k), Z = Math.round(z + k); if (drawn(X, Z)) return w.h[I(X, Z)] * STEP; if (X >= N || Z >= N) break; }
    return 0;
  };

  if (kind === 'void') {
    // the sky
    const fog = new THREE.Color(mist), glow = new THREE.Color(look.glow ?? 0x8070c0), rim = new THREE.Color(look.light?.rim?.[0] ?? 0x8090c0);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uNoise: r.shared.uNoise, uTime: r.shared.uTime, uPan: { value: new THREE.Vector2() }, uAspect: { value: 1 },
        uBase: { value: fog.clone().multiplyScalar(0.9) }, uA: { value: glow.clone().multiplyScalar(0.16).add(fog) }, uB: { value: rim.clone().multiplyScalar(0.12).add(fog.clone().multiplyScalar(0.8)) } },
      vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, depthWrite: false, depthTest: false, fog: false,
    });
    sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    sky.frustumCulled = false; sky.renderOrder = -1000;
    land.add(sky);
    if (r.ground.skirt) r.ground.skirt.visible = false;           // (the plain dark under the ground would hide it)
    // islands and pillars far below, drifting: in the void, clear of the ground's own edge, the lowest well under it
    let lo = Infinity;
    for (let i = 0; i < N * N; i++) if (w.type[i] !== T.VOID) lo = Math.min(lo, w.h[i] * STEP);
    if (!isFinite(lo)) lo = 0;
    const b = w.bounds || { x0: 0, z0: 0, x1: N - 1, z1: N - 1 }, placed = [];
    for (let k = 0; k < 400 && placed.length < 34; k++) {
      const x = b.x0 - 30 + rnd() * (b.x1 - b.x0 + 60), z = b.z0 - 30 + rnd() * (b.z1 - b.z0 + 60);
      let clear = true;
      for (let dz = -3; dz <= 3 && clear; dz++) for (let dx = -3; dx <= 3; dx++) if (drawn(Math.round(x + dx), Math.round(z + dz))) { clear = false; break; }
      if (!clear || placed.some((p) => Math.hypot(p[0] - x, p[1] - z) < 9)) continue;
      placed.push([x, z]);
      const isle = rnd() < 0.62, depth = 5 + rnd() * 22;
      const key = isle ? ['plane_island_a', 'plane_island_b', 'plane_island_c'][Math.floor(rnd() * 3)] : 'plane_pillar_floating';
      const s = isle ? 1.6 + rnd() * 2.6 : 1.2 + rnd() * 1.6, y = lo - depth;
      const g = piece(land, key, x, y, z, { rot: rnd() * TAU, s });
      anim.push({ g, y, ph: rnd() * TAU, sp: 0.15 + rnd() * 0.2, spin: (rnd() - 0.5) * 0.02 });
    }
  } else {
    const K = KINDS[kind] || KINDS.peaks, h = new Heap(), glow = new Heap(), h2 = new Heap();
    const ways = (w.exits || []).map((e) => e.tiles?.[0] || e.spawn).filter(Boolean);   // (clear of the ways out: what lies beyond them shows)
    const b = w.bounds || { x0: 0, z0: 0, x1: N - 1, z1: N - 1 };
    // two rows past each far edge, standing out of the haze the land beyond goes into (world/gen.js outland, faded by
    // ground.js): a ridge, and a taller one behind going into the mist (a city's roofs nearer: its streets run on)
    const rows = kind === 'skyline' ? [[3, 9, 0.12], [9, 16, 0.3], [16, 24, 0.5]] : kind === 'hills' ? [[9, 16, 0.3], [16, 28, 0.45]]
      : kind === 'sea' ? [[8, 16, 0.22], [16, 26, 0.38]] : [[10, 18, 0.34], [18, 34, 0.5]];
    const spot = (edge, t, d) => (edge === 'n' ? [t, b.z0 - d] : [b.x0 - d, t]);
    for (const edge of ['n', 'w']) {
      const t0 = (edge === 'n' ? b.x0 : b.z0) - 34, t1 = (edge === 'n' ? b.x1 : b.z1) + 6;
      for (const [d0, d1, m0] of rows) {
        const far = d0 > (kind === 'skyline' || kind === 'sea' ? 8 : 10);
        for (let t = t0; t < t1;) {
          const d = d0 + rnd() * (d1 - d0), [x, z] = spot(edge, t, d);
          if (x < -60 || z < -60) { t += 4; continue; }
          const y = groundAt(x, z) - (kind === 'sea' ? 0.3 : 1.2);
          const mst = m0 + (d - d0) / (d1 - d0) * 0.12;
          if (kind === 'skyline') {
            building(h, glow, rnd, x, y, z, K, mst, rnd() < (far ? 0.18 : 0.08));
            t += 2.6 + rnd() * 2.4;
            continue;
          }
          let H, R;
          if (kind === 'hills') { H = (far ? 5 : 3) + rnd() * (far ? 5 : 3); R = H * (1.6 + rnd() * 0.8); }
          else if (kind === 'mesas') { H = (far ? 7 : 4) + rnd() * (far ? 8 : 4); R = H * (0.7 + rnd() * 0.6); }
          else if (kind === 'sea') { H = (far ? 5 : 3) + rnd() * 5; R = 0.9 + rnd() * 1.4; if (rnd() < 0.35) { t += 5; continue; } }
          else { H = (far ? 11 : 6) + rnd() * (far ? 12 : 6); R = H * (0.55 + rnd() * 0.3); }
          if (d < R * 0.75 + 2) { t += 2; continue; }               // (its foot clear of the walk)
          if (kind !== 'sea' && ways.some((p) => Math.hypot(p.x - x, p.z - z) < R + 12)) { t += 3; continue; }
          const L = landform(h, rnd, x, y, z, R, H, K, mst);
          if (K.crater && far && rnd() < 0.5) {                     // the fire in a cone's crater
            for (let s = 0; s < L.ring.length; s++) glow.tri(L.ring[s], L.ring[(s + 1) % L.ring.length], L.top, col(0xff6a28, 0.9 + rnd() * 0.2), 0.05);
          }
          if (K.trees && !far) for (let k = 0; k < 6; k++) {
            const a = rnd() * TAU, rr = R * (0.2 + rnd() * 0.55), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr;
            pine(h, rnd, px, y + H * (1 - Math.pow(rr / R, 1.6)) * 0.85, pz, 1.6 + rnd() * 1.6, K.trees, mst);
          }
          t += (kind === 'hills' ? R * 1.1 : R * (0.9 + rnd() * 0.6));
        }
      }
    }
    // the land just past the far edges (world/gen.js outland) dressed as it goes into the haze: dark pines where the
    // look grows them, broken rock where it does not, each as misted as the ground under it (ground.js fade)
    if (kind !== 'skyline' && kind !== 'sea') {
      const pines = (look.trees || []).some(([k]) => /pine|oak/.test(k)) && (look.dens ?? 0) >= 0.2, fade = r.ground.fade, surf = r.ground.surf;
      const tint = /snow/.test(String(look.trees?.[0]?.[0])) ? 0x34404a : 0x223024;
      for (let k = 0; k < 9000; k++) {
        const north = rnd() < 0.5, out = 1.5 + rnd() * 14, along = (north ? b.x0 - 14 : b.z0 - 14) + rnd() * ((north ? b.x1 - b.x0 : b.z1 - b.z0) + 18);
        const x = north ? along : b.x0 - out, z = north ? b.z0 - out : along, X = Math.round(x), Z = Math.round(z);
        if (!drawn(X, Z) || w.type[I(X, Z)] === T.ROAD || w.type[I(X, Z)] === T.WATER || rnd() > (pines ? 0.22 : 0.1)) continue;
        if (ways.some((p) => Math.abs(p.x - x) + Math.abs(p.z - z) < 14)) continue;
        const f = fade(x, z);
        if (f < 0.08) continue;
        const m0 = Math.min(0.95, 0.22 + (1 - f) * 0.9), y = surf(x, z) - 0.08;
        if (pines) pine(h2, rnd, x, y, z, 2.2 + rnd() * 2.6, tint, m0);
        else landform(h2, rnd, x, y, z, 0.5 + rnd() * 0.7, 0.9 + rnd() * 1.8, { ...K, snowline: 0.6, rings: 'peak', crater: false }, m0);
      }
    }
    const solid = h.mesh(mistMat(mist)), lit = glow.mesh(mistMat(mist, true)), near = h2.mesh(mistMat(mist));
    if (near) land.add(near);
    if (solid) land.add(solid);
    if (lit) land.add(lit);
    // the sea runs out under the void to the end of sight
    if (kind === 'sea') {
      let sea = Infinity;
      for (let i = 0; i < N * N; i++) if (w.type[i] === T.WATER) sea = Math.min(sea, w.h[i] * STEP);
      if (isFinite(sea)) {
        const wc = look.water || [0.07, 0.15, 0.2];
        const m = new THREE.Mesh(new THREE.PlaneGeometry(N * 3, N * 3), new THREE.MeshLambertMaterial({ color: new THREE.Color(wc[0], wc[1], wc[2]).multiplyScalar(1.4) }));
        m.rotation.x = -Math.PI / 2; m.position.set(N / 2, sea - SUNK - 0.02, N / 2);
        land.add(m);
      }
    }
  }
  return {
    tick(dt) {
      const t = r.shared.uTime.value;
      for (const a of anim) { a.g.position.y = a.y + Math.sin(t * a.sp + a.ph) * 0.5; a.g.rotation.y += a.spin * dt; }
    },
    // before each frame: the sky's drift with the camera
    frame() {
      if (!sky) return;
      const u = sky.material.uniforms;
      u.uPan.value.set(r.target.x - r.target.z, r.target.x + r.target.z);
      const c = r.cam;
      u.uAspect.value = (c.right - c.left) / (c.top - c.bottom || 1);
    },
  };
}

// ---- the Hollow's edge: past it the pines go on, dark against the night, as the ground fades; and a gate where each
// road leaves ----
function hollowEdge(r, w, land) {
  const fade = r.ground.fade, rnd = rng32(9091), h = new Heap(), sky = w.look?.sky ?? 0x07060a;
  // only past the far edges (the near ones would stand between the camera and the walk)
  const gates = (w.gates || []).filter((g) => g.far);
  for (let k = 0; k < 2600; k++) {
    const along = -30 + rnd() * (N + 30), out = 2.5 + rnd() * 21, north = rnd() < 0.5;
    const x = north ? along : -out, z = north ? -out : along;
    if (gates.some((g) => Math.abs(g.x - x) + Math.abs(g.z - z) < 9)) continue;   // (the gate stands clear against the dark)
    const f = fade(x, z);
    if (f < 0.06) continue;
    const mist = Math.min(0.97, (1 - f) * 1.05 + 0.12);
    pine(h, rnd, x, -0.05, z, (1.8 + rnd() * 2.2) * (0.7 + 0.5 * Math.min(1, out / 10)), 0x2a3a2c, mist);
  }
  const m = h.mesh(mistMat(sky));
  if (m) land.add(m);
  for (const g of w.gates || []) {
    // the far roads end under a gate; the near ones by a pair of cairns and a milestone (a gate there would stand
    // over the road where the party walks)
    if (g.far) piece(land, g.side === 'n' ? 'mtn_pass_gate' : 'travel_zone_gate', g.x, w.y(Math.round(g.x), Math.round(g.z)), g.z, { rot: g.rot, s: 1.3 });
    else {
      for (const [px, pz] of g.posts) piece(land, 'mtn_cairn', px, w.y(px, pz), pz, { rot: rnd() * TAU, s: 1.5 });
      piece(land, 'travel_milestone', g.stone[0], w.y(g.stone[0], g.stone[1]), g.stone[1], { rot: g.rot, s: 1.6 });
    }
  }
}
