// Cloth on the legs: gowns, robes, long coats, tabards and capes that hang past the knee. Meshy's rig skins all of that
// to the thigh, shin and foot, so a stride dragged a gown out like a tent, split it between the knees and kicked its hem
// about with each foot. Here the hanging cloth is given bones of its own, a thigh and a shin a side that hang from the
// hips where the leg's do and follow the leg only part of the way, and a moment late: a small swing of the leg hardly
// stirs the cloth, a big one (a kneel, a fall) carries it along whole, so the leg never comes far through it.
//
// What counts as hanging cloth is anything skinned to a leg that lies outside the leg itself: farther from the bone than
// a leg is thick there. Between "leg" and "cloth" the weights are shared, so there is no seam. The skin is re-dealt once
// per file; each body that wears it gets the four bones.
//
// The manifest's "skirt" for a figure: true, or { follow: how much of a small swing the cloth takes (0.4), r: the leg's
// thickness against the usual (1; 0 gives the legs' whole skin to the cloth, for a gown nobody's legs show under),
// lag: seconds the cloth trails by (0.09), feet: false leaves what the feet carry alone }.
import * as THREE from 'three';

const SIDES = ['Left', 'Right'];
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _q = new THREE.Quaternion(), _m = new THREE.Matrix4();

function segDist(p, a, b) {
  _b.subVectors(b, a); const l2 = _b.lengthSq();
  const t = l2 > 1e-12 ? Math.max(0, Math.min(1, _p.subVectors(p, a).dot(_b) / l2)) : 0;
  return [_p.copy(a).addScaledVector(_b, t).distanceTo(p), t];
}

// Meshy's rigger deals some of one foot's skin to the other leg's bones where the feet stand close (a boot's toe, a
// sole): standing still it never shows, and a stride pulls that skin out between the feet like a plank. Skin that hangs
// on one leg's bones but lies well nearer the other leg is handed to that leg's own. Done once per file, in place.
export function mendLegs(obj) {
  obj.traverse((mesh) => {
    if (!mesh.isSkinnedMesh || mesh.userData.hull || mesh.geometry.userData.mended) return;
    const geo = mesh.geometry, sk = mesh.skeleton;
    geo.userData.mended = true;
    const ix = SIDES.map((s) => ['UpLeg', 'Leg', 'Foot', 'ToeBase'].map((n) => sk.bones.findIndex((b) => b.name.replace(/^mixamorig:?/, '') === s + n)));
    const pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
    if (!si || !sw || ix.flat().some((i) => i < 0)) return;
    const J = ix.map((r) => r.map((i) => new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[i]).invert())));
    for (const j of J) { const tip = j[3].clone().add(_a.subVectors(j[3], j[2]).multiplyScalar(0.5)); tip.y = j[3].y; j.push(tip); }
    const near = (v, j) => Math.min(segDist(v, j[0], j[1])[0], segDist(v, j[1], j[2])[0], segDist(v, j[2], j[4])[0]);
    const v = new THREE.Vector3();
    let n = 0;
    for (let i = 0; i < pos.count; i++) {
      let d = null;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k); if (w <= 0) continue;
        const b = si.getComponent(i, k), s = ix[0].includes(b) ? 0 : ix[1].includes(b) ? 1 : -1;
        if (s < 0) continue;
        if (!d) { v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix); d = [near(v, J[0]), near(v, J[1])]; }
        if (ix[s].indexOf(b) === 0) continue;            // (the thighs do share skin, between them)
        // a shoe is the foot's: the rigger hangs much of the sole and the toe on the shin, and when the foot rolls up
        // onto its toes that skin stays behind and the shoe is drawn out like a blade
        if (ix[s].indexOf(b) === 1 && d[1 - s] > d[s]) {
          const A = J[s][2], floor = Math.min(J[s][3].y, A.y * 0.3), t = smooth((A.y - v.y) / ((A.y - floor) * 0.45));
          if (t > 0.02 && segDist(v, A, J[s][4])[0] < A.distanceTo(J[s][4]) * 0.9) {
            const to = ix[s][2];
            let same = -1, free = -1;
            for (let q = 0; q < 4; q++) if (q !== k) { if (si.getComponent(i, q) === to && sw.getComponent(i, q) > 0) same = q; else if (sw.getComponent(i, q) <= 0 && free < 0) free = q; }
            const slot = same >= 0 ? same : free;
            if (t >= 0.98 && same < 0) si.setComponent(i, k, to);
            else if (slot >= 0) { si.setComponent(i, slot, to); sw.setComponent(i, slot, (same >= 0 ? sw.getComponent(i, slot) : 0) + w * t); sw.setComponent(i, k, w * (1 - t)); }
            else if (t >= 0.5) si.setComponent(i, k, to);
            n++;
            continue;
          }
        }
        if (d[1 - s] > d[s] * (ix[s].indexOf(b) === 1 ? 0.55 : 0.85)) continue;   // (a foot's skin is its own: no sharing across)
        const to = ix[1 - s][ix[s].indexOf(b)];
        let same = -1;
        for (let q = 0; q < 4; q++) if (q !== k && si.getComponent(i, q) === to && sw.getComponent(i, q) > 0) same = q;
        if (same >= 0) { sw.setComponent(i, same, sw.getComponent(i, same) + w); sw.setComponent(i, k, 0); } else si.setComponent(i, k, to);
        n++;
      }
    }
    // A long toe reaches past every leg bone, and the rigger hangs its tip on the hips: the foot lifts and the tip stays,
    // drawn out along the floor. Whatever is joined to a foot's own skin, down by the sole, is that foot's.
    const N = pos.count, par = new Int32Array(N), reg = new Int8Array(N).fill(-1), own = new Uint8Array(N);
    for (let i = 0; i < N; i++) par[i] = i;
    const root = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    const span = J.map((j) => { const far = j[3].clone().add(_a.subVectors(j[3], j[2]).multiplyScalar(2.5)); far.y = j[3].y; const heel = j[2].clone().add(_a.subVectors(j[2], j[3]).multiplyScalar(0.6)); heel.y = j[3].y; return [heel, far, j[2].distanceTo(j[3])]; });
    const weld = new Map();
    for (let i = 0; i < N; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
      const d = span.map(([h, f]) => segDist(v, h, f)[0]), s = d[0] <= d[1] ? 0 : 1;
      if (v.y > J[s][2].y * 0.9 || d[s] > span[s][2] * 0.8) continue;
      reg[i] = s;
      let w = 0;
      for (let k = 0; k < 4; k++) { const b = si.getComponent(i, k); if (b === ix[s][2] || b === ix[s][3]) w += sw.getComponent(i, k); }
      if (w >= 0.5) own[i] = 1;
      const key = Math.round(v.x * 3e3) + ',' + Math.round(v.y * 3e3) + ',' + Math.round(v.z * 3e3);
      const o = weld.get(key); if (o === undefined) weld.set(key, i); else if (reg[o] === s) par[root(i)] = root(o);
    }
    const idx = geo.index, tris = (idx ? idx.count : N) / 3;
    for (let t = 0; t < tris; t++) {
      const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      if (reg[a] >= 0 && reg[a] === reg[b]) par[root(a)] = root(b);
      if (reg[b] >= 0 && reg[b] === reg[c]) par[root(b)] = root(c);
    }
    const mine = new Uint8Array(N);
    for (let i = 0; i < N; i++) if (own[i]) mine[root(i)] = 1;
    for (let i = 0; i < N; i++) {
      const s = reg[i]; if (s < 0 || !mine[root(i)]) continue;
      let keep = -1, sum = 0, stray = 0;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k); if (w <= 0) continue;
        const b = si.getComponent(i, k);
        if (b === ix[s][2] || b === ix[s][3]) { if (keep < 0 || w > sw.getComponent(i, keep)) keep = k; } else if (b !== ix[s][1]) stray += w;
        sum += w;
      }
      if (stray <= 0) continue;
      for (let k = 0; k < 4; k++) {
        const w = sw.getComponent(i, k), b = si.getComponent(i, k);
        if (w <= 0 || k === keep || b === ix[s][1] || b === ix[s][2] || b === ix[s][3]) continue;
        if (keep < 0) { si.setComponent(i, k, ix[s][2]); keep = k; } else { sw.setComponent(i, keep, sw.getComponent(i, keep) + w); sw.setComponent(i, k, 0); }
      }
      n++;
    }
    if (n) { si.needsUpdate = true; sw.needsUpdate = true; }
  });
}

export function makeSkirt(obj, def) {
  const opt = def.skirt === true ? {} : def.skirt;
  if (!opt) return null;
  const follow = opt.follow ?? 0.4, rk = opt.r ?? 1, lag = opt.lag ?? 0.09;
  const meshes = [];
  obj.traverse((o) => { if (o.isSkinnedMesh && !o.userData.hull) meshes.push(o); });
  if (!meshes.length) return null;
  const sk0 = meshes[0].skeleton;
  const find = (n) => sk0.bones.find((b) => b.name.replace(/^mixamorig:?/, '') === n);
  const hips = find('Hips');
  const legs = SIDES.map((s) => ({ up: find(s + 'UpLeg'), lo: find(s + 'Leg'), foot: find(s + 'Foot'), toe: find(s + 'ToeBase') }));
  if (!hips || legs.some((l) => !l.up || !l.lo || !l.foot || !l.toe) || legs[0].up.parent !== hips) return null;

  // the cloth's bones, where the leg's are in the bind pose
  const bindLocal = (sk, bone) => {
    const i = sk.bones.indexOf(bone), pi = sk.bones.indexOf(bone.parent);
    _m.copy(sk.boneInverses[i]).invert();
    if (pi >= 0) _m.premultiply(sk.boneInverses[pi]);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    _m.decompose(p, q, s);
    return { p, q, s };
  };
  for (const L of legs) {
    L.bu = bindLocal(sk0, L.up); L.bl = bindLocal(sk0, L.lo);
    L.su = new THREE.Bone(); L.su.name = 'Skirt_' + L.up.name; L.su.position.copy(L.bu.p); L.su.quaternion.copy(L.bu.q); L.su.scale.copy(L.bu.s);
    L.sl = new THREE.Bone(); L.sl.name = 'Skirt_' + L.lo.name; L.sl.position.copy(L.bl.p); L.sl.quaternion.copy(L.bl.q); L.sl.scale.copy(L.bl.s);
    hips.add(L.su); L.su.add(L.sl);
    L.iu = L.bu.q.clone().invert(); L.il = L.bl.q.clone().invert();
  }

  for (const mesh of meshes) {
    const sk = mesh.skeleton, n0 = sk.bones.length, src = mesh.geometry;
    const ix = legs.map((L) => [L.up, L.lo, L.foot, L.toe].map((b) => sk.bones.indexOf(b)));
    if (ix.flat().some((i) => i < 0)) continue;
    // The file's own geometry is left as it is (another key may wear the same file with no skirt): the re-dealt skin is
    // a geometry beside it that shares everything but the two skin attributes, made once (models.js frees it with the file).
    let geo = src.userData.skirted;
    if (!geo) {
      geo = src.userData.skirted = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(src.attributes)) geo.setAttribute(name, name === 'skinIndex' || name === 'skinWeight' ? attr.clone() : attr);
      geo.setIndex(src.index); for (const g of src.groups) geo.addGroup(g.start, g.count, g.materialIndex);
      geo.boundingBox = src.boundingBox; geo.boundingSphere = src.boundingSphere;
      const at = (i) => new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[i]).invert());
      const J = ix.map((r) => r.map(at));
      const pos = geo.attributes.position, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
      const v = new THREE.Vector3();
      for (let s = 0; s < 2; s++) {
        const [hip, knee, ank, toe] = J[s], len = hip.distanceTo(knee) + knee.distanceTo(ank);
        const tip = toe.clone().add(_a.subVectors(toe, ank).multiplyScalar(1.5)), heel = ank.clone().add(_a.subVectors(ank, toe).multiplyScalar(0.5));
        heel.y = toe.y; tip.y = toe.y;
        for (let i = 0; i < pos.count; i++) {
          let share = -1;
          for (let j = 0; j < 4; j++) {
            const w = sw.getComponent(i, j), b = si.getComponent(i, j), part = ix[s].indexOf(b);
            if (w <= 0 || part < 0) continue;
            if (part >= 2 && opt.feet === false) continue;
            if (share < 0) {
              v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
              // how far outside the leg (or the boot) this bit of skin lies: 0 on it, 1 well clear of it
              let R, d;
              const low = v.y < ank.y + len * 0.03;        // down by the sole it is shoe, whichever bone carries it
              if (part === 0 && !low) { const [dd, t] = segDist(v, hip, knee); d = dd; R = len * (0.24 - 0.09 * t); }
              else if (part === 1 && !low) { const [dd, t] = segDist(v, knee, ank); d = dd; R = len * (0.15 - 0.03 * t); }
              else { d = Math.min(segDist(v, heel, tip)[0], segDist(v, knee, ank)[0]); R = len * (low ? (part >= 2 ? 0.4 : 0.2) : 0.17); }   // (low down it is shoe: a long toe, a wide sole)
              R *= rk;
              share = R > 0 ? smooth((d - R) / (R * 0.5)) : 1;
            }
            if (share <= 0.02) continue;
            const to = n0 + s * 2 + (part === 0 ? 0 : 1);
            let free = -1, same = -1;
            for (let k = 0; k < 4; k++) if (k !== j) { if (si.getComponent(i, k) === to && sw.getComponent(i, k) > 0) same = k; else if (sw.getComponent(i, k) <= 0 && free < 0) free = k; }
            const slot = same >= 0 ? same : free;
            const give = share >= 0.98 || slot < 0 ? (share >= 0.5 ? w : 0) : w * share;   // no room to share it: all or nothing
            if (give <= 0) continue;
            if (give >= w && same < 0) { si.setComponent(i, j, to); continue; }
            si.setComponent(i, slot, to); sw.setComponent(i, slot, (same >= 0 ? sw.getComponent(i, slot) : 0) + give); sw.setComponent(i, j, w - give);
          }
        }
      }
      si.needsUpdate = true; sw.needsUpdate = true;
    }
    mesh.geometry = geo;
    const bones = sk.bones.slice(), inv = sk.boneInverses.slice();
    legs.forEach((L, s) => { bones.push(L.su, L.sl); inv.push(sk.boneInverses[ix[s][0]].clone(), sk.boneInverses[ix[s][1]].clone()); });
    mesh.bind(new THREE.Skeleton(bones, inv), mesh.bindMatrix);
  }

  // A leg bone's turn from its bind pose, taken part of the way: little of a small swing, all of a big one.
  const part = (now, bind, inv, k, out, from = 0.6) => {
    _q.copy(inv).multiply(now);
    if (_q.w < 0) { _q.x = -_q.x; _q.y = -_q.y; _q.z = -_q.z; _q.w = -_q.w; }
    const sin = Math.hypot(_q.x, _q.y, _q.z), ang = 2 * Math.atan2(sin, _q.w);
    if (sin < 1e-6) return out.copy(bind);
    const to = ang * (k + (1 - k) * smooth((ang - from) / 0.8));
    _s.set(_q.x, _q.y, _q.z).divideScalar(sin);
    return out.copy(bind).multiply(_q.setFromAxisAngle(_s, to));
  };
  const want = new THREE.Quaternion();
  let first = true;
  function update(dt) {
    if (!first && !(dt > 0)) return;                       // (a held frame: the cloth stays as it hangs)
    const k = first || dt > 0.2 ? 1 : 1 - Math.exp(-dt / lag);
    first = false;
    for (const L of legs) {
      L.su.position.copy(L.up.position); L.su.scale.copy(L.up.scale);
      L.sl.position.copy(L.lo.position); L.sl.scale.copy(L.lo.scale);
      L.su.quaternion.slerp(part(L.up.quaternion, L.bu.q, L.iu, follow, want), k);
      L.sl.quaternion.slerp(part(L.lo.quaternion, L.bl.q, L.il, follow * 0.6, want, 1.3), k);
    }
  }
  return { update };
}
