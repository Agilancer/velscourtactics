// The lamps: every point light in the game (a lantern carried, the crypt's candles, a torch on a wall, a spell's flash)
// is a wish, never drawn by itself; the scene holds a fixed few real lights, and each frame they are handed to the
// strongest wishes near the view. So the count of lights the shaders are built for never changes: a light coming or
// going (a body loaded with its lantern, a new zone's torches) would otherwise have every lit material in the scene
// compiled again, all at once, and on a phone that is seconds. And a phone pays for every light in every pixel lit,
// so it gets fewer.
import * as THREE from 'three';
import { PHONE } from '../core/util.js';

export const LAMPS = PHONE ? 4 : 8;

// Every lit surface works out every lamp, for every pixel of it, lit or not: a lamp's slot left dark (fewer wishes near
// than lamps) and a lamp whose reach ends short of the pixel cost as much as one that lights it. Here each is passed by
// when it gives no light there: a slot that is dark is dark for the whole draw, so the GPU skips it for all its pixels
// at once, and the pixels out of a lamp's reach lie together on the screen, so they skip it together too.
{
  const C = THREE.ShaderChunk, was = C.lights_fragment_begin;
  const from = '\t\tgetPointLightInfo( pointLight, geometryPosition, directLight );';
  const to = '\t\tRE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );\n\t}\n\t#pragma unroll_loop_end\n#endif\n#if ( NUM_SPOT_LIGHTS > 0 )';
  const a = was.indexOf(from), b = was.indexOf(to);
  if (a > 0 && b > a) {
    const end = b + to.indexOf('\n\t}');
    C.lights_fragment_begin = was.slice(0, a)
      // (no names declared: three.js writes the loop out once a lamp, all in one scope)
      + '\t\tif ( pointLight.color.r + pointLight.color.g + pointLight.color.b > 0.0 && ( pointLight.distance <= 0.0 || dot( pointLight.position - geometryPosition, pointLight.position - geometryPosition ) < pointLight.distance * pointLight.distance ) ) {\n'
      + was.slice(a, end) + '\n\t\t}' + was.slice(end);
  }
}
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
  // where a wish is now, if it's in the scene; null if it isn't (a body put to sleep, a zone left behind). Where it
  // stood as the last frame was drawn: the render has just placed everything, and asking again would have every
  // parent above it placed again, for every lamp, every frame.
  where(l) {
    let o = l;
    while (o.parent) o = o.parent;
    if (o !== this.scene) return null;
    if (!l.userData.placed) { l.userData.placed = true; return l.getWorldPosition(_p); }   // (not yet drawn once: worked out)
    return _p.setFromMatrixPosition(l.matrixWorld);
  }
  // (nothing made new each frame: a wish's score and whether it is wanted are kept on the wish itself)
  update(target, reach) {
    const now = performance.now(), dt = Math.min(0.1, (now - (this.t || now)) / 1000);
    this.t = now;
    const list = this.list, mark = (this.mark = (this.mark || 0) + 1);
    list.length = 0;
    for (const l of wishes) {
      const p = this.where(l), u = l.userData;
      if (!p) {
        // out of the scene: let go after a while (the zone it lit is gone), so nothing of it is kept
        if ((u.lost = (u.lost || 0) + 1) > 600) wishes.delete(l);
        continue;
      }
      u.lost = 0;
      if (!(l.intensity > 0)) continue;
      const d = Math.max(0, Math.hypot(p.x - target.x, p.z - target.z) - reach), r = l.distance || 20;
      if (d >= r) continue;
      (u.at ||= new THREE.Vector3()).copy(p);
      u.score = l.intensity * (1 - d / r) * (u.prio || 1);
      list.push(l);
    }
    list.sort((a, b) => b.userData.score - a.userData.score);
    if (list.length > LAMPS) list.length = LAMPS;
    for (const l of list) l.userData.want = mark;
    const wanted = (l) => !!l && l.userData.want === mark;
    // a slot keeps its light while that is still wanted; one no longer wanted goes out
    for (const s of this.slots) if (s.src && !wanted(s.src)) { s.k -= dt / OUT; if (s.k <= 0) { s.src = null; s.k = 0; } }
    for (const l of list) {
      let has = false, free = null, weakest = null;
      for (const s of this.slots) {
        if (s.src === l) { has = true; break; }
        if (!s.src) { free ||= s; continue; }
        if (!wanted(s.src) && (!weakest || s.k * s.src.intensity < weakest.k * weakest.src.intensity)) weakest = s;
      }
      if (has) continue;
      const s = free || weakest;
      if (!s) break;
      s.src = l; s.k = 1;
    }
    for (const s of this.slots) {
      const l = s.l, src = s.src;
      if (!src) { l.intensity = 0; continue; }
      if (wanted(src)) s.k = 1;
      l.position.copy(src.userData.at); l.color.copy(src.color);
      l.intensity = src.intensity * s.k; l.distance = src.distance; l.decay = src.decay;
    }
  }
}
