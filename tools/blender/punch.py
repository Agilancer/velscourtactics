"""Takes made to land: every class's blows (the basic tiers `<basic>_1/_2/_3` and the eight skills `sk_<id>`) retimed
and pushed further, inside Blender (headless bpy is enough), and written back to their clip banks
(assets/models/clips/mx, the format of docs/MODELS.md section 13 and gfx/clipbank.js mxClips).

    python tools/blender/punch.py plan paladin            the plan for each take, worked out on paladin_m
    python tools/blender/punch.py apply paladin [--dry]   every bank of the class (m, f, the recruits, hero_paladin)
    python tools/blender/punch.py apply all
    python tools/blender/punch.py restore paladin [dir]   put the banks back as moves.py baked them (from dir, or PUNCH_ORIG)

The same recipe goes on every bank of a class, so a recruit swings as the class does. The plan (when the strike
starts, where the follow-through ends) is read off the class's own `<class>_m` body; every bank of a class has the
same takes frame for frame (moves.py cuts them from the same stretches), so it fits them all.

The timing. A take as baked eases in from the stance over three frames into its source clip, which often is already
at the top of its wind-up: the anticipation was the blend. So, per blow:
    anticipation  from the stance to the strike's start (`top`, the last still moment before the blow), eased in and
                  out, never quicker than a quarter second (ANT, 6 frames): the weight goes back, and holds a beat at
                  the top
    strike        from the top to the blow, compressed (half again as fast) and accelerating, so the blow lands at
                  the take's top speed
    impact        held a frame or two on the blow, as the battle shows the damage (it waits for `hits`)
    follow        on through the blow and slowing, as baked
    recovery      back to the stance's first frame, faster than baked (the clips idle back over a second and more)
A take ends no later than it did. The first blow of a basic lands within half a second (DUE), a bow's, a staff's, a
wand's or a pistol's within 0.6 s (DUE_RANGED): off the anticipation down to its quarter second, then the hold, then
the strike (to two and a half times as fast as baked at most). A long draw that would still play more than twice as
fast as baked (SPEED) is not replayed fast: the take starts part-way into it, blended to from the stance over five
frames (BLEND; straight from the stance's pose to the draw's, as COMPOSE's blends), and plays the rest of the draw.

The guard. No take may jerk out of the stance (its striking tip's top speed over its first three frames, takes.py's
`pop`) harder than it did as baked, or than 12 m/s (POP) if that is more: one that does has its anticipation (or its
blend) lengthened a frame at a time until it passes, checked on the class's own body with the push it got, and logged
("guard"). It wins over the half second: a basic it lengthens says so in the log.

The push. Around the strike the upper body's turn from the stance is taken further (slerp past one from the take's
first frame, per bone, eased in from the wind-up and out over the recovery, capped in degrees), the spine most, the
arms less, the head held. Hands that hold a staff, a bow, a spear or a pistol keep the turn the take gave them in the
world (moves.py's `up`, `level`, `stand`...), so what they hold points where it did; a blade or a haft follows the
bigger arm. Legs and hips are left alone, so the feet stay where they were. Every bank's body is checked: the hands
and what they hold must come no nearer the trunk and the head than the take had them (or 12 cm), or the push is
halved, then dropped, for that take on every bank of the class.

A take's own numbers are in RECIPES (a throw holds no frame on its release, `impact: 0`; `direct`, a take whose first
frames are the baked blend in from the stance and snap faster than it strikes, made straight from pose to pose instead
of replayed), and COMPOSE makes a take over
from pieces of the bank's own (a raise borrowed from another take, a kick-back cut before it lies down, a piece
blended to from the stance past another take's own snap out of it).

The gunner's shots `kick`, put on after the retime so it comes with the shot (KICK, HEAVY, LIFT): a light one throws
the arm up about the shoulder and rocks the chest back a little; a heavy one (buckshot, the rail gun) is leant into
first (`brace`, the chest forward 10 degrees, the wrists turned so the muzzle stays on the aim), then rocks the chest
back 15 degrees past the stance and throws both arms up with the gun (the gun arm 40 more), held at its deepest four
frames with the hips taken a half step back (`back`, metres; the feet stay planted and slide), then up again; a `lift` raises the muzzle a little and settles it onto the aim before the
shot, the shot's anticipation.

A clip made over says so (`"punched": 1` in its entry), and is not made over again: a re-bake by moves.py clears it.
"""
import bpy, json, math, os, re, shutil, sys
import numpy as np
from mathutils import Vector, Quaternion, Matrix

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import takes
from takes import FPS, MX, REPO, CLASSES, BASIC, J, Figure, read_bank, take, track, measure, manifest

ORIG = os.environ.get('PUNCH_ORIG')          # a folder holding the banks as baked (restore, and a re-run from them)


# ---- what each take is ----
def skills():
    """{skill id: (kind, opts text)} from src/data/classes.js."""
    src = open(os.path.join(REPO, 'src', 'data', 'classes.js'), encoding='utf8').read()
    rx = re.compile(r"""S\('(\w+)',\s*(['"]).*?\2,\s*(\d+),\s*\d+,\s*\[([^\]]*)\],\s*([\d.]+),\s*'(\w+)',\s*'(\w+)',\s*([\d.]+),\s*\{([^}]*)\}""")
    return {m.group(1): (m.group(7), m.group(9)) for m in rx.finditer(src)}


SK = None
def kind_of(clip):
    """'blow' (a weapon's strike, a shot, a bolt), 'cast' (a spell that does harm) or 'calm' (a mend, a blessing, a
    summons, a trap: the same timing, held back on the push)."""
    global SK
    SK = SK or skills()
    if not clip.startswith('MX_sk_'): return 'blow'
    k, _ = SK.get(clip[6:], ('phys', ''))
    return 'blow' if k == 'phys' else 'cast' if k in ('magic', 'debuff') else 'calm'


def blows(meta):
    return [c for c in meta['clips'] if c.startswith('MX_sk_') or any(c.startswith('MX_%s_' % b) for b in set(BASIC.values()))]


# per bone (by its Mixamo name): (how much further, the most degrees), by the take's kind
PUSH = {
    'blow': {'Spine': (0.3, 12), 'Spine1': (0.3, 12), 'Spine2': (0.3, 12), 'RightShoulder': (0.25, 10), 'LeftShoulder': (0.25, 10),
             'RightArm': (0.18, 14), 'LeftArm': (0.18, 14), 'RightForeArm': (0.12, 12), 'LeftForeArm': (0.12, 12), 'Head': (-0.15, 10)},
    'cast': {'Spine': (0.3, 12), 'Spine1': (0.3, 12), 'Spine2': (0.3, 12), 'RightShoulder': (0.3, 12), 'LeftShoulder': (0.3, 12),
             'RightArm': (0.22, 16), 'LeftArm': (0.22, 16), 'RightForeArm': (0.15, 14), 'LeftForeArm': (0.15, 14), 'Head': (-0.1, 10)},
    'calm': {'Spine': (0.15, 8), 'Spine1': (0.15, 8), 'Spine2': (0.15, 8), 'RightArm': (0.1, 10), 'LeftArm': (0.1, 10)},
}
# the coil before a strike: (how much further from the blow's pose, the most degrees), and the bones it turns
COIL = {'blow': (0.45, 20), 'cast': (0.35, 16), 'calm': (0, 0)}
COILED = ('Spine', 'Spine1', 'Spine2', 'RightShoulder', 'LeftShoulder', 'RightArm', 'LeftArm', 'RightForeArm', 'LeftForeArm')
_sm = lambda x: 0.0 if x <= 0 else 1.0 if x >= 1 else x * x * (3 - 2 * x)
# classes whose hands' turns were worked for what they hold (a staff stood up, a spear level, a bow, a pistol at the foe)
HELD = {'wizard', 'necromancer', 'totem_master', 'arcane_sorcerer', 'carrion_witch', 'ranger', 'gunner', 'dragoon', 'lancer', 'bard'}
HANDS = {'ranger': 'L', 'ninja': 'RL', 'lancer': 'RL', 'bard': 'RL'}

# Per take, where the general recipe is not what it wants: any of the plan's numbers (`ant` the anticipation's frames,
# `hold` at the top, `k` the strike's compression, `impact` frames held on the blow, `rec` the recovery's speed-up,
# `gain` on the push, `tops` the strikes' starts, `direct` the anticipation straight from pose to pose), or `kick`
# (the gunner's: KICK). COMPOSE makes a take from other takes of the same bank.
RECIPES = {
    # the pistol barely moves as baked (an aim held): the shot kicks the arm up and rocks the chest back instead (KICK),
    # and the muzzle lifts and settles onto the aim before it fires
    **{('gunner', c): {'kick': {'deg': 20, 'lift': 12}} for c in ('shoot_1', 'shoot_2', 'shoot_3')},
    ('gunner', 'sk_pistol_shot'): {'kick': {'deg': 20, 'lift': 8}},
    # buckshot and the rail gun are heavy (HEAVY): leant into, thrown back and held there a half step back, then up again
    ('gunner', 'sk_buckshot'): {'kick': {'heavy': 1, 'hold': 4, 'back': 0.12, 'brace': 10}},
    ('gunner', 'sk_rail_gun'): {'kick': {'heavy': 1, 'hold': 4, 'back': 0.15, 'brace': 10}},
    # a rapid string: a small kick a shot
    ('gunner', 'sk_bullet_hell'): {'kick': {'deg': 12}},
    # throws: the blow is the release, and the arm whips on through it; no frames held on it
    **{k: {'impact': 0} for k in (('ranger', 'sk_net_shot'), ('barbarian', 'sk_hurl'), ('carrion_witch', 'bolt_1'),
                                  ('boomerang_knight', 'throw_1'), ('ninja', 'sk_smoke_bomb'))},
    ('gunner', 'sk_grenade'): {'impact': 0},
    # the third thrust's lance swung back out of the stance as fast as it thrusts (the baked blend in, replayed): the
    # wind-up made straight from pose to pose, the thrusts quicker
    ('dragoon', 'thrust_3'): {'direct': 1, 'k': 1.9},
    # the ninja's finisher was a small crouched cut: pushed as hard as the checks allow
    ('ninja', 'sk_last_cut'): {'gain': 1.8},
}
# Takes made over from pieces of the same bank's: (take, first frame, last frame or None for its end[, frames blended
# in from the piece before, 3 if not given]). The blows are where the pieces' own fall.
COMPOSE = {
    # smite was swing_1 again: the mace raised to the sky first (radiant spark's), then brought down (smite's own)
    ('paladin', 'sk_smite'): [('sk_radiant_spark', 0, 12), ('sk_smite', 7, None, 4)],
    # hex was bolt_1 again: the staff lifted high first (the thunderhead's), then stabbed at the foe (the hex's own);
    # blended to from the stance past the thunderhead's own snap out of it (its first three frames)
    ('totem_master', 'sk_hex'): [('sk_thunderhead_totem', 0, 0), ('sk_thunderhead_totem', 3, 10, 5), ('sk_hex', 2, None, 4)],
    # doom was blood drain again (a wand held out): the wand raised over the head first (weaken's), then brought down
    ('necromancer', 'sk_doom'): [('sk_weaken', 0, 16), ('sk_doom', 10, None, 4)],
    # the kick back of these laid the gunner flat on the ground for half a second, and began 17 frames after the shot:
    # cut before it (the aim held, then back to the stance), the heavy kick (RECIPES) is the rock back now
    ('gunner', 'sk_buckshot'): [('sk_buckshot', 0, 18), ('sk_buckshot', 0, 0, 9)],
    ('gunner', 'sk_rail_gun'): [('sk_rail_gun', 0, 36), ('sk_rail_gun', 0, 0, 9)],
    # five shots in the take, four in the skill: the fifth (and the long aim after it) cut
    ('gunner', 'sk_bullet_hell'): [('sk_bullet_hell', 0, 31), ('sk_bullet_hell', 48, None, 5)],
}


def compose(meta, raw, parts, name):
    """The take `name` spliced from pieces of the bank's own (raw: {clip: (q, h)} as baked): (q, h, hits, ease), the
    times in seconds on the new take. Its blows are its own pieces' (another take's piece brings its motion, not its
    blows)."""
    qs, hs, hits, at, marks = [], [], [], 0, []
    for k, part in enumerate(parts):
        clip, a, b = 'MX_' + part[0], part[1], part[2]
        q, h = raw[clip]; b = q.shape[1] - 1 if b is None else b
        if k:
            nb = part[3] if len(part) > 3 else 3
            q0, h0, q1, h1 = qs[-1][:, -1], hs[-1][-1], q[:, a], h[a]
            bq = np.zeros((q.shape[0], nb, 4)); bh = np.zeros((nb, 3))
            for i in range(nb):
                t = _sm((i + 1) / (nb + 1))
                for j in range(q.shape[0]): bq[j, i] = slerp_past(q0[j], q1[j], t)
                bh[i] = h0 + (h1 - h0) * t
            qs.append(bq); hs.append(bh); at += nb
        qs.append(q[:, a:b + 1]); hs.append(h[a:b + 1])
        c = meta['clips'][clip]
        for t in (c.get('hits') or []) if clip == name else []:
            f = t * FPS
            if a - 1e-6 <= f <= b + 1e-6 and not any(abs(x - (at + f - a) / FPS) < 1e-6 for x in hits): hits.append((at + f - a) / FPS)
        marks.append((clip, a, b, at))
        at += b - a + 1
    q, h = np.concatenate(qs, 1), np.concatenate(hs, 0)
    end = (q.shape[1] - 1) / FPS
    # the grip: in as the first piece has it; held, and let go, as the last piece has it, or let go over the blend
    # back to the stance if the last piece is only that
    c0 = meta['clips'][marks[0][0]].get('ease') or []
    cl, a, b, o = marks[-1]; e = meta['clips'][cl].get('ease') or []
    if len(c0) == 3 and len(e) == 3:
        if b > a and a <= e[1] * FPS <= b:
            ease = [c0[0], (o + e[1] * FPS - a) / FPS, min(end, (o + e[2] * FPS - a) / FPS)]
        else:
            pa, pb, po = marks[-2][1], marks[-2][2], marks[-2][3]
            ease = [c0[0], (po + pb - pa) / FPS, end]
        ease = [round(x, 3) for x in ease]
    else:
        ease = None
    return q, h, [round(x, 3) for x in sorted(hits)], ease


def source(F, cls, clip, raw=None):
    """The take a plan works on: as baked, or composed (COMPOSE). (q, h, hits, ease, dur)"""
    c = F.bank[0]['clips'][clip]
    spec = COMPOSE.get((cls, clip[3:]))
    if not spec:
        q, h = (raw or {}).get(clip) or take(F.bank, clip)
        return q, h, list(c.get('hits') or []), c.get('ease'), c['dur']
    raw = raw or {('MX_' + p[0]): take(F.bank, 'MX_' + p[0]) for p in spec}
    q, h, hits, ease = compose(F.bank[0], raw, spec, clip)
    return q, h, hits, ease, (q.shape[1] - 1) / FPS


# ---- the plan: read off the class's own body ----
def analyse(F, clip, data=None, hits=None):
    """Per blow: its frame, the frame its strike starts (`tops`), and the frame the follow-through ends (`follow`)."""
    q, h = data or take(F.bank, clip)
    c = F.bank[0]['clips'][clip]; n = q.shape[1]
    hits = c.get('hits') if hits is None else hits
    T = track(F, clip, (q, h))
    m = measure(F, clip, (q, h), T)
    P = T['tR'] if m['side'] == 'R' else T['tL']
    v = np.r_[0.0, np.linalg.norm(np.diff(P, axis=0), axis=1) * FPS]
    vs = np.convolve(v, [0.25, 0.5, 0.25], 'same')
    hits = [min(n - 2, int(round(t * FPS))) for t in (hits or [])] or [int(np.argmax(v[4:]) + 4)]
    tops, lo = [], 3
    for hf in hits:
        w0 = max(lo, hf - 8); pf = int(np.argmax(v[w0:hf + 2]) + w0); pk = v[pf]
        t = pf
        while t > lo and v[t] > 0.33 * max(1e-6, pk): t -= 1
        tops.append(max(lo, min(t, hf - 1)))
        lo = hf + 1
    last = hits[-1]; pk = v[max(1, last - 8):last + 3].max()
    follow = min(n - 6, last + 8)
    for f in range(last + 3, n - 5):
        if vs[f] < 0.25 * pk and vs[f] <= vs[f + 1]: follow = f; break
    follow = max(follow, last + 2)
    return {'n': n, 'hits': hits, 'tops': tops, 'follow': follow, 'm': m, 'v': v}


# The first blow of a basic lands within DUE frames (half a second), a bow's, a staff's, a wand's or a pistol's within
# DUE_RANGED (0.6 s: a draw, a spell's wind-up); the anticipation is never under ANT frames (a quarter second), and a
# draw that would play faster than SPEED times as baked starts part-way in instead, blended to from the stance over
# BLEND frames (straight from pose to pose, as COMPOSE's blends). POP: what a take's jerk out of the stance may rise to
# (or its baked one, if higher) before its anticipation is lengthened (`guard`).
DUE, DUE_RANGED, ANT, BLEND, SPEED, POP = 12, 14, 6, 5, 2.0, 12.0


def plan(A, kind, basic, over=None, nmax=None, ranged=False):
    """The new timeline: [(new frames, old from, old to, profile)], from an analysis and the recipe's numbers. The first
    segment is 'blend' where the take starts part-way into its draw: straight from the stance's pose to that frame's."""
    o = {**(over or {})}
    n, hits, tops, follow = A['n'], A['hits'], o.get('tops') or A['tops'], A['follow']
    heavy = kind == 'blow'
    amin = max(ANT, o.get('amin', 0))          # (the guard's: the first anticipation lengthened to pass)
    segs = []
    prev = 0.0
    for i, (hf, top) in enumerate(zip(hits, tops)):
        span = top - prev
        if i == 0:
            # into the wind-up: never quicker than a quarter second; a long one a little brisker
            ant = max(amin, o.get('ant') or (max(6, round(span * 0.85)) if span <= 16 else round(span * 0.75)))
        else:
            ant = max(1, round(span / 1.15))
        segs.append((ant, prev, top, 'inout'))
        hold = o.get('hold', 2 if heavy else 1) if i == 0 else 1
        if hold: segs.append((hold, top, top + 0.15, 'lin'))
        top2 = top + (0.15 if hold else 0)
        st = hf - top2
        k = o.get('k', 1.5 if heavy else 1.35)
        sn = max(2, int(round(st / k))) if st > 3 else max(1, int(round(st)))
        segs.append((sn, top2, hf, 'in'))
        imp = o.get('impact', 2 if heavy else 1)
        if imp: segs.append((imp, hf, hf + 0.25, 'lin'))      # (a frame on the blow, the next barely on from it)
        prev = hf + (0.25 if imp else 0)
    fl = follow - prev
    segs.append((max(1, int(round(fl))), prev, follow, 'out'))
    rec = n - 1 - follow
    rn = min(o.get('rmax', 14), max(8, int(round(rec / o.get('rec', 1.6)))))
    rn = min(rn, max(1, rec))
    segs.append((rn, follow, n - 1, 'inout'))
    # a basic's first blow within half a second (0.6 s for a bow or a spell): off the anticipation down to its quarter
    # second, then the hold, then the strike (to no more than two and a half times as fast as baked); the guard's
    # lengthened anticipation is never trimmed (that blow comes later, and says so)
    if basic:
        due = DUE_RANGED if ranged else DUE
        si = next(i for i, s in enumerate(segs) if s[3] == 'in')
        first = sum(s[0] for s in segs[:si + 1])
        while first > due and segs[0][0] > amin: segs[0] = (segs[0][0] - 1, *segs[0][1:]); first -= 1
        if first > due and segs[1][3] == 'lin' and segs[1][0] > 1: segs[1] = (segs[1][0] - 1, *segs[1][1:]); first -= 1
        smin = max(2, math.ceil((segs[si][2] - segs[si][1]) / 2.5))
        while first > due and segs[si][0] > smin: segs[si] = (segs[si][0] - 1, *segs[si][1:]); first -= 1
    # never longer than it was (nmax: the take as baked, before any splice): off the recovery, the follow-through,
    # the holds and impacts (the later first), the first anticipation (to its floor), the later ones, then the strikes
    L = len(segs)
    order = [(L - 1, 6), (L - 2, 2)] + [(i, 1) for i in range(L - 1, -1, -1) if segs[i][3] == 'lin'] + [(0, amin)] \
        + [(i, 1) for i in range(1, L - 1) if segs[i][3] == 'inout'] + [(i, 1) for i in range(L) if segs[i][3] == 'in']
    nmax = min(n, nmax or n)
    for i, fl in order:
        over_by = sum(x[0] for x in segs) + 1 - nmax
        if over_by <= 0: break
        cut = min(over_by, segs[i][0] - fl)
        if cut > 0: segs[i] = (segs[i][0] - cut, *segs[i][1:])
    # a long draw squeezed into a short anticipation is not replayed fast: the take starts part-way into it, blended to
    # from the stance (BLEND frames, or the guard's more), and plays the rest of the draw at no more than SPEED
    ant, _, top, _ = segs[0]
    if o.get('direct'):                         # the take's first frames are the baked blend in from the stance: made straight
        segs[0] = (ant, 0.0, top, 'blend')
    elif top / ant > SPEED and ant > 2:
        nb = min(o.get('nb') or BLEND, ant - 1)
        na = ant - nb
        k = int(round(top - SPEED * na))
        if k > 3:
            segs[0:1] = [(nb, 0.0, float(k), 'blend'), (na, float(k), top, 'inout')]
    return segs


def profile(u, how):
    if how == 'in': return u ** 1.6
    if how == 'out': return 1 - (1 - u) ** 1.6
    if how in ('inout', 'blend'): return 0.35 * u + 0.65 * (u * u * (3 - 2 * u))
    return u


def timeline(segs):
    """The old frame (a float) each new frame shows (in a blend, how far along it is, for the times of the ease)."""
    s = [0.0]
    for nf, a, b, how in segs:
        for i in range(1, nf + 1): s.append(a + (b - a) * profile(i / nf, how))
    return np.array(s)


def render(q, h, segs, s=None):
    """The take on its new timeline: retimed, and its blends made straight from pose to pose (each bone slerped from
    the blend's first frame to its last, the hips lerped), not the stretch between replayed."""
    s = timeline(segs) if s is None else s
    q2, h2 = retime(q, h, s)
    at = 0
    for nf, a, b, how in segs:
        if how == 'blend':
            ia, ib = int(round(a)), int(round(b))
            for i in range(1, nf + 1):
                t = profile(i / nf, how)
                for j in range(q.shape[0]): q2[j, at + i] = slerp_past(q[j, ia], q[j, ib], t)
                h2[at + i] = h[ia] + (h[ib] - h[ia]) * t
        at += nf
    return q2, h2


def retime(q, h, s):
    """The take shown at old times s: each bone slerped between its keys, the hips lerped."""
    n = q.shape[1]
    i0 = np.clip(np.floor(s).astype(int), 0, n - 1); i1 = np.clip(i0 + 1, 0, n - 1); t = (s - i0)[None, :, None]
    a, b = q[:, i0], q[:, i1]
    dot = np.sum(a * b, -1, keepdims=True); b = np.where(dot < 0, -b, b); dot = np.abs(dot)
    th = np.arccos(np.clip(dot, -1, 1)); sn = np.sin(th)
    small = sn < 1e-6
    wa = np.where(small, 1 - t, np.sin((1 - t) * th) / np.where(small, 1, sn))
    wb = np.where(small, t, np.sin(t * th) / np.where(small, 1, sn))
    out = wa * a + wb * b
    out /= np.linalg.norm(out, axis=-1, keepdims=True)
    hh = h[i0] + (h[i1] - h[i0]) * t[0]
    return out, hh


def new_time(s, t_old):
    """When, on the new timeline (seconds), the old moment t_old (seconds) comes."""
    f = t_old * FPS
    for i in range(1, len(s)):
        if s[i] >= f - 1e-6:
            return ((i - 1) + (f - s[i - 1]) / max(1e-9, s[i] - s[i - 1])) / FPS
    return (len(s) - 1) / FPS


# ---- the push ----
def envelope(A, n):
    """How much of the push each old frame takes: in from the blend's end to the strike's top, held through the
    follow-through, out over the recovery."""
    a, b = 3, max(4, A['tops'][0]); c, d = A['follow'], n - 3
    sm = lambda x: 0.0 if x <= 0 else 1.0 if x >= 1 else x * x * (3 - 2 * x)
    return np.array([sm((f - a) / max(1, b - a)) * (1 - sm((f - c) / max(1, d - c))) for f in range(n)])


def slerp_past(q0, q1, t):
    d = float(np.dot(q0, q1))
    if d < 0: q1 = -q1; d = -d
    th = math.acos(min(1.0, d))
    if th < 1e-5: return q1
    out = (math.sin((1 - t) * th) * q0 + math.sin(t * th) * q1) / math.sin(th)
    return out / np.linalg.norm(out)


def push(F, q, h, A, kind, gain=1.0, keep=''):
    """The upper body's turn from the take's first frame taken further about the strike; hands in `keep` keep their
    turn in the world. Bones are the bank's; a bm hero bank's are found by J."""
    names = F.bank[0]['bones']; n = q.shape[1]
    std = {}
    for j, b in enumerate(names):
        s = b.split(':')[-1]
        k = s if s in J else next((m for m, hb in J.items() if hb == s), None)
        if k: std[j] = k
    env = envelope(A, n) * gain
    out = q.copy()
    for j, k in std.items():
        f, cap = PUSH[kind].get(k, (0, 0))
        if not f: continue
        for i in range(n):
            if env[i] <= 0: continue
            q0, q1 = q[j, 0], q[j, i]
            th = 2 * math.degrees(math.acos(min(1.0, abs(float(np.dot(q0, q1))))))
            if th < 0.5: continue
            extra = min(abs(f) * env[i], cap * env[i] / th)
            out[j, i] = slerp_past(q0, q1, 1 + math.copysign(extra, f))
    # the coil: about each strike's top the body drawn further from where the blow will land (the weapon cocked
    # higher, the spear drawn further back, the chest turned further away), gone again by the blow
    c, cap = COIL[kind]
    if c and gain > 0:
        base = out.copy(); prev = 0
        for hf, top in zip(A['hits'], A['tops']):
            a = prev + (3 if prev == 0 else 1)
            w = np.zeros(n)
            for i in range(prev, hf + 1):
                w[i] = _sm((i - a) / max(1, top - a)) if i <= top else 1 - _sm((i - top) / max(1, hf - top))
            for j, k in std.items():
                if k not in COILED: continue
                for i in range(prev, hf + 1):
                    if w[i] <= 0: continue
                    qh, q1 = base[j, hf], base[j, i]
                    th = 2 * math.degrees(math.acos(min(1.0, abs(float(np.dot(qh, q1))))))
                    if th < 0.5: continue
                    out[j, i] = slerp_past(qh, q1, 1 + min(c * w[i] * gain, cap * w[i] * gain / th))
            prev = hf + 1
    if keep:
        # the held hands put back to the turn they had in the world
        hj = {s: next((j for j, k in std.items() if k == ('RightHand' if s == 'R' else 'LeftHand')), None) for s in keep}
        for i in range(n):
            if env[i] <= 0: continue
            _pose(F, q, h, i)
            want = {s: (F.arm.matrix_world.to_3x3() @ F.bones[j].matrix.to_3x3()).to_quaternion() for s, j in hj.items() if j is not None}
            _pose(F, out, h, i)
            for s, j in hj.items():
                if j is None: continue
                pb = F.bones[j]; par = pb.parent
                rel = pb.bone.parent.matrix_local.inverted() @ pb.bone.matrix_local
                P = (F.arm.matrix_world.to_3x3() @ (par.matrix @ rel).to_3x3()).to_quaternion()
                b = P.inverted() @ want[s]
                bq = np.array([b.w, b.x, b.y, b.z])
                if np.dot(bq, out[j, i]) < 0: bq = -bq
                out[j, i] = bq
    return out


def _pose(F, q, h, i):
    for j, pb in enumerate(F.bones):
        if pb: pb.rotation_quaternion = q[j, i]
    if F.hips: F.hips.location = h[i]
    bpy.context.view_layer.update()


# The kick of a shot, about the level line across the way the muzzle points (each bone's turn in degrees; they add up
# down the arm, so the muzzle goes up by the sum). A light one (KICK, times the recipe's degrees): the arm thrown up
# about the shoulder, the forearm and the hand after it, the chest rocked back a little, quick in and let down over 8
# frames. A heavy one (HEAVY: buckshot, the rail gun): leant into it first (`brace`, BRACE shares it out over the
# spine, the arms going down with the chest and the wrists turned back up by as much, so the gun stays on the aim;
# held to the shot), then the chest rocked back 15 degrees, the head with it, and both arms thrown up with the
# gun (the gun arm 40 more about the shoulder, its wrist holding the muzzle 10 back down), held at its deepest for
# `hold` frames with the hips taken `back` metres away from the muzzle (a half step back, the feet sliding with them),
# then let down over 10. `lift`: before each shot the muzzle lifted that many degrees and settled onto the aim again a
# frame before it fires (LIFT shares it out), so a shot has its anticipation.
KICK = {'Spine1': 0.1, 'Spine2': 0.15, 'RightArm': 0.6, 'RightForeArm': 0.4, 'RightHand': 0.55}
HEAVY = {'Spine': 4, 'Spine1': 5, 'Spine2': 6, 'Neck': 4, 'RightArm': 40, 'RightHand': -10, 'LeftArm': 34}
LIFT = {'RightArm': 0.5, 'RightForeArm': 0.3, 'RightHand': 0.2}
BRACE = {'Spine1': -0.45, 'Spine2': -0.55, 'RightHand': 1.0, 'LeftHand': 1.0}


def kick_weights(n, hits, hold=0, fall=8, lift=0):
    """Per new frame: the kick's share (w), the hips' (a beat behind it), the lift's and the brace's."""
    w, wh, wl, wb = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)
    for k, hf in enumerate(hits):
        top = hf + max(1, hold)
        f = max(3, min(fall, n - 2 - top))                       # (let down before the take ends on the stance)
        for i in range(hf, n):
            d = i - hf
            w[i] = max(w[i], 0.7 if d == 0 else 1.0 if i <= top else 1 - _sm((i - top) / f))
            wh[i] = max(wh[i], 0.35 if d == 0 else 0.75 if d == 1 else 1.0 if i <= top + 1 else 1 - _sm((i - top - 1) / f))
        if lift:
            # up over three frames from six before the shot, settled onto the aim again the frame before it
            lo = (hits[k - 1] + 3) if k else 0
            for i in range(max(lo, hf - 7), hf):
                d = hf - i
                wl[i] = _sm((7 - d) / 3) if d >= 4 else _sm((d - 1) / 3)
        # leant in from eight frames before the shot, held to it, gone as it kicks
        lo = (hits[k - 1] + 3) if k else 0
        for i in range(max(lo, hf - 8), min(n, hf + 1)):
            d = hf - i
            wb[i] = _sm((8 - d) / 5) if d >= 3 else 1.0 if d >= 1 else 0.5
    return w, wh, wl, wb


def kick(F, q, h, hits, k, side='R'):
    """The shots' kick (k: the recipe's, {'deg': n} light, or {'heavy': 1, 'hold': n, 'back': m}; either with
    'lift' or 'brace'), put on the take as it is on its new timeline. (q, h) made over."""
    bones = dict(HEAVY) if k.get('heavy') else {b: f * k.get('deg', 0) for b, f in KICK.items()}
    lift, brace = k.get('lift', 0), k.get('brace', 0)
    names = F.bank[0]['bones']; n = q.shape[1]
    std = {}
    for j, b in enumerate(names):
        s = b.split(':')[-1]
        m = s if s in J else next((m for m, hb in J.items() if hb == s), None)
        if m in bones or m in LIFT or m in BRACE: std[m] = j
    w, wh, wl, wb = kick_weights(n, hits, k.get('hold', 0), 10 if k.get('heavy') else 8, lift)
    out, ho = q.copy(), h.copy()
    hand = 'RightHand' if side == 'R' else 'LeftHand'
    back = k.get('back', 0)
    for i in range(n):
        if w[i] < 1e-3 and wl[i] < 1e-3 and wb[i] < 1e-3 and (not back or wh[i] < 1e-3): continue
        _pose(F, q, h, i)
        d = np.array(F.tip_of(side)) - np.array(F.joint(hand))
        if np.linalg.norm(d) < 1e-4: d = np.array(F.joint(hand)) - np.array(F.joint(hand.replace('Hand', 'ForeArm')))
        d[2] = 0
        if np.linalg.norm(d) < 1e-4: continue
        d /= np.linalg.norm(d)
        ax = Vector(np.cross(d, [0, 0, 1])).normalized()
        for m, j in std.items():
            pb = F.bones[j]; par = pb.parent
            if par is None: continue
            deg = bones.get(m, 0) * w[i] + lift * LIFT.get(m, 0) * wl[i] + brace * BRACE.get(m, 0) * wb[i]
            if abs(deg) < 1e-3: continue
            rel = pb.bone.parent.matrix_local.inverted() @ pb.bone.matrix_local
            P = (F.arm.matrix_world.to_3x3() @ (par.matrix @ rel).to_3x3()).to_quaternion()
            R = Quaternion(ax, math.radians(deg))
            b = P.inverted() @ R @ P @ Quaternion(q[j, i])
            bq = np.array([b.w, b.x, b.y, b.z])
            if np.dot(bq, q[j, i]) < 0: bq = -bq
            out[j, i] = bq
        if back and wh[i] > 1e-3 and F.hips:
            # the hips taken back along the floor, away from the muzzle, in the hips' own frame
            pb = F.hips
            M = pb.bone.matrix_local.to_3x3()
            if pb.parent: M = (pb.parent.matrix @ pb.parent.bone.matrix_local.inverted()).to_3x3() @ M
            M = F.arm.matrix_world.to_3x3() @ M
            ho[i] = h[i] + np.array(M.inverted() @ Vector(-d * back * wh[i]))
    return out, ho


def clearance(F, q, h, sides='RL'):
    """Per frame, the nearest each hand and what it holds come to the trunk's middle line and to the head (metres)."""
    n = q.shape[1]; out = np.zeros((n, 2))
    for i in range(n):
        _pose(F, q, h, i)
        hp, nk, hd = (np.array(F.joint(k)) for k in ('Hips', 'Neck', 'Head'))
        body, head = 9.0, 9.0
        for s in sides:
            hand = np.array(F.joint('RightHand' if s == 'R' else 'LeftHand'))
            tip = np.array(F.tip_of(s))
            body = min(body, takes._seg_dist(hand, hp, nk))
            for p in (hand, tip, (hand + tip) / 2): head = min(head, float(np.linalg.norm(p - hd)))
        out[i] = body, head
    return out


# ---- the bank ----
def bank_names(cls):
    """Every bank a class's takes are in: its two bodies, the recruits wearing it, and bm's hero bank for it."""
    out = []
    for f in sorted(os.listdir(MX)):
        if not f.endswith('.json'): continue
        name = f[:-5]
        meta = json.load(open(os.path.join(MX, f)))
        if takes.bank_class(meta) == cls: out.append(name)
    return out


def body_for(name):
    """The body to check a bank on: its own, or for a hero bank the body it was made on."""
    man = manifest()
    if name.startswith('hero_'): return 'hero_paladin_m1', name
    key = next((k for k, d in man.items() if (d.get('mx') or '') == name), name)
    return key, name


def figure(name, cls, gear=True):
    """A bank on its body; a bank whose namesake now wears another body (no bones of it there: a recruit moved onto a
    bm hero body plays hero_<class>) on the class's own `_m` body instead."""
    key, bank = body_for(name)
    F = Figure(key, bank)
    if sum(b is None for b in F.bones) > len(F.bones) // 2:
        F = Figure(cls + '_m', bank)
    if gear: F.gear()
    return F


def write_bank(name, meta, data):
    """meta with data[clip] = (q [bone][frame] wxyz, hips [frame] xyz) for every clip, in the bank's own order and format."""
    B = len(meta['bones'])
    rots, locs, ro, lo = [], [], 0, 0
    for clip, c in meta['clips'].items():
        q, h = data[clip]; n = q.shape[1]
        c['frames'] = n; c['dur'] = round((n - 1) / FPS, 4); c['rot'] = ro; c['loc'] = lo
        x = q[..., [1, 2, 3, 0]]
        rots.append(np.clip(np.round(x * 32767), -32767, 32767).astype('<i2').reshape(-1))
        locs.append(h.astype('<f4').reshape(-1))
        ro += B * n; lo += n
    rot = np.concatenate(rots); loc = np.concatenate(locs)
    meta['rotBytes'] = int(rot.nbytes)
    order = ['frames', 'dur', 'rot', 'loc', 'hits', 'ease', 'travel', 'sides']
    meta['clips'] = {k: {**{o: c[o] for o in order if o in c}, **{o: v for o, v in c.items() if o not in order}} for k, c in meta['clips'].items()}
    with open(os.path.join(MX, name + '.bin'), 'wb') as f: f.write(rot.tobytes()); f.write(loc.tobytes())
    with open(os.path.join(MX, name + '.json'), 'w') as f: json.dump(meta, f, separators=(',', ':'))


def bank_data(bank):
    return {clip: take(bank, clip) for clip in bank[0]['clips']}


# ---- the run ----
def replan(p, over=None):
    """A take's timeline worked out (again) from its analysis, the recipe's numbers and the guard's (over)."""
    segs = plan(p['A'], p['kind'], p['basic'], {**p['r'], **(over or {})}, p['nmax'], p['ranged'])
    s = timeline(segs)
    p.update(segs=segs, s=s, hits=[round(float(new_time(s, t)), 3) for t in p['src_hits']], over=over or {})
    return p


def describe(clip, p, n0):
    return '%-26s %-5s n %2d->%2d  hits %s -> %s  tops %s follow %d  gain %.1f%s  segs %s' % (
        clip[3:], p['kind'], n0, len(p['s']), [round(t, 3) for t in p['src_hits']], p['hits'], p['A']['tops'], p['A']['follow'],
        p['gain'], ' composed' if p['composed'] else '',
        ' '.join('%d[%g-%g]%s' % (a, round(b, 1), round(cc, 1), d[0]) for a, b, cc, d in p['segs']))


def make_plans(cls, log=print):
    """Per blow of the class: the analysis on its _m body and the new timeline."""
    F = Figure(cls + '_m'); F.gear()
    meta = F.bank[0]; out = {}
    for clip in blows(meta):
        r = RECIPES.get((cls, clip[3:]), {})
        q, h, hits, ease, dur = source(F, cls, clip)
        A = analyse(F, clip, (q, h), hits)
        kind = r.get('kind') or kind_of(clip)
        # a take that barely moves as baked is pushed harder (the checks below still hold it back)
        gain = r.get('gain', 1.6 if kind != 'calm' and A['m']['peak'] < 6 and 'kick' not in r else 1.0)
        basic = not clip.startswith('MX_sk_')
        p = {'A': {k: v for k, v in A.items() if k not in ('m', 'v')}, 'kind': kind, 'gain': gain, 'kick': r.get('kick'),
             'ease': ease, 'dur': dur, 'm': A['m'], 'r': r, 'basic': basic, 'nmax': meta['clips'][clip]['frames'],
             'ranged': basic and BASIC[cls] in ('shoot', 'bolt'), 'src_hits': list(hits), 'composed': (cls, clip[3:]) in COMPOSE}
        out[clip] = replan(p)
        log(describe(clip, p, meta['clips'][clip]['frames']))
    return out


def made(F, cls, clip, p, gain, keep, raw=None, pushed=None):
    """The take as apply makes it on F's bank: pushed, on its new timeline, kicked. (q, h)"""
    if pushed is None:
        q, h = source(F, cls, clip, raw)[:2]
        if gain > 0: q = push(F, q, h, p['A'], p['kind'], gain, keep)
    else:
        q, h = pushed
    q2, h2 = render(q, h, p['segs'], p['s'])
    # the kick on the new timeline, so it comes with the shot and not after the beat held on it
    if p['kick']: q2, h2 = kick(F, q2, h2, [int(round(t * FPS)) for t in p['hits']], p['kick'], HANDS.get(cls, 'R')[0])
    return q2, h2


def pop_of(F, q, h, side):
    """The striking tip's top speed over the take's first three frames (takes.measure's `pop`), m/s."""
    P = []
    for i in range(4):
        _pose(F, q, h, i)
        P.append(np.array(F.tip_of(side)))
    return float(max(np.linalg.norm(P[i] - P[i - 1]) * FPS for i in range(1, 4)))


def guard(cls, plans, gains, log=print, tries=12):
    """No take may jerk out of the stance harder than it did as baked, or than POP m/s if that is more: one that does
    has its anticipation lengthened (its blend, where it starts part-way in) a frame at a time until it passes."""
    F = Figure(cls + '_m'); F.gear()
    keep = HANDS.get(cls, 'R') if cls in HELD else ''
    for clip, p in plans.items():
        m0 = measure(F, clip)                                   # (the take as baked, not as composed)
        limit = max(m0['pop'], POP)
        q, h = source(F, cls, clip)[:2]
        pq = push(F, q, h, p['A'], p['kind'], gains[clip], keep) if gains[clip] > 0 else q
        first, n = None, 0
        while True:
            pop = pop_of(F, *made(F, cls, clip, p, gains[clip], keep, pushed=(pq, h)), m0['side'])
            first = pop if first is None else first
            if pop <= limit or n >= tries: break
            split = p['segs'][0][3] == 'blend' and not p['over'].get('direct')
            ant = p['segs'][0][0] + (p['segs'][1][0] if split else 0)
            o = dict(p['over'], amin=ant + 1)
            if split: o['nb'] = p['segs'][0][0] + 1
            replan(p, o); n += 1
        p['pop'] = (m0['pop'], first, pop)
        if n:
            log('  guard %s: pop %.1f > %.1f, anticipation +%d -> pop %.1f, first blow %.2f s%s' % (
                clip[3:], first, limit, n, pop, p['hits'][0], '' if pop <= limit else ' (STILL OVER)'))
    return plans


def apply(cls, dry=False, log=print):
    plans = make_plans(cls, log)
    names = bank_names(cls)
    keep = HANDS.get(cls, 'R') if cls in HELD else ''
    sides = HANDS.get(cls, 'R')
    # the push, checked on every bank's body: the gain each take can bear on all of them
    gains = {clip: p['gain'] for clip, p in plans.items()}
    for name in names:
        F = figure(name, cls)
        if any(F.bank[0]['clips'][c].get('punched') for c in plans):
            log('  %s: already punched, skipped' % name); continue
        for clip, p in plans.items():
            if gains[clip] <= 0: continue
            q, h = source(F, cls, clip)[:2]
            base = clearance(F, q, h, sides)
            g = gains[clip]
            while g > 0:
                qp = push(F, q, h, p['A'], p['kind'], g, keep)
                after = clearance(F, qp, h, sides)
                if np.all(after.min(0) >= np.minimum(base.min(0), 0.12) - 0.015): break
                g = round(g * 0.5, 2) if g >= 0.4 else 0
            if g < gains[clip]: log('  %s %s: push %.2f -> %.2f (clearance)' % (name, clip[3:], gains[clip], g))
            gains[clip] = g
    # no jerk out of the stance: checked on the class's own body with the gains it got
    guard(cls, plans, gains, log)
    # then each bank made over with the class's own gains and timelines
    for name in names:
        F = figure(name, cls, gear=any(p['kick'] for p in plans.values()))     # (a kick aims along the gun)
        meta = F.bank[0]
        if any(meta['clips'][c].get('punched') for c in plans): continue
        raw = bank_data(F.bank); data = dict(raw)
        for clip, p in plans.items():
            data[clip] = made(F, cls, clip, p, gains[clip], keep, raw)
            c = meta['clips'][clip]
            c['hits'] = p['hits']
            if len(p['ease'] or []) == 3:
                e = p['ease']; end = round((len(p['s']) - 1) / FPS, 3)
                c['ease'] = [round(new_time(p['s'], t), 3) for t in e]
                c['ease'][2] = end if e[2] >= p['dur'] - 1e-3 else min(c['ease'][2], end)
            c['punched'] = 1
        basic = BASIC[cls]
        if 'MX_attack' in meta['clips'] and 'MX_%s_1' % basic in plans:
            meta['clips']['MX_attack'].update({k: meta['clips']['MX_%s_1' % basic][k] for k in ('hits', 'ease', 'sides')})
            meta['clips']['MX_attack']['punched'] = 1
            data['MX_attack'] = data['MX_%s_1' % basic]
        if not dry: write_bank(name, meta, data)
        log('  %s: %s' % (name, 'checked (dry)' if dry else 'written'))
    return plans, gains


def main(argv):
    cmd = argv[0]
    if cmd == 'plan':
        # (with the guard, at the gains asked for: apply's clearance check may lower them)
        for cls in (CLASSES if argv[1] == 'all' else argv[1].split(',')):
            print('==', cls)
            plans = make_plans(cls)
            guard(cls, plans, {c: p['gain'] for c, p in plans.items()})
            for c, p in plans.items():
                if p['over']: print(describe(c, p, p['nmax']))
    elif cmd == 'apply':
        dry = '--dry' in argv
        for cls in (CLASSES if argv[1] == 'all' else argv[1].split(',')):
            print('==', cls); apply(cls, dry)
    elif cmd == 'restore':
        src = argv[2] if len(argv) > 2 else ORIG
        for cls in (CLASSES if argv[1] == 'all' else argv[1].split(',')):
            for name in bank_names(cls):
                for ext in ('.json', '.bin'): shutil.copy(os.path.join(src, name + ext), os.path.join(MX, name + ext))
                print('restored', name)


if __name__ == '__main__':
    main(sys.argv[1:])
