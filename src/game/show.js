// How a fight looks: the staging round every blow, spell and song, the numbers that jump off whoever is hit,
// and the colour each of them wears while a status lasts. Battle decides what happens; this decides what it
// looks like (src/gfx/fx.js draws it).
//
// A skill's look comes from LOOK below where it has one, else from what it is: its school (`el`), its shape (a blast,
// a line, a cone, a chain), its reach, and the weapon behind a plain attack. `big` sets the size of the occasion:
// 0 a blow, 1 a spell worth a moment (the world dims, the view leans in), 2 a class's great skills (a cut-in across
// the screen first), 3 the last of them (the ground keeps the mark).
//
// The set pieces are src/gfx/spells.js (SPELLS): the look names one with `fx` where it has a staging of its own, and
// otherwise the school decides (what a blast of fire is, is not what a blast of frost is). What a skill does also
// shows without a line here: a `zone` leaves its field on the ground, a `wall` stands, a `shield` is a ball of panes,
// a `mark` is a warning under them, `pullAll` drags, `beam` is a beam, `leap` an arc, `charge` a longer gathering,
// `echo` a second ring, `execute` a blade from above, `drain` a thread back to whoever drank.
import * as THREE from 'three';
import { el, esc, manhattan } from '../core/util.js';
import { palOf, PAL, CELL } from '../gfx/fx.js';
import { SPELLS } from '../gfx/spells.js';
import { STATUS } from '../data/classes.js';
import { sound, sfx } from '../core/audio.js';
import { skillArt } from '../ui/art.js';

// The school a plain attack (or a skill with no `el`) is drawn in, by class.
const CLASS_EL = {
  paladin: 'holy', ranger: 'wind', wizard: 'fire', necromancer: 'shadow', barbarian: 'earth', dragoon: 'wind', totem_master: 'light',
  death_knight: 'cold', arcane_sorcerer: 'arcane', carrion_witch: 'poison', bard: 'sound', slime_lord: 'acid', boomerang_knight: 'wind',
  lancer: 'phys', dragon_knight: 'fire', gunner: 'fire', doorkeeper: 'fire', ninja: 'shadow',
};
// How a plain attack gets there, by weapon.
const WEAPON_GO = { bow: ['arrow'], pistol: ['bullet'], boomerang: ['rang'], staff: ['bolt', 'orb'], wand: ['bolt', 'orb'], lute: ['bolt', 'note'], spear: ['thrust'] };

// go: melee | thrust | bolt | arrow | arrows | bullet | lob | beam | chain | fall | rain | swarm | rang | nova | ground |
//     erupt | grace | aura | self | summon | cone | skybeam | vortex | tornado | snap | trap | line | pierce | spread
// kind: what flies (orb, flame, shard, star, note, bone, rock, net, crow, spear, bullet, arrow, skull)
// n: how many fly in a swarm (crows 9, notes 7 if not given)
export const LOOK = {
  // the Paladin
  smite: { go: 'melee', el: 'holy', post: 'pillar' }, holy_bolt: { go: 'bolt', kind: 'spear', el: 'holy', speed: 18 }, blessed_light: { go: 'grace', el: 'holy' },
  consecration: { go: 'nova', el: 'holy', glyph: true },
  // the Ranger
  quick_shot: { go: 'arrow' }, multishot: { go: 'arrows' }, rain_of_arrows: { go: 'rain', kind: 'arrow', el: 'wind' }, wolf_pack: { go: 'summon', el: 'wind' },
  // the Wizard
  fire_bolt: { go: 'bolt', kind: 'flame', el: 'fire' }, frost_nova: { go: 'nova', el: 'cold' }, chain_lightning: { go: 'chain', el: 'storm' },
  meteor: { go: 'fall', kind: 'meteor', el: 'fire', size: 0.7 },
  // the Necromancer
  bone_spike: { go: 'bolt', kind: 'bone', el: 'shadow', speed: 16 }, raise_skeleton: { go: 'summon', el: 'shadow' }, weaken: { go: 'grace', el: 'shadow' },
  corpse_explosion: { go: 'erupt', el: 'shadow', bones: true },
  // the Barbarian
  bash: { go: 'melee', el: 'earth' }, leap: { go: 'melee', el: 'earth', slam: true }, whirlwind: { go: 'nova', el: 'phys', spin: true }, earthquake: { go: 'ground', el: 'earth' },
  // the Dragoon
  lance_jab: { go: 'thrust' }, jump: { go: 'melee', slam: true, el: 'wind' }, dragon_breath: { go: 'cone', el: 'fire' }, dragon_dive: { go: 'melee', slam: true, el: 'fire' },
  // the Totem Master
  spirit_strike: { go: 'bolt', kind: 'orb', el: 'light' }, healing_totem: { go: 'summon', el: 'light' }, searing_totem: { go: 'summon', el: 'fire' }, earth_shock: { go: 'ground', el: 'storm' },
  // the Death Knight
  frost_strike: { go: 'melee', el: 'cold' }, death_coil: { go: 'bolt', kind: 'orb', el: 'shadow', curve: 0.6 }, raise_ghoul: { go: 'summon', el: 'shadow' }, obliterate: { go: 'melee', el: 'cold', shatter: true },
  // the Astronomer
  star_missiles: { go: 'bolt', kind: 'star', el: 'arcane', curve: 0.9, speed: 15 }, moonbeam: { go: 'skybeam', el: 'arcane' }, falling_star: { go: 'fall', kind: 'orb', el: 'arcane', size: 0.6 },
  black_hole: { go: 'vortex', el: 'shadow' },
  // the Carrion Witch
  rot_bolt: { go: 'bolt', kind: 'orb', el: 'poison' }, crow_swarm: { go: 'swarm', kind: 'crow', el: 'shadow' }, voodoo_doll: { go: 'grace', el: 'shadow', hex: true }, toxic_rain: { go: 'rain', kind: 'drop', el: 'poison' },
  // the Bard
  plucked_note: { go: 'bolt', kind: 'note', el: 'sound' }, ballad_of_valor: { go: 'aura', el: 'sound' }, hymn_of_mending: { go: 'aura', el: 'light' }, lullaby: { go: 'swarm', kind: 'note', el: 'sound' },
  // the Slime Lord
  slime_ball: { go: 'lob', kind: 'orb', el: 'acid' }, slimeling: { go: 'summon', el: 'acid' }, body_slam: { go: 'melee', slam: true, el: 'acid' }, acid_splash: { go: 'lob', kind: 'orb', el: 'acid', size: 0.55 },
  // the Boomerang Knight
  boomerang: { go: 'rang' }, twin_rang: { go: 'rang' }, swirling_blades: { go: 'nova', el: 'wind', spin: true }, typhoon: { go: 'tornado', el: 'wind' },
  // the Lancer
  lance_thrust: { go: 'thrust' }, tower_shield: { go: 'aura', el: 'phys' }, squire_knight: { go: 'summon', el: 'holy' }, lance_charge: { go: 'melee', slam: true, el: 'phys' },
  // the Dragon Knight
  flame_slash: { go: 'melee', el: 'fire' }, fire_breath: { go: 'cone', el: 'fire' }, dragon_scales: { go: 'self', el: 'fire' }, summon_whelp: { go: 'summon', el: 'fire' },
  // the Gunner
  pistol_shot: { go: 'bullet' }, grenade: { go: 'lob', kind: 'rock', el: 'fire', boom: true }, gun_turret: { go: 'summon', el: 'phys' }, bullet_hell: { go: 'bullet' },
  // the Ninja
  throwing_stars: { go: 'bolt', kind: 'star', el: 'phys', speed: 22 }, shadow_step: { go: 'melee', el: 'shadow', slashes: true },
  smoke_bomb: { go: 'lob', kind: 'orb', el: 'shadow', size: 0.5, smoke: true }, venom_edge: { go: 'melee', el: 'poison' }, vanish: { go: 'self', el: 'shadow' },
  hundred_cuts: { go: 'melee', el: 'phys', slashes: true }, last_cut: { go: 'melee', el: 'shadow', w: 2, slashes: true },
  // Lisandra
  old_tricks: { go: 'bolt', kind: 'flame', el: 'fire' }, the_snap: { go: 'snap', el: 'holy' }, lantern_light: { go: 'grace', el: 'holy' }, wave_of_candles: { go: 'nova', el: 'fire', glyph: true },
  // scrolls
  mend: { go: 'grace', el: 'light' }, firebolt: { go: 'bolt', kind: 'flame', el: 'fire' }, frost_shards: { go: 'bolt', kind: 'shard', el: 'cold' }, stone_shard: { go: 'lob', kind: 'rock', el: 'earth' },
  spark: { go: 'bolt', kind: 'orb', el: 'storm' }, aegis: { go: 'grace', el: 'holy' }, renew: { go: 'grace', el: 'light' }, turn_the_dead: { go: 'skybeam', el: 'holy' }, stillness: { go: 'grace', el: 'shadow' },
  // the dead and their company
  retch: { go: 'lob', kind: 'orb', el: 'poison' }, chain_sweep: { go: 'nova', el: 'phys', spin: true }, bone_sweep: { go: 'nova', el: 'phys', spin: true },
  slam: { go: 'melee', el: 'earth', slam: true }, quake: { go: 'ground', el: 'earth' }, crushing_blow: { go: 'melee', el: 'earth', slam: true }, crush: { go: 'melee', el: 'earth' },
  shriek: { go: 'nova', el: 'sound' }, web: { go: 'lob', kind: 'orb', el: 'phys', color: 0xe8e8e0 }, venom_bite: { go: 'melee', el: 'poison' }, rot_blade: { go: 'melee', el: 'poison' },
  shadow_bolt: { go: 'bolt', kind: 'orb', el: 'shadow' }, wither: { go: 'grace', el: 'shadow' }, hurl_bones: { go: 'lob', kind: 'bone', el: 'phys' },
  bite: { go: 'melee', el: 'blood' }, maul: { go: 'melee', el: 'blood' }, claw: { go: 'melee', el: 'blood' }, talons: { go: 'melee', el: 'blood' },
  rake: { go: 'melee', el: 'blood' }, pounce: { go: 'melee', el: 'blood', slam: true }, dive: { go: 'melee', el: 'wind', slam: true },
  frozen_grip: { go: 'melee', el: 'cold' }, flurry: { go: 'melee', el: 'blood', slashes: true }, rib_throw: { go: 'lob', kind: 'bone', el: 'phys' },
  drag_under: { go: 'beam', el: 'shadow' }, leech: { go: 'beam', el: 'blood' }, ember_claw: { go: 'melee', el: 'fire' },
  slag_spray: { go: 'lob', kind: 'orb', el: 'fire', size: 0.5 }, winter_toll: { go: 'nova', el: 'cold', glyph: true }, glaive: { go: 'thrust', el: 'phys' },
  sandstorm: { go: 'tornado', el: 'earth' }, dirge: { go: 'swarm', kind: 'note', el: 'shadow' }, firebox: { go: 'lob', kind: 'rock', el: 'fire', boom: true },
  shovel: { go: 'melee', el: 'earth', slam: true },

  // ---- the skills only the tactics game has (levels 2, 4, 8 and 13) ----
  shield_bash: { go: 'melee', el: 'holy', slam: true }, lay_on_hands: { go: 'grace', el: 'holy' }, radiant_spark: { go: 'chain', el: 'holy' }, judgment_beam: { go: 'line', el: 'holy' },
  piercing_arrow: { go: 'pierce', kind: 'arrow', el: 'wind' }, net_shot: { go: 'bolt', kind: 'net', el: 'phys', size: 0.72, arc: 0.4, speed: 15 }, spike_trap: { go: 'trap', el: 'phys' }, pinning_shot: { go: 'arrow', el: 'wind' },
  ice_lance: { go: 'pierce', kind: 'shard', el: 'cold', size: 0.55 }, teleport: { go: 'nova', el: 'storm' }, living_bomb: { go: 'grace', el: 'fire', hex: true }, blizzard: { go: 'rain', kind: 'shard', el: 'cold' },
  blood_drain: { go: 'beam', el: 'blood' }, doom: { go: 'grace', el: 'shadow', hex: true }, bone_armor: { go: 'grace', el: 'shadow' }, bone_spear: { go: 'pierce', kind: 'bone', el: 'shadow', size: 0.6 },
  taunt: { go: 'self', el: 'blood' }, hurl: { go: 'melee', el: 'earth' }, executioner: { go: 'melee', el: 'blood', slam: true }, wrath_of_the_berserker: { go: 'self', el: 'blood', big: 1 },
  twin_thrust: { go: 'thrust' }, skewer: { go: 'pierce', kind: 'spear', el: 'wind' }, frost_breath: { go: 'cone', el: 'cold' }, comet_dive: { go: 'melee', slam: true, el: 'fire' },
  spirit_chain: { go: 'chain', el: 'light' }, hex: { go: 'grace', el: 'shadow', hex: true }, spirit_walk: { go: 'aura', el: 'light' }, thunderhead_totem: { go: 'summon', el: 'storm' },
  death_grip: { go: 'beam', el: 'shadow' }, icebound_fortitude: { go: 'self', el: 'cold' }, blood_boil: { go: 'nova', el: 'blood' }, remorseless_winter: { go: 'nova', el: 'cold', glyph: true },
  starlight_step: { go: 'nova', el: 'arcane' }, repulse: { go: 'nova', el: 'arcane' }, gravity_well: { go: 'vortex', el: 'arcane' }, supernova: { go: 'nova', el: 'arcane', glyph: true },
  eye_gouge: { go: 'bolt', kind: 'crow', el: 'shadow', size: 0.62, speed: 11, curve: 0.5 }, puppeteer: { go: 'grace', el: 'shadow', hex: true }, pandemic: { go: 'lob', kind: 'orb', el: 'poison', size: 0.5 }, nevermore: { go: 'swarm', kind: 'crow', el: 'shadow', n: 20 },
  song_of_swiftness: { go: 'aura', el: 'sound' }, sound_wave: { go: 'cone', el: 'sound' }, encore: { go: 'grace', el: 'sound' }, anthem_of_heroes: { go: 'aura', el: 'sound' },
  engulf: { go: 'melee', el: 'acid' }, slime_armor: { go: 'self', el: 'acid' }, bounce: { go: 'melee', el: 'acid', slam: true }, devour: { go: 'melee', el: 'acid', slam: true },
  ricochet: { go: 'rang' }, riposte: { go: 'self', el: 'phys' }, gust: { go: 'tornado', el: 'wind' }, thousand_cuts: { go: 'melee', el: 'wind', slashes: true },
  shield_slam: { go: 'melee', el: 'phys', slam: true }, hold_the_line: { go: 'self', el: 'holy' }, lance_of_light: { go: 'line', el: 'holy' }, bastion_of_ten: { go: 'aura', el: 'holy' },
  tail_swipe: { go: 'nova', el: 'fire', spin: true }, dragon_leap: { go: 'melee', slam: true, el: 'fire' }, primal_roar: { go: 'nova', el: 'sound' }, dragon_form: { go: 'self', el: 'fire', big: 1 },
  buckshot: { go: 'spread' }, landmine: { go: 'trap', el: 'fire' }, rail_gun: { go: 'line', el: 'storm' }, orbital_strike: { go: 'skybeam', el: 'fire' },
  the_lock: { go: 'grace', el: 'holy', hex: true }, candlelight: { go: 'grace', el: 'fire' }, the_long_watch: { go: 'grace', el: 'light' }, open_the_door: { go: 'line', el: 'holy' },
  // ---- the deeper trees (levels 18 to 115), and what the dead learned ----
  holy_shield: { go: 'grace', el: 'holy' }, crusaders_charge: { go: 'melee', el: 'holy', slam: true, w: 2, streak: true }, sanctuary: { go: 'grace', el: 'holy', floor: 'holySigil', rays: true },
  conviction: { go: 'grace', el: 'holy', hex: true, sigil: 'eye' }, fist_of_heavens: { go: 'chain', el: 'holy', sky: true }, guardian_angel: { go: 'grace', el: 'holy', wings: true, big: 2 },
  solar_hammer: { go: 'fall', kind: 'hammer', el: 'holy', size: 0.8, fx: 'holyfall' }, avatar_of_dawn: { go: 'self', el: 'holy', floor: 'holySigil', wings: true, rays: true },
  poison_ivy_shot: { go: 'arrow', el: 'poison' }, entangling_roots: { go: 'grace', el: 'wind', roots: true }, sniper_shot: { go: 'arrow', el: 'phys', speed: 60 }, explosive_trap: { go: 'trap', el: 'fire' },
  strafe: { go: 'arrows' }, great_wolf: { go: 'summon', el: 'wind' }, arrow_storm: { go: 'rain', kind: 'arrow', el: 'wind' }, starlight_arrow: { go: 'line', el: 'arcane' },
  fire_wall: { go: 'lob', kind: 'flame', el: 'fire' }, ice_wall: { go: 'wall', el: 'cold' }, frozen_orb: { go: 'bolt', kind: 'orb', el: 'cold', size: 0.5, speed: 9, fx: 'frostNova' }, static_field: { go: 'nova', el: 'storm' },
  disintegrate: { go: 'line', el: 'arcane' }, combustion: { go: 'bolt', kind: 'flame', el: 'fire', speed: 18 }, deep_freeze: { go: 'grace', el: 'cold', fx: 'frostNova' },
  armageddon: { go: 'fall', kind: 'meteor', el: 'fire', size: 1.1, big: 3 },
  skeletal_mage: { go: 'summon', el: 'shadow' }, bone_prison: { go: 'grace', el: 'shadow', fx: 'spikes', spikeEl: 'shadow' }, plague_cloud: { go: 'lob', kind: 'orb', el: 'poison', size: 0.45 },
  terror: { go: 'grace', el: 'shadow', hex: true, sigil: 'eye' }, life_tap: { go: 'beam', el: 'blood', thread: true }, bone_storm: { go: 'nova', el: 'shadow', spin: true, bones: true },
  grave_warband: { go: 'summon', el: 'shadow' }, army_of_the_dead: { go: 'erupt', el: 'shadow', bones: true, floor: 'glyph', sigil: 'skull' },
  cleave: { go: 'melee', el: 'phys', w: 2, wide: true }, war_cry: { go: 'nova', el: 'sound' }, furious_charge: { go: 'melee', el: 'earth', slam: true, w: 2, streak: true }, bloodlust: { go: 'self', el: 'blood' },
  leap_attack: { go: 'melee', el: 'earth', slam: true, w: 2 }, rallying_cry: { go: 'aura', el: 'sound' }, massacre: { go: 'melee', el: 'blood', slashes: true, w: 2 },
  worldsplitter: { go: 'ground', el: 'earth', line: true, big: 3 },
  sweeping_lance: { go: 'melee', el: 'wind', wide: true }, spearstep: { go: 'melee', el: 'wind', streak: true }, lance_barrier: { go: 'self', el: 'wind' }, spear_rain: { go: 'rain', kind: 'spear', el: 'wind' },
  storm_dive: { go: 'melee', el: 'storm', slam: true, sky: true }, draconic_roar: { go: 'nova', el: 'sound' }, dragonfall: { go: 'melee', el: 'fire', slam: true, floor: 'skydive', fx: 'fireBlast' },
  gungnir: { go: 'pierce', kind: 'spear', el: 'storm', size: 0.9, sky: true, floor: 'skydive' },
  stoneclaw_totem: { go: 'summon', el: 'earth' }, lava_burst: { go: 'lob', kind: 'meteor', el: 'fire', size: 0.4 }, spirit_shield: { go: 'grace', el: 'light' }, earthen_wall: { go: 'wall', el: 'earth' },
  storm_lattice: { go: 'chain', el: 'storm', lattice: true }, windfury_totem: { go: 'summon', el: 'wind' }, rebirth: { go: 'grace', el: 'light', rays: true }, ancestral_wrath: { go: 'skybeam', el: 'light', floor: 'lotus' },
  chains_of_ice: { go: 'beam', el: 'cold', thread: true, roots: true }, plague_strike: { go: 'melee', el: 'poison' }, anti_magic_shell: { go: 'self', el: 'shadow' }, defile: { go: 'nova', el: 'shadow', glyph: true },
  death_strike: { go: 'melee', el: 'blood', w: 2 }, gorefiends_grasp: { go: 'vortex', el: 'shadow' }, soul_reaper: { go: 'melee', el: 'shadow', w: 2, shatter: false }, apocalypse: { go: 'nova', el: 'cold', glyph: true, floor: 'glacier', big: 3 },
  arcane_orb: { go: 'bolt', kind: 'orb', el: 'arcane', size: 0.5, speed: 10 }, celestial_mirror: { go: 'self', el: 'arcane' }, pulsar: { go: 'line', el: 'arcane' }, eclipse: { go: 'grace', el: 'shadow', fx: 'implode' },
  comet: { go: 'fall', kind: 'shard', el: 'arcane', size: 0.9, speed: 24 }, singularity: { go: 'vortex', el: 'arcane' }, neutron_star: { go: 'fall', kind: 'orb', el: 'arcane', size: 0.5 },
  big_bang: { go: 'nova', el: 'arcane', glyph: true, fx: 'implode', big: 3 },
  locust_swarm: { go: 'swarm', kind: 'crow', el: 'poison' }, withering_hex: { go: 'grace', el: 'shadow', hex: true, sigil: 'thorn' }, feather_blades: { go: 'cone', el: 'shadow', sign: 'feather' },
  mass_hysteria: { go: 'grace', el: 'sound', hex: true, sigil: 'eye' }, blood_hex: { go: 'grace', el: 'blood', hex: true, sigil: 'thorn' }, witchs_cauldron: { go: 'lob', kind: 'orb', el: 'poison', size: 0.6, floor: 'pentagram' },
  night_wings: { go: 'nova', el: 'shadow' }, moonfall: { go: 'fall', kind: 'orb', el: 'shadow', size: 1, floor: 'glyph', sigil: 'moon', big: 3 },
  dirge_of_sorrow: { go: 'nova', el: 'sound' }, power_chord: { go: 'bolt', kind: 'note', el: 'sound', speed: 18 }, flashbang: { go: 'lob', kind: 'orb', el: 'holy', size: 0.3 }, resonance_beam: { go: 'line', el: 'sound' },
  symphony_of_storms: { go: 'chain', el: 'storm', lattice: true }, rhapsody: { go: 'aura', el: 'sound' }, crescendo: { go: 'nova', el: 'sound' }, grand_finale: { go: 'nova', el: 'sound', glyph: true, at: 'target', big: 3 },
  slime_pool: { go: 'lob', kind: 'orb', el: 'acid', size: 0.5 }, mitosis: { go: 'self', el: 'acid' }, gelatinous_wall: { go: 'wall', el: 'acid' }, tendril_lash: { go: 'beam', el: 'acid', thread: true, roots: true },
  acid_geyser: { go: 'erupt', el: 'acid' }, ooze_titan: { go: 'summon', el: 'acid' }, colossal_form: { go: 'self', el: 'acid' }, primordial_flood: { go: 'nova', el: 'acid', glyph: true, big: 3 },
  chakram: { go: 'pierce', kind: 'blade', el: 'wind', size: 0.5 }, wind_slash: { go: 'bolt', kind: 'blade', el: 'wind', speed: 20, size: 0.5 }, gale_rush: { go: 'melee', el: 'wind', streak: true }, blade_barrier: { go: 'self', el: 'wind' },
  razor_tornado: { go: 'tornado', el: 'wind' }, seeking_rang: { go: 'rang' }, eye_of_the_hurricane: { go: 'vortex', el: 'wind' }, cataclysmic_typhoon: { go: 'tornado', el: 'wind', big: 3 },
  shield_throw: { go: 'chain', kind: 'blade', el: 'phys' }, shout_of_valor: { go: 'aura', el: 'holy' }, spear_wall: { go: 'wall', el: 'earth' }, storm_lance: { go: 'pierce', kind: 'spear', el: 'storm', sky: true },
  valiant_leap: { go: 'melee', el: 'holy', slam: true }, knight_captain: { go: 'summon', el: 'holy' }, living_fortress: { go: 'self', el: 'holy' }, final_lance: { go: 'line', el: 'holy', big: 3 },
  fireball_spit: { go: 'bolt', kind: 'flame', el: 'fire', size: 0.45 }, spiked_carapace: { go: 'self', el: 'earth' }, molten_fissure: { go: 'ground', el: 'fire', line: true }, dragon_fear: { go: 'nova', el: 'sound' },
  magma_geyser: { go: 'erupt', el: 'fire' }, elder_drake: { go: 'summon', el: 'fire' }, wyrmfire_barrier: { go: 'self', el: 'fire' }, dragon_kings_judgment: { go: 'fall', kind: 'meteor', el: 'fire', size: 1.1, floor: 'hellfire', big: 3 },
  smoke_grenade: { go: 'lob', kind: 'rock', el: 'shadow', smoke: true }, snipe: { go: 'bullet', speed: 80 }, napalm: { go: 'lob', kind: 'rock', el: 'fire', boom: true }, tesla_coil: { go: 'summon', el: 'storm' },
  cryo_shell: { go: 'lob', kind: 'shard', el: 'cold' }, rocket_barrage: { go: 'lob', kind: 'spear', el: 'fire', boom: true, size: 0.3 }, shield_generator: { go: 'grace', el: 'storm' }, annihilator_beam: { go: 'line', el: 'storm', big: 3 },
  caltrops: { go: 'trap', el: 'phys' }, kunai_burst: { go: 'spread', kunai: true }, shadow_bind: { go: 'grace', el: 'shadow', roots: true }, eviscerate: { go: 'melee', el: 'blood', slashes: true, w: 0 },
  eclipse_veil: { go: 'self', el: 'shadow' }, blast_tags: { go: 'trap', el: 'fire' }, thunder_step: { go: 'nova', el: 'storm', sky: true }, storm_of_steel: { go: 'rain', kind: 'star', el: 'phys' },
  true_dragon_technique: { go: 'melee', el: 'shadow', slashes: true, w: 0, big: 3 },
  the_threshold: { go: 'wall', el: 'holy' }, hush: { go: 'grace', el: 'holy', hex: true, sigil: 'glass' }, lamplight: { go: 'grace', el: 'holy', rays: true }, turn_back: { go: 'nova', el: 'holy', glyph: true },
  the_key: { go: 'grace', el: 'holy', hex: true, sigil: 'glass' }, old_fire: { go: 'bolt', kind: 'flame', el: 'fire', size: 0.5 }, the_vigil: { go: 'grace', el: 'holy', wings: true }, the_door_wide: { go: 'line', el: 'holy', big: 3 },
  whiteout: { go: 'nova', el: 'cold', at: 'target' }, audience: { go: 'tornado', el: 'earth' }, evensong: { go: 'nova', el: 'shadow', at: 'target', glyph: true }, blowback: { go: 'nova', el: 'fire', at: 'target' }, avalanche: { go: 'rain', kind: 'rock', el: 'earth' },
  grab: { go: 'melee', el: 'blood', w: 0 }, moan: { go: 'nova', el: 'sound' }, frenzy: { go: 'self', el: 'blood' }, hamstring: { go: 'melee', el: 'blood', w: 0 }, bile_pool: { go: 'lob', kind: 'orb', el: 'poison' },
  bellow: { go: 'nova', el: 'sound' }, ice_armor: { go: 'self', el: 'cold' }, snowblind: { go: 'cone', el: 'cold' }, dust_devil: { go: 'tornado', el: 'earth' }, rib_volley: { go: 'lob', kind: 'bone', el: 'phys' },
  undertow: { go: 'beam', el: 'shadow', thread: true }, gorge: { go: 'grace', el: 'blood' }, flare: { go: 'nova', el: 'fire' }, harden: { go: 'self', el: 'earth' }, stand_to: { go: 'aura', el: 'cold' }, summons: { go: 'summon', el: 'earth' },
  vespers: { go: 'grace', el: 'shadow' }, stoke: { go: 'self', el: 'fire' }, whisper: { go: 'grace', el: 'sound', hex: true, sigil: 'eye' }, cocoon: { go: 'lob', kind: 'orb', el: 'phys', color: 0xe8e8e0, roots: true },
  stab: { go: 'melee', el: 'phys', w: 0 }, smoke_pot: { go: 'lob', kind: 'rock', el: 'shadow', smoke: true }, bulwark: { go: 'aura', el: 'phys' }, screech: { go: 'cone', el: 'sound' }, call_up: { go: 'summon', el: 'shadow' },
  knit: { go: 'grace', el: 'shadow' }, howl: { go: 'nova', el: 'sound' }, boulder: { go: 'lob', kind: 'boulder', el: 'earth', size: 0.6 }, reknit: { go: 'self', el: 'shadow' },
};
export const lookFor = (id, l) => { LOOK[id] = { ...(LOOK[id] || {}), ...l }; };   // for data files that bring their own

// A summon's plain attack, by what it is.
const SUMMON_LOOK = {
  wolf: { go: 'melee', el: 'blood' }, ghoul: { go: 'melee', el: 'blood' }, skeleton: { go: 'melee', el: 'shadow' }, slimeling: { go: 'melee', el: 'acid' },
  squire: { go: 'thrust', el: 'holy' }, whelp: { go: 'bolt', kind: 'flame', el: 'fire' }, turret: { go: 'bullet' },
  totem_sear: { go: 'bolt', kind: 'flame', el: 'fire' }, totem_heal: { go: 'grace', el: 'light' }, totem_storm: { go: 'chain', el: 'storm' },
};

// A class's own mark on the ground under its great skills (src/gfx/floor.js), and the weight of a blow by what swings it.
const CLASS_FLOOR = { paladin: 'holySigil', witch: 'pentagram', shaman: 'lotus', bard: 'lotus', astromancer: 'lotus', deathknight: 'glacier', death_knight: 'glacier', dragonknight: 'hellfire', dragon_knight: 'hellfire', dragoon: 'skydive', valkyrie: 'skydive' };
const WEIGHT = { dagger: 0, claw: 0, fist: 0, knife: 0, kunai: 0, wand: 0, mace: 2, axe: 2, hammer: 2, greatsword: 2, maul: 2 };
// what a status looks like as it takes hold: a sign over them, in a school's colour
const ST_SIGN = {
  burn: ['fire', 'spark'], poison: ['poison', 'drop'], bleed: ['blood', 'drop'], stun: ['holy', 'star4'], slow: ['cold', 'crescent'], root: ['shadow', 'cross'], weaken: ['ash', 'drop'], curse: ['shadow', 'skull'],
  haste: ['holy', 'wings'], guard: ['phys', 'shield'], might: ['blood', 'hammer'], regen: ['light', 'cross'], doom: ['shadow', 'skull'], bomb: ['fire', 'star6'], ward: ['arcane', 'shield'], counter: ['gold', 'rang'],
  taunt: ['hostile', 'eye'], rime: ['cold', 'star6'], shock: ['storm', 'spark'], freeze: ['cold', 'star6'], fear: ['shadow', 'eye'], silence: ['ash', 'sound'], blind: ['ash', 'eye'], mark: ['hostile', 'eye'],
  shield: ['gold', 'shield'], thorns: ['earth', 'star4'], berserk: ['blood', 'skull'], stealth: ['ash', 'crescent'], charm: ['arcane', 'crescent'], stasis: ['gold', 'star6'], undying: ['holy', 'wings'],
};
// a hazard's school by the status it lays
const HAZ_EL = { burn: 'fire', slow: 'cold', rime: 'cold', freeze: 'cold', poison: 'poison', bleed: 'blood', shock: 'storm', curse: 'shadow', weaken: 'shadow' };
const hexs = (n) => '#' + n.toString(16).padStart(6, '0');
const UP = (y) => new THREE.Vector3(0, y, 0);
// the school nearest a colour (a trap's rune is given as a colour)
const schoolOf = (color) => {
  const c = new THREE.Color(color); let best = 'arcane', bd = 9;
  for (const el of ['fire', 'cold', 'storm', 'holy', 'shadow', 'poison', 'arcane', 'blood', 'earth', 'wind']) { const p = new THREE.Color(PAL[el].mid), d = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 + (p.b - c.b) ** 2; if (d < bd) { bd = d; best = el; } }
  return best;
};

// The extra layer of sound the staging adds (Battle already plays each cast, blow and landing): the gathering,
// the cut-in, things in flight, beams, chains, booms. Each falls back quietly when its recording isn't in.
const SND = {
  charge: (at) => { sound.play('firebuff', { at, vol: 0.3, rate: 0.85 }); sfx.chime(); },
  cutin: () => { sfx.unsheath(); sound.play('wave_attack', { vol: 0.6, rate: 0.8, delay: 0.08 }); },
  boom: (at) => { if (!sound.play('rock_meteor_swarm', { at, vol: 0.65 })) sound.play('rock_wall', { at, vol: 0.8 }); },
  zap: (at) => sfx.burst({ el: 'storm' }, at),
  whoosh: (at) => sound.play('wave_attack', { at, vol: 0.32, rate: 1.6 }),
  flutter: (at) => sound.play('wave_attack', { at, vol: 0.28, rate: 2.3 }),
  beam: (at) => sound.play('light_torch', { at, vol: 0.6, rate: 0.8 }),
  fall: (at) => sound.play('rock_meteor_throw', { at, vol: 0.7 }),
  thud: (at) => { sound.play('dirt_land', { at, vol: 0.7 }); sound.play('chop', { at, vol: 0.4, rate: 0.7 }); },
  snap: (at) => sound.play('sword_parry', { at, vol: 0.6, rate: 1.4 }),
  shatter: (at) => sound.play('ice_freeze', { at, vol: 0.7, rate: 1.15 }),
  chime: () => sfx.chime(),
};
const say = (name, at = null) => { try { SND[name]?.(at); } catch { /* a missing take is no reason to stop a fight */ } };

export class Show {
  constructor(b) {
    this.b = b; this.r = b.r; this.fx = b.r.fx;
    this.floats = [];          // the numbers and words in the air: { e, u, born, life, dy }
    this.marks = new Map();    // trap runes on the ground, by tile key
    this.held = new Map();     // what lasts while something else does (a status's loop, a zone's fire, a wind-up's warning), by key
    this.sweepT = 0;
    this.t = 0;
  }

  // ---- where things are ----
  height(u) { return u.model.userData.height || 1.5; }
  at(u, f = 0.55) { const p = u.model.position; return new THREE.Vector3(p.x, p.y + this.height(u) * f, p.z); }
  feet(u) { const p = u.model.position; return new THREE.Vector3(p.x, p.y + 0.02, p.z); }
  hand(u) { const p = this.at(u, 0.6), a = u.model.rotation.y; return p.add(new THREE.Vector3(Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35)); }
  ground(x, z) { return new THREE.Vector3(x, this.b.w.y(x, z) + 0.02, z); }
  safe(fn) { try { return fn(); } catch (e) { if (!this.warned) { this.warned = true; console.warn('show:', e); } return null; } }
  spell(name, o) { return this.safe(() => SPELLS[name](this.fx, o)); }
  tileMid(x, z) { const u = this.b.unitAt(x, z); return u ? this.at(u) : this.ground(x, z).add(new THREE.Vector3(0, 0.7, 0)); }

  // What a skill looks like when this unit uses it.
  look(u, sk) {
    const L = { ...(LOOK[sk.id] || {}), ...(u.summon && sk.basic ? SUMMON_LOOK[u.kind] : null) };
    const cls = u.hero?.cls, wk = u.hero?.equip?.weapon?.kind;
    if (!L.go) {
      if (sk.kind === 'summon' || sk.call) L.go = 'summon';
      else if (sk.kind === 'wall' || sk.wall) L.go = 'wall';
      else if (sk.pullAll) L.go = 'vortex';
      else if (sk.beam && sk.shape !== 'line') L.go = 'beam';
      else if (sk.leap) { L.go = 'melee'; L.slam = true; }
      else if (sk.kind === 'trap') L.go = 'trap';
      else if (sk.shape === 'line') L.go = 'line';
      else if (sk.shape === 'cone') L.go = 'cone';
      else if (sk.chain) L.go = 'chain';
      else if (sk.at === 'self' && sk.aoe) L.go = ['heal', 'buff', 'cleanse'].includes(sk.kind) ? 'aura' : 'nova';
      else if (sk.at === 'self') L.go = 'self';
      else if (['heal', 'buff', 'debuff', 'revive', 'cleanse', 'item', 'tempo'].includes(sk.kind)) L.go = 'grace';
      else if (sk.dash) L.go = 'melee';
      else if (sk.basic && WEAPON_GO[wk]) [L.go, L.kind] = WEAPON_GO[wk];
      else if (sk.r[1] <= 1) L.go = 'melee';
      else if (sk.kind === 'phys') L.go = u.hero ? 'arrow' : 'lob';
      else L.go = 'bolt';
    }
    if (L.go === 'thrust' && sk.r[1] <= 1) L.go = 'melee';
    L.el ||= sk.el || (sk.kind === 'heal' ? 'light' : sk.kind === 'buff' ? 'holy' : sk.kind === 'debuff' ? 'shadow' : sk.kind === 'magic' ? (CLASS_EL[cls] || (u.side === 'foe' ? 'shadow' : 'arcane')) : sk.basic && CLASS_EL[cls] && sk.kind !== 'phys' ? CLASS_EL[cls] : 'phys');
    if (L.go === 'lob' && !L.kind) L.kind = u.side === 'foe' ? 'rock' : 'orb';
    // the size of the occasion: a class's last skill keeps its mark on the ground, its last few get the cut-in
    const top = u.hero && !sk.basic && !sk.item ? (sk.lvl >= 115 ? 3 : sk.lvl >= 70 ? 2 : 0) : 0;
    L.big = L.big ?? (top || (!sk.basic && !sk.item && (sk.aoe >= 2 || sk.pow >= 1.6 || sk.lvl >= 32 || (u.zdef?.boss && sk.aoe)) ? 1 : 0));
    L.w = L.w ?? (u.hero ? WEIGHT[wk] ?? 1 : u.zdef?.boss || u.lord ? 2 : 1);
    if (L.big >= 2 && !L.floor && CLASS_FLOOR[cls]) L.floor = CLASS_FLOOR[cls];
    if (L.big >= 3 && !L.floor) L.floor = 'glyph';
    L.spell = !['phys'].includes(sk.kind) || L.go === 'nova' || L.go === 'ground';
    return L;
  }

  // ---- before: the name, the cut-in, the circle and the gathering ----
  async begin(u, sk, L, tx, tz) {
    const fx = this.fx, P = palOf(L.el), feet = this.feet(u);
    // an ultimate's band says the name first; the box along the top follows it. Only a class's last skill, or a great
    // one catching three or more, and each the first time in a fight: a band every turn is not an occasion, it is a wait
    const seen = (this.cutSeen ||= new Set());
    // (and one a fight at most; against a lord, a keeper or an elite, three)
    const grand = this.b.units.some((o) => o.side === 'foe' && (o.lord || o.zdef?.boss || o.elite));
    const cut = L.big >= 2 && u.hero && !seen.has(sk.id) && seen.size < (grand ? 3 : 1) && (L.big >= 3 || (tx != null && this.safe(() => this.b.affected(u, sk, tx, tz).length) >= 3));
    if (cut) { seen.add(sk.id); fx.dim(0.62); this.b.camAt = this.at(u, 0.5); fx.zoom(0.8, 5); say('cutin'); await this.cutin(u, sk, L); }
    else if (L.big) { fx.dim(L.big >= 2 ? 0.45 : 0.38); fx.zoom(0.9, 5); }
    // (one of the party's own skills, not a plain blow: the camera leans in a little, so the take is seen; end() lets go)
    else if (u.hero && !sk.basic && !sk.item) fx.zoom(Math.min(fx.zoomTo || 1, 0.95), 4);
    this.banner(u, sk, L);
    if (sk.item) { fx.swirl(feet, 0xffe2a0, 10, 0.4, 1.2, CELL.glint, 0.1, 0.6); return this.b.wait(120); }
    if (L.spell && L.go !== 'melee') {
      const R = L.big >= 2 ? 1.5 : L.big ? 1.1 : 0.75, dur = L.big >= 2 ? 0.75 : L.big ? 0.55 : 0.32;
      fx.shapeBurst('rune', L.el, feet, R * 0.35, R, dur + 0.55, { fade: 'inout', holy: L.el === 'holy' || L.el === 'light', spin: 0.6 });
      if (L.big >= 2 && L.floor) fx.floor(L.floor, feet, R * 1.25, dur + 1.6, { el: L.el, sigil: L.sigil });
      if (sk.charge) this.spell('charge', { from: this.hand(u), to: tx != null ? this.tileMid(tx, tz) : this.hand(u), el: L.el, s: 1 + L.big * 0.3 });
      fx.gather(this.hand(u), P.core, 10 + L.big * 14, 1.2 + L.big * 0.4, dur, P.cell === CELL.smoke ? CELL.glow : P.cell, 0.16);
      fx.swirl(feet, P.mid, 8 + L.big * 10, R * 0.7, 1.6, CELL.glow, 0.12, dur + 0.2);
      if (L.big) fx.shapeBurst('column', L.el, feet, 2.2 + L.big, 3 + L.big, dur + 0.4, { w: R * 0.5, fade: 'inout', alpha: 0.8 });
      fx.light(feet, P.mid, 2 + L.big * 2, dur + 0.4);
      say('charge', feet);
      await this.b.wait(dur * 1000);
    } else {
      // a blade catches the light before it moves
      fx.flare(this.hand(u), 0xfff4d8, 0.9 + L.big * 0.4, 0.25);
      if (L.big) { fx.shapeBurst('shock', L.el === 'phys' ? 'earth' : L.el, feet, 0.2, 1.4, 0.4); fx.dust(feet, 8, 0.8); }
      if (sk.charge) this.spell('charge', { from: this.hand(u), to: tx != null ? this.tileMid(tx, tz) : this.hand(u), el: L.el, s: 1 });
      await this.b.wait(L.big ? 280 : 90);
    }
    if (tx != null && L.big) this.b.camAt = this.tileMid(tx, tz).add(this.at(u, 0.5)).multiplyScalar(0.5);
  }
  // after: let the world have its light back
  end() { this.fx.dim(0); this.fx.zoom(1, 4); this.b.camAt = null; }

  // The skill's name, Final Fantasy Tactics fashion, over the head of whoever is using it.
  banner(u, sk, L) {
    const hud = this.b.hud;
    hud.querySelector('.sk-ban')?.remove();
    const P = palOf(L.el), hex = '#' + P.mid.toString(16).padStart(6, '0');
    const b = el('div', 'sk-ban ' + (u.side === 'foe' ? 'foe' : 'ally') + (L.big >= 2 ? ' ult' : ''), `${sk.basic || sk.item ? '' : `<img class="ban-ic" src="${skillArt(sk)}" alt="" draggable="false">`}<small style="color:${u.color}">${esc(u.name)}</small><b>${esc(sk.name)}</b>`);
    b.style.setProperty('--el', hex);
    hud.append(b);
    this.ban = { b, u }; // battle.js keeps it over their head
    this.b.later(() => b.classList.add('out'), 1500);
    this.b.later(() => b.remove(), 2100);
  }
  // A class's last skills: a band across the screen with the name, before anything else happens.
  cutin(u, sk, L) {
    const P = palOf(L.el), hex = '#' + P.mid.toString(16).padStart(6, '0');
    const c = el('div', 'cutin', `<div class="ci-band"><i class="ci-lines"></i><div class="ci-text"><small style="color:${u.color}">${esc(u.name)}</small><b>${esc(sk.name)}</b></div></div>`);
    c.style.setProperty('--el', hex); c.style.setProperty('--who', u.color || '#ffe2a0');
    this.b.hud.append(c); this.b.hud.classList.add('cutting');
    this.fx.flash(hex, 0.25);
    this.b.later(() => { c.remove(); if (!this.b.hud.querySelector('.cutin')) this.b.hud.classList.remove('cutting'); }, 1500);
    return this.b.wait(765);           // (held for about 450 ms at 2x under auto-play)
  }
  // Big words across the middle: the fight starting, the fight won.
  splash(title, sub = '', cls = '') {
    const s = el('div', 'splash ' + cls, `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`);
    this.b.hud.append(s);
    this.b.later(() => s.remove(), 2600);
  }

  // ---- on the way: resolves when the blow lands ----
  async travel(u, sk, L, tx, tz, targets, h = 0) {
    const fx = this.fx, P = palOf(L.el), b = this.b;
    const from = this.hand(u), first = targets[0], to = first ? this.at(first) : this.tileMid(tx, tz), centre = this.ground(tx, tz);
    const o = { el: L.el, kind: L.kind || 'orb', speed: L.speed || 13, size: L.size || 0.32, color: L.color };
    switch (L.go) {
      case 'melee': {
        if (sk.leap || L.leap) this.spell('leap', { from: this.at(u, 0.5), to, el: L.el, s: 1 + L.big * 0.3 });
        if (L.sky && first) { await this.spell('skyStrike', { g: this.feet(first), el: L.el, s: 1 + L.big * 0.3, r: 1 }); return; }
        return b.wait(sk.dash ? 60 : 170);
      }
      case 'self': {
        // gathering into themselves: a ring at the feet, a column for the big ones
        const f = this.feet(u);
        fx.shapeBurst('ring', L.el, f, 0.1, 1.3, 0.45); fx.shapeBurst('rune', L.el, f, 0.5, 1.0, 0.9, { fade: 'inout', spin: 1 }); fx.shapeBurst('column', L.el, f, 2, 2.8 + L.big, 0.7, { w: 0.5, fade: 'inout', alpha: 0.7 }); fx.swirl(f, P.mid, 14 + L.big * 14, 0.5, 2.2, L.el === 'fire' ? CELL.flame : CELL.glint, 0.16, 0.9);
        if (L.el === 'fire' && L.big) this.spell('flameNova', { g: f, r: 1.2, s: 1 });
        if (L.el === 'cold') this.spell('frostCrust', { g: f, r: 1 })?.end?.(1.2);
        if (L.el === 'blood') fx.burst('blood', this.at(u), 0.8);
        if (L.big) { fx.flash('#' + P.mid.toString(16).padStart(6, '0'), 0.2); fx.shake(0.12 * L.big); say('boom', f); }
        return b.wait(220);
      }
      case 'thrust': fx.shoot(from, to, { ...o, kind: 'spear', speed: 30 }); return b.wait(110);
      case 'bolt': if (L.el === 'storm') say('zap', from); return fx.shoot(from, to, { ...o, arc: L.arc ?? 0.12, curve: (L.curve || 0) * (h % 2 ? -1 : 1) });
      case 'arrow': say('whoosh', from); return fx.shoot(from, to, { ...o, kind: 'arrow', speed: 24, arc: 0.18, color: L.color ?? 0xfff2d0 });
      case 'bullet': fx.flare(from, 0xffd27a, 0.9, 0.12); fx.sparks(from, 6, 0xffb040, 3, 4); return fx.shoot(from, to, { ...o, kind: 'bullet', speed: 44, color: 0xffd890 });
      case 'arrows': say('whoosh', from); return Promise.all((targets.length ? targets : [null]).map((t, i) => b.wait(i * 60).then(() => fx.shoot(from, t ? this.at(t) : to, { ...o, kind: 'arrow', speed: 22, arc: 0.25 + i * 0.05, color: 0xfff2d0 }))));
      case 'lob': say('whoosh', from); return fx.shoot(from, L.splat ? centre : to, { ...o, arc: 1.1, speed: 9 });
      case 'pierce': {
        // one missile that goes the whole length, through everyone on the way
        const end = this.lineEnd(u, sk, tx, tz);
        say('whoosh', from); fx.flare(from, P.core, 1.1, 0.15);
        await fx.shoot(from, end, { ...o, kind: L.kind || 'arrow', speed: 34, size: L.size || 0.4, color: L.kind === 'arrow' ? 0xfff2d0 : undefined });
        fx.spray(end, 10, { speed: 2.5, life: 0.4, size: 0.1, size1: 0.02, color: P.core, cell: CELL.glow, drag: 2 });
        return;
      }
      case 'spread': {
        // a handful of shot across the cone
        fx.flare(from, 0xffd27a, 1.6, 0.16); fx.sparks(from, 14, 0xffb040, 4, 4); fx.shake(0.12);
        const tiles = b.shapeTiles(u, sk, tx, tz);
        for (let i = 0; i < 7; i++) { const t = tiles[i % Math.max(1, tiles.length)] || { x: tx, z: tz }; fx.shoot(from, this.ground(t.x, t.z).add(new THREE.Vector3(Math.random() - 0.5, 0.5 + Math.random() * 0.5, Math.random() - 0.5)), { el: 'fire', kind: 'bullet', speed: 40, color: 0xffd890 }); }
        return b.wait(140);
      }
      case 'trap': fx.shoot(from, centre.clone().add(new THREE.Vector3(0, 0.1, 0)), { el: L.el, kind: L.el === 'fire' ? 'rock' : 'bone', arc: 1, speed: 10, size: 0.2 }); return b.wait(320);
      case 'rang': {
        say('whoosh', from);
        const out = fx.shoot(from, to, { ...o, kind: 'rang', speed: 14, curve: h % 2 ? -0.9 : 0.9, color: L.color ?? 0xd8fff0 });
        out.then(() => fx.shoot(to, this.hand(u), { ...o, kind: 'rang', speed: 14, curve: h % 2 ? -0.9 : 0.9, color: L.color ?? 0xd8fff0 }));
        return out;
      }
      case 'beam': case 'line': {
        const end = L.go === 'line' ? this.lineEnd(u, sk, tx, tz) : to;
        say('beam', from);
        if (L.thread) { this.spell('siphon', { from: end, to: from, el: L.el, dur: 0.6 }); return b.wait(200); }
        this.spell('beam', { from, to: end, el: L.el, s: 1 + L.big * 0.35, dur: 0.55 + L.big * 0.2 }); fx.shake(0.06 + L.big * 0.06);
        if (L.big) { fx.flash('#' + P.core.toString(16).padStart(6, '0'), 0.2 + L.big * 0.08); fx.stop(0.05 * L.big); }
        return b.wait(140);
      }
      case 'chain': {
        if (L.kind === 'rang' || !['storm', 'holy', 'light', 'arcane'].includes(L.el)) return fx.shoot(from, to, { ...o, kind: L.kind || 'orb', speed: 16 });
        say('zap', from);
        if (L.sky && first) { await this.spell('skyStrike', { g: this.feet(first), el: L.el, s: 1 + L.big * 0.3, r: 1 }); return; }
        if (L.lattice && targets.length > 2) this.spell('chain', { pts: [from, ...targets.map((t) => this.at(t))], el: L.el, s: 1 });
        else this.spell('fork', { from, to, el: L.el, s: 1 + L.big * 0.3 });
        fx.flash(hexs(P.core), 0.15); return b.wait(70);
      }
      case 'fall': say('fall', centre);
        if ((L.kind || 'meteor') === 'meteor' && sk.aoe) { L.landed = true; await this.spell('meteor', { g: centre, r: sk.aoe + 0.4, s: 1 + Math.min(1, L.big * 0.5), el: L.el, size: L.size || 0.6 }); return; }
        if (L.fx === 'holyfall') fx.shapeBurst('ray', 'holy', centre.clone().add(UP(9)), 0.5, 0.8, 0.7, { to: centre, fade: 'inout', alpha: 0.6 });
        await fx.fall(sk.aoe ? centre.clone().add(new THREE.Vector3(0, 0.3, 0)) : to, { el: L.el, kind: L.kind || 'meteor', size: L.size || 0.5, speed: L.speed || 20 }); return;
      case 'rain': {
        say('whoosh', centre);
        const tiles = b.aoeTiles(sk, tx, tz), kind = L.kind === 'drop' ? 'orb' : L.kind || 'arrow';
        for (let i = 0; i < 10 + tiles.length * 2; i++) {
          const t = tiles[i % tiles.length], dst = this.ground(t.x, t.z).add(new THREE.Vector3(Math.random() - 0.5, 0.1, Math.random() - 0.5));
          b.later(() => fx.shoot(dst.clone().add(new THREE.Vector3(-1.6, 7, -0.8)), dst, { el: L.el, kind, speed: 26, size: kind === 'shard' ? 0.3 : 0.14, color: kind === 'arrow' ? 0xfff2d0 : kind === 'orb' ? P.mid : undefined }).then(() => fx.spray(dst, 4, { speed: 1.4, life: 0.4, size: 0.08, color: P.mid, cell: kind === 'shard' ? CELL.shard : CELL.glow, g: 6 })), i * 28);
        }
        return b.wait(380);
      }
      case 'swarm': {
        say(L.kind === 'note' ? 'chime' : 'flutter', from);
        const n = L.n || (L.kind === 'crow' ? 9 : 7), gap = n > 9 ? 26 : 45, all = [];
        for (let i = 0; i < n; i++) all.push(b.wait(i * gap).then(() => fx.shoot(from, to.clone().add(new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.5, Math.random() - 0.5)), { el: L.el, kind: L.kind, speed: 9 + Math.random() * 4, curve: (Math.random() - 0.5) * 2.4, arc: Math.random() * 0.5, size: 0.3 })));
        return Promise.race(all);
      }
      case 'nova': {
        const p = this.feet(u), R = (sk.aoe || 1) + 0.6;
        if (L.glyph) fx.shapeBurst('sigil', L.el, p, R * 0.5, R, 1.1, { fade: 'inout', spin: 0.5 });
        if (L.spin) for (let i = 0; i < 3; i++) b.later(() => fx.slash(this.at(u, 0.45), 0xffffff, 2.6, i * 2.1, 0.22), i * 70);
        if (L.fx === 'implode') this.spell('implode', { g: p, at: this.at(u, 0.5), el: L.el, r: R, s: 1 + L.big * 0.3 });
        else if (L.el === 'fire') this.spell('flameNova', { g: p, r: R, s: 1 + L.big * 0.3 });
        else if (L.el === 'cold') this.spell('frostNova', { g: p, r: R, s: 1 + L.big * 0.3 });
        else if (L.el === 'storm') { fx.blast(p, L.el, R, 1); for (const t of targets.slice(0, 6)) this.spell('fork', { from: this.at(u, 0.7), to: this.at(t), el: 'storm', s: 0.8 }); }
        else if (L.el === 'sound') { for (let i = 0; i < 3; i++) fx.shapeBurst('shock', 'sound', p, 0.2, R * (0.6 + i * 0.25), 0.5 + i * 0.12, { delay: i * 0.1 }); fx.blast(p, L.el, R, 0.8); }
        else fx.blast(p, L.el, R, 1 + L.big * 0.5);
        if (sk.echo) b.later(() => this.spell('echo', { at: this.at(u, 0.5), el: L.el, s: 1 }), 260);
        if (L.bones) fx.debris(p, 8, { mesh: 'bone', tint: 0xe8e0c8, speed: 4 });
        fx.shake(0.08 + L.big * 0.08);
        if (L.big) { fx.flash('#' + P.core.toString(16).padStart(6, '0'), 0.2 + L.big * 0.1); fx.stop(0.05 * L.big); }
        say(L.spin ? 'whoosh' : L.el === 'cold' ? 'shatter' : L.big || (sk.aoe || 0) >= 2 ? 'boom' : null, p);
        return b.wait(140);
      }
      case 'aura': {
        const p = this.feet(u), R = (sk.aoe || 1) + 0.5;
        fx.shapeBurst('ring', L.el, p, 0.2, R, 0.7); fx.shapeBurst('rune', L.el, p, R * 0.4, R * 0.9, 1.1, { fade: 'inout', holy: L.el === 'holy' || L.el === 'light', spin: 0.5 }); fx.swirl(p, P.mid, 26, R * 0.6, 2.2, L.el === 'sound' ? CELL.note : CELL.glint, 0.2, 1.1);
        if (L.big) { this.spell('godRays', { g: p, r: R * 0.7, n: 4, el: L.el, dur: 1.1 }); }
        if (L.el === 'sound') say('chime');
        return b.wait(200);
      }
      case 'ground': {
        const p = this.feet(u);
        this.spell('slam', { g: p, el: L.el === 'phys' ? 'earth' : L.el, r: (sk.aoe || 1) + 0.6, s: 1 + L.big * 0.3 }); fx.shake(0.22 + L.big * 0.1); say('boom', p);
        for (const t of b.aoeTiles(sk, tx, tz)) b.later(() => { const g = this.ground(t.x, t.z); fx.spray(g, 5, { speed: 4, life: 0.8, size: 0.18, size1: 0.1, color: 0x8a7a64, g: 12, cell: CELL.stone, spin: 6, dark: true, up: 0.9 }); if (L.el === 'storm') fx.bolt(g.clone().add(new THREE.Vector3(0, 3, 0)), g, P.mid, 0.2, 0.06); }, Math.abs(t.x - u.x) * 40 + Math.abs(t.z - u.z) * 40);
        return b.wait(160);
      }
      case 'erupt': {
        say('boom', centre);
        for (const t of b.aoeTiles(sk, tx, tz)) { const g = this.ground(t.x, t.z); b.later(() => { fx.spray(g, 6, { speed: 3.5, life: 0.8, size: 0.24, color: 0xe8e0c8, g: 9, cell: CELL.bone, spin: 8, dark: true, up: 0.95 }); fx.spray(g, 4, { speed: 1, life: 1, size: 0.5, size1: 1.1, color: P.dark, alpha: 0.7, cell: CELL.smoke, dark: true, up: 0.9 }); }, Math.random() * 160); }
        this.spell('spikes', { g: centre, r: (sk.aoe || 0) + 0.7, n: 5 + (sk.aoe || 0) * 3, el: L.el, s: 1, mesh: L.bones || L.el === 'shadow' ? 'bone' : 'crystal' });
        fx.shapeBurst('shock', L.el, centre, 0.2, (sk.aoe || 1) + 0.8, 0.6); fx.shake(0.2);
        return b.wait(200);
      }
      case 'skybeam': {
        const g = sk.aoe ? centre : this.feet(first || { model: { position: centre, userData: {} } });
        say('beam', g); this.spell('beam', { from: g.clone().add(new THREE.Vector3(-1.2, 10, -0.6)), to: g, el: L.el, s: 1 + (sk.aoe || 0) * 0.5 + L.big * 0.2, dur: 0.8 }); this.spell('godRays', { g, r: 0.8 + (sk.aoe || 0), n: 4, el: L.el, dur: 1 }); fx.shapeBurst('ring', L.el, g, 0.2, 1 + (sk.aoe || 0), 0.6); fx.flash('#' + P.mid.toString(16).padStart(6, '0'), 0.15);
        return b.wait(180);
      }
      case 'vortex': {
        const c = centre.clone().add(new THREE.Vector3(0, 0.9, 0)), core = fx.sprite(fx.tex.glow, 0x000000, THREE.NormalBlending);
        core.position.copy(c);
        fx.timed(1.2, (k) => { core.scale.setScalar(2.2 * Math.sin(Math.min(1, k * 1.3) * Math.PI) + 0.01); core.material.opacity = 0.95; }, () => fx.drop(core));
        this.spell('pull', { g: centre, r: (sk.aoe || 1) + 0.8, el: L.el, dur: 1.1 });
        for (let i = 0; i < 70; i++) { const a = Math.random() * Math.PI * 2, d = 1.5 + Math.random() * 2; fx.glow({ x: c.x + Math.cos(a) * d, y: c.y + (Math.random() - 0.5) * 1.6, z: c.z + Math.sin(a) * d, home: { x: c.x, y: c.y, z: c.z, swirl: 0.6 }, life: 0.5 + Math.random() * 0.6, size: 0.14, size1: 0.02, color: i % 3 ? P.mid : P.core, cell: CELL.star, spin: 6, fade: 0.2 }); }
        say('fall', c); fx.shake(0.12);
        return b.wait(650);
      }
      case 'tornado': {
        const g = centre;
        for (let i = 0; i < 5; i++) b.later(() => fx.swirl(g, i % 2 ? P.core : P.mid, 26, 0.6 + i * 0.25, 2.6 + i * 0.3, CELL.leaf, 0.22, 1), i * 80);
        fx.shapeBurst('vortex', L.el, g.clone().add(UP(0.05)), 0.6, (sk.aoe || 1) + 0.9, 1.1, { lay: 'ground', fade: 'inout', spin: 5 }); fx.shapeBurst('ring', L.el, g, 0.3, (sk.aoe || 1) + 0.8, 0.8); fx.dust(g, 14, 1.4); say('whoosh', g);
        return b.wait(360);
      }
      case 'cone': {
        say(L.el === 'cold' ? 'shatter' : 'whoosh', from);
        const dx = Math.sign(tx - u.x), dz = Math.sign(tz - u.z), dir = new THREE.Vector3(dx, -0.12, dz).normalize();
        fx.timed(0.55, () => { for (let i = 0; i < 6; i++) { const sp = 6 + Math.random() * 3, sd = new THREE.Vector3(-dz, 0, dx).multiplyScalar((Math.random() - 0.5) * 0.9); fx.glow({ x: from.x, y: from.y, z: from.z, vx: (dir.x + sd.x) * sp, vy: dir.y * sp + Math.random() * 0.6, vz: (dir.z + sd.z) * sp, drag: 2.2, life: 0.5 + Math.random() * 0.2, size: 0.18, size1: 0.6, color: P.core, color1: P.edge, cell: L.el === 'fire' ? CELL.flame : P.cell, spin: 3 }); } });
        if (L.el === 'fire') fx.timed(0.6, (k, dt, e) => { if (Math.random() < 0.3) fx.smoke({ x: from.x + dir.x * 2, y: from.y + 0.3, z: from.z + dir.z * 2, vy: 0.6, life: 1.2, size: 0.5, size1: 1.4, color: 0x2a1a14, alpha: 0.4, cell: CELL.smoke, spin: 1 }); });
        return b.wait(260);
      }
      case 'snap': {
        fx.flare(from, 0xfff4c0, 1.4, 0.2); fx.sparks(from, 10, 0xffe2a0, 3, 0); say('snap', from);
        await b.wait(80);
        fx.ring(this.feet(first || u), 0xffe48a, 0.1, 1.2, 0.4); fx.flare(to, 0xffe48a, 2, 0.3);
        return;
      }
      case 'wall': {
        // it comes up out of the ground along its line (what stands afterwards is tick's to keep)
        const tiles = b.shapeTiles(u, sk, tx, tz), ts = tiles.length ? tiles : [{ x: tx, z: tz }];
        say(L.el === 'cold' ? 'shatter' : 'thud', centre);
        for (const t of ts) { const g = this.ground(t.x, t.z); fx.shapeBurst('shock', L.el === 'phys' ? 'earth' : L.el, g, 0.2, 0.9, 0.45); fx.dust(g, 5, 0.9); if (L.el === 'earth' || L.el === 'phys') fx.debris(g, 3, { speed: 3 }); else fx.burst(L.el, g.clone().add(UP(0.4)), 0.5); }
        fx.shake(0.14);
        return b.wait(220);
      }
      case 'grace': case 'summon': default: {
        if (L.go === 'grace') {
          const g = first ? this.feet(first) : centre, H = first ? this.height(first) : 1.5;
          if (L.hex) this.spell('curse', { g, r: 0.9 + (sk.aoe || 0), el: L.el, sigil: L.sigil || 'skull', h: H, dur: 1.4 });
          if (L.roots && first) for (const t of targets) { const hd = this.spell('tendrils', { target: t.model, g: this.feet(t), h: this.height(t), el: L.el }); if (hd) b.later(() => hd.end(0.4), 1100); }
          if (L.rays) this.spell('godRays', { g, r: 0.9 + (sk.aoe || 0), n: 4, el: L.el, dur: 1.2 });
          if (L.wings) this.spell('feathers', { at: first ? this.at(first, 0.6) : centre, n: 9, el: L.el, r: 0.8 });
          if (L.floor && !L.big) fx.floor(L.floor, g, 1.3 + (sk.aoe || 0), 1.8, { el: L.el, sigil: L.sigil });
          if (L.fx === 'frostNova' || L.fx === 'implode' || L.fx === 'spikes') this.spell(L.fx, { g, at: first ? this.at(first) : centre, r: 1 + (sk.aoe || 0), el: L.spikeEl || L.el, s: 1, mesh: 'bone' });
        }
        if (L.go === 'grace' && first && first !== u) fx.shoot(from, to, { el: L.el, kind: 'orb', speed: 16, size: 0.18, arc: 0.3 });
        return b.wait(L.go === 'grace' ? 160 : 60);
      }
    }
  }
  // the far end of a line skill: as far as it reaches along the chosen direction
  lineEnd(u, sk, tx, tz) {
    const dx = Math.sign(tx - u.x), dz = Math.sign(tz - u.z), n = sk.r[1];
    return this.ground(u.x + dx * n, u.z + dz * n).add(new THREE.Vector3(0, this.height(u) * 0.55, 0));
  }
  // where a blast lands, once per hit: the shock on the ground, the light
  land(u, sk, L, tx, tz) {
    const fx = this.fx, c = this.ground(tx, tz);
    if (L.go === 'summon') { this.summonCircle(tx, tz, L); return; }
    if (L.go === 'trap') return;
    const R = (sk.aoe || 0) + 0.4, s = 1 + L.big * 0.5;
    if (L.big >= 3 && L.floor && sk.at !== 'self') fx.floor(L.floor, c, Math.max(2, R + 0.8), 2.6, { el: L.el, sigil: L.sigil });
    if (L.landed) { L.landed = false; }          // a meteor brings its own landing
    else if (sk.aoe && !['nova', 'aura', 'ground', 'erupt', 'tornado', 'rain', 'skybeam', 'vortex', 'wall'].includes(L.go) && sk.at !== 'self') {
      const mid = c.clone().add(UP(0.5));
      if (L.fx === 'frostNova' || L.el === 'cold') { this.spell('frostNova', { g: c, r: R, s }); fx.burst('cold', mid, 0.7 + L.big * 0.4); }
      else if (L.fx === 'implode' || L.el === 'shadow' || L.el === 'arcane') { this.spell('implode', { g: c, at: mid, el: L.el, r: R, s }); }
      else if (L.el === 'fire') { this.spell('fireBlast', { g: c, r: R, s }); if (L.big >= 2) this.spell('mushroom', { g: c, s: R * 0.55 }); }
      else if (L.el === 'storm') { this.spell('skyStrike', { g: c, el: 'storm', s, r: R }); }
      else if (L.el === 'poison' || L.el === 'acid') { fx.blast(c, L.el, R, s); fx.burst(L.el, mid, 0.9 + L.big * 0.4); if (!sk.zone) { const p = this.spell('poisonPool', { g: c, r: R * 0.8, el: L.el }); if (p) this.b.later(() => p.end(0.8), 1800); } }
      else if (L.el === 'earth' || L.el === 'phys') { this.spell('slam', { g: c, el: 'earth', r: R, s }); fx.burst(L.el, mid, 0.7); }
      else if (L.el === 'holy' || L.el === 'light') { fx.blast(c, L.el, R, s); this.spell('holyCross', { at: mid.clone().add(UP(0.4)), el: L.el, s: 0.8 + L.big * 0.3 }); this.spell('godRays', { g: c, r: R * 0.7, n: 3 + L.big, el: L.el, dur: 1 }); }
      else if (L.el === 'blood') { fx.blast(c, L.el, R, s); this.spell('spikes', { g: c, r: R * 0.8, n: 5, el: 'blood', s: 1 }); }
      else { fx.blast(c, L.el, R, s); fx.burst(L.el, mid, 0.8 + L.big * 0.5); }
      fx.shake(0.1 + L.big * 0.12);
      if (L.big >= 1) { fx.flash(hexs(palOf(L.el).core), 0.25 + Math.min(2, L.big) * 0.1); fx.stop(0.05 * Math.min(2, L.big)); }
      if (L.big || sk.aoe >= 2) say(L.el === 'cold' ? 'shatter' : 'boom', c);
    }
    if (L.smoke) { for (let i = 0; i < 4; i++) fx.shapeBurst('puff', 'ash', c.clone().add(new THREE.Vector3(Math.random() - 0.5, 0.5 + Math.random() * 0.6, Math.random() - 0.5)), 0.6, 1.5, 1.6 + i * 0.2, { extra: 0.8, delay: i * 0.06, fade: 'inout' }); }
    if (L.boom) { this.spell('fireBlast', { g: c, r: 1.2, s: 1 }); fx.shake(0.18); say('boom', c); }
    if (L.go === 'fall' && !sk.aoe) { fx.blast(c, L.el, 1, 1); fx.shake(0.16); if (L.el === 'holy') this.spell('holyCross', { at: c.clone().add(UP(1)), el: 'holy', s: 1 }); }
    if (sk.pullAll && L.go !== 'vortex') this.spell('pull', { g: c, r: R + 0.6, el: L.el, dur: 0.8 });
  }
  // the next link of a chain, from one body to another
  hop(a, b2, L) {
    const P = palOf(L.el);
    if (L.go === 'rang') { this.fx.shoot(this.at(a), this.at(b2), { el: L.el, kind: 'rang', speed: 18, curve: 0.6, color: 0xd8fff0 }); say('whoosh', this.at(b2)); return; }
    if (!['storm', 'holy', 'light', 'arcane'].includes(L.el)) { this.fx.shoot(this.at(a), this.at(b2), { el: L.el, kind: L.kind || 'orb', speed: 18, size: 0.26 }); return; }
    this.spell('fork', { from: this.at(a), to: this.at(b2), el: L.el, s: 0.9 }); say('zap', this.at(b2));
  }

  // ---- on whoever it reaches ----
  // A blow landing: what it looks like and how hard the screen takes it (Battle.hurt puts up the number).
  hit(u, t, sk, L, d, h = 0) {
    const fx = this.fx, p = this.at(t), frac = Math.min(1, d.n / Math.max(1, t.maxhp));
    if (L.go === 'melee' || L.go === 'thrust' || L.go === 'self' || (sk.kind === 'phys' && sk.r[1] <= 1)) {
      fx.strike(p, { el: L.el, s: 1 + L.big * 0.4, crit: d.crit, weight: L.w ?? 1, turn: L.slashes ? 0.55 + (h % 3) * 0.12 : undefined });
      if ((L.w ?? 1) >= 2 && !L.slam) this.spell('impact', { at: p, g: this.feet(t), el: L.el === 'phys' ? 'earth' : L.el, weight: 2, s: 0.8 });
      if (L.wide) this.spell('swing', { at: this.at(u, 0.55), el: L.el, weight: 2, s: 1.6 });
      // a run of cuts lean the same way, so two of them never cross
      if (L.slashes) fx.slash(p, palOf(L.el).core, 2.3, 0.55 + (h % 3) * 0.12, 0.2);
      if (L.slam) { if (L.fx === 'fireBlast') this.spell('fireBlast', { g: this.feet(t), r: 1.3, s: 1 }); else this.spell('slam', { g: this.feet(t), el: L.el === 'phys' ? 'earth' : L.el, r: 1.2, s: 1 }); say('thud', p); }
      if (L.shatter) { this.spell('shatter', { at: p, g: this.feet(t), el: 'cold', s: 1 }); fx.spray(p, 8, { speed: 5, life: 0.9, size: 0.26, size1: 0.06, color: 0xf2fcff, color1: 0x8ad8ff, g: 8, cell: CELL.shard, spin: 8 }); say('shatter', p); }
      if (L.post === 'pillar') fx.shapeBurst('column', L.el, this.feet(t), 3, 4.4, 0.6, { w: 0.5, fade: 'inout' });
    } else if (L.go === 'arrow' || L.go === 'arrows' || L.go === 'bullet' || L.go === 'rang' || L.go === 'rain' || L.go === 'spread' || (L.go === 'pierce' && L.kind === 'arrow')) {
      fx.strike(p, { el: L.el === 'wind' ? 'phys' : L.el, s: 0.8, cut: false, crit: d.crit });
    } else if (L.kind === 'net') {
      // a net lands as rope does: a thump and a puff of dust off the one caught in it (the root's tendrils follow), no flash
      fx.dust(this.feet(t), 12, 1, 0xb8a47a); fx.dust(p, 6, 0.7, 0xb8a47a); say('thud', p);
    } else {
      fx.burst(L.el, p, Math.min(1.4, (sk.aoe ? 0.6 : 0.9) + L.big * 0.2 + (d.crit ? 0.3 : 0)) * (L.el === 'storm' || L.el === 'holy' ? 0.75 : 1));
    }
    if (L.el === 'blood' || (sk.kind === 'phys' && t.side !== 'party' && !t.undead && Math.random() < 0.6)) fx.burst('blood', p, 0.5);
    if (sk.execute && (d.kill || t.hp <= 0 || frac > 0.5)) this.spell('execute', { at: p, g: this.feet(t), el: L.el === 'phys' ? 'blood' : L.el, s: 1 });
    if (sk.drain && u !== t) this.spell('siphon', { from: p, to: this.at(u), el: L.el === 'phys' ? 'blood' : L.el, dur: 0.7 });
    if (sk.echo && !sk.aoe) this.b.later(() => this.spell('echo', { at: p, el: L.el, s: 0.8 }), 220);
    // a mark the party lays is its own colour and shape (a blue-violet cross-hair), never the dead's orange warning
    if (sk.mark) this.spell('curse', u.side === 'party' ? { g: this.feet(t), r: 0.8, el: 'arcane', sigil: 'star4', h: this.height(t), dur: 1.2 } : { g: this.feet(t), r: 0.8, el: 'hostile', sigil: 'eye', h: this.height(t), dur: 1.2 });
    fx.shake(0.04 + frac * 0.3 + (d.crit ? 0.12 : 0) + Math.min(2, L.big) * 0.05);
    const melee = L.go === 'melee' || L.go === 'thrust';
    if (d.crit) fx.stop(0.1); else if (frac > 0.35) fx.stop(0.06); else if (melee && (L.w ?? 1) >= 2) fx.stop(0.05); else if (melee && L.w === 1 && h === 0) fx.stop(0.025);
    if (d.crit) fx.flash('#ffe2a0', 0.18);
  }
  // a status's slow harm, as it comes due: a little of its colour
  dot(t) { const s = t.st.find((s) => STATUS[s.id]?.dot); const el = s?.id === 'burn' ? 'fire' : s?.id === 'bleed' ? 'blood' : 'poison'; this.fx.burst(el, this.at(t), 0.35); this.fx.shapeBurst('glyph', el, this.at(t, 1.1), 0.18, 0.26, 0.6, { sign: el === 'fire' ? 'spark' : 'drop', fade: 'inout', vel: { x: 0, y: el === 'fire' ? 0.6 : -0.8, z: 0 } }); }
  heal(t, n, L) {
    const fx = this.fx, P = palOf(L?.el === 'holy' ? 'holy' : 'light'), f = this.feet(t);
    fx.swirl(f, P.mid, 12, 0.5, 2, CELL.glint, 0.16, 1);
    this.spell('healColumn', { g: f, h: this.height(t), el: L?.el === 'holy' ? 'holy' : 'light', s: 1 });
    fx.spray(this.at(t, 0.3), 10, { speed: 0.6, life: 1.2, size: 0.12, size1: 0.02, color: P.core, g: -1.4, cell: CELL.glow, up: 1 });
    fx.light(f, P.mid, 2.4, 0.6);
    if (n > 0) this.num(t, n, 'heal');
  }
  mana(t, n) { this.fx.swirl(this.feet(t), 0x7ab8ff, 14, 0.45, 1.8, CELL.glint, 0.14, 0.9); this.num(t, n, 'mana'); }
  // a status taking hold (or failing to)
  status(t, id, took = true) {
    const S = STATUS[id], fx = this.fx, c = new THREE.Color(S?.color || '#ffffff').getHex();
    if (!took) { this.word(t, 'Resisted', 'resist'); return; }
    const sg = ST_SIGN[id];
    if (sg) fx.shapeBurst('glyph', sg[0], this.at(t, 1.12), 0.2, 0.34, 0.9, { sign: sg[1], fade: 'inout', vel: { x: 0, y: S?.bad ? -0.25 : 0.5, z: 0 } });
    if (id === 'freeze' || id === 'rime') { const h = this.spell('frostCrust', { g: this.feet(t), r: 0.8 }); if (h) this.b.later(() => h.end(0.6), 900); }
    else if (id === 'shock') this.spell('fork', { from: this.at(t, 1.6), to: this.feet(t), el: 'storm', s: 0.6 });
    else if (id === 'shield' || id === 'ward') { const h = this.held.get(this.key(t, id)); h?.hit?.(); }
    else if (id === 'stealth') for (let i = 0; i < 4; i++) fx.shapeBurst('puff', 'ash', this.at(t, 0.3 + i * 0.2), 0.5, 1.1, 0.9, { extra: 0.7, fade: 'inout', delay: i * 0.05 });
    if (S?.bad) { fx.spray(this.at(t, 1.05), 12, { speed: 1.2, life: 0.8, size: 0.16, size1: 0.03, color: c, g: 2.5, cell: CELL.glow }); fx.ring(this.feet(t), c, 0.6, 0.15, 0.5, 0.8); }
    else { fx.swirl(this.feet(t), c, 16, 0.5, 2.2, CELL.glint, 0.14, 0.9); fx.ring(this.feet(t), c, 0.15, 0.9, 0.5, 0.8); }
    this.word(t, S?.name || id, S?.bad ? 'bad' : 'good', S?.color);
  }
  key(u, id) { return (u.id ?? u.name) + ':' + id; }
  // someone going down
  death(u) {
    const fx = this.fx, p = this.at(u, 0.5), f = this.feet(u), H = this.height(u), foe = u.side === 'foe';
    this.drop(u);
    fx.shape('flare', foe ? 'bone' : 'holy', p, 1.6, { alpha: 0.9 });
    fx.shapeBurst('flare', foe ? 'bone' : 'holy', p, 1.8, 0.6, 0.3);
    if (foe) {
      // the dead come apart: ash off the body from the feet up, what held it going up out of it
      this.spell('dissolve', { at: p, g: f, h: H, el: 'bone', big: !!(u.zdef?.boss || u.lord) });
      if (!u.summon) this.spell('soulWisps', { at: p, n: u.zdef?.boss || u.lord ? 6 : 2, el: 'poison', h: H });
      if (u.zdef?.boss || u.lord) { fx.shapeBurst('shock', 'bone', f, 0.3, 3.2, 0.8); fx.hitstop('kill'); }
    } else {
      fx.spray(p, 10, { speed: 1, life: 1.6, size: 0.5, size1: 1.4, color: 0x2a1010, alpha: 0.6, g: -0.6, cell: CELL.smoke, spin: 1, dark: true, up: 0.8 });
      if (!u.summon) { this.spell('soulWisps', { at: p, n: 3, el: 'light', h: H }); this.spell('feathers', { at: p, n: 5, el: 'holy', r: 0.6 }); }
      fx.shapeBurst('ring', 'blood', f, 0.2, 1.4, 0.6);
    }
    fx.dust(f, 10, 1);
    fx.shake(0.14);
    if (!u.summon) this.word(u, foe ? 'Down' : 'Fallen', 'down');
  }
  // whatever was kept going on someone, let go
  drop(u) { const k = (u.id ?? u.name) + ':'; for (const [key, h] of this.held) if (key.startsWith(k)) { this.safe(() => h.end?.(0.3)); this.held.delete(key); } }
  revive(t) {
    const fx = this.fx, f = this.feet(t);
    this.spell('godRays', { g: f, r: 0.8, n: 5, el: 'holy', dur: 1.5 }); this.spell('healColumn', { g: f, h: this.height(t), el: 'holy', s: 1.4 }); this.spell('feathers', { at: this.at(t, 0.8), n: 8, el: 'holy', r: 0.8 }); fx.shapeBurst('rune', 'holy', f, 0.4, 1.5, 1.3, { holy: true, fade: 'inout' });
    fx.swirl(f, 0xfffbe8, 30, 0.6, 2.6, CELL.glint, 0.18, 1.2); fx.flash('#ffe48a', 0.2);
  }
  // all that ailed them, lifted off
  cleanse(t) {
    const fx = this.fx, f = this.feet(t), p = this.at(t, 0.6);
    fx.shapeBurst('flare', 'light', p, 0.6, 1.5, 0.25); fx.shapeBurst('ring', 'light', f, 0.1, 1.3, 0.5); fx.shapeBurst('glyph', 'light', this.at(t, 1.1), 0.2, 0.36, 0.7, { sign: 'spark', fade: 'inout', vel: { x: 0, y: 0.8, z: 0 } });
    fx.spray(p, 18, { speed: 2.2, life: 0.7, size: 0.12, size1: 0.02, color: 0xd8f4ff, g: -1.5, cell: CELL.glint, drag: 1.5 });
    say('chime');
  }
  // a turn brought forward (gold, rising) or put back (violet, sinking)
  tempo(t, up) {
    const fx = this.fx, f = this.feet(t), c = up ? 0xffe27a : 0x9a8aff;
    fx.shapeBurst('rune', up ? 'gold' : 'arcane', f, up ? 0.3 : 1, up ? 1 : 0.3, 0.9, { fade: 'inout', spin: up ? 3 : -3 });
    fx.swirl(f, c, 18, 0.5, up ? 2.6 : 0.6, up ? CELL.glint : CELL.sigil, 0.14, 0.9);
    fx.ring(f, c, up ? 0.1 : 1.1, up ? 1.1 : 0.1, 0.5);
    fx.spray(this.at(t, up ? 0.3 : 1.1), 12, { speed: 0.4, life: 0.8, size: 0.11, size1: 0.02, color: c, g: up ? -5 : 4, cell: CELL.glow });
    this.word(t, up ? 'Quickened' : 'Delayed', up ? 'good' : 'bad', up ? '#ffe27a' : '#b0a4ff');
    say(up ? 'chime' : 'snap', f);
  }
  // one of the bursting dead going off
  burstOpen(u, what) {
    const el = what === 'burn' ? 'fire' : 'poison', f = this.feet(u);
    this.fx.burst(el, this.at(u, 0.4), 1.3);
    if (el === 'fire') this.spell('fireBlast', { g: f, r: 1.6, s: 1 }); else { this.fx.blast(f, el, 1.6, 1); const p = this.spell('poisonPool', { g: f, r: 1.2, el }); if (p) this.b.later(() => p.end(0.8), 1600); }
    this.fx.shake(0.2);
  }
  // a doom coming due: a column and a skull falling on them, or (primed) a fireball where they stand
  doomFall(u, blast) {
    const fx = this.fx, f = this.feet(u), p = this.at(u, 0.5);
    if (blast) { fx.flash('#ffb060', 0.32); this.spell('fireBlast', { g: f, r: 2, s: 1.4 }); this.spell('mushroom', { g: f, s: 1 }); fx.burst('fire', p, 1.5); fx.shake(0.32); fx.stop(0.08); say('boom', f); return; }
    fx.flash('#b48aff', 0.25); fx.shapeBurst('column', 'shadow', f, 7, 7, 0.8, { w: 0.6, fade: 'inout' });
    fx.shapeBurst('glyph', 'shadow', { x: p.x, y: p.y + 2.8, z: p.z }, 0.7, 0.5, 0.36, { sign: 'skull', fade: 'none', vel: { x: 0, y: -7.5, z: 0 } });
    this.b.later(() => this.spell('implode', { g: f, at: p, el: 'shadow', r: 1.3, s: 1 }), 300);
    fx.ring(f, 0xb48aff, 1.6, 0.1, 0.5); fx.burst('shadow', p, 1.2); fx.shake(0.24); fx.stop(0.07); say('fall', f);
  }
  // stepping out of one place and into another
  vanish(u, L) {
    this.spell('rift', { at: this.at(u, 0.5), g: this.feet(u), el: L.el === 'phys' ? 'shadow' : L.el, h: this.height(u) });
    say('whoosh', this.at(u, 0.5));
  }
  appear(u, L) {
    const fx = this.fx, P = palOf(L.el), f = this.feet(u), p = this.at(u, 0.5);
    this.spell('rift', { at: p, g: f, el: L.el === 'phys' ? 'shadow' : L.el, h: this.height(u), arrive: true });
    fx.gather(p, P.core, 12, 1.2, 0.2, CELL.glint, 0.14); fx.light(f, P.mid, 3, 0.4);
  }
  // a new summon arriving: its circle, then a puff and a column of its colour
  summonCircle(x, z, L) {
    const fx = this.fx, g = this.ground(x, z), P = palOf(L.el);
    const gate = this.spell('summonGate', { g, el: L.el, r: 0.9, dur: 0.5 });
    const arrive = () => { this.spell('arrival', { g, el: L.el, r: 0.9, h: 1.5 }); fx.light(g, P.mid, 3, 0.6); };
    if (gate?.then) gate.then(arrive); else arrive();
  }
  // a rune left on the ground, waiting for a foot (kept until it goes off)
  trapMark(x, z, color) {
    const fx = this.fx, g = this.ground(x, z), el = schoolOf(color);
    const rune = fx.shapeBurst('rune', el, g.clone().add(UP(0.03)), 0.3, 0.62, 0.5, { hold: true, spin: 0.8, alpha: 0.75 });
    fx.shapeBurst('ring', el, g, 0.1, 0.9, 0.5);
    this.marks.set(x + ',' + z, { end: () => rune.end(0.2), dur: 0 });
  }
  // the rune going: sprung (a blast), or quietly taken up when a newer one is set
  trapGone(x, z, el = 'arcane', quiet = false) {
    const e = this.marks.get(x + ',' + z); if (!e) return;
    const end = e.end; e.end = null; e.dur = 0; end?.(); this.marks.delete(x + ',' + z);
    const g = this.ground(x, z);
    if (quiet) { this.fx.ring(g, 0xd8d0c0, 0.9, 0.1, 0.3, 0.6); return; }
    if (el === 'fire') this.spell('fireBlast', { g, r: 1.1, s: 0.9 }); else if (el === 'cold') this.spell('frostNova', { g, r: 1.1, s: 0.9 }); else if (el === 'phys' || el === 'earth') this.spell('spikes', { g, r: 0.6, n: 5, el: 'earth', s: 0.8, mesh: 'shard' }); else this.fx.blast(g, el, 1, 1);
    this.fx.burst(el, g.clone().add(new THREE.Vector3(0, 0.5, 0)), 0.9); this.fx.shake(0.15); this.fx.flash('#ffe2a0', 0.12);
    if (el === 'phys') this.fx.spray(g.clone().add(new THREE.Vector3(0, 0.2, 0)), 12, { speed: 4, life: 0.6, size: 0.2, size1: 0.05, color: 0xd8d0c0, g: 9, cell: CELL.shard, spin: 6, up: 0.9 });
    say(el === 'fire' ? 'boom' : 'snap', g);
  }
  // shoved across the ground: a line of dust behind them
  shove(u) { this.fx.dust(this.feet(u), 3, 0.7); }
  // ... and into something that doesn't give
  thump(u, other) {
    const p = this.at(u, 0.4);
    this.fx.strike(p, { el: 'earth', s: 0.9, cut: false, weight: 2 }); this.spell('impact', { at: p, g: this.feet(u), el: 'earth', weight: 2, s: 0.8 });
    if (other) this.fx.strike(this.at(other, 0.4), { el: 'earth', s: 0.6, cut: false });
    this.fx.shake(0.22); this.fx.stop(0.05); say('thud', p);
  }
  // a hop or a dash: a smear of their colour where they were
  streak(u) { const p = this.at(u, 0.5), c = new THREE.Color(u.color || '#ffe2a0').getHex(); this.fx.glow({ x: p.x, y: p.y, z: p.z, life: 0.35, size: 0.7, size1: 0.3, color: c, alpha: 0.45, cell: CELL.glow }); }
  step(u) { this.fx.dust(this.feet(u), 2, 0.5); }
  land2(u, L = null) {
    const f = this.feet(u);
    this.fx.dust(f, 10, 1.1); this.fx.ring(f, 0xd8c8a8, 0.1, 0.9, 0.35, 0.6); this.fx.shake(0.08);
    if (L?.big) { this.spell('slam', { g: f, el: L.el === 'phys' ? 'earth' : L.el, r: 1.5, s: 1.1 }); this.fx.shake(0.24); say('thud', f); }
  }
  // whose turn it is: a ring of their colour at their feet
  turn(u) {
    const f = this.feet(u), c = new THREE.Color(u.color || '#ffe2a0').getHex();
    this.fx.ring(f, c, 0.1, 0.8, 0.45, 0.9); this.fx.swirl(f, c, 10, 0.45, 1.6, CELL.glint, 0.1, 0.7);
  }
  levelUp(u) {
    const f = this.feet(u);
    this.spell('godRays', { g: f, r: 0.7, n: 4, el: 'gold', dur: 1.4 }); this.fx.shapeBurst('rune', 'gold', f, 0.3, 1.3, 1.4, { holy: true, fade: 'inout', spin: 1 }); this.fx.swirl(f, 0xfffbe8, 40, 0.6, 3, CELL.star, 0.18, 1.4); this.fx.ring(f, 0xffe48a, 0.2, 1.8, 0.8);
    this.word(u, 'Level up', 'lvl');
  }
  cheer(u) { this.fx.spray(this.at(u, 1.1), 10, { speed: 1.4, life: 1.4, size: 0.12, size1: 0.03, color: 0xffe48a, g: -0.6, cell: CELL.glint, flicker: 0.6, up: 0.8 }); }

  // ---- the numbers ----
  // n: how much; kind: dmg | crit | heal | mana | dot; side: back | side | wall (a word above it)
  num(u, n, kind = 'dmg', side = '', h = 0) {
    const sign = kind === 'heal' || kind === 'mana' ? '+' : '', s = sign + Math.round(n);
    const digits = [...s].map((c, i) => `<i data-c="${c}" style="--i:${i}">${c}</i>`).join('');
    const tag = kind === 'crit' ? '<em>Critical!</em>' : side === 'back' ? '<em class="back">From behind</em>' : side === 'side' ? '<em class="sd">Flank</em>' : side === 'wall' ? '<em class="sd">Slammed</em>' : kind === 'mana' ? '<em class="mn">Mana</em>' : '';
    this.addFloat(u, `${tag}<span class="dg">${digits}</span>`, 'dn ' + kind, kind === 'crit' ? 1.7 : 1.35, h);
  }
  // A word over someone. Words queue per unit and come out a quarter of a second apart, at most two in the air over
  // anyone at once; more than three waiting fold into the third ("Burning +2"), so a skill that lays four statuses
  // reads as words in turn and not as one block. (A level-up or a fall goes to the front.)
  word(u, text, cls = '', color) {
    const q = (this.wq ||= new Map()), list = q.get(u) || [];
    text = String(text);
    if (text.length > 18) text = text.slice(0, 17).trimEnd() + '…';
    const w = { text, cls, color, more: 0 };
    // one blessing on the whole line is not six words in a row: the same word in the same beat shows twice at most
    // (the pips under the bars say who has it)
    if (cls !== 'down' && cls !== 'lvl') {
      const seen = (this.wseen ||= new Map()), r = seen.get(text);
      if (r && this.t - r.t < 0.4) { if (r.n >= 2) return; r.n++; } else seen.set(text, { t: this.t, n: 1 });
    }
    if (cls === 'down' || cls === 'lvl') list.unshift(w);
    else if (list.length >= 3) list[2].more++;
    else list.push(w);
    q.set(u, list);
    this.flushWords();
  }
  flushWords() {
    for (const [u, list] of this.wq || []) {
      if (!list.length) { this.wq.delete(u); continue; }
      const air = this.floats.filter((f) => f.u === u && f.word && this.t - f.born < 0.8).length;
      if (air >= 2 || this.t - (u.wordT ?? -9) < 0.24) continue;
      const w = list.shift(); u.wordT = this.t;
      const e = this.addFloat(u, `<span class="wd">${esc(w.text)}${w.more ? `<small> +${w.more}</small>` : ''}</span>`, 'dw ' + w.cls, 1.3, 0, true);
      if (w.color) e.style.setProperty('--wc', w.color);
    }
  }
  // Several hits from one skill: the sum of them, once they're done.
  total(u, n, hits) { if (hits > 1 && n > 0) this.addFloat(u, `<em>${hits} hits</em><span class="dg">${[...String(n)].map((c, i) => `<i data-c="${c}" style="--i:${i}">${c}</i>`).join('')}</span>`, 'dn total', 1.8); }
  addFloat(u, html, cls, life, h = 0, word = false) {
    const e = el('div', 'float2 ' + cls, html);
    // whatever else is already in the air over them, this goes above it (a word: beside it, left and right in turn)
    const busy = this.floats.filter((f) => f.u === u && f.word === word && this.t - f.born < 0.45).length;
    const f = word ? { e, u, born: this.t, life, word, dy: 30 + Math.min(busy, 2) * 16, dx: busy % 2 ? 30 : busy ? -30 : 0 }
      : { e, u, born: this.t, life, dy: Math.min(busy, 3) * 38 + (h ? 8 : 0), dx: h ? (h % 2 ? 22 : -22) : 0 };
    this.floats.push(f); this.b.floats.append(e); this.place(f);
    return e;
  }
  place(f, placed) {
    const m = f.u.model.position, p = this.r.project(m.x, m.y + this.height(f.u) + 0.25, m.z);
    // never up into the turn strip and the intent line: whatever rises stops under them (it rises 46px as it goes)
    const top = this.hudTop() + (f.word ? 74 : 110);
    let x = p.x + f.dx, y = Math.max(top, p.y - f.dy);
    // words over two who stand close, out at the same moment, don't print over each other: the later steps up a line
    // (or aside, when the strip is in the way)
    if (f.word && placed) {
      if (!f.w || this.t - f.born < 0.6) f.w = f.e.firstElementChild?.offsetWidth || f.w || 90;   // (measured while the face may still be loading)
      for (let i = 0; i < 5; i++) {
        const q = placed.find((o) => Math.abs(o.born - f.born) < 0.5 && Math.abs(o.x - x) < (o.w + f.w) / 2 + 10 && Math.abs(o.y - y) < 22);
        if (!q) break;
        if (q.y - 24 >= top) y = q.y - 24; else x = q.x + (x >= q.x ? 1 : -1) * ((q.w + f.w) / 2 + 12);
      }
      placed.push({ x, y, w: f.w, born: f.born });
    }
    f.e.style.transform = `translate(${x}px, ${y}px)`;
  }
  // the lowest edge of what sits along the top of the fight's screen (looked up twice a second)
  hudTop() {
    if (this.t - (this.hudT ?? -9) < 0.5) return this.hudY;
    this.hudT = this.t;
    let y = 0;
    for (const e of this.b.hud.querySelectorAll(':scope > .bt-order, :scope > .bt-intent')) { const r = e.getBoundingClientRect(); if (r.height && r.bottom < innerHeight / 2) y = Math.max(y, r.bottom); }
    return (this.hudY = y);
  }

  // ---- every frame ----
  tick(dt) {
    this.t += dt;
    if (this.wq?.size) this.flushWords();
    const placed = [];
    for (const f of this.floats) { if (this.t - f.born > f.life) f.e.remove(); else this.place(f, placed); }
    this.floats = this.floats.filter((f) => this.t - f.born <= f.life);
    const ring = this.r.turnRing;
    if (ring?.visible) { const k = 1 + 0.1 * Math.sin(this.t * 5); ring.scale.set(k, 1, k); ring.material.opacity = 0.65 + 0.3 * Math.sin(this.t * 5); }
    for (const u of this.b.units) if (u.alive && u.st.length) this.aura(u, dt);
    this.safe(() => this.keep(dt));
  }
  // Keeps what lasts in step with the fight: a loop for each status that wants one, the warning under a lord's
  // wind-up, what burns on a hazard, what a zone is made of, what a wall wears. Each is ended when its cause is gone.
  keep(dt) {
    const b = this.b, fx = this.fx, want = new Set(), held = this.held;
    const hold = (key, make) => { want.add(key); if (!held.has(key)) { const h = this.safe(make); held.set(key, h || { end() {} }); } return held.get(key); };
    // neighbours under a shield or a ward share one dome round them all, not one each
    const domed = new Set(), warded = b.units.filter((u) => u.alive && u.model && u.st.some((q) => q.id === 'shield' || q.id === 'ward'));
    for (const u of warded) {
      if (domed.has(u)) continue;
      const group = [u];
      for (let i = 0; i < group.length; i++) for (const o of warded) if (!group.includes(o) && o.side === u.side && manhattan(o.x, o.z, group[i].x, group[i].z) === 1) group.push(o);
      if (group.length < 2) continue;
      for (const o of group) domed.add(o);
      const ids = group.map((o) => o.id).sort().join('+'), gold = group.some((o) => o.st.some((q) => q.id === 'shield'));
      const h = hold('dome:' + ids, () => {
        const obj = new THREE.Object3D(), d = SPELLS.dome(fx, { target: obj, h: 1.6, el: gold ? 'gold' : 'arcane', r: 0.5 + Math.max(...group.map((o) => Math.hypot(o.x - group.reduce((a, q) => a + q.x, 0) / group.length, o.z - group.reduce((a, q) => a + q.z, 0) / group.length))) });
        return { obj, end: (f) => d.end(f), hit: d.hit };
      });
      if (h.obj) { let x = 0, y = 0, z = 0; for (const o of group) { x += o.model.position.x; y += o.model.position.y; z += o.model.position.z; } h.obj.position.set(x / group.length, y / group.length, z / group.length); }
    }
    for (const u of b.units) {
      if (!u.alive || !u.model) continue;
      const H = this.height(u), m = u.model;
      for (const s of u.st) {
        const key = this.key(u, s.id);
        switch (s.id) {
          case 'burn': hold(key, () => SPELLS.burning(fx, { target: m, h: H, el: 'fire' })); break;
          case 'wyrm': hold(key, () => SPELLS.burning(fx, { target: m, h: H * 0.7, el: 'fire' })); break;
          case 'shock': hold(key, () => SPELLS.shocked(fx, { target: m, h: H, el: 'storm' })); break;
          case 'root': hold(key, () => SPELLS.tendrils(fx, { target: m, g: this.feet(u), h: H, el: 'shadow', n: 4 })); break;
          case 'shield': if (!domed.has(u)) hold(key, () => SPELLS.dome(fx, { target: m, h: H, el: 'gold', s: 1 })); break;
          case 'ward': if (!domed.has(u)) hold(key, () => SPELLS.dome(fx, { target: m, h: H, el: 'arcane', s: 0.95 })); break;
          case 'stasis': hold(key, () => SPELLS.stasis(fx, { target: m, g: this.feet(u), h: H, el: 'gold' })); break;
          default:
        }
      }
      // one the party could set off a combo on: a ring at its feet in the combo's school, turning (Battle.drawPips)
      if (m.userData.primed) { const pe = m.userData.primedEl || 'gold'; hold(this.key(u, 'primed') + pe, () => { const g = this.feet(u); return fx.shapeBurst('ring', pe, g.clone().add(UP(0.04)), 0.5, 0.62, 0.5, { hold: true, spin: 0.8, alpha: 0.85, follow: m, dy: 0.04 }); }); }
      // a blow held for its turn (a charge): a light growing on whoever holds it
      if (u.held?.sk) hold(this.key(u, 'held') + u.held.sk.id, () => SPELLS.gathering(fx, { target: m, h: H, el: this.look(u, u.held.sk).el || 'fire' }));
      // a lord warded by its court (encounter.js: the shield way): a dome that holds while any of them stands
      if (u.bulwark) hold(this.key(u, 'bulwark'), () => SPELLS.dome(fx, { target: m, h: H, el: 'arcane', s: 1.15, bulwark: true }));
      // a lord drawing breath: the ground it will land on, filling as the blow comes
      if (u.wind?.tiles?.length) {
        const w = u.wind, key = this.key(u, 'wind') + w.x + ',' + w.z;
        const h = hold(key, () => { const span = Math.max(1, ...w.tiles.map((t) => Math.max(Math.abs(t.x - w.x), Math.abs(t.z - w.z)))) * 2 + 1; const hd = SPELLS.windup(fx, { g: this.ground(w.x, w.z), tiles: w.tiles.map((t) => ({ dx: t.x - w.x, dz: t.z - w.z })), r: span / 2, hostile: u.side === 'foe', el: u.zdef?.el || 'fire' }); hd.t0 = this.t; return hd; });
        h.set?.(Math.min(1, 0.25 + (this.t - (h.t0 ?? this.t)) * 0.12));
      }
    }
    for (const h of b.hazards || []) hold('haz:' + h.x + ',' + h.z + ',' + h.st, () => SPELLS.zone(fx, { g: this.ground(h.x, h.z), r: 0.55, el: HAZ_EL[h.st] || 'shadow' }));
    for (const z of b.zones || []) {
      if (!z.tiles?.length) continue;
      let cx = 0, cz = 0; for (const t of z.tiles) { cx += t.x; cz += t.z; } cx /= z.tiles.length; cz /= z.tiles.length;
      const r = Math.max(0.55, ...z.tiles.map((t) => Math.hypot(t.x - cx, t.z - cz) + 0.5)), el = z.el || (z.heal ? 'light' : 'shadow');
      hold('zone:' + z.owner + ':' + z.id, () => (z.heal ? this.zoneOfGrace(this.ground(cx, cz), r, el) : SPELLS.zone(fx, { g: this.ground(cx, cz), r, el })));
    }
    // a wall wears what it is: flames over the fire, a glint in the ice, the arch's light, the jelly's bubbles
    for (const w of b.walls || []) {
      const g = this.ground(w.x, w.z), k = w.mesh ? w.mesh.scale.y : 1, kind = w.kind || 'earth', sd = w.x * 3.1 + w.z * 1.7;
      if (kind === 'fire') { fx.shape('flame', 'fire', g.clone().add(UP(0.55 * k)), 1.1 * k, { w: 0.46, seed: sd }); fx.every(w, 'em', 3, dt, () => fx.glow({ x: w.x + (Math.random() - 0.5) * 0.6, y: g.y + 0.3, z: w.z + (Math.random() - 0.5) * 0.6, vy: 1.6, life: 0.8, size: 0.08, size1: 0.02, color: 0xffc070, cell: CELL.glint })); }
      else if (kind === 'ice') fx.every(w, 'gl', 1.5, dt, () => fx.glow({ x: w.x + (Math.random() - 0.5) * 0.5, y: g.y + 0.3 + Math.random() * 1.1 * k, z: w.z + (Math.random() - 0.5) * 0.5, life: 0.5, size: 0.14, size1: 0.02, color: 0xe8f8ff, cell: CELL.glint, spin: 3 }));
      else if (kind === 'threshold') { fx.shape('halo', 'holy', g.clone().add(UP(1.1 * k)), 0.9, { alpha: 0.3 + 0.1 * Math.sin(this.t * 2 + w.x) }); fx.every(w, 'mo', 2, dt, () => fx.glow({ x: w.x + (Math.random() - 0.5) * 0.5, y: g.y + 0.2, z: w.z + (Math.random() - 0.5) * 0.5, vy: 0.7, life: 1.2, size: 0.07, color: 0xfff0b0, cell: CELL.glint })); }
      else if (kind === 'jelly') fx.every(w, 'bb', 1.6, dt, () => fx.glow({ x: w.x + (Math.random() - 0.5) * 0.4, y: g.y + 0.2, z: w.z + (Math.random() - 0.5) * 0.4, vy: 0.5, life: 1.4, size: 0.07, size1: 0.1, color: 0xc8f4ff, cell: CELL.bubble, fade: 0.3 }));
    }
    // end what no longer has a cause (not every frame: nothing here is in a hurry)
    for (const [key, h] of held) if (!want.has(key)) { this.safe(() => h.end?.(key.includes(':wind') ? 0.15 : 0.4)); held.delete(key); }
  }
  // ground that mends: a slow rune, motes rising off it
  zoneOfGrace(g, r, el) {
    const fx = this.fx, rune = fx.shapeBurst('rune', el, g.clone().add(UP(0.03)), r * 0.5, r, 0.6, { hold: true, holy: true, spin: 0.25, alpha: 0.7 });
    const lp = fx.loop((dt, h) => fx.every(h, 'm', 5 * r, dt, () => fx.glow({ x: g.x + (Math.random() - 0.5) * r * 1.6, y: g.y + 0.1, z: g.z + (Math.random() - 0.5) * r * 1.6, vy: 0.9, life: 1.1, size: 0.11, size1: 0.02, color: palOf(el).core, cell: CELL.glint })));
    return { end: (f = 0.4) => { rune.end(f); lp.end(f); } };
  }
  // the look of whatever they are under, a few particles a second each
  // (twice the size they were drawn at, and a soft glow of the status's colour about them now and then: at the game's
  // camera the old ones were a pixel or two)
  aura(u, dt) {
    this.fx.pscale = 1.9;
    try { this.aura1(u, dt); } finally { this.fx.pscale = 1; }
    const acc = (u.fxAcc ||= {}), p = u.model.position, H = this.height(u), worst = u.st.find((q) => STATUS[q.id]?.bad) || u.st[0];
    acc.halo = (acc.halo || 0) + dt * 1.6;
    if (worst && acc.halo >= 1) { acc.halo = 0; this.fx.glow({ x: p.x, y: p.y + H * 0.55, z: p.z, life: 0.9, size: 0.55, size1: 0.8, color: new THREE.Color(STATUS[worst.id]?.color || '#ffffff').getHex(), cell: CELL.glow, fade: 0.5, alpha: 0.35 }); }
  }
  aura1(u, dt) {
    const T = this.t, top = this.at(u, 1.12), mid = this.at(u, 0.55), ft = this.feet(u);
    const fx = this.fx, acc = (u.fxAcc ||= {}), p = u.model.position, H = this.height(u);
    const every = (id, rate, fn) => { acc[id] = (acc[id] || 0) + dt * rate; while (acc[id] >= 1) { acc[id]--; fn(); } };
    const rr = (s) => (Math.random() - 0.5) * s;
    for (const s of u.st) {
      switch (s.id) {
        case 'burn': every('burn', 5, () => fx.glow({ x: p.x + rr(0.5), y: p.y + Math.random() * H * 0.8, z: p.z + rr(0.5), vy: 1.2, life: 0.5, size: 0.24, size1: 0.04, color: 0xfff1c0, color1: 0xd8341a, cell: CELL.flame, spin: 2 })); break;
        case 'poison': every('poison', 6, () => fx.glow({ x: p.x + rr(0.5), y: p.y + Math.random() * H * 0.7, z: p.z + rr(0.5), vy: 0.6, life: 0.9, size: 0.14, color: 0xa8d84a, cell: CELL.bubble })); break;
        case 'bleed': every('bleed', 5, () => fx.smoke({ x: p.x + rr(0.3), y: p.y + H * (0.4 + Math.random() * 0.4), z: p.z + rr(0.3), g: 5, life: 0.5, size: 0.1, color: 0xa01020, alpha: 0.9, cell: CELL.drop })); break;
        case 'stun': every('stun', 7, () => fx.glow({ x: p.x, y: p.y + H + 0.15, z: p.z, orbit: { x: p.x, z: p.z, r: 0.32, w: 5 }, life: 0.6, size: 0.16, color: 0xffe2a0, cell: CELL.star, spin: 4, fade: 0.2 })); break;
        case 'slow': every('slow', 5, () => fx.smoke({ x: p.x + rr(0.6), y: p.y + 0.1, z: p.z + rr(0.6), vy: 0.15, life: 1, size: 0.3, size1: 0.6, color: 0x8ad8ff, alpha: 0.35, cell: CELL.smoke })); break;
        case 'root': every('root', 4, () => fx.glow({ x: p.x, y: p.y + 0.08, z: p.z, orbit: { x: p.x, z: p.z, r: 0.45, w: 1.5 }, life: 0.9, size: 0.16, color: 0xa070ff, cell: CELL.sigil, fade: 0.3 })); break;
        case 'weaken': every('weaken', 4, () => fx.smoke({ x: p.x + rr(0.5), y: p.y + H * 0.9, z: p.z + rr(0.5), vy: -0.5, life: 0.9, size: 0.14, color: 0x8a8070, alpha: 0.6, cell: CELL.glow })); break;
        case 'curse': every('curse', 3, () => fx.glow({ x: p.x + rr(0.4), y: p.y + H * 0.9, z: p.z + rr(0.4), vy: 0.5, life: 1, size: 0.22, color: 0xb45cff, cell: CELL.skull, fade: 0.3 })); break;
        case 'haste': every('haste', 8, () => fx.glow({ x: p.x + rr(0.6), y: p.y + 0.1, z: p.z + rr(0.6), vy: 2.4, life: 0.4, size: 0.1, size1: 0.02, color: 0xffd860, cell: CELL.glow })); break;
        case 'guard': every('guard', 5, () => fx.glow({ x: p.x + rr(0.7), y: p.y + Math.random() * H, z: p.z + rr(0.7), life: 0.5, size: 0.14, color: 0xd0d9e6, cell: CELL.glint, flicker: 0.6 })); break;
        case 'might': every('might', 7, () => fx.glow({ x: p.x + rr(0.5), y: p.y + 0.1, z: p.z + rr(0.5), vy: 1.6, life: 0.6, size: 0.16, size1: 0.03, color: 0xff6a5a, cell: CELL.flame })); break;
        case 'regen': every('regen', 5, () => fx.glow({ x: p.x + rr(0.6), y: p.y + 0.1, z: p.z + rr(0.6), vy: 1.1, life: 0.8, size: 0.12, color: 0x6fe67a, cell: CELL.glint })); break;
        case 'doom': every('doom', 2.5, () => fx.glow({ x: p.x, y: p.y + H + 0.45, z: p.z, life: 0.45, size: 0.42, color: 0xd8b8ff, cell: CELL.skull, fade: 0.25 })); break;
        case 'counter': every('counter', 3, () => fx.glow({ x: p.x + rr(0.5), y: p.y + H * 0.6, z: p.z + rr(0.5), life: 0.4, size: 0.18, color: 0xffb040, cell: CELL.glint })); break;
        case 'taunt': every('taunt', 1.4, () => fx.ring(this.feet(u), 0xff4a3a, 0.2, 0.75, 0.6, 0.7)); break;
        case 'ward': every('ward', 6, () => fx.glow({ x: p.x, y: p.y + H * 0.55, z: p.z, orbit: { x: p.x, z: p.z, r: 0.55, w: 2.4 }, vy: rr(0.6), life: 0.8, size: 0.12, color: 0x9ad8ff, cell: CELL.glint, fade: 0.2 })); break;
        case 'wyrm': every('wyrm', 10, () => fx.glow({ x: p.x + rr(0.7), y: p.y + Math.random() * H, z: p.z + rr(0.7), vy: 1, life: 0.6, size: 0.2, size1: 0.04, color: 0xffb060, color1: 0xd8341a, cell: CELL.flame })); break;
        case 'rime': fx.shape('frost', 'cold', ft, 0.55, { age: 0.8, seed: u.x + u.z * 3, alpha: 0.6 }); break;
        case 'freeze': fx.shape('frost', 'cold', ft, 0.9, { age: 0.9, seed: u.x + u.z * 3 }); fx.shape('halo', 'cold', mid, H * 0.75, { alpha: 0.5 + 0.08 * Math.sin(T * 3) }); every('freeze', 3, () => fx.glow({ x: p.x + rr(0.6), y: p.y + Math.random() * H, z: p.z + rr(0.6), life: 0.5, size: 0.12, color: 0xdff6ff, cell: CELL.glint, flicker: 0.6 })); break;
        case 'fear': fx.shape('glyph', 'shadow', top.add(UP(0.22 + 0.04 * Math.sin(T * 9))), 0.2, { sign: 'eye', alpha: 0.7 + 0.3 * Math.sin(T * 13) }); every('fear', 5, () => fx.smoke({ x: p.x + rr(0.5), y: p.y + H * 0.8, z: p.z + rr(0.5), vy: 0.7, life: 0.7, size: 0.2, size1: 0.4, color: 0x2a1a3a, alpha: 0.5, cell: CELL.smoke })); break;
        case 'silence': fx.shape('glyph', 'ash', top.add(UP(0.2)), 0.19, { sign: 'sound', alpha: 0.8 }); fx.shape('glyph', 'hostile', top, 0.2, { sign: 'cross', turn: 0.785, alpha: 0.75 }); break;
        case 'blind': fx.shape('puff', 'ash', this.at(u, 0.92), 0.42, { extra: 0.85, seed: 3, alpha: 0.8 }); break;
        case 'mark': if (u.side === 'foe') { fx.shape('mark', 'arcane', ft, 0.6, { mark: 'cross', fill: 0.6 + 0.4 * Math.sin(T * 3), dir: T * 0.6 }); fx.shape('glyph', 'arcane', top.add(UP(0.25)), 0.17, { sign: 'star4', turn: T }); } else { fx.shape('mark', 'hostile', ft, 0.62, { mark: 'ring', fill: 0.5 + 0.5 * Math.sin(T * 3) }); fx.shape('glyph', 'hostile', top.add(UP(0.25)), 0.17, { sign: 'eye' }); } break;
        case 'thorns': for (let i = 0; i < 3; i++) { const a = T * 2.2 + i * 2.094; fx.shape('glyph', 'earth', { x: p.x + Math.cos(a) * 0.5, y: p.y + H * 0.55 + Math.sin(a * 1.3) * 0.15, z: p.z + Math.sin(a) * 0.5 }, 0.14, { sign: 'star4', turn: a }); } break;
        case 'berserk': fx.shape('tongue', 'blood', ft, H * 0.8, { w: 0.34, seed: 2, alpha: 0.75 }); fx.shape('ring', 'blood', ft, 0.5 + 0.06 * Math.sin(T * 8), { age: 0.4, alpha: 0.7 }); break;
        case 'stealth': every('stealth', 4, () => fx.smoke({ x: p.x + rr(0.6), y: p.y + Math.random() * H * 0.8, z: p.z + rr(0.6), vy: 0.25, life: 1.1, size: 0.3, size1: 0.6, color: 0x14121c, alpha: 0.4, cell: CELL.smoke })); break;
        case 'charm': for (let i = 0; i < 2; i++) { const a = T * 1.8 + i * 3.14; fx.shape('glyph', 'arcane', { x: p.x + Math.cos(a) * 0.38, y: p.y + H + 0.2, z: p.z + Math.sin(a) * 0.38 }, 0.14, { sign: 'crescent', turn: a * 0.5 }); } break;
        case 'undying': fx.shape('halo', 'holy', top.add(UP(0.16)), 0.42, { alpha: 0.6 + 0.15 * Math.sin(T * 2) }); fx.shape('glyph', 'holy', this.at(u, 1.34), 0.2, { sign: 'wings', alpha: 0.9 }); break;
        case 'bomb': fx.shape('mark', 'fire', ft, 0.6, { mark: 'ring', fill: 0.5 + 0.5 * Math.sin(T * 6) }); every('bomb', 6, () => fx.glow({ x: p.x + rr(0.3), y: p.y + H + 0.3, z: p.z + rr(0.3), vy: 0.8, life: 0.4, size: 0.14, size1: 0.02, color: 0xffd080, cell: CELL.glint, flicker: 0.5 })); break;
        case 'shock': case 'shield': case 'stasis': break;      // kept by keep()
        default: if (STATUS[s.id]) every(s.id, 3, () => fx.glow({ x: p.x + rr(0.5), y: p.y + Math.random() * H, z: p.z + rr(0.5), vy: 0.6, life: 0.7, size: 0.12, color: new THREE.Color(STATUS[s.id].color).getHex(), cell: CELL.glint }));
      }
    }
  }
  clear() {
    for (const f of this.floats) f.e.remove();
    this.floats = [];
    for (const e of this.marks.values()) { const end = e.end; e.end = null; e.dur = 0; end?.(); }
    this.marks.clear();
    for (const h of this.held.values()) this.safe(() => h.end?.(0));
    this.held.clear(); this.fx.clear();
    this.b.hud.querySelectorAll('.sk-ban, .cutin, .splash').forEach((e) => e.remove());
  }
}
