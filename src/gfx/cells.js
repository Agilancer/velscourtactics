// The world in cells. The ground, the things strewn on it and the scenery were each made as one mesh for the whole map,
// so every frame drew the whole map, a quarter of a million tiles' worth, to show the few hundred on screen. Here they
// are cut by where they lie into cells, each its own mesh with its own bounds, and three.js draws only the cells the
// view can see. Each cell is a group, and a cell out of view is not even looked into (`Cells.cull`).
import * as THREE from 'three';

export const CELL = 16;
// The ground, a few triangles a tile, goes in cells of WIDE tiles: fewer of them on screen to draw, for a little more
// drawn just off it.
export const WIDE = 32;
const SMALL = 1500;            // fewer triangles than this: kept whole, culled whole
const cellKey = (x, z, size = CELL) => size * 8388608 + (Math.floor(x / size) + 512) * 4096 + Math.floor(z / size) + 512;

/** Loose triangles (no index), as attribute arrays { name: [array, itemSize] }, cut into one geometry per cell by
 * where each triangle's middle lies. */
export function cellGeometries(attrs, size = CELL) {
  const P = attrs.position[0], tris = P.length / 9, key = new Float64Array(tris), count = new Map();
  for (let t = 0; t < tris; t++) {
    const i = t * 9, k = cellKey((P[i] + P[i + 3] + P[i + 6]) / 3, (P[i + 2] + P[i + 5] + P[i + 8]) / 3, size);
    key[t] = k; count.set(k, (count.get(k) || 0) + 1);
  }
  const whole = () => {
    const g = new THREE.BufferGeometry();
    for (const n in attrs) g.setAttribute(n, new THREE.Float32BufferAttribute(attrs[n][0], attrs[n][1]));
    return [g];
  };
  if (tris < SMALL || count.size < 2) return whole();
  const out = new Map();
  for (const [k, n] of count) {
    const o = { at: 0, arr: {} };
    for (const name in attrs) o.arr[name] = new Float32Array(n * 3 * attrs[name][1]);
    out.set(k, o);
  }
  for (let t = 0; t < tris; t++) {
    const o = out.get(key[t]);
    for (const name in attrs) {
      const [src, s] = attrs[name], w = 3 * s, dst = o.arr[name], to = o.at * w, from = t * w;
      for (let c = 0; c < w; c++) dst[to + c] = src[from + c];
    }
    o.at++;
  }
  return [...out.values()].map((o) => {
    const g = new THREE.BufferGeometry();
    for (const name in attrs) g.setAttribute(name, new THREE.BufferAttribute(o.arr[name], attrs[name][1]));
    return g;
  });
}

/** Meshes from loose triangles, one a cell (each marked with its cell, for `Cells.put`), or one for the lot if small. */
export function cellMesh(attrs, material, order = 0, size = WIDE) {
  return cellGeometries(attrs, size).map((g) => {
    const m = new THREE.Mesh(g, material);
    m.matrixAutoUpdate = false; m.renderOrder = order;
    g.computeBoundingSphere();
    const c = g.boundingSphere;
    if (c.radius < size) m.userData.cell = cellKey(c.center.x, c.center.z, size);
    return m;
  });
}

/** An instanced mesh that will not change again, cut into one a cell by where each instance stands (its colours and any
 * attributes of its own going with it), each marked with its cell for `Cells.put`. */
export function cellInstances(im, size = CELL) {
  const n = im.count, M = im.instanceMatrix.array;
  const done = (x, k) => { x.matrixAutoUpdate = false; x.computeBoundingSphere(); x.frustumCulled = true; x.userData.cell = k; return [x]; };
  const by = new Map();
  for (let i = 0; i < n; i++) {
    const k = cellKey(M[i * 16 + 12], M[i * 16 + 14], size);
    let a = by.get(k); if (!a) by.set(k, (a = [])); a.push(i);
  }
  if (by.size < 2) return done(im, by.keys().next().value);
  const geo = im.geometry, own = Object.entries(geo.attributes).filter(([, a]) => a.isInstancedBufferAttribute);
  const out = [];
  for (const [k, list] of by) {
    const g = twin(geo);
    for (const [name, a] of own) {
      const s = a.itemSize, arr = new a.array.constructor(list.length * s);
      list.forEach((i, j) => { for (let c = 0; c < s; c++) arr[j * s + c] = a.array[i * s + c]; });
      g.setAttribute(name, new THREE.InstancedBufferAttribute(arr, s, a.normalized, a.meshPerAttribute));
    }
    const sub = new THREE.InstancedMesh(g, im.material, list.length);
    list.forEach((i, j) => sub.instanceMatrix.array.set(M.subarray(i * 16, i * 16 + 16), j * 16));
    if (im.instanceColor) {
      const C = im.instanceColor.array, arr = new Float32Array(list.length * 3);
      list.forEach((i, j) => { arr[j * 3] = C[i * 3]; arr[j * 3 + 1] = C[i * 3 + 1]; arr[j * 3 + 2] = C[i * 3 + 2]; });
      sub.instanceColor = new THREE.InstancedBufferAttribute(arr, 3);
    }
    sub.renderOrder = im.renderOrder; sub.castShadow = im.castShadow; sub.receiveShadow = im.receiveShadow;
    sub.userData = { ...im.userData };
    out.push(...done(sub, k));
  }
  im.dispose();
  return out;
}

/** A geometry of its own over another's buffers (all but its per-instance ones, which a piece has of its own).
 * three.js keeps how a geometry's buffers are bound (a vertex array) once per geometry, so pieces drawn one after
 * another from one shared geometry would each have it all bound again, every draw, and a record of it made anew. */
export function twin(geo) {
  const g = new THREE.BufferGeometry();
  if (geo.index) g.setIndex(geo.index);
  for (const [name, a] of Object.entries(geo.attributes)) if (!a.isInstancedBufferAttribute) g.setAttribute(name, a);
  for (const gr of geo.groups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  g.boundingBox = geo.boundingBox; g.boundingSphere = geo.boundingSphere;
  g.userData.twin = geo.userData.twin || geo;          // (a twin's twin shares its first's buffers)
  return g;
}
/** Lets a geometry go; a twin's shared buffers stay (they are its original's: `drop` that, if it is done with). */
export function drop(g) {
  const base = g.userData.twin;
  if (base) {
    for (const name in g.attributes) if (g.attributes[name] === base.attributes[name]) g.deleteAttribute(name);
    if (g.index && g.index === base.index) g.setIndex(null);
  }
  g.dispose();
}

// A cell's group: what is in it never moves (a tree whose model has come is placed again by `seal`), so the scene's
// walk that works out where everything is each frame passes it by.
function stay(force) { if (force || this.matrixWorldNeedsUpdate) THREE.Object3D.prototype.updateMatrixWorld.call(this, true); }

/** The world's still things in a group a cell: a cell whose bounds the view misses is skipped whole, not looked into. */
export class Cells {
  constructor(parent) {
    this.parent = parent; this.map = new Map(); this.dirty = new Set(); this.s = new THREE.Sphere(); this.v = new THREE.Vector3();
  }
  cell(k) {
    let c = this.map.get(k);
    if (!c) {
      c = new THREE.Group(); c.matrixAutoUpdate = false; c.updateMatrixWorld = stay; c.userData.box = new THREE.Box3();
      this.map.set(k, c); this.parent.add(c);
    }
    this.dirty.add(c);
    return c;
  }
  /** One thing standing at x, z. */
  add(x, z, obj) { this.cell(cellKey(x, z)).add(obj); return obj; }
  /** Things marked with their cells (cellMesh, cellInstances); one not marked goes in the parent as it is. */
  put(objs) {
    for (const o of [].concat(objs)) { if (o.userData.cell == null) this.parent.add(o); else this.cell(o.userData.cell).add(o); }
  }
  /** A cell's things have changed shape or place (a model come in for a stand-in): its bounds again. */
  touch(obj) { if (obj.parent?.userData.box) this.dirty.add(obj.parent); }
  // the bounds of each cell changed, from what is in it
  seal() {
    const s = this.s, v = this.v;
    for (const c of this.dirty) {
      const b = c.userData.box.makeEmpty();
      c.userData.all = undefined;                       // (what it holds looked at afresh by `cull`)
      THREE.Object3D.prototype.updateMatrixWorld.call(c, true);
      for (const o of c.children) {
        let bs = null;
        if (o.isInstancedMesh) { if (!o.boundingSphere) o.computeBoundingSphere(); bs = o.boundingSphere; }
        else if (o.geometry) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); bs = o.geometry.boundingSphere; }
        if (!bs) continue;
        s.copy(bs).applyMatrix4(o.matrixWorld);
        b.expandByPoint(v.copy(s.center).addScalar(s.radius)).expandByPoint(v.copy(s.center).addScalar(-s.radius));
      }
    }
    this.dirty.clear();
  }
  // A cell wholly in view has nothing in it the view could miss, so what it holds is not looked at one by one
  // (three.js would test every mesh against the view, and the meshes of a cell in view are hundreds a frame).
  cull(frustum) {
    if (this.dirty.size) this.seal();
    for (const c of this.map.values()) {
      const u = c.userData, b = u.box;
      if (!(c.visible = !b.isEmpty() && frustum.intersectsBox(b))) continue;
      const all = holds(frustum, b);
      if (all !== u.all) { u.all = all; whole(c, all); }
    }
  }
}
// (apart from the loop above: a function made inside it would have each cell of it made a place of its own, every frame)
function whole(c, all) {
  c.traverse((o) => { if (o === c) return; if (o.userData.fc == null) o.userData.fc = o.frustumCulled; o.frustumCulled = !all && o.userData.fc; });
}
// whether a box lies wholly inside the view (its corner furthest in, against each side, is still in)
function holds(fr, b) {
  for (const p of fr.planes) {
    const n = p.normal;
    if (n.x * (n.x > 0 ? b.min.x : b.max.x) + n.y * (n.y > 0 ? b.min.y : b.max.y) + n.z * (n.z > 0 ? b.min.z : b.max.z) + p.constant < 0) return false;
  }
  return true;
}
