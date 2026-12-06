// What a skill leaves on the field after it has landed: ground that works on whoever starts a turn there (a zone),
// and walls nobody walks through. Battle keeps the lists (b.zones, b.walls); this draws them and counts them down.
// A zone: { owner, side, el, pow, st, heal, turns, tiles: [{x,z}], raw } (raw: its maker's strength when it was laid).
// A wall: { owner, x, z, turns, mesh }.
import * as THREE from 'three';
import { palOf } from '../gfx/fx.js';

const K = (x, z) => x + ',' + z;
// ---- the walls themselves: a piece of its own for each kind, built from the ground up (scale.y rises from nothing as
// it goes up, and sinks back as it goes). The kind is the skill's own where it has one, else its school's.
//   ice: crystal slabs · earth: a rampart of rubble · spear: stakes leaning out at them · threshold: an arch with a
//   light in it (no letters) · jelly: a mass you can see into · fire: charred logs with the flames over them (show.js)
const WALL_OF = { ice_wall: 'ice', earthen_wall: 'earth', stone_wall: 'earth', spear_wall: 'spear', the_threshold: 'threshold', gelatinous_wall: 'jelly' };
export const wallKind = (sk) => WALL_OF[sk.id] || { cold: 'ice', acid: 'jelly', poison: 'jelly', holy: 'threshold', light: 'threshold', fire: 'fire' }[sk.el] || (sk.el && sk.el !== 'earth' && sk.el !== 'phys' ? 'threshold' : 'earth');
let KIT = null;
function kit() {
  if (KIT) return KIT;
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
  KIT = {
    shard: new THREE.OctahedronGeometry(0.5, 0), rock: new THREE.DodecahedronGeometry(0.5, 0), stake: new THREE.CylinderGeometry(0.035, 0.05, 1, 6), tip: new THREE.ConeGeometry(0.06, 0.18, 6),
    post: new THREE.BoxGeometry(0.16, 1, 0.16), arch: new THREE.TorusGeometry(0.34, 0.06, 6, 14, Math.PI), veil: new THREE.CircleGeometry(0.34, 18, 0, Math.PI), blob: new THREE.SphereGeometry(0.5, 14, 10), log: new THREE.CylinderGeometry(0.07, 0.08, 0.8, 7),
    ice: std({ color: 0xbfe8ff, emissive: 0x3a8ad8, emissiveIntensity: 0.45, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.82, flatShading: true }),
    earth: std({ color: 0x8a7a64, flatShading: true }), earth2: std({ color: 0x6a5c4a, flatShading: true }),
    wood: std({ color: 0x6a4a2a }), steel: std({ color: 0xcfd6dc, metalness: 0.7, roughness: 0.35 }),
    stone: std({ color: 0xd8d0c0, flatShading: true }), gold: std({ color: 0xffd880, emissive: 0xffb040, emissiveIntensity: 0.9 }),
    veilMat: new THREE.MeshBasicMaterial({ color: 0xfff0b0, transparent: true, opacity: 0.32, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    jelly: std({ color: 0x6ad8ff, emissive: 0x1a6aa8, emissiveIntensity: 0.5, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false }),
    jellyCore: std({ color: 0xb4f0ff, emissive: 0x3ab0e0, emissiveIntensity: 0.6, transparent: true, opacity: 0.5, depthWrite: false }),
    char: std({ color: 0x2a1c14, emissive: 0x6a1a04, emissiveIntensity: 0.6 }),
  };
  return KIT;
}
// one tile of wall, its base at y 0; along: the wall's run ([1,0] or [0,1]), out: the way it faces (away from its maker)
function wallPiece(kind, along, out, seed) {
  const K2 = kit(), g = new THREE.Group(), rnd = (i) => { const v = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  const add = (geo, mat, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; };
  const A = (t) => [along[0] * t, along[1] * t];
  if (kind === 'ice') {
    for (let i = 0; i < 3; i++) { const [x, z] = A((i - 1) * 0.27 + (rnd(i) - 0.5) * 0.08), h = 0.95 + rnd(i + 3) * 0.55; add(K2.shard, K2.ice, x, h * 0.5, z, 0.34, h, 0.24, (rnd(i + 6) - 0.5) * 0.25, rnd(i + 9) * 3, (rnd(i + 12) - 0.5) * 0.25); }
  } else if (kind === 'earth') {
    for (let i = 0; i < 6; i++) { const [x, z] = A((i % 3 - 1) * 0.3 + (rnd(i) - 0.5) * 0.1), r = 0.28 + rnd(i + 2) * 0.16, y = i < 3 ? r * 0.7 : 0.45 + r * 0.6; add(K2.rock, i % 2 ? K2.earth : K2.earth2, x + out[0] * (rnd(i + 5) - 0.5) * 0.2, y, z + out[1] * (rnd(i + 5) - 0.5) * 0.2, r * 1.6, r * 1.3, r * 1.5, rnd(i + 7) * 3, rnd(i + 8) * 3, 0); }
  } else if (kind === 'spear') {
    // stakes leaning out toward whoever comes, steel at the tips
    const lean = 0.5, ax = -out[1], az = out[0];
    for (let i = 0; i < 5; i++) {
      const [x, z] = A((i - 2) * 0.19), h = 1.05 + rnd(i) * 0.25, s = add(K2.stake, K2.wood, x, h * 0.45, z, 1, h, 1);
      s.rotateOnWorldAxis(new THREE.Vector3(ax, 0, az), lean + (rnd(i + 4) - 0.5) * 0.15);
      const tip = new THREE.Mesh(K2.tip, K2.steel); tip.position.set(0, 0.55, 0); tip.scale.set(1, 1 / h, 1); s.add(tip);
      s.position.x += out[0] * 0.18; s.position.z += out[1] * 0.18;
    }
    for (let i = 0; i < 2; i++) { const [x, z] = A((i - 0.5) * 0.5); add(K2.rock, K2.earth2, x, 0.08, z, 0.3, 0.16, 0.3); }
  } else if (kind === 'threshold') {
    const ry = along[0] ? 0 : Math.PI / 2;
    for (const t of [-0.34, 0.34]) { const [x, z] = A(t); add(K2.post, K2.stone, x, 0.55, z, 1, 1.1, 1); }
    add(K2.arch, K2.gold, 0, 1.1, 0, 1, 1, 1, 0, ry, 0);
    add(K2.veil, K2.veilMat, 0, 1.1, 0, 0.92, 1.6, 1, 0, ry, 0).renderOrder = 2;
    const sill = add(K2.post, K2.stone, 0, 0.04, 0, 1, 0.08, 1); sill.scale.set(along[0] ? 5.2 : 1, 0.08, along[1] ? 5.2 : 1);
  } else if (kind === 'jelly') {
    add(K2.blob, K2.jelly, 0, 0.5, 0, 0.98, 1.0, 0.86).renderOrder = 3;
    for (let i = 0; i < 3; i++) add(K2.blob, K2.jellyCore, (rnd(i) - 0.5) * 0.4, 0.3 + rnd(i + 3) * 0.5, (rnd(i + 6) - 0.5) * 0.4, 0.16 + rnd(i + 9) * 0.1, 0.16 + rnd(i + 9) * 0.1, 0.16 + rnd(i + 9) * 0.1).renderOrder = 2;
  } else {
    for (let i = 0; i < 3; i++) { const [x, z] = A((i - 1) * 0.26); add(K2.log, K2.char, x, 0.1 + (i % 2) * 0.08, z, 1, 1, 1, Math.PI / 2, (along[0] ? Math.PI / 2 : 0) + (rnd(i) - 0.5) * 0.7, 0); }
  }
  g.traverse((o) => { if (o.isMesh) o.userData.hull = true; });
  return g;
}

// Ground that works on whoever stands there wears its own look, tile by tile: a stain in its school's colour (four
// blotches, so a patch of them reads as one uneven spill, not as a range lit for aiming), with what it is made of
// over it (show.js: flames, frost, a pool, motes). Never the targeting tiles: those are for choosing.
let BLOTS = null;
function blots() {
  if (BLOTS) return BLOTS;
  BLOTS = [0, 1, 2, 3].map((v) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = 64;
    const c = cv.getContext('2d'), rnd = (i) => { const x = Math.sin(v * 91.7 + i * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < 9; i++) {
      const x = 32 + (rnd(i) - 0.5) * 30, y = 32 + (rnd(i + 20) - 0.5) * 30, r = 14 + rnd(i + 40) * 16, g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${0.5 + rnd(i + 60) * 0.3})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
  return BLOTS;
}
const GLOWS = new Set(['fire', 'holy', 'light', 'arcane', 'storm', 'cold']);
function zoneKind(r, el, heal, v) {
  const key = `zone:${el}:${heal ? 'h' : 'x'}:${v}`;
  if (!r.hlMats[key]) {
    const P = palOf(el), glow = GLOWS.has(el) || heal;
    r.hlMats[key] = new THREE.MeshBasicMaterial({ color: heal ? 0x8affc8 : glow ? P.mid : P.edge, map: blots()[v], transparent: true, opacity: heal ? 0.42 : glow ? 0.55 : 0.7, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending });
  }
  return key;
}
export function drawZones(b) {
  b.r.clearHighlights('!zone');
  for (const z of b.zones) {
    const el = z.el || (z.heal ? 'light' : 'shadow'), by = [[], [], [], []];
    for (const t of z.tiles) by[(t.x * 3 + t.z * 5) & 3].push(t);
    by.forEach((ts, v) => { if (ts.length) b.r.highlight(ts, zoneKind(b.r, el, z.heal, v), '!zone'); });
  }
  drawEdges(b);
}
// A thin border round each patch in its layer's colour (the party's blue, the dead's red), just inside the tiles, so
// whose ground it is reads at a glance and it never looks like the cursor's highlight.
const EDGE = { party: 0x6aa8ff, foe: 0xff4a3a };
let edgeMat = null;
function drawEdges(b) {
  if (b.zoneEdge) { b.zoneEdge.parent?.remove(b.zoneEdge); b.zoneEdge.geometry.dispose(); b.zoneEdge = null; }
  const pos = [], col = [], W = 0.06, IN = 0.47;
  for (const z of b.zones) {
    const set = new Set(z.tiles.map((t) => K(t.x, t.z))), c = new THREE.Color(EDGE[z.side] || 0xffffff);
    for (const t of z.tiles) {
      const y = b.w.y(t.x, t.z) + 0.05;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        if (set.has(K(t.x + dx, t.z + dz))) continue;
        // a strip along that side: from IN-W to IN out from the middle, the tile's length (a little short at open ends)
        const a = IN - W, o = IN, l = 0.5, q = (u, v) => dx ? [t.x + dx * u, y, t.z + v] : [t.x + v, y, t.z + dz * u];
        const p1 = q(a, -l), p2 = q(o, -l), p3 = q(o, l), p4 = q(a, l);
        pos.push(...p1, ...p2, ...p3, ...p1, ...p3, ...p4);
        for (let i = 0; i < 6; i++) col.push(c.r, c.g, c.b);
      }
    }
  }
  if (!pos.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  edgeMat ||= new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(g, edgeMat); m.renderOrder = 3; m.frustumCulled = false;
  b.r.scene.add(m); b.zoneEdge = m;
}
export function addZone(b, u, sk, tiles) {
  const Z = sk.zone, raw = Math.max(u.s.atk, u.s.mag);
  // (one patch of ground from one skill of one caster: laid again, it is the new one)
  b.zones = b.zones.filter((z) => !(z.owner === u.id && z.id === sk.id));
  b.zones.push({ id: sk.id, name: sk.name, owner: u.id, side: u.side, el: Z.el, pow: Z.pow, st: Z.st, heal: !!Z.heal, turns: Z.turns + (u.s.ks?.linger ? 1 : 0), tiles: tiles.filter((t) => b.w.walkable(t.x, t.z)), raw, dp: 1 + (u.s.dotPct || 0) / 100 });
  drawZones(b);
}
export const zonesAt = (b, x, z) => b.zones.filter((q) => q.tiles.some((t) => t.x === x && t.z === z));

export function addWall(b, u, sk, tiles) {
  const kind = wallKind(sk), el = { ice: 'cold', jelly: 'acid', threshold: 'holy', fire: 'fire', spear: 'phys', earth: 'earth' }[kind];
  const along = tiles.length > 1 ? (tiles[0].x !== tiles[1].x ? [1, 0] : [0, 1]) : Math.abs(tiles[0].x - u.x) >= Math.abs(tiles[0].z - u.z) ? [0, 1] : [1, 0];
  tiles.forEach((t, i) => {
    const dx = t.x - u.x, dz = t.z - u.z, out = along[0] ? [0, Math.sign(dz) || 1] : [Math.sign(dx) || 1, 0];
    const mesh = wallPiece(kind, along, out, t.x * 7.31 + t.z * 3.17 + i);
    mesh.position.set(t.x, b.w.y(t.x, t.z), t.z);
    mesh.scale.y = 0.02; mesh.userData.grow = 1; mesh.userData.delay = i * 0.06;
    b.r.units.add(mesh);
    b.walls.push({ owner: u.id, x: t.x, z: t.z, turns: sk.wall.turns, mesh, kind, el });
    // it comes up out of the ground: a puff of what it is made of
    b.r.fx?.dust?.({ x: t.x, y: b.w.y(t.x, t.z) + 0.05, z: t.z }, 5, 0.8, kind === 'ice' ? 0xcfeeff : kind === 'jelly' ? 0x8ad8ff : kind === 'threshold' ? 0xffe8b0 : 0xa89878);
  });
  b.wallSet = new Set(b.walls.map((w) => K(w.x, w.z)));
}
// it goes back into the ground (tick sinks it; the shared pieces are kept for the next)
function dropWall(b, w) {
  w.mesh.userData.sink = 1;
  (b.sinking ||= []).push(w);
  b.r.fx?.dust?.({ x: w.x, y: b.w.y(w.x, w.z) + 0.05, z: w.z }, 6, 0.9, w.kind === 'ice' ? 0xcfeeff : 0xa89878);
}
/** The start of a unit's turn: what it laid is a turn older, and what has run out (or outlived its maker) goes. */
export function age(b, u) {
  for (const z of b.zones) if (z.owner === u.id) z.turns--;
  for (const w of b.walls) if (w.owner === u.id) w.turns--;
  const live = new Set(b.units.filter((o) => o.alive).map((o) => o.id));
  if (b.zones.some((z) => z.turns <= 0 || !live.has(z.owner))) { b.zones = b.zones.filter((z) => z.turns > 0 && live.has(z.owner)); drawZones(b); }
  if (b.walls.some((w) => w.turns <= 0 || !live.has(w.owner))) {
    for (const w of b.walls) if (w.turns <= 0 || !live.has(w.owner)) dropWall(b, w);
    b.walls = b.walls.filter((w) => w.turns > 0 && live.has(w.owner));
    b.wallSet = new Set(b.walls.map((w) => K(w.x, w.z)));
  }
}
export function tick(b, dt) {
  for (const w of b.walls) {
    const u = w.mesh.userData;
    if (u.delay > 0) { u.delay -= dt; continue; }
    if (w.mesh.scale.y < 1) { const k = Math.min(1, w.mesh.scale.y + dt * 4.5); w.mesh.scale.y = k; w.mesh.scale.x = w.mesh.scale.z = 0.85 + 0.15 * k + (k < 1 ? 0.06 * Math.sin(k * Math.PI) : 0); }
    else if (w.kind === 'jelly') {
      // the jelly never quite sits still: its mass squashes and swells, each a little out of step with the next
      const c = w.mesh.children[0], t = performance.now() / 1000 * 2.6 + w.x * 1.3 + w.z * 0.7;
      if (c) { const s0 = (c.userData.s0 ||= c.scale.clone()), q = Math.sin(t) * 0.05; c.scale.set(s0.x * (1 + q), s0.y * (1 - q * 1.2), s0.z * (1 + q)); }
    }
  }
  if (b.sinking?.length) {
    for (const w of b.sinking) { w.mesh.scale.y = Math.max(0, w.mesh.scale.y - dt * 3); w.mesh.position.y = b.w.y(w.x, w.z) - (1 - w.mesh.scale.y) * 0.1; if (w.mesh.scale.y <= 0) b.r.units.remove(w.mesh); }
    b.sinking = b.sinking.filter((w) => w.mesh.scale.y > 0);
  }
}
export function clear(b) {
  for (const w of [...b.walls, ...(b.sinking || [])]) b.r.units.remove(w.mesh);
  b.sinking = [];
  b.walls = []; b.zones = []; b.wallSet = new Set();
  b.r.clearHighlights('!zone'); b.r.clearHighlights('!held');
  drawEdges(b);
}
