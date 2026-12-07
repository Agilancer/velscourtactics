// Legs that stand and walk on the ground. The Meshy figures share one walk carried over from another rig, and on their
// bodies it struck the floor heel-first with the toes 40 degrees up and the sole sunk through the ground, crossed the
// swinging leg over the standing one, and stood on tilted feet. This takes the legs over after the clips have posed the
// body, for any figure with Mixamo's leg joints (UpLeg, Leg, Foot, ToeBase) that plays clips of its own:
//
//   walk, run   the feet follow a path worked out here, in step with the clip (so the arms still swing against them):
//               flat on the floor while a foot stands, rolled off the ball, lifted, swung straight ahead under its own
//               hip and set down on the heel. The hips ride at the height the standing leg allows, so nothing floats and
//               no knee locks. Each leg is solved from its rest pose, knee ahead.
//   the rest    the clip's own legs, kept off the floor's underside: a foot near the ground is laid flat on it and one
//               that has gone through is lifted back; the hips come down when a leg can't reach.
//
// The manifest's "gait" for a figure (all optional): false turns it off; { stride, lift, duty, out, width } scale the
// step's length and height, set the share of a step a foot stands for, the toes' turn-out in degrees and how wide the
// feet track (1 = under the hips). "gown" is the short, low step of someone in a long skirt, "dead" the shamble.
import * as THREE from 'three';

const RAD = Math.PI / 180;
const KIND = {
  walk: { stride: 0.8, lift: 0.095, duty: 0.62, strike: 8, off: -30, reach: 0.997, fore: 0.5, low: 0, bob: 0 },
  run: { stride: 1.0, lift: 0.2, duty: 0.42, strike: 3, off: -42, reach: 0.99, fore: 0.36, low: 0.955, bob: 0.045 },
  // someone in a long skirt hurries rather than runs: the walk, longer in the step
  jog: { stride: 1.0, lift: 0.1, duty: 0.58, strike: 6, off: -32, reach: 0.997, fore: 0.5, low: 0, bob: 0 },
};
const STYLE = {
  gown: { stride: 0.5, lift: 0.5, width: 0.8, jog: true },
  dead: { stride: 0.72, lift: 0.6, width: 1.1, out: 12 },
  heavy: { stride: 0.85, lift: 0.8, width: 1.05, out: 10 },
};
const BONES = [['L', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'], ['R', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']];

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _k = new THREE.Vector3();
const _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _r = new THREE.Quaternion(), _h = new THREE.Quaternion(), _hi = new THREE.Quaternion();
const _t = new THREE.Vector3(), _s = new THREE.Vector3(), _hv = new THREE.Matrix4();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const smooth = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const starts = new WeakMap();                              // clip -> the share of the way through it at which the left heel strikes

// The gait of one loaded figure (holder: what the game moves and turns, the body facing its +Z; obj: the model in it), or
// null where the figure has no such legs. scaled: the manifest's bone scales, applied before anything is measured.
export function makeGait(holder, obj, def, scaled = []) {
  if (def.gait === false || def.bank) return null;
  const bones = {};
  obj.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  const hips = bones.Hips;
  const legs = BONES.map(([side, ...names]) => { const [up, lo, foot, toe] = names.map((n) => bones[n]); return { side, out: side === 'L' ? 1 : -1, up, lo, foot, toe }; });
  if (!hips || legs.some((l) => !l.up || !l.lo || !l.foot || !l.toe)) return null;
  const opt = { stride: 1, lift: 1, width: 0.9, out: 6, ...(typeof def.gait === 'string' ? STYLE[def.gait] : def.gait) };

  // ---- the rest pose: where the soles are, how the feet lie flat, how the legs hang ----
  for (const [b, k] of scaled) { if (k.length) b.scale.set(k[0], k[1], k[2]); else b.scale.setScalar(k); }
  holder.updateMatrixWorld(true);
  // (while a pose is worked out, `hinv` is the holder's frame turned inside out, worked out once, and every bone read is
  // placed already: each turned is placed again at once with all below it, `refresh`. Asked for afresh, each read would
  // place every bone above it again and turn the holder's frame inside out again, a couple of dozen times a frame.)
  let hinv = null;
  const local = (bone, v) => (hinv ? v.setFromMatrixPosition(bone.matrixWorld).applyMatrix4(hinv) : holder.worldToLocal(bone.getWorldPosition(v)));
  holder.getWorldQuaternion(_h); _hi.copy(_h).invert();
  // the soles: the lowest skin the feet carry (a hem or a scabbard may hang lower than that)
  let sole = Infinity;
  const feet = new Set();
  obj.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const idx = legs.flatMap((l) => [o.skeleton.bones.indexOf(l.foot), o.skeleton.bones.indexOf(l.toe)]).filter((i) => i >= 0);
    const pos = o.geometry.attributes.position, si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
    if (!si || !idx.length) return;
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let j = 0; j < 4; j++) if (idx.includes(si.getComponent(i, j))) w += sw.getComponent(i, j);
      if (w < 0.6) continue;
      feet.add(o);
      o.getVertexPosition(i, _a).applyMatrix4(o.matrixWorld); holder.worldToLocal(_a);   // (the skinned place: the armature carries a scale)
      if (_a.y < sole) sole = _a.y;
    }
  });
  const tall = (holder.userData.height || 1.6);
  if (!feet.size || Math.abs(sole) > tall * 0.12) sole = 0;
  obj.position.y -= sole;                                  // the soles on the ground, not the hem
  holder.updateMatrixWorld(true);
  for (const L of legs) {
    local(L.up, _a); local(L.lo, _b); local(L.foot, _c); local(L.toe, _d);
    L.a = _a.distanceTo(_b); L.b = _b.distanceTo(_c);
    L.hipX = _a.x;
    // where the ankle rests against its hip: the stride is centred there, so a leg mid-step is the leg as modelled
    L.footX = Math.sign(_a.x || L.out) * clamp(Math.abs(_c.x), Math.max(Math.abs(_a.x) * 0.6, tall * 0.05), Math.max(Math.abs(_a.x) * 1.5, tall * 0.05)); L.footZ = _c.z - _a.z;
    L.hA = Math.max(_c.y, tall * 0.02);                    // the ankle's height over the floor, the foot flat
    L.hT = Math.max(_d.y, 0);                              // the ball's
    L.fb = Math.max(Math.hypot(_d.x - _c.x, _d.z - _c.z), tall * 0.04);   // ankle to ball along the floor
    L.hb = L.fb * 0.45;                                    // ankle back to the heel
    L.ft = L.fb * 1.4;                                     // ankle to the tip of the toe: the whole shoe rolls up onto it
    const yaw = Math.atan2(_d.x - _c.x, _d.z - _c.z);      // which way the toes point at rest
    // the foot's and the toes' turn in the holder's frame when they lie flat and point straight ahead
    L.flat = L.foot.getWorldQuaternion(new THREE.Quaternion()).premultiply(_hi).premultiply(_q.setFromAxisAngle(Y, -yaw));
    L.toeFlat = L.toe.getWorldQuaternion(new THREE.Quaternion()).premultiply(_hi).premultiply(_q.setFromAxisAngle(Y, -yaw));
    L.toeRest = L.toe.quaternion.clone();
    L.restUp = L.up.quaternion.clone(); L.restLo = L.lo.quaternion.clone();
    // The leg as it was modelled is the straight leg, wherever the rig put its knee joint: thigh and shin as they rest
    // (A0, B0), and the knee's hinge (the body's side-to-side line, in the shin's own frame). bend() is how far the hip
    // is from the ankle with the knee flexed by f from there.
    L.A0 = _b.clone().sub(_a); L.B0 = _c.clone().sub(_b);
    L.hinge = X.clone().applyQuaternion(L.lo.getWorldQuaternion(new THREE.Quaternion()).premultiply(_hi).invert());
    L.dist = (f) => { const s = Math.sin(f), c = Math.cos(f); return Math.hypot(L.A0.x + L.B0.x, L.A0.y + L.B0.y * c - L.B0.z * s, L.A0.z + L.B0.y * s + L.B0.z * c); };
    L.f0 = 0; L.d0 = L.dist(0);
    for (let f = -0.5; f <= 0.5; f += 0.02) if (L.dist(f) > L.d0) { L.d0 = L.dist(f); L.f0 = f; }   // (where it is longest)
    L.qU = new THREE.Quaternion(); L.qL = new THREE.Quaternion(); L.qF = new THREE.Quaternion(); L.qT = new THREE.Quaternion();
    L.T = new THREE.Vector3(); L.pitch = 0;
  }
  let leg = (legs[0].d0 + legs[1].d0) / 2;
  const hipsAt = local(hips, new THREE.Vector3()), hipsRest = hipsAt.y;
  const homeAt = hipsAt.clone();                           // where the hips stand over the tile in the clips that stand still
  let homed = false, centred = false;

  // ---- helpers, all in the holder's frame ----
  const pquat = (bone) => {                                                       // the parent's turn, in the holder's frame
    if (hinv) bone.parent.matrixWorld.decompose(_t, _p, _s); else bone.parent.getWorldQuaternion(_p);
    return _p.premultiply(_hi);
  };
  const setTurn = (bone, q) => { pquat(bone); bone.quaternion.copy(_p.invert()).multiply(q); };
  const turnBy = (bone, q) => { pquat(bone); _r.copy(_p).invert().multiply(q).multiply(_p); bone.quaternion.premultiply(_r); };
  const refresh = (bone) => bone.updateWorldMatrix(false, true);
  // home: how far the hips are brought back over where they rest (a take that drifts off its tile walks off its shadow)
  const dropHips = (dy, home = 0) => {
    if (Math.abs(dy) < 1e-6 && !home) return;
    local(hips, _a); _a.y += dy;
    if (home) { _a.x += (homeAt.x - _a.x) * home * 0.6; _a.z += (homeAt.z - _a.z) * home; }
    holder.localToWorld(_a);
    hips.parent.worldToLocal(_a); hips.position.copy(_a); refresh(hips);
  };
  // Two bones to a point: the thigh and shin turned (from where they are) so the ankle sits at T, the knee bent ahead.
  const solve = (L, T) => {
    local(L.up, _a);
    _d.subVectors(T, _a);
    const far = (L.a + L.b) * 0.999, near = Math.abs(L.a - L.b) + 1e-4;
    let d = _d.length();
    if (d > far) { _d.multiplyScalar(far / d); d = far; } else if (d < near) { _d.multiplyScalar(near / (d || 1)); d = near; }
    const x = (L.a * L.a - L.b * L.b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.a * L.a - x * x));
    _e.copy(_d).divideScalar(d);
    // the knee stays on the side of the leg the clip has it (ahead, where the leg is straight): square to the leg
    local(L.lo, _k).sub(_a); _k.addScaledVector(_e, -_k.dot(_e));
    if (_k.lengthSq() < (L.a * 0.05) ** 2) _k.set(L.out * 0.06, 0, 1).addScaledVector(_e, -_e.z - _e.x * L.out * 0.06);
    _k.normalize();
    _k.multiplyScalar(h).addScaledVector(_e, x);            // hip to knee
    local(L.lo, _b).sub(_a).normalize();
    turnBy(L.up, _q.setFromUnitVectors(_b, _c.copy(_k).normalize())); refresh(L.up);
    local(L.lo, _b); local(L.foot, _c).sub(_b).normalize();
    _e.copy(_a).add(_d).sub(_b).normalize();                // knee to the ankle's place
    turnBy(L.lo, _q.setFromUnitVectors(_c, _e)); refresh(L.lo);
  };
  // The same from the rest pose, for the stride: the knee flexed from how the leg was modelled until the ankle is as far
  // from the hip as T is, then the whole leg swung to point at T. The thigh's twist stays as it rests, so the knee and
  // the toes face ahead.
  const stand = (L, T) => {
    L.up.quaternion.copy(L.restUp); refresh(L.up);
    local(L.up, _a);
    const d = Math.min(_d.subVectors(T, _a).length(), L.d0);
    let lo = L.f0, hi = 2.7;
    for (let i = 0; i < 18; i++) { const f = (lo + hi) / 2; if (L.dist(f) > d) lo = f; else hi = f; }
    L.lo.quaternion.copy(L.restLo).multiply(_q.setFromAxisAngle(L.hinge, (lo + hi) / 2)); refresh(L.lo);
    local(L.foot, _c).sub(_a).normalize();
    turnBy(L.up, _q.setFromUnitVectors(_c, _d.normalize())); refresh(L.up);
  };
  // The foot's turn: flat, then pitched (toes up +) and turned out, in the holder's frame.
  const _f = new THREE.Quaternion();
  const footTurn = (L, pitch, yaw, out) => { _f.setFromAxisAngle(X, -pitch); return out.setFromAxisAngle(Y, yaw).multiply(_f).multiply(L.flat); };
  // Where the ankle is over a foot pitched about its heel (toes up) or its ball (heel up); z: the ankle's place flat.
  const ankle = (L, z, pitch, out) => {
    const s = Math.sin(pitch), c = Math.cos(pitch);
    if (pitch >= 0) return out.set(0, L.hA * c + L.hb * s, z - L.hb + (-L.hA * s + L.hb * c));
    return out.set(0, L.hA * c - L.ft * s, z + L.ft + (-L.hA * s - L.ft * c));
  };

  // ---- the clip's own step: when its left heel comes down ----
  const startOf = (clip) => {
    if (starts.has(clip)) return starts.get(clip);
    const keep = [];
    obj.traverse((o) => { if (o.isBone) keep.push([o, o.position.clone(), o.quaternion.clone()]); });
    const mx = new THREE.AnimationMixer(obj), act = mx.clipAction(clip); act.play();
    let best = 0, bv = -Infinity;
    for (let i = 0; i < 24; i++) {
      mx.setTime(clip.duration * i / 24); obj.updateMatrixWorld(true);
      const v = local(legs[0].foot, _a).z - local(legs[1].foot, _b).z;
      if (v > bv) { bv = v; best = i / 24; }
    }
    mx.stopAllAction(); mx.uncacheRoot(obj);
    for (const [o, p, q] of keep) { o.position.copy(p); o.quaternion.copy(q); }
    obj.updateMatrixWorld(true);
    starts.set(clip, best);
    return best;
  };

  let g = 0, phase = 0, kind = KIND.walk, first = true;
  const P0 = new THREE.Vector3(), P1 = new THREE.Vector3();

  // One leg's place in the stride: ph 0 at the heel's strike. Fills L.T (the ankle), L.pitch and L.toeW (how flat the toes lie).
  const stride = (L, ph, K, len, lift) => {
    const D = K.duty, strike = K.strike * RAD, off = K.off * RAD;
    if (ph < D) {
      const u = ph / D, z = len * (K.fore - u);
      const pitch = u < 0.14 ? strike * (1 - smooth(u / 0.14)) : u > 0.5 ? off * Math.pow((u - 0.5) / 0.5, 1.5) : 0;
      ankle(L, z, pitch, L.T); L.pitch = pitch; L.toeW = 1;
    } else {
      const v = (ph - D) / (1 - D);
      ankle(L, len * (K.fore - 1), off, P0); ankle(L, len * K.fore, strike, P1);
      const e = smooth(v);
      L.T.lerpVectors(P0, P1, e);
      L.T.y += lift * Math.sin(Math.PI * Math.pow(v, 0.85));
      // the foot comes level through the swing and cocks for the heel at its end
      L.pitch = v < 0.5 ? off * (1 - smooth(v / 0.5)) * (1 - 0.25 * v) : strike * smooth((v - 0.5) / 0.5);
      L.toeW = 1 - smooth(v / 0.25);
    }
  };

  // The mixer writes a joint only when its clip's value has changed, so on a still joint last frame's work would be
  // worked over again: each joint's own value is kept, and put back where the mixer has left ours standing.
  const kept = [hips, ...legs.flatMap((L) => [L.up, L.lo, L.foot, L.toe])].map((b) => ({ b, q: b.quaternion.clone(), p: b.position.clone(), oq: null, op: new THREE.Vector3() }));
  const keep = () => { for (const k of kept) { if (k.oq && k.b.quaternion.equals(k.oq) && k.b.position.equals(k.op)) { k.b.quaternion.copy(k.q); k.b.position.copy(k.p); } else { k.q.copy(k.b.quaternion); k.p.copy(k.b.position); } } };
  const wrote = () => { for (const k of kept) { (k.oq ||= new THREE.Quaternion()).copy(k.b.quaternion); k.op.copy(k.b.position); } };
  function update(state, dt, action) {
    if (state === 'dead' || state === 'revive') { g = 0; first = true; for (const k of kept) k.oq = null; return; }
    try { pose(state, dt, action); } finally { hinv = null; wrote(); }
  }
  function pose(state, dt, action) {
    // (the hips and the legs placed afresh, which is all that is read here: not the arms, the gear and the cloth too)
    hips.updateWorldMatrix(true, false);
    for (const L of legs) L.up.updateMatrixWorld(true);
    holder.getWorldQuaternion(_h); _hi.copy(_h).invert();
    hinv = _hv.copy(holder.matrixWorld).invert();
    const moving = state === 'walk' || state === 'run';
    g = first ? (moving ? 1 : 0) : clamp(g + (moving ? dt : -dt) / 0.14, 0, 1);
    first = false;
    if (moving) {
      kind = (state === 'run' && opt.jog ? KIND.jog : KIND[state]) || KIND.walk;
      const clip = action?.getClip?.();
      if (clip && clip.duration > 0) phase = ((action.time / clip.duration - startOf(clip)) % 1 + 1) % 1;
    } else if (g > 0) phase = (phase + dt * 0.9) % 1;

    // (the clips place the leg's joints as well as turning them, so a leg is as long as the clip has it, not as it rests)
    for (const L of legs) { local(L.up, _a); local(L.lo, _b); local(L.foot, _c); L.a = _a.distanceTo(_b); L.b = _b.distanceTo(_c); }
    leg = (legs[0].d0 + legs[1].d0) / 2;
    const hy = local(hips, _a).y;
    // The takes stand some figures well behind their tile (a stooped brute's feet at the back edge of its shadow): once,
    // the first time it is seen upright, the body is slid so its feet are about the tile's middle.
    if (!centred && hy > hipsRest * 0.8) {
      centred = true;
      let x = 0, z = 0;
      for (const L of legs) { local(L.foot, _c); x += _c.x / 2; z += (_c.z + L.fb * 0.5) / 2; }
      x = clamp(x, -tall * 0.2, tall * 0.2); z = clamp(z, -tall * 0.25, tall * 0.25);
      obj.position.x -= x; obj.position.z -= z; holder.updateMatrixWorld(true);
      for (const L of legs) { local(L.up, _a); local(L.lo, _b); local(L.foot, _c); }
      local(hips, _a);
    }
    // (a stride is walked where the figure stands: the takes stand a little off the rest pose, and a walk that began
    // somewhere else would jump there)
    if (!moving && g <= 0 && hy > hipsRest * 0.8) { if (homed) { homeAt.x += (_a.x - homeAt.x) * Math.min(1, dt * 4); homeAt.z += (_a.z - homeAt.z) * Math.min(1, dt * 4); } else { homeAt.x = _a.x; homeAt.z = _a.z; homed = true; } }
    const low = hy < hipsRest * 0.62;                      // sat, knelt or thrown down: the clip's legs as they are

    // ---- the clip's legs, kept on the floor's upper side ----
    if (g < 1 && !low) {
      let drop = 0;
      for (const L of legs) {
        local(L.foot, _c); local(L.toe, _d);
        const over = Math.max(_c.y - L.hA, _d.y - L.hT);    // how far the foot's low end is off the floor (under it: -)
        const w = 1 - smooth((over - tall * 0.012) / (tall * 0.05));
        L.w = w;
        const yaw = Math.atan2(_d.x - _c.x, _d.z - _c.z);
        L.yaw = L.out * clamp(yaw * L.out, -6 * RAD, 20 * RAD);   // a standing foot points about ahead, whatever the take has
        L.T.copy(_c);
        // a foot standing wider than the hips' own stance is brought in under them (the shared idle stands like a tripod)
        if (state === 'idle' && w > 0) { const wide = Math.abs(L.footX) * 1.3; if (Math.abs(L.T.x) > wide) L.T.x += (Math.sign(L.T.x) * wide - L.T.x) * w; }
        if (over < 0) L.T.y -= over;                        // through the floor: back up onto it
        if (w > 0) L.T.y += (L.hA - L.T.y) * w;
        local(L.up, _a);
        const r2 = (L.T.x - _a.x) ** 2 + (L.T.z - _a.z) ** 2, m = (L.a + L.b) * 0.995;
        const top = L.T.y + Math.sqrt(Math.max(0, m * m - r2));
        if (w > 0.5 && _a.y > top) drop = Math.min(drop, top - _a.y);
      }
      if (drop < 0) dropHips(drop);
      for (const L of legs) {
        if (L.w <= 0 && Math.abs(local(L.foot, _c).y - L.T.y) < 1e-4) continue;
        solve(L, L.T);
        if (L.w > 0) {
          pquat(L.foot); _q.copy(_p).multiply(L.foot.quaternion);               // the foot's turn now, in the holder's frame
          footTurn(L, 0, L.yaw, _r);
          _q.slerp(_r, L.w); setTurn(L.foot, _q); refresh(L.foot);
        }
      }
    }
    if (g <= 0) return;

    // ---- the stride ----
    for (const L of legs) { L.qU.copy(L.up.quaternion); L.qL.copy(L.lo.quaternion); L.qF.copy(L.foot.quaternion); L.qT.copy(L.toe.quaternion); }
    dropHips(0, g);
    const hy0 = local(hips, _a).y;
    const len = leg * kind.stride * opt.stride, lift = leg * kind.lift * opt.lift;
    // The hips' height: a walk is lowest with both feet down and highest over the standing leg; a run sinks onto the
    // standing leg and rises into the air between. Never higher than both legs can reach.
    // (worked out a leg at a time: Meshy's rigs often have one ankle higher up its boot than the other)
    let want = Infinity;
    if (kind.low) {
      for (const L of legs) want = Math.min(want, L.hA + L.d0 * kind.reach * kind.low + leg * kind.bob * (0.5 - 0.5 * Math.cos(4 * Math.PI * (phase - kind.duty / 2))));
    } else {
      // the hips vault over whichever foot is under them, as far up as that leg is long; where the weight changes feet
      // the two arcs are run into each other, so the hips don't bounce off a corner
      const y = legs.map((L) => {
        const ph = L.side === 'L' ? phase : (phase + 0.5) % 1, D = kind.duty;
        const z = clamp(len * (ph < D ? kind.fore - ph / D : kind.fore - 1 + smooth((ph - D) / (1 - D))), -0.4 * len, 0.4 * len), m = L.d0 * kind.reach;   // (past that the heel has come up)
        // a foot coming down takes the weight over the end of its swing, and one pushing off gives it up
        const free = ph < D ? smooth((ph / D - 0.72) / 0.28) : 1 - smooth(((ph - D) / (1 - D) - 0.6) / 0.4);
        return L.hA + Math.sqrt(Math.max(m * m * 0.5, m * m - z * z)) + free * leg * 0.12;
      });
      const k = leg * 0.035, h = clamp(0.5 + 0.5 * (y[1] - y[0]) / k, 0, 1);
      want = y[1] + (y[0] - y[1]) * h - k * h * (1 - h);
    }
    let top = Infinity, joint = 0;
    for (const L of legs) {
      stride(L, L.side === 'L' ? phase : (phase + 0.5) % 1, kind, len, lift);
      L.up.quaternion.copy(L.restUp); L.lo.quaternion.copy(L.restLo); refresh(L.up);
      local(L.up, _a);
      joint += (_a.y - hy0) / 2;
      L.T.x = L.footX * opt.width; L.T.z += _a.z + L.footZ;   // under its own hip, as it rests
      const r2 = (L.T.x - _a.x) ** 2 + (L.T.z - _a.z) ** 2, far = L.d0 * 0.999;
      top = Math.min(top, L.T.y + Math.sqrt(Math.max(0, far * far - r2)) - (_a.y - hy0));
    }
    dropHips(Math.min(top, want - joint) - hy0);
    for (const L of legs) {
      stand(L, L.T);
      footTurn(L, L.pitch, L.out * opt.out * RAD, _q); setTurn(L.foot, _q); refresh(L.foot);
      // (the toes are left as they rest: Meshy's toe weights smear a long shoe into a blade when the toe joint bends)
      L.toe.quaternion.copy(L.toeRest);
    }
    if (g < 1) {
      for (const L of legs) { L.up.quaternion.slerpQuaternions(L.qU, L.up.quaternion, g); L.lo.quaternion.slerpQuaternions(L.qL, L.lo.quaternion, g); L.foot.quaternion.slerpQuaternions(L.qF, L.foot.quaternion, g); L.toe.quaternion.slerpQuaternions(L.qT, L.toe.quaternion, g); }
      dropHips((hy0 - local(hips, _a).y) * (1 - g));
    }
    refresh(hips);
  }
  return { begin: keep, update, legs, sole };
}
