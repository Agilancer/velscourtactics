// The lamps: every point light in the game (a lantern carried, the crypt's candles, a torch on a wall, a spell's flash)
// is a wish, never drawn by itself; the scene holds a fixed few real lights, and each frame they are handed to the
// strongest wishes near the view. So the count of lights the shaders are built for never changes: a light coming or
// going (a body loaded with its lantern, a new zone's torches) would otherwise have every lit material in the scene
// compiled again, all at once, and on a phone that is seconds. And a phone pays for every light in every pixel lit,
// so it gets fewer.
import * as THREE from 'three';
import { PHONE } from '../core/util.js';

export const LAMPS = PHONE ? 4 : 8;
const wishes = new Set();
const OUT = 0.18;                         // seconds a lamp takes to go out when its light is no longer among the few

/** A point light as THREE.PointLight takes it, put where it belongs like any other; the lamps light for it. */
// prio: how much it counts for against the others (a spell's flash is brief and wants its lamp at once)
export function lamp(color, intensity, distance, decay, prio = 1) {
  const l = new THREE.PointLight(color, intensity, distance, decay);
  l.visible = false;                      // (three.js counts only lights it can see: this one it never will)
  l.userData.prio = prio;
  wishes.add(l);
  return l;
}

const _p = new THREE.Vector3();
export class Lamps {
  constructor(scene) {
    this.scene = scene;
    this.slots = Array.from({ length: LAMPS }, () => {
      const l = new THREE.PointLight(0xffffff, 0, 1, 2);
      scene.add(l);
      return { l, src: null, k: 0 };
    });
    this.list = [];
  }
  // where a wish is now, if it's in the scene; null if it isn't (a body put to sleep, a zone left behind)
  where(l) {
    let o = l;
    while (o.parent) o = o.parent;
    if (o !== this.scene) return null;
    return l.getWorldPosition(_p);
  }
  update(target, reach) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this.t || now)) / 1000);
    this.t = now;
    const list = this.list;
    list.length = 0;
    for (const l of wishes) {
      const p = this.where(l);
      if (!p) {
        // out of the scene: let go after a while (the zone it lit is gone), so nothing of it is kept
        if ((l.userData.lost = (l.userData.lost || 0) + 1) > 600) wishes.delete(l);
        continue;
      }
      l.userData.lost = 0;
      if (!(l.intensity > 0)) continue;
      const d = Math.max(0, Math.hypot(p.x - target.x, p.z - target.z) - reach), r = l.distance || 20;
      if (d >= r) continue;
      l.userData.at = l.userData.at || new THREE.Vector3();
      l.userData.at.copy(p);
      list.push([l.intensity * (1 - d / r) * (l.userData.prio || 1), l]);
    }
    list.sort((a, b) => b[0] - a[0]);
    if (list.length > LAMPS) list.length = LAMPS;
    const want = new Set(list.map((a) => a[1]));
    // a slot keeps its light while that is still wanted; one no longer wanted goes out
    for (const s of this.slots) if (s.src && !want.has(s.src)) { s.k -= dt / OUT; if (s.k <= 0) { s.src = null; s.k = 0; } }
    for (const [, l] of list) {
      if (this.slots.some((s) => s.src === l)) continue;
      let s = this.slots.find((x) => !x.src);
      if (!s) s = this.slots.filter((x) => !want.has(x.src)).sort((a, b) => a.k * a.src.intensity - b.k * b.src.intensity)[0];
      if (!s) break;
      s.src = l; s.k = 1;
    }
    for (const s of this.slots) {
      const l = s.l, src = s.src;
      if (!src) { l.intensity = 0; continue; }
      if (want.has(src)) s.k = 1;
      l.position.copy(src.userData.at); l.color.copy(src.color);
      l.intensity = src.intensity * s.k; l.distance = src.distance; l.decay = src.decay;
    }
  }
}
