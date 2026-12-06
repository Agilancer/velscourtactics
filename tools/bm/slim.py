"""Slims a .glb for the web without touching what it plays or how it is rigged, and rewrites it whole.

python tools/bm/slim.py in.glb out.glb [--keep clip,clip,...] [--color 2048] [--normal 1024]

What it does (each only where it is free):
  pictures   the colour map to at most `color` pixels a side and the normal map to at most `normal`, both as JPEG; the
             metal-roughness and occlusion maps to a few pixels (the game reads every body as matte paint: models.js)
  mesh       vertices that are the same in every attribute are welded (Tripo's exports carry each two or three times),
             indices are 16-bit where they fit, joint numbers 8-bit where they fit
  clips      a channel that never moves from its bone's rest pose is dropped (a library take keys every bone's place and
             size on every frame), samplers that share their times share one accessor, and with --keep only the named
             clips stay (the dragons come with sixty-one; a turn-based fight has states for a third of them)
  the rest   anything nothing points at is left out
`slim(src, dst, ...)` is what tools/bm/foes.py calls; `pictures(path)` and `put_pictures` are there for painting a mark off.
"""
import io
import json
import struct
import sys

import numpy as np

CT = {5120: "i1", 5121: "u1", 5122: "<i2", 5123: "<u2", 5125: "<u4", 5126: "<f4"}
CN = {"i1": 5120, "u1": 5121, "<i2": 5122, "<u2": 5123, "<u4": 5125, "<f4": 5126}
NC = {"SCALAR": 1, "VEC2": 2, "VEC3": 3, "VEC4": 4, "MAT2": 4, "MAT3": 9, "MAT4": 16}
REST = {"translation": [0, 0, 0], "rotation": [0, 0, 0, 1], "scale": [1, 1, 1]}


def read(path):
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bl = struct.unpack("<I", b[20 + jl:24 + jl])[0]
    return j, b[28 + jl:28 + jl + bl]


def accessor(j, blob, i):
    a = j["accessors"][i]
    n, dt = NC[a["type"]], np.dtype(CT[a["componentType"]])
    if "bufferView" not in a:
        return np.zeros((a["count"], n), dt)
    bv = j["bufferViews"][a["bufferView"]]
    o = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
    size = dt.itemsize * n
    st = bv.get("byteStride") or size
    if st == size:
        return np.frombuffer(blob, dt, a["count"] * n, o).reshape(-1, n).copy()
    raw = np.frombuffer(blob, np.uint8, st * (a["count"] - 1) + size, o)
    rows = np.lib.stride_tricks.as_strided(raw, (a["count"], size), (st, 1))
    return np.ascontiguousarray(rows).view(dt).reshape(-1, n).copy()


def picture_roles(j):
    """image index -> 'color' | 'normal' | 'rough' | 'occlusion' | 'emissive'"""
    roles = {}
    for m in j.get("materials", []):
        pbr = m.get("pbrMetallicRoughness", {})
        for role, ref in (("color", pbr.get("baseColorTexture")), ("rough", pbr.get("metallicRoughnessTexture")),
                          ("normal", m.get("normalTexture")), ("occlusion", m.get("occlusionTexture")),
                          ("emissive", m.get("emissiveTexture"))):
            if ref:
                roles.setdefault(j["textures"][ref["index"]]["source"], role)
    return roles


class Out:
    """The new file's buffer: accessors and pictures are added to it, the same bytes only once."""

    def __init__(self):
        self.buf = bytearray()
        self.views, self.accs, self.seen = [], [], {}

    def view(self, data, target=None):
        key = (bytes(data), target)
        if key in self.seen:
            return self.seen[key]
        self.buf += b"\0" * (-len(self.buf) % 4)
        v = {"buffer": 0, "byteOffset": len(self.buf), "byteLength": len(data)}
        if target:
            v["target"] = target
        self.buf += data
        self.views.append(v)
        self.seen[key] = len(self.views) - 1
        return self.seen[key]

    def acc(self, arr, type_, target=None, minmax=False, normalized=False):
        arr = np.ascontiguousarray(arr)
        code = CN[arr.dtype.str.replace("|", "").replace("=", "<") if arr.dtype.itemsize > 1 else arr.dtype.str[1:]]
        a = {"bufferView": self.view(arr.tobytes(), target), "componentType": code, "count": int(arr.shape[0]), "type": type_}
        if normalized:
            a["normalized"] = True
        if minmax:
            a["min"] = [float(x) for x in arr.reshape(arr.shape[0], -1).min(0)]
            a["max"] = [float(x) for x in arr.reshape(arr.shape[0], -1).max(0)]
        key = json.dumps(a, sort_keys=True)
        if key in self.seen:
            return self.seen[key]
        self.accs.append(a)
        self.seen[key] = len(self.accs) - 1
        return self.seen[key]


def write(path, j, buf):
    buf = bytes(buf) + b"\0" * (-len(buf) % 4)
    j["buffers"] = [{"byteLength": len(buf)}]
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(buf)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js
                           + struct.pack("<II", len(buf), 0x004E4942) + buf)


def shrink(data, role, color, normal):
    from PIL import Image
    pic = Image.open(io.BytesIO(data))
    cap = {"color": color, "emissive": color, "normal": normal}.get(role, 8)
    alpha = pic.mode in ("RGBA", "LA", "P") and role == "color" and pic.convert("RGBA").getextrema()[3][0] < 250
    if max(pic.size) <= cap and (pic.format == "JPEG" or alpha or len(data) < 4096):
        return data, None
    if max(pic.size) > cap:
        k = cap / max(pic.size)
        pic = pic.resize((max(1, round(pic.size[0] * k)), max(1, round(pic.size[1] * k))), Image.LANCZOS)
    out = io.BytesIO()
    if alpha:
        pic.save(out, "PNG", optimize=True)
        return out.getvalue(), "image/png"
    pic.convert("RGB").save(out, "JPEG", quality=90 if role == "color" else 88, optimize=True)
    return out.getvalue(), "image/jpeg"


def slim(src, dst, keep=None, color=2048, normal=1024, paint=None, rename=None, make=None):
    """paint: fn({'color': Image, 'normal': Image, ...}) -> the same, changed, before they are shrunk (a mark painted off).
    rename: {clip: new name}. make: [fn(gltf json, clips) -> a clip or clips to add], a clip being
    {'name', 'chans': [{'node', 'path', 'interp', 't': times, 'v': values (n x 3 or 4), 'type': 'VEC3' | 'VEC4'}]}."""
    j, blob = read(src)
    out = Out()
    get = lambda i: accessor(j, blob, i)
    # ---- pictures
    roles = picture_roles(j)
    raw = {}
    for i, im in enumerate(j.get("images", [])):
        bv = j["bufferViews"][im["bufferView"]]
        raw[i] = blob[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]]
    if paint:
        from PIL import Image
        pics = {roles[i]: Image.open(io.BytesIO(raw[i])).convert("RGB") for i in raw if roles.get(i) in ("color", "normal", "rough")}
        back = {r: i for i, r in roles.items()}
        for role, pic in paint(pics).items():
            o = io.BytesIO()
            pic.save(o, "PNG")
            raw[back[role]] = o.getvalue()
    for i, im in enumerate(j.get("images", [])):
        data, mime = shrink(raw[i], roles.get(i), color, normal)
        if mime:
            im["mimeType"] = mime
        elif paint and roles.get(i) in ("color", "normal", "rough"):
            im["mimeType"] = "image/png"
        im["bufferView"] = out.view(data)
    # ---- meshes
    for m in j.get("meshes", []):
        for pr in m["primitives"]:
            at = {k: get(v) for k, v in pr["attributes"].items()}
            norm = {k: j["accessors"][v].get("normalized", False) for k, v in pr["attributes"].items()}
            n = len(at["POSITION"])
            idx = get(pr["indices"]).reshape(-1).astype(np.uint32) if "indices" in pr else np.arange(n, dtype=np.uint32)
            if not pr.get("targets"):
                rows = np.hstack([np.ascontiguousarray(v).view(np.uint8).reshape(n, -1) for v in at.values()])
                _, first, inv = np.unique(rows, axis=0, return_index=True, return_inverse=True)
                order = np.argsort(first)                      # keep the vertices in the order they came
                rank = np.empty_like(order)
                rank[order] = np.arange(len(order))
                keepv = first[order]
                at = {k: v[keepv] for k, v in at.items()}
                idx = rank[inv.reshape(-1)][idx].astype(np.uint32)
                n = len(keepv)
            for k in list(at):
                if k.startswith("JOINTS") and at[k].dtype != np.uint8 and at[k].max() < 256:
                    at[k] = at[k].astype(np.uint8)
            pr["attributes"] = {k: out.acc(v, {1: "SCALAR", 2: "VEC2", 3: "VEC3", 4: "VEC4"}[v.shape[1]], 34962,
                                           minmax=k == "POSITION", normalized=norm[k]) for k, v in at.items()}
            pr["indices"] = out.acc(idx.astype(np.uint16 if n < 65536 else np.uint32).reshape(-1, 1), "SCALAR", 34963)
            for t in pr.get("targets", []):
                for k in t:
                    t[k] = out.acc(get(t[k]), "VEC3", 34962, minmax=k == "POSITION")
    # ---- skins
    for s in j.get("skins", []):
        if "inverseBindMatrices" in s:
            s["inverseBindMatrices"] = out.acc(get(s["inverseBindMatrices"]), "MAT4")
    # ---- clips: read, renamed, the made ones added, then written without what only holds the rest pose
    clips = []
    for a in j.get("animations", []):
        if keep is not None and a.get("name") not in keep:
            continue
        chans = []
        for c in a["channels"]:
            s = a["samplers"][c["sampler"]]
            raw = get(s["output"])                           # (rotations are often packed: normalized shorts)
            packed = j["accessors"][s["output"]].get("normalized") and raw.dtype != np.float32
            val = np.maximum(raw / float(np.iinfo(raw.dtype).max), -1).astype(np.float32) if packed else raw
            chans.append({"node": c["target"]["node"], "path": c["target"]["path"], "interp": s.get("interpolation", "LINEAR"),
                          "kt": (s["input"], s["output"]), "t": get(s["input"]).reshape(-1), "v": val, "raw": raw if packed else None,
                          "type": j["accessors"][s["output"]]["type"]})
        clips.append({"name": (rename or {}).get(a.get("name"), a.get("name")), "chans": chans})
    for fn in make or []:
        got = fn(j, clips)
        clips += got if isinstance(got, list) else [got]
    anims = []
    for a in clips:
        samplers, chans, remap = [], [], {}
        for c in a["chans"]:
            path, node, val = c["path"], j["nodes"][c["node"]], c["v"]
            if path in REST and c["interp"] != "CUBICSPLINE":
                rest = np.array(node.get(path, REST[path]), np.float32)
                same = np.abs(val - rest).max() < 1e-5
                if path == "rotation" and not same:
                    same = np.abs(val + rest).max() < 1e-5
                if same:
                    continue
            key = c.get("kt") or id(c)
            if key not in remap:
                samplers.append({"input": out.acc(np.asarray(c["t"], np.float32).reshape(-1, 1), "SCALAR", minmax=True),
                                 "output": out.acc(c["raw"], c["type"], normalized=True) if c.get("raw") is not None
                                 else out.acc(np.asarray(val, np.float32), c["type"]), "interpolation": c["interp"]})
                remap[key] = len(samplers) - 1
            chans.append({"sampler": remap[key], "target": {"node": c["node"], "path": path}})
        anims.append({"name": a["name"], "samplers": samplers, "channels": chans})
    if "animations" in j or anims:
        j["animations"] = anims
    j["accessors"], j["bufferViews"] = out.accs, out.views
    write(dst, j, out.buf)


def pictures(path):
    """{'color': Image, 'normal': Image, 'rough': Image} of a .glb's first material."""
    from PIL import Image
    j, blob = read(path)
    roles = picture_roles(j)
    res = {}
    for i, im in enumerate(j.get("images", [])):
        bv = j["bufferViews"][im["bufferView"]]
        if roles.get(i):
            res[roles[i]] = Image.open(io.BytesIO(blob[bv.get("byteOffset", 0):bv.get("byteOffset", 0) + bv["byteLength"]]))
    return res


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    opt = dict(zip(sys.argv[1:], sys.argv[2:]))
    slim(args[0], args[1], keep=set(opt["--keep"].split(",")) if "--keep" in opt else None,
         color=int(opt.get("--color", 2048)), normal=int(opt.get("--normal", 1024)))


def sample(c, t):
    """A channel's value at time t (linear; a rotation is renormalised)."""
    ts, v = c["t"], c["v"]
    if t <= ts[0]:
        return v[0].copy()
    if t >= ts[-1]:
        return v[-1].copy()
    i = int(np.searchsorted(ts, t)) - 1
    k = (t - ts[i]) / max(1e-9, ts[i + 1] - ts[i])
    a, b = v[i], v[i + 1]
    if c["path"] == "rotation":
        if np.dot(a, b) < 0:
            b = -b
        q = a + (b - a) * k
        return q / np.linalg.norm(q)
    return a + (b - a) * k


def pingpong(name, src, t0, t1, stretch=1.0, hold=0.0):
    """A clip made of a stretch of another played out and back again: a flinch from the start of a death, an idle from a
    slow lean. stretch: how many times slower; hold: seconds held at the far end."""
    def fn(j, clips):
        a = next(c for c in clips if c["name"] == src)
        chans = []
        for c in a["chans"]:
            if c["interp"] == "CUBICSPLINE":
                continue
            mid = [float(t) for t in c["t"] if t0 < t < t1]
            ts = [t0] + mid + [t1]
            vals = [sample(c, t) for t in ts]
            fwd = [(t - t0) * stretch for t in ts]
            L = fwd[-1]
            back = [2 * L + hold - t for t in reversed(fwd[:-1])]
            t = fwd + ([L + hold] if hold else []) + back
            v = vals + ([vals[-1]] if hold else []) + list(reversed(vals[:-1]))
            chans.append({"node": c["node"], "path": c["path"], "interp": "LINEAR", "t": np.array(t, np.float32),
                          "v": np.array(v, np.float32), "type": c["type"]})
        return {"name": name, "chans": chans}
    return fn
