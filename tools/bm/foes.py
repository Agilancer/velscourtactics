"""Brings bm's monsters over for the kinds of foe (src/data/enemies.js) and writes their manifest entries.

python tools/bm/foes.py            copies from bm what isn't here yet, then writes the entries
python tools/bm/foes.py --no-copy  only writes the entries
python tools/bm/foes.py --again    copies everything afresh (after a change to how a body is slimmed)

bm is $BM, or ../bm, or /home/user/agilancer/bm: its files as they lie where it is checked out, else `git show origin/main:`.

bm's Tripo monsters (assets/monsters/tripo/) come rigged with their clips in the file: a family's set from Lisandra's library,
cut and slowed for each body by bm's tools/monsters/roster.py (idle, walk, run, atk1..atk5, hit, death, roar, jump; the
knights' block and bash, the harpies' fly and land, the dragonlings' breath), and the beasts with clips made for them (the
spiders, the worms, the dragons with sixty-one). A kind's first body is zombie_<kind>; the others are looks of the same
kind, zombie_<kind>_2, _3, which a pack hands out member by member (explore.js, foeKey). Their weapons are dropped by the
3D step, so the armed ones are handed bm's own from assets/gear (data/gear.js, FOE_GEAR).

Besides those (OTHER below): bm's own dead on the heroes' skeleton with clips made for them (assets/monsters/zombie: six
ghouls, the ogre, three casters), and four great beasts each with a rig and clips of its own (the Abyssal Mouth, the Bone
Hydra, the Gravehart, the crab). Where one came without a state the game needs, it is made as the body is copied (MAKE): a
flinch out of the first of its death, the crab's idle and its death.

Every body is slimmed as it is copied (tools/bm/slim.py): colour at 2048, a normal map at 1024, vertices welded, clips that
only hold the rest pose dropped; the dragons and the Abyssal Mouth keep only the clips named for them here (KEEP).

Left in bm: necromancer_f1 (a cross at her throat, on an atlas too scattered to paint it off), the goat men in gold (one
each side's: V and T), the first werewolf and flesh spider (new_creatures: superseded by the Tripo ones), zombie_rig.glb
and assets/monsters/necromancer (a rig and a first try). Re-running replaces only the keys this script writes.
"""
import io
import json
import os
import struct
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
BM = next((p for p in (os.environ.get("BM"), os.path.join(os.path.dirname(ROOT), "bm"), "/home/user/agilancer/bm") if p and os.path.isdir(p)), "")
MANIFEST = os.path.join(ROOT, "assets", "models", "manifest.json")
OUT = os.path.join(ROOT, "assets", "models", "foes")
TRIPO = "assets/monsters/tripo/"

# kind: (family, height of its first body in metres, [bm bodies]); a later body's height is scaled by bm's own heights.
# A kind's bodies keep their places (a pack's seed picks by number): add to the end of a row.
FOES = {
    "possessed": ("shambler", 1.75, ["possessed_man_1", "possessed_woman_1", "possessed_man_2", "possessed_woman_2"]),
    "spider": ("spider", 1.0, ["spider_black", "spider_red"]),
    "goblin": ("feral", 1.25, ["goblin_green_1", "goblin_red_1", "goblin_green_armored_1", "goblin_green_2", "goblin_red_2",
                               "goblin_green_armored_2", "goblin_green_3", "goblin_red_3", "goblin_red_armored_1", "goblin_red_armored_2"]),
    "plague_knight": ("knight", 1.95, ["plague_knight_black"]),
    "harpy": ("flyer", 1.8, ["harpy_undead_1", "harpy_warrior", "harpy_undead_2"]),
    "necromancer": ("caster", 1.9, ["necromancer_2"]),
    "werewolf": ("wolf", 2.3, ["werewolf_brown"]),
    "plague_giant": ("brute", 3.0, ["plague_giant_1", "plague_giant_2"]),
    "bone_golem": ("brute", 3.4, ["bone_golem"]),
    # ---- the big world's (design/world.md: the ids are fixed)
    "kobold": ("kobold", 1.3, ["kobold_1", "kobold_3"]),
    "kobold_armored": ("kobold", 1.4, ["kobold_armored_1", "kobold_armored_2", "kobold_armored_3"]),
    "child": ("shambler", 1.12, ["zombie_boy_1", "zombie_girl_1", "zombie_boy_2", "zombie_girl_2", "zombie_boy_3"]),
    "mannequin": ("stalker", 1.75, ["mannequin_1", "mannequin_2", "mannequin_3"]),
    "night_demon": ("stalker", 2.6, ["night_demon_black", "night_demon_blue", "night_demon_red"]),
    "goatman": ("goat", 2.2, ["goatman_bw", "goatman_black", "goatman_white"]),
    "werebat": ("flyer", 2.1, ["werebat"]),
    "harpy_queen": ("flyer", 2.4, ["harpy_queen"]),
    "dragonling": ("dragonling", 1.6, ["dragonling_black", "dragonling_undead"]),
    "bone_knight": ("knight", 3.4, ["skeleton_knight_giant"]),
    "red_knight": ("knight", 2.25, ["plague_knight_red"]),
    "dread_knight": ("knight", 2.05, ["velscour_knight_1", "velscour_knight_2", "velscour_knight_3", "velscour_knight_4",
                                      "velscour_knight_5", "velscour_knight_6"]),
    "dread_lancer": ("knight", 2.05, ["velscour_lancer", "velscour_lancer_2", "velscour_lancer_3"]),
    "possessed_knight": ("knight", 2.05, ["possessed_knight_1", "possessed_knight_2", "possessed_knight_3"]),
    "necro_lord": ("caster", 2.3, ["necromancer_lord", "necromancer_lord_2"]),
    "witch": ("caster", 1.8, ["necromancer_f2", "necromancer_3"]),
    "armored_giant": ("brute", 3.4, ["plague_giant_armored"]),
    "worm": ("worm", 3.4, ["worm_1", "worm_2"]),
    "flesh_demon": ("spider", 2.3, ["flesh_spider_demon"]),
    "dragon_black": ("dragon", 3.2, ["dragon_black"]),
    "dragon_green": ("dragon", 3.2, ["dragon_green"]),
    "dragon_red": ("dragon", 3.2, ["dragon_red"]),
    "dragon_undead": ("dragon", 3.2, ["dragon_undead"]),
}

WHOLE = {"bone_golem", "goblin_green_1", "goblin_green_armored_1", "goblin_red_1", "harpy_undead_1", "harpy_warrior", "necromancer_2",
         "plague_giant_1", "plague_giant_2", "plague_knight_black", "possessed_man_1", "possessed_man_2", "possessed_woman_1",
         "spider_black", "spider_red", "werewolf_brown"}

# the game's states (and the skills' own anims: pounce, sweep, slam, and the rest) -> the file's clips
BASE = {"idle": "idle", "walk": "walk", "run": "run", "attack": "atk1", "cast": "roar", "hit": "hit", "dead": "death",
        "cheer": "roar", "taunt": "roar", "jump": "jump", "pounce": "atk5", "sweep": "atk2", "slam": "atk2"}
FAMILY = {
    "shambler": {"attack": "atk2", "pounce": "atk3", "sweep": "atk1", "slam": "atk4"},          # a scratch, a dive
    "feral": {"attack": "atk1", "sweep": "atk2", "slam": "atk2"},                               # a slash, a pounce
    "wolf": {"idle": "idle3", "attack": "atk4", "sweep": "atk1", "slam": "atk2"},               # stands up; the scratch is its maul
    "knight": {"attack": "atk1", "pounce": "atk4", "sweep": "atk3", "slam": "bash", "guard": "block"},
    "flyer": {"attack": "atk2", "pounce": "atk1", "sweep": "atk3", "slam": "atk4"},             # the dive is the strike
    "caster": {"attack": "atk4", "cast": "atk1", "pounce": "atk3", "sweep": "atk5", "slam": "atk5", "cheer": "roar", "throw": "atk3"},
    "brute": {"attack": "atk1", "pounce": "atk4", "sweep": "atk3", "slam": "atk2"},
    "spider": {"attack": "atk1", "pounce": "atk5", "sweep": "atk2", "slam": "atk3", "bite": "atk1"},
    "kobold": {"attack": "atk1", "throw": "atk2", "pounce": "atk4", "sweep": "atk3", "slam": "atk5"},   # a stab, a thrown spear, a spring
    "stalker": {"attack": "atk3", "pounce": "atk2", "sweep": "atk3", "slam": "atk4", "drag": "atk5"},   # stands quite still; the embrace is its drag
    "goat": {"attack": "atk1", "pounce": "atk2", "sweep": "atk4", "slam": "atk1"},                      # the ram is its charge
    "dragonling": {"attack": "atk1", "sweep": "atk2", "slam": "atk2", "breath": "breath", "bite": "atk4"},
    # the worms have their own: lunges and a spew, and they go under and come up
    "worm": {"attack": "atk1", "bite": "atk1", "sweep": "atk2", "pounce": "atk3", "slam": "atk4", "cast": "breath", "breath": "breath",
             "burrow": "burrow", "emerge": "emerge", "revive": "emerge", "jump": None},
    # the dragons: sixty-one clips in bm; these are the ones a turn here has a state for
    "dragon": {"idle": "idle", "guard": "idle_alert", "walk": "walk", "run": "run", "attack": "claw_r", "bite": "bite", "cast": "spit",
               "breath": "breath", "sweep": "tail_whip", "spin": "tail_spin", "slam": "claw_slam", "pounce": "pounce",
               "buffet": "wing_buffet", "hit": "hit", "stunned": "stagger_loop", "dead": "death", "cheer": "roar", "taunt": "enrage",
               "revive": "get_up", "jump": "takeoff", "land": "land", "hover": "fly_hover", "fall": "knockdown", "breath2": "breath_sweep"},
}
# how fast each state plays: bm's clips are cut for a real-time fight, a turn here wants them brisk
SPEED = {"walk": 1.6, "run": 1.2, "attack": 1.5, "cast": 1.5, "hit": 1.6, "dead": 1.4, "pounce": 1.4, "sweep": 1.4, "slam": 1.4,
         "throw": 1.4, "drag": 1.4, "bite": 1.4, "breath": 1.4}
SLOW = {"brute": 1.25, "spider": 0.8, "worm": 0.8}   # the giants are slowed in bm already; the spiders' and worms' clips are short
SPEEDS = {   # a family's own, over those
    "dragon": {"walk": 1.0, "run": 1.0, "attack": 1.7, "bite": 1.6, "cast": 1.3, "breath": 1.9, "breath2": 1.9, "sweep": 1.8, "spin": 2.0,
               "slam": 1.9, "pounce": 1.7, "buffet": 1.8, "hit": 1.0, "dead": 1.6, "cheer": 1.6, "taunt": 1.6, "revive": 1.6, "jump": 1.6,
               "land": 1.6, "fall": 1.4},
}
# what else goes in a family's entries
EXTRA = {
    "dragon": {"inPlace": "root", "feet": False},      # their travel is on the bone named root (models.js inPlace)
    "worm": {"inPlace": False, "feet": False},
    "spider": {"feet": False},
}
# Clips kept in a body that comes with more than a turn-based fight has states for (the rest stay in bm).
KEEP = {
    "dragon": {"idle", "idle_alert", "walk", "run", "roar", "bite", "claw_r", "claw_slam", "pounce", "tail_whip", "tail_spin",
               "wing_buffet", "breath", "breath_sweep", "spit", "hit", "stagger_loop", "enrage", "death", "get_up", "knockdown",
               "takeoff", "land", "fly_hover"},
}

# ---- bm's other monsters: each with its own source, clips and ways.
UAL = "assets/monsters/zombie/"
# The six ghouls walk and run each their own way (bm's clips.json says how each goes).
GHOUL = {"idle": "Zombie_Idle_Loop", "walk": "walk_shamble", "run": "run_lope", "attack": "attack_rake", "cast": "Zombie_Scratch",
         "hit": "Hit_Chest", "dead": "Death01", "cheer": "attack_bite", "taunt": "Zombie_Scratch", "revive": "LayToIdle",
         "pounce": "attack_pounce", "bite": "attack_bite", "sweep": "attack_flurry", "slam": "Zombie_Scratch", "drag": "attack_bite",
         "crawl": "crawl", "fall": "Hit_Knockback"}
GHOUL_SPEED = {"walk": 1.5, "run": 1.1, "attack": 1.4, "cast": 1.5, "hit": 1.0, "dead": 1.4, "pounce": 1.4, "bite": 1.5, "sweep": 1.5,
               "slam": 1.5, "drag": 1.5, "revive": 1.6}
GAITS = [("walk_shamble", "run_lope"), ("walk_drag", "run_hobble"), ("walk_reach", "run_frenzy"), ("walk_stagger", "run_charge"),
         ("Zombie_Walk_Fwd_Loop", "run_lope"), ("walk_reach", "run_charge")]
MAGUS = {"idle": "idle", "walk": "walk", "run": "run", "attack": "bolt", "cast": "cast_hold", "throw": "lob", "hit": "hit", "dead": "death",
         "cheer": "cast_hold", "taunt": "cast_hold", "guard": "guard", "fall": "knock", "crawl": "crawl", "tend": "tend",
         "sweep": "bolt", "slam": "bolt", "pounce": "bolt"}
MAGUS_SPEED = {"walk": 1.3, "run": 1.1, "attack": 1.0, "cast": 1.2, "throw": 1.2, "hit": 1.0, "dead": 1.4}


def other():
    """key -> (bm path, file name here, manifest entry less file and from, how it is slimmed)"""
    from slim import pingpong
    o = {}
    for i in range(6):
        w, r = GAITS[i]
        o["zombie_ghoul" + ("" if i == 0 else f"_{i + 1}")] = (f"{UAL}zombie_{i + 1}.glb", f"ghoul_{i + 1}.glb", {
            "height": [1.75, 1.8, 1.7, 1.78, 1.72, 1.82][i], "lift": 0.12, "anims": {**GHOUL, "walk": w, "run": r},
            "speed": {**GHOUL_SPEED, "walk": {"walk_drag": 1.9, "walk_stagger": 1.9}.get(w, 1.5)}}, {})
    o["zombie_ogre"] = (UAL + "zombie_ogre.glb", "ogre.glb", {
        "height": 2.9, "lift": 0.12, "anims": {**GHOUL, "walk": "walk_shamble", "run": "run_lope", "attack": "Zombie_Scratch",
                                                 "slam": "attack_rake", "cheer": "Zombie_Scratch"},
        "speed": {**GHOUL_SPEED, "walk": 1.2, "run": 0.9, "attack": 1.2, "slam": 1.1, "sweep": 1.2, "pounce": 1.1}, "girth": 1.6}, {})
    for key, src, h in (("zombie_evil_wizard", "evil_wizard", 1.85), ("zombie_evil_wizard_2", "necromancer", 1.85),
                        ("zombie_evil_wizard_3", "zombie_necromancer", 1.85)):
        o[key] = (f"{UAL}{src}.glb", {"necromancer": "magus_necromancer"}.get(src, src) + ".glb",
                  {"height": h, "lift": 0.12, "anims": dict(MAGUS), "speed": dict(MAGUS_SPEED)}, {})
    lib = {"intimidating roar.001": "roar", "cast_a_spell.001": "cast", "Pounce on an enemy violently attacking them.001": "pounce",
           "2 handed fancy spell casting with waving arms..001": "spell", "Pointing at an enemy.001": "point",
           "complain_02.001": "complain", "Starts to hover.001": "hover", "jump_down.001": "jump"}
    o["zombie_abyssal_mouth"] = ("assets/monsters/new_creatures/abyssal_mouth.glb", "abyssal_mouth.glb", {
        "height": 3.6, "inPlace": True, "lift": 0.14,
        "anims": {"idle": "idle", "walk": "walk", "run": "run", "attack": "attack", "cast": "cast", "hit": "hit", "dead": "death",
                  "cheer": "roar", "taunt": "complain", "pounce": "pounce", "bite": "pounce", "slam": "spell", "sweep": "attack",
                  "drag": "point", "jump": "jump", "hover": "hover"},
        "speed": {"walk": 1.3, "run": 1.1, "attack": 1.4, "cast": 1.5, "hit": 1.0, "dead": 1.3, "pounce": 1.5, "bite": 1.5, "slam": 1.6,
                  "drag": 1.5}},
        {"keep": {"idle", "walk", "run", "attack", "death", *lib}, "rename": lib, "make": [pingpong("hit", "death", 0, 0.3)]})
    o["zombie_bone_hydra"] = ("assets/monsters/bone_hydra/bone_hydra.glb", "bone_hydra.glb", {
        "height": 3.2, "lift": 0.12, "feet": False,
        "anims": {"idle": "idle", "walk": "walk_lumber", "run": "run_lumber", "attack": "attack_bite", "bite": "attack_triple_bite",
                  "cast": "attack_fire_cone", "breath": "attack_fire_cone", "breath2": "attack_fire_sweep", "breath3": "attack_fire_triple",
                  "sweep": "attack_tail_sweep", "slam": "attack_stomp", "pounce": "attack_claw", "hit": "hurt", "dead": "death",
                  "cheer": "taunt_roar", "taunt": "taunt_bicker", "jump": "jump", "stalk": "walk_stalk", "charge": "run_charge"},
        "speed": {"walk": 1.2, "run": 1.0, "attack": 1.4, "bite": 1.5, "cast": 1.6, "breath": 1.6, "breath2": 1.6, "breath3": 1.6,
                  "sweep": 1.5, "slam": 1.5, "pounce": 1.5, "hit": 1.2, "dead": 1.3, "taunt": 1.4}}, {})
    o["zombie_gravehart"] = ("assets/monsters/gravehart/gravehart.glb", "gravehart.glb", {
        "height": 2.6, "lift": 0.12, "feet": False,
        "anims": {"idle": "idle", "walk": "walk_roam", "run": "run_gallop", "attack": "attack_swipe", "bite": "attack_bite",
                  "pounce": "attack_pounce", "slam": "attack_antler_charge", "charge": "attack_antler_charge", "sweep": "attack_swipe",
                  "cast": "taunt_bellow", "hit": "hit", "dead": "death", "cheer": "taunt_thrash", "taunt": "taunt_bellow", "jump": "jump",
                  "stalk": "walk_prowl", "lope": "run_lope"},
        "speed": {"walk": 1.2, "run": 1.0, "attack": 1.5, "bite": 1.4, "pounce": 1.5, "slam": 1.9, "charge": 1.9, "sweep": 1.5,
                  "cast": 1.6, "hit": 1.0, "dead": 1.2, "taunt": 1.6}},
        {"make": [pingpong("hit", "death", 0, 0.3)]})
    o["zombie_crab"] = ("assets/monsters/crab_monster/crab_monster.glb", "crab.glb", {
        "height": 1.1, "lift": 0.12, "feet": False,
        "anims": {"idle": "idle", "walk": "walk_skitter", "run": "run_scuttle", "attack": "attack_claw", "bite": "attack_bite",
                  "slam": "attack_slam", "sweep": "attack_claw", "pounce": "jump", "cast": "attack_bite", "hit": "hit", "dead": "death",
                  "cheer": "attack_slam", "taunt": "attack_slam", "jump": "jump", "stalk": "walk_stalk"},
        "speed": {"walk": 1.0, "run": 1.0, "attack": 1.5, "bite": 1.5, "slam": 1.5, "sweep": 1.5, "pounce": 1.4, "cast": 1.5,
                  "cheer": 1.2}},
        {"make": [crab_death, pingpong("hit", "death", 0, 0.22), pingpong("idle", "attack_bite", 0, 0.3, stretch=5)]})
    return o


# ---- the crab's death, which bm never gave it: the body drops between its legs and tilts, the legs splay to keep their
# feet where they stood, the pincers fall. Worked out on the rig as it stands at rest.
def _qmul(a, b):
    import numpy as np
    ax, ay, az, aw = a
    bx, by, bz, bw = b
    return np.array([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
                     aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz])


def _qrot(q, v):
    import numpy as np
    u = np.array(q[:3])
    return v + 2 * np.cross(u, np.cross(u, v) + q[3] * v)


def _axis(axis, ang):
    import numpy as np
    a = np.array(axis, float)
    a /= np.linalg.norm(a)
    return np.array([*(a * np.sin(ang / 2)), np.cos(ang / 2)])


def crab_death(j, clips):
    import numpy as np
    nodes = j["nodes"]
    par = {c: i for i, n in enumerate(nodes) for c in n.get("children", [])}
    idx = {n.get("name"): i for i, n in enumerate(nodes)}
    T = {i: np.array(n.get("translation", [0, 0, 0]), float) for i, n in enumerate(nodes)}
    R = {i: np.array(n.get("rotation", [0, 0, 0, 1]), float) for i, n in enumerate(nodes)}

    def world(i, rot):                       # (position, rotation) of node i with local rotations `rot`
        chain = []
        while i is not None:
            chain.append(i)
            i = par.get(i)
        p, q = np.zeros(3), np.array([0, 0, 0, 1.0])
        for n in reversed(chain):
            p = p + _qrot(q, T[n])
            q = _qmul(q, rot[n])
        return p, q

    def turned(rot, i, qw):                  # node i turned by qw in the world
        pq = world(par[i], rot)[1]
        inv = np.array([-pq[0], -pq[1], -pq[2], pq[3]])
        out = dict(rot)
        out[i] = _qmul(_qmul(_qmul(inv, qw), pq), rot[i])
        return out

    cog = idx["cog"]
    drop, up = 0.27, np.array([0, 1.0, 0])
    legs = [n for n in idx if n and n.endswith("_1") and ("_leg" in n)]
    pose = dict(R)
    # the body tilts: a roll and a little pitch, about the world's axes
    pose = turned(pose, cog, _qmul(_axis([0, 0, 1], 0.16), _axis([1, 0, 0], -0.1)))
    for name in legs:
        a = idx[name]
        tip = idx[name[:-1] + "4"]
        best, ba = 1e9, 0
        p0 = world(a, R)[0]
        t0 = world(tip, R)[0]
        out = (t0 - p0) * np.array([1, 0, 1])
        ax = np.cross(up, out)
        if np.linalg.norm(ax) < 1e-6:
            continue
        for ang in np.linspace(0, 1.3, 40):                   # the angle that leaves the foot at the height it stood at
            for sgn in (1, -1):
                tr = turned(pose, a, _axis(ax, sgn * ang))
                y = world(tip, tr)[0][1] - drop
                if abs(y - t0[1]) < best:
                    best, ba = abs(y - t0[1]), sgn * ang
        pose = turned(pose, a, _axis(ax, ba))
    for name in ("L_pincer_1", "R_pincer_1", "L_fang_1", "R_fang_1"):       # and what it held up, falls
        a = idx[name]
        p0, t0 = world(a, R)[0], world(idx[name[:-1] + "3"], R)[0]
        ax = np.cross(up, (t0 - p0) * np.array([1, 0, 1]))
        if np.linalg.norm(ax) > 1e-6:
            pose = turned(pose, a, _axis(ax, 0.5))
    times = np.array([0, 0.12, 0.3, 0.55, 0.8, 1.2], np.float32)
    k = np.array([0, -0.12, 0.25, 0.8, 1.04, 1.0])              # a start upward, the drop, a settle
    chans = []
    for i in range(len(nodes)):
        if i not in pose or np.abs(pose[i] - R[i]).max() < 1e-6:
            continue
        q1 = pose[i] if np.dot(pose[i], R[i]) >= 0 else -pose[i]
        v = np.array([(R[i] + (q1 - R[i]) * max(0, x)) for x in k])
        v /= np.linalg.norm(v, axis=1)[:, None]
        chans.append({"node": i, "path": "rotation", "interp": "LINEAR", "t": times, "v": v.astype(np.float32), "type": "VEC4"})
    local_up = _qrot(np.array([-1, -1, -1, 1]) * world(par[cog], R)[1], up)   # the world's up, in the frame the body is placed in
    v = np.array([T[cog] - local_up * drop * x for x in k])
    chans.append({"node": cog, "path": "translation", "interp": "LINEAR", "t": times, "v": v.astype(np.float32), "type": "VEC3"})
    return {"name": "death", "chans": chans}


# Marks painted off a body's colour and normal maps as it's copied (the V and T rule: a cross is Tessariel's), in pixels of
# a 1024 map. disc: x, y, r, blurred to a plain stud; box: x0, y0, x1, y1, its fine lines smoothed away.
PAINT = {
    "plague_knight_black": [   # crosses in the four shoulder and belt roundels, a long one down the tabard, a small one behind,
        ("disc", 306, 55, 15), ("disc", 33, 77, 13), ("disc", 17, 155, 13), ("disc", 340, 209, 14),   # and a saltire
        ("box", 418, 398, 497, 522), ("box", 942, 452, 970, 496), ("box", 984, 480, 1006, 502),       # knotted on the chest
        ("box", 372, 300, 488, 362),
    ],
}


def paint(pic, marks):
    import numpy as np
    from scipy import ndimage
    a = np.asarray(pic.convert("RGB"), dtype=np.float32)
    k = a.shape[1] / 1024
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    out = a.copy()
    soft = np.stack([ndimage.gaussian_filter(a[..., c], 7 * k) for c in range(3)], -1)
    flat = np.stack([ndimage.gaussian_filter(ndimage.median_filter(a[..., c], size=max(3, int(11 * k))), 1.5 * k) for c in range(3)], -1)
    for m in marks:
        if m[0] == "disc":
            _, x, y, r = (v * k if i else v for i, v in enumerate(m))
            d = np.hypot(xx - x, yy - y)
            w = np.clip((r + 3 * k - d) / (3 * k), 0, 1)[..., None]
            src = soft
        else:
            _, x0, y0, x1, y1 = (v * k if i else v for i, v in enumerate(m))
            e = np.minimum.reduce([xx - x0, x1 - xx, yy - y0, y1 - yy])
            w = np.clip(e / (4 * k), 0, 1)[..., None]
            src = flat
        out = out * (1 - w) + src * w
    from PIL import Image
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8))


def repaint(path, marks):
    """Paints marks off the colour and normal pictures inside a .glb, rewriting its binary chunk."""
    swap_pictures(path, lambda pics: {role: paint(pic, marks) for role, pic in pics.items()})


def swap_pictures(path, fn):
    """Rewrites a .glb's colour, normal and metal-roughness pictures: fn({'color': Image, 'normal': Image, 'rough': Image})
    -> the same, changed. (A mark left on the roughness map still shows, as a shape in the sheen.)"""
    from PIL import Image
    b = open(path, "rb").read()
    jl = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + jl])
    bl = struct.unpack("<I", b[20 + jl:24 + jl])[0]
    blob = b[28 + jl:28 + jl + bl]
    m = j["materials"][0]
    refs = {"color": m["pbrMetallicRoughness"].get("baseColorTexture"), "normal": m.get("normalTexture"),
            "rough": m["pbrMetallicRoughness"].get("metallicRoughnessTexture")}
    pics, where = {}, {}
    for role, ref in refs.items():
        if not ref:
            continue
        img = j["images"][j["textures"][ref["index"]]["source"]]
        bv = j["bufferViews"][img["bufferView"]]
        o = bv.get("byteOffset", 0)
        pics[role] = Image.open(io.BytesIO(blob[o:o + bv["byteLength"]])).convert("RGB")
        where[role] = img
    new = {}
    for role, pic in fn(pics).items():
        img = where[role]
        buf = io.BytesIO()
        pic.save(buf, "JPEG", quality=92)
        new[img["bufferView"]] = buf.getvalue()
        img["mimeType"] = "image/jpeg"
    out = bytearray()
    for i, bv in enumerate(j["bufferViews"]):
        o = bv.get("byteOffset", 0)
        data = new.get(i) or blob[o:o + bv["byteLength"]]
        out += b"\0" * (-len(out) % 4)
        bv["byteOffset"], bv["byteLength"] = len(out), len(data)
        out += data
    out += b"\0" * (-len(out) % 4)
    j["buffers"][0]["byteLength"] = len(out)
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * (-len(js) % 4)
    total = 12 + 8 + len(js) + 8 + len(out)
    open(path, "wb").write(struct.pack("<III", 0x46546C67, 2, total) + struct.pack("<II", len(js), 0x4E4F534A) + js
                           + struct.pack("<II", len(out), 0x004E4942) + bytes(out))


def bm_read(path):
    full = os.path.join(BM, path)
    if os.path.isfile(full):
        return open(full, "rb").read()
    return subprocess.run(["git", "-C", BM, "show", "origin/main:" + path], check=True, capture_output=True).stdout


def rehip(j, clips):
    """zombie_girl_2's armature sits half a metre under the floor and her hips that much higher, but her clips move the hips
    as if they stood their whole height off the ground: she sank through the floor to die. Their travel is brought back to
    the height they really stand at."""
    arm = next(n for n in j["nodes"] if n.get("name") == "Armature")
    hips = next(i for i, n in enumerate(j["nodes"]) if (n.get("name") or "").endswith("Hips"))
    up, rest = -arm["translation"][1], j["nodes"][hips]["translation"][1]
    k = (rest - up) / rest
    for c in clips:
        for ch in c["chans"]:
            if ch["node"] == hips and ch["path"] == "translation":
                ch["v"] = ch["v"] * k
                ch["v"][:, 1] += up
    return []


HOW = {"zombie_girl_2": {"make": [rehip]}}


def bring(path, dest, family=None, how=None):
    """One of bm's bodies, slimmed, to dest."""
    import tempfile
    from slim import slim
    how = dict(how or HOW.get(os.path.basename(path)[:-4]) or {})
    if family in KEEP:
        how.setdefault("keep", KEEP[family])
    body = os.path.basename(path)[:-4]
    if body in PAINT:
        how["paint"] = lambda pics: {role: paint(pic, PAINT[body]) for role, pic in pics.items()}
    with tempfile.NamedTemporaryFile(suffix=".glb", delete=False) as f:
        f.write(bm_read(path))
    try:
        slim(f.name, dest, **how)
    finally:
        os.unlink(f.name)


def main():
    copy, again = "--no-copy" not in sys.argv, "--again" in sys.argv
    roster = json.loads(bm_read(TRIPO + "roster.json")) if BM else {}
    os.makedirs(OUT, exist_ok=True)
    raw = open(MANIFEST, "rb").read()
    nl = "\r\n" if b"\r\n" in raw else "\n"
    man = json.loads(raw.decode("utf-8"))
    keys = set()
    # --again leaves the first sixteen as they are: they came over whole, before bodies were slimmed, and are in the repo so
    first_batch = set(os.listdir(OUT)) if not again else {f for f in os.listdir(OUT) if f[:-4] in WHOLE}
    for kind, (fam, height, bodies) in FOES.items():
        anims = {**BASE, **FAMILY[fam]}
        have = set((roster.get(bodies[0]) or {}).get("clips") or {}) or None
        first = (roster.get(bodies[0]) or {}).get("height") or height
        for i, body in enumerate(bodies):
            dest = os.path.join(OUT, body + ".glb")
            if copy and body + ".glb" not in first_batch:
                bring(f"{TRIPO}{body}.glb", dest, fam)
            key = "zombie_" + kind + ("" if i == 0 else f"_{i + 1}")
            keys.add(key)
            mine = (KEEP.get(fam) or set((roster.get(body) or {}).get("clips") or {})) or have
            k = (roster.get(body) or {}).get("height", first) / first
            speed = {s: round(v * SLOW.get(fam, 1), 2) for s, v in SPEED.items()}
            speed = {s: v for s, v in {**speed, **SPEEDS.get(fam, {})}.items() if s in anims and anims[s]}
            man[key] = {
                "file": f"foes/{body}.glb",
                "from": f"bm {TRIPO}{body}.glb",
                "height": round(height * k, 3),
                "inPlace": True,
                "lift": 0.12,
                "anims": {s: c for s, c in anims.items() if c and (not mine or c in mine)},
                "speed": speed,
                **EXTRA.get(fam, {}),
            }
    for key, (src, name, entry, how) in other().items():
        if copy and name not in first_batch:
            bring(src, os.path.join(OUT, name), None, how)
        keys.add(key)
        man[key] = {"file": "foes/" + name, "from": "bm " + src, **entry}
    for key in [k for k, v in man.items() if str(v.get("from", "")).startswith("bm assets/monsters/") and k not in keys]:
        del man[key]
    open(MANIFEST, "w", encoding="utf-8", newline=nl).write(json.dumps(man, indent=2, ensure_ascii=False) + "\n")
    print(f"{len(keys)} bm monsters in the manifest")


if __name__ == "__main__":
    main()
