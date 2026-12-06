# velscourtactics

VELSCOUR TACTICS: isometric open world, turn-based fights where you stand. See README.md for the layout.

The V and T rule from bm holds here: V = Velscour (the bad one), T = Tessariel (the good one). No line of
dialogue names both, nothing of the one stands near anything of the other, and no art carries letters or
monograms. Lines live in `src/data/cast.js` and the story files (`src/data/story_*.js`); the voice is serious and plain,
BioWare-toned, as the story files have it, and nobody explains lore.

The Hollow is `src/world/map.js`: the town, the pines, a land down each road (`REGIONS`), each with two kinds of the
dead and a lord, by index into `ZOMBIES` in `src/data/enemies.js` (append there, never reorder). A new kind needs a
stand-in case in `makeZombie`, a subject line in `tools/meshy/prompts.json` and a row in `docs/MODELS.md`.

Past it the world is zones, all data in `src/world/zones.js` (ids are fixed: quests, saves and lore key off them and
their POI ids). Each road end leads down a chain of four (`CHAINS` n, e, s, w: Act II, the four bells at their ends),
then the under-road (Act III, the Middle Kingdoms), the door (Act IV, the planes), the last door and the Seat (Act V)
and the Long Dark (`longdark@N`, endless floors). A zone's kind (land, mountain, desert, cave, dungeon, keep,
fortress, plane, city, delve) picks its generator (`gen_open.js`, `gen_in.js` with `gen_cave`, `gen_dungeon`,
`gen_fort`, `gen_plane`; `gen_built.js` with `gen_keep`; shared steps `gen.js`), its `biome` a look in
`src/world/looks.js` (ground, walls, light, air, backdrop, music `set`, ambience `bed`); `build.js` makes it,
`gen_sets.js` dresses its named places and arena from the prop kit (`kitmap.js` says which piece, `structures.js`
draws it), `backdrop.js` stands what is past its edges. `src/game/travel.js` goes between zones (exits, waystones,
the act stinger); `st.zones[id]` keeps seen, boss, way, depth and the map's fog. The Journal's Map leaf and the HUD's
arrow are `src/ui/map.js`. To jump: `?open` opens every zone, `game.goto('karnhold')` goes there.

Auto-play plays the whole game, so keep it up with anything you add: a new errand outside a fight is an
entry in `goals()` in `src/game/auto.js` and a key in `ERRANDS` in `src/game/doctrine.js` (the player orders them);
inside a fight the AI is `Battle.plan`, which is `plan()` in `src/game/tactics.js`, and a new kind of skill
effect has to be scored there or neither the dead nor auto-play will use it (and worded in `intent()` beside it).
What the player decides under auto-play is data in `doctrine.js`: stances, orders, boons, the kinds of fight.
What makes a fight unlike the last (its kind, a lord's kit, hazards) is `src/game/encounter.js`.

The interface: the HUD, talk and the book's frame are `src/ui/ui.js`; the Party screen (paper doll, bag grid)
`src/ui/partyui.js`; Journal, Orders and Settings `src/ui/journal.js`; styles for all of it `css/hud.css`, a
phone's rules at its foot. Anything said goes through `UI.speak` (a bubble and a log line: `speech.js`,
`chatlog.js`, both bm's); a notice through `UI.toast`; something worth keeping through `note()` in
`src/game/chronicle.js`, which is also where the red dots are counted. Put gear in the bag with `addToBag`
(`src/game/party.js`) so it wears its dot. A new save field gets its default in `migrate()` there.
Party lines for an event go in `BANTER` in `cast.js` and are said with `game.banter.say(event)`.

Sound: an event worth hearing is a call on `sfx` in `src/core/audio.js` (recordings in `assets/audio/sfx`, each
with a made-up stand-in); music sets and stingers are `src/core/music.js` (a zone's set by act and kind, through its
look), the world's beds (one per look) and fires `src/core/ambience.js`. The title (`src/ui/title.js`) runs before the game loads; `?nosplash` skips its cards.

After changing data or the map run `node tools/check.mjs`. To try the game, serve the folder
(`python -m http.server 8417`) and open it. In the Claude browser pane `requestAnimationFrame` does not
fire, so step it by hand: `game.update(1/60)` in a loop (battle waits are real `setTimeout`s).

Real models replace stand-ins by key through `assets/models/manifest.json` (a key with an entry never shows its
stand-in; bodies load near the party and are freed far from it, so call `sleep(model)` on any figure you remove); `docs/MODELS.md` lists the keys,
the manifest's fields and the animation states. Lisandra is the worked example. A Meshy figure's legs are solved
in code after its clips (`src/gfx/gait.js`: the stride, feet flat on the floor) and cloth hanging on its legs has bones of its
own (`src/gfx/skirt.js`); a new figure with a gown or a long coat wants `skirt` (and `gait`) in its manifest entry, a floor-length gown
`skirt.settle` too, and thick legs `girth` (the skin of every Meshy figure's legs is mended as it loads: `mendLegs`). To see a model in the
running game, serve with `python tools/serve.py 8417` (it saves screenshots the page posts) and tile
them with `python tools/sheet.py <tag>`.

The Meshy prompts (the look, the style blocks, a subject line per model) are data in `tools/meshy/prompts.json`;
`node tools/meshy/prompt.mjs <key> [image]` prints one ready to paste. New models go picture, 3D, rig, then
`tools/blender/retarget.py` for the animation set: `docs/MODELS.md` section 12 is the recipe. Meshy costs
credits: state the cost and get a yes before generating.
