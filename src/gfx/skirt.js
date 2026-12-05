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
        const tip = toe.clone().add(_a.subVectors(toe, ank).multiplyScalar(0.8)), heel = ank.clone().add(_a.subVectors(ank, toe).multiplyScalar(0.5));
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
              if (part === 0) { const [dd, t] = segDist(v, hip, knee); d = dd; R = len * (0.24 - 0.09 * t); }
              else if (part === 1) { const [dd, t] = segDist(v, knee, ank); d = dd; R = len * (0.15 - 0.03 * t); }
              else { d = Math.min(segDist(v, heel, tip)[0], segDist(v, knee, ank)[0]); R = len * 0.17; }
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
  const part = (now, bind, inv, k, out) => {
    _q.copy(inv).multiply(now);
    if (_q.w < 0) { _q.x = -_q.x; _q.y = -_q.y; _q.z = -_q.z; _q.w = -_q.w; }
    const sin = Math.hypot(_q.x, _q.y, _q.z), ang = 2 * Math.atan2(sin, _q.w);
    if (sin < 1e-6) return out.copy(bind);
    const to = ang * (k + (1 - k) * smooth((ang - 0.6) / 0.8));
    _s.set(_q.x, _q.y, _q.z).divideScalar(sin);
    return out.copy(bind).multiply(_q.setFromAxisAngle(_s, to));
  };
  const want = new THREE.Quaternion();
  let first = true;
  function update(dt) {
    const k = first || !(dt > 0) || dt > 0.2 ? 1 : 1 - Math.exp(-dt / lag);
    first = false;
    for (const L of legs) {
      L.su.position.copy(L.up.position); L.su.scale.copy(L.up.scale);
      L.sl.position.copy(L.lo.position); L.sl.scale.copy(L.lo.scale);
      L.su.quaternion.slerp(part(L.up.quaternion, L.bu.q, L.iu, follow, want), k);
      L.sl.quaternion.slerp(part(L.lo.quaternion, L.bl.q, L.il, follow * 0.6, want), k);
    }
  }
  return { update };
}
