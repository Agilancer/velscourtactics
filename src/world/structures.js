// What stands in a zone, drawn: its walls, its furniture (world/gen.js `kit`), its lights, its fire underfoot, the
// ways out and the waystone. The furniture is the prop kit (assets/props/kit, by its catalog.json) where the kit has
// the thing, and a plain shape built here where it has not.
//
// Walls are cut away for the camera, which only ever looks north-west: a wall with floor close behind it is drawn
// low, so nobody is lost behind it; a wall with nothing behind stands its full height. Only the faces the camera can
// see are built (a wall's top, its south face and its east face).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vnoise } from '../core/util.js';
import { label } from '../gfx/models.js';
import { T, STEP } from './map.js';
import { zoneOf } from './zones.js';

const RISE = 16.5 / 20, N = 256;

// ---- the prop kit ----
let catalog = null;
const kitCache = new Map();
function loadCatalog() {
  return (catalog ||= fetch('assets/props/kit/catalog.json').then((r) => (r.ok ? r.json() : [])).then((list) => new Map(list.map((e) => [e.key, e]))).catch(() => new Map()));
}
function loadKit(key) {
  if (!kitCache.has(key)) kitCache.set(key, new GLTFLoader().loadAsync(`assets/props/kit/${key}.glb`).then((gltf) => {
    const parts = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => { if (o.isMesh) parts.push(o); });
    const geos = parts.map((o) => { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k); return g; });
    const col = geos.every((g) => g.attributes.color);
    if (!col) for (const g of geos) g.deleteAttribute('color');
    const geo = geos.length > 1 ? mergeGeometries(geos, true) : geos[0];
    if (!geo.groups.length) geo.addGroup(0, (geo.index || geo.attributes.position).count, 0);
    geo.computeBoundingBox(); geo.computeBoundingSphere(); geo.userData.keep = true;
    const mats = parts.map((o) => {
      const glow = /glow/.test(o.material.name || '');
      const m = glow ? new THREE.MeshBasicMaterial({ map: o.material.map, name: o.material.name, fog: false }) : new THREE.MeshLambertMaterial({ map: o.material.map, name: o.material.name, vertexColors: col });
      m.userData.keep = true; m.userData.glow = glow;
      return m;
    });
    return { geo, mats, size: geo.boundingBox.getSize(new THREE.Vector3()) };
  }).catch(() => null));
  return kitCache.get(key);
}

// Which of the kit's models a thing is, by the zone's look: [key, { h: its own height (to scale to p.h), s: scale,
// y: lift, rot: turn }]. A function of the piece and the zone; null to build the plain shape.
const FAMILY = (w) => {
  const b = w.zone.biome, k = w.zone.kind;
  if (/ice|winter|alpine|peak|cold/.test(b)) return 'ice';
  if (/dunes|salt|sandcrypt|warren/.test(b)) return 'sand';
  if (k === 'fortress' || /forge|caldera|volcanic|ashen|blasted/.test(b)) return 'fire';
  if (k === 'plane' || w.look.plane) return 'plane';
  return 'stone';
};
const alt = (p, list) => list[(Math.abs(Math.round(p.x) * 7 + Math.round(p.z) * 13)) % list.length];
const KIT = {
  pillar: (p, w, f) => (p.broken ? [f === 'sand' ? 'desert_column_broken' : 'crypt_pillar_broken', { h: 0 }] : f === 'fire' ? [p.big ? 'fort_pillar_colossal' : 'fort_pillar_square', { fit: 1 }] : f === 'sand' ? ['desert_column_standing', { fit: 1 }] : f === 'plane' && w.zone.kind === 'plane' ? ['plane_thorn_pillar', { fit: 1 }] : [p.slim ? 'crypt_pillar_square' : 'crypt_pillar_round', { fit: 1 }]),
  obelisk: (p, w, f) => (f === 'sand' ? ['desert_obelisk', { fit: 1 }] : f === 'ice' ? ['mtn_cairn', {}] : ['travel_milestone', { s: 1.5 }]),
  statue: (p, w, f) => [f === 'sand' ? 'desert_statue_feet' : w.zone.kind === 'city' ? 'city_statue_plinth' : 'fort_statue_warrior', { max: 2.6 }],
  brazier: (p) => [p.big ? 'fort_brazier_great' : 'keep_brazier', { max: p.big ? 1.6 : 1.2 }],
  torch: () => ['crypt_candle_stand', { max: 1.5 }],
  lamp: () => ['city_lamp', { max: 2.8 }],
  crystal: (p, w, f) => [alt(p, f === 'ice' ? ['cave_crystal_ice_a', 'cave_crystal_ice_b'] : f === 'sand' ? ['cave_crystal_amber_a', 'cave_crystal_amber_b'] : w.zone.kind === 'plane' ? ['plane_void_crystal', 'cave_crystal_amethyst_b'] : ['cave_crystal_amethyst_a', 'cave_crystal_amethyst_b']), { s: p.big ? 1.6 : 1.2, spin: 1 }],
  shroom: (p) => [p.small ? 'cave_mushroom_s' : alt(p, ['cave_mushroom_m', 'cave_mushroom_l', 'cave_mushroom_m']), { spin: 1, s: p.big ? 1.3 : 1 }],
  stalagmite: (p) => [alt(p, ['cave_stalagmite_a', 'cave_stalagmite_b', 'cave_stalagmite_c']), { spin: 1, fit: 0.9 }],
  rubble: (p) => [alt(p, ['crypt_rubble_a', 'crypt_rubble_b']), { spin: 1 }],
  bones: () => ['crypt_bone_pile', { spin: 1 }],
  tent: (p, w, f) => (f === 'sand' ? ['desert_tent', {}] : null),
  crate: () => ['city_crates', { max: 1.1 }], barrel: () => ['city_barrels', { max: 1.1 }],
  rack: () => ['keep_weapon_rack', { max: 1.6 }],
  sarcophagus: (p) => [alt(p, ['crypt_sarcophagus_a', 'crypt_sarcophagus_a', 'crypt_sarcophagus_open']), {}],
  sarcophagus_great: () => ['crypt_sarcophagus_b', { s: 1.35 }],
  altar: () => ['crypt_altar', {}], throne: () => ['keep_throne_dais', {}], table: () => ['keep_long_table', { s: 0.6 }],
  banner: (p, w) => [w.zone.tag === 'v' ? 'keep_banner_red' : w.zone.tag === 't' ? 'keep_banner_pale' : 'keep_banner_plain', { rot: -Math.PI / 2 }],
  forge: () => ['fort_forge', { max: 2.4 }], anvil: () => ['fort_anvil', {}],
  well: (p, w, f) => [f === 'sand' ? 'desert_well' : 'keep_well', {}], fountain: () => ['city_fountain', {}], stall: () => ['city_stall', {}],
  warp: () => ['plane_shard_ring', { s: 0.6 }],
  signpost: () => ['travel_signpost_a', {}], exit_road: (p) => [alt(p, ['travel_signpost_b', 'travel_signpost_c', 'travel_signpost_a']), {}],
  exit_cave: () => ['travel_cave_mouth', { own: 1 }], exit_stair: () => ['travel_stair_portal', { own: 1 }], exit_gate: () => ['travel_zone_gate', { own: 1, s: 0.9 }], exit_portal: () => ['plane_portal_arch', { own: 1 }],
  waystone: () => ['travel_waystone', { own: 1, s: 1.1 }],
};

// ---- the plain shapes, for what the kit has not got ----
const box = (w, h, d, x, y, z, col) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), col);
const cyl = (r0, r1, h, x, y, z, col, seg = 8) => paint(new THREE.CylinderGeometry(r0, r1, h, seg).translate(x, y + h / 2, z), col);
const cone = (r, h, x, y, z, col, seg = 6) => paint(new THREE.ConeGeometry(r, h, seg).translate(x, y + h / 2, z), col);
function paint(g, hex) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = 0.8 + 0.2 * Math.min(1, g.attributes.position.getY(i) / 1.2); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g.index ? g.toNonIndexed() : g;
}
const STONE = 0x8a8680, WOOD = 0x6a4a30, IRON = 0x3a3a40, CLOTH = 0x8a7a60;
const SHAPES = {
  pillar: () => [[box(0.8, 0.25, 0.8, 0, 0, 0, STONE), cyl(0.28, 0.32, 2.3, 0, 0.25, 0, STONE, 10), box(0.75, 0.25, 0.75, 0, 2.55, 0, STONE)], []],
  obelisk: () => [[box(0.7, 0.2, 0.7, 0, 0, 0, STONE), cyl(0.12, 0.3, 2.2, 0, 0.2, 0, STONE, 4)], []],
  statue: () => [[box(0.8, 0.5, 0.8, 0, 0, 0, STONE), cyl(0.18, 0.3, 1.2, 0, 0.5, 0, 0x9a968c, 7), cone(0.26, 0.5, 0, 1.6, 0, 0x9a968c, 7)], []],
  brazier: () => [[cyl(0.08, 0.2, 0.7, 0, 0, 0, IRON, 6), cyl(0.34, 0.16, 0.25, 0, 0.7, 0, IRON, 8)], [cone(0.22, 0.5, 0, 0.9, 0, 0xffb040, 6)]],
  torch: () => [[cyl(0.05, 0.07, 1.4, 0, 0, 0, WOOD, 5)], [cone(0.12, 0.3, 0, 1.4, 0, 0xffb040, 5)]],
  lamp: () => [[cyl(0.06, 0.1, 2.2, 0, 0, 0, IRON, 6), box(0.3, 0.06, 0.3, 0, 2.5, 0, IRON)], [box(0.22, 0.3, 0.22, 0, 2.2, 0, 0xffd080)]],
  campfire: () => [[cyl(0.5, 0.55, 0.12, 0, 0, 0, 0x4a4640, 9), box(0.7, 0.12, 0.14, 0, 0.1, 0, WOOD), box(0.14, 0.12, 0.7, 0, 0.14, 0, WOOD)], [cone(0.26, 0.7, 0, 0.18, 0, 0xffa030, 6), cone(0.14, 0.45, 0.1, 0.2, 0.08, 0xffe080, 5)]],
  crystal: () => [[], [cone(0.2, 1.3, 0, 0, 0, 0xffffff, 5), cone(0.14, 0.8, 0.25, 0, 0.1, 0xffffff, 5), cone(0.12, 0.6, -0.2, 0, -0.15, 0xffffff, 5)]],
  shroom: () => [[cyl(0.08, 0.12, 0.7, 0, 0, 0, 0xc8c0a8, 6)], [cyl(0.05, 0.45, 0.25, 0, 0.65, 0, 0xffffff, 9)]],
  stalagmite: () => [[cone(0.42, 1.6, 0, 0, 0, 0x7a746c, 6), cone(0.22, 0.8, 0.3, 0, 0.15, 0x6a655e, 5)], []],
  rubble: () => [[box(0.5, 0.25, 0.4, 0.1, 0, 0, STONE), box(0.3, 0.2, 0.3, -0.25, 0, 0.2, 0x76726c), box(0.22, 0.14, 0.26, 0.2, 0, -0.3, 0x6a665f)], []],
  bones: () => [[box(0.5, 0.06, 0.08, 0, 0, 0, 0xd8d0b8), box(0.08, 0.06, 0.45, 0.1, 0.02, 0.1, 0xd8d0b8), cyl(0.12, 0.12, 0.14, -0.2, 0, -0.15, 0xe0d8c0, 6)], []],
  tent: () => [[paint(new THREE.CylinderGeometry(0.02, 1.25, 1.5, 4, 1).rotateY(Math.PI / 4).scale(1, 1, 1.25).translate(0, 0.75, 0), CLOTH), box(0.4, 0.9, 0.02, 0, 0, 0.98, 0x2a2420)], []],
  crate: () => [[box(0.7, 0.6, 0.7, 0, 0, 0, WOOD), box(0.45, 0.4, 0.45, 0.1, 0.6, 0.05, 0x7a5a3a)], []],
  barrel: () => [[cyl(0.3, 0.3, 0.8, 0, 0, 0, WOOD, 10), cyl(0.32, 0.32, 0.06, 0, 0.2, 0, IRON, 10), cyl(0.32, 0.32, 0.06, 0, 0.6, 0, IRON, 10)], []],
  rack: () => [[box(0.9, 0.08, 0.2, 0, 0, 0, WOOD), box(0.06, 1.3, 0.06, -0.4, 0, 0, WOOD), box(0.06, 1.3, 0.06, 0.4, 0, 0, WOOD), box(0.9, 0.06, 0.06, 0, 1.1, 0, WOOD), box(0.04, 1.5, 0.04, -0.15, 0.1, 0.05, 0x9a9aa0), box(0.04, 1.4, 0.04, 0.15, 0.1, 0.05, 0x9a9aa0)], []],
  sarcophagus: () => [[box(0.8, 0.55, 1.8, 0, 0, 0, STONE), box(0.9, 0.16, 1.9, 0, 0.55, 0, 0x9a968c)], []],
  sarcophagus_great: () => [[box(2.2, 0.3, 1.4, 0, 0, 0, 0x76726c), box(1.8, 0.7, 1.0, 0, 0.3, 0, STONE), box(1.9, 0.2, 1.1, 0, 1.0, 0, 0x9a968c)], []],
  altar: () => [[box(1.2, 0.2, 0.9, 0, 0, 0, 0x76726c), box(0.9, 0.7, 0.6, 0, 0.2, 0, STONE), box(1.1, 0.12, 0.8, 0, 0.9, 0, 0x9a968c)], [cone(0.05, 0.2, -0.35, 1.02, 0, 0xffd080, 4), cone(0.05, 0.2, 0.35, 1.02, 0, 0xffd080, 4)]],
  throne: () => [[box(1.4, 0.25, 1.2, 0, 0, 0, 0x76726c), box(0.9, 0.5, 0.8, 0, 0.25, 0.05, STONE), box(0.9, 2.0, 0.2, 0, 0.25, -0.3, STONE), box(0.2, 0.9, 0.8, -0.45, 0.25, 0.05, 0x9a968c), box(0.2, 0.9, 0.8, 0.45, 0.25, 0.05, 0x9a968c)], []],
  banner: () => [[cyl(0.04, 0.04, 3, 0, 0, 0, WOOD, 5), box(0.03, 1.6, 0.7, 0.04, 1.2, 0.38, 0x7a7a88)], []],
  curtain: () => [[box(0.12, 3.2, 1.0, 0, 0, 0, 0x7a1c22), box(0.2, 0.14, 1.2, 0, 3.2, 0, WOOD)], []],
  bench: () => [[box(0.9, 0.08, 0.34, 0, 0.36, 0, WOOD), box(0.08, 0.36, 0.3, -0.36, 0, 0, WOOD), box(0.08, 0.36, 0.3, 0.36, 0, 0, WOOD)], []],
  table: () => [[box(0.9, 0.08, 0.9, 0, 0.7, 0, WOOD), box(0.1, 0.7, 0.1, -0.35, 0, -0.35, WOOD), box(0.1, 0.7, 0.1, 0.35, 0, 0.35, WOOD), box(0.1, 0.7, 0.1, -0.35, 0, 0.35, WOOD), box(0.1, 0.7, 0.1, 0.35, 0, -0.35, WOOD)], []],
  shelf: () => [[box(0.36, 1.9, 0.96, 0, 0, 0, 0x4a3424), box(0.4, 0.05, 1.0, 0, 0.6, 0, WOOD), box(0.4, 0.05, 1.0, 0, 1.2, 0, WOOD), box(0.3, 0.4, 0.8, 0.03, 0.66, 0, 0x6a2a2a), box(0.3, 0.36, 0.7, 0.03, 1.26, 0.05, 0x2a4a5a)], []],
  forge: () => [[box(1.6, 1.0, 1.0, 0, 0, 0, 0x5a5650), box(0.7, 1.4, 0.7, 0, 1.0, -0.1, 0x4a4640)], [box(0.9, 0.4, 0.06, 0, 0.3, 0.5, 0xff7020)]],
  anvil: () => [[box(0.4, 0.4, 0.3, 0, 0, 0, WOOD), box(0.7, 0.2, 0.26, 0, 0.4, 0, IRON)], []],
  post: () => [[cyl(0.08, 0.1, 1.0, 0, 0, 0, WOOD, 6)], []],
  well: () => [[cyl(0.5, 0.55, 0.6, 0, 0, 0, STONE, 10), box(0.08, 1.4, 0.08, -0.45, 0, 0, WOOD), box(0.08, 1.4, 0.08, 0.45, 0, 0, WOOD), box(1.1, 0.1, 0.5, 0, 1.4, 0, WOOD)], []],
  fountain: () => [[cyl(1.4, 1.5, 0.4, 0, 0, 0, STONE, 12), cyl(0.3, 0.4, 1.4, 0, 0.4, 0, 0x9a968c, 8), cyl(0.7, 0.3, 0.2, 0, 1.6, 0, 0x9a968c, 10)], []],
  stall: () => [[box(1.9, 0.8, 0.8, 0, 0, 0, WOOD), box(0.08, 2, 0.08, -0.9, 0, 0.35, WOOD), box(0.08, 2, 0.08, 0.9, 0, 0.35, WOOD), box(2.1, 0.08, 1.2, 0, 2.0, 0, CLOTH)], []],
  door: (p) => [[box(0.24, p.big ? 2.0 : 1.5, 0.3, -(p.big ? 1.62 : 0.62), 0, 0, STONE), box(0.24, p.big ? 2.0 : 1.5, 0.3, p.big ? 1.62 : 0.62, 0, 0, STONE), ...(p.shut ? [box(1.5, 2.6, 0.16, -0.76, 0, 0, WOOD), box(1.5, 2.6, 0.16, 0.76, 0, 0, 0x5a3e28)] : [])], []],
  portcullis: () => [[box(0.3, 2.6, 0.5, -1.7, 0, 0, STONE), box(0.3, 2.6, 0.5, 1.7, 0, 0, STONE)], []],
  warp: () => [[cyl(0.5, 0.56, 0.08, 0, 0, 0, STONE, 12)], [cyl(0.4, 0.4, 0.03, 0, 0.08, 0, 0xffffff, 12)]],
  signpost: () => [[cyl(0.05, 0.07, 1.6, 0, 0, 0, WOOD, 5), box(0.7, 0.2, 0.05, 0.25, 1.25, 0, WOOD)], []],
  exit_cave: () => [[box(0.9, 2.6, 1, -1.5, 0, 0, 0x5a5650), box(0.9, 2.6, 1, 1.5, 0, 0, 0x5a5650), box(3.9, 0.9, 1, 0, 2.6, 0, 0x4a4640)], []],
  exit_portal: () => [[box(0.3, 3, 0.3, -1.4, 0, 0, STONE), box(0.3, 3, 0.3, 1.4, 0, 0, STONE), box(3.1, 0.3, 0.3, 0, 3, 0, STONE)], [box(2.5, 2.9, 0.04, 0, 0.05, 0, 0xffffff)]],
  waystone: () => [[cyl(0.6, 0.7, 0.2, 0, 0, 0, STONE, 10), cyl(0.2, 0.34, 2, 0, 0.2, 0, 0x76726c, 5)], [cyl(0.36, 0.36, 0.08, 0, 0.9, 0, 0xffffff, 8)]],
};
SHAPES.exit_stair = SHAPES.exit_gate = SHAPES.exit_cave; SHAPES.exit_road = SHAPES.signpost;
const shapeCache = new Map();
function shape(p) {
  const key = p.k + (p.big ? 'B' : '') + (p.shut ? 'S' : '');
  if (!shapeCache.has(key)) {
    const [solid, glow] = (SHAPES[p.k] || SHAPES.crate)(p);
    const parts = [solid.length ? mergeGeometries(solid) : null, glow.length ? mergeGeometries(glow) : null];
    for (const g of parts) if (g) { g.userData.keep = true; g.computeBoundingBox(); }
    shapeCache.set(key, parts);
  }
  return shapeCache.get(key);
}
let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(cv));
}

const LAVA_VERT = /* glsl */`varying vec2 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const LAVA_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; varying vec2 vP;
void main() {
  vec2 p = vP * 0.11;
  float a = texture2D(uNoise, p + vec2(uTime * 0.006, uTime * 0.004)).r, b = texture2D(uNoise, p * 2.3 - vec2(uTime * 0.009, 0.0)).g, c = texture2D(uNoise, p * 0.4 + 0.3).b;
  float heat = smoothstep(0.35, 0.75, a * 0.6 + b * 0.5 + (c - 0.5) * 0.4), crack = 1.0 - smoothstep(0.0, 0.07, abs(b - 0.5));
  vec3 crust = vec3(0.09, 0.03, 0.02), hot = mix(vec3(0.85, 0.2, 0.03), vec3(1.0, 0.72, 0.22), heat * heat);
  vec3 col = mix(crust, hot, clamp(heat * 0.85 + crack * 0.6, 0.0, 1.0)) * (0.9 + 0.1 * sin(uTime * 1.3 + vP.x * 0.6 + vP.y * 0.4));
  gl_FragColor = vec4(col, 1.0);
}`;

// A wall's corners drop to its cut height (aCut.z) when the wall's tile (aCut.xy) stands between the camera and the
// party: a little to the camera's side of them, and no further off to either hand than a few tiles.
const CUT_HEAD = /* glsl */`attribute vec3 aCut; uniform vec4 uFocus;`;
const CUT_VERT = /* glsl */`
if (aCut.z > -50.0) {
  vec2 d = aCut.xy - uFocus.xz;
  float along = (d.x + d.y) * 0.5, side = abs(d.x - d.y) * 0.5;
  float hide = step(-0.75, along) * step(along, uFocus.w) * step(side, 3.2 + along * 0.25);
  transformed.y = mix(transformed.y, min(transformed.y, aCut.z), hide);
}`;

/** Builds a zone's standing things into r.land. Returns { tick(dt), dispose() }. */
export function buildStructures(r, shared) {
  const w = r.world, land = r.land, look = w.look || {}, I = w.I;
  const out = { lights: [], pool: [], glows: [], lamp: null, t: 0, labels: [], focus: { value: new THREE.Vector4(0, 0, 0, 7) } };
  const ok = () => r.land === land;
  const yAt = (x, z) => w.y(Math.round(x), Math.round(z));

  // ---- walls ----
  if (w.wall) {
    const wl = look.wall || { tex: 'tex/stone_c.webp', h: 2.4 }, cu = look.curtain || { ...wl, h: wl.h + 0.8, low: 0.9 };
    const floorAt = (x, z) => w.inMap(x, z) && !w.wall[I(x, z)] && w.type[I(x, z)] !== T.VOID;
    const full = (i, x, z) => {
      const k = w.wall[i];
      if (k === 2) return wl.h * (0.82 + 0.4 * vnoise(x * 0.35, z * 0.35, w.seed + 5));
      if (k === 3) return cu.h; if (k === 4) return cu.h + 1.5;
      if (k === 5) { const v = w.wallVar ? w.wallVar[i] : 0; return v > 250 ? 5.2 : 2.7 + (v % 4) * 0.45; }
      return wl.h;
    };
    const lowOf = (i, x, z) => { const k = w.wall[i]; return k === 2 ? (wl.low || 0.5) * (0.7 + 0.7 * vnoise(x * 0.5, z * 0.5, w.seed + 6)) : k === 3 ? cu.low || 0.9 : k === 4 ? (cu.low || 0.9) + 0.5 : k === 5 ? 0.7 : wl.low || 0.45; };
    // does a wall this tall here stand between the camera and any floor behind it?
    // (its top against the floor's own height: a wall on a ledge over a sunken floor stands the taller for it)
    const hides = (x, z, H) => {
      const top = w.h[I(x, z)] * STEP + H, far = Math.ceil((H + 2.2) / RISE) + 1;
      for (let a = 0; a <= far; a++) for (let b = Math.max(0, a - 2); b <= Math.min(far, a + 2); b++) {
        if (!a && !b) continue;
        if (floorAt(x - a, z - b) && (a + b) / 2 * RISE < top - w.h[I(x - a, z - b)] * STEP - 0.7) return true;
      }
      return false;
    };
    const Hh = new Float32Array(N * N);
    const b = w.bounds;
    // (under the ground, rock more than two tiles from any floor is the dark itself: not built, so every room and
    // tunnel stands out against it with a rim of wall round it)
    // (out under the sky the walls stand their full height, and drop where they come between the camera and the
    // party: `dyn`, done in the walls' shader by aCut, see CUT_VERT)
    const cut = w.enclosed && w.zone.kind !== 'plane', dyn = !w.enclosed, built = new Uint8Array(N * N), lowY = new Float32Array(N * N);
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z); if (!w.wall[i]) continue;
      let s = !cut || w.wall[i] > 2; const R = w.wall[i] === 2 ? 3 : 2;
      for (let dz = -R; dz <= R && !s; dz++) for (let dx = -R; dx <= R && !s; dx++) if (floorAt(x + dx, z + dz)) s = true;
      if (!s) continue;
      built[i] = 1;
      const H = full(i, x, z); Hh[i] = !dyn && hides(x, z, H) ? lowOf(i, x, z) : H;
      lowY[i] = w.h[i] * STEP + Math.min(H, lowOf(i, x, z));
    }
    // heaps by picture: 'w' the wall's, 'c' its top's, 'k' the curtain's, 'h<n>' a house front, 'r<n>' a roof
    const heaps = {};
    // cutTo: for each corner, the height it drops to when its wall is cut (null: it never moves)
    let tile = 0;
    const quad = (key, pts, uv, shade, nrm, cutTo = null) => {
      const h = (heaps[key] ||= { p: [], u: [], c: [], n: [], k: [] });
      for (const k of [0, 1, 2, 0, 2, 3]) { h.p.push(...pts[k]); h.u.push(...uv[k]); const s = shade[k]; h.c.push(s, s, s); h.n.push(...nrm); h.k.push(tile % N, (tile / N) | 0, cutTo && cutTo[k] != null ? cutTo[k] : -99); }
    };
    const S = 2.4, houses = look.houses || [], roofs = look.roofs || [], ZUV = [[0, 0], [0, 0], [0, 0], [0, 0]];
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z), k = w.wall[i];
      if (!k || !built[i]) continue;
      const y0 = w.h[i] * STEP, H = y0 + Hh[i], x0 = x - 0.5, x1 = x + 0.5, z0 = z - 0.5, z1 = z + 0.5, v = w.wallVar ? w.wallVar[i] : 0;
      const tall = Hh[i] > 1.4, L = dyn ? lowY[i] : null, top4 = [L, L, L, L], topF = [L, null, null, L];
      tile = i;
      const side = k === 5 ? (v > 250 ? 'k' : 'h' + (v % Math.max(1, houses.length))) : k >= 3 ? 'k' : 'w';
      const cap = k === 5 && tall ? (v > 250 ? 'c' : 'r' + (v % Math.max(1, roofs.length))) : k >= 3 ? 'kc' : 'c';
      const ts = k === 2 ? 0.55 + 0.25 * vnoise(x * 0.8, z * 0.8, 3) : k === 5 && tall ? 0.95 : tall ? 0.74 : 0.85;
      quad(cap, [[x0, H, z0], [x0, H, z1], [x1, H, z1], [x1, H, z0]], [[x0 / S, z0 / S], [x0 / S, z1 / S], [x1 / S, z1 / S], [x1 / S, z0 / S]], [ts, ts, ts, ts], [0, 1, 0], top4);
      // (under the ground a wall's top is edged in pale stone where it ends, so a room's shape reads in the dark)
      if (cut) {
        const E = k === 2 ? 0.06 : 0.09, Y = H + 0.004, open = k === 2 ? (X, Z) => floorAt(X, Z) : (X, Z) => !built[I(X, Z)];   // (rock: only where it meets the floor)
        if (open(x, z - 1)) quad('e', [[x0, Y, z0], [x0, Y, z0 + E], [x1, Y, z0 + E], [x1, Y, z0]], ZUV, [0.75, 0.75, 0.75, 0.75], [0, 1, 0]);
        if (open(x, z + 1)) quad('e', [[x0, Y, z1 - E], [x0, Y, z1], [x1, Y, z1], [x1, Y, z1 - E]], ZUV, [1, 1, 1, 1], [0, 1, 0]);
        if (open(x - 1, z)) quad('e', [[x0, Y, z0], [x0, Y, z1], [x0 + E, Y, z1], [x0 + E, Y, z0]], ZUV, [0.75, 0.75, 0.75, 0.75], [0, 1, 0]);
        if (open(x + 1, z)) quad('e', [[x1 - E, Y, z0], [x1 - E, Y, z1], [x1, Y, z1], [x1, Y, z0]], ZUV, [0.9, 0.9, 0.9, 0.9], [0, 1, 0]);
      }
      // (a wall's outer face, toward rock that is not built, is the dark side of it: drawn down to its foot, dim)
      // (and where the walls are cut as the party passes, a wall beside one that may drop has its face down to that)
      const nb = (X, Z) => { const j = I(X, Z); return !w.inMap(X, Z) ? 0 : w.wall[j] ? (built[j] ? (dyn ? Math.min(lowY[j], w.h[j] * STEP + Hh[j]) : w.h[j] * STEP + Hh[j]) : -99) : w.type[j] === T.VOID ? (w.zone.kind === 'plane' || !w.enclosed ? y0 - 5 : y0) : w.h[j] * STEP; };
      let ex = nb(x + 1, z), ez = nb(x, z + 1); const vs = k === 5 ? S * 1.25 : S, dx = ex === -99 ? 0.4 : 1, dz = ez === -99 ? 0.4 : 1;
      if (ex === -99) ex = y0; if (ez === -99) ez = y0;
      if (ex < H - 0.01) { const f = ex < y0 - 1 ? 0.05 : 0.62; quad(side, [[x1, H, z1], [x1, ex, z1], [x1, ex, z0], [x1, H, z0]], [[z1 / vs, H / vs], [z1 / vs, ex / vs], [z0 / vs, ex / vs], [z0 / vs, H / vs]], [0.72 * dx, 0.72 * f * dx, 0.72 * f * dx, 0.72 * dx], [1, 0, 0], topF); }
      if (ez < H - 0.01) { const f = ez < y0 - 1 ? 0.05 : 0.62; quad(side, [[x0, H, z1], [x0, ez, z1], [x1, ez, z1], [x1, H, z1]], [[x0 / vs, H / vs], [x0 / vs, ez / vs], [x1 / vs, ez / vs], [x1 / vs, H / vs]], [dz, f * dz, f * dz, dz], [0, 0, 1], topF); }
      // a curtain's or a tower's battlements: a merlon on every other tile of its outer edge
      if ((k === 3 || k === 4) && tall && ((x + z) & 1) === 0) {
        const edgeTile = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => w.wall[I(x + dx, z + dz)] !== k && !(w.wall[I(x + dx, z + dz)] > 2));
        if (edgeTile) { const M = H + 0.5, a0 = x - 0.32, a1 = x + 0.32, c0 = z - 0.32, c1 = z + 0.32;
          quad('kc', [[a0, M, c0], [a0, M, c1], [a1, M, c1], [a1, M, c0]], [[a0 / S, c0 / S], [a0 / S, c1 / S], [a1 / S, c1 / S], [a1 / S, c0 / S]], [0.7, 0.7, 0.7, 0.7], [0, 1, 0], top4);
          quad('k', [[a1, M, c1], [a1, H, c1], [a1, H, c0], [a1, M, c0]], [[c1 / S, M / S], [c1 / S, H / S], [c0 / S, H / S], [c0 / S, M / S]], [0.72, 0.6, 0.6, 0.72], [1, 0, 0], top4);
          quad('k', [[a0, M, c1], [a0, H, c1], [a1, H, c1], [a1, M, c1]], [[a0 / S, M / S], [a0 / S, H / S], [a1 / S, H / S], [a1 / S, M / S]], [1, 0.85, 0.85, 1], [0, 0, 1], top4); }
      }
    }
    const texFor = (key) => (key === 'w' ? wl.tex : key === 'c' ? wl.cap || wl.tex : key === 'k' ? cu.tex : key === 'kc' ? cu.cap || cu.tex : key[0] === 'h' ? `tex/${houses[+key.slice(1)] || 'wall_12'}_c.webp` : `tex/${roofs[+key.slice(1)] || 'roof_1'}_c.webp`);
    for (const key in heaps) {
      const h = heaps[key], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(h.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(h.c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.n, 3));
      const tint = key === 'w' || key === 'c' ? wl.tint : key[0] === 'k' ? cu.tint : null;
      const mat = key === 'e' ? new THREE.MeshBasicMaterial({ vertexColors: true, color: wl.edge ?? 0x58534a })
        : new THREE.MeshLambertMaterial({ map: r.tex(texFor(key)), vertexColors: true, color: tint ?? 0xffffff });
      if (dyn) {
        g.setAttribute('aCut', new THREE.Float32BufferAttribute(h.k, 3));
        mat.onBeforeCompile = (sh) => { sh.uniforms.uFocus = out.focus; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CUT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CUT_VERT); };
        mat.customProgramCacheKey = () => 'wallcut1';
      }
      const m = new THREE.Mesh(g, mat);
      m.matrixAutoUpdate = false; m.frustumCulled = !dyn; land.add(m);
    }
    out.wallH = Hh;
  }

  // ---- the fire underfoot ----
  {
    const p = [], b = w.bounds;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) { const i = I(x, z); if (w.type[i] !== T.LAVA) continue; const y = w.h[i] * STEP + 0.3; p.push(x - 0.5, y, z - 0.5, x - 0.5, y, z + 0.5, x + 0.5, y, z + 0.5, x - 0.5, y, z - 0.5, x + 0.5, y, z + 0.5, x + 0.5, y, z - 0.5); }
    if (p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uNoise: shared.uNoise, uTime: shared.uTime }, vertexShader: LAVA_VERT, fragmentShader: LAVA_FRAG }));
      m.frustumCulled = false; land.add(m);
      // its glow on what stands near: a light at every tenth tile or so of its shore
      let n = 0;
      for (let z = b.z0; z <= b.z1; z += 5) for (let x = b.x0; x <= b.x1; x += 5) if (w.type[I(x, z)] === T.LAVA && n++ < 80) w.lights.push({ x, y: w.h[I(x, z)] * STEP + 1.2, z, color: 0xff5a18, reach: 9, power: 1.1, bare: true });
    }
  }

  // ---- the furniture ----
  const fam = FAMILY(w), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const things = [...w.kit];
  if (w.waystone) things.push({ k: 'waystone', x: w.waystone.x, z: w.waystone.z });
  const rotOf = (p, o = {}) => (p.face ? Math.atan2(-p.face[0], -p.face[1]) : p.axis ? (p.axis === 'z' ? Math.PI / 2 : 0) : p.turn != null ? p.turn * Math.PI / 2 : p.rot != null ? p.rot : o.spin ? (p.x * 12.9898 + p.z * 78.233) % 6.28 : 0) + (o.rot || 0);
  const glowHex = (p) => (p.k === 'crystal' || p.k === 'shroom' || p.k === 'warp' || p.k === 'waystone' || p.k === 'exit_portal' ? look.glow || 0x9ad0ff : look.fire || 0xffa040);
  const lay = (list, geo, mats, o, native) => {
    const im = new THREE.InstancedMesh(geo, mats, list.length);
    list.forEach((p, n) => {
      let sx = o.s || 1, sy = sx;
      if (o.fit && p.h && native) { sy = p.h / native.y * (o.fit === 1 ? 1 : o.fit); sx = Math.min(1.15, Math.max(0.8, sy)); }
      if (o.max && native && native.y * sy > o.max) { sy = sx = o.max / native.y; }
      q.setFromAxisAngle(Y, rotOf(p, o));
      im.setMatrixAt(n, m4.compose(at.set(p.x, yAt(p.x, p.z) + (o.y || 0), p.z), q, sc.set(sx, sy, sx)));
    });
    im.frustumCulled = false; land.add(im);
    return im;
  };
  const plain = (list) => {
    const by = {};
    for (const p of list) (by[p.k + (p.big ? 'B' : '') + (p.shut ? 'S' : '')] ||= []).push(p);
    for (const key in by) {
      const L = by[key], [solid, glow] = shape(L[0]), o = { spin: ['crystal', 'shroom', 'stalagmite', 'rubble', 'bones'].includes(L[0].k) };
      if (solid) lay(L, solid, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), o);
      if (glow) { const im = lay(L, glow, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), o); L.forEach((p, n) => im.setColorAt(n, col.setHex(['crystal', 'shroom', 'warp', 'waystone', 'exit_portal'].includes(p.k) ? glowHex(p) : 0xffffff))); }
    }
  };
  // one thing on its own, which goes see-through when somebody stands behind it (a way out, the waystone)
  const own = (p, geo, mats, o) => {
    const solid = mats.map((m) => { if (!m.userData.glow) return m; const c = m.clone(); c.color.setHex(glowHex(p)); return c; });
    const ghost = solid.map((m) => { const c = m.clone(); c.transparent = true; c.opacity = 0.25; c.depthWrite = false; return c; });
    const mesh = new THREE.Mesh(geo, solid), s = o.s || 1;
    mesh.position.set(p.x, yAt(p.x, p.z), p.z); mesh.rotation.y = rotOf(p, o); mesh.scale.setScalar(s);
    land.add(mesh);
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    r.faders.push({ x: p.x, z: p.z, r: Math.max(size.x, size.z) * s / 2, h: size.y * s, on: 0, show: () => { mesh.material = solid; }, hide: () => { mesh.material = ghost; } });
  };
  loadCatalog().then((cat) => {
    if (!ok()) return;
    const groups = new Map(), rest = [];
    for (const p of things) {
      const pick = KIT[p.k]?.(p, w, fam);
      if (!pick || !cat.has(pick[0])) { rest.push(p); continue; }
      const key = pick[0] + '|' + JSON.stringify(pick[1]);
      if (!groups.has(key)) groups.set(key, { key: pick[0], o: pick[1], list: [] });
      groups.get(key).list.push(p);
    }
    plain(rest);
    for (const g of groups.values()) loadKit(g.key).then((m) => {
      if (!ok()) return;
      if (!m) return plain(g.list);
      if (g.o.own) { for (const p of g.list) own(p, m.geo, m.mats, g.o); return; }
      const mats = m.mats.map((x) => { if (!x.userData.glow) return x; const c = x.clone(); c.color.setHex(glowHex(g.list[0])); return c; });
      lay(g.list, m.geo, mats, g.o, m.size);
    });
  });

  // ---- names over the ways out and the waystone ----
  for (const e of w.exits) {
    const z = zoneOf(e.depth ? 'longdark@' + e.depth : e.to), l = label(z.name, { size: 34, color: '#cfe6ff' });
    l.position.set(e.x, yAt(e.x, e.z) + 3.4, e.z); land.add(l);
    if (e.via === 'portal' || e.via === 'cave' || e.via === 'stair') w.lights.push({ x: e.x, y: yAt(e.x, e.z) + 1.4, z: e.z, color: e.via === 'portal' ? look.glow || 0xa080ff : 0xcfd8ff, reach: 6, power: 0.8, bare: e.via !== 'portal' });
  }
  if (w.waystone) { w.lights.push({ x: w.waystone.x, y: yAt(w.waystone.x, w.waystone.z) + 1.3, z: w.waystone.z, color: look.glow || 0x9ad0ff, reach: 6, power: 0.9, way: true }); }

  // ---- lights: a glow at each, and a few real lamps handed to whichever are nearest the view ----
  const dark = !!look.dark;
  if (w.lights.length || look.lamp) {
    const tex = glowTexture();
    for (const L of w.lights) {
      if (L.done) continue;
      L.done = true;
    }
    for (const L of w.lights) {
      const s = L.bare ? null : new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: L.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: dark ? 0.9 : 0.55 }));
      if (s) { s.position.set(L.x, L.y, L.z); s.scale.setScalar(L.reach * (dark ? 0.3 : 0.22)); land.add(s); }
      out.lights.push({ ...L, s, ph: (L.x * 3.1 + L.z * 1.7) % 6.28 });
    }
    const nPool = Math.min(dark ? 7 : 4, out.lights.length);
    for (let k = 0; k < nPool; k++) { const l = new THREE.PointLight(0xffffff, 0, 9, 1.5); land.add(l); out.pool.push({ l, cur: null, k: 0 }); }
    if (look.lamp) { out.lamp = new THREE.PointLight(0xffd8a8, look.lamp * 4.2, 14, 1.2); land.add(out.lamp); }
  }
  out.tick = (dt) => {
    out.t += dt;
    const t = out.t, tg = r.target;
    out.focus.value.set(tg.x, tg.y, tg.z, r.fight ? 9 : 7);
    if (out.lamp) out.lamp.position.set(tg.x + 0.6, tg.y + 2.6, tg.z + 0.6);
    for (const L of out.lights) if (L.s) L.s.scale.setScalar(L.reach * (dark ? 0.3 : 0.22) * (0.92 + 0.06 * Math.sin(t * 8 + L.ph) + 0.04 * Math.sin(t * 19 + L.ph * 2)));
    if (!out.pool.length) return;
    // the nearest few to the middle of the view carry the real light; one that falls out of the few fades first
    if ((out.pick = (out.pick || 0) - dt) <= 0) {
      out.pick = 0.3;
      const near = out.lights.map((L) => [Math.hypot(L.x - tg.x, L.z - tg.z), L]).filter((a) => a[0] < 24).sort((a, b) => a[0] - b[0]).slice(0, out.pool.length).map((a) => a[1]);
      for (const P of out.pool) if (P.cur && !near.includes(P.cur)) P.want = null;
      for (const L of near) if (!out.pool.some((P) => P.cur === L)) { const P = out.pool.find((x) => !x.cur || (x.want === null && x.k < 0.05)); if (P) { P.cur = L; P.want = L; P.k = 0; P.l.position.set(L.x, L.y + 0.3, L.z); P.l.color.setHex(L.color); P.l.distance = L.reach + (dark ? 3 : 1); } }
    }
    for (const P of out.pool) {
      P.k += ((P.want ? 1 : 0) - P.k) * Math.min(1, dt * 4);
      if (!P.want && P.k < 0.02) P.cur = null;
      P.l.intensity = P.cur ? P.k * P.cur.power * (dark ? 14 : 7) * (0.9 + 0.07 * Math.sin(t * 7 + P.cur.ph) + 0.05 * Math.sin(t * 17 + P.cur.ph)) : 0;
    }
  };
  return out;
}
