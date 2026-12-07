"""The figures' takes as the game plays them, inside Blender: a figure's .glb and its clip bank (assets/models/clips/mx)
loaded, each take keyed on the body, measured, filmed in strips from the game's own camera angle, and (punch.py) made
over and written back to the bank.

Runs in Blender, or headless as a Python module (`pip install bpy`; on a machine with no GPU, Vulkan on the CPU:
VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json):

    python tools/blender/takes.py sheet paladin_m [out_dir] [clips]   every blow (the basic tiers and the skills), a strip each
    python tools/blender/takes.py sheet hero_paladin_m1:hero_wizard out   a bm hero body playing another bank (body:bank)
    python tools/blender/takes.py measure paladin_m                 their numbers, as JSON
    python tools/blender/takes.py measure-all                       every class body's (the 34 `<class>_<g>` figures)

How a bank's key reaches a bone. A bank keeps each bone's turn as Blender keys it, against the bone's rest (four Int16s
over 32767), and the hips' place the same way; the game puts the turn on the bone's rest from the .glb
(gfx/clipbank.js mxClips). Imported here with the importer's defaults, the .glb's bones stand in that same rest, so a
key goes straight onto the pose bone: rotation_quaternion = key, the hips' location = their place. bm's hero bodies
(assets/models/heroes) are the same, by bm's bone names (pelvis, spine_03, hand_r...): `J` names a joint either way.

What the hands hold is drawn as a stick in the fist the bank names (its `grip`: where, the axis the fingers wrap, the
knuckles; gfx/gear.js inFist), the length of the class's weapon, while the take's grip ease has that hand over
(the lancer's lance and shield are the manifest's own props, hung as the game hangs them).

The measures, per take (frames at the bank's 24 a second). The striking point is the weapon's tip (the hand, with
nothing in it), on the side that moves faster after the blend in from the stance (its first 4 frames, `pop`):
    dur         seconds
    hits        the blows, in seconds (the battle waits for the first before the damage shows)
    reach       how far the striking hand gets from the chest at its farthest, in metres
    peak        the tip's top speed about the first blow (8 frames before it to 2 after), m/s
    sync        frames from the first blow to that top speed (a blow lands at, or just after, its fastest)
    pop         the tip's top speed in the blend from the stance (a jerk at the start, if high)
    windup      how far the tip goes from where it stood, before the strike, against the strike's direction, in metres
    top         the frame the strike starts from (the wind-up's peak: the last still moment before the blow)
    strike      frames from `top` to the blow (short is fast)
    arc         the chest's largest turn from the stance it starts on, degrees (how big the take reads)
    settle      the largest turn of any bone at the take's end against its first frame (0: it ends where it began)
    floor       the lowest foot under the floor, cm (under 0: through it)
    body        the nearest the striking hand comes to the trunk's middle line, cm (small: through the body)
"""
import bpy, json, math, os, re, sys
import numpy as np
from mathutils import Vector, Quaternion, Matrix

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MX = os.environ.get('TAKES_MX') or os.path.join(REPO, 'assets', 'models', 'clips', 'mx')
CLASSES = ['paladin', 'ranger', 'wizard', 'necromancer', 'barbarian', 'dragoon', 'totem_master', 'death_knight', 'arcane_sorcerer',
           'carrion_witch', 'bard', 'slime_lord', 'boomerang_knight', 'lancer', 'dragon_knight', 'gunner', 'ninja']
BASIC = {'paladin': 'swing', 'ranger': 'shoot', 'wizard': 'bolt', 'necromancer': 'bolt', 'barbarian': 'swing', 'dragoon': 'thrust',
         'totem_master': 'bolt', 'death_knight': 'swing', 'arcane_sorcerer': 'bolt', 'carrion_witch': 'bolt', 'bard': 'strum',
         'slime_lord': 'swing', 'boomerang_knight': 'throw', 'lancer': 'thrust', 'dragon_knight': 'swing', 'gunner': 'shoot', 'ninja': 'slash'}
# what each class holds, by hand, and how long it is (metres); 'K' lies along the knuckles (a pistol's barrel)
GEAR = {'paladin': [('R', 0.75)], 'ranger': [('L', 1.3)], 'wizard': [('R', 1.55)], 'necromancer': [('R', 0.45)],
        'barbarian': [('R', 0.8)], 'dragoon': [('R', 1.9)], 'totem_master': [('R', 1.55)], 'death_knight': [('R', 1.05)],
        'arcane_sorcerer': [('R', 0.45)], 'carrion_witch': [('R', 1.55)], 'bard': [], 'slime_lord': [('R', 0.8)],
        'boomerang_knight': [('R', 0.45)], 'lancer': [], 'dragon_knight': [('R', 0.95)], 'gunner': [('R', 0.3, 'K')],
        'ninja': [('R', 0.32), ('L', 0.32)]}
FPS = 24
# the game's camera: its offset from what it looks at, three.js (x, y up, z) -> Blender (x, -z, y up)
CAM = Vector((20, -20, 16.5))
# a joint by its Mixamo name, or bm's hero rig's
J = {'Hips': 'pelvis', 'Spine': 'spine_01', 'Spine1': 'spine_02', 'Spine2': 'spine_03', 'Neck': 'neck_01', 'Head': 'Head',
     'RightShoulder': 'clavicle_r', 'RightArm': 'upperarm_r', 'RightForeArm': 'lowerarm_r', 'RightHand': 'hand_r',
     'LeftShoulder': 'clavicle_l', 'LeftArm': 'upperarm_l', 'LeftForeArm': 'lowerarm_l', 'LeftHand': 'hand_l',
     'RightUpLeg': 'thigh_r', 'RightLeg': 'calf_r', 'RightFoot': 'foot_r', 'RightToeBase': 'ball_r',
     'LeftUpLeg': 'thigh_l', 'LeftLeg': 'calf_l', 'LeftFoot': 'foot_l', 'LeftToeBase': 'ball_l'}
UPPER = ('Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'RightShoulder', 'RightArm', 'RightForeArm', 'LeftShoulder', 'LeftArm', 'LeftForeArm')


def manifest():
    return json.load(open(os.path.join(REPO, 'assets', 'models', 'manifest.json')))


def class_skills():
    """{class: [its eight skill ids]}, read from src/data/classes.js."""
    src = open(os.path.join(REPO, 'src', 'data', 'classes.js'), encoding='utf8').read()
    out, cur = {}, None
    for line in src.split('\n'):
        m = re.match(r'^  (\w+): \{', line)
        if m: cur = m.group(1); out.setdefault(cur, []); continue
        if cur: out[cur] += re.findall(r"\bS\('(\w+)'", line)
    return {c: v for c, v in out.items() if c in CLASSES}


def bank_class(meta):
    have = {c[6:] for c in meta['clips'] if c.startswith('MX_sk_')}
    for c, sks in class_skills().items():
        if sks and set(sks) <= have: return c
    return None


# ---- the bank ----
def read_bank(name):
    meta = json.load(open(os.path.join(MX, name + '.json')))
    raw = open(os.path.join(MX, name + '.bin'), 'rb').read()
    rot = np.frombuffer(raw, np.int16, count=meta['rotBytes'] // 2).astype(np.float64) / 32767
    loc = np.frombuffer(raw, np.float32, offset=meta['rotBytes']).astype(np.float64)
    return meta, rot, loc


def take(bank, clip):
    """(quaternions [bone][frame] as w, x, y, z, unit, one hemisphere; hips [frame] xyz) of one clip."""
    meta, rot, loc = bank
    c = meta['clips'][clip]; n = c['frames']; B = len(meta['bones'])
    q = rot[c['rot'] * 4:(c['rot'] + B * n) * 4].reshape(B, n, 4)[..., [3, 0, 1, 2]].copy()
    q /= np.linalg.norm(q, axis=-1, keepdims=True) + 1e-12
    for j in range(B):
        for i in range(1, n):
            if np.dot(q[j, i], q[j, i - 1]) < 0: q[j, i] *= -1
    h = loc[c['loc'] * 3:(c['loc'] + n) * 3].reshape(n, 3).copy()
    return q, h


def grip_w(c, t):
    """How far over to the fist the hands are at t seconds (gfx/clipbank.js mxClips' GripW), and which hands."""
    e = c.get('ease') or []
    if len(e) != 3: return 0.0
    a, h, z = e
    sm = lambda x: 0.0 if x <= 0 else 1.0 if x >= 1 else x * x * (3 - 2 * x)
    return sm(t / a if a > 0 else 1) * (1 - sm((t - h) / (z - h) if z > h else (1 if t > h else 0)))


# ---- the figure ----
class Figure:
    def __init__(self, key, bank=None):
        man = manifest(); d = man[key]
        self.key, self.d = key, d
        self.bank_name = bank or d.get('mx') or key
        self.bank = read_bank(self.bank_name)
        self.cls = bank_class(self.bank[0])
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=os.path.join(REPO, 'assets', 'models', d['file']))
        self.arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
        # the body: the meshes the armature moves (a file may carry a stray helper, an icosphere at the origin)
        self.meshes = [o for o in bpy.data.objects if o.type == 'MESH' and any(m.type == 'ARMATURE' for m in o.modifiers)]
        for o in list(bpy.data.objects):
            if o is not self.arm and o not in self.meshes: bpy.data.objects.remove(o, do_unlink=True)
        ad = self.arm.animation_data
        if ad:
            ad.action = None
            for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
        self.bones = [self.arm.pose.bones.get(b) for b in self.bank[0]['bones']]
        for pb in self.arm.pose.bones: pb.rotation_mode = 'QUATERNION'
        self.hips = self.arm.pose.bones.get(self.bank[0]['hips'])
        short = {pb.name.split(':')[-1]: pb for pb in self.arm.pose.bones}
        self.pb = {k: short.get(k) or short.get(v) for k, v in J.items()}
        # the figure stood up as the game stands it: its height in tiles
        bpy.context.view_layer.update()
        self.pose(None)
        lo, hi = self.bounds()
        self.scale = (d.get('height') or 1.6) / max(1e-6, hi.z - lo.z)
        self.arm.scale = self.arm.scale * self.scale
        bpy.context.view_layer.update()
        lo, hi = self.bounds()                            # (then stood on the floor, its middle over the origin)
        self.arm.location -= Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        bpy.context.view_layer.update()
        self.ground = 0.0
        self.clips = list(self.bank[0]['clips'])
        self.sticks = []; self.props = []
        self._clip = None

    def bounds(self):
        lo = Vector((1e9,) * 3); hi = Vector((-1e9,) * 3)
        dg = bpy.context.evaluated_depsgraph_get()
        for m in self.meshes:
            ev = m.evaluated_get(dg); me = ev.to_mesh()
            co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co)
            co = co.reshape(-1, 3) @ np.array(m.matrix_world.to_3x3()).T + np.array(m.matrix_world.translation)
            lo = Vector(np.minimum(np.array(lo), co.min(0))); hi = Vector(np.maximum(np.array(hi), co.max(0)))
            ev.to_mesh_clear()
        return lo, hi

    def pose(self, clip, i=0, data=None):
        if clip is None:
            for pb in self.arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
            bpy.context.view_layer.update(); return
        q, h = data or take(self.bank, clip)
        i = min(i, q.shape[1] - 1)
        for j, pb in enumerate(self.bones):
            if pb: pb.rotation_quaternion = q[j, i]
        if self.hips: self.hips.location = h[i]
        bpy.context.view_layer.update()
        self._clip = (clip, i)
        if self.sticks or self.props: self.place_gear(clip, i)

    def joint(self, end):
        """A joint's place in the world, by its Mixamo name (J maps bm's)."""
        pb = self.pb.get(end) or next((p for p in self.arm.pose.bones if p.name.endswith(end)), None)
        return self.arm.matrix_world @ pb.head if pb else None

    def tip(self, end):
        pb = self.pb.get(end) or next((p for p in self.arm.pose.bones if p.name.endswith(end)), None)
        return self.arm.matrix_world @ pb.tail if pb else None

    # ---- what the hands hold ----
    def fist(self, side):
        """The fist's middle and the weapon's long axis in the world, for 'R' or 'L' (the bank's grip)."""
        g = (self.bank[0].get('grip') or {}).get(side)
        pb = self.pb['RightHand' if side == 'R' else 'LeftHand']
        if not g or not pb: return None, None, None
        M = self.arm.matrix_world @ pb.matrix
        at = M @ Vector(g[0:3]); A = (M.to_3x3() @ Vector(g[3:6])).normalized(); K = (M.to_3x3() @ Vector(g[6:9])).normalized()
        return at, A, K

    def gear(self):
        """Sticks for the class's weapons in the bank's fists; the manifest's own props (the lancer's) as the game hangs them."""
        for side, L, *how in GEAR.get(self.cls, []):
            me = bpy.data.meshes.new('stick')
            import bmesh
            bm = bmesh.new()
            bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.025, radius2=0.04, depth=L)
            bmesh.ops.translate(bm, verts=bm.verts, vec=(0, 0, L / 2))
            bm.to_mesh(me); bm.free()
            o = bpy.data.objects.new('stick_' + side, me); bpy.context.scene.collection.objects.link(o)
            mt = bpy.data.materials.new('stick'); mt.diffuse_color = (1.0, 0.55, 0.1, 1); me.materials.append(mt)
            self.sticks.append((o, side, L, bool(how and how[0] == 'K')))
        for p in self.d.get('props') or []:
            before = set(bpy.data.objects)
            bpy.ops.import_scene.gltf(filepath=os.path.join(REPO, 'assets', 'models', p['file']))
            new = [o for o in bpy.data.objects if o not in before]
            root = bpy.data.objects.new('prop', None); bpy.context.scene.collection.objects.link(root)
            for o in new:
                if o.parent is None: o.parent = root
            pb = next(b for b in self.arm.pose.bones if b.name.endswith(p['bone']))
            x, y, z, w = p['rot']
            C = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))       # three's axes to Blender's (glTF import)
            local = Matrix.Translation(p['at']) @ Quaternion((w, x, y, z)).to_matrix().to_4x4() @ Matrix.Scale(p.get('scale', 1), 4) @ C.inverted()
            self.props.append((root, pb, local))
        if self.sticks or self.props: bpy.context.view_layer.update()

    def place_gear(self, clip, i):
        c = self.bank[0]['clips'][clip]; w = grip_w(c, i / FPS); sides = c.get('sides') or 'RL'
        for o, side, L, knuck in self.sticks:
            at, A, K = self.fist(side)
            on = at is not None and side in sides and sides != '-' and w > 0.5
            o.hide_render = not on
            if not on: continue
            ax = K if knuck else A
            o.matrix_world = Matrix.Translation(at) @ ax.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        for root, pb, local in self.props:
            root.matrix_world = self.arm.matrix_world @ pb.matrix @ local
        bpy.context.view_layer.update()

    def tip_of(self, side):
        """The striking point: the weapon's end in that hand, or the hand."""
        for o, s, L, knuck in self.sticks:
            if s == side:
                at, A, K = self.fist(side)
                if at is not None: return at + (K if knuck else A) * L
        return self.joint('RightHand' if side == 'R' else 'LeftHand')


def _ang(a, b):
    d = abs(float(np.dot(a, b)))
    return math.degrees(2 * math.acos(min(1.0, d)))


def _seg_dist(p, a, b):
    ab = b - a; t = np.clip(np.dot(p - a, ab) / (np.dot(ab, ab) + 1e-12), 0, 1)
    return float(np.linalg.norm(p - (a + ab * t)))


def track(F, clip, data=None):
    """Per frame: both hands, both tips, the chest, the trunk line, the head, the lowest foot; and the chest's turn."""
    q, h = data or take(F.bank, clip)
    n = q.shape[1]
    T = {k: [] for k in ('R', 'L', 'tR', 'tL', 'chest', 'hips', 'neck', 'head', 'foot', 'chestq')}
    for i in range(n):
        F.pose(clip, i, (q, h))
        T['R'].append(np.array(F.joint('RightHand'))); T['L'].append(np.array(F.joint('LeftHand')))
        T['tR'].append(np.array(F.tip_of('R'))); T['tL'].append(np.array(F.tip_of('L')))
        T['chest'].append(np.array(F.joint('Spine2'))); T['hips'].append(np.array(F.joint('Hips')))
        T['neck'].append(np.array(F.joint('Neck'))); T['head'].append(np.array(F.joint('Head')))
        T['foot'].append(min(F.joint(e).z for e in ('LeftToeBase', 'RightToeBase', 'LeftFoot', 'RightFoot')))
        pb = F.pb['Spine2']; T['chestq'].append(np.array((F.arm.matrix_world @ pb.matrix).to_quaternion()))
    return {k: np.array(v) for k, v in T.items()}


def measure(F, clip, data=None, T=None, side=None):
    """(side: the striking hand, 'R' or 'L', to compare a take made over with itself as baked; else the faster)"""
    q, h = data or take(F.bank, clip)
    c = F.bank[0]['clips'][clip]; n = q.shape[1]
    T = T or track(F, clip, (q, h))
    vel = lambda P: np.r_[0.0, np.linalg.norm(np.diff(P, axis=0), axis=1) * FPS]
    vr, vl = vel(T['tR']), vel(T['tL'])
    hits = c.get('hits') or []
    hf = min(n - 1, int(round(hits[0] * FPS))) if hits else int(np.argmax(np.maximum(vr, vl)[4:]) + 4)
    win = slice(max(1, hf - 8), min(n, hf + 3))
    side = side or ('R' if vr[win].max() >= vl[win].max() else 'L')
    P, v = (T['tR'], vr) if side == 'R' else (T['tL'], vl)
    hand = T['R'] if side == 'R' else T['L']
    pk = int(np.argmax(v[win]) + win.start)
    # the strike's start: back from the blow, the last frame the tip is near still (under a third of the blow's speed)
    top = pk
    while top > 3 and v[top] > 0.33 * max(1e-6, v[pk]): top -= 1
    top = min(top, hf - 1) if hf > 3 else hf
    # the wind-up: how far the tip went from where it stood, up to the strike's start, against the strike's direction
    # (a swing's lift, a sweep's draw across, a thrust's pull back alike)
    u = P[hf] - P[max(0, min(top, hf - 1))]
    u = u / (np.linalg.norm(u) + 1e-9)
    windup = float(max(0.0, -((P[:max(1, top) + 1] - P[0]) @ u).min()))
    reach = float(np.linalg.norm(hand - T['chest'], axis=1).max())
    arc = max(_ang(T['chestq'][i], T['chestq'][0]) for i in range(n))
    settle = max(_ang(q[j, -1], q[j, 0]) for j in range(q.shape[0]))
    body = min(_seg_dist(hand[i], T['hips'][i], T['neck'][i]) for i in range(n))
    F.pose(None)
    return {'clip': clip, 'dur': round(c['dur'], 3), 'hits': hits, 'side': side, 'reach': round(reach, 2),
            'peak': round(float(v[pk]), 2), 'sync': pk - hf, 'pop': round(float(max(v[1:4].max(), 0)), 1), 'windup': round(windup, 3),
            'top': top, 'strike': hf - top, 'arc': round(arc), 'settle': round(settle), 'floor': round(float(T['foot'].min()) * 100, 1),
            'body': round(body * 100)}


BLOWS = lambda F: [c for c in F.clips if c.startswith('MX_sk_') or any(c.startswith('MX_%s_' % b) for b in ('swing', 'thrust', 'shoot', 'bolt', 'strum', 'throw', 'slash'))]


# ---- filming ----
def stage(F, size=200, ortho=2.5):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_WORKBENCH'
    sh = sc.display.shading
    sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_shadows = True; sh.show_cavity = True; sh.cavity_type = 'WORLD'
    sc.display.shadow_shift = 0.1
    sc.render.resolution_x = size; sc.render.resolution_y = int(size * 1.25)
    sc.render.film_transparent = False
    sc.world = sc.world or bpy.data.worlds.new('w')
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in sc.collection.objects: sc.collection.objects.link(cam)
    sc.camera = cam
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = ortho
    floor = bpy.data.objects.get('floor')
    if not floor:
        me = bpy.data.meshes.new('floor'); s = 3
        me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
        floor = bpy.data.objects.new('floor', me); sc.collection.objects.link(floor)
        mt = bpy.data.materials.new('floor'); mt.diffuse_color = (0.22, 0.2, 0.18, 1); me.materials.append(mt)
    if not F.sticks and not F.props: F.gear()
    return cam


def aim_camera(F, cam, view):
    # the figure faces -Y (glTF +Z); the camera from the game's angle sees its front three-quarter, or its back one
    F.arm.rotation_euler = (0, 0, 0 if view == 'front' else math.pi)
    look = Vector((0, 0, 0.8))
    cam.location = look + CAM.normalized() * 12
    cam.rotation_euler = (look - cam.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.view_layer.update()


def film(F, clips, out, frames=9, size=150, view='front', datas=None, label=''):
    """A sheet: a row a take, `frames` stills along it (the first blow's own frame among them, ringed red), the striking
    tip's path over the whole take drawn faint on each still, its place then as a dot."""
    from PIL import Image, ImageDraw
    from bpy_extras.object_utils import world_to_camera_view
    cam = stage(F, size)
    aim_camera(F, cam, view)
    sc = bpy.context.scene
    W, H = size, int(size * 1.25)
    sheet = Image.new('RGB', (W * frames + 190, H * len(clips) + (16 if label else 0)), (24, 22, 20))
    dr = ImageDraw.Draw(sheet)
    if label: dr.text((6, 2), label, fill=(255, 230, 160))
    oy = 16 if label else 0
    path = os.path.join(out, '_f_%d.png' % os.getpid())
    rows = []
    for r, clip in enumerate(clips):
        data = (datas or {}).get(clip) or take(F.bank, clip); n = data[0].shape[1]
        c = F.bank[0]['clips'][clip]; hf = int(round(c['hits'][0] * FPS)) if c.get('hits') else -1
        T = track(F, clip, data)
        m = measure(F, clip, data, T); rows.append(m)
        P = T['tR'] if m['side'] == 'R' else T['tL']
        px = [world_to_camera_view(sc, cam, Vector(p)) for p in P]     # (tracked with the figure turned for this view)
        px = [(k.x * W, (1 - k.y) * H) for k in px]
        picks = sorted(set([int(round(k * (n - 1) / (frames - 1))) for k in range(frames)]))
        for want in ([hf] if hf >= 0 else []) + ([m['top']] if m['top'] >= 0 else []):
            if want not in picks:
                k = min(range(len(picks)), key=lambda k: abs(picks[k] - want) if picks[k] not in (hf, m['top'], 0, n - 1) else 99)
                picks[k] = want
        picks = sorted(set(picks))[:frames]
        for k, i in enumerate(picks):
            F.pose(clip, i, data)
            sc.render.filepath = path
            bpy.ops.render.render(write_still=True)
            im = Image.open(path).convert('RGB')
            d2 = ImageDraw.Draw(im)
            d2.line(px, fill=(120, 170, 255), width=1)
            x, y = px[i]; d2.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 80, 60))
            sheet.paste(im, (190 + k * W, oy + r * H))
            if i == hf: dr.rectangle([190 + k * W, oy + r * H, 190 + (k + 1) * W - 1, oy + (r + 1) * H - 1], outline=(230, 40, 40), width=3)
            elif i == m['top']: dr.rectangle([190 + k * W, oy + r * H, 190 + (k + 1) * W - 1, oy + (r + 1) * H - 1], outline=(60, 160, 230), width=2)
            dr.text((190 + k * W + 4, oy + r * H + 4), '%d %.2fs' % (i, i / FPS), fill=(200, 200, 200))
        y0 = oy + r * H
        dr.text((6, y0 + 8), clip.replace('MX_', ''), fill=(240, 220, 180))
        dr.text((6, y0 + 26), 'dur %.2f  hits %s' % (m['dur'], ','.join('%.2f' % x for x in m['hits'])), fill=(190, 190, 190))
        dr.text((6, y0 + 42), 'reach %.2f peak %.1f pop %.1f' % (m['reach'], m['peak'], m['pop']), fill=(190, 190, 190))
        dr.text((6, y0 + 58), 'sync %+d top %d strike %d' % (m['sync'], m['top'], m['strike']), fill=(190, 190, 190))
        dr.text((6, y0 + 74), 'windup %.2f arc %d' % (m['windup'], m['arc']), fill=(190, 190, 190))
        dr.text((6, y0 + 90), 'floor %.0f body %d settle %d' % (m['floor'], m['body'], m['settle']), fill=(190, 190, 190))
    F.pose(None)
    if os.path.exists(path): os.remove(path)
    return sheet, rows


def figure_for(spec):
    """'paladin_m', or 'body:bank' (a bm hero body playing a class's hero bank)."""
    body, _, bank = spec.partition(':')
    return Figure(body, bank or None)


def main(argv):
    cmd = argv[0] if argv else 'measure'
    if cmd == 'sheet':
        key = argv[1]; out = argv[2] if len(argv) > 2 else os.path.join(REPO, 'tools', 'build', 'shots', 'takes')
        os.makedirs(out, exist_ok=True)
        F = figure_for(key)
        only = argv[3].split(',') if len(argv) > 3 and argv[3] else None
        views = argv[4].split(',') if len(argv) > 4 else ['front', 'back']
        clips = [c for c in BLOWS(F) if not only or any(c == 'MX_' + o or c.endswith(o) for o in only)]
        for view in views:
            im, _ = film(F, clips, out, view=view, label='%s  %s  %s' % (key, F.bank_name, view))
            im.save(os.path.join(out, '%s_%s.png' % (key.replace(':', '+'), view)))
        print('sheet', key, len(clips))
    elif cmd in ('measure', 'measure-all'):
        keys = [argv[1]] if cmd == 'measure' else ['%s_%s' % (c, g) for c in CLASSES for g in 'mf']
        res = {}
        for key in keys:
            F = figure_for(key); F.gear()
            res[key] = [measure(F, c) for c in BLOWS(F)]
        print(json.dumps(res))


if __name__ == '__main__':
    main(sys.argv[1:])
