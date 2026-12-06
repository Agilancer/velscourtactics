// The story, gathered: every quest of the main road, the companions and the side quests, in one list for the engine
// (src/game/quests.js). The words live in the story_*.js files beside this one, an act or a kind to a file.
import { OPENING_CHOICE, ACT1 } from './story_act1.js';
import { ACT2 } from './story_act2.js';
import { ACT3 } from './story_act3.js';
import { ACT4, ACT5 } from './story_act45.js';
import { COMPANIONS } from './story_companions.js';
import { SIDES1 } from './story_sides1.js';
import { SIDES2 } from './story_sides2.js';
import { LORE, STORY_NPCS, ZONE_SUBS, BOSS_LINES, HOLLOW_LORDS, NAME_PROPOSALS } from './story_lore.js';

export const QUESTS = [...ACT1, ...ACT2, ...ACT3, ...ACT4, ...ACT5, ...COMPANIONS, ...SIDES1, ...SIDES2];
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

/** What the party carries for the story, by key, as the journal names it. */
export const STORY_ITEMS = {
  seal_ring: 'The Dry King’s seal ring',
  clapper: 'The clapper of the abbey bell',
  bell_north: 'The Bell of the North',
  bell_east: 'The Bell of the East',
  bell_south: 'The Bell of the South',
  bell_west_cracked: 'The Bell of the West, cracked',
  bell_west: 'The Bell of the West, recast',
  asur_notes: 'The Magister’s notes',
  sluice_key: 'The key to the Vigil’s sluices',
  true_act: 'The true fourth act',
  signet: 'The king’s signet',
  cup: 'A christening cup',
  karn_ring: 'An arm-ring of the Karn',
  boot: 'One resoled boot',
  tally: 'Pryce’s tally board',
  headstock: 'A bronze headstock',
  guest_cup: 'The sixth guest cup',
  leda_page: 'A page of the Magister’s record',
  salt: 'A measure of brine salt',
  token: 'A holed stone on a cord',
  dispatch: 'The last dispatch',
  petition: 'The rebels’ petition',
  relief_order: 'The Karn Hold relief order',
  plumb_ring: 'A ring with a plumb-line mark',
};

export { OPENING_CHOICE, LORE, STORY_NPCS, ZONE_SUBS, BOSS_LINES, HOLLOW_LORDS, NAME_PROPOSALS };
