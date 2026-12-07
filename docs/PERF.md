# How heavy a frame is

`tools/perf.mjs` plays the game in a headless browser and times its own frame (`Game.update`: the world, the figures,
the render), scene by scene: the Hollow at the well, a fight in the pines, and zones by id.

    python3 tools/serve.py 8417 &
    node tools/perf.mjs                          every scene
    SCENES=hollow,battle node tools/perf.mjs     those only
    PROFILE=30 ...                               the hottest functions, by their own time and with what they call
    BREAK=40 ...                                 one frame's draws by what drew them (the pass, the part of the scene, the material)
    SHOT=dir ...                                 each scene's frame as a picture, the clock held, to set against another build's
    OUT=a.json ... then BASE=a.json OUT=b.json   the change from one run to the next
    PORTS=8420,8421 ROUNDS=4 ...                 two builds (each served from a folder of its own) measured by turns,
                                                 scene by scene, and the change printed: whatever else the machine is
                                                 doing then weighs on both alike
    ALLOC=20 ...                                 what the timed frames made new (the garbage collector's work), and where
    DIAG=file.js,...                             a script of your own run in the page at each scene (its return value printed)

Each scene is timed twice. The CPU column is the frame at a quarter of the pixels, so the GPU is never waited on (the
same things drawn, next to nothing to fill); the `+gpu` column is the frame at full size with the GPU waited on each
time. Where the machine has Mesa's lavapipe (`/opt/lavapipe`) the browser draws with it, many times quicker than
SwiftShader; either is the GPU done on the CPU, so the `+gpu` column is far slower than any real card: read it against
another run of the tool, not against a phone.

## What a frame does, and where the time went

The renderer (`src/world/render.js`) draws the world once, then the party and the dead again into a mask for their
outlines (`src/gfx/outline.js`), then the outline over the part of the screen they stand in.

- **Figures off the screen** (`Renderer.offView`): a zone has a few hundred figures and a score of them in view; the
  rest are hidden for the drawing only, and given back as soon as it is done, so three.js does not look into each of
  them, bone by bone, every frame, to find nothing to draw.
- **Cells wholly in view** (`Cells.cull`, `src/gfx/cells.js`): a cell of the world inside the view has nothing in it
  the view could miss, so its meshes are not tested against the view one by one.
- **The outline's mask** is drawn from the figures lined that frame, not the whole of `units` (every body in the zone,
  most of them asleep and far off), and counts as the world's own frame, so three.js does not pose every skeleton and
  check every shape a second and third time. The figures' meshes are kept in a list (`Edges.meshes`), looked for again
  when a body or its gear comes or goes, not walked bone by bone each frame. Bodies and their gear go into the mask in
  passes of their own: one paint over skinned and rigid meshes by turns had three.js look its program up afresh at
  every change.
- **Less made new each frame**: lists filled every frame are written over in place, not emptied and grown again, and
  no function is made inside a loop over the cells.
- **Lamps** (`src/gfx/lamps.js`): every lit surface works out every one of the eight lamps for every pixel. The lighting
  is rewritten (three.js's `lights_fragment_begin`) so a dark slot is passed by for the whole draw and a lamp is passed
  by where its reach ends short of the pixel: what was drawn is drawn the same. Handing the lamps out makes nothing
  new each frame.
- **The ground's layers** (`src/world/ground.js`): the blends, grit and crumbling edges laid over the tops are nothing
  over most of what they cover. Each pixel's share of a layer is worked out first and the pixel let go before its
  picture is read, graded and lit; the rates the pictures are read at are taken before any pixel goes (`textureGrad`),
  so they are read as finely as before.
- **Legs on the ground** (`src/gfx/gait.js`, `plantFeet` in `src/gfx/models.js`): a bone's place is read off the
  bones as they were just placed, and the holder's frame is turned inside out once a pose, not a couple of dozen times;
  only the hips and legs are placed afresh, not the whole body.
- **Stumps**: a fight fells a few dozen trees of thousands; only the felled are drawn now, not a stump at nothing for
  every tree in the zone.
- **See-through trees and roofs** (`Renderer.updateFade`): only those near the view are looked at each frame.
- **A fight's health bars** are written only when they change: a style written every frame has the page lay itself out
  again, for a dozen bars that have not moved.
- **Flames** flicker only near the view.

`tools/blender/lod.py` makes a lighter copy of a scenery model in Blender and draws the two side by side from the
game's angle. The trees were tried with it and kept as they are: at half their triangles an oak's leaves go to spikes,
and the trees are a small share of a frame's time beside the ground's layers and the figures.

## What it came to

The build before this work and the build after it, measured together by turns (`PORTS=... ROUNDS=4 SEED=1`, chance
seeded so both play the same scene), on a machine kept busy with other work the whole while. The milliseconds are that
machine's, not a player's; the share saved is what carries over.

| scene | CPU frame, median | mean | slowest 5% | `+gpu` frame | draws |
|---|---|---|---|---|---|
| the Hollow at the well | 17.5 -> 14.0 ms (-20%) | 20.9 -> 16.1 (-23%) | 42.5 -> 32.5 (-24%) | 1619 -> 1319 ms (-19%) | 410 -> 397 |
| a fight in the pines | 11.4 -> 9.1 ms (-20%) | 12.8 -> 10.4 (-18%) | 23.3 -> 19.1 (-18%) | 1424 -> 1133 ms (-20%) | 429 -> 424 |
| Karn Hold | 8.7 -> 6.3 ms (-28%) | 10.6 -> 7.8 (-26%) | 26.8 -> 20.1 (-25%) | 743 -> 570 ms (-23%) | 131 -> 113 |
| the Glass Sea | 6.3 -> 5.5 ms (-13%) | 7.3 -> 6.4 (-12%) | 15.2 -> 12.9 (-15%) | 710 -> 630 ms (-11%) | 191 -> 173 |

The frame's pictures before and after (`SHOT`) match: nothing that was drawn is drawn less well.

What these numbers can't say: the `+gpu` column is a GPU done on the CPU, where a pixel let go early or a lamp passed
by always saves work. On a real card the ground's early let-go and the lamps' reach test pay only where a whole group
of neighbouring pixels agrees, and reading a picture at rates taken beforehand (`textureGrad`) is slower than a plain
read on some phone GPUs. So a phone (`PHONE` in `src/core/util.js`) keeps the plain reads (`GND_GRAD 0` in
`src/world/ground.js`); the early let-go stays, as the shader always let pixels go before some of its reads. The CPU's
share of the gain carries to any machine; the GPU's should be timed on a real laptop and a real phone before it is
counted on.
