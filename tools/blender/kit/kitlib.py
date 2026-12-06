# The kit's workshop: a Piece is built from parts (boxes, turned shapes, arches, rocks, ropes, cloth), each with one of
# the surfaces in mats.py, its picture laid on at that surface's own scale so the whole kit has one texel density.
# Authoring is in Blender's axes: x right, z up, and the FRONT faces -y (the game's +z, toward the camera).
# The foot of a piece is z = 0 and the middle of its footprint is the origin.
import bpy, bmesh, math, os, json, random, zlib
from mathutils import Vector, Matrix, Euler, noise
from mathutils.bvhtree import BVHTree
from mats import MATS, OUT, ROOT

KIT = os.path.join(ROOT, 'assets', 'props', 'kit')
REG = []                                        # every piece of the kit, in the order the families declare them
TAU = math.tau


def piece(key, family, tags, blocks=True, light=None, foot=None, hang=False):
    """Declares a piece: fn(p) builds it. foot: its footprint in tiles if the bounds would guess it wrong.
    hang: its origin is its top (a stalactite's root, a bridge's deck) and it reaches below: the catalogue says how far."""
    def deco(fn):
        REG.append(dict(key=key, family=family, tags=tags, blocks=blocks, light=light, foot=foot, hang=hang, fn=fn))
        return fn
    return deco


def rot(rx=0, ry=0, rz=0):
    return Euler((math.radians(rx), math.radians(ry), math.radians(rz)), 'XYZ').to_matrix().to_4x4()


def _xf(pos, r):
    m = Matrix.Translation(Vector(pos))
    if r is None: return m
    if isinstance(r, (int, float)): return m @ rot(0, 0, r)
    if isinstance(r, Matrix): return m @ r
    return m @ rot(*r)


_materials = {}


def material(name):
    if name in _materials: return _materials[name]
    spec = MATS[name]
    m = bpy.data.materials.new('kit_' + name + ('_glow' if spec.get('glow') else ''))
    m.use_nodes = True
    nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    img = bpy.data.images.load(os.path.join(OUT, name + '.jpg'))
    tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = 1.0; b.inputs['Metallic'].default_value = 0.0
    if spec.get('glow'):
        nt.links.new(tex.outputs['Color'], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = spec['glow']
    _materials[name] = m
    return m


class Piece:
    def __init__(self, key):
        self.key = key
        self.rng = random.Random(zlib.crc32(key.encode()))
        self.bm = bmesh.new()
        self.bm.loops.layers.uv.new('UVMap')
        self.mats = []

    # ---- the plumbing ----
    def _mi(self, mat):
        if mat not in self.mats: self.mats.append(mat)
        return self.mats.index(mat)

    def _commit(self, t, mat, M, uv='box', grain=None, smooth=False, sharp=40, uvscale=1.0, fit=None, double=False):
        """A finished part (bmesh t, in its own space and true size) gets its picture, then its place."""
        spec = MATS[mat]; tw, th = spec['tile'][0] * uvscale, spec['tile'][1] * uvscale
        t.normal_update()
        layer = t.loops.layers.uv.verify()
        ou, ov = self.rng.random(), self.rng.random()
        swap = spec.get('grain') == 'u'
        if uv == 'box':
            g = Vector(grain) if grain else None
            for f in t.faces:
                n = f.normal
                if fit is not None:
                    x0, z0, x1, z1 = fit
                    for l in f.loops: l[layer].uv = ((l.vert.co.x - x0) / (x1 - x0), (l.vert.co.z - z0) / (z1 - z0))
                    continue
                if g is not None and abs(g.dot(n)) < 0.9:
                    va = (g - n * g.dot(n)).normalized(); ua = va.cross(n)
                elif abs(n.z) > 0.92: ua, va = Vector((1, 0, 0)), Vector((0, 1, 0))
                else:
                    ua = Vector((0, 0, 1)).cross(n).normalized(); va = n.cross(ua)
                for l in f.loops:
                    u, v = l.vert.co.dot(ua) / tw, l.vert.co.dot(va) / th
                    if swap and g is not None: u, v = l.vert.co.dot(va) / tw, l.vert.co.dot(ua) / th
                    l[layer].uv = (u + ou, v + ov)
        mi = self._mi(mat)
        for f in t.faces: f.material_index = mi; f.smooth = smooth
        if smooth:
            lim = math.radians(sharp)
            for e in t.edges:
                if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim: e.smooth = False
        if double:
            geom = bmesh.ops.duplicate(t, geom=t.faces[:])['geom']
            back = [x for x in geom if isinstance(x, bmesh.types.BMFace)]
            bmesh.ops.reverse_faces(t, faces=back); t.normal_update()
            for v in {v for f in back for v in f.verts}: v.co += v.normal * 0.004
        bmesh.ops.transform(t, matrix=M, verts=t.verts)
        me = bpy.data.meshes.new('part'); t.to_mesh(me); t.free()
        self.bm.from_mesh(me); bpy.data.meshes.remove(me)

    def _new(self):
        t = bmesh.new(); t.loops.layers.uv.new('UVMap'); return t

    # ---- parts ----
    def box(self, mat, pos, size, bevel=None, r=None, taper=None, grain=None, uvscale=1.0, fit=None, lean=None):
        """A block standing on pos. taper: the top's (x, y) share of the base. lean: the top pushed (dx, dy).
        bevel: its edges' chamfer (None: a small one by its size, so every edge catches the light; 0: none)."""
        t = self._new(); sx, sy, sz = size
        if bevel is None: bevel = 0.0 if min(size) < 0.07 or mat in ('dark', 'water', 'mirror', 'lava') else min(0.035, min(size) * 0.18)
        bmesh.ops.create_cube(t, size=1.0)
        for v in t.verts:
            v.co = Vector((v.co.x * sx, v.co.y * sy, (v.co.z + 0.5) * sz))
            if v.co.z > sz * 0.5:
                if taper: v.co.x *= taper[0]; v.co.y *= taper[1]
                if lean: v.co.x += lean[0]; v.co.y += lean[1]
        if bevel > 0:
            bmesh.ops.bevel(t, geom=t.edges[:], offset=min(bevel, min(size) * 0.3), segments=1, affect='EDGES', profile=0.5)
        self._commit(t, mat, _xf(pos, r), grain=grain, uvscale=uvscale, fit=fit, smooth=bevel > 0, sharp=50)

    def lathe(self, mat, pos, prof, n=12, r=None, smooth=True, uvscale=1.0, sharp=40, arc=None, squash=1.0, phase=0.0, flute=None, wobble=0.0):
        """A profile [(radius, height)...] turned about z. Flat rings (lids, floors) take the picture from above.
        flute: (count, depth) ripples the radius round the turn (a fluted column, dripstone); wobble: noise on the radius."""
        t = self._new(); layer = t.loops.layers.uv.verify()
        spec = MATS[mat]; tw, th = spec['tile'][0] * uvscale, spec['tile'][1] * uvscale
        R = max(p[0] for p in prof); reps = max(1, round(TAU * R / tw))
        full = arc is None; span = TAU if full else math.radians(arc); cols = n if full else n + 1
        rings = []
        for (rad, z) in prof:
            if rad <= 1e-6: rings.append([t.verts.new((0, 0, z))])
            else:
                ring = []
                for i in range(cols):
                    a = phase + span * i / n; rr = rad
                    if flute: rr *= 1 - flute[1] * 0.5 * (1 + math.cos(flute[0] * a))
                    if wobble: rr *= 1 + wobble * noise.noise(Vector((math.cos(a) * 1.7, math.sin(a) * 1.7, z * 1.3 + phase)))
                    ring.append(t.verts.new((rr * math.cos(a), rr * math.sin(a) * squash, z)))
                rings.append(ring)
        ou = self.rng.random(); ov = self.rng.random(); run = 0.0
        for k in range(len(prof) - 1):
            a, b = rings[k], rings[k + 1]
            dr, dz = prof[k + 1][0] - prof[k][0], prof[k + 1][1] - prof[k][1]
            seg = math.hypot(dr, dz); flat = abs(dz) < 0.5 * abs(dr)
            for i in range(n):
                j = (i + 1) % cols if full else i + 1
                if len(a) == 1 and len(b) == 1: continue
                if len(a) == 1: vs = [a[0], b[i], b[j]]; uvs = [(i + 0.5, 0), (i, 1), (i + 1, 1)]
                elif len(b) == 1: vs = [a[i], a[j], b[0]]; uvs = [(i, 0), (i + 1, 0), (i + 0.5, 1)]
                else: vs = [a[i], a[j], b[j], b[i]]; uvs = [(i, 0), (i + 1, 0), (i + 1, 1), (i, 1)]
                try: f = t.faces.new(vs)
                except ValueError: continue
                for l, (cu, cv) in zip(f.loops, uvs):
                    if flat: l[layer].uv = (l.vert.co.x / tw + ou, l.vert.co.y / th + ov)
                    else: l[layer].uv = (cu / n * reps * (span / TAU) + ou, (run + cv * seg) / th + ov)
            run += seg
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        if len(rings[0]) > 1 or len(rings[-1]) > 1 or not full: self._outward(t)
        self._commit(t, mat, _xf(pos, r), uv='own', smooth=smooth, sharp=sharp)

    def _outward(self, t):
        # an open shell has no inside to tell by: turn it so its faces look away from the axis
        t.normal_update(); s = 0.0
        for f in t.faces:
            c = f.calc_center_median(); s += f.normal.x * c.x + f.normal.y * c.y + f.normal.z * (c.z - 0.0) * 0.0
        if s < 0: bmesh.ops.reverse_faces(t, faces=t.faces[:])

    def cyl(self, mat, pos, rad, h, n=10, r2=None, r=None, smooth=True, uvscale=1.0, squash=1.0, phase=0.0):
        r2 = rad if r2 is None else r2
        self.lathe(mat, pos, [(0, 0), (rad, 0), (r2, h), (0, h)], n=n, r=r, smooth=smooth, uvscale=uvscale, squash=squash, phase=phase)

    def crystal(self, mat, pos, rad, h, n=6, r=None, tip=0.3):
        self.lathe(mat, pos, [(0, 0), (rad * 0.7, 0), (rad, h * (1 - tip)), (0, h)], n=n, r=r, smooth=False, phase=self.rng.random())

    def rock(self, mat, pos, size, seed=0, sub=2, rough=0.35, r=None, flat=0.25, freq=1.3, uvscale=1.0, spike=0.0):
        """A boulder: a ball pushed about by noise, cut flat underneath (flat: how much of it is under the ground)."""
        t = self._new(); bmesh.ops.create_icosphere(t, subdivisions=sub, radius=1.0)
        off = Vector((seed * 3.7 + 1.3, seed * 1.9 - 4.1, seed * 5.3))
        for v in t.verts:
            d = v.co.normalized()
            k = 1 + rough * (noise.noise(d * freq + off) * 1.2 + 0.5 * noise.noise(d * freq * 2.3 + off))
            if spike: k *= 1 + spike * max(0.0, d.z) ** 3
            v.co = d * k
        lo = min(v.co.z for v in t.verts); hi = max(v.co.z for v in t.verts); cut = lo + (hi - lo) * flat
        for v in t.verts:
            if v.co.z < cut: v.co.z = cut
            v.co.z = (v.co.z - cut) / (hi - cut)
        ex = max(abs(v.co.x) for v in t.verts); ey = max(abs(v.co.y) for v in t.verts)
        for v in t.verts: v.co = Vector((v.co.x / ex * size[0] / 2, v.co.y / ey * size[1] / 2, v.co.z * size[2]))
        self._commit(t, mat, _xf(pos, r), uvscale=uvscale, smooth=False)

    def crag(self, mat, pos, size, seed=0, rough=0.12, r=None, taper=(1, 1), cuts=2, uvscale=1.0, lean=(0, 0), top=0.35):
        """Angular rock: a block cut into facets and knocked about, its top kept fairly level (top: how much it may move)."""
        t = self._new(); bmesh.ops.create_cube(t, size=1.0)
        bmesh.ops.subdivide_edges(t, edges=t.edges[:], cuts=cuts, use_grid_fill=True)
        off = Vector((seed * 2.1 + 0.7, seed * 4.3, seed * 1.7 - 2.0)); sx, sy, sz = size; k = rough * min(sx, sy, sz * 1.5)
        for v in t.verts:
            u = v.co.z + 0.5; c = Vector((v.co.x * sx * (1 + (taper[0] - 1) * u) + lean[0] * u, v.co.y * sy * (1 + (taper[1] - 1) * u) + lean[1] * u, u * sz))
            if u > 0.01:
                d = noise.noise_vector(c * 1.1 + off) * k * 2.2
                if u > 0.99: d.z *= top
                c += d
            v.co = c
        self._commit(t, mat, _xf(pos, r), uvscale=uvscale, smooth=False)

    def field(self, mat, pos, w, d, fn, nx=16, ny=12, r=None, uvscale=1.0, floor=0.004):
        """Ground with a shape: a grid w by d whose height at (u, v) in -1..1 is fn(u, v); what lies flat on the floor
        is left out, so it never fights the ground it stands on."""
        t = self._new(); g = []
        for j in range(ny + 1):
            row = []
            for i in range(nx + 1):
                u, v = i / nx * 2 - 1, j / ny * 2 - 1
                row.append(t.verts.new((u * w / 2, v * d / 2, max(0.0, fn(u, v)))))
            g.append(row)
        for j in range(ny):
            for i in range(nx):
                q = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]
                if max(v.co.z for v in q) > floor: t.faces.new(q)
        loose = [v for v in t.verts if not v.link_faces]
        bmesh.ops.delete(t, geom=loose, context='VERTS')
        self._commit(t, mat, _xf(pos, r), uvscale=uvscale, smooth=True, sharp=70)

    def arch(self, mat, pos, w, h, th, ow, oh, seg=8, pointed=False, r=None, uvscale=1.0):
        """A wall w wide, h high and th thick with an arched way through it, ow wide and oh high at its crown."""
        t = self._new(); rise = ow / 2 * (1.25 if pointed else 1.0); sh = oh - rise
        arc = []
        for i in range(seg + 1):
            a = math.pi * (1 - i / seg)
            x = ow / 2 * math.cos(a)
            if pointed:
                R = ow * 0.8; cx = R - ow / 2 if x < 0 else ow / 2 - R   # two arcs that meet in a point (each centred across the middle)
                z = math.sqrt(max(0.0, R * R - (x - cx) ** 2)); z = z / math.sqrt(R * R - (R - ow / 2) ** 2 + 1e-9) * rise
            else: z = ow / 2 * math.sin(a)
            arc.append((x, sh + z))
        cache = {}

        def V(x, y, z):
            k = (round(x, 5), round(y, 5), round(z, 5))
            if k not in cache: cache[k] = t.verts.new((x, y, z))
            return cache[k]

        def F(pts):
            vs = []
            for p in pts:
                v = V(*p)
                if v not in vs: vs.append(v)
            if len(vs) >= 3:
                try: t.faces.new(vs)
                except ValueError: pass
        for y in (-th / 2, th / 2):
            for sx in (-1, 1):
                F([(sx * w / 2, y, 0), (sx * ow / 2, y, 0), (sx * ow / 2, y, sh), (sx * w / 2, y, sh)])
                F([(sx * w / 2, y, sh), (sx * ow / 2, y, sh), (sx * ow / 2, y, h), (sx * w / 2, y, h)])
            for i in range(seg):
                (x0, z0), (x1, z1) = arc[i], arc[i + 1]
                F([(x0, y, z0), (x1, y, z1), (x1, y, h), (x0, y, h)])
        ya, yb = -th / 2, th / 2
        outline = [(-ow / 2, 0)] + arc + [(ow / 2, 0)]
        for (x0, z0), (x1, z1) in zip(outline, outline[1:]): F([(x0, ya, z0), (x1, ya, z1), (x1, yb, z1), (x0, yb, z0)])
        for sx in (-1, 1):
            F([(sx * w / 2, ya, 0), (sx * w / 2, yb, 0), (sx * w / 2, yb, sh), (sx * w / 2, ya, sh)])
            F([(sx * w / 2, ya, sh), (sx * w / 2, yb, sh), (sx * w / 2, yb, h), (sx * w / 2, ya, h)])
            F([(sx * w / 2, ya, 0), (sx * ow / 2, ya, 0), (sx * ow / 2, yb, 0), (sx * w / 2, yb, 0)])
        xs = [-w / 2, -ow / 2] + [a[0] for a in arc[1:-1]] + [ow / 2, w / 2]
        for x0, x1 in zip(xs, xs[1:]): F([(x0, ya, h), (x1, ya, h), (x1, yb, h), (x0, yb, h)])
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        self._commit(t, mat, _xf(pos, r), uvscale=uvscale)

    def tube(self, mat, pts, rad, n=5, r2=None, smooth=True, closed=False, uvscale=1.0, pos=(0, 0, 0), r=None):
        """A rope, chain, branch or bar along pts; rad may taper to r2."""
        t = self._new(); layer = t.loops.layers.uv.verify()
        spec = MATS[mat]; tw, th = spec['tile'][0] * uvscale, spec['tile'][1] * uvscale
        P = [Vector(p) for p in pts]; m = len(P); rings = []; r2 = rad if r2 is None else r2
        up = Vector((0, 0, 1))
        for i, p in enumerate(P):
            if closed: d = (P[(i + 1) % m] - P[i - 1]).normalized()
            else: d = (P[min(i + 1, m - 1)] - P[max(i - 1, 0)]).normalized()
            a = d.cross(up)
            if a.length < 1e-3: a = d.cross(Vector((1, 0, 0)))
            a.normalize(); b = d.cross(a)
            rr = rad + (r2 - rad) * (i / max(1, m - 1))
            rings.append([t.verts.new(p + (a * math.cos(TAU * k / n) + b * math.sin(TAU * k / n)) * rr) for k in range(n)])
        run = 0.0; reps = max(1, round(TAU * rad / tw))
        last = m if closed else m - 1
        for i in range(last):
            a, b = rings[i], rings[(i + 1) % m]; seg = (P[(i + 1) % m] - P[i]).length
            for k in range(n):
                f = t.faces.new([a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]])
                for l, (cu, cv) in zip(f.loops, [(k, 0), (k + 1, 0), (k + 1, 1), (k, 1)]):
                    l[layer].uv = (cu / n * reps, (run + cv * seg) / th)
            run += seg
        if not closed:
            for ring in (rings[0], rings[-1]):
                try: t.faces.new(ring)
                except ValueError: pass
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        self._commit(t, mat, _xf(pos, r), uv='own', smooth=smooth, sharp=60)

    def ring(self, mat, pos, R, rad, n=16, m=5, r=None, squash=1.0, arc=360, start=0):
        """A hoop of radius R standing on its axis z (lying flat) unless turned."""
        full = arc >= 360; k = n if full else n + 1
        pts = [(R * math.cos(math.radians(start + arc * i / n)), R * math.sin(math.radians(start + arc * i / n)) * squash, 0) for i in range(k)]
        self.tube(mat, pts, rad, n=m, closed=full, pos=pos, r=r)

    def roof(self, mat, pos, w, d, h, r=None, uvscale=1.0, hip=0.0):
        """A gable roof, its ridge along x; hip pulls the ridge's ends in."""
        t = self._new(); x, y = w / 2, d / 2; xr = x - hip
        v = [t.verts.new(c) for c in [(-x, -y, 0), (x, -y, 0), (x, y, 0), (-x, y, 0), (-xr, 0, h), (xr, 0, h)]]
        for idx in [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0)]: t.faces.new([v[i] for i in idx])
        bmesh.ops.recalc_face_normals(t, faces=t.faces[:])
        self._commit(t, mat, _xf(pos, r), uvscale=uvscale)

    def stairs(self, mat, pos, w, n, rise=0.25, run=0.3, r=None, bevel=0.0):
        """Solid steps climbing toward +y (away from the front), pos the middle of their footprint."""
        M = _xf(pos, r)
        for i in range(n):
            self.box(mat, M @ Vector((0, run * i + run * (n - i) / 2 - run * n / 2, 0)), (w, run * (n - i), rise * (i + 1)), bevel=bevel, r=r)

    def cloth(self, mat, pos, w, h, r=None, wave=0.05, nx=4, nz=5, tatter=0.0, sag=0.0, taper=1.0):
        """Cloth hung from pos (the middle of its top edge), seen from both sides."""
        t = self._new(); g = []
        for j in range(nz + 1):
            row = []
            for i in range(nx + 1):
                u, v = i / nx, j / nz
                ww = w * (1 + (taper - 1) * v)
                y = wave * math.sin(u * 7 + v * 3 + self.rng.random() * 0.4) * v + sag * math.sin(v * math.pi)
                z = -h * v - (tatter * self.rng.random() * h if j == nz else 0)
                row.append(t.verts.new(((u - 0.5) * ww, y, z)))
            g.append(row)
        for j in range(nz):
            for i in range(nx): t.faces.new([g[j][i], g[j + 1][i], g[j + 1][i + 1], g[j][i + 1]])
        t.normal_update()
        self._commit(t, mat, _xf(pos, r), smooth=True, sharp=80, double=True)

    def sheet(self, mat, pts, double=True, uvscale=1.0):
        """One flat or bent face through the points given (a sail, an awning, a web's panel)."""
        t = self._new(); t.faces.new([t.verts.new(p) for p in pts]); t.normal_update()
        self._commit(t, mat, Matrix.Identity(4), double=double, uvscale=uvscale)

    def planks(self, mat, pos, w, d, th, n, r=None, gap=0.02, along='y', jitter=0.0):
        """A deck: n planks side by side filling w by d, laid along y (or x)."""
        for i in range(n):
            j = (self.rng.random() - 0.5) * jitter
            if along == 'y':
                pw = w / n; c = Vector((-w / 2 + pw * (i + 0.5), j, 0))
                self.box(mat, _xf(pos, r) @ c, (pw - gap, d + j, th), r=r, grain=(0, 1, 0))
            else:
                pw = d / n; c = Vector((j, -d / 2 + pw * (i + 0.5), 0))
                self.box(mat, _xf(pos, r) @ c, (w + j, pw - gap, th), r=r, grain=(1, 0, 0))

    def beam(self, mat, a, b, th=0.12, bevel=0.0):
        """A squared timber from a to b."""
        a, b = Vector(a), Vector(b); d = b - a; L = d.length
        q = Vector((0, 0, 1)).rotation_difference(d.normalized()).to_matrix().to_4x4()
        t = self._new(); bmesh.ops.create_cube(t, size=1.0)
        for v in t.verts: v.co = Vector((v.co.x * th, v.co.y * th, (v.co.z + 0.5) * L))
        self._commit(t, mat, Matrix.Translation(a) @ q, grain=(0, 0, 1))

    def chain(self, mat, a, b, rad=0.035, sag=0.0, links=None):
        """A chain as a string of fat beads from a to b, hanging by sag."""
        a, b = Vector(a), Vector(b); L = (b - a).length; n = links or max(3, int(L / (rad * 2.6)))
        for i in range(n):
            u = (i + 0.5) / n; p = a.lerp(b, u); p.z -= sag * math.sin(u * math.pi)
            self.lathe(mat, p, [(0, -rad * 1.3), (rad, -rad * 0.5), (rad, rad * 0.5), (0, rad * 1.3)], n=4, smooth=False,
                       r=(0, 0, 45 if i % 2 else 0))

    # ---- finishing ----
    def finish(self, entry):
        bm = self.bm
        bm.verts.ensure_lookup_table(); bm.faces.ensure_lookup_table()
        if not bm.faces: raise RuntimeError(self.key + ': nothing built')
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
        bm.normal_update()
        self._grime(entry)
        me = bpy.data.meshes.new(self.key); bm.to_mesh(me)
        for name in self.mats: me.materials.append(material(name))
        if 'Color' in me.color_attributes: me.color_attributes.active_color = me.color_attributes['Color']; me.color_attributes.render_color_index = 0
        ob = bpy.data.objects.new(self.key, me); bpy.context.scene.collection.objects.link(ob)
        lo = Vector((min(v.co.x for v in bm.verts), min(v.co.y for v in bm.verts), min(v.co.z for v in bm.verts)))
        hi = Vector((max(v.co.x for v in bm.verts), max(v.co.y for v in bm.verts), max(v.co.z for v in bm.verts)))
        tris = sum(len(f.verts) - 2 for f in bm.faces)
        bm.free()
        for o in bpy.context.scene.objects: o.select_set(o is ob)
        bpy.context.view_layer.objects.active = ob
        path = os.path.join(KIT, self.key + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_animations=False, export_yup=True,
                                  export_image_format='AUTO', export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                                  export_active_vertex_color_when_no_material=True, export_cameras=False, export_lights=False,
                                  export_skins=False, export_morph=False)
        bpy.data.objects.remove(ob); bpy.data.meshes.remove(me)
        return lo, hi, tris, os.path.getsize(path)

    def _grime(self, entry):
        """Shade in the corners and at the foot, as a colour on each corner of each face (COLOR_0)."""
        bm = self.bm
        for _ in range(2):                                          # big flat faces get a few more corners to carry tone
            long = [e for e in bm.edges if e.calc_length() > 1.15]
            if not long: break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1, use_grid_fill=True)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bm.normal_update()
        col = bm.loops.layers.color.new('Color'); seed = Vector((self.rng.random() * 50, self.rng.random() * 50, 0))
        tree = BVHTree.FromBMesh(bm, epsilon=0.0)
        dirs = []
        for i in range(10):                                         # a fixed spray of rays about the normal
            z = 0.25 + 0.75 * (i + 0.5) / 10; a = i * 2.39996; s = math.sqrt(1 - z * z)
            dirs.append(Vector((s * math.cos(a), s * math.sin(a), z)))
        cache = {}; ground = not entry.get('hang')
        for f in bm.faces:
            n = f.normal
            if n.length < 1e-6:
                for l in f.loops: l[col] = (1, 1, 1, 1)
                continue
            q = Vector((0, 0, 1)).rotation_difference(n)
            for l in f.loops:
                c = l.vert.co
                k = (round(c.x, 3), round(c.y, 3), round(c.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if k not in cache:
                    o = c + n * 0.02 + (f.calc_center_median() - c) * 0.06; hit = 0.0
                    for d in dirs:
                        h = tree.ray_cast(o, q @ d, 0.7)
                        if h[0] is not None: hit += 1 - h[3] / 0.7
                    ao = 1 - 0.8 * hit / len(dirs)
                    if ground: ao *= 0.72 + 0.28 * min(1.0, max(0.0, c.z) / 0.3)
                    w = 0.5 + 0.5 * noise.noise(c * 0.8 + seed)                 # weather: broad patches of darker, greener stone
                    ao *= 0.8 + 0.2 * w
                    cache[k] = (max(0.22, ao), w)
                a, w = cache[k]; l[col] = (a * (0.97 + 0.03 * w), a, a * (0.93 + 0.07 * w), 1)


def build(entries, catalog):
    os.makedirs(KIT, exist_ok=True)
    for e in entries:
        p = Piece(e['key']); e['fn'](p)
        lo, hi, tris, size = p.finish(e)
        w, d, h = hi.x - lo.x, hi.y - lo.y, hi.z - lo.z
        foot = e['foot'] or [max(1, math.ceil(w - 0.3)), max(1, math.ceil(d - 0.3))]
        c = dict(key=e['key'], file=e['key'] + '.glb', family=e['family'], size=[round(w, 2), round(h, 2), round(d, 2)],
                 footprint=list(foot), blocks=bool(e['blocks']), tags=e['tags'])
        if e['hang']: c['below'] = round(-lo.z, 2)
        if e['light']: c['light'] = e['light']
        c['tris'] = tris; c['bytes'] = size
        catalog[e['key']] = c
        warn = []
        if (not e['hang'] and abs(lo.z) > 0.03) or (e['hang'] and lo.z > -0.03): warn.append('foot at %.2f' % lo.z)
        if abs((lo.x + hi.x) / 2) > 0.26 or abs((lo.y + hi.y) / 2) > 0.26: warn.append('off centre %.2f %.2f' % ((lo.x + hi.x) / 2, (lo.y + hi.y) / 2))
        if size > 300e3: warn.append('big')
        if tris > 4000: warn.append('many tris')
        print('%-28s %5.2f x %5.2f x %5.2f  %5d tris %4d KB %s' % (e['key'], w, h, d, tris, size // 1024, ' '.join(warn)), flush=True)
