// The set pieces: Velscour's best effects rebuilt on this game's layers (fx.js, shapes.js, meshes.js, floor.js), with
// its rules of timing and composition kept (velscour/docs/SPELL_FX.md):
//   three beats: something gathers, something lands, something is left behind;
//   an explosion goes flash, fireball, a shock ring a beat later, sparks, late smoke, a scorch;
//   lightning is struck afresh on a two-one-three frame hold, its branches gone before its trunk, a dark underlay
//   under its glow.
// Each is SPELLS.name(fx, o). o is plain: g (a point on the ground), at (a point in the air, a body's middle), from
// and to, el (school), r (radius in tiles), s (size of the occasion, 1 a spell, 2 an ultimate), h (a body's height),
// target (an Object3D to go with). Those that last return a handle with end(); the rest return nothing, or a promise
// that resolves when the blow lands (meteor, skyStrike, summonGate).
import * as THREE from 'three';
import { palOf, CELL } from './fx.js';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const v3 = (p, dy = 0) => new THREE.Vector3(p.x, p.y + dy, p.z);
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
const SKY = new THREE.Vector3(-1.6, 9, -0.8);       // where things come down from, a little up-screen of where they land
const later = (fx, s, fn) => fx.timed(s, null, fn);

export const SPELLS = {
  // ================================================================ storm
  // a fork of lightning from one point to another, with what it does where it lands
  fork(fx, { from, to, el = 'storm', s = 1, ground = false }) {
    fx.fork(from, to, { el, width: 0.07 * s, branches: 2 + Math.round(s), dur: 0.36 });
    fx.shapeBurst('flare', el, from, 0.3, 0.7 * s, 0.2, { alpha: 0.7 });
    fx.sparks(to, 16 * s, palOf(el).mid, 6, 6);
    if (ground) { fx.shapeBurst('disc', 'ash', to, 0.5 * s, 0.6 * s, 2.5, { fade: 'late', ease: 1, alpha: 0.7 }); fx.shapeBurst('shock', el, to, 0.2, 1.2 * s, 0.35, { delay: 0.07 }); }
  },
  // out of the sky: leaders feel their way down, each a little further, then the stroke
  skyStrike(fx, { g, el = 'storm', s = 1, r = 1 }) {
    const P = palOf(el), top = v3(g).add(SKY).add(new THREE.Vector3(rnd(-0.6, 0.6), 0, rnd(-0.6, 0.6)));
    for (let i = 0; i < 3; i++) later(fx, i * 0.055, () => { const k = 0.3 + i * 0.22, end = top.clone().lerp(v3(g), k).add(new THREE.Vector3(rnd(-0.5, 0.5), 0, rnd(-0.5, 0.5))); fx.fork(top, end, { el, width: 0.03, branches: 1, dur: 0.12, dark: false, motes: false, rough: 0.36 }); });
    return new Promise((res) => later(fx, 0.2, () => {
      fx.fork(top, g, { el, width: 0.1 * s, branches: 3 + Math.round(s), dur: 0.42, rough: 0.26 });
      fx.flash(hexs(P.mid), 0.1 * s); fx.light(g, P.mid, 4 * s, 0.5, 9);
      fx.shapeBurst('flare', el, v3(g, 0.15), 0.5, 1.4 * s, 0.26, { alpha: 0.7 });
      fx.shapeBurst('disc', 'ash', g, 0.6 * r, 0.75 * r, 3, { fade: 'late', ease: 1, alpha: 0.75 });
      fx.shapeBurst('shock', el, g, 0.3, (r + 0.9) * s, 0.42, { delay: 0.08 });
      fx.shapeBurst('ring', el, g, 0.2, r * 0.8 + 0.3, 0.3);
      fx.sparks(v3(g, 0.15), 26 * s, P.mid, 7, 6);
      for (let i = 0; i < fx.n(4); i++) { const a = rnd(0, TAU), e = v3(g, 0.05).add(new THREE.Vector3(Math.cos(a) * rnd(0.6, 1.3) * r, 0, Math.sin(a) * rnd(0.6, 1.3) * r)); fx.fork(v3(g, 0.1), e, { el, width: 0.03, branches: 0, dur: 0.2, dark: false, motes: false }); }
      fx.dust(g, 8, 1); fx.shake(0.16 * s); fx.stop(0.04 * s);
      res();
    }));
  },
  // a chain: the bolt jumps from each to the next sixty milliseconds apart, and a faint lattice hangs between them all
  chain(fx, { pts, el = 'storm', s = 1 }) {
    pts.forEach((p, i) => { if (i) later(fx, (i - 1) * 0.06, () => { fx.fork(pts[i - 1], p, { el, width: 0.06 * s, branches: 2, dur: 0.3 }); fx.sparks(p, 10, palOf(el).mid, 5, 6); }); });
    for (let i = 0; i < pts.length; i++) for (let j = i + 2; j < pts.length; j++) fx.shapeBurst('beam', el, pts[i], 0.07, 0.03, 0.45, { to: pts[j], delay: 0.06 * j, alpha: 0.6, style: 0 });
  },
  // lightning crawling over a body while it lasts
  shocked(fx, { target, h = 1.5, el = 'storm' }) {
    return fx.attach(target, (dt, hd) => {
      const p = hd.pos;
      fx.every(hd, 'arc', 7, dt, () => {
        const w = h * 0.3, a = new THREE.Vector3(p.x + rnd(-w, w), p.y + rnd(0.15, 0.9) * h, p.z + rnd(-w, w)), b = a.clone().add(new THREE.Vector3(rnd(-w, w), rnd(-0.35, 0.35) * h, rnd(-w, w)));
        fx.fork(a, b, { el, width: 0.025, branches: 0, dur: rnd(0.08, 0.14), dark: false, motes: false, rough: 0.45, flare: false });
      });
      fx.every(hd, 'sp', 5, dt, () => fx.glow({ x: p.x + rnd(-0.3, 0.3), y: p.y + rnd(0.2, 1) * h, z: p.z + rnd(-0.3, 0.3), vy: -0.6, g: 3, life: 0.3, size: 0.07, color: palOf(el).core, cell: CELL.glow, flicker: 0.7 }));
    });
  },

  // ================================================================ fire
  // the layered blast: a flash a touch wider than it, the fireball, a shock ring a beat later, sparks, charred
  // pieces, smoke that hangs, a scorch with fire still in its veins
  fireBlast(fx, { g, r = 1.5, s = 1, el = 'fire', debris = true }) {
    const P = palOf(el), mid = v3(g, 0.5 * r);
    fx.shapeBurst('flare', el, mid, r * 1.3, r * 1.9, 0.09, { fade: 'none' });
    fx.light(g, P.mid, 7 * s, 0.6, 6 + r * 2);
    later(fx, 0.05, () => {
      fx.shapeBurst('blast', el, mid, r * 0.9, r * 1.55, 0.85, { fade: 'late', ease: 1 });
      fx.shapeBurst('blast', el, v3(g, r * 0.8), r * 0.5, r * 0.95, 0.7, { fade: 'late', ease: 1, delay: 0.06, vel: { x: 0, y: 0.8, z: 0 } });
      fx.shapeBurst('disc', el, g, r * 0.95, r * 1.05, 4.5, { fade: 'late', ease: 1 });
      fx.spray(mid, 14 * s, { speed: 3.4 * r, life: 0.7, size: 0.3, size1: 0.04, color: P.core, color1: P.edge, g: -1.2, drag: 3, cell: CELL.flame, spin: 2 });
    });
    later(fx, 0.13, () => { fx.shapeBurst('shock', el, g, r * 0.3, r * 1.25, 0.42); fx.sparks(v3(g, 0.3), 26 * s, P.mid, 7 * Math.sqrt(r), 8); fx.dust(g, 10, r * 0.8); });
    if (debris) later(fx, 0.1, () => fx.debris(g, 4 + 2 * s, { mesh: ['boulder', 'meteor'], speed: 2.4 * r, up: 5.5, scale: 0.09 * (0.7 + 0.3 * r), tint: 0x2a221e, glow: P.mid, glowK: 1.6, rest: 0.9 }));
    fx.soot(v3(g, 0.3), 3 + 2 * s, r * 0.8, 0.3, 2.2);
  },
  // a rock out of the sky: a mark filling where it will land, the rock with its crust split and molten, then the blast
  meteor(fx, { g, r = 2, s = 1, el = 'fire', size = 0.7, speed = 17 }) {
    const mark = fx.shapeBurst('mark', el, g, r + 0.4, r + 0.4, 9 / speed + 0.1, { fill: 'run', fade: 'none', ease: 1, in: 0.1 });
    return fx.fall(v3(g, 0.2), { el, kind: 'meteor', size, speed, h: 9 }).then(() => {
      mark.end(0.1);
      SPELLS.fireBlast(fx, { g, r, s, el });
      fx.shapeBurst('crack', el, g, r * 0.9, r, 3.5, { fade: 'late', ease: 1 });
      if (s >= 2) SPELLS.mushroom(fx, { g, s: r * 0.6, el });
      fx.shake(0.22 + 0.1 * s); fx.stop(0.05 + 0.03 * s); fx.flash(hexs(palOf(el).core), 0.2 + 0.1 * s);
    });
  },
  // everything drawn in to a point, a held breath, and then it gives
  implode(fx, { g, at, el = 'shadow', r = 1.5, s = 1 }) {
    const p = at || v3(g, 0.8), P = palOf(el);
    fx.shapeBurst('ring', el, g || p, r + 0.6, 0.15, 0.4, { ease: 0.6, fade: 'none', lay: g ? 'ground' : 'bill' });
    fx.shapeBurst('orb', el, p, 0.2, r * 0.7, 0.4, { fade: 'none', ease: 0.7 });
    for (let i = 0; i < fx.n(40); i++) { const a = rnd(0, TAU), d = rnd(0.8, 1.4) * r; fx.glow({ x: p.x + Math.cos(a) * d, y: p.y + rnd(-0.6, 0.8), z: p.z + Math.sin(a) * d, home: { x: p.x, y: p.y, z: p.z, swirl: 0.5 }, life: rnd(0.25, 0.42), size: 0.13, size1: 0.02, color: i % 3 ? P.mid : P.core, cell: CELL.glow, fade: 0.2 }); }
    later(fx, 0.42, () => {
      fx.shapeBurst('flare', el, p, 0.6, r * 2 * s, 0.3); fx.shapeBurst('shock', el, g || p, 0.2, r + 1, 0.4, { lay: g ? 'ground' : 'bill' });
      fx.spray(p, 24 * s, { speed: 4 * r, life: 0.6, size: 0.16, size1: 0.02, color: P.core, color1: P.edge, drag: 3, cell: CELL.glow });
      fx.light(p, P.mid, 5 * s, 0.4);
    });
  },
  // the biggest of them: a stem of fire, a cap rolling up off it, a skirt of dust running out along the ground
  mushroom(fx, { g, s = 1, el = 'fire' }) {
    const P = palOf(el);
    fx.shapeBurst('column', el, g, 2.2 * s, 3.4 * s, 1.5, { w: 0.6 * s, fade: 'late', ease: 1.6 });
    for (let i = 0; i < 4; i++) fx.shapeBurst('blast', el, v3(g, 0.6 * s), 0.9 * s, (1.7 - i * 0.12) * s, 1.5 + i * 0.12, { delay: 0.12 + i * 0.07, fade: 'late', ease: 1, vel: { x: rnd(-0.12, 0.12) + (i - 1.5) * 0.14 * s, y: (1.5 - i * 0.12) * s, z: rnd(-0.1, 0.1) } });
    fx.shapeBurst('shock', el, g, 0.5, 3.4 * s, 0.9, { delay: 0.1, ease: 1.6 });
    fx.shapeBurst('ring', 'earth', g, 0.4, 2.8 * s, 1.1, { delay: 0.16, alpha: 0.6 });
    for (let i = 0; i < fx.n(16); i++) { const a = (i / 16) * TAU; fx.smoke({ x: g.x, y: g.y + 0.15, z: g.z, vx: Math.cos(a) * 3.2 * s, vz: Math.sin(a) * 3.2 * s, vy: 0.25, drag: 2.2, life: rnd(1, 1.6), size: 0.5 * s, size1: 1.3 * s, color: 0x4a3a30, alpha: 0.45, cell: CELL.smoke, spin: rnd(-1, 1) }); }
    fx.soot(v3(g, 2.4 * s), 5, 1.3 * s, 0.9, 2.6);
    fx.light(g, P.mid, 9, 1.2, 12);
  },
  // a blow that splits the ground: cracks running out, a shock, stones thrown up
  slam(fx, { g, el = 'earth', r = 1.4, s = 1 }) {
    const P = palOf(el), hot = el === 'fire' || el === 'storm' || el === 'holy' || el === 'shadow' || el === 'cold' || el === 'acid' || el === 'blood' || el === 'arcane';
    fx.shapeBurst('crack', hot ? el : 'earth', g, r + 0.5, r + 0.6, 3.2, { fade: 'late', ease: 1 });
    fx.shapeBurst('shock', el === 'phys' ? 'earth' : el, g, 0.3, r + 0.9, 0.42, { delay: 0.07 });
    fx.shapeBurst('flare', el, v3(g, 0.2), 0.4, 1.5 * s, 0.16);
    fx.debris(g, 5 + 2 * s, { mesh: 'boulder', speed: 2.2 * r, up: 5 + s, scale: 0.11 * (0.8 + 0.3 * s), tint: 0x6e6052, glow: hot ? P.mid : 0, glowK: 0.9, rest: 0.8 });
    fx.spray(v3(g, 0.1), 10 * s, { speed: 4.5, life: 0.8, size: 0.14, size1: 0.08, color: 0x8a7a64, g: 12, cell: CELL.stone, spin: 6, dark: true, up: 0.9 });
    fx.dust(g, 14, r * 0.9);
    for (let i = 0; i < fx.n(10); i++) { const a = (i / 10) * TAU; fx.smoke({ x: g.x, y: g.y + 0.1, z: g.z, vx: Math.cos(a) * 3 * r, vz: Math.sin(a) * 3 * r, vy: 0.2, drag: 3, life: rnd(0.5, 0.8), size: 0.35, size1: 0.9, color: 0xa89878, alpha: 0.4, cell: CELL.smoke, spin: rnd(-1, 1) }); }
  },
  // a ring of fire running out from the caster
  flameNova(fx, { g, r = 2, el = 'fire', s = 1 }) {
    const P = palOf(el), n = fx.n(14 + r * 4), dur = 0.5;
    fx.shapeBurst('flare', el, v3(g, 0.3), 0.5, 1.6 * s, 0.14);
    fx.shapeBurst('ring', el, g, 0.3, r + 0.5, dur, { ease: 1.5 });
    fx.shapeBurst('shock', el, g, 0.3, r + 0.9, dur + 0.1, { delay: 0.08 });
    const seeds = Array.from({ length: n }, () => rnd(0, 9));
    fx.timed(dur + 0.35, (k, dt, e) => {
      const kk = Math.min(1, e.t / dur), R = (0.3 + (r + 0.2) * (1 - (1 - kk) ** 1.6)), a0 = e.t * 0.6, al = e.t < dur ? 1 : Math.max(0, 1 - (e.t - dur) / 0.35);
      for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; fx.shape('flame', el, { x: g.x + Math.cos(a) * R, y: g.y, z: g.z + Math.sin(a) * R }, (0.75 + 0.35 * Math.sin(seeds[i] * 3)) * (0.6 + 0.4 * s), { w: 0.3, seed: seeds[i], alpha: al }); }
    });
    later(fx, 0.2, () => fx.shapeBurst('disc', el, g, r * 0.9, r + 0.2, 3, { fade: 'late', ease: 1, alpha: 0.8 }));
    fx.sparks(v3(g, 0.2), 20 * s, P.mid, 6, 5); fx.light(g, P.mid, 5, 0.6, 5 + r * 2);
    fx.soot(v3(g, 0.3), 3, r * 0.6, 0.4, 1.8);
  },
  // on fire: tongues of it standing on a body while it lasts
  burning(fx, { target, h = 1.5, el = 'fire' }) {
    const seeds = [rnd(0, 9), rnd(0, 9), rnd(0, 9)], P = palOf(el);
    return fx.attach(target, (dt, hd) => {
      const p = hd.pos;
      for (let i = 0; i < 3; i++) { const a = hd.t * 0.9 + i * 2.1, d = 0.2; fx.shape('tongue', el, { x: p.x + Math.cos(a) * d, y: p.y + h * (0.12 + i * 0.16), z: p.z + Math.sin(a) * d }, h * (0.75 - i * 0.1), { w: 0.26 + 0.05 * i, seed: seeds[i], alpha: 0.85 * hd.a }); }
      fx.every(hd, 'em', 6, dt, () => fx.glow({ x: p.x + rnd(-0.25, 0.25), y: p.y + rnd(0.3, 1) * h, z: p.z + rnd(-0.25, 0.25), vx: rnd(-0.3, 0.3), vy: rnd(1, 1.8), vz: rnd(-0.3, 0.3), life: rnd(0.5, 0.9), size: 0.06, size1: 0.01, color: P.core, color1: P.edge, cell: CELL.glow, flicker: 0.5 }));
      fx.every(hd, 'sm', 1.6, dt, () => fx.smoke({ x: p.x, y: p.y + h, z: p.z, vy: 0.7, life: 1.1, size: 0.3, size1: 0.8, color: 0x2a1a14, alpha: 0.3, cell: CELL.smoke, spin: 1 }));
    });
  },
  // ground that burns: a scorch with fire in its veins, flames wandering over it, embers going up
  inferno(fx, { g, r = 1, el = 'fire' }) {
    const P = palOf(el), disc = fx.shapeBurst('disc', el, g, r * 0.9, r * 1.05, 1, { hold: true, ageHold: 0.15 }), n = Math.max(3, fx.n(4 + r * 3));
    const fl = Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU + rnd(-0.4, 0.4), d: rnd(0.15, 0.8) * r, s: rnd(0, 9), h: rnd(0.5, 0.95) }));
    return fx.loop((dt, hd) => {
      for (const f of fl) { const a = f.a + Math.sin(hd.t * 0.7 + f.s) * 0.4; fx.shape('flame', el, { x: g.x + Math.cos(a) * f.d, y: g.y, z: g.z + Math.sin(a) * f.d }, f.h * (0.85 + 0.15 * Math.sin(hd.t * 3 + f.s)), { w: 0.26, seed: f.s, alpha: hd.a * 0.95 }); }
      fx.every(hd, 'em', 5 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.9) * r; fx.glow({ x: g.x + Math.cos(a) * d, y: g.y + 0.1, z: g.z + Math.sin(a) * d, vx: rnd(-0.2, 0.2), vy: rnd(0.9, 1.9), vz: rnd(-0.2, 0.2), life: rnd(0.6, 1.1), size: 0.06, size1: 0.01, color: P.core, color1: P.edge, cell: CELL.glow, flicker: 0.5 }); });
    }, () => disc.end(0.6));
  },
  // a wall of fire (or of any school's flame) standing between two points
  fireWall(fx, { a, b, el = 'fire', tall = 1.5 }) {
    const A = v3(a), B = v3(b), mid = A.clone().lerp(B, 0.5), ax = B.clone().sub(A), len = ax.length() + 0.9, seed = rnd(0, 9), P = palOf(el);
    ax.normalize();
    // (seen end on it would be a line: it is turned a little toward the eye)
    const stain = fx.shapeBurst('disc', el, mid, len * 0.5, len * 0.55, 1, { hold: true, ageHold: 0.3, alpha: 0.6 });
    return fx.loop((dt, hd) => {
      const grow = Math.min(1, hd.t / 0.35);
      fx.shape('wall', el, mid, tall * (0.3 + 0.7 * grow), { axis: ax, len: len * grow, seed, alpha: hd.a });
      fx.shape('wall', el, mid, tall * 0.7 * grow, { axis: ax, len: len * 0.94 * grow, seed: seed + 3, alpha: hd.a * 0.7 });
      fx.every(hd, 'em', 5 * len, dt, () => { const k = rnd(-0.5, 0.5) * len; fx.glow({ x: mid.x + ax.x * k, y: mid.y + rnd(0.2, tall * 0.7), z: mid.z + ax.z * k, vx: rnd(-0.2, 0.2), vy: rnd(1, 2), vz: rnd(-0.2, 0.2), life: rnd(0.5, 0.9), size: 0.06, size1: 0.01, color: P.core, color1: P.edge, cell: CELL.glow, flicker: 0.5 }); });
    }, () => stain.end(0.6));
  },

  // ================================================================ cold
  // frost running out in six ferned arms, a white ring ahead of it, crystals standing up at its edge, a crust left
  frostNova(fx, { g, r = 2, el = 'cold', s = 1 }) {
    const P = palOf(el);
    fx.shapeBurst('frost', el, g, r + 0.5, r + 0.6, 1.5, { fade: 'late', ease: 1 });
    fx.shapeBurst('ring', el, g, 0.3, r + 0.5, 0.45, { ease: 1.6 });
    fx.shapeBurst('shock', el, g, 0.3, r + 0.9, 0.5, { delay: 0.07 });
    fx.shapeBurst('flare', el, v3(g, 0.3), 0.4, 1.5 * s, 0.16);
    fx.shapeBurst('disc', el, g, r * 0.6, r + 0.3, 3.2, { fade: 'late', delay: 0.15 });
    const n = fx.n(6 + r * 2);
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd(-0.2, 0.2), d = r * rnd(0.75, 1), sc = rnd(0.28, 0.5) * (0.7 + 0.3 * s); later(fx, 0.12 + (d / r) * 0.22, () => { const p = { x: g.x + Math.cos(a) * d, y: g.y, z: g.z + Math.sin(a) * d }; fx.mesh({ mesh: 'crystal', at: p, scale: 0.02, scale2: sc, life: 1.5, fade: 0.5, tint: 0xbfe6ff, glow: P.core, glowK: 0.7, rot: [0, rnd(0, TAU), 0] }); fx.spray(v3(p, 0.2), 3, { speed: 1.4, life: 0.5, size: 0.07, color: P.core, cell: CELL.glint, flicker: 0.6 }); }); }
    for (let i = 0; i < fx.n(5); i++) fx.shapeBurst('puff', el, { x: g.x + rnd(-1, 1) * r * 0.6, y: g.y + 0.25, z: g.z + rnd(-1, 1) * r * 0.6 }, 0.4, 1.1, rnd(0.9, 1.4), { fade: 'inout', alpha: 0.55, delay: 0.1 + i * 0.05, vel: { x: rnd(-0.3, 0.3), y: 0.25, z: rnd(-0.3, 0.3) } });
    fx.spray(v3(g, 0.3), 20 * s, { speed: 3 * Math.sqrt(r), life: 1, size: 0.08, color: P.core, cell: CELL.glint, drag: 2, flicker: 0.7 });
    fx.light(g, P.mid, 4, 0.6, 5 + r * 2);
  },
  // ice breaking: shards thrown on arcs, landing, skittering, a breath of cold where it was
  shatter(fx, { at, g, el = 'cold', s = 1 }) {
    const P = palOf(el), gy = g ? g.y : at.y - 0.8;
    fx.shapeBurst('flare', el, at, 0.5, 1.7 * s, 0.18);
    fx.shapeBurst('glyph', el, at, 0.4, 1.3 * s, 0.3, { sign: 'spark', turn: rnd(0, 1) });
    fx.shapeBurst('shock', el, at, 0.2, 1.4 * s, 0.35, { lay: 'bill', delay: 0.06 });
    fx.debris(at, 8 * s, { mesh: 'shard', speed: 3.4, up: 4.4, scale: 0.16, tint: 0xbfe6ff, glow: P.core, glowK: 0.8, ground: gy + 0.05, rest: 0.5, bounce: 0.4, dust: false });
    fx.spray(at, 18 * s, { speed: 5, life: 0.8, size: 0.2, size1: 0.05, color: P.core, color1: P.mid, g: 8, cell: CELL.shard, spin: 8 });
    fx.spray(at, 16 * s, { speed: 2, life: 1, size: 0.08, color: P.core, cell: CELL.glint, drag: 2, flicker: 0.7 });
    fx.shapeBurst('puff', el, at, 0.5, 1.4 * s, 1.1, { fade: 'inout', alpha: 0.6 });
    if (g) fx.shapeBurst('disc', el, g, 0.5, 1.0 * s, 2.4, { fade: 'late' });
  },
  // frozen ground, while it lasts
  frostCrust(fx, { g, r = 1, el = 'cold' }) {
    const P = palOf(el), disc = fx.shapeBurst('disc', el, g, r * 0.7, r * 1.05, 1, { hold: true }), fern = fx.shapeBurst('frost', el, g, r * 0.6, r, 1, { hold: true, ageHold: 0.9, alpha: 0.7 });
    return fx.loop((dt, hd) => {
      fx.every(hd, 'gl', 4 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.9) * r; fx.glow({ x: g.x + Math.cos(a) * d, y: g.y + rnd(0.05, 0.5), z: g.z + Math.sin(a) * d, vy: 0.15, life: rnd(0.5, 0.9), size: 0.07, color: P.core, cell: CELL.glint, flicker: 0.8 }); });
      fx.every(hd, 'mist', 1.2 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.7) * r; fx.shapeBurst('puff', el, { x: g.x + Math.cos(a) * d, y: g.y + 0.2, z: g.z + Math.sin(a) * d }, 0.3, 0.8, 1.6, { fade: 'inout', alpha: 0.35, vel: { x: rnd(-0.2, 0.2), y: 0.1, z: rnd(-0.2, 0.2) } }); });
    }, () => { disc.end(0.6); fern.end(0.6); });
  },

  // ================================================================ holy and light
  // a cross of light flaring where a blow of the Light lands
  holyCross(fx, { at, el = 'holy', s = 1 }) {
    fx.shapeBurst('flare', el, at, 0.6, 2.2 * s, 0.3);
    fx.shapeBurst('glyph', el, at, 0.5 * s, 1.5 * s, 0.55, { sign: 'cross', fade: 'late', ease: 3 });
    fx.shapeBurst('halo', el, at, 0.8 * s, 1.6 * s, 0.5, { extra: 1 });
    fx.spray(at, 16 * s, { speed: 2.4, life: 0.9, size: 0.14, size1: 0.03, color: palOf(el).core, color1: palOf(el).mid, g: -1, drag: 2, cell: CELL.glint, flicker: 0.5 });
  },
  // shafts let down from above, one after another, with motes drifting down them
  godRays(fx, { g, r = 1.5, n = 5, el = 'holy', dur = 1.6 }) {
    const P = palOf(el);
    for (let i = 0; i < fx.n(n); i++) {
      const a = rnd(0, TAU), d = rnd(0, 0.8) * r, foot = { x: g.x + Math.cos(a) * d, y: g.y, z: g.z + Math.sin(a) * d }, top = v3(foot).add(new THREE.Vector3(-1.5 + rnd(-0.3, 0.3), 8, -0.75));
      fx.shapeBurst('ray', el, top, rnd(0.2, 0.4), rnd(0.3, 0.55), dur * rnd(0.7, 1), { to: foot, delay: i * 0.09, fade: 'inout', alpha: 0.5, ease: 1 });
      fx.shapeBurst('halo', el, v3(foot, 0.05), 0.3, 0.7, dur * 0.8, { delay: i * 0.09 + 0.1, fade: 'inout', lay: 'ground', alpha: 0.8 });
    }
    fx.timed(dur, (k, dt, e) => fx.every(e, 'm', 14, dt, () => { const a = rnd(0, TAU), d = rnd(0, 1) * r; fx.glow({ x: g.x + Math.cos(a) * d - 0.5, y: g.y + rnd(1.5, 3.5), z: g.z + Math.sin(a) * d - 0.25, vx: 0.2, vy: -0.9, vz: 0.1, life: rnd(0.8, 1.4), size: 0.08, size1: 0.02, color: P.core, cell: CELL.glint, flicker: 0.6 }); }));
  },
  // feathers of light coming down and turning as they fall
  feathers(fx, { at, n = 8, el = 'holy', r = 0.8 }) {
    for (let i = 0; i < fx.n(n); i++) fx.shapeBurst('glyph', el, { x: at.x + rnd(-r, r), y: at.y + rnd(0.6, 1.8), z: at.z + rnd(-r, r) }, 0.2, 0.24, rnd(1.4, 2.2), { sign: 'feather', fade: 'inout', delay: i * 0.07, vel: { x: rnd(-0.25, 0.25), y: rnd(-0.75, -0.45), z: rnd(-0.25, 0.25) }, turn: rnd(-1, 1), spin: rnd(-1.6, 1.6), alpha: 0.9 });
  },
  // being mended: a column standing on them, a ring opening, motes going up it
  healColumn(fx, { g, h = 1.5, el = 'light', s = 1 }) {
    const P = palOf(el);
    fx.shapeBurst('column', el, g, h * 1.9 * s, h * 2.5 * s, 0.9, { w: 0.5 * s, fade: 'inout', ease: 2 });
    fx.shapeBurst('ring', el, g, 0.2, 0.95 * s, 0.6);
    fx.shapeBurst('rune', el, g, 0.5, 0.8 * s, 0.9, { fade: 'inout', holy: el === 'holy' });
    fx.shapeBurst('glyph', el, v3(g, h * 0.5), 0.26, 0.34, 0.9, { sign: el === 'holy' ? 'cross' : 'spark', fade: 'inout', vel: { x: 0, y: 1.3, z: 0 } });
    fx.swirl(g, P.mid, 14 * s, 0.45, 2, CELL.glint, 0.14, 1);
    fx.spray(v3(g, h * 0.3), 8, { speed: 0.6, life: 1.2, size: 0.11, size1: 0.02, color: P.core, g: -1.4, cell: CELL.glow, up: 1 });
    fx.light(g, P.mid, 2.4, 0.6);
  },

  // ================================================================ the dark, and the rest
  // a curse's circle written on the ground under them: inscribed fast, a flare, motes, a sign over their head
  curse(fx, { g, r = 0.9, el = 'shadow', sigil = 'skull', h = 1.5, dur = 1.5 }) {
    const P = palOf(el);
    fx.floor('glyph', g, r, dur, { el, sigil, n: el === 'shadow' ? 5 : 7, seed: Math.floor(rnd(0, 9)) });
    fx.shapeBurst('glyph', el, v3(g, h + 0.35), 0.2, 0.42, dur * 0.8, { sign: sigil === 'eye' ? 'eye' : 'skull', fade: 'inout', delay: 0.3, vel: { x: 0, y: 0.25, z: 0 } });
    later(fx, 0.5, () => { fx.shapeBurst('flare', el, v3(g, 0.1), 0.3, 1.4, 0.25, { lay: 'ground' }); fx.spray(v3(g, 0.1), 14, { speed: 0.9, life: 1.1, size: 0.1, size1: 0.02, color: P.mid, color1: P.edge, g: -1.2, cell: CELL.glow, up: 1, jitter: r * 0.7 }); });
  },
  // a tear in the air to step through: used where they leave and where they arrive
  rift(fx, { at, g, el = 'shadow', h = 1.5, arrive = false }) {
    const P = palOf(el), base = g || v3(at, -h * 0.5), top = v3(base, h * 1.25), d0 = arrive ? 0 : 0;
    fx.shapeBurst('beam', el, base, 0.05, 0.3, 0.42, { to: top, style: 0, extra: 0.05, fade: 'inout', delay: d0, ease: 3 });
    fx.shapeBurst('vortex', el, base, 0.3, 0.9, 0.5, { fade: 'inout' });
    fx.shapeBurst('flare', el, v3(base, h * 0.55), 0.3, 1.5, 0.3, { delay: 0.05 });
    if (arrive) { fx.gather(v3(base, h * 0.55), P.core, 18, 1.2, 0.22, CELL.glint, 0.12); fx.shapeBurst('ring', el, base, 0.2, 1.1, 0.4, { delay: 0.1 }); }
    else { fx.spray(v3(base, h * 0.55), 20, { speed: 2.4, life: 0.5, size: 0.13, size1: 0.02, color: P.mid, cell: CELL.glint, drag: 2 }); fx.shapeBurst('ring', el, base, 1, 0.15, 0.3, { fade: 'none', ease: 0.7 }); }
    for (let i = 0; i < fx.n(3); i++) fx.shapeBurst('puff', el, v3(base, h * rnd(0.2, 0.8)), 0.3, 0.8, 0.7, { extra: 0.8, fade: 'inout', delay: i * 0.05 });
    fx.light(base, P.mid, 3, 0.4);
  },
  // what leaves a body when it dies: wisps winding up and away
  soulWisps(fx, { at, n = 3, el = 'light', h = 1.5 }) {
    const P = palOf(el);
    for (let i = 0; i < Math.max(1, fx.n(n)); i++) {
      const a0 = rnd(0, TAU), w = rnd(2.5, 4) * (i % 2 ? 1 : -1), rise = rnd(1.5, 2.2), rib = fx.trail({ color: P.core, color1: P.edge, width: 0.16, life: 0.5, alpha: 0.85 }), p = new THREE.Vector3(), life = rnd(1.1, 1.5);
      fx.timed(life, (k, dt, e) => {
        const r = 0.28 * (1 - k * 0.5) + 0.1 * Math.sin(k * 9 + i);
        p.set(at.x + Math.cos(a0 + e.t * w) * r, at.y + e.t * rise * (0.5 + k), at.z + Math.sin(a0 + e.t * w) * r);
        rib.push(p);
        fx.shape('halo', el, p, 0.22 * (1 - k * 0.6), { extra: 1, alpha: 1 - k * k });
      }, () => rib.end());
    }
  },
  // held: tendrils come up out of the ground round their feet and close on them. A handle; end() lets go.
  tendrils(fx, { target, g, h = 1.5, el = 'shadow', n = 5 }) {
    const P = palOf(el), col = el === 'shadow' ? 0x3a1a5a : el === 'poison' || el === 'wind' || el === 'light' ? 0x2a4a1a : P.edge;
    const ts = Array.from({ length: n }, (_, i) => ({ a: (i / n) * TAU + rnd(-0.3, 0.3), s: rnd(0, 9), len: rnd(0.55, 0.85), dark: fx.trail({ color: 0x0a0610, width: 0.16, life: 9, add: false, alpha: 1, taper: 1, max: 14, order: 41 }), lit: fx.trail({ color: P.mid, color1: col, width: 0.06, life: 9, alpha: 1, taper: 1, max: 14 }) }));
    const pt = new THREE.Vector3();
    const stain = fx.shapeBurst('rune', el, g || target.position, 0.4, 0.62, 1, { hold: true, alpha: 0.6 });
    const hd = fx.loop((dt, q) => {
      const base = target ? target.position : g, grow = Math.min(1, q.t / 0.35) * q.a;
      for (const t of ts) {
        // each is redrawn whole every frame: a spiral from the ground up round the body, swaying
        t.dark.pts.length = 0; t.lit.pts.length = 0;
        for (let j = 0; j <= 10; j++) {
          const k = (j / 10) * grow, r = 0.55 * (1 - k * 0.6), a = t.a + k * 3.2 + Math.sin(q.t * 1.8 + t.s + k * 4) * 0.18;
          pt.set(base.x + Math.cos(a) * r, base.y + 0.03 + k * h * t.len, base.z + Math.sin(a) * r);
          t.dark.pts.push({ x: pt.x, y: pt.y, z: pt.z, t: j * 0.3 }); t.lit.pts.push({ x: pt.x, y: pt.y, z: pt.z, t: j * 0.3 });
        }
      }
    }, () => { for (const t of ts) { t.dark.pts.length = 0; t.lit.pts.length = 0; t.dark.end(); t.lit.end(); } stain.end(0.3); });
    for (const t of ts) { t.dark.life = 9; t.lit.life = 9; }
    return hd;
  },
  // a ward: a ball of six-sided panes round them, a band of light climbing it. hit() flares it; end() breaks it.
  // It is a little under a tile across (a ward on each of two neighbours doesn't make one wall of light), bright as it
  // goes up and faint after (a quarter), flaring again when it is struck. r: its radius, for one round several (show.js).
  dome(fx, { target, h = 1.5, el = 'arcane', s = 1, r }) {
    let hit = 0;
    const R = r ?? Math.max(0.42, h * 0.31) * s;
    const hd = fx.attach(target, (dt, q) => {
      hit = Math.max(0, hit - dt * 3);
      const flash = q.t < 0.6 ? 1 - q.t / 0.6 : 0;
      fx.shape('dome', el, { x: q.pos.x, y: q.pos.y + Math.max(R * 0.95, h * 0.45), z: q.pos.z }, R * (0.9 + 0.1 * Math.min(1, q.t / 0.25)), { alpha: (0.25 + 0.55 * flash + 0.45 * hit) * q.a, extra: hit, seed: 2 });
    });
    hd.hit = () => { hit = 1; };
    return hd;
  },
  // a pool on the ground: a wet stain with a sheen, bubbles coming up and going, fumes
  poisonPool(fx, { g, r = 1, el = 'poison' }) {
    const P = palOf(el), pool = fx.shapeBurst('pool', el, g, r * 0.4, r * 1.05, 1, { hold: true, in: 0.5 });
    return fx.loop((dt, hd) => {
      fx.every(hd, 'b', 4 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.8) * r; fx.glow({ x: g.x + Math.cos(a) * d, y: g.y + 0.08, z: g.z + Math.sin(a) * d, vy: rnd(0.4, 0.9), life: rnd(0.6, 1), size: 0.11, size1: 0.16, color: P.mid, cell: CELL.bubble }); });
      fx.every(hd, 'f', 1.3 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.7) * r; fx.shapeBurst('puff', el, { x: g.x + Math.cos(a) * d, y: g.y + 0.25, z: g.z + Math.sin(a) * d }, 0.25, 0.7, 1.5, { fade: 'inout', alpha: 0.45, extra: 0.4, vel: { x: 0, y: 0.3, z: 0 } }); });
    }, () => pool.end(0.7));
  },
  // life drawn out of one and into another: a thread between them, motes running along it
  siphon(fx, { from, to, el = 'blood', dur = 0.7 }) {
    const P = palOf(el), A = v3(from), B = v3(to), mid = A.clone().lerp(B, 0.5); mid.y += 0.5;
    fx.shapeBurst('beam', el, A, 0.12, 0.08, dur, { to: B, style: 0, extra: 0.06, fade: 'inout', ease: 1 });
    fx.shapeBurst('halo', el, A, 0.5, 0.25, dur, { extra: 0.6, fade: 'inout' });
    fx.shapeBurst('halo', el, B, 0.2, 0.6, dur, { extra: 1, fade: 'inout', delay: 0.15 });
    fx.timed(dur, (k, dt, e) => fx.every(e, 'm', 34, dt, () => fx.glow({ x: A.x + rnd(-0.15, 0.15), y: A.y + rnd(-0.2, 0.2), z: A.z + rnd(-0.15, 0.15), home: { x: B.x, y: B.y, z: B.z, swirl: 0.22 }, life: rnd(0.3, 0.5), size: 0.12, size1: 0.03, color: P.core, color1: P.edge, cell: el === 'blood' ? CELL.drop : CELL.glow, fade: 0.2 })));
  },
  // spikes thrown up out of the ground, standing a moment, sinking back
  spikes(fx, { g, r = 1, n = 6, el = 'blood', s = 1, mesh = 'crystal' }) {
    const P = palOf(el), tint = { blood: 0x5a0a12, cold: 0xbfe6ff, earth: 0x6e6052, shadow: 0xd8d0c0, holy: 0xffe8a0 }[el] ?? P.edge;
    for (let i = 0; i < fx.n(n); i++) {
      const a = (i / n) * TAU + rnd(-0.3, 0.3), d = i ? rnd(0.25, 1) * r : 0, x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d, sc = rnd(0.35, 0.6) * s;
      // each one stands on the ground where it is (the tiles round the middle are not all at its height), a little sunk
      const W = fx.r?.world, p = { x, y: (W?.y ? W.y(Math.round(x), Math.round(z)) : g.y) - 0.06, z };
      later(fx, (d / Math.max(0.5, r)) * 0.15, () => {
        fx.mesh({ mesh, at: p, scale: 0.03, scale2: sc, life: 0.16, fade: 0.01, tint, glow: P.mid, glowK: 0.9, rot: [0, a, 0], onEnd: () => fx.mesh({ mesh, at: p, scale: sc, scale2: sc * 0.92, life: 1.2, fade: 0.45, tint, glow: P.mid, glowK: 0.9, rot: [0, a, 0] }) });
        fx.spray(v3(p, 0.15), 4, { speed: 2.4, life: 0.5, size: 0.1, size1: 0.04, color: el === 'blood' ? 0xb01020 : P.mid, g: 9, cell: el === 'blood' ? CELL.drop : CELL.glow, dark: el === 'blood', alpha: 0.9, up: 0.9 });
      });
    }
    fx.shapeBurst('disc', el, g, r * 0.6, r + 0.2, 2.6, { fade: 'late' });
    fx.shapeBurst('shock', el, g, 0.2, r + 0.7, 0.35, { delay: 0.05 });
  },
  // the smear a swing leaves in the air, by the weight of the weapon (0 a knife or a claw, 1 a sword, 2 a hammer)
  swing(fx, { at, el = 'phys', weight = 1, turn = rnd(-0.6, 0.6), s = 1 }) {
    const w = Math.round(Math.max(0, Math.min(2, weight)));
    fx.shapeBurst('smear', el, at, [0.7, 0.9, 1.1][w] * s, [0.95, 1.15, 1.4][w] * s, [0.15, 0.22, 0.34][w], { turn, extra: [3.6, 2.9, 2.3][w], heavy: [0.1, 0.45, 1][w], fade: 'late', ease: 1.3 });
    if (w === 0) fx.shapeBurst('smear', el, at, 0.6 * s, 0.85 * s, 0.15, { turn: turn + 0.5, extra: 3.2, heavy: 0.1, fade: 'late', delay: 0.05 });
    if (w === 2) { fx.shapeBurst('smear', 'phys', at, 1.0 * s, 1.3 * s, 0.3, { turn, extra: 2.0, heavy: 0.3, fade: 'late', alpha: 0.7 }); }
  },
  // a heavy blow landing: the flash, the held frame, pieces off the ground
  impact(fx, { at, g, el = 'phys', weight = 2, s = 1 }) {
    const P = palOf(el);
    fx.shapeBurst('flare', el, at, 0.5, (1.4 + 0.5 * weight) * s, 0.16);
    fx.shapeBurst('glyph', el, at, 0.4, (1.0 + 0.4 * weight) * s, 0.22, { sign: 'spark', turn: rnd(0, 1) });
    fx.shapeBurst('shock', el === 'phys' ? 'phys' : el, at, 0.2, (1.0 + 0.4 * weight) * s, 0.3, { lay: 'bill', delay: 0.05 });
    fx.sparks(at, 12 + 8 * weight, P.mid, 6 + weight, 9);
    if (g && weight >= 2) { fx.shapeBurst('crack', el === 'phys' ? 'earth' : el, g, 0.9 * s, 1.0 * s, 2.2, { fade: 'late', ease: 1 }); fx.debris(g, 3, { scale: 0.08, speed: 2, up: 4 }); fx.dust(g, 8, 1); }
    fx.hitstop(['tap', 'hit', 'heavy', 'crit'][Math.min(3, weight)]);
  },
  // a summon's gate: an engraved circle written round, a column standing in it; resolves as whoever it is arrives
  summonGate(fx, { g, el = 'arcane', r = 0.9, dur = 0.55 }) {
    const P = palOf(el);
    const sig = fx.shapeBurst('sigil', el, g, r * 0.7, r, dur + 0.9, { fade: 'inout', ease: 3, seed: rnd(0, 9) });
    sig.o.extra = 0.01; fx.timed(dur, (k) => { sig.shapeOpts && (sig.shapeOpts.extra = Math.max(0.01, k)); sig.o.extra = Math.max(0.01, k); });
    fx.gather(v3(g, 0.6), P.core, 16, 1.2, dur, CELL.glint, 0.12);
    fx.light(g, P.mid, 2.5, dur + 0.4);
    return new Promise((res) => later(fx, dur, () => { SPELLS.arrival(fx, { g, el, r }); res(); }));
  },
  arrival(fx, { g, el = 'arcane', r = 0.9, h = 1.5 }) {
    const P = palOf(el);
    fx.shapeBurst('column', el, g, h * 2.2, h * 3, 0.7, { w: r * 0.6, fade: 'late' });
    fx.shapeBurst('flare', el, v3(g, h * 0.5), 0.5, 2, 0.25);
    fx.shapeBurst('shock', el, g, 0.2, r + 0.8, 0.4, { delay: 0.06 });
    for (let i = 0; i < fx.n(4); i++) fx.shapeBurst('puff', el, { x: g.x + rnd(-0.4, 0.4), y: g.y + rnd(0.2, 0.9), z: g.z + rnd(-0.4, 0.4) }, 0.35, 0.95, rnd(0.7, 1), { extra: 0.7, fade: 'inout', delay: i * 0.04 });
    fx.spray(v3(g, 0.5), 16, { speed: 2.2, life: 0.8, size: 0.13, size1: 0.02, color: P.core, color1: P.edge, g: -1, drag: 2, cell: CELL.glint });
    fx.light(g, P.mid, 4, 0.5);
  },
  // a great blow being wound up: where it will land. One of the dead's is hostile red-orange over a footprint of
  // tiles; a hero's is their school's mark. A handle: set(k) how near it is, strike() as it lands, end().
  windup(fx, { g, tiles = null, r = 1.5, el = 'fire', hostile = false, shape = 'circle', dir = 0 }) {
    let k = null;
    if (hostile) {
      const span = tiles ? Math.max(3, 2 * Math.max(...tiles.map((t) => Math.max(Math.abs(t.dx), Math.abs(t.dz)))) + 1) : 0;
      const o = { tiles, span, k: (t) => k ?? (0.5 + 0.22 * Math.sin(t * 2.6)) };
      const f = fx.floor('telegraph', g, tiles ? span / 2 : r, Infinity, o);
      return { set(v) { k = v; }, strike() { k = 1; f?.end(0.3); }, end(fade) { f?.end(fade); } };
    }
    const m = fx.shapeBurst('mark', el, g, r, r, 1, { hold: true, mark: shape, dir, fill: 0.6 });
    const hd = fx.loop((dt, q) => { m.shapeOpts && (m.shapeOpts.fill = k ?? (0.55 + 0.2 * Math.sin(q.t * 2.6))); }, () => m.end(0.3));
    return { set(v) { k = v; }, strike() { k = 1.2; hd.end(0.3); }, end(fade) { hd.end(fade); } };
  },
  // one of the dead coming apart: ash peeling off it and going up, a stain where it stood, what was in it leaving
  dissolve(fx, { at, g, h = 1.5, el = 'bone', big = false }) {
    const P = palOf(el), base = g || v3(at, -h * 0.5);
    fx.shapeBurst('disc', 'ash', base, 0.4, 0.75 * (big ? 1.5 : 1), 4, { fade: 'late', ease: 2, alpha: 0.8 });
    // (slower and thicker than it was: a burning line, flakes the size of leaves, embers you can see from the camera)
    fx.timed(1.2, (k, dt, e) => {
      // from the head down: the line it is coming apart at sinks through the body
      const y = base.y + h * (1 - k);
      fx.every(e, 'ash', 80, dt, () => fx.smoke({ x: base.x + rnd(-0.3, 0.3), y: y + rnd(-0.12, 0.12), z: base.z + rnd(-0.3, 0.3), vx: rnd(-0.3, 0.3) + 0.35, vy: rnd(0.5, 1.5), vz: rnd(-0.3, 0.3), drag: 0.6, life: rnd(0.9, 1.6), size: rnd(0.09, 0.18), size1: 0.03, color: 0x1a1618, alpha: 0.95, cell: CELL.stone, spin: rnd(-6, 6) }));
      fx.every(e, 'em', 40, dt, () => fx.glow({ x: base.x + rnd(-0.28, 0.28), y: y + rnd(-0.08, 0.08), z: base.z + rnd(-0.28, 0.28), vx: 0.3, vy: rnd(0.6, 1.3), vz: rnd(-0.2, 0.2), life: rnd(0.6, 1.1), size: 0.14, size1: 0.02, color: P.core, color1: P.edge, cell: CELL.glow, flicker: 0.5 }));
      fx.shape('halo', el, { x: base.x, y, z: base.z }, 0.75, { alpha: 0.9 * (1 - k * 0.7), extra: 0.6 });
      fx.shape('ring', el, { x: base.x, y, z: base.z }, 0.42, { alpha: 0.8 * (1 - k * 0.6) });
    });
    for (let i = 0; i < fx.n(3); i++) fx.shapeBurst('puff', 'ash', v3(base, h * rnd(0.2, 0.7)), 0.35, 1, rnd(1, 1.5), { extra: 1, fade: 'inout', alpha: 0.6, delay: i * 0.12, vel: { x: 0.25, y: 0.5, z: 0 } });
    later(fx, 0.25, () => SPELLS.soulWisps(fx, { at: v3(base, h * 0.55), n: big ? 4 : 2, el, h }));
  },

  // ================================================================ by what a skill does (for skills still to come)
  // a field left on the ground for some turns: by its school. A handle.
  zone(fx, { g, r = 1, el = 'fire' }) {
    if (el === 'fire') return SPELLS.inferno(fx, { g, r, el });
    if (el === 'cold') return SPELLS.frostCrust(fx, { g, r, el });
    if (el === 'poison' || el === 'acid' || el === 'blood') return SPELLS.poisonPool(fx, { g, r, el });
    const P = palOf(el), kind = el === 'shadow' || el === 'arcane' ? 'vortex' : el === 'holy' || el === 'light' ? 'rune' : el === 'earth' ? 'crack' : 'rune';
    const base = fx.shapeBurst(kind, el, g, r * 0.5, r * 1.05, 1, { hold: true, holy: el === 'holy' || el === 'light', ageHold: 0.6, alpha: 0.85 });
    return fx.loop((dt, hd) => {
      if (el === 'storm') fx.every(hd, 'arc', 3 * r, dt, () => { const a = rnd(0, TAU), b = rnd(0, TAU), p = v3(g, 0.08).add(new THREE.Vector3(Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8)), q = v3(g, rnd(0.1, 0.6)).add(new THREE.Vector3(Math.cos(b) * r * 0.5, 0, Math.sin(b) * r * 0.5)); fx.fork(p, q, { el, width: 0.025, branches: 0, dur: 0.14, dark: false, motes: false }); });
      else if (el === 'wind') fx.every(hd, 'lf', 8 * r, dt, () => fx.glow({ x: g.x, y: g.y + rnd(0.1, 0.4), z: g.z, vy: rnd(0.4, 1), orbit: { x: g.x, z: g.z, r: r * rnd(0.4, 0.95), w: rnd(3, 5) }, life: rnd(0.7, 1.1), size: 0.14, size1: 0.05, color: P.mid, cell: CELL.leaf, spin: 5, fade: 0.2 }));
      else if (el === 'sound') fx.every(hd, 'wv', 1.2, dt, () => fx.shapeBurst('shock', el, g, 0.2, r, 0.8, { alpha: 0.7 }));
      else fx.every(hd, 'm', 5 * r, dt, () => { const a = rnd(0, TAU), d = rnd(0, 0.9) * r; fx.glow({ x: g.x + Math.cos(a) * d, y: g.y + 0.08, z: g.z + Math.sin(a) * d, vy: rnd(0.5, 1.2), life: rnd(0.6, 1.1), size: 0.09, size1: 0.02, color: P.core, color1: P.edge, cell: P.cell === CELL.smoke ? CELL.glow : P.cell, flicker: 0.4 }); });
    }, () => base.end(0.6));
  },
  // a line that blocks: fire stands as flame, ice and stone as a row of spikes, anything else as a wall of its light
  wall(fx, { a, b, el = 'fire', tall = 1.5 }) {
    if (el !== 'cold' && el !== 'earth' && el !== 'blood') return SPELLS.fireWall(fx, { a, b, el, tall });
    const A = v3(a), B = v3(b), n = Math.max(2, Math.round(A.distanceTo(B) * 2.2) + 1), P = palOf(el), tint = el === 'cold' ? 0xbfe6ff : el === 'earth' ? 0x6e6052 : 0x5a0a12, ms = [];
    for (let i = 0; i < n; i++) { const p = A.clone().lerp(B, n > 1 ? i / (n - 1) : 0); p.x += rnd(-0.12, 0.12); p.z += rnd(-0.12, 0.12); later(fx, i * 0.04, () => { if (!hd.ending) { ms.push(fx.mesh({ mesh: 'crystal', at: p, scale: 0.03, scale2: rnd(0.55, 0.8) * tall * 0.75, life: 0.2, fade: 0.01, tint, glow: P.mid, glowK: 0.6, rot: [0, rnd(0, TAU), 0] })); const sc = rnd(0.55, 0.8) * tall * 0.75; later(fx, 0.19, () => ms.push(fx.mesh({ mesh: 'crystal', at: p, scale: sc, life: 1e6, fade: 0.4, tint, glow: P.mid, glowK: 0.6, rot: [0, rnd(0, TAU), 0] }))); fx.dust(p, 2, 0.6); } }); }
    const stain = fx.shapeBurst('disc', el, A.clone().lerp(B, 0.5), 0.5, A.distanceTo(B) * 0.5 + 0.7, 1, { hold: true, alpha: 0.7 });
    const hd = fx.loop(null, () => { stain.end(0.5); for (const m of ms) if (m && !m.dead) { m.life = m.t + 0.4; m.timer.dur = m.timer.t + 0.4; } });
    return hd;
  },
  // a mark that goes off in some turns: a warning in their school, filling as its turns run. set(k), strike(), end()
  // a mark the party lays on one of them: a turning cross in the arcane blue under it and a small star over its head,
  // never the orange disc of a wind-up or a landing (those say: something is coming here)
  mark(fx, { g, r = 1, el = 'arcane', h = 1.5 }) {
    const m = fx.shapeBurst('mark', el, g, r * 0.6, r * 0.6, 1, { hold: true, mark: 'cross', fill: 0.7 });
    const s = fx.shapeBurst('glyph', el, v3(g, h + 0.3), 0.17, 0.17, 1, { hold: true, sign: 'star4' });
    const hd = fx.loop((dt, q) => { if (m.shapeOpts) { m.shapeOpts.fill = 0.6 + 0.4 * Math.sin(q.t * 3); m.shapeOpts.dir = q.t * 0.6; } if (s.shapeOpts) s.shapeOpts.turn = q.t; }, () => { m.end(0.3); s.end(0.3); });
    return { end(fade) { hd.end(fade); } };
  },
  // everything round a point dragged to it
  pull(fx, { g, r = 2, el = 'shadow', dur = 0.9 }) {
    const P = palOf(el), c = v3(g, 0.7);
    fx.shapeBurst('vortex', el, g, r * 0.6, r + 0.5, dur + 0.3, { fade: 'inout', ease: 3 });
    fx.shapeBurst('orb', el, c, 0.3, 0.9, dur, { fade: 'inout' });
    fx.shapeBurst('puff', el, c, 0.5, 0.8, dur, { extra: 1, fade: 'inout', alpha: 0.9 });
    fx.timed(dur, (k, dt, e) => fx.every(e, 'm', 70, dt, () => { const a = rnd(0, TAU), d = rnd(0.7, 1.2) * (r + 0.5); fx.glow({ x: c.x + Math.cos(a) * d, y: c.y + rnd(-0.6, 0.8), z: c.z + Math.sin(a) * d, home: { x: c.x, y: c.y, z: c.z, swirl: 0.6 }, life: rnd(0.35, 0.6), size: 0.12, size1: 0.02, color: Math.random() < 0.3 ? P.core : P.mid, cell: CELL.star, spin: 6, fade: 0.2 }); }));
    for (let i = 0; i < 3; i++) fx.shapeBurst('ring', el, g, r + 0.6, 0.2, 0.45, { delay: i * 0.22, fade: 'inout', ease: 0.8 });
  },
  // a beam through everything in a line: a dark underlay, the school's own beam, a pulse in its width, a churning end
  beam(fx, { from, to, el = 'holy', s = 1, dur = 0.6 }) {
    const P = palOf(el), A = v3(from), B = v3(to), style = el === 'fire' ? 1 : el === 'cold' ? 2 : 3, w = 0.16 + 0.08 * s;
    const under = fx.trail({ color: 0x06040a, width: w * 3.2, life: dur + 0.1, add: false, alpha: 0.45, taper: 0.4, order: 41 });
    under.push(A); under.push(A.clone().lerp(B, 0.5)); under.push(B); under.end();
    fx.timed(dur, (k) => {
      const env = k < 0.12 ? k / 0.12 : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1, pulse = 1 + 0.12 * Math.sin(k * 50);
      fx.shape('beam', el, A, w * env * pulse, { to: B, style, extra: w * 1.25 * env * pulse, seed: 4 });
      fx.shape('flare', el, A, (0.5 + 0.4 * s) * env, { seed: 1 });
      fx.shape('orb', el, B, (0.55 + 0.3 * s) * env * pulse, { seed: 2 });
      fx.shape('flare', el, B, (0.9 + 0.5 * s) * env, { seed: 5 });
    });
    fx.timed(dur * 0.8, (k, dt, e) => { fx.every(e, 'sp', 60, dt, () => fx.glow({ x: B.x, y: B.y, z: B.z, vx: rnd(-3, 3), vy: rnd(-1, 3), vz: rnd(-3, 3), drag: 3, g: 4, life: rnd(0.2, 0.4), size: 0.08, size1: 0.01, color: 0xffffff, color1: P.mid, cell: CELL.glow })); fx.every(e, 'mo', 30, dt, () => { const q = A.clone().lerp(B, Math.random()); fx.glow({ x: q.x, y: q.y, z: q.z, vx: rnd(-0.5, 0.5), vy: rnd(0.1, 0.8), vz: rnd(-0.5, 0.5), life: rnd(0.3, 0.6), size: 0.08, size1: 0.01, color: P.core, color1: P.edge, cell: CELL.glint }); }); });
    fx.light(B, P.mid, 4 * s, dur);
  },
  // a leap: the arc they go through the air on, and what the ground makes of them landing
  // a leap's shadow on the ground under it, small and dark as it rises, broad as it comes down (call every frame)
  leapShadow(fx, { g, k }) { const a = Math.sin(Math.PI * k); fx.shape('disc', 'ash', { x: g.x, y: g.y + 0.03, z: g.z }, 0.55 - a * 0.25, { alpha: 0.75 - a * 0.4, style: 3 }); },
  // where it lands: a ring of dust thrown out, a crack under it
  leapLand(fx, { g, el = 'earth', s = 1 }) {
    fx.shapeBurst('ring', el === 'phys' ? 'earth' : el, v3(g, 0.05), 0.2, 1.5 * s, 0.45, { alpha: 0.9 });
    fx.shapeBurst('crack', 'earth', v3(g, 0.03), 0.4, 0.9 * s, 1.4, { fade: 'late', alpha: 0.8 });
    fx.dust(v3(g), 14, 1.2 * s);
  },
  // a blow being held for its turn: a light that grows on whoever holds it (k: how far it has grown, 0..1)
  gathering(fx, { target, h = 1.5, el = 'fire' }) {
    const P = palOf(el), t0 = { t: 0 };
    return fx.attach(target, (dt, q) => {
      t0.t += dt; const k = Math.min(1, t0.t / 1.6), at = { x: q.pos.x, y: q.pos.y + h * 0.6, z: q.pos.z };
      fx.shape('halo', el, at, 0.4 + 0.5 * k + 0.06 * Math.sin(t0.t * 7), { alpha: 0.45 + 0.35 * k });
      fx.shape('ring', el, { x: q.pos.x, y: q.pos.y + 0.04, z: q.pos.z }, 0.45 + 0.2 * k, { alpha: 0.6 + 0.3 * k });
      fx.every(q, 'g', 10 + 14 * k, dt, () => { const a = rnd(0, TAU), d = rnd(0.7, 1.1); fx.glow({ x: at.x + Math.cos(a) * d, y: at.y + rnd(-0.6, 0.6), z: at.z + Math.sin(a) * d, home: { x: at.x, y: at.y, z: at.z, swirl: 0.4 }, life: rnd(0.4, 0.6), size: 0.12, size1: 0.03, color: P.core, cell: CELL.glint, fade: 0.2 }); });
    });
  },
  leap(fx, { from, to, el = 'phys', s = 1, dur = 0.35 }) {
    const P = palOf(el), A = v3(from), B = v3(to), rib = fx.trail({ color: P.core, color1: P.edge, width: 0.45, life: 0.3, alpha: 0.7 }), p = new THREE.Vector3(), up = Math.max(1.2, A.distanceTo(B) * 0.45);
    fx.dust(A, 6, 0.8); fx.shapeBurst('ring', el, A, 0.2, 0.9, 0.3);
    fx.timed(dur, (k) => { p.lerpVectors(A, B, k); p.y += Math.sin(k * Math.PI) * up + 0.7; rib.push(p); }, () => { rib.end(); SPELLS.slam(fx, { g: B, el, r: 1.1 * s, s }); });
  },
  // a charge: lines of speed down the way they went, dust thrown off it
  charge(fx, { from, to, el = 'phys', s = 1 }) {
    const P = palOf(el), A = v3(from, 0.7), B = v3(to, 0.7), d = B.clone().sub(A), side = new THREE.Vector3(-d.z, 0, d.x).normalize();
    for (let i = 0; i < 5; i++) { const o = side.clone().multiplyScalar((i - 2) * 0.16).add(new THREE.Vector3(0, rnd(-0.4, 0.4), 0)); fx.shapeBurst('trail', el, B.clone().add(o), 0.07 + 0.03 * s, 0.03, 0.3, { to: A.clone().add(o), delay: i * 0.015, fade: 'late' }); }
    fx.shapeBurst('flare', el, B, 0.4, 1.3 * s, 0.18);
    for (let i = 0; i < 4; i++) fx.dust(v3(from).lerp(v3(to), i / 4), 3, 0.8);
  },
  // an echo of a blow: the same again, fainter, a moment after
  echo(fx, { at, el = 'arcane', s = 1 }) {
    for (let i = 0; i < 3; i++) fx.shapeBurst('ring', el, at, 0.3, (0.9 + i * 0.3) * s, 0.5, { lay: 'bill', delay: i * 0.1, alpha: 0.8 - i * 0.2 });
    fx.shapeBurst('glyph', el, at, 0.5 * s, 0.9 * s, 0.5, { sign: 'sound', delay: 0.05, turn: Math.PI * 0.5 });
  },
  // held out of time: a still ball of panes, the sand stopped in a glass on the ground under them
  stasis(fx, { target, g, h = 1.5, el = 'arcane' }) {
    const d = SPELLS.dome(fx, { target, h, el, s: 1.05 });
    const f = fx.floor('glyph', g || target.position, 0.7, Infinity, { el, sigil: 'glass', n: 7, turn: 0.08 });
    return { end(fade) { d.end(fade); f?.end(fade); }, hit: d.hit };
  },
  // the blow that finishes: a blade of the school's light falls point first, and what it parts
  execute(fx, { at, g, el = 'blood', s = 1 }) {
    const P = palOf(el), top = v3(at, 4.5);
    fx.shapeBurst('glyph', el, v3(at, 1.2), 0.25, 0.45, 0.5, { sign: 'skull', fade: 'inout' });
    fx.mesh({ mesh: 'skylance', at: top, vel: { x: 0, y: -26, z: 0 }, aim: true, scale: 0.9 * s, life: 0.17, fade: 0.02, tint: 0x30080c, glow: P.mid, glowK: 2, lit: 0.6, trail: (e) => fx.shape('trail', el, e.pos, 0.25, { to: v3(e.pos, 2.4) }), onEnd: () => {
      fx.shapeBurst('smear', el, at, 0.9 * s, 1.5 * s, 0.3, { turn: Math.PI * 0.5, extra: 2.6, heavy: 1, fade: 'late' });
      fx.shapeBurst('flare', el, at, 0.6, 2 * s, 0.2); SPELLS.impact(fx, { at, g, el, weight: 3, s });
      fx.spray(at, 22, { speed: 4, life: 0.8, size: 0.14, size1: 0.05, color: 0xb01020, color1: 0x500008, g: 9, cell: CELL.drop, dark: true, alpha: 0.9 });
    } });
  },
};
export const SPELL_NAMES = Object.keys(SPELLS);
