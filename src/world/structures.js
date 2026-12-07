// What stands in a zone, drawn: its walls, its furniture (world/gen.js `kit`), its lights, its fire underfoot, the
// ways out and the waystone. Everything that stands is a piece of the prop kit (assets/props/kit, by its
// catalog.json; which piece a thing is, world/kitmap.js); the walls are the kit's masonry laid along them, with only
// what the kit cannot cover (a wall cut low for the camera, the rock between the rooms) built here face by face.
//
// Walls are cut away for the camera, which only ever looks north-west: a wall with floor close behind it is drawn
// low, so nobody is lost behind it, or drops as the party passes behind it (aCut); a wall with nothing behind stands
// its full height.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { vnoise } from '../core/util.js';
import { label } from '../gfx/models.js';
import { lamp } from '../gfx/lamps.js';
import { cellInstances } from '../gfx/cells.js';
import { T, STEP } from './map.js';
import { zoneOf } from './zones.js';
import { kitPick, familyOf, placeOf } from './kitmap.js';

const RISE = 16.5 / 20, N = 256;
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [...D4, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const WHITE = new THREE.Color(0xffffff);

// ---- the prop kit ----
let catalog = null;
const kitCache = new Map();
// The kit's pieces carry their pictures inside each file (557 of them, 71 different): one texture per picture name,
// however many pieces bring it (backdrop.js does the same for its own).
const kitMaps = new Map();
const oneMap = (t) => { if (!t?.name) return t; const k = kitMaps.get(t.name); if (k && k !== t) { t.dispose(); t.image?.close?.(); return k; } kitMaps.set(t.name, t); return t; };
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
      const glow = /glow/.test(o.material.name || ''), map = oneMap(o.material.map);
      const m = glow ? new THREE.MeshBasicMaterial({ map, name: o.material.name, fog: false }) : new THREE.MeshLambertMaterial({ map, name: o.material.name, vertexColors: col });
      m.userData.keep = true; m.userData.glow = glow;
      return m;
    });
    return { geo, mats, size: geo.boundingBox.getSize(new THREE.Vector3()) };
  }).catch(() => null));
  return kitCache.get(key);
}
// a piece's geometry for one zone's use: the kit's own buffers, with room for attributes of its own (aCut)
function shareGeo(src) {
  const g = new THREE.BufferGeometry();
  for (const n in src.attributes) g.setAttribute(n, src.attributes[n]);
  g.setIndex(src.index);
  for (const gr of src.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.boundingBox = src.boundingBox; g.boundingSphere = src.boundingSphere;
  return g;
}
// (a wall picture's own colour, where its look gives the kit's masonry none: dark basalt, pale marble, mud brick)
const toneOf = (tex = '') => (/basalt|obsidian/.test(tex) ? 0x8a8692 : /marble|smooth|bone/.test(tex) ? 0xf2eadf : /mudbrick|clay|canyon/.test(tex) ? 0xdcb48c : /granite|frost/.test(tex) ? 0xc8ccd4 : /sewer|undercroft/.test(tex) ? 0xb8b4a0 : null);

let glowTex = null, blobTex = null, bandTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (glowTex = new THREE.CanvasTexture(cv));
}
// the shadow a piece casts on the ground under it, and the dark along a wall's foot
function blobTexture() {
  if (blobTex) return blobTex;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.85)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (blobTex = new THREE.CanvasTexture(cv));
}
function bandTexture() {
  if (bandTex) return bandTex;
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, 'rgba(0,0,0,0.8)'); gr.addColorStop(0.4, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return (bandTex = new THREE.CanvasTexture(cv));
}

// The fire underfoot: slow noise under a dark crust, cracks of orange-red through it, never brighter than a coal.
const LAVA_VERT = /* glsl */`varying vec2 vP; void main() { vP = (modelMatrix * vec4(position, 1.0)).xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`;
const LAVA_FRAG = /* glsl */`
uniform sampler2D uNoise; uniform float uTime; varying vec2 vP;
void main() {
  vec2 p = vP * 0.09;
  float a = texture2D(uNoise, p + vec2(uTime * 0.005, uTime * 0.003)).r, b = texture2D(uNoise, p * 2.1 - vec2(uTime * 0.008, -uTime * 0.002)).g;
  float c = texture2D(uNoise, p * 0.37 + 0.3 + vec2(0.0, uTime * 0.002)).b, d = texture2D(uNoise, p * 4.7 + vec2(uTime * 0.012, 0.0)).r;
  // the crust: plates where the noise is high, the melt in the seams between them
  float plate = smoothstep(0.5, 0.7, a * 0.7 + c * 0.4 + d * 0.15), seam = 1.0 - smoothstep(0.0, 0.13, abs(b - 0.5) + plate * 0.06);
  float heat = clamp((1.0 - plate) * 0.85 + seam * 0.75 + 0.12 * smoothstep(0.55, 0.8, d), 0.0, 1.0);
  vec3 crust = mix(vec3(0.09, 0.035, 0.022), vec3(0.22, 0.085, 0.04), d);
  vec3 melt = mix(vec3(0.55, 0.09, 0.02), vec3(0.92, 0.38, 0.07), heat * heat);
  vec3 col = mix(crust, melt, heat) * (0.92 + 0.08 * sin(uTime * 1.1 + vP.x * 0.5 + vP.y * 0.35));
  gl_FragColor = vec4(min(col, vec3(0.94, 0.55, 0.22)), 1.0);
}`;

// A wall's corners drop to its cut height (aCut.z, in the wall's own frame) when the wall's tile (aCut.xy) stands
// between the camera and the party: a little to the camera's side of them, and no further off to either hand than
// a few tiles. The same for the kit's walls (aCut per piece, by instance).
const CUT_HEAD = /* glsl */`attribute vec3 aCut; uniform vec4 uFocus;`;
const CUT_VERT = /* glsl */`
if (aCut.z > -50.0) {
  vec2 d = aCut.xy - uFocus.xz;
  float along = (d.x + d.y) * 0.5, side = abs(d.x - d.y) * 0.5;
  float hide = step(-0.75, along) * step(along, uFocus.w) * step(side, 3.2 + along * 0.25);
  CAP
  transformed.y = mix(transformed.y, min(transformed.y, aCut.z), hide);
}`;
// (what is cut away leaves its top face up: a cap lit from above, not the sides folded flat; lit materials only)
const CAP = /* glsl */`
  #ifndef FLAT_SHADED
  if (hide > 0.5 && transformed.y > aCut.z + 0.001) vNormal = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));
  #endif
  #ifdef USE_COLOR
  if (hide > 0.5 && transformed.y > aCut.z + 0.001) vColor.xyz = vec3(0.62, 0.6, 0.58);
  #endif`;
// A piece that is not a wall's own mass (a house over its ground storey, a roof, a crenel, a door or chains on the
// wall's face) is not folded flat when cut: what stands above its cut is simply not drawn (a house loses its roof and
// upper storeys whole, a roof or a crenel goes), so nothing squashed is left lying on the wall's top.
// (a house is judged by the nearest point of its plot, aBox its half extents, not by its middle: a deep house is as
// much in the way at its near end)
const SHELL_VERT = /* glsl */`
vCutOff = -1.0;
if (aCut.z > -50.0) {
  vec2 d = clamp(uFocus.xz, aCut.xy - aBox, aCut.xy + aBox) - uFocus.xz;
  float along = (d.x + d.y) * 0.5, side = abs(d.x - d.y) * 0.5;
  float cy = aCut.z > 2.0 && along < 3.5 ? 0.75 : aCut.z;
  if (step(-0.75, along) * step(along, uFocus.w) * step(side, 3.2 + along * 0.25) > 0.5) vCutOff = transformed.y - cy;
}`;
function cutMat(mat, focus, shell = false) {
  const lit = !!(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFocus = focus;
    if (shell) {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CUT_HEAD + ' attribute vec2 aBox; varying float vCutOff;').replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SHELL_VERT);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCutOff;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vCutOff > 0.0) discard;');
    } else sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CUT_HEAD).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + CUT_VERT.replace('CAP', lit ? CAP : ''));
  };
  mat.customProgramCacheKey = () => 'wallcut2' + (lit ? 'l' : 'b') + (shell ? 's' : '');
  return mat;
}
// (the keys that are a wall's own mass, folded down to a capped stump when cut; the rest are cut as shells)
const MASS = /^(keep_wall_(straight|corner|end|arrowslit|broken)|keep_tower_(round|square)|crypt_wall_(long|block)|crypt_(niche|ossuary)_wall|fort_wall|cave_)/;
// (a house's ground storey, in its own frame: what is left of it when it is cut; one close in front of the party is
// cut to its footings, 0.75, so it hides nobody: any cut over 2 is a storey, read so by SHELL_VERT)
const STOREY = { city_house_front_a: 2.41, city_house_front_b: 2.55, city_house_front_c: 2.53 };
// The rock of a cave, painted from three sides by its own slope (no stretched picture on a cliff), banded with
// strata, and darker the higher it stands over the floor.
function rockMat(mat) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normalize(mat3(modelMatrix) * normal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;').replace('#include <map_fragment>', `
      vec3 bw = pow(abs(normalize(vWN)), vec3(4.0)); bw /= (bw.x + bw.y + bw.z + 1e-4);
      vec4 tX = texture2D(map, vWP.zy * 0.33), tY = texture2D(map, vWP.xz * 0.33), tZ = texture2D(map, vWP.xy * 0.33);
      vec4 tri = tX * bw.x + tY * bw.y + tZ * bw.z;
      float strata = 0.8 + 0.2 * sin(vWP.y * 5.5 + tY.r * 2.5 + vWP.x * 0.15);
      diffuseColor *= tri; diffuseColor.rgb *= mix(strata, 1.0, bw.y);`);
  };
  mat.customProgramCacheKey = () => 'rock1';
  return mat;
}

/** Builds a zone's standing things into r.land. Returns { tick(dt), dispose() }. */
export function buildStructures(r, shared) {
  const w = r.world, land = r.land, look = w.look || {}, I = w.I;
  const out = { lights: [], pool: [], glows: [], lamp: null, t: 0, labels: [], bells: [], focus: { value: new THREE.Vector4(0, 0, 0, 7) } };
  const ok = () => r.land === land;
  const yAt = (x, z) => w.y(Math.round(x), Math.round(z));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const shade = [];          // [x, z, y, w, d, rot] blob shadows; bands: [x, z, y, w, rot]
  const bands = [];
  // ---- walls ----
  // Where the kit has the masonry the walls are built of it: a run of wall along a face is laid in modules about
  // two tiles long (a keep's curtain with its crenels and arrow slits, a crypt's coursed blocks and niches, a
  // fortress's black walls with a blind arcade), a pier where a wall turns, a tower is the kit's tower with its roof,
  // a city's plot is a row of houses facing its street and the cathedral its west front. What is left (a wall cut low
  // for the camera, the rock's top between the rooms, an odd tile) is built here face by face, and the rock darkens
  // the deeper it lies. Walls that stand full height drop where they come between the camera and the party (aCut).
  const mods = [], roofs = [];
  if (w.wall) {
    const wl = look.wall || { tex: 'tex/stone_c.webp', h: 2.4 }, cu = look.curtain || { ...wl, h: wl.h + 0.8, low: 0.9 };
    const at = placeOf(w), fam = familyOf(w), under = at === 'under' && w.zone.kind !== 'cave';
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
    const caveMesh = w.zone.kind === 'cave' || w.zone.kind === 'delve';
    const Hh = new Float32Array(N * N), fullH = new Float32Array(N * N), b = w.bounds, wd = w.wallD;
    // (under the ground the rock between the rooms is drawn out to `deep` tiles from the nearest floor, darkening as
    // it goes; out under the sky the walls stand their full height and drop as the party passes behind them)
    const cut = w.enclosed && w.zone.kind !== 'plane', dyn = !w.enclosed || under, built = new Uint8Array(N * N), lowY = new Float32Array(N * N);
    const deep = under ? 9 : 0;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z), k = w.wall[i]; if (!k) continue;
      let s = !cut || k > 2;
      if (!s && deep && wd) s = wd[i] <= deep;
      const R = k === 2 ? 3 : 2;
      for (let dz = -R; dz <= R && !s; dz++) for (let dx = -R; dx <= R && !s; dx++) if (floorAt(x + dx, z + dz)) s = true;
      if (!s) continue;
      built[i] = 1;
      const H = full(i, x, z), lo = lowOf(i, x, z);
      let h = H;
      if (cut) {
        if (under && k === 1) { const back = floorAt(x, z + 1) || floorAt(x + 1, z), front = floorAt(x, z - 1) || floorAt(x - 1, z); h = back ? H : front || hides(x, z, H) ? lo : H; }
        else h = hides(x, z, H) ? lo : H;
      }
      fullH[i] = H; Hh[i] = h; lowY[i] = w.h[i] * STEP + Math.min(H, lo);
    }
    // ---- the kit's masonry ----
    const skip = new Uint8Array(N * N);       // 1: the kit stands on this tile, nothing of its own is built; 2: only its ground
    const hsh = (x, z, s = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
    const cutOf = (i, base, sy) => (dyn ? (lowY[i] - base) / sy : -99);
    const push = (key, x, y, z, rot, sx, sy, sz, i) => mods.push({ key, x, y, z, rot, sx, sy, sz, cut: dyn && i != null ? [x, z, STOREY[key] ?? cutOf(i, y, sy)] : null });
    const SET = under ? (fam === 'fire' ? { key: 'fort_wall', W: 2, H: 3.75, D: 1, pier: ['fort_wall', 0.5], alts: [], arcade: 'fort_colonnade', gear: 'fort_gear' }
      : { key: 'crypt_wall_long', W: 2, H: 2.5, D: 1, pier: ['crypt_wall_block', 1], alts: look.bones || w.zone.biome === 'crypt' ? ['crypt_niche_wall', 'crypt_ossuary_wall'] : ['crypt_niche_wall'], doors: ['crypt_door_wood', 'crypt_door_iron', 'crypt_door_barred'] })
      : { key: 'keep_wall_straight', W: 2, H: 3, D: 0.96, pier: ['keep_wall_corner', 1], alts: ['keep_wall_arrowslit'], crenel: 'keep_wall_crenel', end: 'keep_wall_end' };
    const cityRuin = w.zone.kind === 'city';
    const modular = (i) => built[i] && (under ? w.wall[i] === 1 && Hh[i] === fullH[i] : at !== 'under' && at !== 'plane' && (w.wall[i] === 1 || w.wall[i] === 3));
    // (nothing of the wall's own under the gatehouse and its kind)
    const big = new Uint8Array(N * N);
    for (const p of w.kit) {
      const gh = p.k === 'portcullis', dr = p.k === 'door' && p.big && at === 'built';
      if (!gh && !dr) continue;
      const alongZ = p.axis === 'z' || !!(p.face && p.face[0] !== 0), A = gh ? 3.2 : 1.6, B = gh ? 1.6 : 0.6;
      for (let dz = -4; dz <= 4; dz++) for (let dx = -4; dx <= 4; dx++) {
        const x = Math.round(p.x) + dx, z = Math.round(p.z) + dz, ea = Math.abs(alongZ ? z - p.z : x - p.x), eb = Math.abs(alongZ ? x - p.x : z - p.z);
        if (ea <= A && eb <= B && w.inMap(x, z) && w.wall[I(x, z)] && w.wall[I(x, z)] !== 4) { big[I(x, z)] = 1; skip[I(x, z)] = 1; }
      }
    }
    // (a doorway in a wall cut low for the camera is not arched over: the arch would stand in the way)
    if (under) for (const p of w.kit) if (p.k === 'door') { const a = p.big ? 2 : 1, ax = p.axis === 'z'; if ([-a, a].some((e) => { const j = I(Math.round(p.x) + (ax ? 0 : e), Math.round(p.z) + (ax ? e : 0)); return w.wall[j] && Hh[j] < 1.4; })) p.hide = true; }
    const DIRS = under ? [[0, 1], [1, 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
    const faced = (x, z, dx, dz) => floorAt(x + dx, z + dz);
    const zFace = (x, z) => DIRS.some(([dx, dz]) => !dx && faced(x, z, dx, dz)), xFace = (x, z) => DIRS.some(([dx, dz]) => dx && faced(x, z, dx, dz));
    let ox = 0, oz = 0, on = 0;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) if (w.wall[I(x, z)] === 3) { ox += x; oz += z; on++; }
    if (on) { ox /= on; oz /= on; }
    const claimed = new Uint8Array(N * N);
    // a pier where a wall turns (a face both ways) or where two runs meet in an inside corner
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z);
      if (!modular(i) || big[i]) continue;
      const zf = zFace(x, z), xf = xFace(x, z);
      const inner = !zf && !xf && !under && D8.some(([dx, dz]) => floorAt(x + dx, z + dz));
      if (!(zf && xf) && !inner) continue;
      claimed[i] = 1; skip[i] = 1;
      const H = fullH[i], base = w.h[i] * STEP, [key, s] = SET.pier;
      const native = key === 'keep_wall_corner' ? 3.0 : SET.H;
      push(key, x, base, z, 0, s === 0.5 ? 0.5 : 1, H / native, 1, i);
    }
    // the runs: along each face, the tiles in a line that share its height and kind
    for (const [dx, dz] of DIRS) {
      const ax = dz !== 0;                       // a face to the south or north runs along x
      const lines = ax ? [b.z0, b.z1] : [b.x0, b.x1], spans = ax ? [b.x0, b.x1] : [b.z0, b.z1];
      for (let L = lines[0]; L <= lines[1]; L++) {
        let run = [];
        const flush = () => {
          if (!run.length) return;
          const n = Math.max(1, Math.round(run.length / SET.W)), wdt = run.length / n, t0 = run[0], i0 = I(t0.x, t0.z), k = w.wall[i0];
          const H = fullH[i0], base = w.h[i0] * STEP;
          const both = DIRS.some(([ex, ez]) => ex === -dx && ez === -dz) && run.every((t) => faced(t.x, t.z, -dx, -dz));
          const depth = both ? 0.5 : 1, rot = Math.atan2(dx, dz);
          const outer = k === 3 && (dx * (t0.x - ox) + dz * (t0.z - oz)) > 0;
          for (let m = 0; m < n; m++) {
            const along = (ax ? t0.x : t0.z) - 0.5 + (m + 0.5) * wdt;
            const cx = ax ? along : t0.x + dx * (0.5 - depth / 2), cz = ax ? t0.z + dz * (0.5 - depth / 2) : along;
            const ti = run[Math.min(run.length - 1, Math.floor((m + 0.5) * wdt))], ii = I(ti.x, ti.z), r1 = hsh(cx, cz);
            let key = SET.key, sy = H / SET.H;
            if (cityRuin && k === 1) { key = 'keep_wall_broken'; sy = (0.45 + 0.5 * r1) * H / 2.9; }
            else if (SET.alts.length && r1 < (outer || under ? 0.34 : 0.12)) key = SET.alts[Math.floor(r1 * 97) % SET.alts.length];
            if (wdt < 1.2 && SET.end) { key = SET.end; }
            const nw = key === 'keep_wall_end' ? 1 : key === 'keep_wall_broken' ? 2.05 : SET.W;
            push(key, cx, base, cz, rot, wdt / nw * 1.002, sy, depth / (key === 'keep_wall_broken' ? 1.6 : SET.D), ii);
            const top = base + H, fx = cx + dx * (depth / 2), fz = cz + dz * (depth / 2);
            bands.push([fx, fz, w.h[I(Math.round(fx + dx * 0.5), Math.round(fz + dz * 0.5))] * STEP, wdt, 0.9, rot]);
            if (SET.crenel && k === 3 && outer) push(SET.crenel, fx - dx * 0.18, top, fz - dz * 0.18, rot, wdt / 2 * 1.002, 1, 0.4, ii);
            if (under && n >= 2) {
              const r2 = hsh(cx, cz, 3);
              if (SET.arcade && m % 3 === 1 && wdt >= 1.6) push(SET.arcade, fx + dx * 0.16, base, fz + dz * 0.16, rot, wdt / 4.1 * 1.9, H / 4.7, 0.32, ii);
              else if (SET.gear && r2 < 0.1) push(SET.gear, fx + dx * 0.25, base, fz + dz * 0.25, rot, 0.75, 0.75, 0.5, ii);
              else if (SET.doors && r2 < 0.1) push(SET.doors[Math.floor(r2 * 300) % 3], fx + dx * 0.12, base, fz + dz * 0.12, rot, 1, H / 2.62 * 0.95, 0.4, ii);
              else if (SET.doors && r2 > 0.93) push('crypt_chains', fx + dx * 0.2, base + H * 0.2, fz + dz * 0.2, rot, 1, 1, 1, ii);
            }
          }
          for (const t of run) { skip[I(t.x, t.z)] = 1; claimed[I(t.x, t.z)] |= ax ? 2 : 4; }
          run = [];
        };
        for (let S = spans[0]; S <= spans[1] + 1; S++) {
          const x = ax ? S : L, z = ax ? L : S, i = I(x, z);
          const ok = S <= spans[1] && modular(i) && !big[i] && !(claimed[i] & 1) && faced(x, z, dx, dz) && (ax || !zFace(x, z));
          if (ok && run.length) { const p = run[run.length - 1], j = I(p.x, p.z); if (w.wall[j] !== w.wall[i] || w.h[j] !== w.h[i] || fullH[j] !== fullH[i]) flush(); }
          if (ok) run.push({ x, z }); else flush();
        }
      }
    }
    // the towers: the kit's tower over each block of tower, a roof on most
    {
      const seen = new Uint8Array(N * N);
      for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
        const i0 = I(x, z);
        if (w.wall[i0] !== 4 || seen[i0]) continue;
        let x0 = x, x1 = x, z0 = z, z1 = z; const q = [i0]; seen[i0] = 1;
        for (let k = 0; k < q.length; k++) { const j = q[k], X = j % N, Z = (j / N) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); for (const [ex, ez] of D4) { const jj = I(X + ex, Z + ez); if (w.wall[jj] === 4 && !seen[jj]) { seen[jj] = 1; q.push(jj); } } }
        const sw = x1 - x0 + 1, sd = z1 - z0 + 1, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ci = I(Math.round(cx), Math.round(cz)), base = w.h[ci] * STEP;
        const r = hsh(x0, z0, 7), round = sw >= 5 && sd >= 5 && r < 0.6, Ht = Math.max(cu.h * 1.9, Math.min(sw, sd) * 1.25) * (0.92 + 0.16 * hsh(x0, z0, 8));
        for (const j of q) { Hh[j] = 0.35; lowY[j] = w.h[j] * STEP + 0.35; }
        push(round ? 'keep_tower_round' : 'keep_tower_square', cx, base, cz, 0, sw / (round ? 2.11 : 2.0) * 0.98, Ht / (round ? 5.22 : 5.02), sd / (round ? 2.13 : 2.0) * 0.98, ci);
        if (hsh(x0, z0, 9) < 0.7) { const rs = Math.sqrt(Math.min(sw, sd) / 2.5) * (0.9 + 0.4 * hsh(x0, z0, 10)); push(round ? 'keep_tower_roof' : 'keep_tower_roof_square', cx, base + Ht * 0.88, cz, 0, sw * 1.06 / 2.5, rs, sd * 1.06 / 2.5, ci); }
      }
    }
    // the city's plots: a row of houses facing each street, back to back where the plot is deep; the cathedral
    if (w.wallVar) {
      const seen = new Uint8Array(N * N);
      for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
        const i0 = I(x, z);
        if (w.wall[i0] !== 5 || seen[i0]) continue;
        const v = w.wallVar[i0];
        let x0 = x, x1 = x, z0 = z, z1 = z; const q = [i0]; seen[i0] = 1;
        for (let k = 0; k < q.length; k++) { const j = q[k], X = j % N, Z = (j / N) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); z0 = Math.min(z0, Z); z1 = Math.max(z1, Z); for (const [ex, ez] of D4) { const jj = I(X + ex, Z + ez); if (w.wall[jj] === 5 && w.wallVar[jj] === v && !seen[jj]) { seen[jj] = 1; q.push(jj); } } }
        for (const j of q) { skip[j] = 2; Hh[j] = 0.02; }
        const base = w.h[i0] * STEP, W = x1 - x0 + 1, D = z1 - z0 + 1;
        if (v > 250) { cathedral(x0, z0, x1, z1, base, i0); continue; }
        const side = (fn, n) => { let c = 0; for (let k = 0; k < n; k++) if (fn(k)) c++; return c / n; };
        const S = side((k) => floorAt(x0 + k, z1 + 1), W), Nn = side((k) => floorAt(x0 + k, z0 - 1), W), E = side((k) => floorAt(x1 + 1, z0 + k), D), Ww = side((k) => floorAt(x0 - 1, z0 + k), D);
        const alongX = S + Nn >= E + Ww || W >= D * 1.6, len = alongX ? W : D, dep = alongX ? D : W;
        const plus = alongX ? S : E, minus = alongX ? Nn : Ww;
        const rows = dep >= 5 || (plus > 0.3 && minus > 0.3) ? [[1, Math.ceil(dep / 2)], [-1, Math.floor(dep / 2)]] : [[plus >= minus ? 1 : -1, dep]];
        const plot = 0.82 + 0.3 * hsh(x0, z0, 11);
        let off = 0;
        for (const [sgn, d] of rows) {
          // (the row facing + takes the + side of the plot)
          const band0 = sgn > 0 ? dep - d : 0, mid = (alongX ? z0 : x0) - 0.5 + band0 + d / 2;
          const n = Math.max(1, Math.round(len / 4.1)), hw = len / n;
          for (let m = 0; m < n; m++) {
            const along = (alongX ? x0 : z0) - 0.5 + (m + 0.5) * hw, r = hsh(along, mid, 12 + off);
            const key = hw < 3.7 ? 'city_house_front_c' : r < 0.45 ? 'city_house_front_a' : r < 0.8 ? 'city_house_front_b' : 'city_house_front_c';
            const nw = key === 'city_house_front_a' ? 4.3 : key === 'city_house_front_b' ? 4.5 : 3.4, nd = key === 'city_house_front_a' ? 2.5 : key === 'city_house_front_b' ? 2.8 : 2.6;
            const cx = alongX ? along : mid, cz = alongX ? mid : along, rot = alongX ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? Math.PI / 2 : -Math.PI / 2);
            const ii = I(Math.round(cx), Math.round(cz));
            push(key, cx, base, cz, rot, hw / nw * 1.04, plot * (0.9 + 0.2 * hsh(along, mid, 13)), d / nd * 1.02, w.inMap(Math.round(cx), Math.round(cz)) ? ii : i0);
            mods[mods.length - 1].box = alongX ? [hw / 2, d / 2] : [d / 2, hw / 2];
          }
          off++;
        }
      }
    }
    function cathedral(x0, z0, x1, z1, base, i0) {
      // the west front (the rose window over the doors) where its door is, towers either side, buttressed walls on
      // along the front, and the nave's roof behind, taller than any house in the city
      const door = w.kit.find((p) => p.k === 'door' && p.shut && p.x >= x0 - 2 && p.x <= x1 + 2 && p.z >= z0 - 1 && p.z <= z1 + 3);
      if (door) door.hide = true;
      const gx = door ? door.x : (x0 + x1) / 2, fz = z1 + 0.5, D = z1 - z0 + 1;
      push('plane_rose_gable', gx, base, fz - 0.62, 0, 1, 1.05, 1, i0);
      for (const s of [-1, 1]) {
        const tx = gx + s * 4.6;
        push('keep_tower_square', tx, base, fz - 1.2, 0, 1.25, 2.35, 1.25, i0);
        push('keep_tower_roof_square', tx, base + 11.8 * 0.9, fz - 1.2, 0, 1.15, 1.9, 1.15, i0);
        // the walls on to either end, buttressed every third tile
        const a0 = s < 0 ? x0 - 0.5 : tx + 1.4, a1 = s < 0 ? tx - 1.4 : x1 + 0.5, len = a1 - a0;
        if (len > 0.5) {
          const n = Math.max(1, Math.round(len / 2)), wdt = len / n;
          for (let m = 0; m < n; m++) { const cx = a0 + (m + 0.5) * wdt; push('keep_wall_straight', cx, base, z0 - 0.5 + D / 2, 0, wdt / 2 * 1.002, 2.1, D / 0.96, i0); if (m % 2 === 0) push('keep_buttress', cx, base, fz + 0.4, 0, 1.1, 2.2, 1, i0); }
          roofs.push({ x0: a0, x1: a1, z0: z0 - 0.5, z1: fz, y0: base + 6.3, y1: base + 8.2 });
        }
      }
      roofs.push({ x0: gx - 3.3, x1: gx + 3.3, z0: z0 - 0.5, z1: fz - 1.0, y0: base + 7.0, y1: base + 10.6, gable: true });
    }
    // ---- what the kit does not stand on, face by face ----
    // heaps by picture: 'w' the wall's, 'c' its top's, 'k' the curtain's, 'r' the rock's top
    const heaps = {};
    let tile = 0;
    const quad = (key, pts, uv, shade, nrm, cutTo = null) => {
      const h = (heaps[key] ||= { p: [], u: [], c: [], n: [], k: [] });
      for (const k of [0, 1, 2, 0, 2, 3]) { h.p.push(...pts[k]); h.u.push(...uv[k]); const s = shade[k]; h.c.push(s, s, s); h.n.push(...nrm); h.k.push(tile % N, (tile / N) | 0, cutTo && cutTo[k] != null ? cutTo[k] : -99); }
    };
    const S = 2.4, ZUV = [[0, 0], [0, 0], [0, 0], [0, 0]];
    // (the rock's top between rooms: roughened, and darker the further it lies from any floor)
    const rough = (x, z) => (vnoise(x * 0.9, z * 0.9, w.seed + 41) - 0.5) * 0.5;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z), k = w.wall[i];
      if (!k || !built[i] || skip[i] === 1 || (k === 2 && caveMesh)) continue;
      const y0 = w.h[i] * STEP, H = y0 + Hh[i], x0 = x - 0.5, x1 = x + 0.5, z0 = z - 0.5, z1 = z + 0.5;
      const tall = Hh[i] > 1.4, L = dyn ? lowY[i] : null, top4 = [L, L, L, L], topF = [L, null, null, L];
      tile = i;
      const mass = under && k === 1 && wd && wd[i] >= 2 && tall;
      const side = k === 2 ? 'w' : k >= 3 ? 'k' : 'w';
      const cap = skip[i] === 2 ? 'g' : mass ? 'r' : k >= 3 ? 'kc' : 'c';
      const dk = under && wd ? Math.max(0.16, 1 - Math.max(0, wd[i] - 1) / 7.5) : 1;
      // (under the ground a wall cut low is dark on top, like the rock it stands in, so it is never taken for floor)
      const ts = (k === 2 ? 0.55 + 0.25 * vnoise(x * 0.8, z * 0.8, 3) : skip[i] === 2 ? 0.35 : tall ? 0.74 : under ? 0.5 : 0.85) * dk;
      const r = mass ? [rough(x0, z0), rough(x0, z1), rough(x1, z1), rough(x1, z0)] : [0, 0, 0, 0], s4 = [0, 1, 2, 3].map((q) => ts * (0.85 + r[q] * 0.5 + (mass ? 0 : 0.15)));
      quad(cap, [[x0, H + r[0], z0], [x0, H + r[1], z1], [x1, H + r[2], z1], [x1, H + r[3], z0]], [[x0 / S, z0 / S], [x0 / S, z1 / S], [x1 / S, z1 / S], [x1 / S, z0 / S]], s4, [0, 1, 0], top4);
      if (skip[i] === 2) continue;
      // (a low wall's top is edged in its own stone, a coping, lit like the rest, so a room's shape reads in the dark)
      if (cut && !tall) {
        const E = k === 2 ? 0.06 : 0.12, Y = H + 0.004, open = k === 2 ? (X, Z) => floorAt(X, Z) : (X, Z) => !built[I(X, Z)] || floorAt(X, Z);
        const edge = (pts, s) => quad('e', pts, pts.map((p) => [p[0] / S, p[2] / S]), [s, s, s, s], [0, 1, 0]);
        if (open(x, z - 1)) edge([[x0, Y, z0], [x0, Y, z0 + E], [x1, Y, z0 + E], [x1, Y, z0]], 0.75);
        if (open(x, z + 1)) edge([[x0, Y, z1 - E], [x0, Y, z1], [x1, Y, z1], [x1, Y, z1 - E]], 1);
        if (open(x - 1, z)) edge([[x0, Y, z0], [x0, Y, z1], [x0 + E, Y, z1], [x0 + E, Y, z0]], 0.75);
        if (open(x + 1, z)) edge([[x1 - E, Y, z0], [x1 - E, Y, z1], [x1, Y, z1], [x1, Y, z0]], 0.9);
      }
      // (a wall's outer face, toward rock that is not built, is the dark side of it: drawn down to its foot, dim)
      // (and where the walls are cut as the party passes, a wall beside one that may drop has its face down to that)
      const nb = (X, Z) => { const j = I(X, Z); return !w.inMap(X, Z) ? 0 : w.wall[j] ? (built[j] && skip[j] !== 1 ? (dyn ? Math.min(lowY[j], w.h[j] * STEP + Hh[j]) : w.h[j] * STEP + Hh[j]) : skip[j] === 1 ? H : -99) : w.type[j] === T.VOID ? (w.zone.kind === 'plane' || !w.enclosed ? y0 - 5 : y0) : w.h[j] * STEP; };
      let ex = nb(x + 1, z), ez = nb(x, z + 1); const vs = S, dx = ex === -99 ? 0.4 : 1, dz = ez === -99 ? 0.4 : 1;
      if (ex === -99) ex = y0; if (ez === -99) ez = y0;
      const fs = dk * (mass ? 0.8 : 1);
      if (ex < H - 0.01) { const f = ex < y0 - 1 ? 0.05 : 0.62; quad(side, [[x1, H + r[2], z1], [x1, ex, z1], [x1, ex, z0], [x1, H + r[3], z0]], [[z1 / vs, H / vs], [z1 / vs, ex / vs], [z0 / vs, ex / vs], [z0 / vs, H / vs]], [0.72 * dx * fs, 0.72 * f * dx * fs, 0.72 * f * dx * fs, 0.72 * dx * fs], [1, 0, 0], topF); }
      if (ez < H - 0.01) { const f = ez < y0 - 1 ? 0.05 : 0.62; quad(side, [[x0, H + r[1], z1], [x0, ez, z1], [x1, ez, z1], [x1, H + r[2], z1]], [[x0 / vs, H / vs], [x0 / vs, ez / vs], [x1 / vs, ez / vs], [x1 / vs, H / vs]], [dz * fs, f * dz * fs, f * dz * fs, dz * fs], [0, 0, 1], topF); }
    }
    // (the rock between the rooms is rock, not the wall's coursed blocks laid flat: where the look gives no cap of its
    // own, a fortress's tops are basalt)
    const capTex = wl.cap || (under && fam === 'fire' ? 'tex/basalt_1_c.webp' : wl.tex);
    const texFor = (key) => (key === 'w' ? wl.tex : key === 'c' || key === 'e' || key === 'r' ? capTex : key === 'k' ? cu.tex : key === 'kc' ? cu.cap || cu.tex : key === 'g' ? 'tex/dirt_3_c.webp' : wl.tex);
    for (const key in heaps) {
      const h = heaps[key], g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(h.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(h.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(h.c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(h.n, 3));
      const tint = key === 'w' || key === 'c' || key === 'r' ? wl.tint : key[0] === 'k' ? cu.tint : null;
      const mat = key === 'e' ? new THREE.MeshLambertMaterial({ map: r.tex(texFor(key)), vertexColors: true, color: new THREE.Color(wl.tint ?? 0xffffff).multiplyScalar(1.15) })
        : new THREE.MeshLambertMaterial({ map: r.tex(texFor(key)), vertexColors: true, color: key === 'r' ? new THREE.Color(tint ?? 0xffffff).multiplyScalar(0.8) : tint ?? 0xffffff });
      if (dyn) { g.setAttribute('aCut', new THREE.Float32BufferAttribute(h.k, 3)); cutMat(mat, out.focus); }
      const m = new THREE.Mesh(g, mat);
      m.matrixAutoUpdate = false; m.frustumCulled = !dyn; land.add(m);
    }
    // the roofs over the cathedral: a ridge along x, its slopes in roof tiles, the gable ends in the wall's stone
    if (roofs.length) {
      const P = [], U = [], C = [], K = [], B = [];
      for (const R of roofs) {
        const zm = (R.z0 + R.z1) / 2, a = [[R.x0, R.y0, R.z0], [R.x1, R.y0, R.z0], [R.x1, R.y1, zm], [R.x0, R.y1, zm]], c2 = [[R.x0, R.y0, R.z1], [R.x0, R.y1, zm], [R.x1, R.y1, zm], [R.x1, R.y0, R.z1]];
        // (a roof goes whole when the walls under it are cut for the camera)
        for (const [q, sh] of [[a, 0.62], [c2, 1]]) for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); U.push(q[k][0] / 2, (q[k][1] + q[k][2]) / 2); C.push(sh, sh, sh); K.push((R.x0 + R.x1) / 2, zm, dyn ? -10 : -99); B.push(0, 0); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
      g.setAttribute('aCut', new THREE.Float32BufferAttribute(K, 3)); g.setAttribute('aBox', new THREE.Float32BufferAttribute(B, 2));
      const m = new THREE.Mesh(g, cutMat(new THREE.MeshLambertMaterial({ map: r.tex('tex/roof_1_c.webp'), vertexColors: true, side: THREE.DoubleSide }), out.focus, true));
      m.frustumCulled = false; land.add(m);
    }
    out.wallH = Hh;
    out.wallTint = (key) => { const t = /^keep_tower|^keep_wall|crenel|keep_buttress/.test(key) ? cu.tint ?? toneOf(cu.tex) : /^(crypt|fort)_/.test(key) ? wl.tint ?? toneOf(wl.tex) : null; return t; };
  }

  // ---- a cave's rock: one mesh over all of it near a floor, three points to a tile, roughened ----
  if (w.wall && (w.zone.kind === 'cave' || w.zone.kind === 'delve') && out.wallH) {
    const Hh = out.wallH, wl = look.wall || { tex: 'tex/stone_c.webp', h: 2.4 }, b = w.bounds, s = 3, seed = w.seed || 1;
    const X0 = b.x0 - 1, Z0 = b.z0 - 1, X1 = b.x1 + 1, Z1 = b.z1 + 1, nx = (X1 - X0 + 1) * s + 1;
    const floorT = (x, z) => w.inMap(x, z) && !w.wall[I(x, z)] && w.type[I(x, z)] !== T.VOID;
    const rockT = (x, z) => w.inMap(x, z) && w.wall[I(x, z)] === 2 && Hh[I(x, z)] > 0;
    const vid = new Map(), P = [], C = [], U = [], idx = [];
    const vert = (gx, gz) => {
      const key = gz * nx + gx; let v = vid.get(key); if (v != null) return v;
      const wx = X0 - 0.5 + gx / s, wz = Z0 - 0.5 + gz / s;
      const xs = gx % s === 0 ? [X0 + gx / s - 1, X0 + gx / s] : [X0 + Math.floor(gx / s)], zs = gz % s === 0 ? [Z0 + gz / s - 1, Z0 + gz / s] : [Z0 + Math.floor(gz / s)];
      let fh = 1e9, top = 1e9, base = 0;
      for (const x of xs) for (const z of zs) {
        if (floorT(x, z)) fh = Math.min(fh, w.h[I(x, z)] * STEP);
        else if (rockT(x, z)) { top = Math.min(top, w.h[I(x, z)] * STEP + Hh[I(x, z)]); base = w.h[I(x, z)] * STEP; }
      }
      let X = wx, Z = wz, y, c;
      if (fh < 1e9) { y = fh; c = 0.5; }
      else {
        if (top > 1e8) top = base + wl.h;
        const n = vnoise(wx * 1.4, wz * 1.4, seed + 51), n2 = vnoise(wx * 0.5 + 9, wz * 0.5, seed + 52);
        y = top + (n - 0.5) * 0.55 + (n2 - 0.5) * 0.4;
        X += (vnoise(wx * 2.1, wz * 2.1, seed + 53) - 0.5) * 0.36; Z += (vnoise(wx * 2.1 + 5, wz * 2.1, seed + 54) - 0.5) * 0.36;
        c = 0.78 + n * 0.22;
      }
      v = P.length / 3; P.push(X, y, Z); C.push(c, c, c); U.push(X * 0.4, Z * 0.4); vid.set(key, v);
      return v;
    };
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      if (!rockT(x, z)) continue;
      const gx0 = (x - X0) * s, gz0 = (z - Z0) * s;
      for (let a = 0; a < s; a++) for (let c2 = 0; c2 < s; c2++) {
        const A = vert(gx0 + a, gz0 + c2), B = vert(gx0 + a, gz0 + c2 + 1), Cc = vert(gx0 + a + 1, gz0 + c2 + 1), Dd = vert(gx0 + a + 1, gz0 + c2);
        idx.push(A, B, Cc, A, Cc, Dd);
      }
      // drips off its lip, where it stands its height over a floor
      if (Hh[I(x, z)] > 1.4) for (const [dx, dz] of D4) if (floorT(x + dx, z + dz) && ((x * 7 + z * 13 + dx * 3) % 5 === 0)) mods.push({ key: (x + z) % 2 ? 'cave_stalactite_a' : 'cave_stalactite_b', x: x + dx * 0.24, y: w.h[I(x, z)] * STEP + Hh[I(x, z)] - 0.1, z: z + dz * 0.24, rot: Math.atan2(dx, dz), sx: 0.8, sy: 0.75 + ((x * 3 + z) % 4) * 0.12, sz: 0.8, cut: null });
    }
    if (idx.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, rockMat(new THREE.MeshLambertMaterial({ map: r.tex(wl.tex), vertexColors: true, color: wl.tint ?? 0xffffff })));
      m.matrixAutoUpdate = false; land.add(m);
    }
  }

  // ---- the fire underfoot, and its glow on the ground beside it ----
  {
    const p = [], gp = [], gc = [], b = w.bounds;
    for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) {
      const i = I(x, z);
      if (w.type[i] === T.LAVA) { const y = w.h[i] * STEP + 0.3; p.push(x - 0.5, y, z - 0.5, x - 0.5, y, z + 0.5, x + 0.5, y, z + 0.5, x - 0.5, y, z - 0.5, x + 0.5, y, z + 0.5, x + 0.5, y, z - 0.5); continue; }
      if (w.type[i] === T.VOID || w.wall?.[i]) continue;
      // (a tile of ground beside the fire glows on the side toward it)
      const y = w.h[i] * STEP + 0.04;
      for (const [dx, dz] of D4) {
        const j = I(x + dx, z + dz);
        if (!w.inMap(x + dx, z + dz) || w.type[j] !== T.LAVA) continue;
        // (a strip along the side toward the fire, fading over half the tile)
        const ox = dx ? 0.5 * dx : 0, oz = dz ? 0.5 * dz : 0, px = dz ? 0.5 : 0, pz = dx ? 0.5 : 0, ix = -dx * 0.55, iz = -dz * 0.55;
        const e = [[x + ox - px, z + oz - pz], [x + ox + px, z + oz + pz], [x + ox + px + ix, z + oz + pz + iz], [x + ox - px + ix, z + oz - pz + iz]], hot = [1, 1, 0, 0];
        for (const k of [0, 1, 2, 0, 2, 3]) { gp.push(e[k][0], y, e[k][1]); const v = hot[k] * 0.3; gc.push(v, v * 0.3, v * 0.07); }
      }
    }
    if (p.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uNoise: shared.uNoise, uTime: shared.uTime }, vertexShader: LAVA_VERT, fragmentShader: LAVA_FRAG }));
      m.frustumCulled = false; land.add(m);
      if (gp.length) {
        const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); g2.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
        const m2 = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
        m2.frustumCulled = false; m2.renderOrder = 2; land.add(m2);
      }
      // its glow on what stands near: a light at every tenth tile or so of its shore
      let n = w.lights.some((l) => l.lava) ? 99 : 0;
      for (let z = b.z0; z <= b.z1; z += 5) for (let x = b.x0; x <= b.x1; x += 5) if (w.type[I(x, z)] === T.LAVA && n++ < 80) w.lights.push({ x, y: w.h[I(x, z)] * STEP + 1.2, z, color: 0xff5a18, reach: 9, power: 1.1, bare: true, lava: true });
    }
  }

  // ---- the furniture ----
  const fam = familyOf(w), plc = placeOf(w);
  const things = [...w.kit];
  if (w.waystone) things.push({ k: 'waystone', x: w.waystone.x, z: w.waystone.z });
  // (a torch or a lamp beside a wall that stands its height is a sconce on that wall)
  if (out.wallH && plc !== 'open') for (const p of things) {
    if ((p.k !== 'torch' && p.k !== 'lamp') || p.face || p.wall) continue;
    for (const [dx, dz] of D4) { const j = I(Math.round(p.x) + dx, Math.round(p.z) + dz); if (w.wall?.[j] && out.wallH[j] > 1.4) { p.wall = [dx, dz]; break; } }
  }
  const rotOf = (p, o = {}) => (p.wall ? Math.atan2(-p.wall[0], -p.wall[1]) : p.face ? Math.atan2(-p.face[0], -p.face[1]) : p.axis ? (p.axis === 'z' ? Math.PI / 2 : 0) : p.turn != null ? p.turn * Math.PI / 2 : p.rot != null ? p.rot : o.spin ? (p.x * 12.9898 + p.z * 78.233) % 6.28 : 0) + (o.rot || 0);
  const glowHex = (p) => (/crystal|shroom|warp|waystone|portal|shard|void/.test(p.k + (p.key || '')) ? look.glow || 0x9ad0ff : look.fire || 0xffa040);
  const scaleOf = (p, o, native) => {
    let sx = (o.s || 1) * (o.sx || 1), sy = (o.s || 1) * (o.sy || 1), sz = o.s || 1;
    if (o.fit && p.h && native) { sy = p.h / native.y * (o.fit === 1 ? 1 : o.fit); sx = sz = Math.min(1.15, Math.max(0.8, sy)); }
    if (o.max && native && native.y * sy > o.max) { const k = o.max / (native.y * sy); sx *= k; sy *= k; sz *= k; }
    const s = p.s || 1;
    return [sx * s * (p.sx || 1), sy * s * (p.sy || 1), sz * s * (p.sz || 1)];
  };
  const yOf = (p, o) => (p.ay != null ? p.ay : yAt(p.x, p.z) + (o.y || 0) + (p.y || 0));
  const lay = (list, geo, mats, o, native, key) => {
    const im = new THREE.InstancedMesh(geo, mats, list.length);
    list.forEach((p, n) => {
      const [sx, sy, sz] = scaleOf(p, o, native);
      q.setFromAxisAngle(Y, rotOf(p, o));
      im.setMatrixAt(n, m4.compose(at.set(p.x, yOf(p, o), p.z), q, sc.set(sx, sy, sz)));
    });
    r.cells.put(cellInstances(im));                         // (cut by where they stand, so only those in view are drawn)
  };
  // one thing on its own, which goes see-through when somebody stands behind it (a way out, the waystone, a bell)
  const own = (p, geo, mats, o, native) => {
    const solid = mats.map((m) => { if (!m.userData.glow) return m; const c = m.clone(); c.color.setHex(glowHex(p)); return c; });
    const ghost = solid.map((m) => { const c = m.clone(); c.transparent = true; c.opacity = 0.25; c.depthWrite = false; return c; });
    const mesh = new THREE.Mesh(geo, solid), [sx, sy, sz] = scaleOf(p, o, native);
    mesh.position.set(p.x, yOf(p, o), p.z); mesh.rotation.y = rotOf(p, o); mesh.scale.set(sx, sy, sz);
    land.add(mesh);
    const size = geo.boundingBox.getSize(new THREE.Vector3());
    r.faders.push({ x: p.x, z: p.z, r: Math.max(size.x * sx, size.z * sz) / 2, h: size.y * sy, on: 0, show: () => { mesh.material = solid; }, hide: () => { mesh.material = ghost; } });
    return mesh;
  };
  // ---- the bells: each hangs where the story left it until it is taken (and in the Hollow, once they are hung) ----
  const bellNow = () => {
    const st = (typeof window !== 'undefined' && window.game?.st) || null, f = st?.story?.flags || {}, it = st?.story?.items || {}, hung = !!st?.flags?.bells;
    const taken = (d) => hung || !!(f['bell_' + d] || it['bell_' + d] || (d === 'west' && (it.bell_west_cracked || f.bell_west_cracked)));
    return { hung, taken };
  };
  const bellShown = (p, s) => (p.bell ? !s.taken(p.bell) : p.hung ? s.hung : p.brought ? s.taken(p.brought) && !s.hung : true);
  loadCatalog().then((cat) => {
    if (!ok()) return;
    const groups = new Map();
    for (const p of things) {
      const pick = kitPick(p, w, fam, plc);
      if (!pick || !cat.has(pick[0])) continue;
      const e = cat.get(pick[0]);
      // (its shadow: a blob as big as the piece stands on, for whatever stands up off the ground)
      if (e.blocks !== false && !/grate|rail$|web|curtain|island|stones|pool|drift|dune|jetty|bridge|sconce|chains/.test(pick[0]) && !p.ay) {
        const [sx, , sz] = scaleOf(p, pick[1], null);
        shade.push([p.x, p.z, yAt(p.x, p.z), e.size[0] * sx * 1.25 + 0.3, e.size[2] * sz * 1.25 + 0.3, rotOf(p, pick[1])]);
      }
      const solo = pick[1].own || p.own || p.bell || p.hung || p.brought;
      const gk = pick[0] + '|' + JSON.stringify(pick[1]) + (solo ? '|' + groups.size : '');
      if (!groups.has(gk)) groups.set(gk, { key: pick[0], o: pick[1], list: [], solo });
      groups.get(gk).list.push(p);
    }
    for (const g of groups.values()) loadKit(g.key).then((m) => {
      if (!ok() || !m) return;
      if (g.solo) {
        for (const p of g.list) {
          const mesh = own(p, m.geo, m.mats, g.o, m.size);
          if (p.bell || p.hung || p.brought) { out.bells.push({ p, mesh }); mesh.visible = bellShown(p, bellNow()); }
        }
        return;
      }
      const mats = m.mats.map((x) => { if (!x.userData.glow) return x; const c = x.clone(); c.color.setHex(glowHex(g.list[0])); return c; });
      lay(g.list, m.geo, mats, g.o, m.size, g.key);
    });
    flat();
  });

  // ---- the walls' own pieces of the kit ----
  if (mods.length) {
    const by = new Map();
    for (const p of mods) { if (!by.has(p.key)) by.set(p.key, []); by.get(p.key).push(p); }
    for (const [key, list] of by) loadKit(key).then((m) => {
      if (!ok() || !m) return;
      const g = shareGeo(m.geo), ac = new Float32Array(list.length * 3), ab = new Float32Array(list.length * 2);
      const im = new THREE.InstancedMesh(g, null, list.length);
      list.forEach((p, n) => {
        q.setFromAxisAngle(Y, p.rot);
        im.setMatrixAt(n, m4.compose(at.set(p.x, p.y, p.z), q, sc.set(p.sx, p.sy, p.sz)));
        ac[n * 3] = p.cut ? p.cut[0] : 0; ac[n * 3 + 1] = p.cut ? p.cut[1] : 0; ac[n * 3 + 2] = p.cut ? p.cut[2] : -99;
        if (p.box) { ab[n * 2] = p.box[0]; ab[n * 2 + 1] = p.box[1]; }
      });
      g.setAttribute('aCut', new THREE.InstancedBufferAttribute(ac, 3)); g.setAttribute('aBox', new THREE.InstancedBufferAttribute(ab, 2));
      const tint = out.wallTint?.(key), shell = !MASS.test(key);
      im.material = m.mats.map((x) => { const c = x.clone(); if (!x.userData.glow) { if (tint != null) c.color.set(tint).lerp(WHITE, 0.3); c.color.multiplyScalar(1.25); } return cutMat(c, out.focus, shell); });
      r.cells.put(cellInstances(im));
    });
  }
  // ---- the shadows: under each piece, and along the wall's foot ----
  function flat() {
    if (!ok()) return;
    const decal = (list, tex, plane) => {
      if (!list.length) return;
      const im = new THREE.InstancedMesh(plane, new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.55, fog: false, polygonOffset: true, polygonOffsetFactor: -2 }), list.length);
      list.forEach(([x, z, y, sx, sz, rot], n) => { q.setFromAxisAngle(Y, rot); im.setMatrixAt(n, m4.compose(at.set(x, y + 0.03, z), q, sc.set(sx, 1, sz))); });
      im.renderOrder = 1; r.cells.put(cellInstances(im));
    };
    decal(shade, blobTexture(), new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
    decal(bands, bandTexture(), new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5));
  }

  // ---- names over the ways out: on the ground of the way in, a little in from the edge ----
  for (const e of w.exits) {
    const z = zoneOf(e.depth ? 'longdark@' + e.depth : e.to), l = label(z.name, { size: 34, color: '#cfe6ff' });
    const sx = e.spawn?.x ?? e.x, sz = e.spawn?.z ?? e.z, lx = e.x + (sx - e.x) * 0.45, lz = e.z + (sz - e.z) * 0.45;
    const gx = w.walkable(Math.round(lx), Math.round(lz)) ? lx : sx, gz = w.walkable(Math.round(lx), Math.round(lz)) ? lz : sz;
    l.position.set(gx, yAt(gx, gz) + 3.0, gz); land.add(l);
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
    for (let k = 0; k < nPool; k++) { const l = lamp(0xffffff, 0, 9, 1.5); land.add(l); out.pool.push({ l, cur: null, k: 0 }); }
    if (look.lamp) { out.lamp = lamp(0xffd8a8, look.lamp * 4.2, 14, 1.2, 3); land.add(out.lamp); }
  }
  out.tick = (dt) => {
    out.t += dt;
    const t = out.t, tg = r.target;
    out.focus.value.set(tg.x, tg.y, tg.z, r.fight ? 9 : 7);
    if (out.bells.length && (out.bellT = (out.bellT || 0) - dt) <= 0) { out.bellT = 0.5; const s = bellNow(); for (const B of out.bells) B.mesh.visible = bellShown(B.p, s); }
    if (out.lamp) out.lamp.position.set(tg.x + 0.6, tg.y + 2.6, tg.z + 0.6);
    // (the flames near the view flicker; those far off are not drawn, so are let be)
    for (const L of out.lights) if (L.s && Math.abs(L.x - tg.x) < 40 && Math.abs(L.z - tg.z) < 40) L.s.scale.setScalar(L.reach * (dark ? 0.3 : 0.22) * (0.92 + 0.06 * Math.sin(t * 8 + L.ph) + 0.04 * Math.sin(t * 19 + L.ph * 2)));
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
