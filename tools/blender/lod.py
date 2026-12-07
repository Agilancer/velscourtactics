"""Lighter models for the scenery, made in Blender: a prop's .glb with fewer triangles, the same pictures, the same
materials (the game finds a tree's trunk and crown by their names), the same size and place. Seen from the game's
camera a tree is a couple of hundred pixels tall, and the files from Meshy give it thousands of triangles it never shows.

    python tools/blender/lod.py <in.glb> <out.glb> <ratio> [sheet.png]

ratio: the share of triangles kept (0.5 keeps half). sheet: the model before and after, side by side, from the game's
angle (and from the side), to look at before taking it.

It needs bpy (pip install bpy, Python 3.13) and, to draw the sheet on a machine with no GPU, Mesa's lavapipe:
    VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json python tools/blender/lod.py ...
"""
import sys
import bpy
from mathutils import Vector


def load(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # (corners shared between faces merged, so the seams of the picture do not open into cracks as faces are taken)
    bpy.ops.import_scene.gltf(filepath=path, merge_vertices=True)
    return [o for o in bpy.context.scene.objects if o.type == 'MESH']


def tris(objs):
    n = 0
    for o in objs:
        o.data.calc_loop_triangles()
        n += len(o.data.loop_triangles)
    return n


def lighten(objs, ratio):
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for s in bpy.context.selected_objects:
            s.select_set(False)
        o.select_set(True)
        m = o.modifiers.new('lod', 'DECIMATE')
        m.decimate_type = 'COLLAPSE'
        m.ratio = ratio
        m.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=m.name)
        bpy.ops.object.shade_smooth()


def save(path, objs):
    for s in bpy.context.selected_objects:
        s.select_set(False)
    for o in objs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='AUTO',
                              export_animations=False, export_skins=False, export_morph=False, export_extras=False,
                              export_cameras=False, export_lights=False)


def shoot(objs, out, label):
    """The model from the game's camera (ortho, looking down at it from x and z), and from the side."""
    scn = bpy.context.scene
    scn.render.engine = 'BLENDER_WORKBENCH'
    scn.display.shading.light = 'STUDIO'
    scn.display.shading.color_type = 'TEXTURE'
    scn.render.resolution_x, scn.render.resolution_y = 320, 320
    scn.render.film_transparent = False
    lo = Vector((1e9,) * 3)
    hi = Vector((-1e9,) * 3)
    for o in objs:
        for c in o.bound_box:
            w = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, w))
            hi = Vector(map(max, hi, w))
    mid, size = (lo + hi) / 2, max(hi - lo)
    cam = bpy.data.objects.get('lodcam') or bpy.data.objects.new('lodcam', bpy.data.cameras.new('lodcam'))
    if cam.name not in scn.collection.objects:
        scn.collection.objects.link(cam)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = size * 1.15
    scn.camera = cam
    shots = []
    for k, d in enumerate([Vector((20, -20, 16.5)), Vector((1, 0, 0.05))]):
        cam.location = mid + d.normalized() * size * 4
        cam.rotation_euler = (mid - cam.location).to_track_quat('-Z', 'Y').to_euler()
        scn.render.filepath = f'{out}.{label}{k}.png'
        bpy.ops.render.render(write_still=True)
        shots.append(scn.render.filepath)
    return shots


def sheet(paths, out):
    from PIL import Image
    ims = [Image.open(p) for p in paths]
    w, h = ims[0].size
    rows = len(paths) // 2
    page = Image.new('RGB', (w * 2, h * rows), (20, 20, 24))
    # before: the left column; after: the right (each row a view)
    for k, im in enumerate(ims):
        side, view = divmod(k, rows)
        page.paste(im, (side * w, view * h))
    page.save(out)


def main(argv):
    src, dst, ratio = argv[0], argv[1], float(argv[2])
    out = argv[3] if len(argv) > 3 else None
    objs = load(src)
    n0 = tris(objs)
    shots = shoot(objs, out, 'a') if out else []
    lighten(objs, ratio)
    n1 = tris(objs)
    if out:
        shots += shoot(objs, out, 'b')
        sheet(shots, out)
    save(dst, objs)
    print(f'LOD {src} -> {dst}: {n0} -> {n1} triangles ({100 * n1 / max(1, n0):.0f}%)', flush=True)


if __name__ == '__main__':
    main(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
