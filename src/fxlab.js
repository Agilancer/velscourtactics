// The effects lab (fxlab.html): every shape, mesh, floor painter, set piece and skill look on a board, with nothing
// else of the game loaded round it. It stands a small renderer in for the game's (FX only reads scene, cam, target,
// zoom, gl and project) and a small fight in for Battle (Show only asks it where things are and to wait).
//
//   lab.list()                     what there is: { sheets, shapes, schools, meshes, painters, spells, skills, statuses }
//   lab.sheet(name, page, opts)    lay a sheet out and start it: shapes | schools | meshes | floor | spells | status |
//                                  looks (opts.el, opts.who or opts.ids) ; returns how many pages it has
//   lab.step(dt, n)                run the clock by hand (a headless browser has no frames of its own); async
//   lab.cast(id, opts)             one skill through Show, begin to end, on the middle of the board
//   lab.spell(name, opts)          one set piece on the middle of the board
//   lab.clear()                    an empty board
// With ?sheet=spells&page=0 in the address it opens on that sheet. tools: see docs in the report (fxshot).
import * as THREE from 'three';
import { FX, PAL, palOf } from './gfx/fx.js';
import { SHAPE, SCHOOLS, GLYPH } from './gfx/shapes.js';
import { MESH_NAMES } from './gfx/meshes.js';
import { PAINTER_NAMES } from './gfx/floor.js';
import { SPELLS, SPELL_NAMES } from './gfx/spells.js';
import { Show, LOOK } from './game/show.js';
import { CLASSES, STATUS, findSkill } from './data/classes.js';
import { ZOMBIES } from './data/enemies.js';

const CAM = new THREE.Vector3(20, 16.5, 20);
const RIGHT = new THREE.Vector3(1, 0, -1).normalize(), BACK = new THREE.Vector3(-1, 0, -1).normalize();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

class Stage {
  constructor(canvas) {
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.gl.setPixelRatio(1); this.gl.outputColorSpace = THREE.SRGBColorSpace;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x07060a);
    this.zoom = 14; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
    this.target = V(0, 0, 0);
    this.units = new THREE.Group(); this.scene.add(this.units);
    this.scene.add(new THREE.HemisphereLight(0x8a90b0, 0x2a2420, 1.1));
    const sun = new THREE.DirectionalLight(0xffe2c0, 1.6); sun.position.set(-6, 10, 4); this.scene.add(sun);
    // the ground: the dull green-grey of the Hollow's grass, squared off so a size can be read against it
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { g.fillStyle = (i + j) % 2 ? '#39402f' : '#343a2c'; g.fillRect(i * 64, j * 64, 64, 64); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    this.floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }));
    this.scene.add(this.floorMesh);
    this.resize(); addEventListener('resize', () => this.resize());
  }
  resize() {
    const w = innerWidth, h = innerHeight, a = w / h, z = this.zoom * (a < 1 ? 1.25 : 1);
    this.gl.setSize(w, h, false);
    this.cam.left = -z * a / 2; this.cam.right = z * a / 2; this.cam.top = z / 2; this.cam.bottom = -z / 2; this.cam.updateProjectionMatrix();
  }
  project(x, y, z) { const v = V(x, y, z).project(this.cam); return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight }; }
  render() { this.cam.position.copy(this.target).add(CAM); this.cam.lookAt(this.target); this.cam.updateMatrixWorld(); this.gl.render(this.scene, this.cam); }
}

const r = new Stage(document.getElementById('view'));
r.render();
const fx = r.fx = new FX(r);
const labels = document.getElementById('labels');

// ---- a fight to stand in for Battle ----
const dummy = (x, z, side = 'foe', o = {}) => {
  const h = o.h || 1.6, m = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, h - 0.56, 4, 10), new THREE.MeshLambertMaterial({ color: side === 'foe' ? 0x6a7466 : 0x8a7f9a }));
  body.position.y = h / 2; m.add(body); m.position.set(x, 0, z); m.userData.height = h; r.units.add(m);
  return { x, z, side, model: m, alive: true, st: [], hp: 100, maxhp: 100, color: side === 'foe' ? '#c8e8d8' : '#ffe2a0', name: o.name || (side === 'foe' ? 'The dead' : 'Someone'), undead: side === 'foe', ...o };
};
const b = {
  r, w: { y: () => 0 }, g: { pace: 1 }, units: [], hazards: [], zones: [], walls: [], traps: [], camAt: null,
  hud: document.getElementById('hud'), floats: document.getElementById('floats'),
  unitAt(x, z) { return this.units.find((u) => u.alive && u.x === x && u.z === z); },
  inBounds: () => true,
  wait: (ms) => fx.wait(ms / 1000),
  later: (fn, ms) => fx.timed(ms / 1000, null, fn),
  aoeTiles(sk, x, z) { const out = [], a = sk.aoe || 0; for (let dz = -a; dz <= a; dz++) for (let dx = -a; dx <= a; dx++) if (Math.abs(dx) + Math.abs(dz) <= a) out.push({ x: x + dx, z: z + dz }); return out; },
  shapeTiles(u, sk, x, z) {
    if (sk.shape !== 'line' && sk.shape !== 'cone') return this.aoeTiles(sk, x, z);
    const dx = Math.sign(x - u.x), dz = Math.sign(z - u.z), out = [], n = sk.r?.[1] || 3;
    for (let i = 1; i <= n; i++) { out.push({ x: u.x + dx * i, z: u.z + dz * i }); if (sk.shape === 'cone') for (let k = 1; k < i; k++) out.push({ x: u.x + dx * i - dz * k, z: u.z + dz * i + dx * k }, { x: u.x + dx * i + dz * k, z: u.z + dz * i - dx * k }); }
    return out;
  },
};
const show = new Show(b);

// every skill there is, by id: the classes', the dead's
const SKILLS = {};
for (const [cid, c] of Object.entries(CLASSES)) for (const s of c.skills || []) SKILLS[s.id] = { ...s, who: cid };
for (const z of ZOMBIES) for (const s of z.skills || []) if (s && typeof s === 'object' && s.id) SKILLS[s.id] ??= { ...s, who: z.id, foe: true };

const lab = window.lab = {
  r, fx, b, show, SPELLS, SKILLS, LOOK, t: 0, cells: [], errors: [],
  list: () => ({ sheets: ['shapes', 'schools', 'meshes', 'floor', 'spells', 'status', 'looks'], shapes: Object.keys(SHAPE), schools: SCHOOLS, meshes: MESH_NAMES, painters: PAINTER_NAMES, spells: SPELL_NAMES, skills: Object.keys(SKILLS), statuses: Object.keys(STATUS), glyphs: Object.keys(GLYPH) }),
  clear() {
    show.clear(); for (const u of b.units) r.units.remove(u.model); b.units.length = 0; b.hazards.length = 0; b.zones.length = 0; b.walls.length = 0;
    labels.textContent = ''; this.cells = []; this.loop = null; fx.dim(0); fx.zoom(1, 99); b.camAt = null;
  },
  // a screen-square grid on the iso ground: cell i of n, cols across
  grid(n, cols, sx = 4, sz = 4.6) {
    const rows = Math.ceil(n / cols), out = [];
    for (let i = 0; i < n; i++) { const cx = (i % cols) - (cols - 1) / 2, cz = (rows - 1) / 2 - Math.floor(i / cols); out.push(V(0, 0, 0).addScaledVector(RIGHT, cx * sx).addScaledVector(BACK, cz * sz)); }
    r.zoom = Math.max(cols * sx * innerHeight / innerWidth, rows * sz * 0.62) + 3.5; r.resize(); r.target.set(0, 0.6, 0);
    return out;
  },
  label(p, text) { const e = document.createElement('i'); e.textContent = text; labels.append(e); this.cells.push({ p: p.clone(), e }); },
  placeLabels() { r.render(); for (const c of this.cells) { const s = r.project(c.p.x + 0.9, 0, c.p.z + 0.9); c.e.style.left = s.x + 'px'; c.e.style.top = (s.y + 4) + 'px'; } },
  unit(p, side, o) { const u = dummy(Math.round(p.x), Math.round(p.z), side, o); u.model.position.set(p.x, 0, p.z); b.units.push(u); return u; },
  // run the clock: n steps of dt. Promises that wait on the clock get their turn between steps.
  async step(dt = 1 / 30, n = 1) {
    for (let i = 0; i < n; i++) {
      this.t += dt;
      try { this.loop?.(dt); show.tick(dt); fx.update(dt); } catch (e) { this.errors.push(String(e.stack || e).slice(0, 400)); }
      await null; await null; await null;
    }
    fx.shaken(() => r.render()); this.placeLabels();
  },
  try(fn) { try { const p = fn(); p?.catch?.((e) => this.errors.push(String(e.stack || e).slice(0, 400))); return p; } catch (e) { this.errors.push(String(e.stack || e).slice(0, 400)); } },

  sheet(name, page = 0, o = {}) {
    this.clear(); this.name = name;
    const per = o.per || 15, cols = o.cols || 5;
    const pageOf = (all) => all.slice(page * per, page * per + per);
    if (name === 'shapes') {
      // each shape held open in one school, breathing through its age
      const el = o.el || 'fire', all = Object.keys(SHAPE), per2 = o.per || 28, items = all.slice(page * per2, (page + 1) * per2), at = this.grid(items.length, o.cols || 7, 3.4, 4);
      const ground = { ring: 1, disc: 1, rune: 1, shock: 1, mark: 1, sigil: 1, crack: 1, pool: 1, frost: 1, blast: 1 };
      items.forEach((k, i) => this.label(at[i], k));
      this.loop = () => items.forEach((k, i) => {
        const g = at[i], age = (this.t * 0.6 + i * 0.13) % 1, up = k === 'column' || k === 'tongue' || k === 'flame';
        if (k === 'beam' || k === 'bolt' || k === 'trail' || k === 'ray') fx.shape(k, el, V(g.x - 0.9, k === 'ray' ? 2.6 : 0.5, g.z + 0.9), k === 'ray' ? 0.5 : 0.3, { to: k === 'ray' ? V(g.x, 0, g.z) : V(g.x + 0.9, 1.6, g.z - 0.9), age: this.t, seed: i });
        else if (k === 'smear') fx.shape(k, el, V(g.x, 1, g.z), 1.2, { age, seed: i, turn: 0.4 });
        else if (k === 'wall') fx.shape(k, el, V(g.x, 0, g.z), 1.6, { axis: RIGHT, len: 2.4, seed: i });
        else if (ground[k]) fx.shape(k, el, V(g.x, 0.03, g.z), 1.3, { age: k === 'mark' || k === 'rune' || k === 'sigil' || k === 'pool' ? this.t : age, seed: i + 1, fill: 0.5 + 0.5 * Math.sin(this.t * 2) });
        else if (up) fx.shape(k, el, V(g.x, 0, g.z), k === 'column' ? 3 : 1.6, { w: 0.5, age: this.t, seed: i + 1 });
        else fx.shape(k, el, V(g.x, 1, g.z), k === 'glyph' ? 0.7 : 1, { age: k === 'orb' || k === 'vortex' || k === 'dome' || k === 'halo' || k === 'glyph' ? this.t : age, seed: i + 1, sign: i % 17 });
      });
      return Math.ceil(all.length / per2);
    }
    if (name === 'schools') {
      // the ramps: a row of shapes for every school, to see each colour hold from core to edge
      const kinds = o.kinds || ['orb', 'flame', 'blast', 'ring', 'rune', 'bolt', 'column', 'puff'], at = this.grid(SCHOOLS.length * kinds.length, kinds.length, 2.6, 2.1);
      SCHOOLS.forEach((el, j) => this.label(at[j * kinds.length], el));
      const ground = { ring: 1, rune: 1, disc: 1, shock: 1, sigil: 1, frost: 1, blast: 0 };
      this.loop = () => SCHOOLS.forEach((el, j) => kinds.forEach((k, i) => {
        const g = at[j * kinds.length + i], age = (this.t * 0.6 + i * 0.1) % 1;
        if (k === 'bolt' || k === 'beam') fx.shape(k, el, V(g.x - 0.7, 0.3, g.z + 0.7), 0.25, { to: V(g.x + 0.7, 1.2, g.z - 0.7), age: this.t, seed: j });
        else if (ground[k]) fx.shape(k, el, V(g.x, 0.03, g.z), 0.9, { age: k === 'rune' ? this.t : age, seed: j + 1 });
        else if (k === 'column') fx.shape(k, el, V(g.x, 0, g.z), 1.5, { w: 0.4, age: this.t, seed: j + 1 });
        else fx.shape(k, el, V(g.x, 0.7, g.z), 0.7, { age: k === 'flame' || k === 'orb' ? this.t : age, seed: j + 1 });
      }));
      return 1;
    }
    if (name === 'meshes') {
      const at = this.grid(MESH_NAMES.length, 6, 3.4, 4);
      MESH_NAMES.forEach((m, i) => { this.label(at[i], m); const el = ['fire', 'earth', 'cold', 'storm', 'holy', 'shadow'][i % 6], P = palOf(el); fx.mesh({ mesh: m, at: V(at[i].x, 1.1, at[i].z), life: 1e6, scale: 0.9, spin: V(0.4, 1.2, 0), tint: m === 'meteor' ? 0x4a2a1a : 0xffffff, glow: P.mid, fade: 0 }); });
      return 1;
    }
    if (name === 'floor') {
      const at = this.grid(PAINTER_NAMES.length + 2, 4, 6.4, 6.4), pals = ['holy', 'holy', 'holy', 'shadow', 'light', 'cold', 'fire', 'storm'];
      PAINTER_NAMES.slice(0, 4).forEach((n, i) => { this.label(at[i], n); fx.floor(n, at[i], 2.4, 1e6, { el: pals[i], sigil: 'skull', hostile: n === 'telegraph', k: (t) => (t * 0.5) % 1 }); });
      this.label(at[4], 'telegraph tiles'); fx.floor('telegraph', at[4], 2.4, 1e6, { hostile: true, tiles: [{ dx: 0, dz: 0 }, { dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }, { dx: 2, dz: 0 }], span: 5, k: (t) => (t * 0.5) % 1 });
      this.loop = null; this.more = PAINTER_NAMES.slice(4);
      // only four plates live at once, so the rest are the second page
      if (page === 1) { this.clear(); const at2 = this.grid(4, 4, 6.4, 6.4); PAINTER_NAMES.slice(4, 8).forEach((n, i) => { this.label(at2[i], n); fx.floor(n, at2[i], 2.4, 1e6, { el: pals[4 + i] }); }); }
      if (page === 0) { fx.painter.clear?.(); this.clear(); const at2 = this.grid(4, 4, 6.4, 6.4); ['glyph', 'telegraph', 'holySigil', 'pentagram'].forEach((n, i) => { this.label(at2[i], n); fx.floor(n, at2[i], 2.4, 1e6, n === 'telegraph' ? { hostile: true, tiles: [{ dx: 0, dz: 0 }, { dx: 1, dz: 0 }, { dx: -1, dz: 0 }, { dx: 0, dz: 1 }, { dx: 0, dz: -1 }, { dx: 2, dz: 0 }], span: 5, k: (t) => (t * 0.5) % 1 } : { el: pals[i], sigil: 'skull' }); }); }
      return 2;
    }
    if (name === 'spells') {
      const items = pageOf(SPELL_NAMES), at = this.grid(items.length, cols, 5.2, 5.4), held = [];
      items.forEach((n, i) => {
        this.label(at[i], n);
        const g = V(at[i].x, 0.02, at[i].z), u = this.unit(g, 'foe'), from = V(g.x - 1.6, 1, g.z + 1.6), mid = V(g.x, 0.9, g.z);
        const go = () => this.try(() => SPELLS[n](fx, { g, at: mid, to: mid, from, target: u.model, h: 1.6, r: 1.3, s: 1, a: V(g.x - 1, 0.02, g.z + 1), b: V(g.x + 1, 0.02, g.z - 1), pts: [from, mid, V(g.x + 1.4, 0.9, g.z - 0.6)], ...(o.el ? { el: o.el } : {}) }));
        const h = go(); if (h && typeof h.end === 'function') held.push(h);
        this.cells[this.cells.length - 1].again = go;
      });
      return Math.ceil(SPELL_NAMES.length / per);
    }
    if (name === 'status') {
      const ids = pageOf(Object.keys(STATUS)), at = this.grid(ids.length, cols, 3.6, 4.4);
      ids.forEach((id, i) => { this.label(at[i], id); const u = this.unit(at[i], i % 2 ? 'party' : 'foe'); u.st.push({ id, turns: 9 }); });
      return Math.ceil(Object.keys(STATUS).length / per);
    }
    if (name === 'looks') {
      // skills through Show, each with a caster and someone to take it: by class (who), by school (el), or a list (ids)
      let ids = o.ids || Object.keys(SKILLS).filter((id) => (o.who ? SKILLS[id].who === o.who : true) && (o.el ? (LOOK[id]?.el || SKILLS[id].el) === o.el : true));
      const all = ids; ids = all.slice(page * (o.per || 8), (page + 1) * (o.per || 8));
      const at = this.grid(ids.length, o.cols || 4, 8.5, 11);
      ids.forEach((id, i) => { this.label(at[i], id); this.castAt(id, at[i], i * (o.stagger ?? 0)); });
      return Math.ceil(all.length / (o.per || 8));
    }
    return 0;
  },
  // one skill, begin to end, round a point: the caster down-left of it, whoever takes it up-right
  castAt(id, c, delay = 0) {
    const sk = SKILLS[id] || findSkill(id); if (!sk) { this.errors.push('no skill ' + id); return; }
    const cx = Math.round(c.x), cz = Math.round(c.z), foe = !!sk.foe, self = sk.at === 'self';
    const u = this.unit(V(cx, 0, cz + (self ? 0 : 2)), foe ? 'foe' : 'party', { hero: foe ? null : { cls: sk.who, equip: {} }, zdef: foe ? {} : null, name: sk.who });
    const friendly = ['heal', 'buff', 'cleanse', 'revive', 'tempo'].includes(sk.kind);
    const t = this.unit(V(cx, 0, cz - (self ? 1 : 0)), friendly ? u.side : foe ? 'party' : 'foe');
    const t2 = sk.aoe || sk.chain || sk.shape ? this.unit(V(cx + 1, 0, cz - 1), t.side) : null;
    u.model.rotation.y = Math.atan2(t.x - u.x, t.z - u.z);
    const targets = sk.kind === 'summon' || sk.kind === 'trap' || sk.kind === 'wall' ? [] : [t, t2].filter(Boolean);
    const run = async () => {
      if (delay) await fx.wait(delay);
      const L = show.look(u, sk), tx = self ? u.x : t.x, tz = self ? u.z : t.z;
      await show.begin(u, sk, L, tx, tz);
      await show.travel(u, sk, L, tx, tz, targets, 0);
      show.land(u, sk, L, tx, tz);
      targets.forEach((x, i) => {
        if (i && sk.chain) show.hop(targets[i - 1], x, L);
        if (['phys', 'magic'].includes(sk.kind)) { show.hit(u, x, sk, L, { n: 30, crit: false }, i); show.num(x, 30, 'dmg'); }
        else if (sk.kind === 'heal') show.heal(x, 20, L);
        if (sk.st) show.status(x, Array.isArray(sk.st) ? sk.st[0] : sk.st, true);
      });
      show.after?.(u, sk, L, tx, tz, targets);
      await fx.wait(0.5); show.end();
    };
    return this.try(run);
  },
  cast(id, o = {}) { this.clear(); this.grid(1, 1, 9, 8); r.zoom = o.zoom || 11; r.resize(); return this.castAt(id, V(0, 0, 0)); },
  spell(name, o = {}) { this.clear(); this.grid(1, 1, 9, 8); r.zoom = o.zoom || 11; r.resize(); const g = V(0, 0.02, 0), u = this.unit(g, 'foe'), mid = V(0, 0.9, 0), from = V(-2, 1, 2); return this.try(() => SPELLS[name](fx, { g, at: mid, to: mid, from, target: u.model, h: 1.6, r: 1.5, s: 1, a: V(-1, 0.02, 1), b: V(1, 0.02, -1), pts: [from, mid, V(1.4, 0.9, -0.6)], ...o })); },
};
addEventListener('error', (e) => lab.errors.push(String(e.message)));
addEventListener('unhandledrejection', (e) => lab.errors.push(String(e.reason?.stack || e.reason).slice(0, 400)));

// ---- the page: a bar of sheets, and frames of its own when the browser has them ----
const bar = document.getElementById('bar');
const btn = (t, fn) => { const e = document.createElement('button'); e.textContent = t; e.onclick = fn; bar.append(e); return e; };
let cur = ['spells', 0, {}];
const open = (n, p = 0, o = {}) => { cur = [n, p, o]; const pages = lab.sheet(n, p, o); return pages; };
for (const n of ['shapes', 'schools', 'meshes', 'floor', 'spells', 'status']) btn(n, () => open(n));
btn('next page', () => { const pages = lab.sheet(cur[0], cur[1] + 1, cur[2]); if (cur[1] + 1 < pages) cur[1]++; else open(cur[0], 0, cur[2]); });
btn('again', () => open(...cur));
const sel = document.createElement('select'); sel.innerHTML = '<option value="">looks by class…</option>' + [...new Set(Object.values(SKILLS).map((s) => s.who))].map((w) => `<option>${w}</option>`).join(''); sel.onchange = () => sel.value && open('looks', 0, { who: sel.value, stagger: 0.6 }); bar.append(sel);
const sel2 = document.createElement('select'); sel2.innerHTML = '<option value="">shapes in…</option>' + SCHOOLS.map((w) => `<option>${w}</option>`).join(''); sel2.onchange = () => sel2.value && open('shapes', 0, { el: sel2.value }); bar.append(sel2);
const q = new URLSearchParams(location.search);
if (q.get('bare') != null) bar.style.display = 'none';
open(q.get('sheet') || 'shapes', +(q.get('page') || 0), { el: q.get('el') || undefined, who: q.get('who') || undefined });
let last = performance.now();
const frame = (now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; lab.step(dt * fx.timeScale()); requestAnimationFrame(frame); };
requestAnimationFrame(frame);
