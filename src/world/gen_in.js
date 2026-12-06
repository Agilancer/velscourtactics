// Under the ground and off the world: caves, dungeons, underground fortresses and planes, each kind in a file of its
// own and each zone of a kind laid out its own way. All are entered at the south and run north, so the tall back
// walls stand behind the floor and the camera looks in over the low near ones.

// caves (world/gen_cave.js): chambers of the zone's own number, size and place, each kind of cave in its own shape
export { genCave } from './gen_cave.js';
// dungeons (world/gen_dungeon.js): a room graph, each dungeon in its own words
export { genDungeon } from './gen_dungeon.js';
// fortresses (world/gen_fort.js): a gallery, a shaft or a ring of halls round a drop
export { genFortress } from './gen_fort.js';
// planes (world/gen_plane.js): islands laid out each plane its own way, bridges that climb and break, gates
export { genPlane } from './gen_plane.js';
