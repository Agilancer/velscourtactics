// The figures: real models by key from assets/models/manifest.json (docs/MODELS.md), and box stand-ins for the few
// that have none yet (the dead of the four lands, and whoever minds a recruit's shop once they've joined).
// A stand-in is a Group whose userData.parts names the limbs, so one animator drives them all; it is only ever
// built for a key the manifest lacks. To swap in a real model: put the .glb in assets/models/ and name it in the
// manifest under the same key. Nothing else changes.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { CLASSES } from '../data/classes.js';
import { fitGear, holdGear, stowProps, carryStowed } from './gear.js';
import { bankClips, mxClips, dress } from './clipbank.js';
import { dyeBody } from './dye.js';
import { makeSkirt, mendLegs } from './skirt.js';
import { makeGait } from './gait.js';
import { makeCloth } from './cloth.js';
import { lamp as wishLamp } from './lamps.js';

const mats = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, ...opts }));
  return mats.get(key);
}
const geos = new Map();
const G = (key, make) => { if (!geos.has(key)) geos.set(key, make()); return geos.get(key); };
const box = (w, h, d) => G(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d));
const cyl = (rt, rb, h, n = 8) => G(`c${rt},${rb},${h},${n}`, () => new THREE.CylinderGeometry(rt, rb, h, n));
const sph = (r, n = 10) => G(`s${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.max(6, n - 2)));
const cone = (r, h, n = 8) => G(`k${r},${h},${n}`, () => new THREE.ConeGeometry(r, h, n));

function part(geo, color, x = 0, y = 0, z = 0, opts) {
  const m = new THREE.Mesh(geo, mat(color, opts));
  m.position.set(x, y, z);
  return m;
}
const grp = (x = 0, y = 0, z = 0, ...kids) => { const g = new THREE.Group(); g.position.set(x, y, z); for (const k of kids) g.add(k); return g; };

const SKIN = [0xd8b89a, 0xb88a66, 0x8a5e40, 0xe6cbb0];
const STEEL = 0x8f98a6, DARK = 0x1a1220, WOOD = 0x5a3c24, GOLD = 0xc9a24a, BONE = 0xd8d0b8;

// How each class dresses. body/trim are cloth and metal; hat and held are the silhouette hooks.
const KIT = {
  paladin: { body: 0x8f98a6, trim: 0x2a3a6a, hat: 'helm', held: 'mace', shield: 0x2a3a6a, cape: 0x2a3a6a },
  ranger: { body: 0x3e5a34, trim: 0x6a4a2a, hat: 'hood', held: 'bow' },
  wizard: { body: 0x7a3a1c, trim: 0xc9a24a, hat: 'point', held: 'staff', robe: true },
  necromancer: { body: 0x2a1c3a, trim: 0xd8d0b8, hat: 'hood', held: 'wand', robe: true },
  barbarian: { body: 0x7a4a2a, trim: 0xb8c8d8, hat: 'horns', held: 'axe', bare: true },
  dragoon: { body: 0x3a5a8a, trim: 0x8f98a6, hat: 'spike', held: 'spear', cape: 0x1c2c4a },
  totem_master: { body: 0x2e6a56, trim: 0xb07a3a, hat: 'mask', held: 'staff' },
  death_knight: { body: 0x2a2e3a, trim: 0x7ad0ff, hat: 'helm', held: 'sword', cape: 0x12060a },
  arcane_sorcerer: { body: 0x1c2a5a, trim: 0xd8e8ff, hat: 'veil', held: 'wand', robe: true },
  carrion_witch: { body: 0x3a4a22, trim: 0x1a1220, hat: 'witch', held: 'staff', robe: true },
  bard: { body: 0x8a2a44, trim: 0xc9a24a, hat: 'feather', held: 'lute' },
  slime_lord: { body: 0x2a5aa8, trim: 0xc9a24a, hat: 'crown', held: 'mace', slime: true },
  boomerang_knight: { body: 0x2a7a6a, trim: 0x8f98a6, hat: 'cap', held: 'boomerang' },
  lancer: { body: 0xa0a4b0, trim: 0x5a5a6a, hat: 'helm', held: 'spear', shield: 0x8f98a6, tower: true },
  dragon_knight: { body: 0x8a2a1a, trim: 0x2a1a1a, hat: 'spike', held: 'sword', shield: 0x5a1a10 },
  gunner: { body: 0x6a5a3a, trim: 0x3a2a1a, hat: 'goggles', held: 'pistol' },
  ninja: { body: 0x23232e, trim: 0x6a2430, hat: 'hood', held: 'dagger' },
  doorkeeper: { body: 0x4a3a2a, trim: 0xe6c27a, hat: 'witch', held: 'staff', robe: true },
};

function held(kind) {
  const g = new THREE.Group();
  switch (kind) {
    case 'sword': g.add(part(box(0.07, 0.7, 0.03), STEEL, 0, 0.4, 0), part(box(0.24, 0.05, 0.06), GOLD, 0, 0.06, 0), part(box(0.05, 0.14, 0.05), WOOD, 0, -0.03, 0)); break;
    case 'axe': g.add(part(cyl(0.025, 0.025, 0.8, 6), WOOD, 0, 0.3, 0), part(box(0.3, 0.24, 0.04), STEEL, 0.1, 0.6, 0)); break;
    case 'mace': g.add(part(cyl(0.03, 0.03, 0.6, 6), WOOD, 0, 0.25, 0), part(box(0.2, 0.2, 0.2), STEEL, 0, 0.6, 0)); break;
    case 'spear': g.add(part(cyl(0.022, 0.022, 1.7, 6), WOOD, 0, 0.5, 0), part(cone(0.07, 0.28, 6), STEEL, 0, 1.47, 0)); break;
    case 'bow': { const b = new THREE.Mesh(G('bow', () => new THREE.TorusGeometry(0.42, 0.025, 6, 12, Math.PI)), mat(WOOD)); b.rotation.z = -Math.PI / 2; b.position.set(0, 0.25, 0); g.add(b, part(cyl(0.006, 0.006, 0.84, 4), BONE, 0, 0.25, 0)); break; }
    case 'dagger': g.add(part(box(0.05, 0.3, 0.02), STEEL, 0, 0.2, 0), part(box(0.12, 0.03, 0.04), DARK, 0, 0.05, 0), part(box(0.04, 0.1, 0.04), DARK, 0, -0.01, 0)); break;
    case 'pistol': g.add(part(box(0.07, 0.14, 0.07), WOOD, 0, 0.02, 0), part(cyl(0.035, 0.035, 0.34, 6), 0x3a3a3a, 0, 0.12, 0.14).rotateX(Math.PI / 2)); break;
    case 'boomerang': g.add(part(box(0.08, 0.4, 0.03), STEEL, 0, 0.3, 0), part(box(0.34, 0.08, 0.03), STEEL, 0.14, 0.5, 0)); break;
    case 'staff': g.add(part(cyl(0.03, 0.035, 1.5, 6), WOOD, 0, 0.45, 0), part(sph(0.1, 8), 0xff8a30, 0, 1.28, 0, { emissive: 0x7a3000 })); break;
    case 'wand': g.add(part(cyl(0.02, 0.028, 0.5, 6), BONE, 0, 0.22, 0), part(sph(0.06, 6), 0x9a70ff, 0, 0.5, 0, { emissive: 0x402080 })); break;
    case 'lute': g.add(part(sph(0.17, 8), 0x9a6a3a, 0, 0.1, 0).scale.set(1, 1.2, 0.5) && part(sph(0.17, 8), 0x9a6a3a, 0, 0.1, 0), part(box(0.05, 0.5, 0.04), WOOD, 0, 0.42, 0)); break;
  }
  return g;
}

function hat(kind, kit, g) {
  const o = new THREE.Group();
  switch (kind) {
    case 'helm': o.add(part(box(0.5, 0.3, 0.5), STEEL, 0, 0.1, 0), part(box(0.06, 0.2, 0.4), kit.trim, 0, 0.3, 0), part(box(0.3, 0.05, 0.04), DARK, 0, 0.06, 0.25)); break;
    case 'spike': o.add(part(box(0.5, 0.26, 0.5), kit.trim, 0, 0.1, 0), part(cone(0.07, 0.36, 6), STEEL, 0, 0.4, -0.05), part(box(0.3, 0.05, 0.04), DARK, 0, 0.06, 0.25)); break;
    case 'horns': o.add(part(box(0.48, 0.2, 0.48), 0x5a4a3a, 0, 0.14, 0), part(cone(0.06, 0.3, 6), BONE, 0.28, 0.28, 0).rotateZ(-0.5), part(cone(0.06, 0.3, 6), BONE, -0.28, 0.28, 0).rotateZ(0.5)); break;
    case 'hood': o.add(part(sph(0.28, 8), kit.body, 0, 0.04, -0.04), part(cone(0.16, 0.26, 6), kit.body, 0, 0.26, -0.12).rotateX(-0.5)); break;
    case 'point': o.add(part(cyl(0.38, 0.38, 0.03, 12), kit.body, 0, 0.14, 0), part(cone(0.24, 0.6, 8), kit.body, 0, 0.45, 0), part(cyl(0.245, 0.245, 0.06, 8), kit.trim, 0, 0.19, 0)); break;
    case 'witch': o.add(part(cyl(0.44, 0.44, 0.03, 12), DARK, 0, 0.13, 0), part(cone(0.23, 0.55, 8), DARK, 0, 0.42, -0.03).rotateX(-0.25), part(cyl(0.235, 0.235, 0.05, 8), kit.trim, 0, 0.18, 0)); break;
    case 'veil': o.add(part(sph(0.275, 8), kit.body, 0, 0.03, -0.03), part(box(0.34, 0.2, 0.02), kit.trim, 0, -0.1, 0.24, { transparent: true, opacity: 0.6 }), part(sph(0.05, 6), 0xd8e8ff, 0, 0.3, 0, { emissive: 0x4060a0 })); break;
    case 'mask': o.add(part(box(0.4, 0.46, 0.06), 0xb07a3a, 0, 0, 0.23), part(cone(0.05, 0.3, 5), 0xd04a2a, 0.1, 0.36, 0), part(cone(0.05, 0.34, 5), 0x4ac8a0, -0.08, 0.38, 0)); break;
    case 'feather': o.add(part(cyl(0.3, 0.32, 0.12, 10), kit.body, 0, 0.18, 0), part(cone(0.04, 0.4, 4), 0xe8e8e8, 0.2, 0.36, 0).rotateZ(-0.5)); break;
    case 'crown': o.add(part(cyl(0.2, 0.17, 0.14, 8), GOLD, 0, 0.26, 0, { emissive: 0x3a2a00 })); break;
    case 'cap': o.add(part(sph(0.265, 8), kit.trim, 0, 0.05, 0), part(cone(0.05, 0.2, 5), 0xe8e8e8, 0, 0.32, 0)); break;
    case 'goggles': o.add(part(box(0.5, 0.12, 0.5), 0x3a2a1a, 0, 0.14, 0), part(box(0.36, 0.1, 0.06), 0xc9a24a, 0, 0.04, 0.24)); break;
  }
  // hair under everything that leaves the head showing
  if (!['helm', 'spike', 'hood', 'veil'].includes(kind)) {
    const hc = kit.hair ?? 0x3a2416;
    o.add(part(sph(0.255, 8), hc, 0, 0.03, -0.04));
    if (g === 'f') o.add(part(box(0.36, 0.4, 0.1), hc, 0, -0.18, -0.2));
  }
  return o;
}

// A person with no model yet. look: { cls, g: 'm'|'f', tint?, skin?, small? }
export function makePerson(look) {
  const kit = { ...(KIT[look.cls] || KIT.ranger) };
  if (look.tint != null) { kit.body = look.tint; kit.plain = true; }
  const f = look.g === 'f';
  const skin = look.skin ?? (kit.slime ? 0x4a8ae8 : SKIN[(look.cls.length + (f ? 1 : 0)) % SKIN.length]);
  const w = f ? 0.4 : 0.48;
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const legL = grp(-0.12, 0.45, 0, part(box(0.16, 0.45, 0.18), kit.robe ? kit.body : 0x2a221c, 0, -0.225, 0));
  const legR = grp(0.12, 0.45, 0, part(box(0.16, 0.45, 0.18), kit.robe ? kit.body : 0x2a221c, 0, -0.225, 0));
  const torso = new THREE.Group();
  if (kit.robe) torso.add(part(cyl(w * 0.42, w * 0.72, 0.92, 8), kit.body, 0, 0.5, 0), part(cyl(w * 0.74, w * 0.74, 0.05, 8), kit.trim, 0, 0.07, 0));
  else torso.add(part(box(w, 0.5, 0.3), kit.bare ? skin : kit.body, 0, 0.7, 0), part(box(w + 0.02, 0.1, 0.32), kit.trim, 0, 0.5, 0));
  if (kit.bare) torso.add(part(box(w + 0.02, 0.12, 0.32), kit.body, 0, 0.82, 0));
  if (!kit.robe && !kit.plain && !kit.bare && ['plate'].includes(CLASSES[look.cls]?.armor)) {
    torso.add(part(box(0.2, 0.14, 0.34), kit.trim, -w / 2 - 0.06, 0.93, 0), part(box(0.2, 0.14, 0.34), kit.trim, w / 2 + 0.06, 0.93, 0));
  }
  if (kit.cape && !kit.plain) torso.add(part(box(w + 0.06, 0.7, 0.04), kit.cape, 0, 0.6, -0.19));
  const head = grp(0, 1.2, 0, part(sph(0.24, 10), skin, 0, 0, 0), part(box(0.05, 0.05, 0.02), DARK, -0.09, 0.02, 0.23), part(box(0.05, 0.05, 0.02), DARK, 0.09, 0.02, 0.23));
  head.add(hat(kit.plain ? 'none' : kit.hat, kit, look.g));
  const sleeve = kit.bare ? skin : kit.body;
  const armL = grp(-w / 2 - 0.08, 0.92, 0, part(box(0.12, 0.42, 0.12), sleeve, 0, -0.2, 0), part(box(0.1, 0.1, 0.1), skin, 0, -0.44, 0));
  const armR = grp(w / 2 + 0.08, 0.92, 0, part(box(0.12, 0.42, 0.12), sleeve, 0, -0.2, 0), part(box(0.1, 0.1, 0.1), skin, 0, -0.44, 0));
  if (!kit.plain) {
    // named, so real gear (gfx/gear.js) can put them away when it takes their place
    const h = held(kit.held); h.name = 'held'; h.position.set(0, -0.44, 0.04); h.rotation.x = Math.PI / 2 - 0.5; armR.add(h);
    if (kit.shield != null) armL.add(...[part(kit.tower ? box(0.06, 0.8, 0.5) : box(0.06, 0.5, 0.4), kit.shield, -0.1, -0.3, 0.06), part(box(0.07, 0.12, 0.12), GOLD, -0.11, -0.3, 0.06)].map((m) => Object.assign(m, { name: 'shield' })));
  }
  body.add(legL, legR, torso, head, armL, armR);
  const s = look.small ? 0.68 : f ? 0.96 : 1;
  root.scale.setScalar(s * (look.scale || 1));
  root.userData.parts = { body, legL, legR, armL, armR, head, torso };
  root.userData.height = 1.6 * s * (look.scale || 1);
  return root;
}

// The dead that have no model yet. v is the zombie's definition from data/enemies.js.
export function makeZombie(v) {
  const c = v.color, dark = new THREE.Color(c).multiplyScalar(0.55).getHex();
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const legL = grp(-0.12, 0.45, 0, part(box(0.16, 0.45, 0.18), dark, 0, -0.225, 0));
  const legR = grp(0.12, 0.45, 0, part(box(0.16, 0.45, 0.18), dark, 0, -0.225, 0));
  const torso = grp(0, 0, 0, part(box(0.46, 0.5, 0.3), dark, 0, 0.7, 0));
  const head = grp(0, 1.16, 0.06, part(sph(0.22, 8), c, 0, 0, 0), part(box(0.06, 0.05, 0.02), 0xe8e0a0, -0.08, 0.02, 0.21, { emissive: 0x6a6020 }), part(box(0.06, 0.05, 0.02), 0xe8e0a0, 0.08, 0.02, 0.21, { emissive: 0x6a6020 }), part(box(0.16, 0.05, 0.02), DARK, 0, -0.1, 0.2));
  const armL = grp(-0.31, 0.9, 0, part(box(0.11, 0.46, 0.11), c, 0, -0.22, 0));
  const armR = grp(0.31, 0.9, 0, part(box(0.11, 0.46, 0.11), c, 0, -0.22, 0));
  // the dead of the lands past the pines: one or two bits each, enough to tell them apart at a glance
  const ICE = { transparent: true, opacity: 0.8, emissive: 0x203848 }, HOT = { emissive: 0xc04810 };
  const spike = (col, x, y, z, hgt = 0.3, rz = 0, o) => part(cone(0.07, hgt, 5), col, x, y, z, o).rotateZ(rz);
  switch (v.id) {
    case 'rimewalker': torso.add(spike(0xcfeaff, -0.26, 1.08, 0, 0.34, 0.5, ICE), spike(0xcfeaff, 0.26, 1.08, 0, 0.34, -0.5, ICE), spike(0xcfeaff, 0, 1.02, -0.18, 0.4, 0, ICE)); head.add(spike(0xcfeaff, 0, -0.26, 0.14, 0.2, Math.PI, ICE)); break;
    case 'driftling': torso.add(part(box(0.56, 0.2, 0.44), 0xf2f6f8, 0, 0.98, -0.04), part(box(0.5, 0.5, 0.06), 0xf2f6f8, 0, 0.66, -0.19)); break;
    case 'husk': torso.add(part(box(0.5, 0.08, 0.32), 0x8a3a2a, 0, 0.62, 0), part(box(0.08, 0.6, 0.04), 0xd8c8a0, 0.16, 0.5, -0.2).rotateX(0.5), part(box(0.08, 0.5, 0.04), 0xd8c8a0, -0.14, 0.52, -0.2).rotateX(0.7)); break;
    case 'slinger': for (const y of [0.56, 0.68, 0.8]) torso.add(part(box(0.5, 0.05, 0.34), BONE, 0, y, 0)); head.add(part(box(0.46, 0.1, 0.46), 0x8a2a22, 0, 0.14, 0)); armR.add(part(box(0.05, 0.4, 0.05), BONE, 0, -0.5, 0.1).rotateX(0.9)); break;
    case 'drowner': for (const x of [-0.2, 0, 0.2]) torso.add(part(box(0.06, 0.5, 0.03), 0x2e5a2a, x, 0.72, 0.17)); head.add(part(box(0.4, 0.06, 0.4), 0x2e5a2a, 0, 0.18, 0)); armL.add(part(box(0.14, 0.12, 0.14), 0x1a1a16, 0, -0.5, 0)); armR.add(part(box(0.14, 0.12, 0.14), 0x1a1a16, 0, -0.5, 0)); break;
    case 'leechmother': torso.add(part(sph(0.34, 10), 0xc8b8b0, 0, 0.66, 0.08)); for (const [x, y, z] of [[0.2, 0.8, 0.3], [-0.18, 0.6, 0.34], [0.05, 0.46, 0.36], [-0.3, 0.84, 0.1], [0.32, 0.56, 0.12]]) torso.add(part(sph(0.09, 6), 0x120c10, x, y, z)); break;
    case 'cinder': torso.add(part(box(0.3, 0.06, 0.32), 0xff7a20, 0, 0.74, 0, HOT), part(box(0.06, 0.3, 0.32), 0xff7a20, 0.08, 0.66, 0, HOT)); head.add(part(box(0.2, 0.04, 0.02), 0xff7a20, 0, -0.1, 0.21, HOT)); break;
    case 'slagback': torso.add(part(sph(0.44, 7), 0x26242a, 0, 0.98, -0.2), part(box(0.2, 0.08, 0.2), 0xff7a20, 0.1, 1.24, -0.3, HOT), part(box(0.74, 0.3, 0.4), dark, 0, 0.9, 0)); armR.add(part(box(0.2, 0.5, 0.2), 0x26242a, 0, -0.24, 0)); break;
    case 'warden': torso.add(part(box(0.74, 0.3, 0.4), 0x8f98a6, 0, 0.9, 0), part(box(0.6, 0.8, 0.05), 0xe8eef2, 0, 0.6, -0.2)); for (const a of [-0.5, 0, 0.5]) head.add(spike(0xcfeaff, Math.sin(a) * 0.2, 0.3, 0, 0.36, -a, ICE)); armR.add(part(cyl(0.025, 0.025, 1.7, 5), WOOD, 0, -0.1, 0.3).rotateX(Math.PI / 2 - 0.4), part(box(0.04, 0.4, 0.16), 0xcfeaff, 0, 0.26, 1.04, ICE)); break;
    case 'dryking': head.add(part(cyl(0.2, 0.17, 0.2, 6), GOLD, 0, 0.26, 0), spike(BONE, 0, 0.44, 0, 0.2)); torso.add(part(box(0.5, 0.1, 0.34), GOLD, 0, 0.94, 0), part(box(0.5, 0.9, 0.04), 0xe0d4b8, 0, 0.5, -0.2)); break;
    case 'abbess': head.add(part(cone(0.3, 0.6, 8), 0x14141c, 0, 0.12, -0.04), part(box(0.3, 0.08, 0.04), 0xd8d8d0, 0, 0.12, 0.2)); torso.add(part(cyl(0.2, 0.42, 0.95, 8), 0x14141c, 0, 0.48, 0), part(box(0.05, 0.4, 0.03), 0x2e5a2a, 0.12, 0.5, 0.3)); break;
    case 'stoker': torso.add(part(box(0.56, 0.5, 0.08), 0x3a3a3e, 0, 0.72, 0.16), part(box(0.2, 0.14, 0.03), 0xff7a20, 0, 0.7, 0.21, HOT), part(box(0.74, 0.3, 0.4), dark, 0, 0.9, 0)); head.add(part(cyl(0.2, 0.24, 0.1, 8), 0x1a1a1a, 0, 0.2, 0)); armR.add(part(cyl(0.03, 0.03, 1.2, 5), WOOD, 0, -0.3, 0.3).rotateX(Math.PI / 2 - 0.4), part(box(0.3, 0.04, 0.34), 0x3a3a3e, 0, -0.06, 0.92)); break;
    // bm's dead (tools/bm/foes.py): each has a body of its own in the manifest, and this is what shows until it loads
    case 'kobold': case 'kobold_armored': case 'dragonling': {
      head.add(part(box(0.2, 0.16, 0.3), c, 0, -0.04, 0.26), spike(BONE, -0.12, 0.24, -0.06, 0.2, 0.3), spike(BONE, 0.12, 0.24, -0.06, 0.2, -0.3));
      torso.add(part(cone(0.1, 0.7, 5), c, 0, 0.42, -0.44).rotateX(-1.9));
      if (v.id === 'kobold_armored') torso.add(part(box(0.52, 0.4, 0.34), 0x8f98a6, 0, 0.78, 0));
      if (v.id === 'dragonling') torso.add(part(box(0.7, 0.4, 0.03), dark, -0.5, 1.0, -0.18).rotateZ(0.5), part(box(0.7, 0.4, 0.03), dark, 0.5, 1.0, -0.18).rotateZ(-0.5));
      break;
    }
    case 'child': torso.add(part(cyl(0.22, 0.34, 0.5, 6), 0xb8b0a0, 0, 0.56, 0)); head.add(part(sph(0.24, 8), 0x2a2018, 0, 0.06, -0.06)); break;
    case 'mannequin': for (const y of [0.5, 0.96]) torso.add(part(box(0.48, 0.03, 0.32), DARK, 0, y, 0)); head.add(part(sph(0.225, 8), 0xd8ccb8, 0, 0, 0.01)); break;
    case 'night_demon': head.add(spike(DARK, -0.16, 0.26, 0, 0.4, 0.4), spike(DARK, 0.16, 0.26, 0, 0.4, -0.4)); torso.add(part(box(0.8, 0.7, 0.03), 0x14101c, -0.56, 0.9, -0.2).rotateZ(0.4), part(box(0.8, 0.7, 0.03), 0x14101c, 0.56, 0.9, -0.2).rotateZ(-0.4)); break;
    case 'goatman': head.add(part(box(0.18, 0.2, 0.26), c, 0, -0.06, 0.22), spike(BONE, -0.2, 0.2, -0.04, 0.36, 0.9), spike(BONE, 0.2, 0.2, -0.04, 0.36, -0.9)); torso.add(part(box(0.5, 0.3, 0.34), 0x3a3026, 0, 0.5, 0)); break;
    case 'werebat': case 'harpy_queen': {
      const wing = v.id === 'werebat' ? 0x2a2026 : 0x6a5a48;
      armL.add(part(box(0.9, 0.5, 0.03), wing, -0.44, -0.1, -0.04).rotateZ(0.3)); armR.add(part(box(0.9, 0.5, 0.03), wing, 0.44, -0.1, -0.04).rotateZ(-0.3));
      if (v.id === 'werebat') head.add(spike(c, -0.14, 0.24, 0, 0.26, 0.2), spike(c, 0.14, 0.24, 0, 0.26, -0.2));
      else head.add(part(cyl(0.2, 0.16, 0.12, 6), GOLD, 0, 0.22, 0), part(cone(0.06, 0.2, 4), 0xd8b040, 0, -0.04, 0.26).rotateX(Math.PI / 2));
      break;
    }
    case 'bone_knight': case 'red_knight': case 'dread_knight': case 'dread_lancer': case 'possessed_knight': {
      const plate = { bone_knight: 0x7a2a24, red_knight: 0x8a2420, possessed_knight: 0x3a3c44 }[v.id] || 0x1c1c22;
      torso.add(part(box(0.74, 0.3, 0.4), plate, 0, 0.9, 0), part(box(0.5, 0.5, 0.34), plate, 0, 0.66, 0));
      if (v.id === 'bone_knight') head.add(part(sph(0.225, 8), BONE, 0, 0, 0.005));
      else if (v.id === 'red_knight') head.add(part(cone(0.07, 0.34, 5), plate, 0, -0.04, 0.3).rotateX(Math.PI / 2), part(cyl(0.3, 0.3, 0.03, 8), plate, 0, 0.16, 0));
      else if (v.id !== 'possessed_knight') head.add(part(box(0.4, 0.34, 0.4), plate, 0, 0.06, -0.02), spike(plate, -0.2, 0.36, 0, 0.3, 0.3), spike(plate, 0.2, 0.36, 0, 0.3, -0.3));
      if (v.id !== 'bone_knight') torso.add(part(box(0.6, 0.9, 0.04), 0x3a1418, 0, 0.5, -0.2));
      if (v.id === 'dread_lancer') armR.add(part(cyl(0.03, 0.05, 2.2, 5), 0x4a3a6a, 0, -0.1, 0.4).rotateX(Math.PI / 2 - 0.3));
      else { const blade = part(box(0.05, 0.9, 0.1), 0x9aa0a8, 0, -0.4, 0.4).rotateX(Math.PI / 2 - 0.4); blade.name = 'held'; armR.add(blade); }
      break;
    }
    case 'necro_lord': case 'witch': case 'evil_wizard': {
      head.add(part(cone(0.3, 0.5, 8), 0x14141c, 0, 0.1, -0.04)); torso.add(part(cyl(0.2, 0.42, 0.95, 8), 0x14141c, 0, 0.48, 0));
      const staff = part(cyl(0.025, 0.025, 1.6, 5), WOOD, 0, -0.2, 0.1); staff.name = 'held'; armR.add(staff, part(sph(0.09, 6), 0x9a50e0, 0, 0.64, 0.1, { emissive: 0x5a20a0 }));
      if (v.id === 'necro_lord') for (const a of [-0.5, 0, 0.5]) head.add(spike(BONE, Math.sin(a) * 0.2, 0.36, 0, 0.3, -a));
      break;
    }
    case 'armored_giant': case 'ogre': torso.add(part(sph(0.42, 8), v.id === 'ogre' ? c : 0xc8a888, 0, 0.62, 0.1), part(box(0.8, 0.3, 0.44), v.id === 'ogre' ? dark : 0x5a5850, 0, 0.92, 0)); armR.add(part(cyl(0.04, 0.04, 1.0, 5), WOOD, 0, -0.3, 0.3).rotateX(Math.PI / 2 - 0.4), part(sph(0.16, 6), 0x3a3a3e, 0, -0.06, 0.8)); break;
    case 'worm': legL.visible = legR.visible = armL.visible = armR.visible = false; torso.add(part(cyl(0.3, 0.42, 1.0, 8), c, 0, 0.5, 0)); for (const a of [0, 1, 2, 3]) head.add(spike(BONE, Math.cos(a * 1.57) * 0.16, 0.2, Math.sin(a * 1.57) * 0.16 + 0.04, 0.26)); break;
    case 'flesh_demon': case 'crab': {
      legL.visible = legR.visible = false;
      torso.add(part(sph(0.5, 8), c, 0, 0.6, -0.1));
      for (const x of [-1, 1]) for (const z of [-0.3, 0, 0.3]) torso.add(part(box(0.06, 0.7, 0.06), dark, x * 0.56, 0.36, z).rotateZ(x * 0.5));
      if (v.id === 'crab') head.add(part(box(0.3, 0.06, 0.04), BONE, 0, -0.12, 0.21));
      break;
    }
    case 'ghoul': torso.add(part(box(0.5, 0.2, 0.32), 0x4a4034, 0, 0.5, 0)); for (const y of [0.7, 0.8]) torso.add(part(box(0.3, 0.03, 0.02), BONE, 0, y, 0.16)); break;
    case 'abyssal_mouth': torso.add(part(cyl(0.2, 0.42, 0.95, 8), 0x2a2630, 0, 0.48, 0)); head.add(part(box(0.2, 0.3, 0.04), 0x6a1418, 0, -0.02, 0.2), part(cyl(0.2, 0.2, 0.02, 8), DARK, 0, 0.36, 0)); break;
    case 'bone_hydra': for (const x of [-0.3, 0.3]) torso.add(part(cyl(0.07, 0.1, 0.7, 5), BONE, x, 1.2, 0).rotateZ(-x), part(sph(0.16, 6), BONE, x * 1.8, 1.5, 0.04)); for (const y of [0.56, 0.68, 0.8]) torso.add(part(box(0.5, 0.05, 0.34), BONE, 0, y, 0)); break;
    case 'gravehart': for (const x of [-1, 1]) head.add(part(cyl(0.025, 0.03, 0.5, 4), GOLD, x * 0.16, 0.4, 0).rotateZ(-x * 0.4), part(cyl(0.02, 0.02, 0.24, 4), GOLD, x * 0.3, 0.5, 0).rotateZ(x * 0.7)); torso.add(part(box(0.5, 0.5, 0.9), dark, 0, 0.7, -0.3)); break;
    case 'dragon_black': case 'dragon_green': case 'dragon_red': case 'dragon_undead': {
      const hide = v.id === 'dragon_undead' ? BONE : c;
      head.add(part(box(0.22, 0.18, 0.4), hide, 0, -0.04, 0.3), spike(BONE, -0.14, 0.26, -0.08, 0.3, 0.3), spike(BONE, 0.14, 0.26, -0.08, 0.3, -0.3));
      torso.add(part(box(0.5, 0.5, 1.0), dark, 0, 0.7, -0.4), part(cone(0.12, 1.0, 5), hide, 0, 0.6, -1.3).rotateX(-Math.PI / 2),
        part(box(1.2, 0.7, 0.03), dark, -0.8, 1.2, -0.3).rotateZ(0.5), part(box(1.2, 0.7, 0.03), dark, 0.8, 1.2, -0.3).rotateZ(-0.5));
      break;
    }
  }
  body.add(legL, legR, torso, head, armL, armR);
  body.rotation.x = v.id === 'husk' ? 0.5 : v.id === 'slagback' ? 0.4 : 0.16;
  root.scale.setScalar(v.scale);
  root.userData.parts = { body, legL, legR, armL, armR, head, torso };
  root.userData.zombie = true;
  root.userData.lean = body.rotation.x;
  root.userData.height = 1.5 * v.scale;
  return root;
}

// ---- animation: one state machine for every stand-in ----
// The seven every model has: idle | walk | attack | cast | hit | dead | cheer.
// A real model may have more (jump, run, ready, wounded, stunned, guard, revive, talk, item, taunt, point, and one per
// skill); where it has none, or on a stand-in, the state falls back along this table (null: carry on as you were).
// idle is how a figure stands at ease, its gear put away; ready, how it stands in a fight (battle.js makes it the rest);
// easy, at ease with the gear still in hand, a staff stood upright (the fight won, until the screen changes).
// A cheer plays once and settles into easy (or the idle): it is the fight's end, not a dance.
const FALLBACK = { jump: null, run: 'walk', ready: 'idle', easy: 'idle', wounded: 'idle', stunned: 'idle', guard: 'idle', revive: 'idle', talk: 'idle', item: 'cast', taunt: null, point: null };
const LOOPS = new Set(['idle', 'ready', 'easy', 'walk', 'run', 'wounded', 'stunned', 'guard', 'talk']);
// from one way of standing to another the body takes its time (a fight starting, a guard raised)
const CALM = new Set(['idle', 'ready', 'easy', 'wounded', 'stunned', 'guard', 'talk']);
const STANDIN = new Set(['idle', 'walk', 'attack', 'cast', 'hit', 'dead', 'cheer']);
export function setAnim(model, state, hold = 0, fallback) {
  const a = (model.userData.anim ||= { state: 'idle', t: 0, hold: 0 });
  if (a.state === 'dead' && state !== 'idle' && state !== 'revive') return;
  const clips = model.userData.clips;
  // find something this model can actually play
  for (let n = 0; n < 4 && !(clips ? clips[state] : STANDIN.has(state)); n++) {
    const next = state in FALLBACK ? FALLBACK[state] : (fallback || 'idle');
    if (next === null) return;
    state = next; fallback = null;
  }
  if (state === 'idle' && clips && model.userData.rest && clips[model.userData.rest]) state = model.userData.rest;
  if (a.state === state && LOOPS.has(state)) return;
  a.state = state; a.t = 0; a.hold = clips ? 0 : hold;
  if (model.userData.mixer) playClip(model, state);
}
// Whether a figure has a clip for a state (a stand-in plays only the seven).
export const canPlay = (model, state) => !!state && (model.userData.clips ? !!model.userData.clips[state] : STANDIN.has(state));
// When the blows of the clip a figure is playing land, in seconds from its start at the speed it plays; null if it doesn't say.
export function blowTimes(model) {
  const u = model.userData, st = u.anim?.state, c = st && u.clips?.[st], h = c?.userData?.hits;
  if (!h?.length) return null;
  const k = (!c.userData.mx && u.speed && u.speed[st]) || 1;
  return h.map((t) => t / k);
}
// What a model does when it has nothing else to do: 'idle', or 'wounded' or 'stunned' while that lasts.
export function setRest(model, state) {
  const was = model.userData.rest || 'idle';
  if (was === state) return;
  model.userData.rest = state === 'idle' ? null : state;
  const a = model.userData.anim;
  if (a && (a.state === 'idle' || a.state === was)) { a.state = ''; setAnim(model, 'idle'); }
}

// The world's view, as the renderer last placed it (world/render.js): a body in the world that it can't see is let be.
export const VIEW = { frustum: new THREE.Frustum(), units: null };
const _vs = new THREE.Sphere();
function unseen(model) {
  if (!VIEW.units || model.parent !== VIEW.units) return false;      // (the book's paper doll, the making of a hero)
  _vs.center.copy(model.position); _vs.center.y += (model.userData.height || 1.8) * 0.5;
  _vs.radius = (model.userData.height || 1.8) * Math.max(model.scale.x, model.scale.y) * 1.3 + 1;
  return !VIEW.frustum.intersectsSphere(_vs);
}
export function animate(model, dt) {
  const a = (model.userData.anim ||= { state: 'idle', t: Math.random() * 6, hold: 0 });
  a.t += dt;
  const u = model.userData;
  if (u.mixer) {
    // Out of view a body's takes go on a couple of times a second (so a blow still ends and it goes back to standing),
    // and its legs, cloth and gear are not worked out at all: that is most of what a body costs a frame.
    if (unseen(model)) {
      u.lag = (u.lag || 0) + dt;
      if (u.lag >= 0.5) { u.mixer.update(u.lag); u.lag = 0; }
      return;
    }
    if (u.lag) { u.mixer.update(u.lag); u.lag = 0; }
    u.mixer.update(dt); u.post?.(a.state, dt);
    return;
  }
  const p = model.userData.parts;
  if (!p) return;
  const lean = model.userData.lean || 0, zomb = model.userData.zombie;
  let lx = 0, rx = 0, ax = zomb ? -1.2 : 0, bx = zomb ? -1.1 : 0, by = 0, brx = lean, brz = 0;
  const t = a.t;
  switch (a.state) {
    case 'walk': { const s = Math.sin(t * 10) * 0.7; lx = s; rx = -s; if (!zomb) { ax = -s * 0.7; bx = s * 0.7; } else { ax += s * 0.2; bx -= s * 0.2; brz = Math.sin(t * 5) * 0.08; } by = Math.abs(Math.sin(t * 10)) * 0.04; break; }
    case 'attack': { const k = Math.min(1, t / 0.32); bx = -2.4 * Math.sin(k * Math.PI) - 0.2; if (zomb) ax = bx; brx = lean + 0.3 * Math.sin(k * Math.PI); break; }
    case 'cast': { const k = Math.min(1, t / 0.5); ax = bx = -2.7 * Math.sin(k * Math.PI * 0.5 + 0.2); by = 0.05 * Math.sin(t * 20); break; }
    case 'hit': { brx = lean - 0.35 * Math.max(0, 1 - t / 0.25); brz = Math.sin(t * 50) * 0.08 * Math.max(0, 1 - t / 0.25); break; }
    case 'cheer': { ax = bx = -2.8; by = Math.abs(Math.sin(t * 8)) * 0.15; break; }
    case 'dead': { const k = Math.min(1, t / 0.5); brx = -Math.PI / 2 * k; by = 0.1 * k; break; }
    default: by = Math.sin(t * 2) * 0.012; if (!zomb) { ax = Math.sin(t * 2) * 0.05; bx = -ax; } else brz = Math.sin(t * 1.3) * 0.05;
  }
  if (p.legL) p.legL.rotation.x = lx;
  if (p.legR) p.legR.rotation.x = rx;
  if (p.armL) p.armL.rotation.x = ax;
  if (p.armR) p.armR.rotation.x = bx;
  p.body.position.y = by; p.body.rotation.x = brx; p.body.rotation.z = brz;
  if (a.hold && a.t > a.hold && a.state !== 'dead') { a.state = 'idle'; a.t = 0; a.hold = 0; }
}

// ---- real models, when there are any ----
let manifest = null;
const loaded = new Map();
export async function loadManifest() {
  try { const r = await fetch('assets/models/manifest.json'); manifest = r.ok ? await r.json() : {}; } catch { manifest = {}; }
}
// Whether the manifest has a model under this key.
export const hasModel = (key) => !!(manifest && manifest[key]);
function playClip(model, state) {
  const u = model.userData, clip = u.clips[state] || u.clips.idle;
  if (!clip) return;
  const act = u.mixer.clipAction(clip), once = !LOOPS.has(state);
  act.reset(); act.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); act.clampWhenFinished = once;
  act.timeScale = (!clip.userData?.mx && u.speed && u.speed[state]) || 1;   // a Mixamo take plays as it was timed
  if (u.playing && u.playing !== act) act.crossFadeFrom(u.playing, CALM.has(state) && CALM.has(u.was) ? 0.4 : 0.12, false);
  act.play(); u.playing = act; u.was = state;
}
// The same geometry with every vertex's normal averaged over all vertices at its position.
function smoothed(geo) {
  const g = geo.clone(), pos = g.attributes.position, nor = g.attributes.normal.clone(), sum = new Map();
  const key = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`;
  for (let i = 0; i < pos.count; i++) { const k = key(i), a = sum.get(k) || [0, 0, 0]; a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i); sum.set(k, a); }
  for (let i = 0; i < pos.count; i++) { const a = sum.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1; nor.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
  g.setAttribute('normal', nor);
  return g;
}
// Keeps a clip on its tile: the root bone's sideways and forward travel is flattened, its height kept.
// (`bone`: the bone that carries the travel where it isn't Hips: bm's dragons walk on the one named root.)
function inPlace(clip, home, bone) {
  const re = typeof bone === 'string' ? new RegExp('^' + bone + '\\.position$') : /Hips\.position$/;
  for (const tr of clip.tracks) {
    if (!re.test(tr.name)) continue;
    const v = tr.values, h = home || [v[0], v[1], v[2]];
    for (let i = 0; i < v.length; i += 3) { v[i] = h[0]; v[i + 2] = h[2]; }
    return h;
  }
  return home;
}
// Manifest entry: { file, height, turn, anims: {state: clipName}, speed: {state: n}, inPlace (true, or a bone's name), matte, lift,
//   trim: {state: [from, to]}        seconds of the clip to keep for that state
//   bones: {boneNameEnding: scale}   proportions, nearer the compact tactics look (legs shorter, head bigger)
//   outline: thickness               a dark hull round the figure so it reads against the ground
//   normal: strength                 how hard the baked normal map bites
//   glow: { bone, at: [x,y,z], color, size, light, held: {state: bone} }   a lit thing she carries
//   props: [{ file, bone, at: [x,y,z], rot: [x,y,z,w], scale }]   held models (a lance, a shield) hung on a bone, placed in
//          its frame; tools/blender/retarget.py works the numbers out (Target.props) and turns the hands in every clip
//   bank: 'heroes' | 'folk'          the clips come from one of bm's clip banks (gfx/clipbank.js), named in anims by its names
//   skin: { map, normal }            pictures for a file that comes without (bm's townsfolk), under assets/models/
//   dye: palette                     a bm body always worn in these colours where nothing covers it (gfx/dye.js PALETTES) }
// Files are counted: a body that goes to sleep (far from the party) gives its file back, and a file nobody wears is
// kept only while it is one of the last few, then freed. A phone hasn't the memory for every body in the world at once.
const KEEP = 6, idle = [], sets = new Map();
function take(file) {
  let e = loaded.get(file);
  if (!e) {
    e = { n: 0, p: new Promise((res, rej) => new GLTFLoader().load('assets/models/' + file, res, undefined, rej)) };
    loaded.set(file, e);
    e.p.catch(() => { if (loaded.get(file) === e) loaded.delete(file); });   // so the next one to ask tries again
  }
  e.n++;
  const i = idle.indexOf(file); if (i >= 0) idle.splice(i, 1);
  return e.p;
}
function drop(file) {
  const e = loaded.get(file);
  if (!e || --e.n > 0) return;
  idle.push(file);
  while (idle.length > KEEP) scrap(idle.shift());
}
function scrap(file) {
  const e = loaded.get(file);
  if (!e || e.n > 0) return;
  loaded.delete(file);
  for (const [k, c] of sets) if (c.file === file) sets.delete(k);
  e.p.then((g) => g.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.userData.skirted?.dispose();
    o.geometry.dispose();
    for (const m of [].concat(o.material)) { for (const v of Object.values(m)) if (v && v.isTexture) v.dispose(); m.dispose(); }
  })).catch(() => {});
}
// A key's clips, cut and kept on the spot once, and shared by every body that wears that key (and plays those takes).
// mx: the Mixamo bank (gfx/clipbank.js, mxClips): each of its takes, MX_<state>, plays that state over what the key had.
function clipsFor(key, def, g, mx) {
  const id = mx ? key + '|' + mx : key;
  if (!sets.has(id)) sets.set(id, { file: def.file, p: (async () => {
    let anims = def.bank ? await bankClips(def.bank, g, Object.values(def.anims || {})) : g.animations;
    const clips = {};
    let takes = [];
    if (mx) {
      const b = await mxClips(mx, g).catch((e) => { console.warn('model', key, 'has no Mixamo bank', mx, e); return null; });
      if (b) { takes = b.clips; Object.defineProperty(clips, '$grip', { value: b.grip }); Object.defineProperty(clips, '$pole', { value: b.pole }); }
    }
    let home = null;
    // a take that keeps some of its lunge carries it out and back (it ends where it began), so it isn't flattened
    const prep = (c) => { if (def.inPlace && !c.userData?.travel) { const k = c.clone(); home = inPlace(k, home, def.inPlace); return k; } return c; };
    const order = Object.entries(def.anims || {}).sort((a, b) => (a[0] === 'idle' ? -1 : b[0] === 'idle' ? 1 : 0));
    for (const [state, name] of order) {
      let c = anims.find((c) => c.name === name);
      if (!c) { console.warn('model', key, 'has no clip named', name); continue; }
      const cut = def.trim && def.trim[state];             // [from, to] in seconds: library clips come with long wind-ups
      if (cut) c = THREE.AnimationUtils.subclip(c, name + ':' + state, Math.round(cut[0] * 30), Math.round(cut[1] * 30), 30);
      const ud = c.userData;
      clips[state] = prep(c);
      if (ud) clips[state].userData = ud;
    }
    for (const c of takes) { const ud = c.userData; clips[c.name.slice(3)] = prep(c); clips[c.name.slice(3)].userData = ud; }
    if (!clips.idle && anims[0]) clips.idle = anims[0];
    return clips;
  })() });
  return sets.get(id).p;
}
// Feet that point ahead. Many of the shared takes stand and walk duck-footed (the batch-9 idle has both feet out by
// over 50 degrees), and a foot turned that far reads as a figure facing somewhere else. Each frame, a leg whose toes
// point out past OUT (or in past IN) from the way the body faces is rolled about the line from its hip to its ankle:
// the ankle stays where it was, so the foot stays planted, and the knee comes round with it. A foot pointing at the
// ground or the sky (a kick, a fall) counts for less, by how upright it is; the dead are left as they lie.
const OUT = 18 * Math.PI / 180, IN = 8 * Math.PI / 180;
const LEGS = [['L', /(LeftUpLeg|thigh_l)$/, /(LeftFoot|foot_l)$/, /(LeftToeBase|ball_l)$/], ['R', /(RightUpLeg|thigh_r)$/, /(RightFoot|foot_r)$/, /(RightToeBase|ball_r)$/]];
function feetOf(obj) {
  const legs = [];
  for (const [side, ...res] of LEGS) {
    const b = res.map((re) => { let f = null; obj.traverse((o) => { if (!f && o.isBone && re.test(o.name)) f = o; }); return f; });
    if (b.every(Boolean)) legs.push({ out: side === 'L' ? 1 : -1, up: b[0], foot: b[1], toe: b[2] });
  }
  return legs.length === 2 ? legs : null;
}
const FA = new THREE.Vector3(), FB = new THREE.Vector3(), FC = new THREE.Vector3(), FN = new THREE.Vector3(), FU = new THREE.Vector3(), FF = new THREE.Vector3(), FX = new THREE.Vector3();
const FQ = new THREE.Quaternion(), FP = new THREE.Quaternion(), FR = new THREE.Quaternion(), FT = new THREE.Vector3(), FS = new THREE.Vector3();
function plantFeet(holder, legs) {
  // (only the legs are read and turned here: their chain placed, not the whole body, its arms, gear and cloth)
  legs[0].up.parent.updateWorldMatrix(true, false);
  if (legs[1].up.parent !== legs[0].up.parent) legs[1].up.parent.updateWorldMatrix(true, false);
  for (const L of legs) L.up.updateMatrixWorld(true);
  const e = holder.matrixWorld.elements;
  FX.set(e[0], e[1], e[2]).normalize(); FU.set(e[4], e[5], e[6]).normalize(); FF.set(e[8], e[9], e[10]).normalize();
  for (const L of legs) for (let pass = 0; pass < 2; pass++) {    // (a second pass takes up what a bent leg left)
    // (read off the bones as placed just now: asking for them anew would place every bone above them again, each time)
    FA.setFromMatrixPosition(L.up.matrixWorld); FB.setFromMatrixPosition(L.foot.matrixWorld); FC.setFromMatrixPosition(L.toe.matrixWorld);
    FC.sub(FB);
    const len = FC.length(), y = FC.dot(FU);
    if (len < 1e-5) continue;
    FC.addScaledVector(FU, -y);                                   // the foot on the ground
    const flat = FC.length() / len;
    if (flat < 0.3) continue;
    const h = Math.atan2(FC.dot(FX) * L.out, FC.dot(FF));         // + = toes out (the body faces +Z, its left is +X)
    const over = h > OUT ? h - OUT : h < -IN ? h + IN : 0;
    if (!over) continue;
    FN.copy(FB).sub(FA);
    const leg = FN.length();
    if (leg < 1e-5) continue;
    FN.divideScalar(leg);
    const tilt = Math.max(0.5, -FN.dot(FU));                       // a leg out at an angle turns the foot less
    // a turn by +a about the leg (hip to ankle, pointing down) swings the toes from +X towards -X: back in for the left
    const a = over * L.out * Math.min(1, (flat - 0.3) / 0.4) / tilt;
    FQ.setFromAxisAngle(FN, a);
    L.up.parent.matrixWorld.decompose(FT, FP, FS);
    // a turn in the world on the bone: local = parent^-1 * q * parent * local
    FR.copy(FP).invert().multiply(FQ).multiply(FP);
    L.up.quaternion.premultiply(FR);
    L.up.updateMatrixWorld(true);
  }
}
// The figure for a key. Where the manifest names a .glb it is that model and nothing else: the holder comes back empty
// and the body is put in it once loaded. Only a key the manifest lacks gets `standIn()` (the boxes above).
// asleep: don't load yet; wake(model) loads the body, sleep(model) frees it (game/explore.js does both by distance).
// cls: the class of the hero wearing it. A figure of its own has its own Mixamo takes ("mx" in the manifest); bm's hero
// bodies are worn by any class, so they play that class's (hero_<class>).
export function withOverride(key, standIn, { asleep = false, cls = null } = {}) {
  const def = manifest && manifest[key];
  if (!def) return standIn ? standIn() : new THREE.Group();
  const mx = def.mx || (def.bank === 'heroes' && cls ? 'hero_' + cls : null);
  const holder = new THREE.Group(), u = holder.userData;
  u.height = def.height || 1.6;
  let body = null, glow = null, held = false, token = 0, tries = 0;
  const paint = (obj) => obj.traverse((o) => {
    if (!o.isMesh) return;
    // a skinned mesh's bounds are its rest pose's: drawn only when a sphere round it twice that wide is in view, which
    // takes in whatever a take does with its limbs (and the body lying full length when it falls)
    if (o.isSkinnedMesh) {
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const bs = o.geometry.boundingSphere;
      o.boundingSphere = new THREE.Sphere(bs.center.clone(), bs.radius * 2);
    } else o.frustumCulled = false;
    o.material = o.material.clone();
    o.material.userData.own = true;                      // this body's alone (gfx/outline.js lights it as it is)
    // exports often arrive marked as blended; a body is solid unless the manifest says otherwise
    if (!def.blend) { o.material.transparent = false; o.material.depthWrite = true; o.material.opacity = 1; o.material.alphaTest = 0; }
    // There is no environment to reflect, so metal would go black: Meshy's bakes are read as matte paint.
    if (def.matte !== false) { o.material.metalness = 0; o.material.metalnessMap = null; o.material.roughness = 1; o.material.roughnessMap = null; }
    // lift: how much of the model's own colour glows back, so dark costumes still read at this distance
    if (def.lift) { o.material.emissive = new THREE.Color(0xffffff); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = def.lift; }
  });
  const use = (gltf, clips) => {
    const obj = cloneSkinned(gltf.scene);
    obj.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(obj), h = bb.max.y - bb.min.y || 1;
    const want = u.height;
    obj.scale.setScalar(want / h); obj.position.y = -bb.min.y * (want / h);
    obj.rotation.y = def.turn || 0;
    paint(obj);
  if (!def.bank) mendLegs(obj, def);                        // (and skin dealt to the wrong leg goes back to its own)
  const skirt = makeSkirt(obj, def);                   // cloth that hangs on the legs gets bones of its own (gfx/skirt.js)
    dyeBody(holder, obj, def);                           // a bm body wears what's on it (gfx/dye.js)
    const bones = {};
    obj.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    const find = (end) => Object.keys(bones).filter((n) => n.endsWith(end)).map((n) => bones[n]);
    for (const pr of def.props || []) {                  // held models, each on its bone (added after the height is measured)
      const b = find(pr.bone)[0];
      if (!b) { console.warn('model', key, 'has no bone', pr.bone, 'for', pr.file); continue; }
      take(pr.file).then((g) => {
        if (body !== obj) return;
        const m = g.scene.clone(true);
        m.position.fromArray(pr.at); m.quaternion.fromArray(pr.rot); m.scale.setScalar(pr.scale || 1);
        paint(m); b.add(m);
        (u.props ||= []).push({ obj: m, bone: b, home: [pr.at, pr.rot, pr.scale || 1], file: pr.file });
        if (u.stowed) stowProps(holder);                 // out of a fight it goes on the back (gfx/gear.js)
      }).catch((e) => console.warn('model', key, 'could not load', pr.file, e));
    }
    // proportions: scale some bones every frame (the clips don't key scale), and put the feet back on the ground
    const scaled = [];
    for (const [end, k] of Object.entries(def.bones || {})) for (const b of find(end)) scaled.push([b, k]);
    const leg = (def.bones && (def.bones.LeftUpLeg || def.bones.UpLeg)) || 1;
    if (leg !== 1) { const up = find('LeftUpLeg')[0]; if (up) obj.position.y -= up.getWorldPosition(new THREE.Vector3()).y * (1 - leg); }
    obj.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      if (def.normal != null && o.material.normalScale) o.material.normalScale.setScalar(def.normal);
      if (def.outline && !o.userData.hull) {
        const m = new THREE.MeshBasicMaterial({ color: def.outlineColor || 0x14121f, side: THREE.BackSide });
        m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${def.outline.toFixed(4)};`); };
        const hull = new THREE.SkinnedMesh(smoothed(o.geometry), m);
        hull.bind(o.skeleton, o.bindMatrix); hull.boundingSphere = o.boundingSphere; hull.userData.hull = true;
        hull.position.copy(o.position); hull.quaternion.copy(o.quaternion); hull.scale.copy(o.scale);
        o.parent.add(hull);
      }
    });
    if (def.glow) {
      const g = def.glow, c = document.createElement('canvas'); c.width = c.height = 64;
      const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
      glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color: g.color || '#ffb347', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: g.opacity ?? 0.55 }));
      glow.scale.setScalar(g.size || 0.5); glow.renderOrder = 5;
      const lamp = g.light ? wishLamp(g.color || '#ffb347', g.light, 3.2, 1.4, 2) : null;
      if (lamp) glow.add(lamp);
      holder.add(glow);
      glow.userData = { home: find(g.bone || 'Hips')[0], at: new THREE.Vector3(...(g.at || [0, 0, 0])), held: Object.fromEntries(Object.entries(g.held || {}).map(([st, b]) => [st, find(b)[0]])), size: g.size || 0.5, opacity: g.opacity ?? 0.55, lamp, light: g.light || 0 };
    }
    const v = new THREE.Vector3(), lit = glow;
    const cloth = makeCloth(obj, def.cloth);             // skirts, robes, coat tails and capes swing on their own (gfx/cloth.js)
    const legs = def.feet === false ? null : feetOf(obj);   // feet: false in the manifest leaves them as the takes have them
    holder.add(obj);
    const gait = makeGait(holder, obj, def, scaled);     // legs that stand and walk on the ground (gfx/gait.js)
    u.post = (state, dt) => {
      for (const [b, k] of scaled) { if (k.length) b.scale.set(k[0], k[1], k[2]); else b.scale.setScalar(k); }
      if (gait) gait.begin();
      if (legs && state !== 'dead' && !(gait && (state === 'walk' || state === 'run'))) plantFeet(holder, legs);
      if (gait) gait.update(state, dt || 0, u.playing);
      if (skirt) skirt.update(dt || 0);
      if (cloth) cloth.update(dt || 0);
      if (clips.$grip && !u.stowed) holdGear(holder, gw.position);
      if (u.stowed) carryStowed(holder);
      if (!lit) return;
      const gu = lit.userData, hand = gu.held[state], b = hand || gu.home;
      if (!b) return;
      b.updateWorldMatrix(true, false);
      v.copy(hand ? v.set(0, 0, 0) : gu.at); b.localToWorld(v); holder.worldToLocal(v);
      lit.position.lerp(v, hand || gu.was ? 0.35 : 1); gu.was = !!hand;
      const want = gu.size * (hand ? 2.2 : 1) * (1 + 0.06 * Math.sin(performance.now() / 130));
      lit.scale.setScalar(lit.scale.x + (want - lit.scale.x) * 0.2);
      const on = state === 'dead' ? 0.2 : 1;                       // the lantern gutters when she falls
      lit.material.opacity += (gu.opacity * on - lit.material.opacity) * 0.1;
      if (gu.lamp) gu.lamp.intensity += (gu.light * on - gu.lamp.intensity) * 0.1;
    };
    holder.add(obj); body = obj;
    const gw = new THREE.Object3D(); gw.name = 'GripW'; obj.add(gw);   // driven by the Mixamo takes (gfx/clipbank.js, mxClips)
    u.mixer = new THREE.AnimationMixer(obj);
    u.speed = def.speed || {};
    u.clips = clips;
    fitGear(holder, obj, def, clips.ready || clips.idle, clips.$grip, clips.$pole, clips.idle);  // weapons and shields onto the hands, placed in the fight's stance (and put away in the idle)
    u.mixer.addEventListener('finished', () => {
      const a = u.anim;
      if (a && a.state !== 'dead' && !LOOPS.has(a.state)) { a.state = ''; setAnim(holder, 'idle'); }
    });
    // start whatever it was doing (idle if nothing has animated it yet: setAnim would take that for already playing)
    const a = (u.anim ||= { state: 'idle', t: 0, hold: 0 }), st = a.state || 'idle';
    a.state = '';
    setAnim(holder, st);
    if (st === 'dead' && u.playing) u.playing.time = u.playing.getClip().duration;   // already down, not falling again
    u.mixer.update(0);                                   // posed now, not in the file's A-pose until something animates it
  };
  u.wake = () => {
    if (held) return;
    held = true;
    const t = ++token;
    take(def.file).then(async (g) => {
      if (def.skin) dress(g, def.skin);                  // a bare file gets its pictures just before it's cloned
      const clips = await clipsFor(key, def, g, mx);
      if (t === token) { tries = 0; use(g, clips); }
    }).catch((e) => {
      console.warn('model', key, 'failed to load', e);
      if (t !== token) return;
      held = false;                                      // nothing of it was taken; ask again in a while, a few times
      if (++tries <= 3) setTimeout(() => { if (t === token) u.wake(); }, 1500 * tries);
    });
  };
  u.sleep = () => {
    token++;
    if (!held) return;
    held = false;
    drop(def.file);
    if (!body) return;
    u.mixer.stopAllAction();
    for (const o of u.gearObjs || []) o.removeFromParent();   // the gear's own models are shared: off, not freed
    u.gearObjs = []; u.gearToken = (u.gearToken || 0) + 1;
    holder.remove(body);
    body.traverse((o) => { if (o.isMesh) { o.material.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); } });
    if (glow) { holder.remove(glow); glow.material.map.dispose(); glow.material.dispose(); glow = null; }
    body = u.mixer = u.clips = u.post = u.rig = u.dyeMats = u.playing = u.props = null;
  };
  if (!asleep) u.wake();
  return holder;
}
// Loads a figure's body, or frees it (and its file, once nobody else wears it). Neither does anything to a stand-in.
export const wake = (model) => model?.userData.wake?.();
export const sleep = (model) => model?.userData.sleep?.();

// One blob of dark under each unit, instead of real shadows.
export function shadowDisc(r = 0.34) {
  const m = new THREE.Mesh(G('disc' + r, () => new THREE.CircleGeometry(r, 16)), mat(0x000000, { transparent: true, opacity: 0.32, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = 1;
  m.userData.disc = true;                                // gfx/outline.js rings it in the side's colour
  return m;
}

// Text on a sprite: name tags, signs, the red "!".
export function label(text, { color = '#e9dcc4', size = 44, bg = 'rgba(8,5,4,.72)', scale = 1, bold = true } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const font = `${bold ? '700 ' : ''}${size}px Cinzel, Georgia, serif`;
  x.font = font;
  const w = Math.ceil(x.measureText(text).width) + 28, h = size + 22;
  c.width = w; c.height = h;
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(0, 0, w, h, 10); x.fill(); }
  x.font = font; x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillText(text, w / 2, h / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set((w / h) * 0.34 * scale, 0.34 * scale, 1);
  s.renderOrder = 20;
  return s;
}
