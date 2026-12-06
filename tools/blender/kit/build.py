# Builds the kit:  python3 tools/blender/kit/build.py            (everything)
#                  python3 tools/blender/kit/build.py keep_ cave_crystal    (only keys that start with one of these)
# Writes assets/props/kit/<key>.glb and assets/props/kit/catalog.json. Needs Blender as the Python module bpy.
import os, sys, json, importlib
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy
import textures, kitlib

FAMILIES = ['keep', 'crypt', 'fortress', 'cave', 'mountain', 'desert', 'coast', 'volcanic', 'city', 'planes', 'travel']


def main(only):
    textures.build(force=not only)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for f in FAMILIES: importlib.import_module('fam_' + f)
    path = os.path.join(kitlib.KIT, 'catalog.json'); old = {}
    if only and os.path.exists(path): old = {c['key']: c for c in json.load(open(path))}
    todo = [e for e in kitlib.REG if not only or any(e['key'].startswith(o) for o in only)]
    keys = [e['key'] for e in kitlib.REG]
    assert len(set(keys)) == len(keys), 'a key twice: %s' % sorted(k for k in keys if keys.count(k) > 1)
    kitlib.build(todo, old)
    out = [old[k] for k in keys if k in old]
    with open(path, 'w') as f:
        f.write('[\n' + ',\n'.join(' ' + json.dumps(c) for c in out) + '\n]\n')
    if not only:                                                   # a full build leaves nothing behind that it did not make
        for name in os.listdir(kitlib.KIT):
            if name.endswith('.glb') and name[:-4] not in keys: os.remove(os.path.join(kitlib.KIT, name))
    total = sum(c['bytes'] for c in out)
    print('%d pieces in the catalogue, %.1f MB, %d triangles' % (len(out), total / 1e6, sum(c['tris'] for c in out)))


if __name__ == '__main__':
    main(sys.argv[1:])
