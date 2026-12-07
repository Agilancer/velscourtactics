# Models for VELSCOUR TACTICS

What to make in Meshy (or Tripo), what to type, which animations each model needs, and how a finished
`.glb` gets into the game. Every figure has a **key**. A key with an entry in the manifest
is that model and is never shown as anything else; a key without one is a stand-in built from boxes in
`src/gfx/models.js` (today: the dead of the four lands, and the four who mind a recruit's shop), and a real model
replaces it by using the same key.

## 1. The look

Tactics-RPG job-class figures in the manner of the three Final Fantasy Tactics games, turned grim:

- **From the PlayStation game:** compact figures about five heads tall, small plain faces with almost no
  nose, big gloves and boots, layered cloth over armour, muted earth and wine colours, each job readable
  from its hat and its outline alone.
- **From the Game Boy Advance game:** chunky, slightly oversized hands, feet and headgear, so a figure
  still reads when it is two centimetres tall on screen.
- **From the DS game:** more costume detail per job (belts, pouches, trims, asymmetric pieces) and a
  distinct male and female cut of the same uniform.
- **Made VELSCOUR:** the "Grim Nocturne" palette from `velscour/docs/art_style/01_VELSCOUR_ART_BIBLE.md`
  (grave steel, reliquary gold, wine, night indigo, undead flesh), worn and patched and travel-stained,
  lit as if by one lantern. Rarity shows in the craft of the costume, never in brightness.
- **Never:** skull pauldrons, spikes on everything, glowing red eyes, faceless hoods, bat wings, neon,
  chains on everything. And by the V and T rule, **no letters or monograms anywhere**.

### The style block

These prompts are also kept as data in `tools/meshy/prompts.json` (section 12); that file is the one to edit.
Paste this at the end of every character prompt. (Meshy's prompt box is short; if it cuts you off, drop
the last sentence first.)

```
Stylized hand-painted tactics-RPG character, compact 5-heads-tall proportions, small plain face with a
tiny nose, oversized gloves and boots, layered worn cloth over armor, muted grimdark palette of grave
steel, wine red, night indigo and tarnished gold, matte painted textures, no glow, no text or symbols.
Full body, A-pose, arms 45 degrees down, legs slightly apart, empty hands, neutral expression, single
character, plain background, game-ready low-poly.
```

Settings: **A-pose on**, symmetry on, target about 15-25k triangles for heroes, 8-15k for monsters and
townsfolk, 2k textures (the camera is far away). Generate the body **without a weapon in its hands**:
weapons are separate models (section 4) that the game puts in the hand.

**Negative prompt:** `weapon in hand, text, letters, logo, skull shoulder pads, spikes, glowing eyes,
realistic photo, long legs, tall thin proportions, base, pedestal, multiple characters`

## 2. The seventeen classes (male and female each)

Key is `<class>_m` or `<class>_f`. Write the prompt as *subject line + style block*. For the other
gender, swap "man" and "woman" and keep the uniform; give the female cut a shorter coat or tabard and the
male cut broader shoulders, as the DS game does.

| Key | Subject line |
|---|---|
| `paladin_m/f` | A weary holy knight, dark-skinned bearded man, dented silver plate with a navy tabard and gold trim, flat-topped great helm under one arm removed, processional sash, kite shield strap on the back |
| `ranger_m/f` | A wildwood archer woman, moss-green hooded cloak, patched leather jerkin, bracers, quiver on the hip, feathers and a hawk's jess at the belt, mud to the knee |
| `wizard_m/f` | An elemental scholar, tall drooping pointed hat with a wide brim, rust-orange robe with gold hem singed black at the cuffs, ink-stained gloves, book chained at the belt |
| `necromancer_m/f` | A courteous undertaker-mage, deep violet funeral coat with bone toggles, top-knot under a mourning hood, grave-dirt on the hem, a string of finger bones as a rosary |
| `barbarian_m/f` | A muscular red-haired northern pit-fighter woman, horned fur cap, bare scarred arms, wolf pelt over one shoulder, wide studded belt, wrapped fists |
| `dragoon_m/f` | A lancer who leaps, blue-grey scaled half-plate, tall swept-back wyrm-crest helm with a visor, long split tail-coat, heavy landing greaves |
| `totem_master_m/f` | A spirit-pole shaman, carved wooden face-mask pushed up on the head, teal poncho with ochre bands, feather and bone talismans, bare feet wrapped in cord |
| `death_knight_m/f` | A fallen champion, blackened plate rimed with frost, closed helm with a narrow slit, tattered wine cloak frozen stiff, pale blue rune inlay on the breastplate (shapes, not letters) |
| `arcane_sorcerer_m/f` | A veiled star-gazer, night-indigo robe sewn with pale star studs, astrolabe on a chain, half-veil over the lower face, tall collar, brass lens on a headband |
| `carrion_witch_m/f` | A swamp hag, crooked wide-brimmed black hat, moss-green ragged gown, crow feathers at the shoulders, a rag poppet doll tied to the belt, muddy hem |
| `bard_m/f` | A roguish travelling minstrel, wine-red doublet with one sleeve slashed, feathered cap, half-cape, knife sheaths, fingerless gloves |
| `slime_lord_m/f` | A king made of translucent cobalt slime in the shape of a stout man, small tarnished gold crown sinking into his head, a royal mantle floating inside the body |
| `boomerang_knight_m/f` | A dashing light knight, teal surcoat over mail, rounded steel cap with a white plume, two curved-blade holsters crossed on the back, tall riding boots |
| `lancer_m/f` | An unbreakable knight-captain, heavy pale-steel full plate, bucket helm with a flat crest, broad pauldrons, tower-shield bracket on the left arm, banner pole socket on the back |
| `dragon_knight_m/f` | A wyrm-blooded knight, crimson scale armour with black trim, horned open helm, scaled gauntlets ending in claws, ember-orange lining to the cloak |
| `gunner_m/f` | A powder-stained engineer, brass goggles on a leather cap, long oilskin coat, bandolier of charges, heavy tool belt, scorched gloves |
| `ninja_m/f` | A quiet killer from the far roads, charcoal wrapped jacket with a wine-red sash, deep hood and a cloth mask, lacquered leather plates on forearms and shins, a closed pouch of throwing irons, two short hooked knives sheathed at the small of the back (made in the eighth batch; at tiers 3 and 5 they still wear bm's bodies) |

### The five who matter (remember to send me these)

**Lisandra and Stevie are in (sections 10 and 11). I still need Homunculus, Lily and Jamie from you.** Until they arrive, each wears a class stand-in.

| Key | Who | Subject line |
|---|---|---|
| `lisandra` | Lisandra, late of a cave up the Long Road | An old witch three hundred years old, bent and sharp-eyed, long patched brown gown, crooked hat with no tassel, a lantern at her belt, good cheekbones. (bm already has `assets/game/lisandra/witch.glb` and `pretty.glb`; either can be dropped in as-is.) |
| `homunculus` | Homunculus the Proud, smith and "Paladin" | An enormous, magnificent, beaming blacksmith in a leather apron over mismatched plate, huge forearms, a hammer loop, a great double-crescent axe strapped to his back |
| `lily` | Lily Belle the Veiled, enchanter | A veiled sorceress in deep green and violet, floating rune charms on threads, crystal at the throat, face hidden below the eyes |
| `jamie` | Jamie the Curator, jeweler | A lean monk-jeweler with a hand drill on a cord and jeweler's lenses pushed up on his forehead, teal surcoat, many small pouches |
| `stevie` | Stevie the Stronger, armorer | A broad armoured figure with a dented helmet and a tower shield, sleeves rolled, armourer's apron over plate |

## 3. Armour sets

Meshy makes one fused mesh, so armour cannot be peeled off a body. The workable route:

1. Make the class body once (section 2) and **rig it once**. That skeleton is the class's skeleton forever.
2. For each armour look, generate the *same character again* with **Image to 3D** from a re-dressed
   picture (or "retexture" for a recolour), then auto-rig it with the same preset so the bones match.
3. Name it `<class>_<g>_t<tier>`; the game will pick the model by the tier of the body armour equipped.
   (That lookup is not written yet; today one model per class is used.)

There are three weights and five tiers. The prompts, to append to a class subject line:

| Weight (classes) | Tier 1 Rusted | Tier 2 Iron | Tier 3 Steel | Tier 4 Tempered | Tier 5 Mithril |
|---|---|---|---|---|---|
| **Cloth** (wizard, necromancer, astronomer, witch, Lisandra) | threadbare patched robe, rope belt | shroud-silk robe, plain hem | scholar's layered robe, embroidered cuffs | vigil robe with metal-thread trim and mantle | ancient vestment, heavy brocade, tarnished gold clasps |
| **Leather** (ranger, barbarian, bard, totem master, boomerang knight, gunner) | cracked hide scraps, mismatched straps | studded leather jerkin | hunter's long coat with reinforced shoulders | brigandine with riveted plates | dark wyrmhide with scaled pauldrons |
| **Plate** (paladin, dragoon, death knight, slime lord, lancer, dragon knight) | rusted chain mail, dented pot helm | plain iron breastplate over mail | full steel plate, simple fluting | templar plate with engraved borders, tabard | ancient ornate plate, gold inlay, tall crest |

Start with **tier 1 and tier 3 only**; the other three can wait.

## 4. Weapons

One model per weapon type to start (ten), then a tier-3 and tier-5 version of each. Modelled alone,
**upright, grip at the origin, pointing up +Y**, so the game can parent it to the hand bone.

```
A single [WEAPON], stylized hand-painted tactics-RPG prop, chunky readable silhouette, worn grimdark
materials, grave steel and dark wood with tarnished gold fittings, matte, no glow, no text. Isolated
object, vertical, plain background, game-ready low-poly.
```

| Key | [WEAPON] |
|---|---|
| `w_sword` | short arming sword with a wide blade and a simple crossguard |
| `w_axe` | bearded one-handed war axe on a notched haft |
| `w_mace` | flanged chapel mace shaped like a small bell |
| `w_spear` | long boar spear with a leaf blade and a lugged socket |
| `w_bow` | recurved hunting bow, unstrung look, leather-wrapped grip |
| `w_pistol` | heavy brass-fitted flintlock pistol with a flared muzzle |
| `w_boomerang` | hooked steel throwing blade, curved like a crescent |
| `w_staff` | gnarled grave-iron staff shod with bone, caged ember at the head |
| `w_wand` | bone wand with a candle-stub tip |
| `w_lute` | battered travelling lute with a mourning ribbon |
| `w_shield_kite`, `w_shield_tower` | kite shield / tall tower shield, plain painted field, no device |
| `w_lance` | the lancer's three-metre jousting lance, as in bm: fluted shaft tapering to a leaf point, bell-shaped vamplate over a short grip |

The lancer carries `w_lance` (3 m) in the right fist and `w_shield_tower` (1.24 m) in the left. Don't draw them into the
body's picture: the A-pose 3D step leaves out anything held, so the lancer bodies come out empty-handed like the rest.
In the game they hang on the hand bones by the manifest's `props` (section 9), and `retarget.py` turns the hands in every
lancer clip so they point the right way: the lance upright, level at the foe in Thrust and Charge; the shield's face out to
the left, or square to the front in Guard_Up and Shield_Bash. Each file is in metres, upright along +Y (Blender's +Z), its
grip at the origin; the shield's face is toward +Z (Blender's -Y).

## 5. The dead, and what the classes summon

| Key | Subject line |
|---|---|
| `zombie_shambler` | A risen villager, grey-green skin, burial shroud and work clothes, one shoe, slack jaw, arms hanging |
| `zombie_gnawer` | A thin fast ghoul on all fours, long arms, stretched jaw, torn nightshirt, hunched to run |
| `zombie_lurker` | A dead woodsman half-covered in pine needles and moss, built to lie flat, one clawed hand forward |
| `zombie_bonesack` | A bloated corpse, belly swollen and split with yellow sacs, stubby legs, head tipped back |
| `zombie_brute` | A huge corpse too big for one grave, broken chains at wrists and neck, iron collar, stitched shoulders |
| `zombie_rimewalker` | A soldier frozen dead on the march and still walking, blue-white frostbitten skin, a rimed greatcoat and cracked border-guard cuirass sheathed in ice, icicles hanging from the jaw and elbows, one arm locked stiff, snow packed in the eye sockets |
| `zombie_driftling` | A gaunt pale ghoul built to lie flat under snow, bone-white skin, long clawed arms, a tattered white fur mantle and frozen rags that make it a snowdrift from above, black frostbitten fingers and nose, jaw hung open |
| `zombie_husk` | A sun-dried mummified corpse, thin as rope, leather-brown skin tight on the bones, wind-shredded desert wrappings and the faded silk of a caravan robe trailing behind, hunched forward to sprint, sand pouring from the mouth |
| `zombie_slinger` | A sun-bleached skeleton in the rags of a caravan guard, half its ribs missing and the rest sharpened, a quiver made of its own ribcage, cracked leather harness, faded red headcloth, one long arm cocked back |
| `zombie_drowner` | A drowned corpse risen from a bog, swollen grey-green waterlogged skin, a rotted fisherman's oilskin, pond weed and reeds trailing from the shoulders, long dripping arms with webbed black hands, mouth full of mud |
| `zombie_leechmother` | A bloated drowned corpse in a burst mourning gown, its body a mass of fat black leeches clinging and hanging in ropes, pale belly split open, stubby legs, head tipped back, veil of pond weed |
| `zombie_cinder` | A charred corpse still smouldering, blackened cracked skin with dull ember-orange in the cracks, the burnt rags of a railway porter's uniform, brass buttons fused to the chest, smoke-stained jaw, clawed hands of coal |
| `zombie_slagback` | A huge corpse with a hump of cooled furnace slag and iron plate fused across its back and shoulders, a foundryman's leather apron, rivets through the skin, one arm cased in black iron, bent double under the weight |
| `zombie_warden` | A towering dead fortress captain frozen at his post, an ornate border-guard plate harness cased in ice, a great fur-collared cloak stiff with rime, a crown of icicles grown through the open helm, frost-white beard, gauntlets fused shut |
| `zombie_dryking` | A tall mummified desert king, sun-black skin on long bones, a tarnished gold collar and the bleached shreds of royal silk, a tall cracked crown of bone and gilt, jeweled finger-claws, robes of wind-torn linen trailing sand |
| `zombie_abbess` | A tall drowned abbess, grey waterlogged face under a rotted wimple and long veil, a black brocade habit heavy with water and silt, a rosary of river stones, reeds and pond weed hanging from the sleeves, hands folded and clawed |
| `zombie_stoker` | A giant dead locomotive fireman, soot-black skin cracked with furnace glow, a scorched leather apron and iron-shod boots, a boiler plate riveted across the chest, a soot-caked cap fused to the skull, forearms like burnt timbers |
| `wolf` | A lean grey wolf, scarred muzzle |
| `skeleton` | A risen cathedral guard in the corroded remains of ceremonial armour, a rusted crested cap |
| `ghoul` | A violet-grey ghoul, hunched, long nails, the rags of a fine burial shroud |
| `slime` | A knee-high cobalt slime with two dark eyes |
| `squire` | A young knight-squire in plain polished half-plate, a striped pennant on the back (no device) |
| `whelp` | A cat-sized red dragon whelp with stubby wings |
| `turret` | A brass clockwork gun on a tripod |
| `totem` | A carved wooden spirit pole of three stacked faces, bear, bird and serpent |

Monsters get the style block too, minus "5-heads-tall" and "neutral expression".

## 6. Townsfolk and scenery

`garrick`, `orrin`, `zafir`, `fortunato`, `tamsin`, `aggie`, the apprentices, `kit`, `jory`, `hob`, `agnes`
(see `src/data/cast.js` for who each is). The eight recruits have bodies of their own (the eighth batch).
The scenery is in (the sixth to eighth batches, section 12): pine, oak, a tree for each land (snow pine, dead
tree, charred tree, palm), the well, the bounty board, a signpost, a market stall, fence and stone wall pieces, two
cottages, a townhouse, a shop house, the inn and the forge, each land's broken wall and standing stone, and the
crypt's sarcophagus. Still wanted: the townsfolk.

## 7. The first batch: what to make first

1. The five named: `lisandra`, `homunculus`, `lily`, `jamie`, `stevie`.
2. `zombie_shambler`, `zombie_gnawer`, `zombie_lurker`, `zombie_bonesack`, `zombie_brute`. **Done (section 12), and redone in the ornate look (the sixth batch).**
   The eight that walk the lands past the pines (`zombie_rimewalker`, `zombie_driftling`, `zombie_husk`,
   `zombie_slinger`, `zombie_drowner`, `zombie_leechmother`, `zombie_cinder`, `zombie_slagback`) and the four lords
   (`zombie_warden`, `zombie_dryking`, `zombie_abbess`, `zombie_stoker`) are **done** too. bm's monsters need no
   making: section 12a.
3. Four classes, both genders (eight bodies): `paladin`, `ranger`, `wizard`, `barbarian`.
4. The ten weapons and the two shields.
5. `wolf`, `skeleton`, `totem`, `turret`.
6. The other twelve classes, then tier-3 armour for all, then townsfolk and scenery.

That is 34 models for a first playable look, 58 with every class.

## 8. Animations

The code today plays seven states: `idle`, `walk`, `attack`, `cast`, `hit`, `dead`, `cheer`. The lists
below are everything the game will want; the first seven are what to make first. Humanoids should share
one skeleton (Meshy's auto-rig or Mixamo's) so one clip serves every class.

### Every humanoid (make once, reuse on all)

| Clip | Notes |
|---|---|
| `idle` | breathing, weight shift; loop |
| `walk` | loop, in place (no root motion), one tile per 0.15 s feels right at about 1.3x speed |
| `run` | loop; for auto-play's faster pace |
| `jump` | crouch, leap, land in about 0.3 s; in place, the game moves the body |
| `climb_hop` | a hop up or down a ledge half a body high |
| `hit` | flinch back, recover |
| `dead` | collapse and stay down (last frame held) |
| `revive` | get back up from `dead` |
| `cheer` | victory, loop |
| `kneel` | low on life, loop |
| `guard` | braced, shield or arms up, loop |
| `item` | drink or hand over a draught |
| `talk` | small hand gestures, loop |
| `point` | the leader ordering the line, for placement |
| `stunned` | reeling, loop |

### By what is in the hand (each used by several classes)

| Clip | Used by |
|---|---|
| `attack_swing` (one-handed overhand) | paladin, death knight, dragon knight, slime lord, barbarian |
| `attack_dual` (two axes, left then right) | barbarian |
| `attack_thrust` (two-handed spear) | dragoon, lancer |
| `attack_bow` (nock, draw, loose) | ranger |
| `attack_shoot` (pistol, recoil) | gunner |
| `attack_throw` (sidearm throw, catch) | boomerang knight |
| `attack_staff` (staff jab) and `cast_staff` (raise staff, slam) | wizard, witch, totem master, Lisandra |
| `cast_wand` (flick forward) | necromancer, astronomer |
| `cast_two_hand` (both arms up, long) | every big spell |
| `play_lute` (strum, loop) | bard |
| `shield_bash`, `shield_raise` | paladin, lancer |

### Class only

| Class | Clips |
|---|---|
| Paladin | `smite` (hammer from overhead), `pray` (kneel, light) |
| Ranger | `volley` (three fast shots up), `whistle` (calls the wolf) |
| Wizard | `meteor` (pull down from the sky), `nova` (arms out, spin) |
| Necromancer | `raise` (hand lifts something out of the ground), `curse` (slow point) |
| Barbarian | `whirlwind` (spin, loop), `leap_slam`, `ground_slam`, `roar` |
| Dragoon | `jump_up` (leaves the screen), `dive_land` (spear first), `breath` |
| Totem Master | `plant_totem` (drive it into the ground), `spirit_call` |
| Death Knight | `obliterate` (huge two-handed cleave), `death_coil` (off-hand throw) |
| Astronomer | `chart` (draws in the air), `pull_down` (star fall) |
| Carrion Witch | `hex` (pin in the poppet), `release_crows` (cloak thrown open) |
| Bard | `ballad` (plays facing friends), `sharp_note` (one hard strum) |
| Slime Lord | `belly_flop`, `split` (a slimeling drops off), `spit` |
| Boomerang Knight | `twin_throw`, `blade_spin` |
| Lancer | `shield_wall` (plant the tower shield), `charge` (lance couched, run), `rally` (banner up) |
| Dragon Knight | `fire_breath`, `scales` (arms crossed, flex), `call_whelp` |
| Gunner | `grenade_lob`, `deploy_turret` (kneel, set down), `fan_fire` |
| Lisandra | `snap` (the finger snap), `lantern_up`, `candle_wave` (sweep of the hand) |
| Homunculus | `hammer_blessing` (as if at the anvil), `beam` (hands on hips, proud) |

### Monsters only

| Model | Clips |
|---|---|
| All zombies | `idle` (sway, groan), `shamble` (walk), `alert` (head snaps round, arms up: plays under the red **!**), `rake` (two-arm swipe), `hit`, `dead`, `rise` (out of the ground) |
| Gnawer | `lope` (four-limbed run), `bite` |
| Lurker | `play_dead` (lying still, loop), `spring_up`, `pounce` |
| Bonesack | `retch` (ranged spit), `burst` (the death) |
| Brute | `chain_sweep` (wide spin), `slam` (two fists down), `roar` |

### Summons and scenery

Wolf: `idle`, `run`, `bite`, `hit`, `dead`. Slime: `idle`, `hop`, `lunge`, `dead`. Whelp: `hover`,
`fly`, `spit`, `dead`. Skeleton, ghoul and squire use the humanoid set. Turret: `idle`, `fire`,
`break`. Totem: `idle` (faces glow), `pulse`, `break`. Chest: `open`. Trees: none.

## 9. Putting a finished model in the game

1. Save the file as `assets/models/<key>.glb` (animations inside the same file).
2. Add it to `assets/models/manifest.json`. Lisandra's entry is the worked example:

```json
{
  "lisandra": {
    "file": "lisandra.glb",
    "height": 1.7,
    "inPlace": true,
    "lift": 0.15,
    "normal": 0.5,
    "outline": 0.018,
    "bones": { "Spine": [1.15, 1, 1.15], "Head": 1.4, "LeftUpLeg": 0.85, "RightUpLeg": 0.85, "LeftHand": 1.15, "RightHand": 1.15 },
    "glow": { "bone": "Hips", "at": [16.9, -33.9, 13.9], "color": "#e8922e", "size": 0.24, "opacity": 0.55, "light": 2.2, "held": { "lantern": "LeftHand" } },
    "anims": { "idle": "Idle", "walk": "Walk_Bent", "attack": "Bolt", "cast": "Cast", "hit": "Hit", "dead": "Dead_Fall", "cheer": "Victory" },
    "speed": { "walk": 1.4 }
  }
}
```

| Field | What it does |
|---|---|
| `height` | how tall she stands, in tiles (a stand-in is 1.6) |
| `turn` | radians, if the model faces the wrong way |
| `anims` | the game's state names mapped to the clip names inside the file |
| `speed` | playback speed per state |
| `inPlace` | flattens the root bone's sideways and forward travel, so Mixamo clips stay on their tile |
| `lift` | how much of the model's own colour glows back; dark costumes need a little |
| `normal` | normal map strength; Meshy's bakes sparkle at this distance unless it is turned down |
| `outline` | thickness of the dark hull round the figure, in the model's own units |
| `bones` | scales for bones whose names end with the key: bigger head and hat, shorter legs, the compact tactics look |
| `glow` | a lit thing she carries: a glow and a small light at a bone, which moves to another bone in the states listed in `held` |
| `trim` | `{state: [from, to]}`: the seconds of the clip to keep for that state; library clips come with long wind-ups, and a blow has to land 0.26 s after it starts |
| `matte` | `false` keeps the file's metalness (there is no environment to reflect, so the default reads metal as paint) |
| `bank` | the clip bank the model plays instead of clips of its own (`heroes` or `folk`: `assets/models/clips/`, `src/gfx/clipbank.js`); `anims` then names the bank's clips |
| `dye` | a palette from `src/gfx/dye.js` (`PALETTES`) the body wears until armour paints over it; only bm's bodies can be dyed (below) |
| `hold` | where a class's gear sits in the hand at the idle, for a body the default grip doesn't suit: `haft` the way a mace or hammer head points (`[x, y, z]`, the body facing +Z, its right hand on -X), `at` the fist's middle in the right hand bone's own frame and units (as a prop's `at`), `pommel` how far the haft's end stands out of the fist, in metres. The slime lords hang the mace head down, ahead and out, clear of the belly, through fingers `tools/blender/handcurl.py` closed |
| `props` | held models, each `{file, bone, at, rot, scale}`: a weapon's own file hung on the bone whose name ends with `bone`, placed at `at` and turned by the quaternion `rot` in that bone's frame. Don't work these out by hand: `Target.props()` in `retarget.py` prints them after `build`, and the clips are made to suit them (the lancers' entries are the example) |

| `feet` | `false` leaves the feet as the takes have them. Otherwise each frame a leg whose toes turn out past 18 degrees (or in past 8) from the way the body faces is rolled about its hip-to-ankle line until they don't: the foot stays planted and the knee comes round with it (`plantFeet` in `models.js`). The shared idles stood duck-footed, the batch-9 one with both feet out over 50 degrees |
| `gait` | the legs of a figure with Meshy's leg joints are taken over once the clips have posed it (`src/gfx/gait.js`). In `walk` and `run` each foot follows a path made in code, in step with the clip: flat while it stands, rolled off the ball, swung straight ahead under its own hip, set down on the heel; the hips vault over whichever foot holds the weight. In every other clip a foot near the floor is laid flat on it and one that went through is lifted back. `false` turns it off; `"gown"` is the short low step of a long skirt, `"dead"` the shamble, `"heavy"` a wider, shorter one; or `{ stride, lift, width, out, jog }` (a step's length and height against the usual, how wide the feet track against the hips, the toes' turn-out in degrees, and `jog: true` to run on the walk's short step, as someone in a gown does). A figure on a clip bank (`bank`) is left alone: bm's rig walks as it was made |
| `girth` | before any of that the skin of a Meshy figure's legs is mended once per file (`mendLegs` in `src/gfx/skirt.js`): the auto-rig hangs toe tips, soles, heel plates, boot tops, wraps and cuffs on the hips, the thigh or the other leg, and they stay behind when the leg walks off. Skin joined to a leg's own, below the knee and close to the bone, goes to that leg. `girth` (1) is how far out from the bone still counts, against the usual: more for thick legs (the brute, 1.6). `cuff` (0.06) is how far over the knee, in leg lengths, a boot's cuff may stand and still be the shin's. A figure on a clip bank is left alone |
| `skirt` | cloth that hangs on the legs (a gown, a robe, a long coat, a tabard, a cape to the calves) gets four bones of its own, a thigh and a shin a side, that follow the leg part of the way and a moment late (`src/gfx/skirt.js`). Whatever is skinned to a leg but lies outside the leg itself is cloth; the skin is shared between the two where they meet. `true`, or `{ follow, r, lag, feet, shoe, carry, settle }`: how much of a small swing the cloth takes (0.4; a big one, a kneel or a fall, carries it whole), the leg's thickness against the usual (0 gives the cloth all of it, for legs nobody sees), the seconds it trails by, `feet: false` to leave what the feet carry alone, how far out from the foot still counts as shoe (1; less under a hem that lies on the boots), the swing in radians past which the cloth goes with the leg whole (0.6; 1.4 for a floor-length gown, so a stride does not throw it), and `settle`, seconds, for a full gown: it hangs upright from the waist however the hips lean, and a stance with one foot forward lets it close again at that pace (Lisandra). Don't set it on a figure in plate: greaves stand off the leg as cloth does |

Out of a fight the party and the recruits waiting to be asked carry their gear put away (`stowGear` in `src/gfx/gear.js`;
`heroModel(h, true)` in `explore.js`): shields, polearms, bows, lutes and anything longer than a belt takes across the
back, swords, axes, maces, knives, wands, boomerangs and pistols at the hip, a blade hilt up and cross-drawn, a pistol
holstered muzzle down with its butt to the rear, a bow and a long blade flat to the back. Where is measured off the
body's own skinned mesh in the first frame of its idle (not the fight's stance, which turns the torso), in the torso's
own frame for the back and the pelvis's for the hips, and each piece is laid a finger's width off the body by the side of
it that lies against it (a staff's shaft, not its head). What is on the back follows the torso as a whole (hips to neck,
shoulder to shoulder), not one spine bone. A lance (any pole over 2.6 m) is too long for a back and
stays upright in the hand. A manifest's `props` go too, by their file (`shield` in the name: the back). In a fight, on
the party screen and in character creation the gear is in hand. The viewer's Stowed button shows it.

A key with no entry keeps its stand-in, so they can arrive one at a time. Once a key has its entry its stand-in is
never built, so take its case out of `makeZombie` (or `makePerson`'s `KIT`) then.

Bodies are loaded only near the party (`Explore.rouse`: `wake`/`sleep` in `models.js`) and their files freed once
nobody near wears them, so that a phone can hold the world. Anything that takes a figure off the stage for good calls
`sleep(model)` first.

### The states a model can have

Every model needs the first seven. The rest fall back if missing (in brackets).

`idle`, `walk`, `attack`, `cast`, `hit`, `dead`, `cheer`; then `run` (walk), `jump` (keeps walking),
`wounded` (idle; played under 30% life), `stunned` (idle), `guard` (idle; played while guarded),
`revive` (idle), `talk` (idle; played while that character is speaking), `item` (cast), `taunt` (nothing;
played after putting one of the dead down), `point` (nothing; the leader, when placement opens). A skill can name its own state with `anim` in
`src/data/classes.js` (Lisandra's are `cast_bolt`, `snap`, `lantern`, `wave`; the Lancer's are `thrust`, `guard_up`, `rally`,
`charge`); a model without it plays
`cast` or `attack`.

### bm's bodies: recruits and what they wear

`python tools/bm/heroes.py` brings 38 of bm's 44 hero bodies over to `assets/models/heroes/`. Each comes in under two
kinds of key:

| Key | What it is |
|---|---|
| `hero_<body>` | the body a recruit walks in, named by the recruit's `model` in `src/data/cast.js` (`hero_archer_f6` is Marigold) |
| `<class>_<g>_t<tier>` | the same body as an armour tier: worn by anyone of that class once their armour is that tier or better (`explore.js`, `bodyKey`) |

Every one shares bm's rig and plays its clip bank. Each is cut, vertex by vertex, into the pieces of bm's harness
(helm, chest, shoulders, arms, legs, boots, mail, in the file's `pieces` extra and its `_PIECE` attribute), and beside
it is `<body>.dye.png`, which texels are dyed cloth or enamel (red), bare steel, ivory or undyed cloth (green), and
gilt (blue). bm's own recolour rule decides each one.

`src/gfx/dye.js` paints each piece by what covers it there. The helm paints the head. The armour paints the chest,
shoulders, arms, legs and feet, each in its own part of the item's skin: one of bm's 152 player skins
(`src/data/skins.js`), rolled with the item from those of its rarity. That gives the part's cloth, its trim and a weave
of bm's, laid on the cloth with the shading kept. The metal is toned by the item's tier, from rust-brown to the blue of
Mithril. A part nothing covers wears the recruit's own `palette`. Eight bodies came with crosses in their paint, and have them
painted off as they are copied (`tools/bm/marks/README.md`). Six more have crosses sculpted into the mesh, which paint
can't reach: paladin_m2, f1 and f2, lancer_m2, m3 and m4 stay in bm (`SCULPTED` in `heroes.py`) until someone
re-sculpts them. Re-sculpting means smoothing each cross off its breastplate or tabard and keeping the UVs.

## 10. Lisandra, as done

Source: `LISANDRA OLD.glb` (Meshy, Mixamo rig, 51 MB). The game copy is `assets/models/lisandra.glb`
(2.2 MB: textures at 1024 as JPEG, sword clips dropped). The Blender working file with every clip is
saved beside the source as `LISANDRA OLD - tactics.blend`.

Her seventeen clips were composed in Blender from poses of the clips the model came with (a pose from one
clip for some bones, blended, retimed or reversed), all on one bent idle so nothing snaps:

`Idle`, `Walk_Bent`, `Run_Bent`, `Hop`, `Bolt` (Old Tricks and her plain attack), `Snap` (The Snap),
`Lantern_Up` (Lantern Light; the glow moves to her raised hand), `Wave` (Wave of Candles), `Cast`, `Hit`,
`Stunned`, `Wounded`, `Dead_Fall`, `Revive`, `Victory`, `Talk`, `Drink`.

The texture was regraded for this camera: lifted out of the dark, the hat pushed to night indigo, the
mantle to wine, the pale cloth to dirty parchment.

Two critics reviewed her twice, one on animation and one on how she sits in the game. Scores went from
4 and 4 to 6 and 6.5, and the second round of fixes went in after that without a third review. What they
still wanted and has not been done: a guard or dodge reaction, a distinct charge-and-hold for the generic
cast, and darker gloves.

## 11. Stevie the Stronger, as done

Source: `Stevie the Stronger.glb` (Meshy, the same Mixamo rig as Lisandra, but only a walk and a run).
The game copy is `assets/models/stevie.glb` (2.3 MB); the Blender working file is saved beside the source
as `Stevie the Stronger - tactics.blend`.

Her clips were **retargeted from Lisandra's motion library**. The two models share bone names but not
bind poses, so each of Lisandra's poses is carried over in armature space through an offset measured where
both are known to be in the same pose: frame 0 of the walk they share. Lisandra's walk, sent through that,
lands within 8 degrees of Stevie's own walk on every bone. The same route will serve any other model on
this rig that arrives with a walk.

Her twenty-one clips, on an upright idle (she is not bent):

- the same list as Lisandra's: `Idle`, `Walk`, `Run`, `Hop`, `Cast`, `Hit`, `Stunned`, `Wounded`,
  `Dead_Fall`, `Revive`, `Victory`, `Talk`, `Drink`
- the lance and shield: `Thrust` (Lance Thrust and her plain attack), `Charge` (Lance Charge),
  `Guard_Up` (Tower Shield), `Guard` (how she stands while guarded), `Rally` (Squire Knight),
  `Shield_Bash` (mapped as `bash`; nothing uses it yet)
- her own: `Flex` (the `taunt` after a kill), `Point` (when she leads and placement opens)

She has no spear or shield in her hands: weapons are separate models (section 4) and none exist yet, so
the thrust is an empty-handed lunge for now. She has not been through the critics.

## 12. The five dead, as done

*These first five were replaced under the same keys by the ornate ones of the sixth batch (further down); this is
how the first ones were made.*

All five zombies are in: `zombie_shambler`, `zombie_gnawer`, `zombie_lurker`, `zombie_bonesack`, `zombie_brute`
(about 1.1 MB each: 12k triangles, one 1024 JPEG). Made entirely through the Meshy API, 241 credits for the five:

1. a design picture from the section 5 subject line plus the style block (text to image, `nano-banana-pro`, T-pose);
2. image to 3D with `meshy-t2.5` smart topology at 12,000 triangles and the `meshy-n1` texture;
3. Meshy's auto-rig (bones are plain `Hips`, `Spine`, `Head`, `LeftUpLeg`..., no `mixamorig:` prefix, so Lisandra's
   library does not retarget onto them without a rename);
4. clips from Meshy's animation library, merged into the one file, then trimmed and sped up in the manifest.

| State | Clip | Who |
|---|---|---|
| `idle` | `Idle` | all |
| `walk` | `Mummy_Stagger_inplace` / `Lean_Forward_Sprint_inplace` / `Cautious_Crouch_Walk_Forward_inplace` / `Slow_Orc_Walk_inplace` | shambler / gnawer / lurker / bonesack and brute |
| `attack` | `Punch_Forward_with_Both_Fists` (the rake and the bite); `Charged_Ground_Slam` | all; brute |
| `cast`, `cheer` | `Zombie_Scream` (the bonesack's retch) | all |
| `pounce` | `Jumping_Punch`, the landing half | lurker (Pounce names it with `anim`) |
| `sweep` | `Axe_Spin_Attack` | brute (Chain Sweep names it with `anim`) |
| `hit`, `dead` | `Hit_Reaction`, `Dead` | all |

Not made: `alert`, `rise`, the gnawer's four-limbed lope (the rig is a biped's; it sprints bent forward instead),
the lurker's `play_dead` (it lies in the last frame of `dead`), the bonesack's `burst`. They have not been through the critics,
and have only been looked at posed in the square, not in a fight.

## 12a. bm's monsters, as brought over

`python tools/bm/foes.py` brings bm's monsters over to `assets/models/foes/` and writes their manifest entries (88 keys:
the nine kinds of the pines that came first, and the thirty below). Nothing here goes through Meshy: each file is bm's
own body with its own clips, slimmed on the way by `tools/bm/slim.py` (colour maps to 2048 at most and normal maps to
1024, both as JPEG; the roughness maps the game never reads to a few pixels; vertices that were stored twice welded;
tracks that only hold the rest pose dropped). The rig and the clips are kept as they were. A second or third look of a
kind is the same key with `_2`, `_3` after it, and a pack draws from all of them.

What the script had to make or mend, so nobody mends it twice:

- **The dragons** walk on a bone named `root`, so their entries say `"inPlace": "root"` (the loader holds that bone on
  its tile instead of the hips). They keep 24 of bm's 61 clips; the abyssal mouth keeps 14 of 26.
- **The abyssal mouth and the gravehart** came without a flinch: `hit` is the first third of a second of the death, out
  and back. **The crab** came with neither a rest, a flinch nor a death: its `idle` is the start of its bite played
  slowly out and back, its `death` is made (the legs fold and the shell drops), and its `hit` is cut from that.
- **`zombie_girl_2`** (`zombie_child_4`) had its hips half a metre higher in the rig than its clips knew, and sank
  through the floor to die: `rehip` in `foes.py` rescales the hips' travel.
- **What they carry** is not in the file: `FOE_GEAR` in `src/data/gear.js` gives each armed kind a row of looks for the
  right hand and one for the left arm.
- **Left in bm:** `necromancer_f1` (a cross at her throat on an atlas too scattered to paint off), the goat men in
  gold, the first werewolf and flesh spider that later ones replaced, `zombie_rig.glb` and `assets/monsters/necromancer`.

The subject lines are in `tools/meshy/prompts.json` like any other kind's, for the day one of these is remade.

| Key | bm's bodies | Height | States past the eight | Subject line |
|---|---|---|---|---|
| `zombie_kobold` to `_2` | kobold_1, kobold_3 | 1.3 | jump, pounce, slam, sweep, taunt, throw | A waist-high red-scaled kobold, a horned lizard head, a long tail, a patched leather hood and belt pouches, bandaged shins, clawed bare feet |
| `zombie_kobold_armored` to `_3` | kobold_armored_1, kobold_armored_2, kobold_armored_3 | 1.4 | jump, pounce, slam, sweep, taunt, throw | A waist-high red-scaled kobold in mismatched steel plate too large for it, a horned lizard head, a spined tail, plain pauldrons with no device |
| `zombie_child` to `_5` | zombie_boy_1, zombie_girl_1, zombie_boy_2, zombie_girl_2, zombie_boy_3 | 1.12 | jump, pounce, slam, sweep, taunt | A dead village child of about eight, grey skin, a torn linen smock and one wrapped foot, matted hair over the face, head hung, hands curled |
| `zombie_mannequin` to `_3` | mannequin_1, mannequin_2, mannequin_3 | 1.75 | drag, jump, pounce, slam, sweep, taunt | A life-size wooden dressmaker's mannequin walking on jointed limbs, cracked varnish, ball joints at shoulder, elbow and knee, a blank face with no features, a pinned scrap of grey cloth |
| `zombie_night_demon` to `_3` | night_demon_black, night_demon_blue, night_demon_red | 2.6 | drag, jump, pounce, slam, sweep, taunt | A tall gaunt winged demon, charcoal skin, long swept horns, tattered bat wings folded high, long clawed hands, a hollow ribcage, no eyes |
| `zombie_goatman` to `_3` | goatman_bw, goatman_black, goatman_white | 2.2 | jump, pounce, slam, sweep, taunt | A tall goat-headed man, a black-and-white pelt, curled horns, hooved backward-bent legs, a hide loincloth and a rope belt of bones, broad bare chest |
| `zombie_werebat` | werebat | 2.1 | jump, pounce, slam, sweep, taunt | A man-sized bat walking upright, dark brown fur, huge ears, wing membranes stretched from wrist to ankle, a short muzzle full of needle teeth, clawed feet |
| `zombie_harpy_queen` | harpy_queen | 2.4 | jump, pounce, slam, sweep, taunt | A tall harpy matriarch, the grey torso of a woman on taloned bird legs, broad feathered wings for arms, a crest of long plumes, a collar of tarnished gold rings, no device |
| `zombie_dragonling` to `_2` | dragonling_black, dragonling_undead | 1.6 | bite, breath, jump, pounce, slam, sweep, taunt | A man-sized young dragon walking upright, black scales, small wings, a ridged tail, a horned narrow head, long hind claws |
| `zombie_bone_knight` | skeleton_knight_giant | 3.4 | guard, jump, pounce, slam, sweep, taunt | A giant skeleton in dented crimson plate, a bare skull with no helm, broad layered pauldrons, a split tasset skirt, plain armour with no device |
| `zombie_red_knight` | plague_knight_red | 2.25 | guard, jump, pounce, slam, sweep, taunt | A tall knight in blood-red plate over a grey surcoat, a beaked plague-doctor helm with a wide brim, plain armour with no device, nothing painted on the cloth |
| `zombie_dread_knight` to `_6` | velscour_knight_1, velscour_knight_2, velscour_knight_3, velscour_knight_4, velscour_knight_5, velscour_knight_6 | 2.05 | guard, jump, pounce, slam, sweep, taunt | A tall knight in black fluted plate, a horned close helm with no face showing, a torn dark red cloak and tabard with nothing painted on them, spiked pauldrons |
| `zombie_dread_lancer` to `_3` | velscour_lancer, velscour_lancer_2, velscour_lancer_3 | 2.05 | guard, jump, pounce, slam, sweep, taunt | A tall knight in black fluted plate built to ride, a winged close helm, a long torn dark red cloak, a lance rest on the breastplate, nothing painted on the cloth |
| `zombie_possessed_knight` to `_3` | possessed_knight_1, possessed_knight_2, possessed_knight_3 | 2.05 | guard, jump, pounce, slam, sweep, taunt | A young knight in dark steel plate with the helm lost, a bowl of dark hair, a slack pale face with white eyes, a torn grey cloak, plain armour with no device |
| `zombie_necro_lord` to `_2` | necromancer_lord, necromancer_lord_2 | 2.3 | jump, pounce, slam, sweep, taunt, throw | A tall lord of the dead in black layered robes over tarnished mail, a crown of horn spikes on a deep hood, a gaunt grey face, bone clasps, long ringed fingers, no device |
| `zombie_witch` to `_2` | necromancer_f2, necromancer_3 | 1.8 | jump, pounce, slam, sweep, taunt, throw | A gaunt pale woman in a long black gown and a deep hood, a bone-white face with dark eyes, a necklace of finger bones, long sleeves torn at the hem, no device |
| `zombie_armored_giant` | plague_giant_armored | 3.4 | jump, pounce, slam, sweep, taunt | A giant fat corpse in rusted plate that no longer closes over its belly, the belly split and stitched, a pot helm with a slit, a ragged hide skirt, iron boots |
| `zombie_worm` to `_2` | worm_1, worm_2 | 3.4 | bite, breath, burrow, emerge, pounce, revive, slam, sweep, taunt | A great pale burrowing worm reared up to twice a man's height, a ringed segmented body, a round mouth ringed with hooked mandibles, no eyes, earth clinging to its hide |
| `zombie_flesh_demon` | flesh_spider_demon | 2.3 | bite, jump, pounce, slam, sweep, taunt | A horse-sized spider of raw pink flesh, a swollen stitched abdomen, a cluster of blind eyes, eight long jointed legs ending in bone hooks, dripping fangs |
| `zombie_ghoul` to `_6` | ghoul_1, ghoul_2, ghoul_3, ghoul_4, ghoul_5, ghoul_6 | 1.75 | bite, crawl, drag, fall, pounce, revive, slam, sweep, taunt | A risen villager long in the ground, grey flesh open to the ribs, the rags of work clothes, bare feet, a hunched back, arms reaching |
| `zombie_ogre` | ogre | 2.9 | bite, crawl, drag, fall, pounce, revive, slam, sweep, taunt | A huge dead ogre, pale grey skin, a bald scarred head, a pot belly, a single leather pauldron and a kilt of hides, bare feet, hands like shovels |
| `zombie_evil_wizard` to `_3` | evil_wizard, magus_necromancer, zombie_necromancer | 1.85 | crawl, fall, guard, pounce, slam, sweep, taunt, tend, throw | A gaunt old wizard in a tattered black hooded robe, a long grey beard, a belt of pouches and small skulls, long thin hands, a plain dark stole with no marks on it |
| `zombie_abyssal_mouth` | abyssal_mouth | 3.6 | bite, drag, hover, jump, pounce, slam, sweep, taunt | A very tall thin robed figure whose face is a vertical mouth from brow to chin, a ring of dark iron floating over the head, long ragged sleeves, grey hands with too many joints |
| `zombie_bone_hydra` | bone_hydra | 3.2 | bite, breath, breath2, breath3, charge, jump, pounce, slam, stalk, sweep, taunt | A three-headed hydra made of yellowed bone, horned skulls on long vertebral necks, a ribcage body on four clawed legs, a spiked tail, strips of red sinew between the bones |
| `zombie_gravehart` | gravehart | 2.6 | bite, charge, jump, lope, pounce, slam, stalk, sweep, taunt | A great dead stag-wolf, grey shaggy pelt over an open ribcage, a wolf's jaw, tall gilded antlers, human skulls hung from its flanks on red cords, clawed paws |
| `zombie_crab` | crab | 1.1 | bite, jump, pounce, slam, stalk, sweep, taunt | A waist-high carrion crab, a rust-red knobbled shell, a round mouth of ringed teeth across the front, six bone-coloured scythe legs |
| `zombie_dragon_black` | dragon_black | 3.2 | bite, breath, breath2, buffet, fall, guard, hover, jump, land, pounce, revive, slam, spin, stunned, sweep, taunt | A great black dragon on four legs, wide wings, a long neck, a crown of swept horns, a spined back and tail, dull red under the wings |
| `zombie_dragon_green` | dragon_green | 3.2 | bite, breath, breath2, buffet, fall, guard, hover, jump, land, pounce, revive, slam, spin, stunned, sweep, taunt | A great green dragon on four legs, wide wings, a long neck, a crown of swept horns, a spined back and tail, moss-dark scales |
| `zombie_dragon_red` | dragon_red | 3.2 | bite, breath, breath2, buffet, fall, guard, hover, jump, land, pounce, revive, slam, spin, stunned, sweep, taunt | A great red dragon on four legs, wide wings, a long neck, a crown of swept horns, a spined back and tail, ember-bright under the scales |
| `zombie_dragon_undead` | dragon_undead | 3.2 | bite, breath, breath2, buffet, fall, guard, hover, jump, land, pounce, revive, slam, spin, stunned, sweep, taunt | A great dragon long dead on four legs, grey hide rotted to the bone along the ribs and wings, holes in the wing membrane, a horned skull with empty sockets |

The big ones (the bone knight, the armoured giant, the worm, the ogre, the bosses) stand on one tile like everyone else
and are drawn at their height; in `enemies.js` they carry `huge` (or `boss`, `lord`), which is the flag for a body that
is not shoved about.

## 12. Making a model from nothing: the Meshy route

The class models were made this way, start to finish, for 29 credits each.

**The prompts live in `tools/meshy/prompts.json`**: the look, the style blocks, the negative prompt and a
subject line for every model in the game. `node tools/meshy/prompt.mjs <key>` prints one ready to paste
(`... <key> image` for the picture step, `... <key> 3` to add tier-3 armour); with no key it lists them all.
Change a prompt there, not here.

1. **Picture** (9 credits): `meshy_text_to_image`, `nano-banana-pro`, `pose_mode: a-pose`, with the
   `image` prompt. Look at it: right class, right palette, and no letters or marks anywhere (the V and T
   rule). The pictures are kept in `art/concepts/<key>.png`.
2. **3D** (15): `meshy_image_to_3d` from that picture, `meshy-t2.5` smart topology at 30,000 triangles
   (15,000 before the ornate restyle), texture `meshy-n1`, `pose_mode: a-pose`.
3. **Rig** (5): `meshy_rig`. Download `Animation_Walking_withSkin.glb` from its result: the model, its
   skeleton and the walk the next step calibrates on.
4. **Animations** (no credits): in Blender, open the motion library `LISANDRA OLD - tactics.blend`, then

   ```python
   exec(open(r"<repo>/tools/blender/retarget.py").read())
   T = Target("paladin_m", r"<path>/paladin_m_walk.glb")
   T.build("paladin")                       # the common set plus the class's own clips
   T.sheet(["Idle", "Swing", "Smite"], "check")
   T.export(r"<repo>/assets/models/paladin_m.glb")
   ```

   It renames Meshy's bones to the library's, measures the offset between the two figures on frame 0 of
   the walk, carries every library pose across, and composes the clips. It prints how far the library's
   walk lands from the model's own (8 to 12 degrees at worst on these three). A new class is one more
   branch in `build()`.
5. **Game**: an entry in `assets/models/manifest.json` (copy `paladin_m`'s), and `anim` on the class's
   skills in `src/data/classes.js` so each skill plays its own clip.

Every model made this way has the common sixteen: `Idle`, `Walk`, `Run`, `Hop`, `Cast`, `Hit`, `Stunned`,
`Wounded`, `Dead_Fall`, `Revive`, `Victory`, `Talk`, `Drink`, `Guard`, `Point`, `Flex`. On top of those:

| Class (models made) | Its own clips |
|---|---|
| Paladin (`paladin_m`, `paladin_f`) | `Swing` (plain attack), `Smite`, `Bolt` (Bolt of Light), `Bless` (Blessed Light), `Wave` (Hallowed Ground), `Shield_Bash` (unused) |
| Ranger (`ranger_m`, `ranger_f`) | `Shoot` (plain attack, Quick Shot, Fan of Arrows), `Volley` (Rain of Arrows), `Call` (Wolf Pack) |
| Wizard (`wizard_m`, `wizard_f`) | `Bolt` (plain attack, Fire Bolt), `Wave` (Hoar Ring), `Meteor`; Chain Lightning uses `Cast` |
| Barbarian (`barbarian_m`, `barbarian_f`) | `Swing` (plain attack), `Bash`, `Leap`, `Whirl` (Axe Wheel), `Slam` (Earthquake) |
| Necromancer (`necromancer_m`) | `Bolt` (plain attack, Bone Spike), `Raise` (Grave Servant), `Curse` (Weaken); Burst Grave uses `Cast` |
| Dragoon (`dragoon_m`) | `Thrust` (plain attack, Lance Jab), `Leap` (Up and Over, Wyrm Drop), `Breath` (Dragon Breath) |
| Death Knight (`death_knight_m`) | `Swing` (plain attack, Cold Cut), `Bolt` (Life Thief), `Raise` (Something Hungry), `Smite` (Winter’s Edge) |
| Carrion Witch (`carrion_witch_f`) | `Bolt` (plain attack, Rot Bolt), `Wave` (Crow Swarm), `Hex` (Voodoo Doll); Foul Rain uses `Cast` |
| Bard (`bard_m`) | `Strum` (plain attack, Plucked Note), `Ballad` (Ballad of Valor, Lullaby), `Bless` (Hymn of Mending) |

Thirteen models have been made this way, in two batches. None holds a weapon yet (section 4), and none has
been through the critics.

**Still stand-ins:** the other sex of necromancer, dragoon, death knight, carrion witch and bard; both sexes
of totem master, astronomer, slime lord, boomerang knight, lancer, dragon knight and gunner; the summons; the
townsfolk.

### The ornate restyle

All eighteen humans (the five of the party and the thirteen class models) were then made again from new
pictures in the ornate grimdark look of `prompts.json`, the same route at 30,000 triangles, and replaced the
first models under the same keys. The Blender working file holding all eighteen is
`v2 ornate (eighteen) - tactics.blend` in the meshy folder. What changed in the recipe:

- **No stylising.** The restyled entries have no `bones`, `outline`, `lift` or `normal`: the figures keep the
  proportions and the shading they were drawn with. What makes them read on dark ground is not per model: every
  party member and every one of the dead gets an edge light and a thin outline in its side's colour, a ring at its
  feet and its darks lifted a little, at run time (`src/gfx/outline.js`, tuned in its `LOOK`).
- **Height by the head.** Meshy places `HeadTop_End` wherever a hat ends, so stature is measured from the
  `Head` bone as 0.87 of the body, and `height` = wanted head height in tiles x whole height / stature.
- **New class branches** in `retarget.py`: `lancer` (Stevie: `Thrust`, `Guard_Up`, `Rally`, `Charge`,
  `Shield_Bash`), `arcane_sorcerer` (Lily: `Bolt`, `Bless`, `Meteor`, `Wave`), `boomerang_knight` (Jamie:
  `Throw`, `Twin`, `Whirl`, `Typhoon`), and `doorkeeper`, which carries Lisandra's seventeen library clips
  across whole. `T.retarget(src, name=...)` writes a clip under any name.
- **Look at the picture for marks.** The necromancer's coffin lids came back with crosses; they were painted
  out of the picture before the 3D step and the prompt now asks for plain lids.

`viewer.html` (same server) shows any set of models side by side with every clip, the game's lights and
camera, and frame stepping: `viewer.html?m=lily,jamie` opens those two.

**Things learnt.** Look at every picture before the 3D step: the first death knight came back with a chest
emblem made of V-shaped chevrons and was redrawn (its prompt now says "no emblem"). The two sexes of a class
come out in the same uniform but not always the same colours (the two wizards' hats differ). A rigging call
made before its 3D task has finished is refused without charge; wait and call again.

### The fifth batch: the last class bodies, and three summons

`totem_master_m` and `_f`, `slime_lord_m` and `_f`, `dragon_knight_m` and `_f`, `gunner_f`, and the summons
`skeleton`, `ghoul` and `squire` (20,000 triangles; the squire's prompt takes the character style, the other two
the monster one). Summons now go through the manifest like everyone else: `battle.js` asks
`withOverride` for the summon's key. All of them have their models, so there are no summon stand-ins any more: a new
summon needs its manifest entry before it can be seen. New branches in
`build()`:

| Branch | Its own clips |
|---|---|
| `totem_master` | `Bolt` (plain attack, Spirit Strike), `Slam` (The Ground Answers), `Plant` (Mending and Spitting Posts: a post lifted, raised overhead and driven into the ground) |
| `slime_lord` | `Swing` (plain attack), `Bolt` (Slime Ball), `Slam` (Body Slam, the leap), `Split` (Slimeling: shaken all over, a lump let go), `Wave` (Acid Splash) |
| `dragon_knight` | `Swing` (plain attack, Flame Slash), `Breath` (Fire Breath, the dragoon's), `Scales` (Dragon Scales: arms crossed, then thrown wide), `Call` (Summon Whelp) |
| `gunner` | `Shoot` (plain attack, Pistol Shot), `Fan` (Hail of Lead: four shots swept across), `Lob` (Grenade, underarm), `Deploy` (Gun Turret: down on the knees) |
| `skeleton`, `ghoul`, `squire` | `Swing`, `Rake` (both hands up, then raking down), `Thrust` |

The slime lords hold their arms 22 degrees out (round as a cask), the dragon knights and totem masters 15. The slime
is drawn see-through but the game draws bodies solid, so they read as glossy cobalt.

### The sixth batch: the dead again, five creatures, and the scenery

Twenty models for 505 credits: the five dead redrawn in the ornate look, the five summons that are not people,
and ten pieces of scenery. Pictures `nano-banana-pro` (9 credits; creatures stand square instead of in an A-pose,
`creature_image` in `prompts.json`), 3D `meshy-t2.5` with `meshy-n1` (15), and a rig (5) for the dead only. The
pictures are kept in `art/concepts/v2/`, and the Blender working file with all fifty-eight models of the
ornate look is `v2 ornate (fifty-eight) - tactics.blend` in the meshy folder.

**The dead** are rigged by Meshy and built by `retarget.py` like the classes (`T.build("zombie_brute")`), on a
branch of their own: one slumped idle under every clip (back and neck bent, arms hung forward from the shoulders,
knees given), a squat measured with both feet flat so a crouch stays on its soles, and per kind the lean, the reach
and the walk's sway. The library's `Run`, `Victory`, `Talk`, `Drink`, `Point` and `Flex` are left out.

| Key | `height` | Its own clips, on top of `Idle`, `Walk`, `Hop`, `Roar` (cast, cheer, taunt), `Hit`, `Dead_Fall`, `Revive`, `Wounded`, `Stunned`, `Guard` |
|---|---|---|
| `zombie_shambler` | 1.7 | `Rake` (attack): both arms up, raked down |
| `zombie_gnawer` | 1.65 | `Bite` (attack): a lunge of the head, the bite, a tearing twist |
| `zombie_lurker` | 1.8 | `Rake` (attack), `Pounce` (coiled low, off the ground with the legs tucked, down on all fours) |
| `zombie_bonesack` | 1.6 | `Rake` (attack), `Retch` (cast: heaved up from the belly, the neck thrown forward) |
| `zombie_brute` | 2.3 | `Slam` (attack, and its Slam), `Sweep` (Chain Sweep: one whole turn, arms out) |

Meshy can lay the hips bone over (the brute's is tilted 45 degrees), so `retarget.py` now takes up as the
armature's Z (`self.Z`) wherever it locks the hips, sets the feet on the floor or turns the body, not as the hips'
own axis; before that the brute's slam left its feet 15 cm in the air.

**The creatures** (`wolf`, `slime`, `whelp`, `turret`, `totem`) have no Meshy rig (it is for two legs). Each is
rigged by hand in Blender: `tools/blender/creature.py` builds an armature bone by bone and skins the mesh by
distance to the bones (Meshy's meshes are shells within shells, and Blender's bone heat fails on them; the turret is
skinned rigid, head and base); `tools/blender/summons.py` holds each one's bones and hand-keyed clips. With the 3D
model imported as `<key>_s2`:

```python
exec(open(r"<repo>/tools/blender/creature.py").read()); exec(open(r"<repo>/tools/blender/summons.py").read())
prep("wolf", 0.95)                           # turned to face -Y, its height in metres, feet on the floor
arm, names = BUILD["wolf"]()                 # the armature and its clip names
export("wolf", arm, names, r"<repo>/assets/models/wolf.glb")
```

| Key | `height` | Clips (the game state they play) |
|---|---|---|
| `wolf` | 0.95 | `Idle`, `Run` (walk, run), `Bite` (attack), `Howl` (cast, cheer), `Hit`, `Dead` |
| `whelp` | 0.9 | `Hover` (idle; it never lands), `Fly` (walk, jump), `Spit` (attack, cast), `Roar` (cheer), `Hit`, `Dead` |
| `slime` | 0.7 | `Idle` (a slow wobble), `Hop` (walk, jump), `Lunge` (attack, cast), `Hit`, `Dead` (it runs flat) |
| `turret` | 0.9 | `Idle` (the head scanning), `Fire` (attack: recoil), `Hit`, `Break` (dead) |
| `totem` | 1.4 | `Idle`, `Pulse` (attack, cast, heal: the top face swells), `Hit`, `Break` (dead: it topples) |

**The scenery** is static, in `assets/props/`, made by `tools/blender/props.py` (`place` turns a piece to face
the game's south and sizes it in tiles, a tile being a metre; `split` gives a tree a trunk and a crown material;
`decimate`; `export`). `src/world/render.js` draws them with `loadProp(key)`, and keeps the old code-built shapes
for anything whose file is missing.

| Key | Size (wide x deep x tall, tiles) | In the world |
|---|---|---|
| `pine`, `oak` | made 1 tall; 1,563 and 2,717 triangles | every pine and oak of the map (about 3,100), scaled to the old trees' heights, each crown one of four greens; a fight takes the crowns and leaves the trunks |
| `cottage`, `townhouse` | 4.8 x 4.6 x 4.2; 4.8 x 4.6 x 5.5 | each building's `look` in `map.js`; a wide plot of townhouses takes two with their doors toward the middle (the inn has its own since the seventh batch); every other house is mirrored, and each is slid so its door is near the front tile |
| `well`, `bounty_board` | 1.3 x 1.1 x 1.8; 1.7 x 0.7 x 2.0 | the square |
| `market_stall`, `signpost` | 2.2 x 1.4 x 2.2; 1.7 x 1.0 x 2.3 | three stalls round the square, a signpost on each road out (`decor` in `map.js`) |
| `fence`, `stone_wall` | 2 tiles long each | the town's edge, leaving the roads open: stone near the four roads, fence beyond (`decor`) |

Every board, sign and sheet of parchment is blank, as the V and T rule asks. None of the twenty has been through
the critics.

### The seventh batch: the dead past the pines, the lands' trees, the inn and the forge

Twenty models for about 568 credits (550 were asked for; the dead tree took three pictures): the twelve dead of
the four lands, a tree for each land, the inn and the forge, and two class bodies, `boomerang_knight_f` and
`gunner_m`. The same route as the sixth batch (pictures in `art/concepts/v2/`); the Blender working file is now
`v2 ornate (seventy-eight) - tactics.blend` in the meshy folder.

**The dead** go through the zombie branch of `retarget.py`, each with its own posture (lean, neck, droop, arms,
knees) and walk; the dust husk runs on the gnawer's lunging gait. Two new clips, which the skills ask for by `anim`
in `enemies.js` (an unknown one falls back to the attack, so the stand-ins are unchanged):

| Key | `height` | Its own clips (the shared set as in the sixth batch) |
|---|---|---|
| `zombie_rimewalker` | 1.85 | `Rake` (attack) |
| `zombie_driftling` | 1.6 | `Bite` (attack), `Pounce` |
| `zombie_husk` | 1.6 | `Rake` (attack) |
| `zombie_slinger` | 1.7 | `Rake` (attack), `Throw` (Rib Throw: a rib wrenched out over the shoulder and slung) |
| `zombie_drowner` | 1.75 | `Rake` (attack), `Drag` (Drag Under: both hands out to seize, then hauled back and down) |
| `zombie_leechmother` | 1.75 | `Rake` (attack), `Retch` (cast) |
| `zombie_cinder` | 1.7 | `Rake` (attack) |
| `zombie_slagback` | 2.2 | `Slam` (attack), `Sweep` |
| `zombie_warden` | 2.6 | `Slam` (attack), `Sweep` (Winter Toll) |
| `zombie_dryking` | 2.5 | `Rake` (attack) |
| `zombie_abbess` | 2.3 | `Rake` (attack), `Drag` (Drag Under) |
| `zombie_stoker` | 2.6 | `Slam` (attack), `Sweep` |

The dry king's gold collar came out of the 3D step with faint marks like writing on it; they were painted out of
the texture in Blender (a blur over the gold of the collar band only) before export.

**The trees** take a plainer style block of their own, `style.tree` in `prompts.json` (`prompt.mjs` uses it for
`pine`, `oak`, `snowpine`, `dead_tree`, `char_tree` and `palm`): the village block put ironwork and stonework round
a tree's foot. The first dead tree stood in a stone planter under a roof and the second had iron spikes and a
brass band, one spike like a cross; the third, from the tree block, is clean. The charred tree and the snow pine
keep a few small stones at the foot, which are part of the root mesh and hardly show at the game's distance.

| Key | Size (wide x deep x tall, tiles) | In the world |
|---|---|---|
| `snowpine`, `dead_tree`, `char_tree`, `palm` | made 1 tall, about 4,600 triangles each, trunk and crown split | every tree of that kind in the lands (`KIND` in `render.js`), each crown tinted one of four shades; the code-built shapes stay for a missing file |
| `inn` | 9.7 x 4.7 x 6.0 | The Last Toll's whole 11-wide plot, instead of two townhouses |
| `forge` | 4.8 x 3.2 x 3.9 | The Proud Anvil. Meshy walled in the open smithy of the picture: it is a stone workshop with a timber front |

**The class bodies**: `boomerang_knight_f` (1.8, Jamie's clips: `Throw`, `Twin`, `Whirl`, `Typhoon`) and
`gunner_m` (1.82, `gunner_f`'s: `Shoot`, `Fan`, `Lob`, `Deploy`). The gunner's crossed bandoliers make an X of
gear on the chest, which was judged not to be a device. `bodyKey` prefers a bm tier body at or under the armour
worn, so `boomerang_knight_f` shows at tiers 1 and 2 only, and `gunner_m` not at all while `gunner_m_t1` is in the
manifest (it was taken out in the eighth batch).

### The eighth batch: the ninja, the eight recruits, the lords' places, two houses and a sarcophagus

Twenty models for about 530 credits (560 were asked for): the ninja's two class bodies, a body for each of the eight
recruits, each land's broken wall and standing stone, a second townhouse and cottage, and the crypt's sarcophagus.
The same route as the sixth batch (pictures in `art/concepts/v2/`); the Blender working file is now
`v2 ornate (ninety-eight) - tactics.blend` in the meshy folder.

**The ninja** (`ninja_m`, `ninja_f`) has a branch of its own in `retarget.py`, built on named hand positions (wind,
cut, through, jab, cock, fling): `Slash` (attack, Venom Edge), `Cuts` (Hundred Cuts, Last Cut: both hands in turn,
then a double jab), `Stars` (Throwing Stars, Caltrops: three flat throws), `Smoke` (Clay Smoke, Gone: the ball
raised, a dash, a crouch behind the arm) and `Step` (Behind You: low, then a cut out of it). The picture asked for
the knives sheathed at the small of the back, since an A-pose 3D step drops held weapons; in the game the knives come
from the gear. They cross in an X on the back, gear like the gunner's bandoliers. `ninja_m_t1` and `ninja_f_t1`
(bm bodies) are out of the manifest, so these show at tiers 1 and 2.

**The recruits** are named keys (`HEROES[id].model` in `cast.js`, so `bodyKey` takes them before any class body) and
wear their class body's clips: built with `T.build(<their class>)`. Their `height`s put each head where the class
bodies' are, so a hat, a crest or a crow on top makes the figure taller rather than the person smaller:

| Key | Class (clips as) | `height` |
|---|---|---|
| `wren` | ranger (`ranger_f`) | 1.7 |
| `ismene` | wizard (`wizard_f`) | 1.74 |
| `mortimer` | necromancer (`necromancer_m`) | 1.89 |
| `brakka` | barbarian (`barbarian_f`) | 1.96 |
| `kestrel` | dragoon (`dragoon_m`) | 1.94 |
| `maudlin` | carrion witch (`carrion_witch_f`) | 1.51 |
| `jasper` | bard (`bard_m`) | 1.92 |
| `flint` | gunner (`gunner_m`) | 1.86 |

Flint's breastplate first had tooling that read as letters: it was blurred out of the picture before the 3D step,
and the tooling Meshy painted back in its place (scrolls that might pass for runes) was painted out of the texture
in Blender, the dark strokes on his front's leather faces only. Jasper's papers are blank and Mortimer's tape is
gone in the 3D.

**The scenery** takes a third style block, `style.wild` (`prompt.mjs` uses it for the ruins, the stones and the
sarcophagus): weathered stone, no carving, no figures, no crosses.

| Key | Size (wide x deep x tall, tiles) | In the world |
|---|---|---|
| `ruin_waste`, `ruin_badlands`, `ruin_fen`, `ruin_ash` | 1 x 1 x 1.3 to 2, 1,800 triangles | each land's place (`ruin` in `REGIONS`): every block of its broken wall, scaled to fill its tile and as tall as the wall there, turned a quarter at a time |
| `spire_ice`, `spire_hoodoo`, `spire_basalt` | 0.92 across, 1.2 to 2 tall, 1,500 triangles | each land's standing stones (`stone` in `REGIONS`; the Fen has none), as tall as before and narrower the shorter they are |
| `shophouse` | 4.8 x 4.6 x 5.7 | Thicker Than Hope and Fortunato's Wheel; its door is in the middle |
| `cottage_2` | 4.8 x 3.8 x 3.5 | Reed Saddlery and The Curator's Bench: a stone cottage with a lean-to |
| `sarcophagus` | 0.94 x 1.9 x 0.75, chest and lid as two materials | the crypt's four, turned so the old wax on the lid is under the candles; the lidless one by the gate draws the chest, the lid pushed aside, and the dark inside |

`buildRuins` and `buildCrypt` keep the boxes and cones for a missing file.

### The ninth batch: the twenty-eight recruits, new lancers and slime lords, a chest and a gatepost

Thirty-four models. Each of the twenty-eight recruits of the Hollow, the pines, the White Waste and the Red Badlands who
still wore a bm body has one of their own. `lancer_m`, `lancer_f`, `slime_lord_m` and `slime_lord_f` were made again
with no cape and no long cloth: midnight-blue and gold plate under a fin-crested helm for the lancer, and gold armour
strapped over cobalt slime for the slime lord. The two pieces of scenery are `chest` and `crypt_gate`.

The prompts take a fourth style block, `style.fitted`, which `prompt.mjs` uses for every key in the `fitted` list.
Under it nothing reaches below the knee but boots and plate. The 3D step was meshy-t2.5 at 30,000 polygons with the
n1 texture, in an A-pose, and Meshy's auto-rig did the rigging. The route, the picture fixes and the task ids are in
`docs/HANDOFF_BATCH9.md`, `tools/meshy/sent.json` and `assets/models/batch9/ref/tasks9.json`. The rigged walks
(`assets/models/batch9/<key>_v2_walk.glb`, copied to the meshy folder) are build inputs and stay out of git. The
built figures are in the meshy folder's working file, `v2 ornate - rigfix.blend`, as `<key>_v2`.

**Before the build.** A turnaround of each walk was checked for loose geometry and for the V and T rule, and none
needed a remake. The fixes below were made in Blender before the refit took its backup of the skin:
- Webbing that Meshy stretched from the hand to the hip in the A-pose was deleted (`lancer_m`, `osric`).
- Some worn things hang on the body but had been given partly to an arm by the auto-rig, so they stretched with the
  hand: arrows in a quiver, a lute on the back, a pouch or a horn at the hip. Each loose part like that gave up its arm
  weights to whatever else holds it. That was twelve bodies: marigold, crispin, sorrel, oswin, perkin, sigrun,
  thordis, soraya, paloma, rodrigo, silas and lorenzo.
- Bram's star stud was deleted, and the fleurs on Ximena's sash were painted out to plain maroon.
- Kept as gear, like the gunner's bandoliers and the ninja's knives:
  - crossed straps (hakon, silas, esteban);
  - crossed blades on the back (fiammetta, esteban);
  - a sheathed knife on Bram's chest;
  - the scrollwork on Marigold's back, Prudence's hem and the lancer_f breastplate.

**The build** is rigfix.py's `refit()`, the same as every figure from rig round 2, then `export_figure`, with the
critics' shots in `tools/build/rig/r9` and the notes in `tools/build/rig/refit9/notes.json`. The recruits' classes are
in rigfix.py's `KLASS`. The heavily built ones hold their arms 15 degrees out, as `brakka` and `flint` do: bram, ingram,
ragna, gunnar, rodrigo, osric, prudence and bertram (`retarget.py`). The lancers' `props` are the lance and tower shield
grips worked out from each body's own hands (`T.props()`).

**Heights** put each head where the class body's is: `height` = the class body's head height / this body's head share,
both read from the `.glb`s (the Head joint's bind position against the rest bounds). The four new class bodies are put
where the old ones' heads were: `lancer_m` 2.0, `lancer_f` 2.02, `slime_lord_m` 1.95 and `slime_lord_f` 1.9. The
lancers' crests stand above that.

| Key | Clips as | `height` | Key | Clips as | `height` |
|---|---|---|---|---|---|
| `marigold` | ranger_f | 1.74 | `nell` | bard_f | 1.71 |
| `bram` | lancer_m | 1.99 | `crispin` | gunner_m | 1.83 |
| `sorrel` | ranger_f | 1.73 | `bertram` | bard_m | 1.88 |
| `fiammetta` | boomerang_knight_f | 1.76 | `hild` | dragoon_f | 1.83 |
| `oswin` | dragoon_m | 1.89 | `ingram` | lancer_m | 1.96 |
| `osric` | paladin_m | 1.88 | `perkin` | ninja_m | 1.81 |
| `sigrun` | ranger_f | 1.71 | `halvard` | bard_m | 1.8 |
| `hakon` | boomerang_knight_m | 1.71 | `thordis` | dragoon_f | 1.82 |
| `leif` | dragoon_m | 1.88 | `ragna` | lancer_f | 1.95 |
| `gunnar` | lancer_m | 2.06 | `prudence` | paladin_f | 1.75 |
| `ximena` | ranger_f | 1.73 | `soraya` | bard_f (bm body, below) | 1.73 |
| `paloma` | boomerang_knight_f | 1.8 | `esteban` | boomerang_knight_m | 1.71 |
| `isabeau` | dragoon_f | 1.91 | `rodrigo` | lancer_m | 1.99 |
| `silas` | gunner_m | 1.84 | `lorenzo` | ninja_m | 1.81 |

The recruits are named keys (`HEROES[id].model` in `cast.js`), so they wear their own body at every armour tier. Soraya is the
exception: her Meshy body's boots were modelled as one lump no weights could part, so her key points at bm's bard
(`heroes/bard_f2.glb`, the entry of `bard_f_t3`) until she is remade; `soraya.glb` is kept for that. Their
`palette` went with the bm body it dyed. The recruits of the Fen and the Reach still wear bm bodies. As for every
class, the bm tier bodies (`lancer_f_t3` to `_t5`, `lancer_m_t3`) stay in front of the class body at the higher tiers.

**Mixamo banks** were baked for all thirty-two after the refit (section 13: `make("<key>_v2", key, cls)`, then
`tools/mx_manifest.py`), so each body plays its class's takes against its own rest. The lancer and slime-lord banks
are rebaked on the new bodies.

| Key | Size (wide x deep x tall, tiles) | In the world |
|---|---|---|
| `chest` | 0.75 x 0.52 x 0.52, box and lid as two materials (`chest_body`, `chest_lid`) | replaces bm's chest. `buildChests` hangs the lid on a hinge along its back foot and throws it open past where it rests (`LID_OPEN`, eased in `tick`). The old box and lid stay for a missing file |
| `crypt_gate` | 1.2 x 1.15 x 2.79, the cap's top at 2.66 | the crypt's two gateposts. Skulls sit in the niche on the outside, and the gate's hinge pins run down the side the gate hangs from (the post right of the gate is mirrored). The candles stand on its own old wax at the front corner. They go see-through like the boxes did |

**The critics' rounds** on the new lancers and slime lords (the two-critics review: a veteran and an up-and-comer, the
shots in `tools/build/review/b9crit/r<n>`) asked for these, all free fixes in Blender and the game:
- **Colour**: `tools/blender/retint.py` recolours a body's texture by hue, saturation and value (`RECIPES`; numpy, so
  a recipe can be tried on an exported `.glb` without Blender). The lancers' plate is one midnight blue with a warm
  gold. The slime lords' slime is a deep cobalt whose wet highlights glow from inside (the glow is the material's
  emission, which the game keeps). Mind the soft hue edges: a pixel half picked turns the short way round the
  colour wheel, so browns just under an olive pick went blue through magenta. A step can be held to one part of the
  body by a texel mask (`tools/blender/masks/`). lancer_m's pauldron scrolls read as a face (or a plus at the
  game's size) once the gold was lifted. Their middle, and the ridge down the top of each dome, are sunk into the
  plate's blue. The mask was found in the viewer by drawing the body with its UVs as colour and reading back the
  texels under an ellipse (glTF's v runs from the top, Blender's from the bottom). The other pauldron's texels were
  found by mirroring the faces in Blender.
- **Hands with no finger bones** (the slime lords): `tools/blender/handcurl.py` bends the fingers of the rest mesh
  round the knuckle line into a fist, and the manifest's `hold` puts the mace through it, hanging head down.
- **Heads**: the walk and run carry the neck and head as the rest pose does (`Target.upright`), and the motion-capture
  takes the same (`_mx_headrest` in `mixamo.py`). A body whose head sits back on its shoulders had been bowed 20-60°.
- **Hit**: the blow lands on frame 2, then the head whips back about 49° and the chest about 22°, the body is shoved
  back, rebounds and settles in 0.45 s. The lancer's lance rocks back about 10° with the chest and swings past
  (`WHIP`).
- **Run**: the plate and the slime run a fifth shorter in the stride with a foot always down (`heavy` in `build`).
- **The lancers' gear**: the lance is held 25 cm up its shaft, so the bell rides at the belt, and the tower shield
  hangs at the side, so the body shows to the game camera. Their takes ease the lance from upright to level over a
  third of a second (`LKS` in `moves.py`). The charge is its own take: a run-jump cut to a bound (`bound`: a third
  of the lift, which is the take's `rise`), ended just after it lands, before the squat, with the lance raised 12°
  (`lift`; it measures about 16° above the horizon in the game) so its point meets a foe's chest and not the floor.
- **Takes that leave the tile** start and end on it: `_travel` measures the travel from the tile, not from where the
  clip began, because the run-jump is cut from after a run-up.
- **The slime lord's blow** is an overhead smash.
- **lancer_f** stands 1.94.

Scores, veteran / up-and-comer:
- Slime lords (m, f):
  - round 1: 5, 6 / 5, 6;
  - round 2: 7, 8 / 7, 8, both approving.
- Lancers (m, f):
  - round 1: 6, 5 / 6, 5;
  - round 2: 7, 6 / 7, 6;
  - round 3: 8, 7, the veteran approving / 7, 6, the up-and-comer holding one MUST.

The up-and-comer's MUST was that the charge's lance pointed at the floor. It was fixed after the last round, as was
the pauldron T both critics flagged. The SHOULDs left open are listed in `tools/build/review/b9crit/r3/verdicts.md`
and `r2/verdicts.md`.

### Looking at a model in the running game

`python tools/serve.py 8417` serves the game and saves any picture the page posts:
`game.r.render(); fetch('/shot?name=x', {method: 'POST', body: game.r.gl.domElement.toDataURL()})`
writes `tools/build/shots/x.png`, and `python tools/sheet.py <tag>` tiles a set of them into one sheet.

## 13. Mixamo takes: every class's blows, by level, and its cheers

The sources are Mixamo downloads kept outside the repo (`F:\!    BM V2\ANIMATIONS\`): single clips on Y Bot, and two packs
on X Bot, the axe pack (`axe:<clip>`) and the sword and shield pack (`sns:<clip>`). `tools/blender/mixamo.py` carries a
pose from them onto any figure with Mixamo's joint names (Meshy's, and bm's hero rig under its own names), and cuts a
stretch of a clip into a take: eased in from the idle, its blow landing on a set frame, eased back out.
`tools/blender/moves.py` names the moves (a stretch of a clip each) and which class does which, by state:

| state | when the game plays it |
|---|---|
| `<basic>_1`, `_2`, `_3` | the plain blow (`swing`, `thrust`, `shoot`, `bolt`...) from level 1, 5 and 10 (`game/party.js` basicTier) |
| `sk_<skill id>` | that skill (`game/battle.js` plays a skill's own take where the figure has one, else its `anim`) |
| `cheer`, `taunt` | the fight won; after a kill |
| `easy` | (a loop) at ease with the gear still in hand: the fight won, until the screen changes |

Every take says when its blows land (`hits`): the battle waits for the first before the damage shows, and spaces a
combo's numbers by the rest. A weapon in the hand is held in the take's Mixamo fist while it plays (`gfx/gear.js`
holdGear, eased by the take's `GripW` track), so a sword swings with its edge along the cut. Where the fist alone would
hold it wrong, the take turns the hand itself: a staff, a bow or a pistol stands up out of it, a spear is held level
at the foe in a thrust or driven down from a leap, and any weapon in a cheer or a taunt is raised rather than left
lying across the body (moves.py, the `up`, `level` and `down` options). The turn is worked on the weapon, matched to the
game's own blend from the idle grip, so nothing swings round on the way in or out. The lancer's lance and shield are
the figure's own props: its takes hold the lance up, or level in a thrust, and the shield's face out.

A take can be more than one stretch of one clip:
- `first` plays a lead-in before it, at its own pace (a charge, then the throw); the blow comes that much later.
- `then` plays a stretch after it, crossfaded in, its last pose held (a sheathe, then a hero's pose to end a cheer on).
- `skip` cuts a still stretch out of the middle (the long hold at full draw in the bow clip).
- `face` takes off some or all of the hips' turn, so a blow that spins the body away stays facing the foe.
- `tilt` pitches the spine (an arrow lofted, a breath sent down) and sweeps it across the blow (a fan of arrows).
- `aim` picks how a turned hand holds its weapon (`stand`, `raise`, `level`, `down`). A weapon standing up by the face
  leans out, away from the head. A level spear points at the foe whichever way the chest has turned.

Cheers and taunts ease in over 6 frames instead of 3 and hold the weapon up. The draw and sheathe moves leave it in
the fist. A cheer or a taunt is a big, plain gesture, because a small one reads as the idle at a figure's size: the
weapon raised to the sky (`snslift`), a roar with it flung up (`roar`), Yelling leant back (`yell_big`), Entry's deep
bow (`entrybow`), a blown kiss, a pistol raised to the sky at full reach. Never a hop: the cheer plays once, at the
fight's end and on a level gained, and eases into the armed at-ease loop (`easy`). Excited bounces the hips 8 cm. A fist pump, Excited and the power-up barely move there. Mixamo's
"standing poses" are no ending: Male Standing Pose is hunched 33 degrees over, the `!` Female one tipped 36 degrees. It never plays a clip one of its own class's skills plays, so it can't be taken for an attack. What
the hand holds goes with the gesture: `aim: 'down'` through a bow, so a mace or staff hangs by the leg instead of
standing up out of the back; `aim: 'raise'` in a roar, so a staff or blade leans out from the face; the shield arm kept.

A throw (the `fireball` clip) lands its blow on the release, not on the wind-up, with the hips held to the foe. A spin
that would carry on round (`backhand_s`) is cut before the back comes to the foe. The bodies batch 9 refit (`lancer_*`,
`slime_lord_*` and the 29 recruits) are baked from the `v2 ornate - rigfix b9crit.blend` copy, appended into the work
.blend and sent through the library again (`Target.rebuild`): the game's own GLB has another bone rest and gives
another bank. Their prop copies (the lancer's lance and shield, for the renders) are moved onto the appended body,
or the render hides them.

Baking, in the work .blend (headless is fine; nothing is saved):

    exec(open(r"<repo>/tools/blender/retarget.py").read()); exec(open(r"<repo>/tools/blender/mixamo.py").read())
    load_mixamo(r"<folder of fbx>", {"axe": r"<axe pack>", "sns": r"<sword and shield pack>"})   # once per .blend
    exec(open(r"<repo>/tools/blender/moves.py").read())
    make("paladin_m_v2", "paladin_m", "paladin")      # a figure: assets/models/clips/mx/paladin_m.json + .bin
    make_hero("dragoon")                              # bm's hero bodies, any class wearing one: mx/hero_dragoon.*

Then `python tools/mx_manifest.py` sets `"mx": "<key>"` on each figure with a bank. bm's hero bodies (the armour tiers
`<class>_<g>_t3..5` and the recruits) need no entry: any class may wear one, so the game plays `hero_<class>` on whoever
has it on (`withOverride(key, standIn, { cls })`). A take replaces whatever the figure played for that state before;
states without a take keep their own clips.

A bank is the figure's bones' turns against their rest, one frame in 24, as Int16s, then the hips' place (Float32), with
a `.json` naming the clips, their blows, their grip ease, and the fist (where it holds, its axis, its knuckles) in each
hand. A hero bank was made on `heroes/paladin_m1.glb` and says how big that body is (`motionScale`): the pelvis's
travel is scaled to each body's own.

### Stances, the takes every figure has, and the Universal Animation Library

A Meshy figure baked from its own GLB (`tools/blender/ual.py`, `bake_glb(key, cls)`) has two stances instead of one idle:
`idle` (`MX_idle`, at ease: what it does out of a fight, gear put away) and `ready` (`MX_ready`, the fight's, gear in the
hands). Both are whole looping motions, not a pose with the arms pinned out. The ready stance is by class (ual.py
`READY`): a shield up (paladin, lancer), a sword guard (the knights, the ninja), an axe's (the slime lord), the pistol
held low in both hands (`LOW_READY`, the gunner), a spell hand raised (wizard, carrion witch), a wand held up like a
torch (the necromancer), or a guard held (`('hold', clip, second)`: one moment of a clip kept alive by the at-ease
idle's own breathing and sway, `held_loop`): crouched, the weapon two-handed across the body (ranger, bard, barbarian,
dragoon, totem master, death knight), both hands up before the chest (arcane sorcerer), a fighter's guard (the boomerang
knight, the ninja). No two classes that fight side by side should share one: on a mixed board the ready is what tells
them apart. (UAL's clips are 30 fps: a time in `READY` is the source's own seconds.)

Every take starts and ends on the ready stance's first frame, and the game places what the hands hold at that frame
(`gfx/gear.js` fitGear, given `clips.ready`), so a stance whose hands are low leaves a staff upright and a pistol at the
foe. A bank's `pole` says a pole goes level there instead (the dragoon's spear across her guard: moves.py `POLE`, gear.js
`place`). The battle rests a figure on `ready` where it has one (`game/battle.js`), out of a fight on `idle`; the two
blend over 0.4 s (`gfx/models.js` CALM).

Every such figure also has, whatever its class (moves.py `COMMON`): `hit` (the head and body snapped back, the arms
mostly kept as the stance holds them), `item` (a drink), `dead` (a fall) and `revive` (up off the floor from where the
fall left it). Its `cheer` plays once and eases out (`to`) into `easy` (`MX_easy`), and is not a loop
(`gfx/models.js` LOOPS). The fight won, the figure stands at ease with its gear still in hand until the screen changes
(`game/battle.js` rests it on `easy`): the field idle with the gear hand turned so what it holds rests as it should
(moves.py `EASY`: a staff or a spear stood upright, a mace or a sword hung point down by the leg, a bow with its limbs
up and down the body; `LOW_READY`'s pistol held low; a kite shield's arm kept as the stance holds it, `SHIELDED`, since
the shield rides the forearm and lies level on a hanging one; the bard's upper body kept as the stance holds it,
`BRACED`, or the strapped lute stands on end by his face). Hung from the field idle's own hand a staff lay level, like a
couched lance, and stood upright it hid behind the body with its crystal on the cheek: an `EASY` entry can be
`(how, arm)`, that arm kept as the stance holds it (`'R'`) or as the torch idle holds a torch, up and out (`'torch'`), and
`'rest'` / `'rest2'` lean the shaft 15 / 25 degrees out from the body. Classes whose gear rests well as it hangs (an axe,
knives) have no `easy`: `idle` plays instead (`FALLBACK`). A cheer is a big gesture that reads from above: something raised overhead (a weapon, both
hands), a battle cry with the chest out, a stance taken. A roar with the head thrown back and the arms low reads as being
struck, and a bow behind a tower shield as cowering. The party's cheers start 0.1-0.4 s apart (`game/battle.js`), so four
of them never bow as one.

Many of these come from Quaternius's Universal Animation Library (CC0; the two `.glb` files `ual.py` `UAL_FILES`
names), loaded as `ual:<clip>`. Some sources are stitched from several of its clips (`composites`): a spell raised,
loosed and let go, a pistol fired twice or fanned five times, kneeling at work and back up. A pistol shot's own kick is a
few degrees, so a take's `kick` throws the forearm up after each shot (`_kick`: from the blow, at its height two frames
later, so the blow's own frame shows a level gun). Blows land where the source peaks: measure it (the hand's reach and
height, the spine's lean, frame by frame) before setting a move's blow. A chop's fist comes down by the hip, where the
Mixamo fist hangs a mace's head straight at the floor: `strike` turns the hand about the blow so the head leads ahead
and down at the foe. A caster's free-hand strike is mirrored with the staff arm kept (`mirror`, `keep: 'R'`), so the
staff stands clear of the thrusting hand.

`keep` holds bones as the stance has them against their parents: an arm against the chest, `'S'` the spine against the
hips. Where a take stands the hips up out of a crouched stance, what is kept tips back with them (the bard's lute, played
low in his crouch, came up with its neck through his face). `chest` turns the first spine bone back to the stance's turn
in the world, so with `keep: 'RLS'` the whole upper body is the stance's and the take moves only the legs, hips and head:
`tilt` still leans it on top of that. The bard keeps `'LS'` with `chest`: the lute and the fretting arm stay put and
the strumming arm follows the clip (a downstroke, an arm swept up, a hand thrown off the strings). A `keep` can be weighted,
`('L', 0.6)`: the slime lord's shield arm most of the way as the stance holds it through his chop.

`reach: (side, degrees[, 'blow'])` swings that whole arm up at the shoulder (down if negative), over the take or only about
its blow: Maudlin's eye gouge lands at a foe's eyes from a jab that stops at the chest, and Brakka's free arm comes down
at his chop instead of hanging cocked over his shoulder.

Never put a comment partway along a line of a class's table with more entries after it on that line: the comment swallows
them (it has hidden skills twice). Count the table's entries after editing it.

To choose between moves, bake candidates as extra states (`zz_a`, `zz_b`... added to a class's table in memory, never in
the file), film each at its blow in the viewer and look at them side by side. A still at play size shows what a
player will read; the names of the clips do not.

Baking every figure, in the work .blend: `bake_all([(key, cls), ...], log)` bakes one a tick on Blender's timer (a call
from outside may only wait a minute) and writes each line of progress to `log`. bm's hero banks (`make_hero`) have no
stances and none of the common takes: a hero body plays its own.

### Making the blows land: takes.py and punch.py

`tools/blender/takes.py` loads a figure's `.glb` and its bank into Blender (headless bpy is enough; on a machine with no
GPU, `VK_ICD_FILENAMES=/opt/lavapipe/lvp_icd.json`), keys a take on the body as the game would, measures it (reach, the
striking tip's top speed about the blow and whether the blow lands on it, the wind-up, the chest's turn, the end against
the start, the feet against the floor, the hand against the trunk) and films it in strips from the game's camera, front
or back, the tip's path drawn on each still, the strike's start ringed blue and the blow red:

    python tools/blender/takes.py sheet paladin_m out/               every blow of the class (basic tiers and skills)
    python tools/blender/takes.py sheet hero_paladin_m1:hero_ninja out/ "" back
    python tools/blender/takes.py measure-all                        the numbers of every class body, as JSON
    TAKES_MX=<folder> python tools/blender/takes.py ...              the same, from another copy of the banks

`tools/blender/punch.py` makes a class's blows land (`apply <class,...|all> [--dry]`, `plan <class>`, `restore <class|all>
<folder>`), on every bank of the class at once (both bodies, the recruits wearing it, `hero_<class>`), so a recruit swings
as the class does; every bank of a class has the same takes frame for frame, so one plan, read off `<class>_m`, fits all.
A baked take eased in from the stance over three frames into its source clip, often already at the top of its wind-up, and
idled back over a second or more. Per blow the plan is now: an anticipation from the stance to the strike's start (eased,
never under a quarter second, the weight going back), a beat held at the top, the strike compressed and accelerating
(the blow lands at the take's top speed), a frame or two held on the blow, the follow-through as baked, and a brisker
recovery to the stance's first frame. A take ends no later than it did; a basic's first blow lands within half a second
(a bow's, a staff's, a wand's or a pistol's within 0.6 s), off the anticipation down to its six frames, then the beat,
then the strike; a long draw that would still play more than twice as fast is not replayed fast: the take starts part-way
into it, blended to from the stance over five frames (straight from pose to pose), and plays the rest. Then the guard: no
take may leave the stance faster than it did as baked (its tip's top speed over the first three frames, `pop` in
takes.py's measure), or than 12 m/s if that is more; one that does has its anticipation (or its blend) lengthened a frame
at a time until it passes, measured on the class's body, and `plan` logs it (`guard ...`). On top of the timing the upper body's turn is taken further (more for a weapon's blow, less for a
spell, little for a mend or a summons; harder for a take that barely moved) and coiled away from the blow about the
strike's start; held staves, bows, spears and pistols keep their turn in the world, legs and hips are not touched. Each
bank's body is checked: a hand, or what it holds, may come no nearer the trunk or the head than the take had it, or the push
is halved (and halved, then dropped) for that take on every bank of the class. `RECIPES` holds a take's own numbers where
the general plan is not what it wants (the gunner's shots get a `kick`: a pistol shot a light one, the muzzle lifted a
little and settled onto the aim first, then the arm thrown up about the shoulder and the chest rocked back a few degrees;
buckshot and the rail gun a heavy one, leant into, then the chest thrown back and both arms up with the gun, held at its
deepest four frames with the hips a half step back; a throw gets `impact: 0`, no frame held on the release, so the arm
whips on through it; `direct`, an anticipation made straight from the stance's pose where the baked blend snapped); `COMPOSE` makes a take over from pieces of the same bank's (a smite with the mace raised to the
sky first, a hex with the staff lifted, a doom with the wand raised; the gunner's kick-back cut before it lays him flat).
A take made over says so (`"punched": 1`) and is not made over again; a re-bake by moves.py brings the baked take back,
to be punched again. docs/ANIMATION_AUDIT.md has every blow's numbers before and after, and its verdict.
