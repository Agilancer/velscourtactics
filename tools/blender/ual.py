"""More motion for moves.py, and figures baked straight from the game's own files.

Run after retarget.py, mixamo.py and moves.py, in the same namespace:

    exec(open(r"<repo>/tools/blender/ual.py").read())
    load_ual(); composites()                      # UAL1 and UAL2 as sources: MX:ual:<clip>, and the stitched ones
    T, states = bake_glb("flint", "gunner")       # assets/models/flint.glb as the game loads it: its two stances (at
    drop(T)                                       # ease, ready) and moves.py's takes, to assets/models/clips/mx/flint.*
    bake_all([("flint", "gunner"), ...], log)     # many, one a tick on Blender's timer

The Universal Animation Library 1 and 2 (Quaternius, CC0; F:\\!  BELLMOURN\\Universal Animation Library*) carry what the
Mixamo downloads lack: real idles, a pistol held, aimed, fired and reloaded, a spell held up and loosed, a sword's guard.
Their rig is the one bm's heroes share (pelvis, spine_01, hand_r...): its bones take Mixamo's names (mixamo.py's UE) and each
clip gets an armature of its own, MX:ual:<clip>, so everything in mixamo.py takes it as it takes a Mixamo clip.

glb_target: a bank's turns are each bone's against its rest, and the game puts them on the rest in the figure's .glb. The
banks were baked on the figures in the work .blend, whose rest is the .glb's only as long as nobody refits one without
exporting it again. Baked on the .glb itself, a bank can't drift from the file it plays on.

The idle. The figures stood in the motion library's Idle_02 with both arms pinned at a set angle from the body on every
frame (retarget.py build: the arms clear of pauldrons and hips), which read as a mannequin breathing. set_idle takes a whole
idle loop from a source instead, the arms only pushed out where they would go into the body (arm_room), its last frames run
into its first so it loops, and makes it the idle every take starts from and ends on (B0): the game restarts the idle from
its first frame after a take, so nothing jumps.
"""
import bpy, os, math
from mathutils import Vector, Quaternion, Matrix

UAL_FILES = [r"F:/!  BELLMOURN/Universal Animation Library[Standard]/Unreal-Godot/UAL1_Standard.glb",
             r"F:/!  BELLMOURN/Universal Animation Library 2[Standard]/Unreal-Godot/UAL2_Standard.glb"]

_spf_mx = globals().get('_spf_mx') or spf          # (mixamo.py's, kept once however often this runs)


def spf(clip):
    """Real seconds per Blender frame: UAL's glTF clips come in at the scene's rate."""
    if clip.startswith('ual:'): return sc.render.fps_base / sc.render.fps
    return _spf_mx(clip)


def load_ual(files=UAL_FILES):
    """Each UAL clip as an armature MX:ual:<clip> holding its action MX:ual:<clip> (the armature data shared)."""
    col = bpy.data.collections.get('MX') or bpy.data.collections.new('MX')
    if col.name not in sc.collection.children: sc.collection.children.link(col)
    for path in files:
        before = set(bpy.data.objects); acts = set(bpy.data.actions)
        bpy.ops.import_scene.gltf(filepath=path)
        new = [o for o in bpy.data.objects if o not in before]; na = [a for a in bpy.data.actions if a not in acts]
        arm = next(o for o in new if o.type == 'ARMATURE')
        for o in new:
            if o is not arm: bpy.data.objects.remove(o, do_unlink=True)
        for b in arm.data.bones:                       # (the actions on its NLA strips are renamed with the bones)
            if b.name in UE: b.name = 'mixamorig:' + UE[b.name]
        ad = arm.animation_data
        for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
        ad.action = None
        for a in na:
            name = 'MX:ual:' + a.name
            if bpy.data.objects.get(name): bpy.data.actions.remove(a); continue
            o = arm.copy(); o.name = name; o.animation_data_clear(); col.objects.link(o)
            o.hide_viewport = True; o.hide_render = True
            a.name = name; a.use_fake_user = True
        bpy.data.objects.remove(arm, do_unlink=True)
    print('ual', len([o for o in bpy.data.objects if o.name.startswith('MX:ual:')]), 'clips')


def glb_target(key, glb=None):
    """The figure in assets/models/<key>.glb as a Target for takes: its bones and rest exactly as the game has them, its
    own clips kept as G:<key>:<clip> (to compare against)."""
    glb = glb or os.path.join(REPO, 'assets', 'models', key + '.glb')
    name = 'G:' + key
    old = bpy.data.objects.get(name)
    if old:
        for c in list(old.children): bpy.data.objects.remove(c, do_unlink=True)
        bpy.data.objects.remove(old, do_unlink=True)
    for a in [a for a in bpy.data.actions if a.name.startswith(name + ':')]: bpy.data.actions.remove(a)
    before = set(bpy.data.objects); acts = set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=glb)
    new = [o for o in bpy.data.objects if o not in before]
    arm = next(o for o in new if o.type == 'ARMATURE')
    meshes = [o for o in new if o.type == 'MESH']
    for o in new:
        if o is not arm and o.type not in ('MESH',): bpy.data.objects.remove(o, do_unlink=True)
    for a in [a for a in bpy.data.actions if a not in acts]:
        a.name = name + ':' + a.name; a.use_fake_user = True
    ad = arm.animation_data or arm.animation_data_create()
    for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    ad.action = None
    if arm.data.bones[MXH].parent:                        # a turn against its own rest is the same either way (hero_target)
        bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
        arm.data.edit_bones[MXH].parent = None
        bpy.ops.object.mode_set(mode='OBJECT')
    arm.name = name
    T = Target.__new__(Target); T.key = name; T.arm = arm; T.meshes = meshes
    T.mesh = max(meshes, key=lambda o: len(o.data.vertices))
    T.order = []

    def walk(b):
        if b.name.startswith('Cloth_'): return
        T.order.append(b.name)
        for c in b.children: walk(c)
    walk(arm.data.bones[MXH])
    T.B = list(T.order)
    g = lambda *ks: [n for n in T.B if any(k in n for k in ks)]
    T.UP = g('Spine', 'Neck', 'Head', 'head', 'Shoulder', 'Arm', 'Hand')
    T.RARM = [n for n in g('Shoulder', 'Arm', 'Hand') if 'Right' in n]
    T.LARM = [n for n in g('Shoulder', 'Arm', 'Hand') if 'Left' in n]
    T.ARMS = T.RARM + T.LARM
    T.HEAD = g('Neck', 'Head', 'head'); T.SPINE = g('Spine'); T.LEGS = g('UpLeg', 'Leg', 'Foot', 'Toe')
    bl = arm.data.bones
    T.restq = {n: (bl[n].matrix_local if not bl[n].parent else bl[n].parent.matrix_local.inverted() @ bl[n].matrix_local).to_quaternion() for n in T.order}
    T.resth = bl[MXH].matrix_local.copy()
    T.body()
    T.held = None
    # the manifest's own held models (the lancer's lance and shield): where each sits in its hand, as Target.hold
    # turns the hands by (retarget.py props wrote them from this, a quarter turn about x for the model's y-up)
    import json
    man = json.load(open(os.path.join(REPO, 'assets', 'models', 'manifest.json'), encoding='utf-8'))
    T.grip = {}
    for pr in man.get(key, {}).get('props', []):
        x, y, z, w = pr['rot']
        T.grip[pr['bone'].replace('Hand', '')] = {'model': pr['file'][:-4], 'pos': Vector(pr['at']),
                                                  'rot': Quaternion((w, x, y, z)) @ Quaternion((1, 0, 0), math.radians(90)).inverted()}
    rest = {n: (Quaternion(), Vector((0, 0, 0))) for n in T.order}
    T.B0 = T.I0 = rest; T.BI = lambda f=0: rest; T.home = Vector((0, 0, 0))
    return T


# How far out from the body an arm must hang, in degrees from straight down: the bulky and the round need room for
# pauldrons, plate at the hips and bellies (retarget.py build had the same lists).
BULKY = ('homunculus', 'paladin', 'barbarian', 'death_knight', 'lancer', 'dragon_knight', 'totem_master', 'zombie_brute',
         'zombie_slagback', 'zombie_stoker', 'zombie_warden', 'brakka', 'flint', 'bram', 'ingram', 'ragna', 'gunnar',
         'rodrigo', 'osric', 'prudence', 'bertram')
ROUND = ('slime_lord', 'zombie_bonesack', 'zombie_leechmother')


def arm_room(key):
    k = key.split(':')[-1]
    return 22 if k.startswith(ROUND) else 15 if k.startswith(BULKY) else 9


def spread(T, p, deg, sides=('Left', 'Right')):
    """Each upper arm turned out about the chest's forward until it hangs at least deg from straight down, seen from the
    front; the forearm and hand go with it. An arm already wider is left alone."""
    for s in sides:
        a, b = 'mixamorig:%sArm' % s, 'mixamorig:%sForeArm' % s
        if a not in T.order: continue
        U, Lf, F = T.frame(p, 'mixamorig:Spine2'); S = Lf if s == 'Left' else -Lf
        _, X = T.fk(p); d = (X[b] - X[a]).normalized()
        down = -d.dot(U)
        if down < 0.6: continue                            # raised or reaching: not hanging against the body
        out = math.degrees(math.atan2(d.dot(S), down))
        if out >= deg: continue
        ax = (-U).cross(S).normalized()
        p = T.spin(p, a, Quaternion(ax, math.radians(deg - out)))
    return p


def sample_loop(T, clip, t0, t1, mirror=False, blend=8, room=None, after=None):
    """A source stretch as one pose a frame at 24 a second, its last `blend` frames run into its first so it loops, the
    arms kept out of the body, on its tile (the hips' place pinned over the first frame's, its rise and fall kept)."""
    n = max(2, round((t1 - t0) * 24))
    room = arm_room(T.key) if room is None else room
    fr = []
    for i in range(n):
        p = T.mx_sample(clip, t0 + (t1 - t0) * i / n, mirror)
        if room: p = spread(T, p, room)
        if after: p = after(i, p)
        fr.append(p)
    # on its tile: the hips' sway kept, the loop's middle over where the hips rest (T.home), its rise and fall kept
    R = T.restQ[MXH]; Z = T.Z
    flat = lambda l: (lambda d: d - Z * d.dot(Z))(R @ (l - T.home))
    m = sum((flat(p[MXH][1]) for p in fr), Vector()) / len(fr)
    shift = R.inverted() @ m
    fr = [{**p, MXH: (p[MXH][0], p[MXH][1] - shift)} for p in fr]
    for k in range(blend):                                 # the end runs into the start
        i = n - blend + k; w = (k + 1) / (blend + 1); w = w * w * (3 - 2 * w)
        fr[i] = T.mix(fr[i], fr[0], w)
    return fr


def set_idle(T, clip, t0, t1, mirror=False, blend=8, room=None, after=None, name='MX_idle'):
    """The figure's idle from a source loop: its first frame is where every take starts and ends (B0)."""
    fr = sample_loop(T, clip, t0, t1, mirror, blend, room, after)
    T.idle_frames = fr
    T.B0 = T.I0 = fr[0]; T.home = fr[0][MXH][1].copy(); T.BI = lambda f=0: T.B0
    if not hasattr(T, 'takes'): T.takes = {}
    T.idle_take = {'keys': [(i, p) for i, p in enumerate(fr + [fr[0]])], 'hits': [], 'ease': [], 'travel': False, 'sides': ''}
    T.write(name, T.idle_take['keys'])
    return fr


def loop_take(T, name, clip, t0, t1, mirror=False, blend=8, room=None, after=None):
    """Any other looped state (wounded, guard, talk...) from a source loop, the same way as the idle."""
    fr = sample_loop(T, clip, t0, t1, mirror, blend, room, after)
    T.takes[name] = {'keys': [(i, p) for i, p in enumerate(fr + [fr[0]])], 'hits': [], 'ease': [], 'travel': False, 'sides': ''}
    T.write(name, T.takes[name]['keys'])
    return fr


# ---- composite sources: stretches of clips played one after another, taken as one clip ----
# (a gunner's four shots fanned, a spell raised, loosed and let go: UAL cuts them as separate clips)
COMPOSE = globals().get('COMPOSE') or {}
_src_pose0 = globals().get('_src_pose0') or src_pose            # (mixamo.py's, kept once however often this runs)
_src_length0 = globals().get('_src_length0') or src_length


def compose(name, parts, xf=0.1):
    """A source clip `name` made of (clip, from, to) stretches of clips on one rig, played one after another, each
    crossfaded from where the last ended over xf seconds. It gets an armature of its own (the first stretch's rig) so
    everything that takes a clip takes it."""
    COMPOSE[name] = (list(parts), xf)
    if not bpy.data.objects.get('MX:' + name):
        src = bpy.data.objects['MX:' + parts[0][0]]
        o = src.copy(); o.name = 'MX:' + name; o.animation_data_clear()
        for c in src.users_collection: c.objects.link(o)
        o.hide_viewport = True; o.hide_render = True


def src_pose(clip, t, mirror=False):
    if clip not in COMPOSE: return _src_pose0(clip, t, mirror)
    parts, xf = COMPOSE[clip]; s = 0.0
    for i, (c, a, b) in enumerate(parts):
        d = b - a
        if t <= s + d or i == len(parts) - 1:
            u = min(d, max(0.0, t - s)); p = _src_pose0(c, a + u, mirror)
            if i and u < xf:
                pc, pa, pb = parts[i - 1]; q = _src_pose0(pc, pb, mirror); w = u / xf; w = w * w * (3 - 2 * w)
                p = {n: (q[n][0].slerp(p[n][0], w), q[n][1].lerp(p[n][1], w)) for n in p if n in q}
            return p
        s += d


def src_length(clip):
    if clip in COMPOSE: return sum(b - a for _, a, b in COMPOSE[clip][0])
    return _src_length0(clip)


def composites():
    compose('ual:Spell_Cast', [('ual:Spell_Simple_Enter', 0.0, 0.53), ('ual:Spell_Simple_Shoot', 0.0, 0.5), ('ual:Spell_Simple_Exit', 0.0, 0.43)], 0.05)
    compose('ual:Pistol_Twice', [('ual:Pistol_Shoot', 0.0, 0.42), ('ual:Pistol_Shoot', 0.0, 0.63)], 0.06)
    compose('ual:Pistol_Fan', [('ual:Pistol_Shoot', 0.0, 0.3), ('ual:Pistol_Shoot', 0.0, 0.3), ('ual:Pistol_Shoot', 0.0, 0.3),
                               ('ual:Pistol_Shoot', 0.0, 0.3), ('ual:Pistol_Shoot', 0.0, 0.63)], 0.05)
    compose('ual:Pistol_Sky', [('ual:Pistol_Aim_Up', 0.0, 0.17)], 0.05)
    compose('ual:Kneel_Work', [('ual:Fixing_Kneeling', 0.0, 2.2), ('ual:Fixing_Kneeling', 4.1, 5.2)], 0.15)
    compose('ual:Fall_Rise', [('ual:LayToIdle', 0.0, 1.53)], 0.05)


# ---- the two stances: at ease out of a fight, ready in one ----
# The field idle is what a figure does with its gear put away (out of a fight the game stows it: gfx/gear.js); the
# ready stance is the fight's, gear in the hands, and every take starts and ends on its first frame (B0). The game
# places what is held in the hands at that frame (gfx/gear.js fitGear, on the ready clip), so a stance whose hands
# hang or hold low leaves a sword pointing ahead and down, a staff upright and a pistol at the foe.
# (clip, from, to, mirror)
FIELD = {'default': ('ual:Idle_Loop', 0.0, 2.5, False)}
READY = {
    'paladin': ('ual:Idle_Shield_Loop', 0.0, 2.5, False), 'lancer': ('ual:Idle_Shield_Loop', 0.0, 2.5, False),
    'dragon_knight': ('ual:Sword_Idle', 0.0, 1.67, False), 'death_knight': ('ual:Sword_Idle', 0.0, 1.67, False),
    'boomerang_knight': ('ual:Sword_Idle', 0.0, 1.67, False), 'ninja': ('ual:Sword_Idle', 0.0, 1.67, False),
    'slime_lord': ('axe:standing idle', 0.0, 2.25, False),
    'gunner': ('ual:Pistol_Idle_Loop', 0.0, 1.67, False),
    # a guard held (HOLD: a pose, kept alive by the field idle's own sway): crouched, the weapon two-handed across the
    # body (the spear, the bow low, the lute swung round to play, the axe up by the shoulder); a boxer's guard, the
    # boomerang out ahead
    'dragoon': ('hold', 'Great Sword Blocking', 0.3), 'ranger': ('hold', 'Great Sword Blocking', 0.3),
    'bard': ('hold', 'Great Sword Blocking', 0.3), 'barbarian': ('hold', 'Great Sword Blocking', 0.3),
    'boomerang_knight': ('hold', 'Fist Fight A', 2.5),
}
for _c in ('wizard', 'carrion_witch'):
    READY[_c] = ('ual:Spell_Simple_Idle_Loop', 0.0, 2.1, False)
# the other casters each a guard of their own (UAL's clips are 30 fps: their times here are the source's seconds)
READY['necromancer'] = ('ual:Idle_Torch_Loop', 0.0, 1.27, True)             # the wand held up like a torch (mirrored: the wand's hand)
READY['totem_master'] = ('hold', 'Great Sword Blocking', 0.3)               # the staff two-handed before her
READY['arcane_sorcerer'] = ('hold', 'Standing 2H Magic Attack 01', 0.3)     # both hands up before the chest
READY['ninja'] = ('hold', 'Fist Fight A', 2.5)                              # a fighter's guard, the knives up
READY['death_knight'] = ('hold', 'Great Sword Blocking', 0.3)               # the blade two-handed, held low at the foe
LOW_READY = {'gunner': ('ual:Pistol_Aim_Down', 0.05, 0.9)}   # the arms this far over to that pose: the pistol held low


def held_loop(T, clip, t, over, life=0.7, after=None):
    """A pose held as a loop (a guard: a source's single moment), kept alive by another loop's motion laid over it: each
    bone's turn from that loop's first frame, `life` of it, and its hips' rise and sway. Set on the tile where the
    loop's hips are, at the pose's own height (a crouch stays a crouch)."""
    held = T.mx_sample(clip, t)
    base = sample_loop(T, over[0], over[1], over[2], over[3] if len(over) > 3 else False, room=0)
    b0 = base[0]; R = T.restQ[MXH]; Z = T.Z
    d = R @ (held[MXH][1] - b0[MXH][1]); hl = held[MXH][1] - R.inverted() @ (d - Z * d.dot(Z))   # over the loop's hips
    fr = []
    for i, p in enumerate(base):
        q = {}
        for n, (hq, _) in held.items():
            if n not in p: continue
            dq = b0[n][0].inverted() @ p[n][0]
            q[n] = (hq @ Quaternion().slerp(dq, life), held[n][1])
        q[MXH] = (q[MXH][0], hl + (p[MXH][1] - b0[MXH][1]) * life)
        q = spread(T, q, arm_room(T.key))
        if after: q = after(i, q)
        fr.append(q)
    return fr


def stances(T, key, cls, field=None, ready=None):
    """The figure's field idle (MX_idle) and ready stance (MX_ready) as loops, and the ready's first frame made the pose
    every take starts and ends on. Returns (field frames, ready frames)."""
    fld = field or FIELD.get(key) or FIELD.get(cls) or FIELD['default']
    rdy = ready or READY.get(key) or READY.get(cls) or fld
    fi = sample_loop(T, fld[0], fld[1], fld[2], fld[3] if len(fld) > 3 else False)
    after = None
    if cls in LOW_READY:
        c, t, w = LOW_READY[cls]; low = spread(T, T.mx_sample(c, t), arm_room(T.key))
        after = lambda i, p, low=low, w=w: T.mix(p, low, w, T.ARMS)
    if cls == 'lancer' and T.grip:                    # the lance held up, the shield's face out, as in every take
        after = lambda i, p: _lancer(T, None, 0, None)(i, p)
    if rdy[0] == 'hold': rd = held_loop(T, rdy[1], rdy[2], fld, after=after)
    else: rd = sample_loop(T, rdy[0], rdy[1], rdy[2], rdy[3] if len(rdy) > 3 else False, after=after)
    loop = lambda fr: {'keys': [(i, p) for i, p in enumerate(fr + [fr[0]])], 'hits': [], 'ease': [], 'travel': False, 'sides': ''}
    T.loops = {'MX_idle': loop(fi), 'MX_ready': loop(rd)}
    T.field = fi; T.ready = rd; T.field0 = fi[0]
    T.B0 = T.I0 = rd[0]; T.home = rd[0][MXH][1].copy(); T.BI = lambda f=0: T.B0
    return fi, rd


def bake_glb(key, cls, only=None, write=False, field=None, ready=None):
    """A figure's whole bank from its own .glb: the two stances, then every take of its class (moves.py bake), each
    starting and ending on the ready stance. write: keep each take as a Blender action too (to look at)."""
    T = glb_target(key)
    if not write: T.write = lambda *a, **k: None
    stances(T, key, cls, field, ready)
    if write:
        for n, tk in T.loops.items(): Target.write(T, n, tk['keys'])
    return T, bake(T, key, cls, only=only)


def drop(T):
    """Takes a glb_target's figure out of the file again (its meshes, its own clips)."""
    for o in list(T.arm.children_recursive) + [T.arm]:
        if o.name in bpy.data.objects: bpy.data.objects.remove(o, do_unlink=True)
    for a in [a for a in bpy.data.actions if a.name.startswith(T.key + ':')]: bpy.data.actions.remove(a)


def bake_all(pairs, log=None):
    """Bakes (key, class) pairs, one a tick on Blender's timer (a call from outside may only wait so long), each
    figure dropped again once its bank is written. log: a file each line of progress goes to."""
    todo = list(pairs); out = []

    def say(m):
        out.append(m); print(m)
        if log:
            with open(log, 'a', encoding='utf-8') as f: f.write(m + '\n')

    def tick():
        if not todo:
            bpy.ops.outliner.orphans_purge(do_recursive=True); say('DONE'); return None
        k, c = todo.pop(0)
        try:
            T, states = bake_glb(k, c); drop(T); say('%s %s %d' % (k, c, len(T.takes)))
        except Exception as e:
            import traceback; say('FAIL %s %s %s' % (k, c, traceback.format_exc().replace('\n', ' | ')))
        if len(todo) % 8 == 0: bpy.ops.outliner.orphans_purge(do_recursive=True)
        return 0.05
    bpy.app.timers.register(tick, first_interval=0.1)
    return out
