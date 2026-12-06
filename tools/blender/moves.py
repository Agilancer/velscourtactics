"""Every figure's Mixamo takes: the moves, which class does which, and the run that bakes them into clip banks.

Inside Blender, after retarget.py and mixamo.py (docs/MODELS.md section 13):

    exec(open(r"<repo>/tools/blender/moves.py").read())
    make("paladin_m_v2", "paladin_m", "paladin")      # builds, takes, writes assets/models/clips/mx/paladin_m.*

Then `python tools/mx_manifest.py` puts each bank's states into assets/models/manifest.json.

A move is a stretch of one source clip: (clip, from, to, blow, options) in real seconds, the blow being when it lands
(a list for a combo: every blow after the first is a hit of its own). Options go to Target.take (at: the frame the
first blow lands on; post: how fast what follows the blow plays; travel: how much of the lunge to keep; rise: how much
of a leap's lift; mirror: the clip done left for right; keep: bones left as the idle has them, 'R' or 'L' for an arm, 'S' the spine;
sides: the hands that hold their gear in the Mixamo fist) or are read here, each turning a hand so what it holds points somewhere of its own:
    up      'R', 'L' or 'RL': held up out of the fist. A staff, a bow or a pistol stands (the pistol's barrel is along the
            knuckles, so it points level at the foe); a blade or an axe stands when the forearm is raised and points
            ahead and down when the arm hangs, so it never lies across the body.
    level   the spear held out level at the foe through the whole take.
    down    the spear driven point down as the blow lands (a leap's landing).
    strike  'R' or 'L': a mace or an axe turned about the blow so its head leads ahead and down at the foe (a chop's
            fist comes down by the hip, where the Mixamo fist would hang the head straight down at the floor).
    shield  (the lancer) the shield's face turned to the front as the blow lands.
    lift    (the lancer) degrees the level lance is raised, its point at a foe's chest from a low landing.
    chest   w: the chest held turned as the stance has it, in the world, w of the way, whatever the hips do. With keep
            'RLS' the whole upper body is the stance's and the legs, the hips and the head the take's: a lute played
            across the body stays across it through a jig, where kept against hips that stand up out of a crouched
            stance it would tip back with them, the neck up through the face.
    tilt    (forward, sweep) degrees: the spine pitched forward (back, if less than 0: a shot sent up in an arc) through the
            take, and swung from right to left across the blow (a fan of arrows).
The lancer's lance and shield are the manifest's own props, not gear: every take holds the lance up (level at the foe
in a thrust) and the shield's face out, by Target.hold.

Each class names its moves by state. The states are the game's: <basic>_1, _2, _3 (the plain blow, from level 1, 5 and
10: game/party.js basicTier), sk_<skill id> (game/battle.js plays a skill's own move where the figure has one), cheer
(the fight won), taunt (after a kill), and any of the rest (revive, attack...). A cheer or taunt of an armed class holds
its weapon up unless it says otherwise.
"""
import os, math
from mathutils import Vector, Quaternion, Matrix

REPO = globals().get('REPO') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(SHOTS))))
BANKS = os.path.join(REPO, 'assets', 'models', 'clips', 'mx')

MOVES = {
    # one-handed blade or mace, a shield on the other arm (the sword and shield pack)
    'slash':      ('sns:sword and shield slash', 0.25, 1.6, 0.73, {}),
    'slash5':     ('sns:sword and shield slash (5)', 0.25, 1.5, 0.70, {}),
    'slash3':     ('sns:sword and shield slash (3)', 0.4, 1.32, 1.17, {'at': 13}),   # the blow as the head clears the body, cut before the re-raise
    'rising':     ('sns:sword and shield slash (4)', 0.8, 2.6, 1.7, {'at': 10, 'travel': 0.3}),
    'lunge':      ('sns:sword and shield attack (2)', 0.15, 1.5, 0.76, {'travel': 0.35}),
    'lunge3':     ('sns:sword and shield attack (3)', 0.25, 2.0, 0.93, {'at': 9, 'travel': 0.35}),
    'leapcut':    ('sns:sword and shield attack', 0.5, 2.6, 1.43, {'at': 11, 'travel': 0.35}),
    'jab2':       ('sns:sword and shield attack (4)', 0.1, 1.1, [0.33, 0.57], {}),
    # (cut before the closing leap, so it ends on the tile)
    'snscombo':   ('sns:sword and shield slash (2)', 0.5, 3.3, [0.83, 1.53, 3.07], {'travel': 0.25}),
    'snskick':    ('sns:sword and shield kick', 0.1, 1.4, 0.55, {}),
    'snscast':    ('sns:sword and shield casting', 1.2, 3.3, 2.13, {'at': 12}),
    'snscast_l':  ('sns:sword and shield casting', 2.08, 3.3, 2.13, {'at': 5}),    # from after the overhead lift: down to the ground
    'snslift':    ('sns:sword and shield casting', 0.3, 1.8, 1.6, {'at': 14, 'hold': 12}),   # the overhead lift alone, held at the top
    'snscast2':   ('sns:sword and shield casting (2)', 0.0, 1.25, 0.3, {}),
    'powerup':    ('sns:sword and shield power up', 0.0, 2.9, 0.65, {'at': 12, 'blend_out': 10}),
    'block':      ('sns:sword and shield block', 0.0, 1.0, 0.4, {'at': 10, 'hold': 10}),
    # heavy one-handed blows (the axe pack) and the two-handed great sword
    'chop':       ('axe:standing melee attack downward', 0.35, 2.2, 1.03, {'at': 10}),
    'smite':      ('axe:standing melee attack downward', 0.35, 2.2, 1.13, {'at': 11}),    # landing low, at the waist
    # the first blow of a combo alone: cocked over the shoulder, brought down across the body to land low in front
    'diag':       ('axe:standing melee combo attack ver. 3', 0.6, 1.8, 1.23, {'at': 10}),
    'slash3l':    ('sns:sword and shield slash (3)', 0.6, 1.32, 1.17, {'at': 12}),          # from past the visor
    'cleave':     ('axe:standing melee attack horizontal', 0.55, 2.3, 1.23, {'at': 10}),
    'backhand':   ('axe:standing melee attack backhand', 0.6, 2.4, 1.27, {'at': 10}),
    # the backhand cut before it carries on round and the back comes to the foe, the hips held to the foe
    'backhand_s': ('axe:standing melee attack backhand', 0.6, 1.9, 1.27, {'at': 10, 'face': 1.0, 'face_from': 'idle'}),
    'spinhigh':   ('axe:standing melee attack 360 high', 0.5, 2.5, 1.33, {'at': 12}),
    'spinlow':    ('axe:standing melee attack 360 low', 0.5, 2.2, 1.2, {'at': 11}),
    'combo2':     ('axe:standing melee combo attack ver. 3', 0.6, 3.0, [1.23, 2.2], {'at': 10}),
    'combo3':     ('axe:standing melee combo attack ver. 2', 0.6, 3.7, [1.17, 2.03, 3.3], {'at': 10}),   # (cut before the re-raise)
    'axecombo':   ('axe:standing melee combo attack ver. 1', 1.7, 4.1, [2.5, 3.67], {'at': 10, 'travel': 0.3}),
    'runjump':    ('axe:standing melee run jump attack', 0.9, 3.3, 2.13, {'at': 14, 'travel': 0.3}),
    'runjump_o':  ('axe:standing melee run jump attack', 0.9, 3.3, 2.25, {'at': 15, 'travel': 0.3}),   # the blow on the landing
    # the same run jump as a bound in plate: a third of the lift, cut just after it lands, before the squat
    'bound':      ('axe:standing melee run jump attack', 0.9, 2.3, 2.13, {'at': 14, 'travel': 0.3, 'rise': 0.33}),
    'kick':       ('axe:standing melee attack kick ver. 1', 0.2, 1.8, 0.78, {'at': 9}),
    'greatcombo': ('Great Sword Slash', 0.5, 3.9, [0.97, 2.1, 3.2], {'at': 10, 'travel': 0.25}),
    'greatone':   ('Great Sword Slash', 0.3, 1.7, 1.15, {'at': 14, 'travel': 0.2, 'face': 0.7}),     # overhead and down, before it turns
    'jumpslam':   ('Jump Attack', 0.25, 3.1, 2.2, {'at': 22, 'travel': 0.15}),
    'slash2':     ('sns:sword and shield slash (2)', 0.62, 1.4, 0.83, {'at': 8}),
    'gsblock':    ('Great Sword Blocking', 0.0, 0.62, 0.4, {'at': 10, 'hold': 14}),
    # the bow (Shooting Arrow: a hand to the quiver 0.3-1.4, nocked by 2.4, at full draw 3.0-5.0, loosed at 5.1; the
    # long still draw is cut down by skip)
    'shoot':      ('Shooting Arrow', 0.3, 2.3, 1.45, {'at': 14, 'up': 'L', 'sides': 'L'}),
    'sa_nock':    ('Shooting Arrow', 2.6, 5.8, 5.1, {'at': 12, 'skip': (3.1, 4.85)}),
    'sa_full':    ('Shooting Arrow', 1.2, 5.8, 5.1, {'at': 18, 'skip': (3.1, 4.85)}),
    'sa_snap':    ('Shooting Arrow', 4.5, 5.8, 5.1, {'at': 8, 'blend_in': 5, 'post': 1.3}),
    'sa_long':    ('Shooting Arrow', 2.6, 5.8, 5.1, {'at': 26, 'skip': (3.5, 4.7), 'post': 0.8}),
    'sa_sky':     ('Shooting Arrow', 4.4, 5.6, 5.1, {'at': 12, 'blend_in': 6}),
    'overdraw':   ('Standing Aim Overdraw', 0.2, 2.2, 1.0, {'at': 12, 'blend_in': 6}),
    # spells (the throw: its blow on the release, and the hips held to the foe through the wind-up's turn away)
    'fireball':   ('Fireball', 1.1, 3.2, 2.42, {'at': 12, 'face': 1.0, 'face_from': 'idle'}),
    'fireball_q': ('Fireball', 1.7, 3.0, 2.42, {'at': 8, 'post': 1.3, 'face': 1.0, 'face_from': 'idle'}),
    'thrust2h':   ('Standing 2H Magic Attack 01', 0.4, 2.4, 1.6, {'at': 14}),     # the blow at full reach
    'twohand':    ('Two Hand Spell Casting', 0.3, 2.6, 1.65, {'at': 14}),
    'twohand_g':  ('Two Hand Spell Casting', 0.3, 2.6, 1.85, {'at': 14}),     # the arm out at the blow (a pistol aimed)
    'twohand_a':  ('Two Hand Spell Casting', 0.2, 1.5, 0.95, {'at': 10}),
    'twohand_b':  ('Two Hand Spell Casting', 2.0, 3.6, 2.83, {'at': 12}),
    # fists, knees and feet
    'boxing':     ('Fist Fight A', 1.3, 4.0, [1.75, 2.7, 3.47], {'at': 8}),
    'boxing_n':   ('Fist Fight A', 1.3, 4.0, [1.9, 2.8, 3.55], {'at': 10}),      # each blow on the hand's release (a star thrown)
    'kneecombo':  ('Flying Knee Punch Combo', 0.2, 1.7, [0.87, 1.5], {'at': 10, 'travel': 0.3}),
    'frontkick':  ('Standing Melee Attack Kick Ver. 2', 0.2, 1.6, 0.8, {'at': 9}),
    # knives
    'stab':       ('Stabbing', 0.3, 1.9, 0.92, {'mirror': True}),                 # the blow at full reach
    'twinstab':   ('Double Dagger Stab', 0.9, 2.8, [1.37, 2.23], {}),
    'brutal':     ('Brutal Assassination', 2.7, 4.6, 3.45, {'at': 10}),
    'stealth':    ('Stealth Assassination', 4.7, 6.6, 5.5, {'at': 12}),
    'vault':      ('Jumping Over Into Combat', 2.0, 4.6, 3.45, {'at': 14, 'travel': 0.3}),
    'vault_s':    ('Jumping Over Into Combat', 2.0, 4.1, 3.6, {'at': 15, 'travel': 0.3}),    # the blow on the landing, cut after it
    # rejoicing and goading
    'battlecry':  ('Standing Taunt Battlecry', 0.0, 2.6, 0.6, {'at': 8}),
    'roar':       ('Standing Taunt Battlecry', 0.9, 3.4, 2.1, {'at': 14, 'hold': 8}),    # its second half: the arm flung out, held
    'chestthump': ('axe:standing taunt chest thump', 0.2, 2.6, 0.83, {'at': 10}),
    'excited':    ('Excited', 0.0, 3.2, 1.1, {'at': 14}),          # (its first arm flung up)
    'thankful':   ('Thankful', 0.0, 2.9, 0.6, {'at': 12}),
    'kiss':       ('Kiss', 0.3, 4.3, 3.9, {'at': 60}),
    'kiss_q':     ('Kiss', 0.8, 4.0, 3.3, {'at': 24}),           # the hand to the lips and the kiss blown, brisker
    'lookover':   ('Look Over Shoulder', 0.2, 3.4, 1.6, {'at': 14, 'hold': 10}),
    'yell':       ('Yelling While Standing', 0.4, 2.8, 0.8, {'at': 10}),
    'pump':       ('Excited', 0.3, 1.6, 0.9, {'at': 12, 'hold': 6}),
    'jump':       ('Jump', 0.2, 2.2, 1.2, {'at': 16}),
    'leap_up':    ('axe:standing jump', 0.1, 2.0, 1.0, {'at': 14}),     # a hop, the weapon flung up overhead at the top
    'yell_big':   ('Yelling While Standing', 0.6, 3.8, 1.8, {'at': 14, 'post': 1.3}),   # leant back, both arms up
    'sitting':    ('Sitting', 0.0, 2.6, 1.2, {'at': 18, 'blend_in': 10, 'hold': 12, 'blend_out': 12}),
    'catwalk':    ('Catwalk Walk Forward HighKnees', 0.0, 1.5, 0.4, {'at': 9}),
    'entrybow':   ('Entry', 1.0, 5.8, 3.0, {'at': 30, 'post': 1.2}),
    'equip':      ('Unarmed Equip Over Shoulder', 0.2, 2.0, 0.9, {'at': 13}),
    # a blade drawn, flourished and put away (the hand keeps it: it ends at the hip, or point down)
    'drawsword':  ('Draw Sword 1', 0.0, 0.6, 0.45, {'at': 10, 'hold': 12, 'up': ''}),
    'sheathe':    ('Sheathing Sword', 0.0, 1.7, 0.5, {'at': 11, 'up': ''}),
    'sheath1':    ('sns:sheath sword 1', 0.0, 1.55, 0.5, {'at': 11, 'up': ''}),
    'sheath2':    ('sns:sheath sword 2', 0.0, 1.0, 0.4, {'at': 9, 'up': ''}),
    # held poses, a cheer's own or to end one on (a single frame each, held)
    'pose_m':     ('Male Standing Pose', 0.0, 0.02, 0.01, {'at': 10, 'hold': 30}),
    'pose_f':     ('Female Standing Pose', 0.0, 0.02, 0.01, {'at': 10, 'hold': 30}),
    'pose_f2':    ('! Female Standing Pose', 0.0, 0.02, 0.01, {'at': 10, 'hold': 30}),
    'pose_dyn':   ('Female Dynamic Pose', 0.0, 0.02, 0.01, {'at': 10, 'hold': 30}),
    # the dead
    'bite':       ('Zombie Neck Bite', 0.4, 2.6, 1.05, {'at': 10}),
    'rise':       ('Zombie Stand Up', 1.6, 3.85, 3.3, {'at': 40, 'blend_in': 1}),
    # the Universal Animation Library (ual.py; ual:Spell_Cast and the other composites are ual.py's compose). With a
    # blend_in of its own a move's `at` still counts from the take's first frame: blend_in + the frames to the blow
    # (bake adds a lead-in's own frames to it)
    # a pistol: raised from the low ready to the aim, held a beat, fired (kick: the forearm thrown up, bake's _kick), held,
    # lowered
    'pistol':     ('ual:Pistol_Shoot', 0.0, 0.63, 0.04, {'at': 7, 'blend_in': 6, 'first': ('ual:Pistol_Aim_Neutral', 0.0, 0.17, 0.7), 'hold': 6, 'blend_out': 10, 'sides': 'R', 'kick': 16}),
    'pistol_hip': ('ual:Pistol_Shoot', 0.0, 0.63, 0.04, {'at': 5, 'blend_in': 4, 'hold': 3, 'blend_out': 9, 'sides': 'R', 'kick': 16}),
    'pistol2':    ('ual:Pistol_Twice', 0.0, 1.05, [0.04, 0.46], {'at': 7, 'blend_in': 6, 'first': ('ual:Pistol_Aim_Neutral', 0.0, 0.17, 0.8), 'hold': 5, 'blend_out': 10, 'sides': 'R', 'kick': 16}),
    'pistol_aim': ('ual:Pistol_Shoot', 0.0, 0.63, 0.04, {'at': 9, 'blend_in': 8, 'first': ('ual:Pistol_Aim_Neutral', 0.0, 0.17, 0.27), 'hold': 10, 'blend_out': 10, 'sides': 'R', 'kick': 16}),
    'fan':        ('ual:Pistol_Fan', 0.0, 1.83, [0.04, 0.34, 0.64, 0.94, 1.24], {'at': 7, 'blend_in': 6, 'first': ('ual:Pistol_Aim_Neutral', 0.0, 0.17, 0.8), 'hold': 4, 'blend_out': 10, 'sides': 'R', 'kick': 16}),
    # the fan from the hip: no raise to the aim, the five shots fanned across them low (bullet hell)
    'fan_hip':    ('ual:Pistol_Fan', 0.0, 1.83, [0.04, 0.34, 0.64, 0.94, 1.24], {'at': 5, 'blend_in': 4, 'hold': 4, 'blend_out': 10, 'sides': 'R', 'kick': 12}),
    'lower':      ('ual:Pistol_Aim_Down', 0.0, 0.6, 0.3, {}),        # the pistol let down, muzzle to the ground
    'reload':     ('ual:Pistol_Reload', 0.0, 1.67, 0.9, {'at': 22, 'blend_in': 6, 'sides': 'R'}),
    # a recoil that rocks the body back a step (a shotgun's, a rail's): the shot, then the knockback's first half
    'kick_back':  ('ual:Hit_Knockback', 0.05, 0.6, 0.05, {}),
    # hands at work: a lob, a spell raised and loosed off the free hand, things set in the ground, a knee to it
    # (the blow at the release, the hand over the head; the follow-through folds 37 degrees over, so it's leant back about
    # the blow and cut short)
    'throw':      ('ual:OverhandThrow', 0.0, 1.0, 0.33, {'at': 12, 'blend_in': 4, 'face': 1.0, 'face_from': 'idle', 'post': 1.3,
                                                       'tilt': (-14, 0, 'blow')}),
    # the same lob caught on its follow-through: the arm come forward and down (slime flung off a mace's head)
    'throw_f':    ('ual:OverhandThrow', 0.0, 1.0, 0.55, {'at': 17, 'blend_in': 4, 'face': 1.0, 'face_from': 'idle', 'post': 1.3,
                                                       'tilt': (-6, 0, 'blow')}),
    'spell':      ('ual:Spell_Cast', 0.0, 1.46, 0.58, {'at': 14, 'blend_in': 4}),
    'push':       ('ual:Push_Loop', 0.1, 1.5, 0.6, {'at': 13, 'blend_in': 5}),
    'call':       ('ual:Idle_Rail_Call', 0.0, 2.2, 0.8, {'at': 18, 'blend_in': 6}),
    'plant':      ('ual:Farm_PlantSeed', 0.2, 2.45, 1.3, {'at': 18, 'blend_in': 5, 'post': 1.3}),
    'harvest':    ('ual:Farm_Harvest', 0.2, 2.4, 1.75, {'at': 26, 'blend_in': 5, 'post': 1.2, 'tilt': (-12, 0)}),   # the blow on the lift
    'kneel':      ('ual:Kneel_Work', 0.0, 3.3, 1.2, {'at': 18, 'blend_in': 5, 'post': 1.4}),
    'drink':      ('ual:Consume', 0.0, 1.33, 0.6, {'at': 14, 'blend_in': 5, 'sides': '-'}),
    # blows of the hands and the shield, a sword's cuts, a roll and a slide
    'punch':      ('ual:Punch_Cross', 0.0, 0.8, 0.21, {'at': 7, 'blend_in': 4}),
    'jab':        ('ual:Punch_Jab', 0.0, 0.75, 0.25, {'at': 8, 'blend_in': 4, 'hold': 3}),
    'hook':       ('ual:Melee_Hook', 0.0, 0.47, 0.25, {'at': 8, 'blend_in': 4, 'post': 0.8}),
    'shielddash': ('ual:Shield_Dash', 0.0, 1.1, 0.4, {'at': 10, 'blend_in': 4, 'travel': 0.4}),
    'shieldbash': ('ual:Shield_OneShot', 0.0, 0.83, 0.17, {'at': 7, 'blend_in': 4}),
    'swordatk':   ('ual:Sword_Attack', 0.0, 1.4, 0.38, {'at': 10, 'blend_in': 4}),
    'sworddash':  ('ual:Sword_Dash', 0.0, 1.5, 0.34, {'at': 9, 'blend_in': 4, 'travel': 0.4}),
    'chopper':    ('ual:TreeChopping_Loop', 0.0, 0.75, 0.25, {'at': 12, 'blend_in': 9}),
    'roll':       ('ual:Roll', 0.0, 1.47, 0.95, {'at': 22, 'blend_in': 4, 'travel': 0.4, 'hold': 6}),   # the blow crouched, out of it
    'slide':      ('ual:Slide_Start', 0.0, 0.7, 0.3, {'at': 8, 'blend_in': 4, 'travel': 0.2, 'hold': 6}),
    'crouch':     ('ual:Crouch_Idle_Loop', 0.0, 0.5, 0.25, {'at': 12, 'blend_in': 8, 'hold': 12, 'blend_out': 12}),   # down low, held
    # a caster's strike: the free hand drawn back by the shoulder, then thrust out at full reach and held a beat
    'bolt':       ('Fireball', 1.55, 3.1, 2.7, {'at': 13, 'hold': 4, 'face': 1.0, 'face_from': 'idle'}),
    # both hands raised overhead, then driven out at the foe
    'blast':      ('Standing 2H Magic Attack 01', 0.4, 2.3, 1.62, {'at': 16, 'hold': 4}),
    # its wind-up alone: both hands raised overhead and held (a victory)
    'overhead':   ('Standing 2H Magic Attack 01', 0.4, 1.6, 1.2, {'at': 14, 'hold': 12}),
    # the two-handed overhead chop, the blow low at the bottom of the swing
    'execute':    ('Great Sword Slash', 0.3, 1.45, 1.04, {'at': 18, 'hold': 4}),
    # glad of it: the axe raised in a roar, a nod, a jig
    'axecry':     ('axe:standing taunt battlecry', 0.2, 3.0, 1.1, {'at': 17}),
    'fold':       ('ual:Idle_FoldArms_Loop', 0.0, 1.2, 0.6, {'at': 14, 'blend_in': 10, 'hold': 24}),   # arms folded, unbothered
    'nod':        ('ual:Yes', 0.2, 2.2, 0.6, {'at': 12, 'blend_in': 6}),
    'dance':      ('ual:Dance_Loop', 0.0, 1.0, 0.25, {'at': 6, 'blend_in': 6, 'then': ('ual:Dance_Loop', 0.0, 1.0, 1.0, False, 0)}),
    # taken: a blow to the chest (the arms mostly held as they were), falling, getting up off the ground
    'hit':        ('ual:Hit_Chest', 0.0, 0.33, 0.1, {'at': 3, 'blend_in': 2, 'post': 0.6, 'blend_out': 8, 'sides': '-'}),
    'death':      ('ual:Death01', 0.0, 2.0, 1.0, {'at': 24, 'blend_in': 3, 'blend_out': 0, 'sides': '-'}),
    'getup':      ('ual:Fall_Rise', 0.0, 1.53, 0.9, {'at': 22, 'blend_in': 8, 'blend_out': 10, 'sides': '-'}),
}

# Per class: state -> move, or (move, extra options).
UP_R, UP_L = {'up': 'R'}, {'up': 'L'}
LV = {'level': 'R'}
DN = {'down': 'R'}
LK = {**LV, 'keep': 'L'}                 # the lancer's: the lance level, the shield arm left as the idle has it
# the lancer's body (its lance a prop held up at the idle): the lance comes down to level over a third of a second and
# goes back up as slowly, never swung through the helm in three frames; the blow lands 5 frames later for it
LKS = {**LK, 'blend_in': 8, 'at': 12, 'blend_out': 10}
RB = {'up': 'L'}                         # the ranger's bow, upright in the left fist
NU = {'up': 'RL'}                        # the ninja's two knives
CLASSES = {
    # a cheer or taunt is a big, plain gesture that reads at a figure's size (a leap, a deep bow, a roar leant back,
    # sitting down), never a clip one of the class's own skills uses
    'paladin': {'swing_1': ('chop', {'strike': 'R', 'keep': 'L'}), 'swing_2': ('slash3', {'keep': 'L'}), 'swing_3': 'lunge3',
                'attack': ('chop', {'strike': 'R', 'keep': 'L'}),     # the mace cocked overhead, the head brought down at the foe
                'sk_smite': ('smite', {'keep': 'L', 'tilt': (10, 0)}), 'sk_shield_bash': 'shielddash',
                'sk_holy_bolt': 'spell', 'sk_lay_on_hands': ('kneel', {'sides': '-'}),
                'sk_blessed_light': ('powerup', {**UP_R, 'keep': 'L'}), 'sk_radiant_spark': ('snslift', {'keep': 'L', 'aim': 'raise', 'hold': 4}),
                'sk_consecration': ('jumpslam', {'keep': 'L'}), 'sk_judgment_beam': ('greatone', {'face': 0.6}),
                'cheer': ('battlecry', {'up': 'R', 'aim': 'raise'}),    # a roar, the mace brandished (raised straight up is radiant spark)
                'taunt': ('entrybow', {'keep': 'L', 'up': 'R', 'aim': 'down'})},     # the mace hung by the leg in the bow
    'dragon_knight': {'swing_1': 'slash5', 'swing_2': ('slash2', {'keep': 'L', 'at': 12}), 'swing_3': 'leapcut', 'attack': 'slash5',
                      'sk_flame_slash': 'rising', 'sk_tail_swipe': 'spinlow',
                      'sk_fire_breath': ('battlecry', {'tilt': (15, 0), 'keep': 'L', 'up': 'R'}),
                      'sk_dragon_leap': ('jumpslam', {'travel': 0.05}), 'sk_dragon_scales': 'block', 'sk_primal_roar': ('yell', {'keep': 'L', 'up': 'R', 'aim': 'raise'}),
                      'sk_summon_whelp': ('call', {'keep': 'L'}), 'sk_dragon_form': ('chestthump', {'up': 'R', 'aim': 'stand'}),
                      'cheer': ('snslift', {'keep': 'L', 'aim': 'raise'}), 'taunt': ('roar', {'keep': 'L', 'up': 'R', 'aim': 'raise'})},
    # the slime lord's plain blow is the mace over the crown and down, its head landing at the foe: a smash reads from above
    'slime_lord': {'swing_1': ('chop', {'strike': 'R', 'keep': ('L', 0.6)}), 'swing_2': ('slash5', {'keep': 'L'}), 'swing_3': ('combo3', {'keep': 'L', 'face': 0.5}),
                   'attack': ('chop', {'strike': 'R', 'keep': ('L', 0.6)}), 'sk_slime_ball': ('throw_f', {'keep': 'L'}), 'sk_engulf': 'push',
                   'sk_slimeling': ('snscast_l', {'keep': 'L'}), 'sk_slime_armor': ('powerup', UP_R), 'sk_body_slam': ('runjump', {'keep': 'L', 'tilt': (25, 0)}),
                   'sk_bounce': 'jumpslam', 'sk_acid_splash': ('backhand_s', {'keep': 'L'}), 'sk_devour': ('bite', {'keep': 'RL'}),
                   'cheer': ('chestthump', {'keep': 'L'}), 'taunt': ('yell_big', {'keep': 'L'})},
    'barbarian': {'swing_1': ('diag', {'strike': 'R', 'tilt': (30, 0), 'travel': 0.45, 'reach': ('L', -75, 'blow')}), 'swing_2': 'spinlow', 'swing_3': 'axecombo',
                  'attack': ('diag', {'strike': 'R', 'tilt': (30, 0), 'travel': 0.45, 'reach': ('L', -75, 'blow')}),     # the head landing a tile out, the free arm down
                  'sk_bash': 'backhand_s', 'sk_taunt': 'chestthump', 'sk_leap': 'runjump', 'sk_hurl': 'throw',
                  'sk_whirlwind': 'spinhigh', 'sk_executioner': ('execute', {'tilt': (28, 0), 'hold': 7}), 'sk_earthquake': 'jumpslam',
                  'sk_wrath_of_the_berserker': 'powerup', 'cheer': ('snslift', {'up': 'R', 'aim': 'raise', 'tilt': (-8, 0)}), 'taunt': 'yell'},     # the axe raised over the head
    'death_knight': {'swing_1': 'chop', 'swing_2': ('slash3l', {'travel': 0.3}), 'swing_3': 'greatone', 'attack': 'chop',
                     'sk_frost_strike': 'backhand_s',
                     'sk_death_grip': ('bolt', {'keep': 'R', 'tilt': (8, 0), 'hold': 6}),
                     'sk_death_coil': ('thrust2h', UP_R), 'sk_icebound_fortitude': ('powerup', UP_R),
                     'sk_raise_ghoul': ('harvest', {'sides': '-'}), 'sk_blood_boil': 'spinlow', 'sk_obliterate': ('kneel', {'down': 'R', 'tilt': (-25, 0, 'blow')}),
                     'sk_remorseless_winter': 'spinhigh', 'cheer': ('snslift', {'up': 'R', 'aim': 'raise', 'tilt': (-18, 0)}),
                     'taunt': ('yell_big', {'up': 'R', 'aim': 'raise'})},     # a roar over the fallen, the sword up
    'dragoon': {'thrust_1': ('stab', {**LV, 'tilt': (12, 0)}), 'thrust_2': ('thrust2h', LV), 'thrust_3': ('combo3', LV), 'attack': ('stab', {**LV, 'tilt': (12, 0)}),
                'sk_lance_jab': ('swordatk', {**LV, 'tilt': (8, 0)}), 'sk_twin_thrust': ('jab2', LV),     # a low thrust, no leg kicked up
                'sk_skewer': ('lunge3', LV), 'sk_jump': ('jumpslam', DN),
                'sk_dragon_dive': ('runjump', {**DN, 'tilt': (25, 0), 'travel': 0.5}),
                'sk_comet_dive': ('vault_s', DN), 'sk_dragon_breath': 'battlecry',
                'sk_frost_breath': ('yell', {'keep': 'R'}), 'cheer': ('roar', {'up': 'R', 'aim': 'stand'}), 'taunt': ('spinhigh', LV)},     # the spear held high, point up
    'lancer': {'thrust_1': ('stab', {**LKS, 'post': 1.4}), 'thrust_2': ('thrust2h', {**LKS, 'at': 17}),
               'thrust_3': ('jab2', {**LKS, 'at': 13}), 'attack': ('stab', {**LKS, 'post': 1.4}),
               'sk_lance_thrust': ('lunge3', {**LKS, 'post': 1.2}), 'sk_shield_slam': ('shielddash', {'shield': 1}),
               'sk_lance_charge': ('bound', {**LKS, 'at': 19, 'blend_out': 12, 'lift': 12}), 'sk_lance_of_light': ('snscast', LKS),
               'sk_squire_knight': ('yell', {'keep': 'L'}), 'sk_hold_the_line': ('battlecry', {'shield': 1}),
               'sk_tower_shield': ('block', {'shield': 1}), 'sk_bastion_of_ten': ('powerup', {'shield': 1}),
               'cheer': ('snslift', {'keep': 'L', 'tilt': (-9, 0)}), 'taunt': ('yell_big', {'keep': 'L'})},     # the lance lifted high, face up (a bow is lost behind a tower shield)
    'boomerang_knight': {'throw_1': 'throw', 'throw_2': 'cleave', 'throw_3': 'spinlow', 'attack': 'throw',
                         'sk_boomerang': 'rising', 'sk_ricochet': ('backhand_s', {'mirror': True, 'post': 1.2}), 'sk_twin_rang': 'combo2',
                         'sk_riposte': 'snskick', 'sk_swirling_blades': 'spinhigh', 'sk_gust': 'snscast2', 'sk_typhoon': 'axecombo',
                         'sk_thousand_cuts': 'snscombo', 'cheer': ('equip', UP_R), 'taunt': ('lookover', {'then': ('pose_f', 14)})},
    'ninja': {'slash_1': ('stab', NU), 'slash_2': ('twinstab', {**NU, 'face': 0.8}), 'slash_3': ('kneecombo', NU), 'attack': ('stab', NU),
              'sk_throwing_stars': ('boxing_n', NU), 'sk_shadow_step': ('roll', NU), 'sk_smoke_bomb': ('throw', {'mirror': True}),
              'sk_caltrops': ('plant', {'post': 1.8, 'sides': '-'}), 'sk_venom_edge': ('jab2', NU), 'sk_vanish': ('crouch', NU),
              'sk_hundred_cuts': ('snscombo', {**NU, 'post': 1.3}), 'sk_last_cut': 'stealth',
              'cheer': ('fold', {**NU, 'aim': 'down'}), 'taunt': ('lookover', {**NU, 'aim': 'raise'})},   # arms folded, the knives down along the forearms
    'ranger': {'shoot_1': ('sa_nock', RB),
               'shoot_2': ('sa_full', {**RB, 'tilt': (-6, 0), 'first': ('Standing Aim Walk Left', 0.0, 0.7, 1.5)}),
               'shoot_3': ('sa_full', {**RB, 'at': 16, 'tilt': (-10, 0), 'then': ('sa_snap', 0, True)}),     # two arrows
               'attack': ('sa_nock', RB),
               'sk_quick_shot': ('sa_snap', {**RB, 'aim': 'cant', 'tilt': (10, 0), 'post': 1.4}), 'sk_piercing_arrow': ('sa_long', RB),
               'sk_multishot': ('sa_full', {**RB, 'tilt': (0, 32), 'at': 16}),
               'sk_pinning_shot': ('sa_nock', {**RB, 'tilt': (22, 0), 'post': 0.8}),
               'sk_rain_of_arrows': ('sa_nock', {**RB, 'tilt': (-35, 0), 'at': 16}),
               'sk_net_shot': ('throw', {'up': 'L'}), 'sk_wolf_pack': ('call', {'keep': 'L', 'up': 'L'}),
               'sk_spike_trap': ('plant', {'up': 'L'}),
               'cheer': ('snslift', {'up': 'L', 'aim': 'bow', 'mirror': True}), 'taunt': ('yell_big', {**RB, 'tilt': (-10, 0)})},   # the bow raised overhead
    # the gunner's pistol is UAL's: aimed, fired and reloaded as a gunner does, the barrel along the fist's knuckles at
    # the foe (gfx/gear.js inFist), so nothing turns the hand
    'gunner': {'shoot_1': 'pistol', 'shoot_2': 'pistol_hip', 'shoot_3': 'pistol2', 'attack': 'pistol',
               'sk_pistol_shot': 'pistol_aim',                                        # a long, careful aim
               'sk_buckshot': ('pistol_hip', {'then': ('kick_back', 0), 'tilt': (8, 0)}),   # leant into it, rocked back
               'sk_grenade': ('throw', {'mirror': True, 'keep': 'R'}), 'sk_landmine': 'plant', 'sk_gun_turret': ('kneel', {'tilt': (-28, 0)}),
               'sk_rail_gun': ('pistol_aim', {'then': ('kick_back', 2), 'tilt': (10, 0)}),
               'sk_bullet_hell': ('fan_hip', {'tilt': (6, 35)}),                      # five shots from the hip, fanned across them
               'sk_orbital_strike': ('pistol', {'tilt': (-48, 0), 'hold': 10}),       # a flare fired straight up
               'cheer': ('snslift', {'up': ''}),        # the pistol raised to the sky at full reach, then held low (MX_easy)
               'taunt': ('equip', {'up': 'R', 'aim': 'stand'})},
    # the bard's lute is strapped across his chest (gfx/gear.js), not in a hand: where he plays it his chest and the
    # fretting arm are the stance's (keep 'LS', chest), so the lute stays put, and the strumming arm follows the clip
    'bard': {'strum_1': ('swordatk', {'keep': 'LS', 'chest': 1, 'hold': 4, 'tilt': (-15, 0, 'blow')}), 'strum_2': 'twohand',
             'strum_3': 'thrust2h', 'attack': ('swordatk', {'keep': 'LS', 'chest': 1, 'hold': 4, 'tilt': (-15, 0, 'blow')}),   # a hard downstroke, flung out wide, head up
             'sk_plucked_note': ('fireball_q', {'mirror': True}),
             'sk_song_of_swiftness': ('dance', {'keep': 'LS', 'chest': 1, 'tilt': (-8, 36)}),     # a jig, playing, swung side to side
             'sk_ballad_of_valor': 'powerup', 'sk_sound_wave': 'push',
             'sk_hymn_of_mending': ('battlecry', {'keep': 'LS', 'chest': 1, 'tilt': (-18, 0), 'hold': 10, 'reach': ('R', 55)}),    # leant back, the strumming arm swept up and open
             'hit': ('hit', {'keep': 'LS', 'chest': 1, 'tilt': (-24, 0, 'blow'), 'reach': ('R', 50, 'blow')}),    # rocked back, the hand thrown off the strings
             'sk_encore': 'yell', 'sk_lullaby': ('twohand_a', {'post': 0.7}), 'sk_anthem_of_heroes': 'battlecry',
             'cheer': ('entrybow', {'chest': 1}), 'taunt': 'kiss_q'},
}
ST = lambda m, **k: (m, {'up': 'R', **k})                # a caster's: the staff stands in the fist all through
KICK = ('Standing Melee Attack Kick Ver. 2', 0.2, 0.9, 1.4)   # a stamp, to lead into a blow (first)
GATHER = ('sns:sword and shield power up', 0.2, 0.8, 1.0)     # power gathered, to lead into a blow (first)
CASTERS = {
    # a caster's free hand casts (the spell, the throw mirrored) while the staff stands in the other
    'wizard': {'bolt_1': ST('bolt', mirror=True, keep='R', tilt=(4, 0)), 'bolt_2': ST('thrust2h', tilt=(10, 0)),
               'bolt_3': ST('twohand_b', first=GATHER, aim='level', tilt=(10, 0)), 'attack': ST('bolt', mirror=True, keep='R', tilt=(4, 0)),
               'sk_fire_bolt': ST('fireball_q', mirror=True), 'sk_ice_lance': ('lunge', {'level': 'R', 'travel': 0.3}),
               'sk_frost_nova': ST('snscast_l'), 'sk_teleport': ST('vault'), 'sk_chain_lightning': ST('push'),     # (frost nova: the staff's butt struck down)
               'sk_living_bomb': ST('throw', mirror=True), 'sk_meteor': ST('snslift', aim='raise'), 'sk_blizzard': ST('spinhigh'),
               'cheer': ST('battlecry', aim='stand', tilt=(-8, 0), reach=('R', 35)), 'taunt': ST('yell_big', aim='raise')},     # the staff raised over the head, upright
    'necromancer': {'bolt_1': ST('fireball_q', mirror=True), 'bolt_2': ST('twohand'), 'bolt_3': ST('twohand_b', first='twohand_a'),
                    'attack': ST('fireball_q', mirror=True),
                    'sk_bone_spike': ('plant', {'down': 'R', 'tilt': (10, 0)}), 'sk_blood_drain': ST('bolt', tilt=(-10, 0), hold=12),     # a hand out, drawing it in
                    'sk_raise_skeleton': ST('harvest'), 'sk_doom': ST('fireball'), 'sk_weaken': ST('yell'),
                    'sk_bone_armor': ST('powerup'), 'sk_corpse_explosion': ST('chop'), 'sk_bone_spear': ('lunge', {'level': 'R'}),
                    'cheer': ('snslift', {'up': 'R', 'aim': 'raise', 'tilt': (-12, 0)}), 'taunt': ST('sitting')},     # the wand raised to the sky; sat down by the fallen
    'totem_master': {'bolt_1': ('stab', {'level': 'R', 'tilt': (12, 0)}), 'bolt_2': ST('fireball', mirror=True), 'bolt_3': ST('spinlow'),
                     'attack': ('stab', {'level': 'R', 'tilt': (12, 0)}),     # a thrust of the staff
                     'sk_spirit_strike': ST('fireball_q'), 'sk_spirit_chain': ST('push'), 'sk_healing_totem': ST('plant'),
                     'sk_hex': ST('stab'), 'sk_searing_totem': ST('smite'), 'sk_spirit_walk': ST('vault'), 'sk_earth_shock': ST('jumpslam'),
                     'sk_thunderhead_totem': ST('snslift', aim='raise'), 'cheer': ST('snslift', aim='stand', tilt=(-10, 0)), 'taunt': ST('yell_big', aim='raise')},   # the staff raised to the sky
    'arcane_sorcerer': {'bolt_1': ST('fireball_q', mirror=True, keep='R', tilt=(17, 20)), 'bolt_2': ST('fireball', tilt=(-15, 0)),
                        'bolt_3': ST('spinhigh', tilt=(-10, 0)), 'attack': ST('fireball_q', mirror=True, keep='R', tilt=(17, 20)),
                        'sk_star_missiles': ST('twohand_b', aim='level', tilt=(8, 30)), 'sk_starlight_step': ST('vault'), 'sk_moonbeam': ST('twohand', tilt=(-20, 0)),
                        'sk_repulse': ST('twohand_a', tilt=(-6, 0)), 'sk_falling_star': ST('snslift', aim='raise'), 'sk_gravity_well': ST('powerup'),
                        'sk_black_hole': ST('thrust2h', tilt=(-10, 0), hold=10), 'sk_supernova': ST('jumpslam'),
                        'cheer': ST('overhead'), 'taunt': ST('yell_big', mirror=True, aim='raise')},
    'carrion_witch': {'bolt_1': ST('throw', mirror=True, keep='R'), 'bolt_2': ST('fireball_q', mirror=True), 'bolt_3': ST('chop', tilt=(14, 0)),
                      'attack': ST('throw', mirror=True, keep='R'),       # a hex flung overhand off the free hand
                      'sk_rot_bolt': ST('fireball', mirror=True, keep='R'), 'sk_eye_gouge': ST('jab', keep='R', tilt=(20, 0), hold=5, travel=0.3, first=('Fireball', 1.55, 2.3, 1.5, True), reach=('L', 45)),
                      'sk_crow_swarm': ST('spinhigh', tilt=(-15, 0)),     # (eye gouge: the hand drawn to the shoulder, driven at the eyes)
                      'sk_puppeteer': ST('thrust2h'), 'sk_voodoo_doll': ST('stab', keep='R'), 'sk_pandemic': ST('spinlow'),
                      'sk_toxic_rain': ST('snslift', aim='raise'), 'sk_nevermore': ST('jumpslam'),
                      'cheer': ST('kiss_q'), 'taunt': ST('yell_big', aim='raise', tilt=(25, 0))},     # a hunched shriek
}
CLASSES.update(CASTERS)
# The fight won, a figure stands at ease with its gear still in hand until the screen changes (MX_easy: the field idle, the
# hand turned so what it holds rests as it should: a staff or a spear stood upright, a mace or a sword hung point down
# by the leg, a pistol held low as the ready holds it). Hung from the field idle's own hand a staff lay level, like a
# couched lance. Classes not here hold theirs well enough as it hangs (a bow upright, an axe head down by the boot,
# knives) or not in a hand (a lute).
EASY = {**{c: 'stand' for c in CASTERS}, 'paladin': 'down', 'death_knight': 'down', 'dragon_knight': 'down', 'ranger': 'bow',
        # (how, arm): that arm as the stance holds it (or the torch idle's, held up and out), the hand turned to how.
        # 'rest' leans the staff out 15 degrees, so the shaft clears the body and the head clears the head
        'wizard': ('rest', 'torch'), 'carrion_witch': ('rest', 'torch'), 'totem_master': ('rest', 'R'), 'dragoon': ('rest', 'R'),
        'arcane_sorcerer': ('raise', 'R'), 'necromancer': ('raise', 'R')}
# (not the slime lords: their manifest hangs the mace its own way, hold.haft, which _places does not know)
# A kite shield rides the left forearm (gfx/gear.js), upright only while the forearm is raised as the stance raises it:
# on the field idle's hanging arm it stood out level, so at ease the shield arm stays as the stance holds it.
SHIELDED = {'paladin', 'dragon_knight', 'slime_lord'}     # (data/gear.js SHIELDS; the lancer's is a prop, held by _lancer)
# the bard's lute is strapped across his chest: at ease his upper body stays as the stance holds it (keep 'RLS', chest),
# or a chest stood upright stands the lute up with its neck by his face
BRACED = {'bard'}
HAND = {'ranger': 'L', 'ninja': 'RL', 'bard': '', 'lancer': ''}     # the hands that hold gear, where not the right alone
STANDS = set(CASTERS) | {'ranger', 'gunner'}                       # what these hold stands straight up out of the fist
ZOMBIE = {'revive': 'rise'}
BITERS = {'gnawer', 'husk', 'lurker', 'driftling', 'shambler', 'drowner'}
ARM = {'R': ['mixamorig:Right' + b for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand')],
       'L': ['mixamorig:Left' + b for b in ('Shoulder', 'Arm', 'ForeArm', 'Hand')],
       # the spine too: an arm kept is kept against the chest, so where a take stands up out of a crouched stance the
       # arms come up with it (a lute played low before the body goes up by the face); keep 'RLS' holds the whole of
       # the stance's upper body and lets the take move the legs, the hips and the head
       'S': ['mixamorig:Spine', 'mixamorig:Spine1', 'mixamorig:Spine2']}
GRIP_FROM = ('sns:sword and shield slash', 0.73)      # a closed fist on a sword and on a shield's grip


def moves_for(cls):
    if cls.startswith('zombie_'):
        kind = cls[len('zombie_'):]
        return {**ZOMBIE, **({'attack': 'bite', 'sk_bite': 'bite'} if kind in BITERS else {})}
    return CLASSES.get(cls, {})


def _smooth(x):
    x = 0.0 if x <= 0 else 1.0 if x >= 1 else x
    return x * x * (3 - 2 * x)


def _env(T, mode):
    """How far over a hand's turn is at frame f: 'take' all through the take (eased in and out with it), 'blow' only
    about the blow (in over the 8 frames before it, out over the 10 after)."""
    a, b, c = T.ease; at = T.blow
    if mode == 'blow':
        return lambda f: _smooth((f - (at - 8)) / 6) * (1 - _smooth((f - (at + 4)) / 10))
    return lambda f: _smooth(f / max(1, a)) * (1 - _smooth((f - b) / max(1, c - b)))


def _flat(v, up):
    return (v - up * v.dot(up)).normalized()


# How the game places a look in a hand at the idle (gfx/gear.js place), as (long axis, edge-ish) in the holder's frame
# (three's: y up, facing +z), by the class's hold; and the turn from three's axes to Blender's world (y up -> z up).
RX = Quaternion((1, 0, 0), math.radians(90))
HOLDS = {'paladin': 'haft', 'barbarian': 'haft', 'slime_lord': 'haft', 'death_knight': 'blade', 'dragon_knight': 'blade',
         'ranger': 'bow', 'gunner': 'pistol', 'ninja': 'dagger', 'boomerang_knight': 'rang', 'bard': 'lute',
         'dragoon': 'spear'}   # else a pole
# a pole held level in the stance instead of upright (the dragoon's guard, the point a touch across the body and up): the
# bank says so (its "pole", in the holder's frame) and the game places the pole that way (gfx/gear.js place)
POLE = {'dragoon': (0.3, 0.12, 1.0)}
PLACE = {'pole': ((0, 1, 0.15), (0, 0, 1)), 'bow': ((0, 1, 0.1), (0, 0, -1)), 'haft': ((0, 0.55, 1), (0, 1, 0)),
         'spear': (POLE['dragoon'], (0, 1, 0))}


def _basis(Y, Zh):
    Y = Vector(Y).normalized(); X = Y.cross(Vector(Zh)).normalized(); Z = X.cross(Y)
    return Matrix((X, Y, Z)).transposed().to_quaternion()


def _places(T, side, grip, hold):
    """The look's turn in the hand bone's frame (three's axes for the look: long +Y): at the idle, as the game first puts
    it there, and in the Mixamo fist (gfx/gear.js inFist)."""
    _, ax, kn = grip; h = 'mixamorig:%sHand' % side
    Ha0 = T.fk(T.B0)[0][h]
    Y, Zh = PLACE.get(hold, ((0, -0.36, 1), (0, 1, 0)))
    idle = Ha0.inverted() @ rot_of(T.arm.matrix_world).inverted() @ RX @ _basis(Y, Zh)
    fist = _basis(kn, ax) if hold == 'pistol' else _basis(ax, -kn)
    return idle, fist


def _turn(T, side, grip, aim, w_of, hold='pole'):
    """A hook for take(): the hand turned so what it holds lies with the fist's axis along A and its knuckles toward K
    (aim(p, Q, X) -> (A, K), armature space), w_of(f) of the way. The game moves the look from its idle place to the
    fist as the take's grip weight says (GripW: in with the take, out with it), so the turn is worked on the look itself:
    from where the hand as it is would carry it, at that frame's place in the hand, over to where it is wanted; the
    hand follows. So a staff that stands at the idle stands all through, and nothing swings round on the way back."""
    _, ax, kn = grip; h = 'mixamorig:%sHand' % side
    G = Matrix((ax.cross(kn).normalized(), ax, kn)).transposed().to_quaternion()        # the grip's frame in the hand
    R_idle, R_fist = _places(T, side, grip, hold)
    k_of = _env(T, 'take'); whole = w_of(T.blow) > 0.999 and w_of(0) < 1e-3 and abs(w_of(T.ease[1]) - 1) < 1e-3
    G_idle = T.fk(T.B0)[0][h] @ R_idle                   # the look at the idle, on the tile
    to = getattr(T, 'ends_on', None)                     # a take that ends somewhere else (a cheer, at ease) goes back to
    #                                                      that pose's look after the blow, so the hand ends as it has it

    def hook(f, p):
        w = w_of(f); k = k_of(f)
        if w <= 1e-3 and not whole: return p
        G0 = T.fk(to(f))[0][h] @ R_idle if to and f > T.blow else G_idle
        Q, X = T.fk(p)
        A, K = aim(p, Q, X); A = A.normalized(); K = K - A * K.dot(A)
        if K.length < 1e-4: return p
        K.normalize()
        want = Matrix((A.cross(K), A, K)).transposed().to_quaternion()
        Rk = R_idle.slerp(R_fist, k)
        Gt = want @ G.inverted() @ R_fist                # the look, wanted
        # held all through the take: from the idle's look over to the wanted as the grip comes over, back as it goes;
        # held about the blow only: from where the hand as it is would carry it
        Gd = G0.slerp(Gt, k) if whole else (Q[h] @ Rk).slerp(Gt, w)
        return T.spin(p, h, Gd @ Rk.inverted() @ Q[h].inverted())
    return hook


def _aims(T, side, how):
    """Where the fist's axis and knuckles go: how is 'stand' (straight up, leaning a touch ahead), 'raise' (up when the
    forearm is raised, ahead and down when it hangs), 'level' (level at the foe, whichever way the chest is turned) or
    'down' (point down, a little toward the foe) or 'fore' (ahead and down at the foe, a mace's head landing) or 'rest' (stood
    up, leant 15 degrees out to the hand's own side, so a staff at ease shows beside the body). What stands up by the face leans out, away from the head, so a staff
    or a blade never goes through it. The knuckles follow the forearm as near as they can, so the wrist never wrings."""
    Z = T.Z; S = -T.Lf if side == 'Right' else T.Lf
    hn, fn = 'mixamorig:%sHand' % side, 'mixamorig:%sForeArm' % side
    hd = 'mixamorig:Head'

    def aim(p, Q, X):
        fr = T.frame(p, 'mixamorig:Spine2'); F = _flat(fr[2], Z)            # the chest's forward, kept level
        fa = (X[hn] - X[fn]).normalized()
        if how == 'stand': A = Z + F * 0.2
        elif how in ('bow', 'cant'):                     # square to the bow arm: lifted with it, upright when it hangs
            v = Z - fa * Z.dot(fa); w = _smooth((0.85 - abs(Z.dot(fa))) / 0.3)
            A = Z * (1 - w) + (v.normalized() if v.length > 1e-4 else Z) * w
            if how == 'cant': A = Quaternion(fa, math.radians(35 if side == 'Left' else -35)) @ A   # laid over, a snap shot
        elif how == 'level': A = T.F - Z * 0.12
        elif how == 'down': A = -Z + T.F * 0.35
        elif how == 'fore': A = T.F - Z * 0.6             # ahead and down at the foe, about 30 degrees under level
        elif how == 'rest': A = Z + _flat(fr[1] if side == 'Left' else -fr[1], Z) * 0.27 + F * 0.1   # stood at ease, 15 out
        elif how == 'rest2': A = Z + _flat(fr[1] if side == 'Left' else -fr[1], Z) * 0.47 + F * 0.1  # 25 out
        else:
            k = _smooth((fa.dot(Z) + 0.35) / 0.7)
            A = (F - Z * 0.36).normalized() * (1 - k) + (Z + F * 0.25).normalized() * k
        A = A.normalized()
        if how in ('stand', 'raise') and hd in X and A.dot(Z) > 0.3:
            sw = max(1e-3, (X['mixamorig:LeftArm'] - X['mixamorig:RightArm']).length)
            off = X[hn] - X[hd]; fl = off - Z * off.dot(Z)
            near = 1 - _smooth((fl.length - 0.5 * sw) / (0.6 * sw))          # the hand within a shoulder of the head's line
            high = _smooth((off.dot(Z) + 1.3 * sw) / (0.8 * sw))             # and up by the chest or higher
            Sc = _flat(fr[1] if side == 'Left' else -fr[1], Z)            # out to the hand's own side of the chest
            out = _flat(Sc + (fl.normalized() * 0.3 if fl.length > 0.1 * sw else Vector()), Z)
            A = (A + out * 1.1 * near * high).normalized()
        perp = lambda v: v - A * v.dot(A)
        R = perp(F) if perp(F).length > 0.5 else perp(S - Z)
        # the forearm's lean says nothing once it hangs straight back down the shaft (a staff stood up from a hanging
        # arm): there its little sideways part swings round as the arm sways, so the knuckles go by the chest instead
        along = _smooth((fa.dot(A) + 0.92) / 0.3)
        return A, perp(fa) * along + R.normalized() * 0.35
    return aim


def _tilt(T, fwd, sweep, env, last=None):
    """A hook for take(): the spine pitched toward the foe by fwd degrees (in the tile's frame, so an archer standing side
    on lifts or drops the bow arm) and swung by sweep across the blow (across all of a combo's, last: its last blow's
    frame), eased with env."""
    bones = [n for n in ('mixamorig:Spine', 'mixamorig:Spine1', 'mixamorig:Spine2') if n in T.order]; at = T.blow
    span = 12 + max(0.0, (last or at) - at)
    ax = T.U.cross(T.F).normalized()

    def hook(f, p):
        w = env(f)
        if w <= 1e-3: return p
        if fwd:
            q = Quaternion(ax, math.radians(fwd * w / len(bones)))
            for n in bones: p = T.spin(p, n, q)
        if sweep: p = T.tilt(p, bones, 'yaw', sweep * (2 * _smooth((f - (at - 5)) / span) - 1) * w / len(bones))
        return p
    return hook


def _chest(T, w, env):
    """A hook for take(): the chest turned back to the stance's turn in the world (the first spine bone, so all above it
    follows), w of the way, eased with env."""
    sp = 'mixamorig:Spine'; Qb = T.fk(T.B0)[0][sp]; I = Quaternion()

    def hook(f, p):
        k = w * env(f)
        if k <= 1e-3: return p
        return T.spin(p, sp, I.slerp(Qb @ T.fk(p)[0][sp].inverted(), k))
    return hook


def _kick(T, deg, at):
    """A hook for take(): a gun's kick, the forearm thrown up deg degrees after each shot (at: their frames) and let down
    again over 7 frames. The shot itself leaves a level gun: the kick starts on the blow and peaks two frames after it.
    The source's own kick is a few degrees: nothing at a figure's size."""
    fa, h = 'mixamorig:RightForeArm', 'mixamorig:RightHand'

    def hook(f, p):
        w = max(_smooth((f - a) / 2) * (1 - _smooth((f - (a + 2)) / 7)) for a in at)
        if w <= 1e-3: return p
        _, X = T.fk(p); ax = (X[h] - X[fa]).normalized().cross(T.U)
        if ax.length < 1e-3: return p
        return T.spin(p, fa, Quaternion(ax.normalized(), math.radians(deg * w)))    # about d x up: the hand goes up
    return hook


def _reach(T, s, deg, env):
    """A hook for take(): the whole arm (s: 'R' or 'L') swung up deg degrees at the shoulder, eased with env: a blow
    that should land at a foe's face, from a clip whose hand stops at the chest."""
    ua, h = 'mixamorig:%sArm' % ('Right' if s == 'R' else 'Left'), 'mixamorig:%sHand' % ('Right' if s == 'R' else 'Left')

    def hook(f, p):
        w = env(f)
        if w <= 1e-3: return p
        _, X = T.fk(p); ax = (X[h] - X[ua]).normalized().cross(T.U)
        if ax.length < 1e-3: return p
        return T.spin(p, ua, Quaternion(ax.normalized(), math.radians(deg * w)))
    return hook


def _lancer(T, level, shield, env, lift=0):
    """The lancer's hook: the lance up (174 degrees from straight down, a touch out ahead), or as far over to level at
    the foe as env says (lift: degrees above level, a point at the chest from a low stance); the shield's face out to
    the left, or to the front."""
    fr = (T.U, T.Lf, T.F)

    def hook(f, p):
        w = env(f) if env else 0.0
        lw, sw = (w if level else 0.0), (w if shield else 0.0)
        d = T.dirn(fr, 'Right', 174 + (93 + lift - 174) * lw, 75 + (90 - 75) * lw)
        p = T.hold(p, 'Right', d, T.knuckles(p, 'Right', d))
        return T.hold(p, 'Left', fr[0], -T.dirn(fr, 'Left', 90, 30 + 60 * sw))
    return hook


def make(obj, key, cls, render_to=None, gear=None, only=None):
    """Builds obj (the figure in the work .blend), takes its class's moves and writes its bank as <key>. Returns the
    states it has. render_to: a folder for a picture of each take (with gear: [(side, id, hold kind, scale)]).
    only: the states to take (all of them if None)."""
    T = Target.attach(obj); T.build(cls); T.held = None          # (the lancer's hands are turned here, by _lancer)
    return bake(T, key, cls, render_to, gear, only)


HEROES_BANK = os.path.join(REPO, 'assets', 'models', 'clips', 'heroes')
HERO_REF = os.path.join(REPO, 'assets', 'models', 'heroes', 'paladin_m1.glb')


def make_hero(cls, glb=HERO_REF, render_to=None, gear=None, only=None):
    """The same takes for bm's hero bodies (the armour tiers and the recruits: one rig under them all, which any class
    may wear), made once a class on one of them and written as hero_<cls>: the bones by bm's names, every turn against
    the rig's rest, the pelvis's travel in that body's size (motionScale), which the game scales to each body's own. The
    fingers close on what the hand holds."""
    T = hero_target(glb, HEROES_BANK, key='bm_' + cls)
    T.write('Idle', [(f, T.BI(f)) for f in range(0, 72, 2)])
    return bake(T, 'hero_' + cls, cls, render_to, gear, only, hero=True)


def _fist(T, side, w_of):
    """A hook for take() on a body with fingers: they close round the grip (as GRIP_FROM's fist has them), as far as
    w_of(f) says."""
    if not hasattr(T, 'fistpose'):
        T.fistpose = T.mx_convert(src_pose(GRIP_FROM[0], GRIP_FROM[1]), T.mx_calibrate(GRIP_FROM[0]))
    F = T.fistpose
    bones = [n for n in T.order if n.startswith('mixamorig:%sHand' % side) and n != 'mixamorig:%sHand' % side]

    def hook(f, p):
        w = w_of(f)
        return T.mix(p, F, w, bones) if w > 1e-3 else p
    return hook


# What every class does alike, on a figure with stances of its own (ual.py stances): struck, drinking, falling and
# getting up again, all from and back to the ready stance (getting up from where the fall left it).
BOTH = ARM['R'] + ARM['L']
COMMON = {'hit': ('hit', {'keep': (BOTH, 0.65)}), 'item': 'drink', 'dead': 'death', 'revive': 'getup'}


def _easy(T, cls, grip, props):
    """The frames of MX_easy (see EASY), or None where the field idle does as it is."""
    low = globals().get('LOW_READY', {}).get(cls)       # (ual.py) a pistol held low, the muzzle at the ground, as the
    if low:                                              # ready holds it: hung from the field idle's hand it aimed ahead
        c, t, w = low; P = spread(T, T.mx_sample(c, t), arm_room(T.key))
        return [T.mix(p, P, w, T.ARMS) for p in T.field]
    if props: hk = _lancer(T, None, 0, None)               # the lance held up, the shield's face out, as in every take
    elif cls in EASY or cls in SHIELDED or cls in BRACED:
        T.ease, T.blow, T.ends_on = (0, 0, 0), 0, None      # (_turn's own envelope: the look in the hand as at the idle)
        how, arm = (EASY[cls], None) if isinstance(EASY.get(cls), str) else (EASY.get(cls) or (None, None))
        sd = 'Left' if cls == 'ranger' else 'Right'        # (the ranger's bow is in the left fist)
        turn = _turn(T, sd, grip[sd[0]], _aims(T, sd, how), lambda f: 1.0, 'bow' if cls == 'ranger' else HOLDS.get(cls, 'pole')) if how else None
        chest = _chest(T, 1.0, lambda f: 1.0) if cls in BRACED else None
        torch = spread(T, T.mx_sample('ual:Idle_Torch_Loop', 0.6, True), arm_room(T.key)) if arm == 'torch' else None

        def hk(i, p):
            if cls in SHIELDED: p = T.mix(p, T.B0, 1.0, ARM['L'])
            if arm == 'torch': p = T.mix(p, torch, 1.0, ARM['R'])                # the hand held up, as a torch is
            elif arm: p = T.mix(p, T.B0, 1.0, sum((ARM[s] for s in arm), []))   # (how, arm): that arm as the stance has it
            if chest: p = chest(i, T.mix(p, T.B0, 1.0, ARM['R'] + ARM['L'] + ARM['S']))
            return turn(i, p) if turn else p
    else: return None
    return [hk(i, p) for i, p in enumerate(T.field)]


def bake(T, key, cls, render_to=None, gear=None, only=None, hero=False):
    grip = {s[0]: T.mx_grip(GRIP_FROM[0], GRIP_FROM[1], s) for s in ('Right', 'Left')}
    table = dict(moves_for(cls)); T.takes = dict(getattr(T, 'loops', {}))
    if hasattr(T, 'ready') and not cls.startswith('zombie_'): table.update({k: v for k, v in COMMON.items() if k not in table})
    props = cls == 'lancer' and not hero                     # a bm lancer holds gear like the rest, not props
    hand = 'R' if cls == 'lancer' and hero else HAND.get(cls, 'R')
    easy = _easy(T, cls, grip, props) if getattr(T, 'field', None) and not hero else None
    if easy:
        T.takes['MX_easy'] = {'keys': [(i, p) for i, p in enumerate(easy + [easy[0]])], 'hits': [], 'ease': [], 'travel': False, 'sides': ''}
    for state, mv in table.items():
        if only and state not in only: continue
        name, extra = (mv, {}) if isinstance(mv, str) else mv
        clip, t0, t1, blow, opts = MOVES[name]
        o = {**opts, **extra}
        up, lv, dn, sh = o.pop('up', None), o.pop('level', None), o.pop('down', None), o.pop('shield', 0)
        sk = o.pop('strike', None)
        tl, aim, lift = o.pop('tilt', None), o.pop('aim', None), o.pop('lift', 0)
        kick, ch, rc = o.pop('kick', 0), o.pop('chest', 0), o.pop('reach', None)
        th = o.get('then')                                     # a move's name: its stretch, at its own pace
        if isinstance(th, str): th = (th,)
        if isinstance(th, tuple) and th[0] in MOVES:           # (move, hold frames, its blow too)
            c2, a2, b2, bl2, o2 = MOVES[th[0]]
            o['then'] = (c2, a2, b2, o2.get('post', 1.0), o2.get('mirror', False), th[1] if len(th) > 1 else o2.get('hold', 0),
                         bl2 if len(th) > 2 and th[2] else None)
        fs = o.get('first')                                    # a lead-in: a move's name or (clip, from, to, speed)
        if isinstance(fs, str): fs = (fs,)
        if isinstance(fs, tuple):
            if fs[0] in MOVES:
                c1, a1, b1, _, o1 = MOVES[fs[0]]
                fs = (c1, a1, b1, fs[1] if len(fs) > 1 else 2.0, o1.get('mirror', False))
            o['first'] = fs
            if 'at' not in extra:                              # the main stretch's wind-up kept: its blow comes later
                o['at'] = o.get('at', 7) + max(2, round((fs[2] - fs[1]) * 24 / (fs[3] if len(fs) > 3 else 1.0)))
        if state in ('cheer', 'taunt') and 'blend_in' not in o:   # a celebration eases in, it doesn't snap
            o['blend_in'] = 6; o['at'] = o.get('at', 7) + 3; o.setdefault('blend_out', 10)
        if state == 'cheer' and hasattr(T, 'field0'):         # the fight is over: it ends at ease, gear in hand (MX_easy)
            o['to'] = lambda f, P=easy[0] if easy else T.field0: P; o['blend_out'] = max(o.get('blend_out', 8), 16)
        if state == 'revive' and 'MX_dead' in T.takes:          # up from where the fall left it
            o['base'] = lambda f, P=T.takes['MX_dead']['keys'][-1][1]: P; o['to'] = lambda f: T.B0
        if up is None and state in ('cheer', 'taunt'):        # held up in triumph (knives as in a fight)
            up = hand; aim = aim or ('bow' if cls == 'ranger' else 'raise' if cls == 'ninja' else 'stand')
        if isinstance(o.get('keep'), tuple) and isinstance(o['keep'][0], str):   # ('L', 0.6): that arm kept that far
            o['keep'] = (sum((ARM[s] for s in o['keep'][0]), []), o['keep'][1])
        if 'keep' in o and isinstance(o['keep'], str):
            kept = o['keep']; o['keep'] = sum((ARM[s] for s in kept), [])
            o.setdefault('sides', ''.join(s for s in hand if s not in kept))
        o.setdefault('sides', hand)
        hooks = []
        if ch: hooks.append(('take', 'chest', ch, None))     # the upper body squared to the stance's, then leant
        if tl: hooks.append((tl[2] if len(tl) > 2 else 'take', 'tilt', tl, None))   # first, so the hands turn on the leaning body
        if kick: hooks.append(('blow', 'kick', kick, None))
        if rc: hooks.append((rc[2] if len(rc) > 2 else 'take', 'reach', rc, None))   # (side, degrees[, 'blow']): the arm swung up (down if < 0)
        if props:
            hooks.append(lambda f, p, lv=lv, sh=sh, lift=lift: _lancer(T, lv, sh, _env(T, 'take' if lv else 'blow') if (lv or sh) else None, lift)(f, p))
        else:
            for s in (up or ''):
                side = 'Right' if s == 'R' else 'Left'
                how = aim or ('bow' if cls == 'ranger' and s == 'L' else 'stand' if cls in STANDS else 'raise')
                hooks.append(('take', _turn, side, how))
            for s in (lv or ''):
                hooks.append(('take', _turn, 'Right' if s == 'R' else 'Left', 'level'))
            for s in (dn or ''):
                hooks.append(('blow', _turn, 'Right' if s == 'R' else 'Left', 'down'))
            for s in (sk or ''):
                hooks.append(('blow', _turn, 'Right' if s == 'R' else 'Left', 'fore'))
            if up or lv or dn or sk:                    # what turns a hand holds that hand's gear in the fist
                o['sides'] = ''.join(sorted((set(o['sides']) - {'-'}) | set(up or '') | set(lv or '') | set(dn or '') | set(sk or ''), key='RL'.index)) or '-'
        if hero:                                  # (the lancer's own hand too: a bm lancer holds gear, not props)
            for s in o['sides'].replace('-', ''):
                hooks.append(('take', None, 'Right' if s == 'R' else 'Left', None))
        if hooks:
            made = {}

            def after(f, p, hs=hooks, blow=blow):
                if made.get('ease') != T.ease:    # (made once a take: take() has set its ease and blow by now)
                    made['ease'] = T.ease; made['hs'] = []
                    for h in hs:
                        if callable(h): made['hs'].append(h); continue
                        mode, fn, side, how = h
                        if fn == 'tilt':
                            last = T.tmap(blow[-1]) if isinstance(blow, (list, tuple)) else None
                            made['hs'].append(_tilt(T, side[0], side[1], _env(T, mode), last)); continue
                        if fn == 'chest':
                            made['hs'].append(_chest(T, side, _env(T, mode))); continue
                        if fn == 'reach':
                            made['hs'].append(_reach(T, side[0], side[1], _env(T, mode))); continue
                        if fn == 'kick':
                            at = [T.blow] + ([T.tmap(b) for b in blow[1:]] if isinstance(blow, (list, tuple)) else [])
                            made['hs'].append(_kick(T, side, at)); continue
                        hold = 'bow' if side == 'Left' and cls == 'ranger' else 'dagger' if side == 'Left' else HOLDS.get(cls, 'pole')
                        made['hs'].append(_fist(T, side, _env(T, mode)) if fn is None else
                                          fn(T, side, grip[side[0]], _aims(T, side, how), _env(T, mode), hold))
                for h in made['hs']: p = h(f, p)
                return p
            o['after'] = after
        T.take('MX_' + state, clip, t0, t1, contact=blow, **o)
    os.makedirs(BANKS, exist_ok=True)
    if hero: T.mx_bank(os.path.join(BANKS, key), T.takes, grip=grip, names=lambda n: UE_BACK.get(n, n), extra={'motionScale': T.motion})
    else: T.mx_bank(os.path.join(BANKS, key), T.takes, grip=grip, extra={'pole': list(POLE[cls])} if cls in POLE else None)
    if render_to:
        kit = Kit(T, gear or [], {'Right': (grip['R']), 'Left': (grip['L'])})
        kit.place_old(); kit.place_grip()
        def picks(nm):                       # the wind-up, the blow itself (the 4th picture), the follow-through
            tk = T.takes[nm]; at = tk['hits'][0]; end = tk['ease'][2]
            return [0, at * 0.4, at * 0.75, at, at + (end - at) * 0.15, at + (end - at) * 0.35, at + (end - at) * 0.6, end]
        render(T, kit, T.takes, ['Idle'] + list(T.takes), render_to, n=8, frames={nm: picks(nm) for nm in T.takes})
    return sorted(table)
