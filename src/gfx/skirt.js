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
// lag: seconds the cloth trails by (0.09), feet: false leaves what the feet carry alone, shoe: how far round the foot
// counts as shoe against the usual (1; less where a gown's hem lies on the boots and would be dragged by them),
// carry: the swing of a leg, in radians, past which the cloth begins to go with it whole (0.6; more for a full gown,
// which a wide stance would otherwise pull out in front) }.
import * as THREE from 'three';

const SIDES = ['Left', 'Right'];
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
const _q = new THREE.Quaternion(), _h = new THREE.Quaternion(), _g = new THREE.Quaternion(), _m = new THREE.Matrix4();

function segDist(p, a, b) {
  _b.subVectors(b, a); const l2 = _b.lengthSq();
  const t = l2 > 1e-12 ? Math.max(0, Math.min(1, _p.subVectors(p, a).dot(_b) / l2)) : 0;
  return [_p.copy(a).addScaledVector(_b, t).distanceTo(p), t];
}

// Meshy's rigger deals some of one foot's skin to the other leg's bones where the feet stand close (a boot's toe, a
// sole): standing still it never shows, and a stride pulls that skin out between the feet like a plank. Skin that hangs
// on one leg's bones but lies well nearer the other leg is handed to that leg's own. Done once per file, in place.
export function mendLegs(obj, def = {}) {
  const gown = typeof def.gait === 'string' ? def.gait === 'gown' : !!def.gait?.jog;
  const cuff = def.cuff ?? 0.06;                          // (how far over the knee a boot's cuff may stand, in leg lengths)
  const girth = def.girth ?? 1;                           // (thick legs: how far out from the bone skin still counts as the leg's)
  const shoe = def.skirt?.shoe ?? 1;                      // (under a gown with a train less counts as shoe: see makeSkirt)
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
        if (ix[s].indexOf(b) === 0 && v.y > J[s][1].y + (J[s][0].y - J[s][1].y) * 0.55) continue;   // (the thighs do share skin, up between them)
        // (and what is on the shin, well below the knee, is the shin's: a cuff the thigh carries is left standing in the
        // air before the knee when the leg swings back)
        if (ix[s].indexOf(b) === 0 && d[1 - s] > d[s]) {
          const L = J[s][0].distanceTo(J[s][1]) + J[s][1].distanceTo(J[s][2]), t = smooth((J[s][1].y - L * 0.05 - v.y) / (L * 0.07));
          if (t > 0.02 && segDist(v, J[s][1], J[s][2])[0] < L * 0.17 * girth) {
            const to = ix[s][1];
            let same = -1, free = -1;
            for (let q = 0; q < 4; q++) if (q !== k) { if (si.getComponent(i, q) === to && sw.getComponent(i, q) > 0) same = q; else if (sw.getComponent(i, q) <= 0 && free < 0) free = q; }
            const slot = same >= 0 ? same : free;
            if (t >= 0.98 && same < 0) si.setComponent(i, k, to);
            else if (slot >= 0) { si.setComponent(i, slot, to); sw.setComponent(i, slot, (same >= 0 ? sw.getComponent(i, slot) : 0) + w * t); sw.setComponent(i, k, w * (1 - t)); }
            else if (t >= 0.5) si.setComponent(i, k, to);
            n++;
          }
          continue;
        }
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
        if (d[1 - s] > d[s] * 0.85) continue;                // (a leg's skin is its own: no sharing across)
        const to = ix[1 - s][ix[s].indexOf(b)];
        let same = -1;
        for (let q = 0; q < 4; q++) if (q !== k && si.getComponent(i, q) === to && sw.getComponent(i, q) > 0) same = q;
        if (same >= 0) { sw.setComponent(i, same, sw.getComponent(i, same) + w); sw.setComponent(i, k, 0); } else si.setComponent(i, k, to);
        n++;
      }
    }
    // Boot tops, soles, heel plates and wraps are often hung on the hips though they are joined to the leg's own skin:
    // the leg walks off and they stay, drawn out in sheets. Below the knee and close to the bone, skin that is joined
    // to a leg's own and carried by something that is not a leg goes to that leg: all of it close in, less and less farther out, so no seam is left to tear.
    // (not under a gown: there the hem lies by the boots, hangs from the hips, and should)
    if (!gown) {
      const n0 = pos.count, gid = new Int32Array(n0), seen = new Map();
      const mixed = new Uint8Array(n0);
      const state = new Int8Array(n0).fill(-1);            // per place: 0/1 a leg's own skin, 2/3 a stray by that leg
      const len = J.map((j) => j[0].distanceTo(j[1]) + j[1].distanceTo(j[2]));
      for (let i = 0; i < n0; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
        const key = Math.round(v.x * 3e3) + ',' + Math.round(v.y * 3e3) + ',' + Math.round(v.z * 3e3);
        const g = seen.get(key); gid[i] = g === undefined ? i : g; if (g === undefined) seen.set(key, i);
        const w = [0, 0]; let other = 0;
        for (let k = 0; k < 4; k++) { const x = sw.getComponent(i, k); if (x <= 0) continue; const b = si.getComponent(i, k); const p0 = ix[0].indexOf(b), p1 = ix[1].indexOf(b); if (p0 >= 1) w[0] += x; else if (p1 >= 1) w[1] += x; else if (p0 < 0 && p1 < 0) other += x; }
        const s = segDist(v, J[0][1], J[0][4])[0] <= segDist(v, J[1][1], J[1][4])[0] ? 0 : 1;
        if (w[s] > 0.6) { if (state[gid[i]] < 0) state[gid[i]] = s; if (other > 0.1 && v.y < J[s][1].y && state[gid[i]] === s) mixed[gid[i]] = 1; continue; }   // (its own, but not wholly: the rest of it comes too)
        if (other < 0.25 || v.y > J[s][1].y + len[s] * cuff) continue;   // (a cuff's top edge stands a little over the knee)
        const d = Math.min(segDist(v, J[s][1], J[s][2])[0], segDist(v, J[s][2], J[s][4])[0]);
        if (d < len[s] * 0.3 * girth && state[gid[i]] < 0) state[gid[i]] = 2 + s;
      }
      const idx = geo.index, tris = (idx ? idx.count : n0) / 3, turn = new Uint8Array(n0);
      for (let ring = 0; ring < 60; ring++) {
        let any = false;
        for (let t = 0; t < tris; t++) {
          const a = gid[idx ? idx.getX(t * 3) : t * 3], b = gid[idx ? idx.getX(t * 3 + 1) : t * 3 + 1], c = gid[idx ? idx.getX(t * 3 + 2) : t * 3 + 2];
          for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) if (state[p] >= 2 && (state[q] === state[p] - 2 || state[r] === state[p] - 2)) { turn[p] = 1; any = true; }
        }
        if (!any) break;
        for (let i = 0; i < n0; i++) if (turn[i] === 1) { state[i] -= 2; turn[i] = 2; }
      }
      for (let i = 0; i < n0; i++) if (mixed[i] && !turn[i]) turn[i] = 2;
      for (let i = 0; i < n0; i++) {
        const g = gid[i]; if (turn[g] !== 2) continue;
        const s = state[g];
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
        const to = ix[s][v.y < J[s][2].y ? 2 : 1];
        const d = Math.min(segDist(v, J[s][1], J[s][2])[0], segDist(v, J[s][2], J[s][4])[0]);
        const out = 1 - smooth((d - len[s] * 0.15 * girth) / (len[s] * 0.15 * girth));
        // (less and less up to the knee, where what the thigh holds is the knee's own bend; what the hips hold a little past it)
        const t = out * smooth((J[s][1].y + len[s] * cuff - v.y) / (len[s] * 0.08)), tThigh = out * smooth((J[s][1].y + len[s] * (cuff - 0.06) - v.y) / (len[s] * 0.08));
        if (t < 0.05) continue;
        let keep = -1, free = -1;
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) { if (free < 0) free = k; } else if (ix[s].indexOf(si.getComponent(i, k)) >= 1 && (keep < 0 || w > sw.getComponent(i, keep))) keep = k; }
        if (keep < 0 && free >= 0) { keep = free; si.setComponent(i, keep, to); sw.setComponent(i, keep, 0); }
        for (let k = 0; k < 4; k++) {
          const w = sw.getComponent(i, k), b = si.getComponent(i, k);
          if (w <= 0 || k === keep || ix[s].indexOf(b) >= 1) continue;
          const tt = b === ix[s][0] ? tThigh : t;
          if (keep < 0) { if (tt >= 0.5) { si.setComponent(i, k, to); keep = k; } continue; }
          sw.setComponent(i, keep, sw.getComponent(i, keep) + w * tt); sw.setComponent(i, k, w * (1 - tt));
        }
        n++;
      }
    }
    // A piece of its own (a sole, a heel block, a strap, a buckle) that lies wholly along one leg below the knee is that
    // leg's, whatever it was hung on.
    {
      const n0 = pos.count, par = new Int32Array(n0), seen = new Map(), at = new Int8Array(n0);
      for (let i = 0; i < n0; i++) par[i] = i;
      const root = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
      const len = J.map((j) => j[0].distanceTo(j[1]) + j[1].distanceTo(j[2]));
      for (let i = 0; i < n0; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
        const key = Math.round(v.x * 3e3) + ',' + Math.round(v.y * 3e3) + ',' + Math.round(v.z * 3e3);
        const g = seen.get(key); if (g === undefined) seen.set(key, i); else par[root(i)] = root(g);
        const dd = J.map((j) => Math.min(segDist(v, j[1], j[2])[0], segDist(v, j[2], j[4])[0])), s = dd[0] <= dd[1] ? 0 : 1;
        at[i] = v.y < J[s][1].y + len[s] * cuff && dd[s] < len[s] * 0.3 * girth ? s : -1;
      }
      const idx = geo.index, tris = (idx ? idx.count : n0) / 3;
      for (let t = 0; t < tris; t++) { const a = idx ? idx.getX(t * 3) : t * 3; par[root(idx ? idx.getX(t * 3 + 1) : t * 3 + 1)] = root(a); par[root(idx ? idx.getX(t * 3 + 2) : t * 3 + 2)] = root(a); }
      const whose = new Int8Array(n0).fill(-2);            // per piece: -2 unseen, 0/1 that leg's, -1 not a leg's alone
      for (let i = 0; i < n0; i++) { const r = root(i); whose[r] = whose[r] === -2 ? at[i] : whose[r] === at[i] ? at[i] : -1; }
      for (let i = 0; i < n0; i++) {
        const s = whose[root(i)]; if (s < 0) continue;
        v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
        const to = ix[s][v.y < J[s][2].y ? 2 : 1];
        let keep = -1, stray = 0;
        for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w <= 0) continue; if (ix[s].indexOf(si.getComponent(i, k)) >= 1) { if (keep < 0 || w > sw.getComponent(i, keep)) keep = k; } else stray += w; }
        if (stray <= 0) continue;
        for (let k = 0; k < 4; k++) {
          const w = sw.getComponent(i, k);
          if (w <= 0 || k === keep || ix[s].indexOf(si.getComponent(i, k)) >= 1) continue;
          if (keep < 0) { si.setComponent(i, k, to); keep = k; } else { sw.setComponent(i, keep, sw.getComponent(i, keep) + w); sw.setComponent(i, k, 0); }
        }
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
      if (v.y > J[s][2].y * 0.9 || d[s] > span[s][2] * 0.8 * shoe) continue;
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
    // (and a little piece that lies wholly by the foot, joined to nothing else, is the foot's whoever carries it: a toe
    // bone, a buckle, a sole plate)
    const open = new Uint8Array(N), mine = new Uint8Array(N);
    for (let t = 0; t < tris; t++) {
      const a = idx ? idx.getX(t * 3) : t * 3, b = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, c = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
      if (reg[a] === reg[b] && reg[b] === reg[c]) continue;
      for (const q of [a, b, c]) if (reg[q] >= 0) open[root(q)] = 1;
    }
    for (let i = 0; i < N; i++) if (reg[i] >= 0) { const r = root(i); if (own[i] || !open[r]) mine[r] = 1; }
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
  const follow = opt.follow ?? 0.4, rk = opt.r ?? 1, lag = opt.lag ?? 0.09, shoe = opt.shoe ?? 1, carry = opt.carry ?? 0.6, settle = opt.settle || 0;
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
              else { d = Math.min(segDist(v, heel, tip)[0], segDist(v, knee, ank)[0]); R = len * (low ? (part >= 2 ? 0.4 : 0.2) * shoe : 0.17); }   // (low down it is shoe: a long toe, a wide sole)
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
  // A full gown hangs from the waist, not from the legs: standing with one foot forward, or leaning, should not hold it
  // open or tip it. With `settle` (seconds) the cloth hangs as it was made, upright in the figure's own frame however
  // the hips lean (until they lean so far the figure is plainly down), and of each leg's turn only what is new is
  // passed on: a stride parts it, a stance lets it close again at that pace.
  if (settle) {
    const m0 = meshes[0], i0 = legs.map((L) => m0.skeleton.bones.indexOf(L.up));
    legs.forEach((L, s) => { L.bw = new THREE.Matrix4().copy(m0.skeleton.boneInverses[i0[s]]).invert().premultiply(m0.bindMatrixInverse); L.hu = new THREE.Quaternion(); L.hl = new THREE.Quaternion(); L.base = new THREE.Quaternion(); });
  }
  const hang = (L) => {
    const m0 = meshes[0];
    _m.multiplyMatrices(m0.matrixWorld, L.bw).decompose(_a, _g, _b);       // where the thigh is in the bind pose, out in the world
    hips.getWorldQuaternion(_h); L.base.copy(_h.invert()).multiply(_g);     // and what that is to the hips as they are now
    const lean = 2 * Math.acos(Math.min(1, Math.abs(_g.copy(L.base).multiply(L.iu).w)));
    L.base.slerp(L.bu.q, smooth((lean - 0.7) / 0.5));
  };
  const fresh = (q, inv, held, ease) => {                  // (q: a turn; out: what of it has not been held)
    _h.copy(inv).multiply(q);
    if (ease >= 1) held.copy(_h); else held.slerp(_h, ease);
    return _h.premultiply(_g.copy(held).invert());
  };
  const want = new THREE.Quaternion();
  let first = true;
  function update(dt) {
    if (!first && !(dt > 0)) return;                       // (a held frame: the cloth stays as it hangs)
    const k = first || dt > 0.2 ? 1 : 1 - Math.exp(-dt / lag);
    const ease = !settle ? -1 : first ? 1 : 1 - Math.exp(-Math.min(dt, 0.2) / settle);
    first = false;
    if (ease >= 0) meshes[0].updateWorldMatrix(true, false);
    for (const L of legs) {
      L.su.position.copy(L.up.position); L.su.scale.copy(L.up.scale);
      L.sl.position.copy(L.lo.position); L.sl.scale.copy(L.lo.scale);
      part(L.up.quaternion, L.bu.q, L.iu, follow, want, carry);
      if (ease >= 0) { fresh(want, L.iu, L.hu, ease); _q.copy(_h); hang(L); want.copy(L.base).multiply(_q); }
      L.su.quaternion.slerp(want, k);
      part(L.lo.quaternion, L.bl.q, L.il, follow * 0.6, want, Math.max(1.3, carry));
      if (ease >= 0) want.copy(L.bl.q).multiply(fresh(want, L.il, L.hl, ease));
      L.sl.quaternion.slerp(want, k);
    }
  }
  return { update };
}
