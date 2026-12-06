#!/usr/bin/env python3
"""Every skill its own picture: cuts painted cells out of VELSCOUR's skill atlases (and bm's spell pictures) into
assets/ui/skills/*.webp and writes src/data/skillicons.js, keyed by skill id.

    python3 tools/skillicons.py [sheet.png]

The skills are read from the game's data (src/data/classes.js, enemies.js) through node. Each is matched to the
picture whose name, words, element and kind fit it best: a class's skills from its own class's atlas first (an exact
name wins outright), then the tree's, the scrolls', the dead's and the lords' from what is left, so that no two skills
share a picture. OVERRIDES below pins a pick that reads wrong on the contact sheet. Run it again after skills are
renamed or added; with a path it also draws a labelled contact sheet there (the labels are on the sheet, not the icons).
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VS = '/home/user/agilancer/velscour/assets'
VS_LIST = VS + '/newicons/icon_list.json'
BM = '/home/user/agilancer/bm/assets/ui/kit/spells'
OUT = os.path.join(ROOT, 'assets/ui/skills')
JS = os.path.join(ROOT, 'src/data/skillicons.js')
PX = 96

# a pick that reads wrong, pinned: skill id -> source ('vs:<icon id>' or 'bm:<name>')
OVERRIDES = {
    # the scrolls: bm's emblem pictures say them plainly
    'renew': 'bm:renew', 'greater_mend': 'bm:sanctuary', 'quicken': 'bm:fleet', 'turn_the_dead': 'bm:turn', 'banish': 'bm:well',
    'chain_spark': 'bm:fork', 'frost_shards': 'bm:frost', 'stone_shard': 'bm:stone', 'barrier': 'bm:stoneskin',
    # the tree's
    'chain_hook': 'vs:ninja.1.2', 'smoke_veil': 'vs:rogue.1.smoke_and_mirrors', 'time_lock': 'bm:stasis', 'arcane_barrier': 'bm:rune', 'stone_wall': 'bm:monolith',
    'throwing_stars': 'vs:ninja.2.0',
    # the doorkeeper has no atlas of its own: lanterns, candles, a door of gold
    'lantern_light': 'vs:carrion_witch.3.5', 'candlelight': 'bm:wisp', 'lamplight': 'vs:monk.1.1', 'the_lock': 'vs:death_knight.0.2',
    'open_the_door': 'vs:lancer.3.3', 'the_long_watch': 'vs:monk.1.3',
    # the dead's
    'chain_sweep': 'vs:necromancer.3.5',
}
# pictures never used: a sign that reads as a modern symbol
EXCLUDE = {'vs:necromancer.2.7', 'vs:necromancer.2.festering_hex'}   # (a biohazard sign; a trefoil that reads as one)

DUMP = r'''
const C = await import(process.argv[1] + '/src/data/classes.js');
const E = await import(process.argv[1] + '/src/data/enemies.js');
const pick = (k, x = {}) => ({ id: k.id, name: k.name, el: k.el || null, kind: k.kind, at: k.at, aoe: k.aoe || 0, shape: k.shape || null, lvl: k.lvl || 1,
  st: k.st?.[0] || null, desc: k.desc || '', zone: !!k.zone, wall: !!k.wall, summon: !!k.summon, leap: !!k.leap, blink: !!k.blink, beam: !!k.beam,
  pull: !!(k.pull || k.pullAll), trap: k.kind === 'trap', r: k.r || [1, 1], cd: k.cd || 0, ...x });
const out = [];
for (const [cls, c] of Object.entries(C.CLASSES)) c.skills.forEach((k, i) => out.push(pick(k, { cls, slot: i, group: 'class' })));
for (const v of Object.values(C.TREE_SKILLS || {})) for (const k of [].concat(v)) out.push(pick(k, { group: 'tree' }));
for (const v of Object.values(C.SPELLS || {})) if (v.id) out.push(pick(v, { group: 'spell' }));
const seen = new Set(out.map((k) => k.id));
for (const z of E.ZOMBIES) for (const k of z.skills || []) if (!seen.has(k.id)) { seen.add(k.id); out.push(pick(k, { group: 'foe', by: z.id })); }
for (const kit of [...Object.values(E.LORD_KIT || {}), ...Object.values(E.ZONE_KIT || {})]) if (kit.big && !seen.has(kit.big.id)) { seen.add(kit.big.id); out.push(pick(kit.big, { group: 'lord' })); }
console.log(JSON.stringify(out));
'''

STOP = set('a an the of to and or in on at by for with from into onto its it their them they his her who whose that this as is are be each one two three all any every more less than then up out off over its turn turns tile tiles foe foes enemy enemies ally allies self party damage deals dealing deal hit hits nearby around next while until also can will his'.split())
def stem(w):
    for suf in ('ing', 'ed', 'es', 's'):
        if len(w) > 4 and w.endswith(suf): return w[:-len(suf)]
    return w
def words(s):
    return {stem(w) for w in re.findall(r"[a-z]+", (s or '').lower()) if w not in STOP and len(w) > 2}

# our elements in VELSCOUR's terms
EL = {'storm': 'light', 'light': 'holy', 'earth': 'phys', 'wind': 'phys', 'sound': 'arcane', None: None}
def el_of(k):
    e = k['el']
    if e in EL: e = EL[e]
    if e is None: e = 'arcane' if k['kind'] == 'magic' else 'phys' if k['kind'] in ('phys', 'buff', 'wall', 'trap') else None
    return e
# what kind of thing it does, in VELSCOUR's kinds (several fit)
def kinds_of(k):
    out = set()
    if k['summon']: out |= {'summon'}
    if k['wall']: out |= {'wall'}
    if k['zone']: out |= {'zone', 'rain', 'aoe'}
    if k['trap']: out |= {'trap'}
    if k['leap']: out |= {'leap'}
    if k['blink']: out |= {'blink', 'dash'}
    if k['beam'] or k['shape'] == 'line': out |= {'beam', 'proj'}
    if k['shape'] == 'cone': out |= {'cyclone', 'aoe', 'beam'}
    if k['kind'] in ('heal', 'revive', 'cleanse'): out |= {'heal', 'buff'}
    if k['kind'] in ('buff', 'tempo'): out |= {'buff', 'orbit'}
    if k['kind'] == 'debuff': out |= {'curse'}
    if k['kind'] in ('phys', 'magic'):
        if k['at'] == 'self' and k['aoe']: out |= {'nova', 'whirl'}
        elif k['aoe'] >= 2: out |= {'rain', 'aoe', 'fissure'}
        elif k['aoe']: out |= {'aoe', 'nova'}
        elif k['r'][1] <= 1: out |= {'melee', 'strike'}
        else: out |= {'proj', 'chain'}
        if k['pull']: out |= {'chain'}
    return out

def load_sources():
    d = json.load(open(VS_LIST))
    order = [c['id'] for c in d['classes']]
    src = {}
    for i in d['icons']:
        if i['type'] == 'ultimate':
            sheet, cols, cell = 'ultimates', 19, [0, order.index(i['cls'])]
        else:
            sheet, cols, cell = f"{i['cls']}_{'skills' if i['type'] == 'skill' else 'talents'}", 9 if i['type'] == 'skill' else 8, i['sheet_cell']
        key = 'vs:' + i['id']
        src[key] = dict(key=key, file=re.sub(r'[^a-z0-9_]', '_', ('vs_' + i['id']).lower()), sheet=sheet, cols=cols, cell=cell, cls=i['cls'], type=i['type'],
                        name=i['name'], el=i['element'], kind=i['kind'], w=words(i['name']), dw=words(i.get('desc', '')))
    for f in sorted(os.listdir(BM)):
        n = f[:-5]
        src['bm:' + n] = dict(key='bm:' + n, file='bm_' + n, path=os.path.join(BM, f), cls=None, type='spell', name=n, el=None, kind=None, w=words(n), dw=set())
    for k in EXCLUDE: src.pop(k, None)
    return src

def score(k, s):
    v = 0.0
    nk, ns = k['name'].lower().strip(), s['name'].lower().strip()
    if nk == ns: v += 100
    kw = words(k['name'])
    if kw and s['w']: v += 34 * len(kw & s['w']) / len(kw | s['w'])
    # a bm picture's one-word name inside the skill's words ('firebolt' in Firebolt, 'meteor' in Meteor Shower)
    if s['type'] == 'spell' and any(s['name'] in w or w in s['name'] for w in re.findall(r'[a-z]+', nk) if len(w) > 3): v += 18
    dw = words(k['desc']) | kw
    if dw and s['dw']: v += 14 * len(dw & (s['dw'] | s['w'])) / max(4, len(dw))
    e = el_of(k)
    if e and s['el']:
        v += 12 if e == s['el'] else -6 if e != 'phys' and s['el'] != 'phys' else -2
    if s['kind'] and s['kind'] in kinds_of(k): v += 10
    if s['type'] == 'talent': v -= 3
    if k['group'] in ('foe', 'lord'):
        v += DARK.get(s['cls'], 0)
        if s['el'] == 'holy' and el_of(k) != 'holy': v -= 25
    if k.get('cls'):
        if s['cls'] == k['cls']: v += 26
        if s['type'] == 'ultimate' and s['cls'] == k['cls'] and k['lvl'] >= 115: v += 40
    return v

# the dead's pictures come from the darker classes (no shining knights, lutes or pistols for a ghoul's bite)
DARK = {'necromancer': 9, 'death_knight': 9, 'carrion_witch': 8, 'barbarian': 5, 'rogue': 4, 'dragon_knight': 4, 'slime_lord': 4, 'wizard': 2,
        'arcane_sorcerer': 2, 'ranger': 1, 'totem_master': 1, 'dragoon': 0, None: 2}
NOT_FOR_FOES = {'paladin', 'lancer', 'bard', 'monk', 'gunner', 'ninja', 'boomerang_knight'}

def assign(skills, src):
    taken, pick = set(), {}
    for k in skills:
        o = OVERRIDES.get(k['id'])
        if o and o in src: pick[k['id']] = o; taken.add(o)
    # in rounds: the class skills (each from its own class, doorkeeper from the monk's and rogue's), then the rest
    def run(group, pool_of):
        pairs = []
        for k in group:
            if k['id'] in pick: continue
            for s in pool_of(k): pairs.append((score(k, s), k['id'], s['key']))
        pairs.sort(key=lambda p: -p[0])
        for v, kid, skey in pairs:
            if kid in pick or skey in taken: continue
            pick[kid] = skey; taken.add(skey)
    by = lambda g: [k for k in skills if k['group'] == g]
    vs = [s for s in src.values() if s['key'].startswith('vs:')]
    spare = ['monk', 'rogue']
    run(by('class'), lambda k: [s for s in vs if s['cls'] == k['cls'] or (k['cls'] == 'doorkeeper' and s['cls'] in spare)])
    run(by('class'), lambda k: vs)
    run(by('tree') + by('spell'), lambda k: list(src.values()))
    run(by('lord') + by('foe'), lambda k: [s for s in src.values() if s['cls'] not in NOT_FOR_FOES])
    run(by('lord') + by('foe'), lambda k: list(src.values()))
    return pick

def flat(im):
    if im.mode in ('RGBA', 'LA', 'P'):
        im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, (14, 12, 12, 255)); bg.alpha_composite(im); return bg.convert('RGB')
    return im.convert('RGB')

def cut(s, sheets):
    if 'path' in s: im = flat(Image.open(s['path']))
    else:
        if s['sheet'] not in sheets: sheets[s['sheet']] = flat(Image.open(f"{VS}/ui/skills/{s['sheet']}.png"))
        sh = sheets[s['sheet']]; c = sh.width // s['cols']; r, col = s['cell']
        im = sh.crop((col * c, r * c, col * c + c, r * c + c))
    return im.resize((PX, PX), Image.LANCZOS)

def main():
    skills = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', DUMP, ROOT]))
    src = load_sources()
    pick = assign(skills, src)
    os.makedirs(OUT, exist_ok=True)
    used, sheets = {}, {}
    for k in skills:
        s = src.get(pick.get(k['id']))
        if not s: continue
        used[s['file']] = s
    for f, s in used.items():
        p = os.path.join(OUT, f + '.webp')
        cut(s, sheets).save(p, 'WEBP', quality=84, method=6)
    for f in os.listdir(OUT):
        if f.endswith('.webp') and f[:-5] not in used: os.remove(os.path.join(OUT, f))
    ids = {k['id']: src[pick[k['id']]]['file'] for k in skills if k['id'] in pick}
    slots = {f"{k['cls']}:{k['slot']}": src[pick[k['id']]]['file'] for k in skills if k['group'] == 'class' and k['id'] in pick}
    def obj(d): return '{\n' + ''.join(f"  {json.dumps(a)}: {json.dumps(b)},\n" for a, b in sorted(d.items())) + '}'
    js = f'''// Every skill's own picture (assets/ui/skills/*.webp), keyed by skill id. Made by tools/skillicons.py from VELSCOUR's
// painted skill atlases and bm's spell pictures: run it again when skills are added or renamed. A class skill whose id
// is not here yet (renamed since) wears the picture of the skill that stood in its place in the class (BY_SLOT).
import {{ CLASSES }} from './classes.js';
const U = 'assets/ui/skills/';
export const SKILL_ICON = {obj(ids)};
export const BY_SLOT = {obj(slots)};
/** The picture for a skill (cls and slot: its class and place in the class, for a skill renamed since), or null. */
export function skillIcon(sk, cls, slot) {{
  let f = SKILL_ICON[sk?.id];
  if (!f && sk && cls == null) for (const [c, C] of Object.entries(CLASSES)) {{ const i = C.skills.findIndex((k) => k.id === sk.id); if (i >= 0) {{ cls = c; slot = i; break; }} }}
  if (!f && cls != null && slot != null) f = BY_SLOT[cls + ':' + slot];
  return f ? U + f + '.webp' : null;
}}
'''
    open(JS, 'w').write(js)
    miss = [k['id'] for k in skills if k['id'] not in pick]
    print(f"{len(skills)} skills, {len(ids)} pictured, {len(used)} pictures, missing: {miss}")
    if len(sys.argv) > 1: sheet(skills, pick, src, sys.argv[1])

def sheet(skills, pick, src, path):
    cols, cw, ch, per = 12, 112, 140, 96
    for p0 in range(0, len(skills), per):
        page(skills[p0:p0 + per], pick, src, path.replace('.png', f'_{p0 // per}.png'), cols, cw, ch)

def page(skills, pick, src, path, cols, cw, ch):
    rows = (len(skills) + cols - 1) // cols
    im = Image.new('RGB', (cols * cw, rows * ch), (20, 18, 16)); dr = ImageDraw.Draw(im)
    for i, k in enumerate(skills):
        x, y = (i % cols) * cw, (i // cols) * ch
        s = src.get(pick.get(k['id']))
        if s: im.paste(Image.open(os.path.join(OUT, s['file'] + '.webp')).convert('RGB'), (x + 8, y + 4))
        dr.text((x + 4, y + 102), (k.get('cls') or k.get('by') or k['group'])[:16], fill=(150, 140, 120))
        dr.text((x + 4, y + 116), k['name'][:18], fill=(235, 225, 200))
        dr.text((x + 4, y + 128), (s['name'] if s else '-')[:18], fill=(120, 170, 120))
    im.save(path)

if __name__ == '__main__':
    main()
