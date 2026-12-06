// The sixteen classes of VELSCOUR, turned from an action game's trees into a tactics kit, and the Ninja, this game's own.
// Names, descriptions, colours, attributes and weapons are VELSCOUR's (its src/data/classes.js);
// each class keeps skills from its own trees and has more that only the tactics game has, built on the board: pushes,
// lines, traps, turn order. Sixteen a class, one at each of SKILL_LEVELS (the first eight by level 24, the last at 160).
// The two last of each class are its own: no other class's two latest work the same way.
//
// A skill: r = [min,max] range in tiles, aoe = radius of the blast, at = who it's aimed at (enemy | ally | self |
// tile | fallen), kind = phys | magic | heal | buff | debuff | summon | trap | cleanse | revive | tempo,
// pow = multiplier on ATK or MAG (for a revive, the share of life it comes back with).
// Optional: el (school), st / st2 ([status, turns, chance, strength]), self (a status on the user as well),
// hits, drain, dash (true, or 'behind'), blink (steps to the aimed tile first), shape ('line' | 'cone'),
// push / pull (tiles), chain (jumps on to that many more), execute (double on anyone under that share of life),
// delay (puts their turn back), tempo (brings an ally's forward), trap ({ kind, pow, el, aoe, st }), hpCost
// (a share of the user's own life), allyHeal, rage, summon.
// From level 32 on (MORE, below) a skill may also: leave ground that works on whoever starts a turn there
// (`zone: { el, turns, r, pow, st, heal }`), raise a wall (kind 'wall', `wall: { n, turns }`), lay a shield that soaks
// harm (`shield`: its strength against the caster's own), leave a mark that bursts some turns on (`mark: [turns, pow]`),
// draw everyone near the aimed tile in before it lands (`pullAll`: how far out), run the whole field in a line
// (`beam`, with shape 'line'), jump to a tile and land hard (`leap`), be held a turn and land the next for more
// (`charge`: how many times as hard), strike a second time at a share of the first (`echo`), mend a share of the
// target's own life (`healPct`), take turns to come back (`cd`), build a class's points (`build`) or spend them all
// for a quarter more each (`spend`).
// anim (optional) names the skill's own animation; a model without it plays 'cast' or 'attack'.

const S = (id, name, lvl, cost, r, aoe, at, kind, pow, x, desc) => ({ id, name, lvl, cost, r, aoe, at, kind, pow, ...x, desc });

export const SKILL_LEVELS = [1, 2, 3, 5, 8, 12, 17, 24, 32, 42, 55, 70, 88, 108, 132, 160];
/** How many skills a hero takes into a fight (party.js: the bar). They come to know twice that. */
export const BAR_SIZE = 8;

export const CLASSES = {
  paladin: {
    name: 'Paladin', color: '#ffd860', primary: 'str', attrs: [24, 14, 24, 16], life: [70, 8], mana: [30, 2],
    weapon: ['mace', 'sword'], armor: 'plate', move: 3, jump: 1, role: 'Front line, healer', basicAnim: 'swing',
    desc: 'A holy warrior clad in blessed steel. Hammers of light, righteous auras and an unbreakable shield wall.',
    skills: [
      S('smite', 'Smite', 1, 5, [1, 1], 0, 'enemy', 'phys', 1.35, { el: 'holy', anim: 'smite' }, 'A hammer blow with the Light behind it. The dead take half again as much.'),
      S('shield_bash', 'Flat of the Shield', 2, 6, [1, 1], 0, 'enemy', 'phys', 1.0, { el: 'holy', push: 1, st: ['stun', 1, 0.3], anim: 'bash' }, 'The flat of the shield, then the ground. They go back a step, if there is one.'),
      S('holy_bolt', 'Bolt of Light', 3, 8, [1, 4], 0, 'enemy', 'magic', 1.25, { el: 'holy', anim: 'bolt' }, 'A bolt of light thrown down the line.'),
      S('lay_on_hands', 'Not Today', 5, 14, [1, 1], 0, 'fallen', 'revive', 0.5, { anim: 'bless' }, 'Kneels by a fallen friend and will not hear of it. They get up.'),
      S('blessed_light', 'Blessed Light', 8, 10, [0, 3], 0, 'ally', 'heal', 1.7, { anim: 'bless' }, 'Mends one friend, or himself.'),
      S('radiant_spark', 'Radiant Spark', 12, 12, [1, 4], 0, 'enemy', 'magic', 1.0, { el: 'holy', chain: 3, anim: 'bolt' }, 'Light that will not stay in one body. It jumps to three more close by.'),
      S('consecration', 'Hallowed Ground', 17, 16, [0, 0], 2, 'self', 'magic', 1.2, { el: 'holy', allyHeal: 0.6, anim: 'wave' }, 'Hallows the ground round him: it burns foes and mends friends.'),
      S('judgment_beam', 'The Weighing', 24, 24, [1, 5], 0, 'enemy', 'magic', 1.6, { el: 'holy', shape: 'line', anim: 'smite' }, 'A line of light five tiles long. Everything standing in it is weighed, and found wanting.'),
    ],
  },
  ranger: {
    name: 'Ranger', color: '#7ccf5a', primary: 'dex', attrs: [16, 28, 18, 14], life: [55, 6], mana: [30, 2.5],
    weapon: ['bow'], armor: 'leather', move: 4, jump: 2, role: 'Long range, a wolf at heel', basicAnim: 'shoot',
    desc: 'A deadly archer of the wildwood. Volleys of arrows, beast companions and cunning traps.',
    skills: [
      S('quick_shot', 'Quick Shot', 1, 4, [2, 6], 0, 'enemy', 'phys', 1.25, { anim: 'shoot' }, 'One arrow, loosed before the thought is finished.'),
      S('piercing_arrow', 'Piercing Arrow', 2, 6, [1, 6], 0, 'enemy', 'phys', 1.0, { shape: 'line', anim: 'shoot' }, 'Drawn all the way back. It does not stop at the first one.'),
      S('multishot', 'Fan of Arrows', 3, 9, [2, 5], 1, 'enemy', 'phys', 0.9, { anim: 'shoot' }, 'A fan of arrows across a knot of foes.'),
      S('net_shot', 'Net Shot', 5, 7, [2, 5], 0, 'enemy', 'phys', 0.5, { st: ['root', 2, 0.9], anim: 'shoot' }, 'A weighted net. Hard to walk anywhere with your feet in it.'),
      S('wolf_pack', 'Wolf Pack', 8, 14, [1, 2], 0, 'tile', 'summon', 0, { summon: 'wolf', anim: 'call' }, 'Whistles up a wolf to fight beside her.'),
      S('spike_trap', 'Spike Trap', 12, 10, [1, 3], 0, 'tile', 'trap', 0, { trap: { kind: 'phys', pow: 1.3, st: ['bleed', 3, 1] }, anim: 'plant' }, 'Sharpened stakes under the leaves. Whoever of theirs steps there stops there.'),
      S('rain_of_arrows', 'Rain of Arrows', 17, 18, [2, 6], 2, 'enemy', 'phys', 1.2, { anim: 'volley' }, 'The sky comes down pointed.'),
      S('pinning_shot', 'Pinning Shot', 24, 16, [2, 6], 0, 'enemy', 'phys', 1.4, { delay: 40, st: ['slow', 2, 1], anim: 'shoot' }, 'Through the boot and into the ground. They will be a while getting loose.'),
    ],
  },
  wizard: {
    name: 'Wizard', color: '#ff8a30', primary: 'int', attrs: [12, 16, 16, 32], life: [45, 5], mana: [60, 4],
    weapon: ['staff', 'wand'], armor: 'cloth', move: 3, jump: 1, role: 'Elemental artillery', basicAnim: 'bolt',
    desc: 'Master of the classic elements. Meteors, blizzards and chain lightning at your fingertips.',
    skills: [
      S('fire_bolt', 'Fire Bolt', 1, 5, [1, 5], 0, 'enemy', 'magic', 1.4, { el: 'fire', st: ['burn', 2, 0.35], anim: 'bolt' }, 'A bolt of flame. It may leave them burning.'),
      S('ice_lance', 'Icicle', 2, 7, [1, 4], 0, 'enemy', 'magic', 1.1, { el: 'cold', shape: 'line', st: ['slow', 2, 0.6], anim: 'bolt' }, 'A spear of ice down a straight line, through as many of them as are standing in it.'),
      S('frost_nova', 'Hoar Ring', 3, 10, [0, 0], 2, 'self', 'magic', 0.9, { el: 'cold', st: ['slow', 2, 1], anim: 'wave' }, 'A ring of frost that slows everything near.'),
      S('teleport', 'Teleport', 5, 10, [2, 4], 1, 'tile', 'magic', 0.9, { el: 'storm', blink: true, st: ['stun', 1, 0.2], anim: 'wave' }, 'Gone, and back four tiles off with a crack that knocks the nearest flat.'),
      S('chain_lightning', 'Chain Lightning', 8, 12, [1, 5], 1, 'enemy', 'magic', 1.2, { el: 'storm', st: ['stun', 1, 0.2] }, 'Lightning that jumps to whoever stands close.'),
      S('living_bomb', 'Lit Fuse', 12, 14, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['bomb', 2, 0.9, 1.8], anim: 'curse' }, 'Something lit inside them. In two turns it goes off, and takes the neighbours.'),
      S('meteor', 'Meteor', 17, 22, [2, 6], 2, 'enemy', 'magic', 1.9, { el: 'fire', st: ['burn', 2, 0.6], anim: 'meteor' }, 'A stone from the sky, on fire.'),
      S('blizzard', 'Blizzard', 24, 26, [2, 6], 2, 'enemy', 'magic', 1.3, { el: 'cold', st: ['slow', 2, 1], anim: 'meteor' }, 'Winter, all of it, on one patch of ground.'),
    ],
  },
  necromancer: {
    name: 'Necromancer', color: '#a070ff', primary: 'int', attrs: [14, 16, 18, 28], life: [48, 5], mana: [55, 4],
    weapon: ['wand', 'staff'], armor: 'cloth', move: 3, jump: 1, role: 'Summoner, curses', basicAnim: 'bolt',
    desc: 'Commander of the dead. Raise skeletal armies, hurl bone spears and detonate corpses.',
    skills: [
      S('bone_spike', 'Bone Spike', 1, 5, [1, 4], 0, 'enemy', 'magic', 1.3, { el: 'shadow', anim: 'bolt' }, 'A splinter of somebody, thrown hard.'),
      S('blood_drain', 'Blood Drain', 2, 6, [1, 3], 0, 'enemy', 'magic', 1.0, { el: 'blood', drain: 0.6, anim: 'bolt' }, 'A red thread from them to you. Most of what comes along it stays.'),
      S('raise_skeleton', 'Grave Servant', 3, 12, [1, 2], 0, 'tile', 'summon', 0, { summon: 'skeleton', anim: 'raise' }, 'Stands a skeleton up to fight for you.'),
      S('doom', 'Doom', 5, 10, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['doom', 3, 0.8, 2.2], anim: 'curse' }, 'A date is set. In three turns it falls on them, whatever else is happening.'),
      S('weaken', 'Weaken', 8, 8, [1, 4], 1, 'enemy', 'debuff', 0, { st: ['weaken', 3, 1], anim: 'curse' }, 'A curse that takes the strength out of their arms.'),
      S('bone_armor', 'Borrowed Ribs', 12, 12, [0, 3], 0, 'ally', 'buff', 0, { st: ['ward', 3, 1, 1.6], anim: 'raise' }, 'Somebody else\'s ribs, worn on the outside. They take the blows first.'),
      S('corpse_explosion', 'Burst Grave', 17, 18, [1, 5], 2, 'enemy', 'magic', 1.7, { el: 'shadow' }, 'Whatever is buried here comes up all at once.'),
      S('bone_spear', 'Long Bone', 24, 22, [1, 5], 0, 'enemy', 'magic', 1.6, { el: 'shadow', shape: 'line', anim: 'bolt' }, 'A long bone, thrown the long way. Everyone in the line feels it.'),
    ],
  },
  barbarian: {
    name: 'Barbarian', color: '#d8853a', primary: 'str', attrs: [30, 18, 26, 8], life: [80, 9], mana: [20, 1.5],
    weapon: ['axe'], armor: 'leather', move: 4, jump: 2, role: 'Brawler, runs on Rage', basicAnim: 'swing', resource: 'rage',
    desc: 'A savage berserker from the frozen north. Whirlwinds of steel, earth-splitting slams and battle cries.',
    skills: [
      S('bash', 'Bash', 1, 0, [1, 1], 0, 'enemy', 'phys', 1.3, { st: ['stun', 1, 0.25], rage: 15, anim: 'bash' }, 'Costs nothing and builds Rage. May stun.'),
      S('taunt', 'Taunt', 2, 0, [0, 0], 0, 'self', 'buff', 0, { st: ['taunt', 2, 1], st2: ['guard', 2, 1], rage: 20, anim: 'taunt' }, 'Something about their mothers. They come for the Barbarian, who is ready for them. Builds Rage.'),
      S('leap', 'Leap', 3, 20, [2, 4], 1, 'enemy', 'phys', 1.3, { dash: true, anim: 'leap' }, 'Jumps onto them, axes first.'),
      S('hurl', 'Hurl', 5, 15, [1, 1], 0, 'enemy', 'phys', 0.9, { push: 2, rage: 5, anim: 'bash' }, 'Picks them up and puts them somewhere else, hard.'),
      S('whirlwind', 'Axe Wheel', 8, 30, [0, 0], 1, 'self', 'phys', 1.25, { anim: 'whirl' }, 'Spins. Everything next to her regrets it.'),
      S('executioner', 'Executioner', 12, 30, [1, 1], 0, 'enemy', 'phys', 1.3, { execute: 0.35, anim: 'smite' }, 'For the ones already on their knees. Twice as hard when they are low.'),
      S('earthquake', 'Earthquake', 17, 60, [0, 0], 2, 'self', 'phys', 1.6, { st: ['slow', 2, 1], anim: 'slam' }, 'Splits the ground under everyone near.'),
      S('wrath_of_the_berserker', 'The Red Mist', 24, 50, [0, 0], 0, 'self', 'buff', 0, { st: ['might', 3, 1], st2: ['haste', 3, 1], anim: 'taunt' }, 'Stops thinking. Hits harder and moves faster for three turns, and enjoys every one.'),
    ],
  },
  dragoon: {
    name: 'Dragoon', color: '#6aa8ff', primary: 'str', attrs: [24, 22, 22, 12], life: [65, 7], mana: [30, 2],
    weapon: ['spear'], armor: 'plate', move: 4, jump: 3, role: 'Leaps over the line', basicAnim: 'thrust',
    desc: 'A lance-wielding knight who leaps from the heavens. Dragon dives, lance flurries and wyrm breath.',
    skills: [
      S('lance_jab', 'Lance Jab', 1, 4, [1, 2], 0, 'enemy', 'phys', 1.3, { anim: 'thrust' }, 'A thrust from two tiles off.'),
      S('twin_thrust', 'Twin Thrust', 2, 6, [1, 2], 0, 'enemy', 'phys', 0.7, { hits: 2, anim: 'thrust' }, 'In, out, in again.'),
      S('jump', 'Up and Over', 3, 10, [2, 5], 0, 'enemy', 'phys', 1.7, { dash: true, anim: 'leap' }, 'Up, over, and down on one of them.'),
      S('skewer', 'Skewer', 5, 9, [1, 3], 0, 'enemy', 'phys', 1.2, { shape: 'line', anim: 'thrust' }, 'A lunge with the whole body behind it, through one and into the next.'),
      S('dragon_breath', 'Dragon Breath', 8, 12, [1, 2], 1, 'enemy', 'magic', 1.2, { el: 'fire', st: ['burn', 2, 0.5], anim: 'breath' }, 'The wyrm in the blood, breathed out.'),
      S('frost_breath', 'Frost Breath', 12, 14, [1, 3], 0, 'enemy', 'magic', 1.0, { el: 'cold', shape: 'cone', st: ['slow', 2, 0.8], anim: 'breath' }, 'The wyrm in the blood has a cold side. A widening cone of it.'),
      S('dragon_dive', 'Wyrm Drop', 17, 20, [2, 6], 1, 'enemy', 'phys', 1.9, { dash: true, anim: 'leap' }, 'Falls on them like a dropped spire.'),
      S('comet_dive', 'Comet Dive', 24, 24, [2, 6], 1, 'enemy', 'phys', 1.8, { el: 'fire', dash: true, push: 1, st: ['burn', 2, 0.6], anim: 'leap' }, 'Up out of sight, and down like something on fire. Whoever is near gets thrown back.'),
    ],
  },
  totem_master: {
    name: 'Totem Master', color: '#5ac8a0', primary: 'int', attrs: [18, 16, 22, 24], life: [60, 7], mana: [45, 3],
    weapon: ['staff'], armor: 'leather', move: 3, jump: 2, role: 'Plants totems that heal and burn', basicAnim: 'bolt',
    desc: 'A shaman who plants spirit totems that burn, shock and heal while ancestors fight at their side.',
    skills: [
      S('spirit_strike', 'Spirit Strike', 1, 4, [1, 3], 0, 'enemy', 'magic', 1.25, { el: 'light', anim: 'bolt' }, 'An ancestor lends a hand, briefly and hard.'),
      S('spirit_chain', 'Spirit Chain', 2, 7, [1, 4], 0, 'enemy', 'magic', 0.9, { el: 'light', chain: 2, anim: 'bolt' }, 'An ancestor who goes from one to the next and the next, cuffing ears.'),
      S('healing_totem', 'Mending Post', 3, 12, [1, 2], 0, 'tile', 'summon', 0, { summon: 'totem_heal', anim: 'plant' }, 'A carved post that mends whoever is hurt worst.'),
      S('hex', 'Hex', 5, 9, [1, 4], 0, 'enemy', 'debuff', 0, { st: ['weaken', 3, 0.9], st2: ['curse', 3, 0.7], anim: 'hex' }, 'A word in the old tongue. Their arms go weak and their guard goes thin.'),
      S('searing_totem', 'Spitting Post', 8, 12, [1, 3], 0, 'tile', 'summon', 0, { summon: 'totem_sear', anim: 'plant' }, 'A carved post that spits fire at the nearest foe.'),
      S('spirit_walk', 'The Spirit Road', 12, 12, [2, 5], 1, 'tile', 'heal', 0.9, { blink: true, anim: 'bless' }, 'Walks the way the spirits do, and arrives mending whoever is close.'),
      S('earth_shock', 'The Ground Answers', 17, 16, [1, 4], 1, 'enemy', 'magic', 1.6, { el: 'storm', st: ['stun', 1, 0.3], anim: 'slam' }, 'The ground itself takes a swing.'),
      S('thunderhead_totem', 'Thunder Post', 24, 20, [1, 3], 0, 'tile', 'summon', 0, { summon: 'totem_storm', anim: 'plant' }, 'A carved post with a storm shut up in it. The lightning jumps.'),
    ],
  },
  death_knight: {
    name: 'Death Knight', color: '#7ad0ff', primary: 'str', attrs: [26, 14, 26, 14], life: [75, 8], mana: [30, 2],
    weapon: ['sword', 'axe'], armor: 'plate', move: 3, jump: 1, role: 'Heavy blade, steals life', basicAnim: 'swing', points: 'runes',
    desc: 'A fallen champion bound by runic frost. Obliterating strikes, plague and life-stealing blood magic.',
    skills: [
      S('frost_strike', 'Cold Cut', 1, 5, [1, 1], 0, 'enemy', 'phys', 1.3, { el: 'cold', st: ['slow', 2, 0.5], anim: 'swing' }, 'A cut that leaves the cold in.'),
      S('death_grip', 'The Collar', 2, 7, [2, 4], 0, 'enemy', 'magic', 0.6, { el: 'shadow', pull: 3, anim: 'cast' }, 'A cold hand on the collar from four tiles off. They come when called.'),
      S('death_coil', 'Life Thief', 3, 9, [1, 4], 0, 'enemy', 'magic', 1.3, { el: 'shadow', drain: 0.5, anim: 'bolt' }, 'Takes their life and keeps half.'),
      S('icebound_fortitude', 'Rimehide', 5, 9, [0, 0], 0, 'self', 'buff', 0, { st: ['ward', 3, 1, 1.4], st2: ['guard', 2, 1], anim: 'guard_up' }, 'Rime over the armour, then more armour. It takes a great deal to get through.'),
      S('raise_ghoul', 'Something Hungry', 8, 14, [1, 2], 0, 'tile', 'summon', 0, { summon: 'ghoul', anim: 'raise' }, 'Something hungry, on your side for now.'),
      S('blood_boil', 'Blood Fever', 12, 10, [0, 0], 1, 'self', 'magic', 1.1, { el: 'blood', drain: 0.3, hpCost: 0.06, anim: 'wave' }, 'Spends a little blood to boil everyone else\'s nearby, and drinks some back.'),
      S('obliterate', 'Winter’s Edge', 17, 18, [1, 1], 0, 'enemy', 'phys', 2.2, { spend: true, el: 'cold', anim: 'smite' }, 'One colossal cleave. Spends all Runes: a quarter harder for each point.'),
      S('remorseless_winter', 'The Long Winter', 24, 22, [0, 0], 2, 'self', 'magic', 1.3, { el: 'cold', st: ['slow', 2, 1], anim: 'wave' }, 'A winter that goes wherever the Death Knight goes. Nothing near keeps its pace.'),
    ],
  },
  arcane_sorcerer: {
    name: 'Astronomer', color: '#4aa8ff', primary: 'int', attrs: [12, 16, 16, 34], life: [44, 5], mana: [65, 4.5],
    weapon: ['wand', 'staff'], armor: 'cloth', move: 3, jump: 1, role: 'Star-fire and gravity', basicAnim: 'bolt', points: 'alignment',
    desc: 'A stargazer who wields the heavens. Swarms of star missiles, meteors, falling suns and black holes.',
    skills: [
      S('star_missiles', 'Star Missiles', 1, 6, [1, 5], 0, 'enemy', 'magic', 0.55, { el: 'arcane', hits: 3, anim: 'bolt' }, 'Three small stars, each with somewhere to be.'),
      S('starlight_step', 'Starlight Step', 2, 8, [2, 4], 1, 'tile', 'magic', 0.8, { el: 'arcane', blink: true, anim: 'wave' }, 'Out along a beam of starlight, and down among them, bright.'),
      S('moonbeam', 'Moonlight', 3, 9, [1, 5], 0, 'enemy', 'magic', 1.3, { el: 'arcane', st: ['curse', 3, 1], anim: 'bless' }, 'Cold light that finds the gaps in their guard.'),
      S('repulse', 'Repulse', 5, 9, [0, 0], 1, 'self', 'magic', 0.7, { el: 'arcane', push: 2, anim: 'wave' }, 'The stars disagree with whoever is standing too close.'),
      S('falling_star', 'Falling Star', 8, 13, [2, 6], 1, 'enemy', 'magic', 1.4, { spend: true, el: 'arcane', anim: 'meteor' }, 'She points. It falls. Spends all Alignment: a quarter harder for each point.'),
      S('gravity_well', 'Gravity Well', 12, 14, [2, 5], 2, 'enemy', 'magic', 0.9, { el: 'arcane', pull: 1, st: ['slow', 2, 1], anim: 'wave' }, 'A small heaviness. Everyone round it is drawn in a step, and finds it hard to leave.'),
      S('black_hole', 'Black Hole', 17, 22, [2, 5], 2, 'enemy', 'magic', 1.5, { el: 'arcane', st: ['root', 2, 1], anim: 'wave' }, 'A hole in the night that will not let go.'),
      S('supernova', 'A Star’s Ending', 24, 28, [0, 0], 2, 'self', 'magic', 1.7, { spend: true, el: 'arcane', anim: 'meteor' }, 'A star dies where the Astronomer stands. The Astronomer does not. Spends all Alignment: a quarter harder for each point.'),
    ],
  },
  carrion_witch: {
    name: 'Carrion Witch', color: '#9ac84a', primary: 'int', attrs: [12, 18, 18, 30], life: [48, 5], mana: [55, 4],
    weapon: ['staff', 'wand'], armor: 'cloth', move: 3, jump: 1, role: 'Rot, crows and hexes', basicAnim: 'bolt',
    desc: 'A swamp hag who commands locusts and crows, and hexes her foes into rotting puppets.',
    skills: [
      S('rot_bolt', 'Rot Bolt', 1, 5, [1, 4], 0, 'enemy', 'magic', 1.2, { el: 'poison', st: ['poison', 3, 0.7], anim: 'bolt' }, 'It keeps working after it lands.'),
      S('eye_gouge', 'Eye Gouge', 2, 6, [1, 4], 0, 'enemy', 'magic', 0.8, { el: 'shadow', st: ['weaken', 2, 0.8], anim: 'wave' }, 'One crow, with one idea. They fight half blind for a while.'),
      S('crow_swarm', 'Crow Swarm', 3, 9, [1, 5], 1, 'enemy', 'magic', 0.9, { st: ['bleed', 2, 0.8], anim: 'wave' }, 'A murder of crows, taking the name seriously.'),
      S('puppeteer', 'Puppeteer', 5, 10, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['slow', 2, 1], delay: 60, anim: 'hex' }, 'Strings on the poppet. Their turn comes when the Witch allows it.'),
      S('voodoo_doll', 'Voodoo Doll', 8, 10, [1, 5], 0, 'enemy', 'magic', 1.0, { st: ['curse', 3, 1], anim: 'hex' }, 'A pin in the poppet. Their guard comes apart.'),
      S('pandemic', 'One Sneeze', 12, 14, [1, 5], 2, 'enemy', 'debuff', 0, { st: ['poison', 3, 1], st2: ['weaken', 2, 0.5], anim: 'curse' }, 'One sneeze, and the whole field has it.'),
      S('toxic_rain', 'Foul Rain', 17, 18, [2, 5], 2, 'enemy', 'magic', 1.2, { el: 'poison', st: ['poison', 3, 1] }, 'It rains, and it is not water.'),
      S('nevermore', 'The Crow’s Word', 24, 24, [2, 5], 1, 'enemy', 'magic', 1.6, { el: 'shadow', st: ['bleed', 3, 1], anim: 'wave' }, 'Every crow in the county, all at once, all for them.'),
    ],
  },
  bard: {
    name: 'Bard', color: '#ff6a8a', primary: 'dex', attrs: [16, 26, 20, 18], life: [55, 6], mana: [40, 3],
    weapon: ['lute'], armor: 'leather', move: 4, jump: 2, role: 'Songs that mend and embolden', basicAnim: 'strum', basic: 'mag', points: 'cadence',
    desc: 'A roguish minstrel whose songs empower allies, whose chords shatter bone, and whose knives never miss.',
    skills: [
      S('plucked_note', 'Plucked Note', 1, 4, [1, 4], 0, 'enemy', 'magic', 1.25, { anim: 'strum' }, 'One note, sharpened.'),
      S('song_of_swiftness', 'Song of Swiftness', 2, 8, [0, 0], 2, 'self', 'buff', 0, { st: ['haste', 3, 1], anim: 'ballad' }, 'A quick tune. Everyone near keeps time with it, and finds they move faster.'),
      S('ballad_of_valor', 'Ballad of Valor', 3, 10, [0, 0], 2, 'self', 'buff', 0, { st: ['might', 3, 1], anim: 'ballad' }, 'Everyone near hits harder for three turns.'),
      S('sound_wave', 'Sound Wave', 5, 8, [1, 3], 0, 'enemy', 'magic', 0.9, { el: 'sound', shape: 'cone', push: 1, anim: 'strum' }, 'One chord, played very loud, in their direction.'),
      S('hymn_of_mending', 'Hymn of Mending', 8, 14, [0, 0], 2, 'self', 'heal', 1.2, { anim: 'bless' }, 'Mends everyone near, himself included.'),
      S('encore', 'Encore', 12, 14, [1, 4], 0, 'ally', 'tempo', 0, { tempo: 100, anim: 'ballad' }, 'That was good. They go again, straight away.'),
      S('lullaby', 'Lullaby', 17, 16, [1, 4], 1, 'enemy', 'debuff', 0, { st: ['stun', 1, 0.75], anim: 'ballad' }, 'Even the dead nod off.'),
      S('anthem_of_heroes', 'Anthem of Heroes', 24, 22, [0, 0], 2, 'self', 'cleanse', 0.8, { anim: 'ballad' }, 'The old song. Whatever ails them lets go, and the wounds close a little.'),
    ],
  },
  slime_lord: {
    name: 'Slime Lord', color: '#4aa8ff', primary: 'vit', attrs: [18, 14, 32, 16], life: [85, 9], mana: [35, 2.5],
    weapon: ['mace'], armor: 'plate', move: 3, jump: 2, role: 'Soaks blows, breeds slimelings', basic: 'atk', basicAnim: 'swing', points: 'mass',
    desc: 'A crowned king of living ooze. Acid floods, endless slimeling broods and grotesque mutations.',
    skills: [
      S('slime_ball', 'Slime Ball', 1, 5, [1, 4], 0, 'enemy', 'magic', 1.25, { el: 'acid', st: ['slow', 2, 0.6], anim: 'bolt' }, 'A royal handful, thrown.'),
      S('engulf', 'Engulf', 2, 6, [1, 1], 0, 'enemy', 'phys', 1.0, { el: 'acid', drain: 0.5, anim: 'slam' }, 'Takes them in for a moment. Gives most of them back.'),
      S('slimeling', 'Slimeling', 3, 10, [1, 2], 0, 'tile', 'summon', 0, { summon: 'slimeling', anim: 'split' }, 'A small loyal subject splits off.'),
      S('slime_armor', 'Slime Armor', 5, 9, [0, 0], 0, 'self', 'buff', 0, { st: ['ward', 3, 1, 1.4], st2: ['taunt', 2, 1], anim: 'scales' }, 'A coat of royal jelly. Blows sink in and stop, and the dead find it irresistible.'),
      S('body_slam', 'Body Slam', 8, 12, [1, 3], 1, 'enemy', 'phys', 1.5, { spend: true, dash: true, anim: 'slam' }, 'The whole king, arriving at once. Spends all Mass: a quarter harder for each point.'),
      S('bounce', 'Bounce', 12, 12, [2, 4], 1, 'enemy', 'phys', 1.1, { el: 'acid', dash: true, push: 1, anim: 'leap' }, 'The whole king, airborne. Comes down on one of them and sends the rest flying.'),
      S('acid_splash', 'Acid Splash', 17, 16, [1, 4], 2, 'enemy', 'magic', 1.3, { el: 'acid', st: ['curse', 3, 1], anim: 'wave' }, 'Armour was a good idea until now.'),
      S('devour', 'Devour', 24, 20, [1, 1], 0, 'enemy', 'phys', 1.6, { spend: true, el: 'acid', execute: 0.4, drain: 0.8, anim: 'slam' }, 'If they are weak enough, they are lunch. Most of it goes to the crown. Spends all Mass: a quarter harder for each point.'),
    ],
  },
  boomerang_knight: {
    name: 'Boomerang Knight', color: '#3ac8a8', primary: 'dex', attrs: [20, 28, 20, 12], life: [60, 7], mana: [30, 2],
    weapon: ['boomerang'], armor: 'leather', move: 4, jump: 2, role: 'Mid range, always comes back', basicAnim: 'throw', points: 'momentum',
    desc: 'A dashing knight whose blades always come back. Ricochets, swirling sword storms and gale cyclones.',
    skills: [
      S('boomerang', 'Boomerang', 1, 4, [1, 4], 0, 'enemy', 'phys', 1.25, { anim: 'throw' }, 'Out, through them, and home.'),
      S('ricochet', 'Ricochet', 2, 6, [1, 4], 0, 'enemy', 'phys', 0.9, { chain: 3, anim: 'throw' }, 'Off one head, off the next, off a third, and home.'),
      S('twin_rang', 'Twin Rang', 3, 7, [1, 4], 0, 'enemy', 'phys', 0.8, { hits: 2, anim: 'twin' }, 'Two blades, one after the other.'),
      S('riposte', 'Riposte', 5, 7, [0, 0], 0, 'self', 'buff', 0, { st: ['counter', 3, 1], st2: ['guard', 2, 1], anim: 'guard_up' }, 'Stands ready. Whoever comes in close to strike gets struck back.'),
      S('swirling_blades', 'Swirling Blades', 8, 11, [0, 0], 1, 'self', 'phys', 1.2, { st: ['bleed', 2, 0.8], anim: 'whirl' }, 'A ring of steel round him.'),
      S('gust', 'Gust', 12, 10, [0, 0], 1, 'self', 'phys', 0.6, { el: 'wind', push: 2, anim: 'whirl' }, 'Both blades spun at once. The wind off them throws everyone near two tiles back.'),
      S('typhoon', 'Typhoon', 17, 18, [1, 4], 2, 'enemy', 'phys', 1.4, { anim: 'typhoon' }, 'A gale with edges in it.'),
      S('thousand_cuts', 'Thousand Cuts', 24, 22, [1, 4], 0, 'enemy', 'phys', 0.55, { spend: true, dash: 'behind', hits: 4, anim: 'twin' }, 'Behind them before they turn, and four cuts before they finish turning. Spends all Momentum: a quarter harder for each point.'),
    ],
  },
  lancer: {
    name: 'Lancer', color: '#c0c0d0', primary: 'str', attrs: [26, 18, 30, 8], life: [88, 9], mana: [28, 1.6],
    weapon: ['spear'], armor: 'plate', move: 3, jump: 1, role: 'The wall', basicAnim: 'thrust', points: 'resolve',
    desc: 'An unbreakable knight-captain. Huge elemental energy lances, up to ten tower shields circling him, and an order of knights at his back.',
    skills: [
      S('lance_thrust', 'Lance Thrust', 1, 4, [1, 2], 0, 'enemy', 'phys', 1.3, { anim: 'thrust' }, 'A plain thrust, with reach.'),
      S('shield_slam', 'Door in the Face', 2, 6, [1, 1], 0, 'enemy', 'phys', 1.0, { push: 1, st: ['stun', 1, 0.25], anim: 'bash' }, 'A tower shield, used as a door. They are on the other side of it.'),
      S('tower_shield', 'Tower Shield', 3, 8, [0, 0], 1, 'self', 'buff', 0, { st: ['guard', 3, 1], anim: 'guard_up' }, 'Shields up: the Lancer and anyone beside take far less.'),
      S('hold_the_line', 'Hold the Line', 5, 8, [0, 0], 0, 'self', 'buff', 0, { st: ['taunt', 2, 1], st2: ['counter', 2, 1], anim: 'guard_up' }, 'Plants the lance and dares them. Anyone who takes the dare is answered.'),
      S('squire_knight', 'Squire Knight', 8, 14, [1, 2], 0, 'tile', 'summon', 0, { summon: 'squire', anim: 'rally' }, 'A knight of the order answers the banner.'),
      S('lance_of_light', 'Lance of Light', 12, 14, [1, 5], 0, 'enemy', 'magic', 1.4, { el: 'holy', shape: 'line', anim: 'thrust' }, 'The lance, made of light and five tiles long for a moment.'),
      S('lance_charge', 'Lance Charge', 17, 14, [2, 4], 0, 'enemy', 'phys', 1.8, { spend: true, dash: true, st: ['stun', 1, 0.35], anim: 'charge' }, 'Runs them down. Spends all Resolve: a quarter harder for each point.'),
      S('bastion_of_ten', 'Bastion of Ten', 24, 22, [0, 0], 2, 'self', 'buff', 0, { st: ['ward', 3, 1, 1.2], st2: ['guard', 2, 1], anim: 'rally' }, 'The ten shields come round: one for everyone near, and a few to spare.'),
    ],
  },
  dragon_knight: {
    name: 'Dragon Knight', color: '#ff5a2a', primary: 'str', attrs: [26, 18, 24, 12], life: [72, 8], mana: [30, 2],
    weapon: ['sword'], armor: 'plate', move: 3, jump: 2, role: 'Fire in the front rank', basicAnim: 'swing', points: 'embers',
    desc: 'Blood of the wyrm runs hot. Fire breath, dragon-scale armor and the power to become a dragon.',
    skills: [
      S('flame_slash', 'Flame Slash', 1, 5, [1, 1], 0, 'enemy', 'phys', 1.3, { el: 'fire', st: ['burn', 2, 0.5], anim: 'swing' }, 'A cut that catches.'),
      S('tail_swipe', 'Tail Swipe', 2, 6, [0, 0], 1, 'self', 'phys', 0.8, { el: 'fire', push: 1, anim: 'whirl' }, 'There is a tail, briefly, and then there is room.'),
      S('fire_breath', 'Fire Breath', 3, 10, [1, 2], 1, 'enemy', 'magic', 1.15, { el: 'fire', st: ['burn', 2, 0.6], anim: 'breath' }, 'A river of fire, short and wide.'),
      S('dragon_leap', 'Dragon Leap', 5, 10, [2, 4], 1, 'enemy', 'phys', 1.2, { el: 'fire', dash: true, anim: 'leap' }, 'Wings that are not quite there, then a landing that very much is.'),
      S('dragon_scales', 'Dragon Scales', 8, 8, [0, 0], 0, 'self', 'buff', 0, { st: ['guard', 3, 1], st2: ['regen', 3, 1], anim: 'scales' }, 'Scales over skin. Guards and mends.'),
      S('primal_roar', 'Primal Roar', 12, 12, [0, 0], 2, 'self', 'debuff', 0, { st: ['weaken', 2, 0.9], self: ['taunt', 2, 1], anim: 'breath' }, 'A sound from before there were words. Their arms go weak, and every one of them looks round.'),
      S('summon_whelp', 'Summon Whelp', 17, 16, [1, 2], 0, 'tile', 'summon', 0, { summon: 'whelp', anim: 'call' }, 'A small dragon with large opinions.'),
      S('dragon_form', 'Dragon Form', 24, 24, [0, 0], 0, 'self', 'buff', 0, { st: ['wyrm', 4, 1], anim: 'scales' }, 'Stops pretending. Bigger, harder to hurt and harder hitting, for four turns.'),
    ],
  },
  gunner: {
    name: 'Gunner', color: '#d0a060', primary: 'dex', attrs: [16, 30, 18, 16], life: [55, 6], mana: [35, 2.5],
    weapon: ['pistol'], armor: 'leather', move: 4, jump: 2, role: 'Powder, turrets and noise', basicAnim: 'shoot', points: 'heat',
    desc: 'A powder-stained engineer. Bullet hell, rocket barrages, turrets, drones and a death laser.',
    skills: [
      S('pistol_shot', 'Pistol Shot', 1, 3, [2, 5], 0, 'enemy', 'phys', 1.25, { anim: 'shoot' }, 'A careful shot.'),
      S('buckshot', 'Buckshot', 2, 6, [1, 2], 0, 'enemy', 'phys', 0.9, { shape: 'cone', push: 1, anim: 'shoot' }, 'A fistful of shot at short range. The spread of it knocks them back.'),
      S('grenade', 'Grenade', 3, 9, [2, 4], 1, 'enemy', 'phys', 1.1, { el: 'fire', anim: 'lob' }, 'Thrown underarm. Arrives loudly.'),
      S('landmine', 'Landmine', 5, 9, [1, 3], 0, 'tile', 'trap', 0, { trap: { kind: 'phys', pow: 1.5, el: 'fire', aoe: 1, st: ['burn', 2, 0.6] }, anim: 'deploy' }, 'Buried, primed, and a little hopeful. Whoever of theirs treads on it finds out.'),
      S('gun_turret', 'Gun Turret', 8, 14, [1, 2], 0, 'tile', 'summon', 0, { summon: 'turret', anim: 'deploy' }, 'Brass, clockwork, and a grudge.'),
      S('rail_gun', 'Rail Gun', 12, 15, [1, 6], 0, 'enemy', 'phys', 1.5, { spend: true, el: 'storm', shape: 'line', anim: 'shoot' }, 'Six tiles of straight line, and a noise the dead remember. Spends all Heat: a quarter harder for each point.'),
      S('bullet_hell', 'Hail of Lead', 17, 18, [2, 5], 0, 'enemy', 'phys', 0.6, { hits: 4, anim: 'fan' }, 'Four shots where one would do.'),
      S('orbital_strike', 'Orbital Strike', 24, 26, [2, 7], 1, 'enemy', 'phys', 2.0, { el: 'fire', st: ['burn', 2, 0.6], anim: 'point' }, 'A finger raised. Something very high up was waiting for exactly that.'),
    ],
  },
  // The tactics game's own: bm has three of them walking about and VELSCOUR none.
  ninja: {
    name: 'Ninja', color: '#9a8ac8', primary: 'dex', attrs: [18, 30, 16, 14], life: [52, 6], mana: [32, 2.5],
    weapon: ['dagger'], armor: 'leather', move: 5, jump: 3, role: 'Blade in the back, then gone', basicAnim: 'slash', points: 'combo',
    desc: 'A quiet killer in dark cloth. Stars from the hand, smoke underfoot, a step through the shadows and a knife already moving.',
    skills: [
      S('throwing_stars', 'Throwing Stars', 1, 4, [1, 4], 0, 'enemy', 'phys', 0.5, { hits: 3, anim: 'stars' }, 'Three of them, thrown flat, one for each thing the ninja dislikes about you.'),
      S('shadow_step', 'Behind You', 2, 6, [2, 4], 0, 'enemy', 'phys', 1.15, { dash: 'behind', anim: 'step' }, 'Gone from here, and standing behind one of them, already cutting.'),
      S('smoke_bomb', 'Clay Smoke', 3, 8, [1, 3], 1, 'enemy', 'debuff', 0, { st: ['weaken', 2, 0.9], st2: ['slow', 2, 0.6], anim: 'smoke' }, 'A clay ball and a cough. Nobody in it can see what they are hitting, or find the way out.'),
      S('caltrops', 'Caltrops', 5, 7, [1, 3], 0, 'tile', 'trap', 0, { trap: { kind: 'phys', pow: 1.1, aoe: 1, st: ['slow', 2, 1] }, anim: 'stars' }, 'A handful of iron jacks. Whoever of theirs walks through finds every one.'),
      S('venom_edge', 'Venom Edge', 8, 8, [1, 1], 0, 'enemy', 'phys', 1.1, { el: 'poison', st: ['poison', 3, 0.9], anim: 'slash' }, 'The knife was dipped in something first. It keeps working after the knife has gone.'),
      S('vanish', 'Gone', 12, 10, [0, 0], 0, 'self', 'buff', 0, { st: ['haste', 2, 1], st2: ['guard', 2, 1], anim: 'smoke' }, 'Smoke, and no ninja in it. Harder to hit and quicker to the next thing, for two turns.'),
      S('hundred_cuts', 'Hundred Cuts', 17, 18, [1, 1], 0, 'enemy', 'phys', 0.45, { hits: 5, st: ['bleed', 2, 0.8], anim: 'cuts' }, 'Nobody has ever counted them. Nobody on the wrong end has ever asked.'),
      S('last_cut', 'The Last Cut', 24, 22, [1, 4], 0, 'enemy', 'phys', 1.6, { dash: 'behind', execute: 0.4, anim: 'cuts' }, 'Behind the weakest of them, once. Twice as hard if they were going anyway.'),
    ],
  },
  // Lisandra's own. Nobody else can be one.
  doorkeeper: {
    name: 'Doorkeeper', color: '#e6c27a', primary: 'int', attrs: [10, 18, 18, 32], life: [50, 5], mana: [60, 4.5],
    weapon: ['staff', 'wand'], armor: 'cloth', move: 3, jump: 1, role: 'Old tricks', hidden: true, basicAnim: 'cast_bolt',
    desc: 'Two hundred years keeping a door in a hill. A few old tricks left, and a snap of the fingers that has worked on forty-three people.',
    skills: [
      S('old_tricks', 'Old Tricks', 1, 4, [1, 5], 0, 'enemy', 'magic', 1.3, { el: 'fire', st: ['burn', 2, 0.4], anim: 'cast_bolt' }, 'A weak fire bolt, thrown with two hundred years of practice.'),
      S('the_snap', 'The Snap', 1, 9, [1, 4], 0, 'enemy', 'debuff', 0, { st: ['stun', 1, 0.85], anim: 'snap' }, 'She snaps her fingers. Whoever it touches believes they should stand still.'),
      S('the_lock', 'The Lock', 2, 7, [1, 4], 0, 'enemy', 'debuff', 0, { st: ['root', 2, 0.9], delay: 40, anim: 'snap' }, 'A key turned in the air. Whoever it was meant for finds the floor will not let go.'),
      S('candlelight', 'Candlelight', 5, 9, [0, 3], 1, 'ally', 'cleanse', 0.7, { anim: 'lantern' }, 'A candle held close. Poisons and curses do not care for it.'),
      S('lantern_light', 'Lantern Light', 8, 11, [0, 3], 1, 'ally', 'heal', 1.5, { anim: 'lantern' }, 'The light she carried in the war, held up a while.'),
      S('the_long_watch', 'The Long Watch', 12, 12, [1, 4], 0, 'ally', 'tempo', 0, { tempo: 60, anim: 'lantern' }, 'Two hundred years of knowing when to move. She lends a friend a little of it.'),
      S('wave_of_candles', 'Wave of Candles', 17, 20, [0, 0], 2, 'self', 'magic', 1.6, { el: 'fire', st: ['burn', 2, 0.8], anim: 'wave' }, 'The candles catch in a wave from her hand.'),
      S('open_the_door', 'Open the Door', 24, 26, [1, 6], 0, 'enemy', 'magic', 1.8, { el: 'holy', shape: 'line', anim: 'wave' }, 'She opens it a crack. What comes out goes in a straight line and does not come back.'),
    ],
  },
};

// ---- the second eight: levels 32 to 160. A hero comes to know sixteen and takes eight into a fight (the bar). ----
const MORE = {
  paladin: [
    S('holy_shield', 'Plate of Light', 32, 14, [0, 3], 0, 'ally', 'buff', 0, { st: ['guard', 2, 1], shield: 1.6, anim: 'bless' }, 'A plate of light over one friend. It soaks harm first, and they take less while it holds.'),
    S('crusaders_charge', 'Shield First', 42, 14, [2, 4], 0, 'enemy', 'phys', 1.7, { el: 'holy', dash: true, st: ['stun', 1, 0.4], anim: 'charge' }, 'Runs one of them down behind the shield. They may not get up at once.'),
    S('sanctuary', 'Chapel Floor', 55, 20, [0, 3], 1, 'ally', 'heal', 1.1, { zone: { el: 'holy', turns: 3, r: 1, pow: 0.6, heal: true }, anim: 'bless' }, 'Mends those standing there and hallows the ground for three turns. Friends who start a turn on it are mended again.'),
    S('conviction', 'The Sentence', 70, 16, [1, 4], 1, 'enemy', 'debuff', 0, { st: ['curse', 3, 1], st2: ['weaken', 2, 0.7], anim: 'smite' }, 'A sentence read aloud. Their guard fails and their arms weaken.'),
    S('fist_of_heavens', 'Bolt from the Blue', 88, 24, [1, 5], 0, 'enemy', 'magic', 1.5, { el: 'holy', chain: 4, st: ['shock', 2, 0.6], anim: 'bolt' }, 'Lightning out of a clear sky. It strikes one and jumps to four more.'),
    S('guardian_angel', 'Not on My Watch', 108, 30, [0, 4], 0, 'ally', 'buff', 0, { st: ['undying', 2, 1], shield: 1.2, cd: 6, anim: 'bless' }, 'For two turns the friend it is cast on cannot be brought below one life.'),
    S('solar_hammer', 'Solar Hammer', 132, 34, [1, 5], 1, 'enemy', 'magic', 1.4, { el: 'holy', charge: 2.3, st: ['blind', 2, 0.7], anim: 'smite' }, 'Raises the hammer and holds it. Next turn it falls for more than twice the harm and blinds whoever is left standing.'),
    S('avatar_of_dawn', 'Avatar of Dawn', 160, 40, [0, 0], 2, 'self', 'buff', 0, { st: ['might', 4, 1], st2: ['regen', 4, 1], shield: 1, cd: 8, anim: 'wave' }, 'Everyone near is emboldened, mending and shielded for four turns.'),
  ],
  ranger: [
    S('poison_ivy_shot', 'Ivy Shot', 32, 9, [2, 6], 0, 'enemy', 'phys', 1.2, { el: 'poison', st: ['poison', 3, 1], st2: ['root', 1, 0.5], anim: 'shoot' }, 'An arrow wound with poison ivy. It poisons, and the vine may hold them where they stand.'),
    S('entangling_roots', 'Root and Thorn', 42, 12, [2, 5], 1, 'enemy', 'debuff', 0, { st: ['root', 2, 0.9], st2: ['bleed', 3, 0.6], anim: 'call' }, 'Roots come up through the ground and hold everyone in the circle. The thorns cut.'),
    S('sniper_shot', 'Sniper Shot', 55, 14, [3, 8], 0, 'enemy', 'phys', 1.5, { charge: 2.2, anim: 'shoot' }, 'Takes aim for a whole turn. The arrow is loosed on the next, for more than twice the harm.'),
    S('explosive_trap', 'Charge in the Leaves', 70, 14, [1, 3], 0, 'tile', 'trap', 0, { trap: { kind: 'phys', pow: 2, el: 'fire', aoe: 1, st: ['burn', 2, 1] }, anim: 'plant' }, 'A charge under the leaves. It takes whoever treads on it and whoever is standing beside them.'),
    S('strafe', 'Running Shots', 88, 16, [2, 6], 0, 'enemy', 'phys', 0.75, { hits: 2, chain: 2, anim: 'volley' }, 'Two arrows at one of them, and each goes on to two more.'),
    S('great_wolf', 'Great Wolf', 108, 24, [1, 2], 0, 'tile', 'summon', 0, { summon: 'dire_wolf', anim: 'call' }, 'The pack leader answers. It is bigger than the first wolf and its bite bleeds.'),
    S('arrow_storm', 'Arrow Storm', 132, 30, [2, 7], 2, 'enemy', 'phys', 1.5, { zone: { el: 'phys', turns: 2, r: 2, pow: 0.6 }, cd: 3, anim: 'volley' }, 'A volley over a wide patch of ground, and arrows keep falling there for two turns.'),
    S('starlight_arrow', 'Hunter’s Star', 160, 36, [1, 7], 0, 'enemy', 'phys', 1.5, { el: 'arcane', chain: 4, mark: [2, 0.9], cd: 4, anim: 'shoot' }, 'One bright arrow that goes on to four more of them and marks every one it touches. Two turns on, each mark bursts.'),
  ],
  wizard: [
    S('fire_wall', 'Burning Ground', 32, 14, [1, 4], 1, 'enemy', 'magic', 0.8, { el: 'fire', zone: { el: 'fire', turns: 3, r: 1, pow: 0.7, st: ['burn', 2, 1] }, anim: 'wave' }, 'Sets the ground alight for three turns. Whoever starts a turn in it burns.'),
    S('ice_wall', 'Ice Wall', 42, 12, [1, 4], 0, 'tile', 'wall', 0, { el: 'cold', wall: { n: 3, turns: 3 }, anim: 'wave' }, 'Three tiles of solid ice across their way. Nothing walks through it for three turns.'),
    S('frozen_orb', 'Ball of Winter', 55, 18, [1, 5], 1, 'enemy', 'magic', 1.3, { el: 'cold', st: ['freeze', 1, 0.45], anim: 'bolt' }, 'A ball of hard cold that bursts among them. Some of them freeze solid for a turn.'),
    S('static_field', 'Charged Air', 70, 18, [0, 0], 2, 'self', 'magic', 1, { el: 'storm', st: ['shock', 3, 1], anim: 'wave' }, 'Charges the air round the caster. Everything near is shocked: slower, and easier to hurt with spells.'),
    S('disintegrate', 'Disintegrate', 88, 26, [1, 7], 0, 'enemy', 'magic', 1.7, { el: 'arcane', shape: 'line', beam: true, anim: 'bolt' }, 'A beam through everything in its line, to the edge of the field. Walls do not stop it.'),
    S('combustion', 'Backdraft', 108, 30, [1, 5], 1, 'enemy', 'magic', 1.6, { el: 'fire', echo: 0.5, st: ['burn', 2, 0.8], anim: 'meteor' }, 'A burst of flame, and a second burst half as strong a moment after.'),
    S('deep_freeze', 'Frozen Solid', 132, 30, [1, 5], 1, 'enemy', 'debuff', 0, { el: 'cold', st: ['freeze', 2, 0.8], cd: 5, anim: 'wave' }, 'Freezes everyone in the circle solid for two turns. A plain blow on a frozen body shatters the ice.'),
    S('armageddon', 'The Last Fire', 160, 48, [2, 6], 3, 'enemy', 'magic', 1.6, { el: 'fire', charge: 2, zone: { el: 'fire', turns: 2, r: 2, pow: 0.5, st: ['burn', 2, 1] }, cd: 6, anim: 'meteor' }, 'Called down this turn, it lands the next: fire over a great circle, twice as hard, and the ground burns after.'),
  ],
  necromancer: [
    S('skeletal_mage', 'Grave Scholar', 32, 16, [1, 2], 0, 'tile', 'summon', 0, { summon: 'skel_mage', anim: 'raise' }, 'Raises a skeleton that throws shadow from four tiles off.'),
    S('bone_prison', 'Rib Cage', 42, 12, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['root', 2, 1], st2: ['silence', 2, 0.8], anim: 'raise' }, 'A cage of ribs round one of them. It cannot move, and may not be able to cast.'),
    S('plague_cloud', 'Plague Cloud', 55, 18, [1, 5], 1, 'enemy', 'magic', 0.7, { el: 'poison', zone: { el: 'poison', turns: 3, r: 1, pow: 0.6, st: ['poison', 3, 1] }, anim: 'curse' }, 'A cloud that hangs over the ground for three turns. Whoever starts a turn in it is hurt and poisoned.'),
    S('terror', 'What Is Coming', 70, 18, [1, 4], 1, 'enemy', 'debuff', 0, { st: ['fear', 2, 0.8], anim: 'curse' }, 'Shows them what is coming. Those it takes run from the party instead of fighting, for two turns.'),
    S('life_tap', 'Open Vein', 88, 14, [1, 5], 0, 'enemy', 'magic', 1.6, { el: 'blood', drain: 0.8, hpCost: 0.08, anim: 'bolt' }, 'Pays in blood to open the vein. Most of the harm it does comes back as life.'),
    S('bone_storm', 'Splinter Wind', 108, 28, [0, 0], 2, 'self', 'magic', 1.5, { el: 'shadow', st: ['bleed', 3, 1], self: ['thorns', 3, 1], anim: 'wave' }, 'Bone shards circle the caster and cut everything near. For three turns, whoever strikes the caster up close is cut in return.'),
    S('grave_warband', 'Skeletal Reaver', 132, 34, [1, 2], 0, 'tile', 'summon', 0, { summon: 'reaver', anim: 'raise' }, 'Raises a tall skeleton with a two-handed blade. It hits hard and draws the dead to it.'),
    S('army_of_the_dead', 'The Old Muster', 160, 46, [1, 6], 2, 'enemy', 'magic', 1.6, { el: 'shadow', drain: 0.35, st: ['root', 1, 0.8], cd: 6, anim: 'raise' }, 'Hands come up through the ground over a wide circle and hold on. Everything in it is struck and may be held, and a share of all of it comes back to the necromancer as life.'),
  ],
  barbarian: [
    S('cleave', 'Cleave', 32, 25, [1, 2], 0, 'enemy', 'phys', 1.3, { shape: 'cone', anim: 'swing' }, 'A wide cut through everything in front.'),
    S('war_cry', 'Bellow', 42, 20, [0, 0], 2, 'self', 'debuff', 0, { st: ['weaken', 2, 1], st2: ['fear', 1, 0.6], anim: 'taunt' }, 'Everything near is weakened, and some of them run.'),
    S('furious_charge', 'Headlong', 55, 25, [2, 5], 0, 'enemy', 'phys', 1.6, { dash: true, push: 1, anim: 'charge' }, 'Runs five tiles and hits one of them hard enough to send it back a step.'),
    S('bloodlust', 'Blood Up', 70, 30, [0, 0], 0, 'self', 'buff', 0, { st: ['berserk', 4, 1], anim: 'taunt' }, 'For four turns: a third more harm dealt, a fifth more taken.'),
    S('leap_attack', 'Drop Down', 88, 40, [2, 5], 1, 'tile', 'phys', 1.7, { leap: true, st: ['stun', 1, 0.3], anim: 'leap' }, 'Jumps to an open tile and comes down on everything beside it.'),
    S('rallying_cry', 'On Your Feet', 108, 40, [0, 0], 2, 'self', 'heal', 0, { healPct: 0.22, cd: 4, anim: 'taunt' }, 'Everyone near gets back a fifth of their life.'),
    S('massacre', 'Massacre', 132, 60, [1, 1], 0, 'enemy', 'phys', 0.7, { hits: 5, execute: 0.3, anim: 'whirl' }, 'Five cuts on one body. Each is doubled once it is under a third of its life.'),
    S('worldsplitter', 'Worldsplitter', 160, 80, [1, 6], 0, 'enemy', 'phys', 2, { shape: 'line', st: ['stun', 1, 0.5], zone: { el: 'phys', turns: 3, r: 0, pow: 0.6, st: ['bleed', 2, 1] }, cd: 4, anim: 'slam' }, 'Splits the ground in a line six tiles long. Whatever stands in it is struck and may be stunned, and the broken ridge cuts whoever starts a turn on it for three turns.'),
  ],
  dragoon: [
    S('sweeping_lance', 'Sweeping Lance', 32, 10, [1, 2], 0, 'enemy', 'phys', 1.3, { shape: 'cone', anim: 'thrust' }, 'The lance swung flat through everything in front.'),
    S('spearstep', 'Spearstep', 42, 12, [2, 4], 0, 'enemy', 'phys', 1.4, { dash: 'behind', anim: 'thrust' }, 'Vaults over one of them and strikes from behind.'),
    S('lance_barrier', 'Lance Barrier', 55, 12, [0, 0], 0, 'self', 'buff', 0, { st: ['counter', 3, 1], st2: ['thorns', 3, 1], anim: 'guard_up' }, 'The lance turned in a guard. For three turns close blows are answered, and cost the striker.'),
    S('spear_rain', 'Spear Rain', 70, 20, [2, 5], 2, 'enemy', 'phys', 1.3, { anim: 'leap' }, 'Spears thrown high, coming down over a wide circle.'),
    S('storm_dive', 'Storm Dive', 88, 24, [2, 6], 1, 'tile', 'phys', 1.8, { el: 'storm', leap: true, st: ['shock', 2, 0.8], anim: 'leap' }, 'Jumps to an open tile and lands with lightning. Everything beside it is struck and shocked.'),
    S('draconic_roar', 'Draconic Roar', 108, 24, [0, 0], 2, 'self', 'debuff', 0, { st: ['curse', 3, 1], st2: ['fear', 1, 0.7], anim: 'breath' }, 'Their guard drops, and most of them run for a turn.'),
    S('dragonfall', 'Dragonfall', 132, 34, [2, 7], 2, 'tile', 'phys', 2, { el: 'fire', leap: true, zone: { el: 'fire', turns: 2, r: 1, pow: 0.5, st: ['burn', 2, 1] }, cd: 4, anim: 'leap' }, 'Falls from a great height onto an open tile. Everything within two tiles is struck, and the ground burns after.'),
    S('gungnir', 'The Long Lance', 160, 38, [1, 6], 0, 'enemy', 'phys', 2, { shape: 'line', pull: 3, st: ['root', 1, 1], cd: 4, anim: 'thrust' }, 'The lance, thrown on a chain down a line six tiles long. Everything it goes through is dragged back toward the dragoon and held there.'),
  ],
  totem_master: [
    S('stoneclaw_totem', 'Standing Stone', 32, 14, [1, 3], 0, 'tile', 'summon', 0, { summon: 'totem_stone', anim: 'plant' }, 'A stone post that draws the dead to itself and takes a great deal of breaking.'),
    S('lava_burst', 'Slag Throw', 42, 14, [1, 5], 0, 'enemy', 'magic', 1.7, { el: 'fire', st: ['burn', 2, 0.7], anim: 'bolt' }, 'Molten rock thrown at one of them.'),
    S('spirit_shield', 'Spirit Shield', 55, 18, [0, 3], 1, 'ally', 'buff', 0, { st: ['regen', 3, 1], shield: 1.4, anim: 'bless' }, 'The ancestors stand round a friend and whoever is beside them: a shield, and mending for three turns.'),
    S('earthen_wall', 'Earthen Wall', 70, 16, [1, 4], 0, 'tile', 'wall', 0, { wall: { n: 3, turns: 4 }, anim: 'slam' }, 'Three tiles of raised earth. Nothing walks through for four turns.'),
    S('storm_lattice', 'Storm Lattice', 88, 24, [1, 5], 0, 'enemy', 'magic', 1.3, { el: 'storm', chain: 4, st: ['shock', 2, 0.7], anim: 'bolt' }, 'Lightning that strikes one and jumps to four more, shocking them.'),
    S('windfury_totem', 'Quickening Post', 108, 26, [1, 3], 0, 'tile', 'summon', 0, { summon: 'totem_wind', anim: 'plant' }, 'A carved post that hastens whichever friend is nearest, turn after turn.'),
    S('rebirth', 'Come Back', 132, 34, [1, 4], 0, 'fallen', 'revive', 0.6, { cd: 5, anim: 'bless' }, 'Calls a fallen friend back from four tiles off, with most of their life.'),
    S('ancestral_wrath', 'The Great Post', 160, 44, [1, 2], 0, 'tile', 'summon', 0, { summon: 'totem_great', cd: 6, anim: 'plant' }, 'A carved post as tall as a house. The dead go for it first, and every turn it emboldens whichever friend stands nearest.'),
  ],
  death_knight: [
    S('chains_of_ice', 'Frost Fetters', 32, 10, [1, 4], 0, 'enemy', 'magic', 0.8, { el: 'cold', st: ['root', 2, 0.9], st2: ['slow', 3, 1], anim: 'cast' }, 'Frozen chains round the legs. It cannot move for two turns and is slow after.'),
    S('plague_strike', 'Sick Blade', 42, 12, [1, 1], 0, 'enemy', 'phys', 1.4, { el: 'poison', st: ['poison', 3, 1], st2: ['weaken', 2, 0.6], anim: 'swing' }, 'A cut that poisons and may weaken.'),
    S('anti_magic_shell', 'Graveward', 55, 16, [0, 0], 0, 'self', 'buff', 0, { st: ['guard', 2, 1], shield: 2, anim: 'guard_up' }, 'A heavy shield over the knight alone. It soaks twice what most shields do.'),
    S('defile', 'Foul Ground', 70, 20, [0, 0], 2, 'self', 'magic', 0.9, { el: 'shadow', zone: { el: 'shadow', turns: 3, r: 2, pow: 0.6, st: ['curse', 2, 1] }, anim: 'wave' }, 'Fouls the ground round the knight for three turns. Whoever of theirs starts a turn on it is hurt and cursed.'),
    S('death_strike', 'Toll Taken', 88, 22, [1, 1], 0, 'enemy', 'phys', 1.9, { spend: true, el: 'blood', drain: 0.6, anim: 'smite' }, 'A heavy blow. More than half the harm it does comes back as life. Spends all Runes: a quarter harder for each point.'),
    S('gorefiends_grasp', 'Drag Them Under', 108, 28, [1, 5], 1, 'enemy', 'magic', 0.9, { el: 'shadow', pullAll: 3, st: ['slow', 2, 1], anim: 'cast' }, 'Everything within three tiles of the aimed spot is dragged in to it, then struck and slowed.'),
    S('soul_reaper', 'Last Rites', 132, 30, [1, 1], 0, 'enemy', 'phys', 2.2, { el: 'shadow', execute: 0.35, mark: [2, 1.2], anim: 'smite' }, 'Doubled on anything under a third of its life. Whatever lives through it is marked, and the mark bursts in two turns.'),
    S('apocalypse', 'The Year Without Summer', 160, 44, [1, 5], 2, 'enemy', 'magic', 1.7, { el: 'cold', pullAll: 4, st: ['freeze', 1, 0.45], cd: 6, anim: 'wave' }, 'Winter, dropped on one of them. Everything within four tiles of it is dragged in close, then struck, and some of it freezes solid.'),
  ],
  arcane_sorcerer: [
    S('arcane_orb', 'Bright Sphere', 32, 14, [1, 5], 1, 'enemy', 'magic', 1.3, { el: 'arcane', anim: 'bolt' }, 'A slow bright sphere that bursts where it is sent.'),
    S('celestial_mirror', 'Celestial Mirror', 42, 14, [0, 0], 0, 'self', 'buff', 0, { st: ['thorns', 3, 1], shield: 1.8, anim: 'bless' }, 'A shield of starlight. While it lasts, whoever strikes her up close takes a share of the blow.'),
    S('pulsar', 'Pulsar', 55, 20, [1, 7], 0, 'enemy', 'magic', 1.6, { el: 'arcane', shape: 'line', beam: true, anim: 'bolt' }, 'A beam through everything in its line, to the edge of the field.'),
    S('eclipse', 'Eclipse', 70, 20, [1, 5], 2, 'enemy', 'debuff', 0, { st: ['blind', 2, 0.9], st2: ['curse', 2, 0.6], anim: 'wave' }, 'The light goes out over a wide circle. Those in it miss half their blows, and their guard may fail.'),
    S('comet', 'Comet', 88, 26, [2, 7], 1, 'enemy', 'magic', 1.5, { el: 'arcane', charge: 2.2, anim: 'meteor' }, 'Called this turn, it lands the next for more than twice the harm.'),
    S('singularity', 'The Drawing Dark', 108, 30, [2, 5], 1, 'enemy', 'magic', 1.3, { el: 'arcane', pullAll: 3, st: ['root', 1, 1], anim: 'wave' }, 'Everything within three tiles is drawn in to the aimed spot, struck, and held there a turn.'),
    S('neutron_star', 'The Heavy Star', 132, 34, [1, 5], 2, 'enemy', 'magic', 1, { el: 'arcane', zone: { el: 'arcane', turns: 3, r: 2, pow: 0.8, st: ['slow', 2, 1] }, anim: 'meteor' }, 'A small star set over the field for three turns. Whoever starts a turn under it is burned and slowed.'),
    S('big_bang', 'First Light', 160, 50, [0, 0], 3, 'self', 'magic', 2.4, { el: 'arcane', push: 2, cd: 6, anim: 'meteor' }, 'Everything within three tiles is struck and thrown two tiles back.'),
  ],
  carrion_witch: [
    S('locust_swarm', 'Locusts', 32, 14, [1, 5], 1, 'enemy', 'magic', 0.8, { el: 'poison', zone: { el: 'poison', turns: 3, r: 1, pow: 0.6, st: ['poison', 3, 1] }, anim: 'wave' }, 'Locusts settle on a patch of ground for three turns. Whoever starts a turn among them is bitten and poisoned.'),
    S('withering_hex', 'Withering Hex', 42, 12, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['silence', 3, 0.9], st2: ['weaken', 3, 1], anim: 'hex' }, 'One of them is weakened, and for three turns can do nothing but plain blows.'),
    S('feather_blades', 'Feather Blades', 55, 16, [1, 3], 0, 'enemy', 'magic', 1.3, { el: 'shadow', shape: 'cone', st: ['bleed', 3, 0.9], anim: 'wave' }, 'A fan of black feathers, each with an edge.'),
    S('mass_hysteria', 'Mass Hysteria', 70, 24, [1, 5], 1, 'enemy', 'debuff', 0, { st: ['charm', 2, 0.6], cd: 5, anim: 'hex' }, 'Those it takes turn on their own side for two turns.'),
    S('blood_hex', 'Blood Hex', 88, 22, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['curse', 3, 1], mark: [2, 2.6], anim: 'hex' }, 'A curse now, and a mark that bursts in two turns for heavy harm.'),
    S('witchs_cauldron', 'Witch’s Cauldron', 108, 28, [1, 4], 2, 'enemy', 'magic', 0.9, { el: 'poison', zone: { el: 'poison', turns: 4, r: 2, pow: 0.7, st: ['weaken', 2, 1] }, anim: 'curse' }, 'The cauldron is tipped over a wide circle. For four turns the ground hurts and weakens whoever starts a turn on it.'),
    S('night_wings', 'Night Wings', 132, 28, [2, 6], 1, 'tile', 'magic', 1.5, { el: 'shadow', blink: true, st: ['fear', 1, 0.6], anim: 'wave' }, 'Crosses the field as a flock and lands among them. Those beside her are struck, and some run.'),
    S('moonfall', 'Moonfall', 160, 46, [2, 6], 2, 'enemy', 'magic', 2.2, { el: 'shadow', echo: 0.4, st: ['curse', 3, 1], cd: 5, anim: 'meteor' }, 'The moon comes down on a wide circle, and a lesser fall follows it.'),
  ],
  bard: [
    S('dirge_of_sorrow', 'Dirge of Sorrow', 32, 12, [0, 0], 2, 'self', 'debuff', 0, { st: ['weaken', 3, 1], st2: ['slow', 2, 0.8], anim: 'ballad' }, 'A slow sad tune. Everything near is weakened and most of it is slowed.'),
    S('power_chord', 'Power Chord', 42, 12, [1, 4], 0, 'enemy', 'magic', 1.3, { el: 'sound', spend: true, st: ['stun', 1, 0.3], anim: 'strum' }, 'Spends all Cadence: a quarter harder for each point. Songs build Cadence; this is what it is for.'),
    S('flashbang', 'Flashbang', 55, 14, [1, 4], 1, 'enemy', 'debuff', 0, { st: ['blind', 2, 0.9], st2: ['silence', 1, 0.6], anim: 'strum' }, 'Powder and a loud note. Those in it are blinded, and some cannot cast for a turn.'),
    S('resonance_beam', 'Resonance Beam', 70, 20, [1, 6], 0, 'enemy', 'magic', 1.5, { el: 'sound', shape: 'line', beam: true, build: 1, anim: 'strum' }, 'One held note through everything in its line, to the edge of the field. Builds Cadence.'),
    S('symphony_of_storms', 'Symphony of Storms', 88, 24, [1, 5], 0, 'enemy', 'magic', 1.3, { el: 'storm', chain: 4, st: ['shock', 2, 0.7], build: 1, anim: 'ballad' }, 'Thunder to the beat. It strikes one and jumps to four more. Builds Cadence.'),
    S('rhapsody', 'Rhapsody', 108, 28, [0, 0], 2, 'self', 'heal', 1.4, { shield: 0.8, anim: 'ballad' }, 'Mends everyone near and leaves each of them a shield.'),
    S('crescendo', 'Crescendo', 132, 30, [0, 0], 2, 'self', 'magic', 1.3, { el: 'sound', spend: true, push: 1, anim: 'strum' }, 'Spends all Cadence. Everything near is struck, a quarter harder for each point, and thrown back a step.'),
    S('grand_finale', 'The Grand Finale', 160, 44, [0, 0], 3, 'self', 'magic', 1.5, { el: 'sound', spend: true, st: ['stun', 1, 0.5], allyHeal: 0.8, cd: 5, anim: 'ballad' }, 'Spends all Cadence. The whole song at once: everything of theirs within three tiles is struck, a quarter harder for each point, and some of it stunned, and every friend in earshot is mended.'),
  ],
  slime_lord: [
    S('slime_pool', 'Slime Pool', 32, 12, [1, 4], 1, 'enemy', 'magic', 0.8, { el: 'acid', zone: { el: 'acid', turns: 3, r: 1, pow: 0.6, st: ['slow', 2, 1] }, anim: 'bolt' }, 'A pool of acid that stays for three turns. Whoever starts a turn in it is burned and slowed.'),
    S('mitosis', 'Mitosis', 42, 14, [0, 0], 0, 'self', 'heal', 0.8, { healPct: 0.18, anim: 'split' }, 'Grows back what was cut away: close to a fifth of his own life, and a little more.'),
    S('gelatinous_wall', 'Gelatinous Wall', 55, 14, [1, 4], 0, 'tile', 'wall', 0, { el: 'acid', wall: { n: 3, turns: 4 }, anim: 'split' }, 'Three tiles of standing jelly. Nothing walks through for four turns.'),
    S('tendril_lash', 'Tendril Lash', 70, 14, [1, 3], 0, 'enemy', 'phys', 1.3, { el: 'acid', pull: 2, st: ['root', 1, 0.6], anim: 'slam' }, 'A long arm of ooze. It strikes one of them, drags it two tiles closer and may hold it there.'),
    S('acid_geyser', 'Acid Geyser', 88, 24, [1, 5], 1, 'enemy', 'magic', 1.6, { el: 'acid', st: ['curse', 3, 1], anim: 'wave' }, 'Acid from under the ground. It strips the guard from whatever it touches.'),
    S('ooze_titan', 'Ooze Titan', 108, 28, [1, 2], 0, 'tile', 'summon', 0, { summon: 'ooze', anim: 'split' }, 'A slime the size of a cart. It has more life than its maker and the dead go for it first.'),
    S('colossal_form', 'Colossal Form', 132, 30, [0, 0], 0, 'self', 'buff', 0, { st: ['wyrm', 4, 1], st2: ['taunt', 3, 1], shield: 1.5, cd: 6, anim: 'scales' }, 'Grows to twice the size for four turns: hits harder, takes less, carries a shield, and draws every eye.'),
    S('primordial_flood', 'Primordial Flood', 160, 44, [0, 0], 3, 'self', 'magic', 1.8, { el: 'acid', zone: { el: 'acid', turns: 3, r: 3, pow: 0.6, st: ['slow', 2, 1] }, cd: 6, anim: 'wave' }, 'Acid out to three tiles in every direction, and it stays for three turns.'),
  ],
  boomerang_knight: [
    S('chakram', 'Chakram', 32, 10, [1, 5], 0, 'enemy', 'phys', 1.3, { shape: 'line', anim: 'throw' }, 'A steel ring thrown flat. It cuts everything in a line five tiles long.'),
    S('wind_slash', 'Wind Slash', 42, 10, [1, 4], 0, 'enemy', 'phys', 1.3, { el: 'wind', push: 1, st: ['bleed', 2, 0.8], anim: 'throw' }, 'A cut carried on the wind. It knocks one of them back a step and leaves it bleeding.'),
    S('gale_rush', 'Gale Rush', 55, 14, [2, 5], 0, 'enemy', 'phys', 1.5, { el: 'wind', dash: true, anim: 'twin' }, 'Crosses five tiles on the wind and strikes on arrival.'),
    S('blade_barrier', 'Circling Blades', 70, 14, [0, 0], 0, 'self', 'buff', 0, { st: ['thorns', 3, 1], st2: ['guard', 3, 1], anim: 'guard_up' }, 'Both blades kept circling for three turns. He takes less, and whoever strikes him up close is cut.'),
    S('razor_tornado', 'Razor Tornado', 88, 22, [1, 4], 1, 'enemy', 'phys', 1.1, { el: 'wind', zone: { el: 'wind', turns: 3, r: 1, pow: 0.6, st: ['bleed', 2, 1] }, anim: 'typhoon' }, 'A whirlwind with blades in it. It stays for three turns and cuts whoever starts a turn inside.'),
    S('seeking_rang', 'Seeking Rang', 108, 24, [1, 5], 0, 'enemy', 'phys', 1.2, { spend: true, chain: 5, anim: 'throw' }, 'Strikes one and goes on to five more before it comes home. Spends all Momentum: a quarter harder for each point.'),
    S('eye_of_the_hurricane', 'Eye of the Hurricane', 132, 30, [1, 4], 1, 'enemy', 'phys', 1.4, { el: 'wind', pullAll: 3, anim: 'typhoon' }, 'Everything within three tiles is drawn in to the aimed spot, then cut.'),
    S('cataclysmic_typhoon', 'The Long Return', 160, 40, [1, 5], 0, 'enemy', 'phys', 0.9, { el: 'wind', chain: 6, hits: 2, st: ['bleed', 2, 1], cd: 4, anim: 'throw' }, 'Out through one of them and on to six more, then back the same way. Every one of them is cut twice and bleeds.'),
  ],
  lancer: [
    S('shield_throw', 'Shield Throw', 32, 10, [1, 4], 0, 'enemy', 'phys', 1.2, { chain: 2, st: ['stun', 1, 0.25], anim: 'bash' }, 'The shield, thrown. It strikes one and glances off two more.'),
    S('shout_of_valor', 'Shout of Valor', 42, 12, [0, 0], 2, 'self', 'buff', 0, { st: ['might', 3, 1], st2: ['guard', 2, 1], anim: 'rally' }, 'Everyone near hits harder for three turns and takes less for two.'),
    S('spear_wall', 'Spear Wall', 55, 14, [1, 3], 0, 'tile', 'wall', 0, { wall: { n: 3, turns: 3 }, anim: 'rally' }, 'Three tiles of planted spears. Nothing walks through for three turns.'),
    S('storm_lance', 'Storm Lance', 70, 18, [1, 5], 0, 'enemy', 'magic', 1.5, { spend: true, el: 'storm', shape: 'line', st: ['shock', 2, 0.8], anim: 'thrust' }, 'The lance made of lightning for a moment. It runs five tiles and shocks what it passes through. Spends all Resolve: a quarter harder for each point.'),
    S('valiant_leap', 'Valiant Leap', 88, 22, [2, 5], 1, 'tile', 'phys', 1.6, { leap: true, self: ['taunt', 2, 1], anim: 'leap' }, 'Jumps to an open tile, strikes everything beside it, and draws their eyes.'),
    S('knight_captain', 'Knight Captain', 108, 28, [1, 2], 0, 'tile', 'summon', 0, { summon: 'captain', anim: 'rally' }, 'A captain of the order answers the banner. Stronger than a squire, with a lance that reaches two tiles.'),
    S('living_fortress', 'Living Fortress', 132, 32, [0, 0], 2, 'self', 'buff', 0, { st: ['guard', 3, 1], shield: 2, cd: 5, anim: 'guard_up' }, 'A heavy shield on everyone near, and all of them take less for three turns.'),
    S('final_lance', 'Carry Them Off', 160, 40, [2, 5], 0, 'enemy', 'phys', 2.1, { el: 'holy', dash: true, push: 6, st: ['stun', 1, 0.6], cd: 4, anim: 'charge' }, 'Runs one of them down and keeps going. It is driven six tiles back, and may not get up at once.'),
  ],
  dragon_knight: [
    S('fireball_spit', 'Fireball', 32, 12, [1, 5], 0, 'enemy', 'magic', 1.5, { el: 'fire', st: ['burn', 2, 0.7], anim: 'breath' }, 'A ball of fire, spat five tiles.'),
    S('spiked_carapace', 'Spiked Carapace', 42, 12, [0, 0], 0, 'self', 'buff', 0, { st: ['thorns', 4, 1], st2: ['ward', 3, 1, 1.4], anim: 'scales' }, 'Spines through the scales for four turns, and a ward under them. Whoever strikes up close is cut.'),
    S('molten_fissure', 'Molten Fissure', 55, 18, [1, 5], 0, 'enemy', 'magic', 1.2, { spend: true, el: 'fire', shape: 'line', zone: { el: 'fire', turns: 3, r: 0, pow: 0.6, st: ['burn', 2, 1] }, anim: 'slam' }, 'Opens the ground in a line five tiles long. The crack burns for three turns. Spends all Embers: a quarter harder for each point.'),
    S('dragon_fear', 'Dragon Fear', 70, 18, [0, 0], 2, 'self', 'debuff', 0, { st: ['fear', 2, 0.8], anim: 'breath' }, 'Most of what stands near runs from the party for two turns.'),
    S('magma_geyser', 'Magma Geyser', 88, 24, [1, 5], 1, 'enemy', 'magic', 1.7, { spend: true, el: 'fire', push: 1, st: ['burn', 2, 0.8], anim: 'slam' }, 'Fire from under their feet. Those round the middle of it are thrown back a step. Spends all Embers: a quarter harder for each point.'),
    S('elder_drake', 'Elder Drake', 108, 30, [1, 2], 0, 'tile', 'summon', 0, { summon: 'drake', anim: 'call' }, 'A grown drake answers. Its fire reaches four tiles and spreads to those standing close.'),
    S('wyrmfire_barrier', 'Wyrmfire Barrier', 132, 30, [0, 0], 1, 'self', 'buff', 0, { st: ['thorns', 3, 1], shield: 1.6, anim: 'scales' }, 'A shield of fire on the knight and anyone beside. Whoever strikes them up close is burned for it.'),
    S('dragon_kings_judgment', 'The Dragon Wakes', 160, 46, [0, 0], 2, 'self', 'magic', 1.8, { el: 'fire', st: ['burn', 2, 1], self: ['wyrm', 3, 1], cd: 6, anim: 'breath' }, 'Stops pretending all at once. Fire bursts over everything near, and the knight stays a dragon for three turns.'),
  ],
  gunner: [
    S('smoke_grenade', 'Smoke Grenade', 32, 10, [2, 5], 1, 'enemy', 'debuff', 0, { st: ['blind', 2, 0.9], st2: ['slow', 2, 0.6], anim: 'lob' }, 'Those in the smoke miss half their blows for two turns.'),
    S('snipe', 'Snipe', 42, 12, [3, 8], 0, 'enemy', 'phys', 1.4, { charge: 2.3, anim: 'shoot' }, 'Takes aim for a whole turn. The shot is fired on the next, for more than twice the harm.'),
    S('napalm', 'Napalm', 55, 18, [2, 5], 1, 'enemy', 'phys', 0.9, { el: 'fire', zone: { el: 'fire', turns: 3, r: 1, pow: 0.7, st: ['burn', 2, 1] }, anim: 'lob' }, 'A canister that sets the ground alight for three turns.'),
    S('tesla_coil', 'Brass Coil', 70, 20, [1, 2], 0, 'tile', 'summon', 0, { summon: 'tesla', anim: 'deploy' }, 'A brass coil. Its lightning jumps to two more and shocks what it strikes.'),
    S('cryo_shell', 'Cryo Shell', 88, 22, [2, 6], 1, 'enemy', 'phys', 1.3, { el: 'cold', st: ['freeze', 1, 0.5], anim: 'shoot' }, 'A shell of bottled cold. Half of those it bursts among freeze solid for a turn.'),
    S('rocket_barrage', 'Rocket Barrage', 108, 28, [2, 6], 1, 'enemy', 'phys', 0.8, { spend: true, el: 'fire', hits: 3, anim: 'fan' }, 'Three rockets onto the same small circle. Spends all Heat: a quarter harder for each point.'),
    S('shield_generator', 'Shield Generator', 132, 30, [0, 3], 2, 'ally', 'buff', 0, { st: ['guard', 2, 1], shield: 1.6, anim: 'deploy' }, 'A shield on every friend within two tiles of the one it is set by.'),
    S('annihilator_beam', 'Long Fuse', 160, 42, [1, 9], 0, 'enemy', 'phys', 1.6, { el: 'fire', shape: 'line', beam: true, charge: 2.2, zone: { el: 'fire', turns: 2, r: 0, pow: 0.5, st: ['burn', 2, 1] }, cd: 5, anim: 'point' }, 'Lit this turn, fired the next: a line of fire to the edge of the field, more than twice as hard, and the ground along it burns for two turns.'),
  ],
  ninja: [
    S('kunai_burst', 'Kunai Burst', 32, 10, [1, 3], 0, 'enemy', 'phys', 1.2, { shape: 'cone', anim: 'stars' }, 'A fan of knives through everything in front. Builds a combo point, as every blow of the ninja’s does.'),
    S('shadow_bind', 'Shadow Bind', 42, 12, [1, 4], 0, 'enemy', 'debuff', 0, { st: ['root', 2, 1], st2: ['silence', 2, 0.8], anim: 'smoke' }, 'Pins one of them by its shadow. It cannot move, and may not be able to cast.'),
    S('eviscerate', 'Open Them Up', 55, 14, [1, 1], 0, 'enemy', 'phys', 1.5, { spend: true, st: ['bleed', 3, 1], anim: 'cuts' }, 'Spends all combo points: a quarter harder for each. Leaves a wound that bleeds for three turns.'),
    S('eclipse_veil', 'Eclipse Veil', 70, 16, [0, 0], 0, 'self', 'buff', 0, { st: ['stealth', 2, 1], st2: ['haste', 2, 1], anim: 'smoke' }, 'Out of sight for two turns: nothing can single the ninja out, and the next blow from hiding is half as hard again.'),
    S('blast_tags', 'Paper Charges', 88, 18, [1, 3], 0, 'tile', 'trap', 0, { trap: { kind: 'phys', pow: 1.9, el: 'fire', aoe: 1, st: ['burn', 2, 1] }, anim: 'stars' }, 'Paper charges on the ground. They take whoever steps there and whoever stands beside them.'),
    S('thunder_step', 'Thunder Step', 108, 24, [2, 5], 1, 'tile', 'phys', 1.5, { el: 'storm', blink: true, st: ['shock', 2, 0.9], anim: 'step' }, 'Gone, and back on an open tile with a crack of thunder. Everything beside it is struck and shocked.'),
    S('storm_of_steel', 'Storm of Steel', 132, 30, [1, 5], 2, 'enemy', 'phys', 1.4, { st: ['bleed', 3, 0.8], build: 2, anim: 'stars' }, 'Knives over a wide circle. It builds three combo points where any other skill builds one.'),
    S('true_dragon_technique', 'The Quiet Hundred', 160, 40, [1, 4], 0, 'enemy', 'phys', 0.9, { dash: 'behind', hits: 4, spend: true, execute: 0.3, cd: 4, anim: 'cuts' }, 'Spends all combo points on four cuts from behind, each a quarter harder for every point and doubled on the nearly dead.'),
  ],
  doorkeeper: [
    S('the_threshold', 'The Threshold', 32, 12, [1, 4], 0, 'tile', 'wall', 0, { el: 'holy', wall: { n: 3, turns: 4 }, anim: 'snap' }, 'A line drawn on the ground that nothing crosses for four turns.'),
    S('hush', 'Hush', 42, 12, [1, 5], 1, 'enemy', 'debuff', 0, { st: ['silence', 2, 0.9], anim: 'snap' }, 'A finger to the lips. Those in the circle can manage nothing but plain blows for two turns.'),
    S('lamplight', 'Lamplight', 55, 18, [0, 4], 1, 'ally', 'heal', 1.4, { shield: 1, anim: 'lantern' }, 'Mends a friend and whoever stands beside them, and leaves each a shield.'),
    S('turn_back', 'Turn Back', 70, 20, [0, 0], 2, 'self', 'magic', 1.2, { el: 'holy', push: 2, st: ['fear', 1, 0.5], anim: 'wave' }, 'Everything near is struck and sent two tiles back the way it came. Some keep going.'),
    S('the_key', 'The Key', 88, 22, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['stasis', 2, 0.9], cd: 4, anim: 'snap' }, 'Locks one of them out of the fight for two turns. It cannot act and cannot be harmed.'),
    S('old_fire', 'Old Fire', 108, 28, [1, 6], 1, 'enemy', 'magic', 1.6, { el: 'fire', echo: 0.6, st: ['burn', 2, 0.8], anim: 'cast_bolt' }, 'The war’s fire, once and then again a little weaker.'),
    S('the_vigil', 'The Vigil', 132, 30, [0, 4], 0, 'ally', 'buff', 0, { st: ['undying', 2, 1], st2: ['regen', 3, 1], cd: 6, anim: 'lantern' }, 'For two turns the friend she watches over cannot be brought below one life, and mends.'),
    S('the_door_wide', 'Shown the Door', 160, 40, [1, 6], 0, 'enemy', 'debuff', 0, { el: 'holy', st: ['stasis', 2, 0.9], mark: [3, 2.6], cd: 5, anim: 'wave' }, 'She opens the door and puts one of them through it. It is out of the fight for two turns and comes back marked; a turn later the mark bursts for heavy harm.'),
  ],
};
for (const k in MORE) CLASSES[k].skills.push(...MORE[k]);

export const CLASS_IDS = Object.keys(CLASSES).filter((k) => !CLASSES[k].hidden);
/** What a class's points are called (`points` on the class): every skill but a spender builds one, up to five, and a
 *  spender (`spend`) uses them all for a quarter more harm each. */
export const POINTS = { combo: 'Combo', cadence: 'Cadence', runes: 'Runes', embers: 'Embers', heat: 'Heat', momentum: 'Momentum', alignment: 'Alignment', mass: 'Mass', resolve: 'Resolve' };

// Scrolls anyone can learn from Orrin Vey. A character holds three at most.
export const SPELLS = {
  mend: S('mend', 'Mend', 1, 7, [0, 3], 0, 'ally', 'heal', 1.3, { price: 60 }, 'Closes a wound.'),
  firebolt: S('firebolt', 'Firebolt', 1, 5, [1, 5], 0, 'enemy', 'magic', 1.2, { el: 'fire', price: 60 }, 'The first spell anyone learns, and the last they forget.'),
  frost_shards: S('frost_shards', 'Frost Shards', 1, 6, [1, 4], 0, 'enemy', 'magic', 1.05, { el: 'cold', st: ['slow', 2, 0.8], price: 80 }, 'Slows what it cuts.'),
  stone_shard: S('stone_shard', 'Stone Shard', 2, 6, [1, 4], 0, 'enemy', 'phys', 1.3, { price: 80 }, 'A thrown stone that does not need an arm.'),
  spark: S('spark', 'Spark', 2, 7, [1, 4], 1, 'enemy', 'magic', 0.85, { el: 'storm', price: 110 }, 'Jumps between those standing close.'),
  aegis: S('aegis', 'Aegis', 3, 8, [0, 3], 0, 'ally', 'buff', 0, { st: ['guard', 3, 1], price: 140 }, 'A shell of pale light round one friend.'),
  renew: S('renew', 'Slow Mending', 4, 9, [0, 3], 0, 'ally', 'buff', 0, { st: ['regen', 4, 1], price: 160 }, 'Mends a little, every turn, for four turns.'),
  turn_the_dead: S('turn_the_dead', 'Turn the Dead', 5, 14, [1, 4], 1, 'enemy', 'magic', 1.3, { el: 'holy', price: 260 }, 'The dead take half again as much, and they know it.'),
  stillness: S('stillness', 'Stillness', 6, 12, [1, 5], 1, 'enemy', 'debuff', 0, { st: ['root', 2, 1], price: 300 }, 'Nothing in the circle takes a step.'),
};
Object.assign(SPELLS, {
  barrier: S('barrier', 'Barrier', 15, 14, [0, 3], 0, 'ally', 'buff', 0, { st: ['guard', 2, 1], shield: 1.4, price: 900 }, 'A shield on one friend that soaks harm before they do.'),
  quicken: S('quicken', 'Quicken', 22, 14, [0, 3], 0, 'ally', 'buff', 0, { st: ['haste', 3, 1], price: 1600 }, 'One friend’s turns come round sooner for three turns.'),
  greater_mend: S('greater_mend', 'Greater Mend', 30, 20, [0, 4], 0, 'ally', 'heal', 2.1, { price: 3200 }, 'Closes a deep wound from four tiles off.'),
  chain_spark: S('chain_spark', 'Chain Spark', 38, 20, [1, 5], 0, 'enemy', 'magic', 1.2, { el: 'storm', chain: 3, st: ['shock', 2, 0.5], price: 5200 }, 'Strikes one and jumps to three more.'),
  banish: S('banish', 'Banish', 50, 26, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['stasis', 2, 0.8], cd: 5, price: 9000 }, 'Shuts one of them out of the fight for two turns. It cannot act and cannot be harmed.'),
});

// Skills that come from the tree (data/tree.js: a keystone or a notable grants one). Anyone who reaches the node knows it.
export const TREE_SKILLS = {
  second_wind: S('second_wind', 'Second Wind', 1, 12, [0, 0], 0, 'self', 'cleanse', 0, { healPct: 0.35, cd: 6 }, 'Shakes off whatever ails them and gets back a third of their life.'),
  smoke_veil: S('smoke_veil', 'Smoke Veil', 1, 12, [0, 0], 0, 'self', 'buff', 0, { st: ['stealth', 2, 1], cd: 4 }, 'Out of sight for two turns. Nothing can single them out, and the next blow from hiding is half as hard again.'),
  rally: S('rally', 'Rally', 1, 16, [0, 0], 2, 'self', 'buff', 0, { st: ['might', 2, 1], st2: ['haste', 2, 1], cd: 5 }, 'Everyone near hits harder and moves sooner for two turns.'),
  stone_wall: S('stone_wall', 'Stone Wall', 1, 12, [1, 4], 0, 'tile', 'wall', 0, { wall: { n: 3, turns: 3 }, cd: 3 }, 'Three tiles of stone across their way for three turns.'),
  chain_hook: S('chain_hook', 'Chain Hook', 1, 10, [2, 5], 0, 'enemy', 'phys', 0.9, { pull: 4, st: ['slow', 2, 1] }, 'A hook on a chain. It drags one of them up to four tiles closer and slows it.'),
  time_lock: S('time_lock', 'Time Lock', 1, 22, [1, 5], 0, 'enemy', 'debuff', 0, { st: ['stasis', 2, 0.85], cd: 5 }, 'Stops one of them for two turns. It cannot act and cannot be harmed.'),
  arcane_barrier: S('arcane_barrier', 'Arcane Barrier', 1, 16, [0, 0], 1, 'self', 'buff', 0, { st: ['guard', 2, 1], shield: 1.5, cd: 4 }, 'A shield on the caster and anyone beside them.'),
  battle_trance: S('battle_trance', 'The Red Hour', 1, 14, [0, 0], 0, 'self', 'buff', 0, { st: ['berserk', 3, 1], st2: ['haste', 3, 1], cd: 5 }, 'Three turns of fury: a third more harm dealt, a fifth more taken, and turns come sooner.'),
};

// Flags: bad (a cleanse lifts it), dot / hot (a share of life each turn), doom (falls when it runs out), skip (the turn
// is lost), cc (hard control: lords and elites shrug half of it off), soak (takes harm before life does).
export const STATUS = {
  poison: { name: 'Poisoned', bad: true, dot: 0.08, color: '#9ac84a' },
  burn: { name: 'Burning', bad: true, dot: 0.1, color: '#ff8a30' },
  bleed: { name: 'Bleeding', bad: true, dot: 0.07, color: '#c04848' },
  stun: { name: 'Stunned', bad: true, skip: true, cc: true, color: '#ffe2a0' },
  slow: { name: 'Slowed', bad: true, color: '#7ad0ff' },
  root: { name: 'Held', bad: true, color: '#a070ff' },
  weaken: { name: 'Weakened', bad: true, color: '#a8977c' },
  curse: { name: 'Cursed', bad: true, color: '#b45cff' },
  haste: { name: 'Hastened', color: '#ffd860' },
  guard: { name: 'Guarded', color: '#d0d9e6' },
  might: { name: 'Emboldened', color: '#ff6a8a' },
  regen: { name: 'Mending', hot: 0.1, color: '#4fd65a' },
  // the tactics game's own: a doom falls when it runs out (a primed one takes the neighbours), a ward soaks harm
  // until its strength is spent, a riposte answers a blow from close by, a taunt draws the dead's eye
  doom: { name: 'Doomed', bad: true, doom: true, color: '#d8b8ff' },
  bomb: { name: 'Primed', bad: true, doom: true, blast: 1, color: '#ff8a30' },
  ward: { name: 'Warded', soak: true, color: '#9ad8ff' },
  counter: { name: 'Riposte', color: '#ffb040' },
  taunt: { name: 'Taunting', color: '#ff4a3a' },
  wyrm: { name: 'Wyrm Form', color: '#ff7a3a' },
  // left by any blow of cold: the next plain blow shatters it (COMBOS)
  rime: { name: 'Rimed', bad: true, color: '#bfe8ff' },
  // ---- from level 18 on ----
  // shocked: a fifth more harm from spells, and slower. frozen: loses the turn; a plain blow shatters it.
  shock: { name: 'Shocked', bad: true, color: '#b8d8ff' },
  freeze: { name: 'Frozen', bad: true, skip: true, cc: true, color: '#8fd8ff' },
  // afraid: runs instead of acting. silenced: plain blows only. blinded: half its blows miss.
  fear: { name: 'Afraid', bad: true, cc: true, color: '#c8a8e8' },
  silence: { name: 'Silenced', bad: true, color: '#9aa0b8' },
  blind: { name: 'Blinded', bad: true, color: '#6a6a7a' },
  // marked: a fifth more harm from everything, and the mark bursts when it runs out
  mark: { name: 'Marked', bad: true, doom: true, color: '#ff5a7a' },
  shield: { name: 'Shielded', soak: true, color: '#ffe9a8' },
  thorns: { name: 'Thorned', color: '#c8a060' },
  berserk: { name: 'Berserk', color: '#ff3a2a' },
  stealth: { name: 'Hidden', color: '#8a8aa8' },
  charm: { name: 'Charmed', bad: true, cc: true, color: '#ff8ad8' },
  stasis: { name: 'Locked', bad: true, skip: true, cc: true, color: '#e6c27a' },
  undying: { name: 'Watched Over', color: '#fff3c8' },
};

// Combos: a mark one blow leaves, and the kind of blow that sets it off. Whoever strikes someone carrying `need` with a
// blow that fits `when` does `mult` as much; the mark is spent (`eats`), and it may leave something behind (`st` on the
// one struck, `spread` on those of theirs standing next to them). It cuts both ways: the dead may do it to you.
// Battle.damage reads these; tactics.js scores both halves (setting one up for a friend, and setting one off).
export const COMBOS = [
  { id: 'icebreak', name: 'Icebreak', need: 'freeze', when: (sk) => sk.kind === 'phys', mult: 1.6, eats: true, color: '#8fd8ff' },
  { id: 'shatter', name: 'Shatter', need: 'rime', when: (sk) => sk.kind === 'phys', mult: 1.45, eats: true, color: '#bfe8ff' },
  { id: 'flashfire', name: 'Flashfire', need: 'poison', when: (sk) => sk.el === 'fire', mult: 1.4, eats: true, spread: ['burn', 2, 1], color: '#ffb040' },
  { id: 'rebuke', name: 'Rebuke', need: 'curse', when: (sk) => sk.el === 'holy', mult: 1.4, eats: true, color: '#fff0b0' },
  { id: 'conduct', name: 'Conduct', need: 'slow', when: (sk) => sk.el === 'storm', mult: 1.3, st: ['stun', 1, 0.5], color: '#b8d8ff' },
  { id: 'overload', name: 'Overload', need: 'shock', when: (sk) => sk.el === 'fire' || sk.el === 'arcane', mult: 1.35, eats: true, spread: ['shock', 2, 1], color: '#d8c8ff' },
  { id: 'dread', name: 'Dread', need: 'fear', when: (sk) => sk.el === 'shadow', mult: 1.35, eats: true, color: '#c8a8e8' },
  { id: 'ambush', name: 'Ambush', need: 'blind', when: (sk) => sk.kind === 'phys' && !!sk.dash, mult: 1.4, color: '#8a8aa8' },
];
export const comboFor = (sk, has) => (sk.kind === 'phys' || sk.kind === 'magic' ? COMBOS.find((c) => c.when(sk) && has(c.need)) : null);

// What a class's summons are. Stats are a share of the caster's. Optional: el, chain, st (what its blow leaves),
// taunt (it stands up taunting), scale (how big its body is drawn). kind 'buff' gives `st` to the nearest friend.
export const SUMMONS = {
  wolf: { name: 'Wolf', model: 'wolf', hp: 0.6, atk: 0.8, move: 5, jump: 2, r: [1, 1], kind: 'phys' },
  skeleton: { name: 'Skeleton', model: 'skeleton', hp: 0.6, atk: 0.75, move: 3, jump: 1, r: [1, 1], kind: 'magic', el: 'shadow' },
  ghoul: { name: 'Ghoul', model: 'ghoul', hp: 0.7, atk: 0.9, move: 4, jump: 2, r: [1, 1], kind: 'phys' },
  slimeling: { name: 'Slimeling', model: 'slime', hp: 0.8, atk: 0.6, move: 3, jump: 2, r: [1, 1], kind: 'magic', el: 'acid' },
  squire: { name: 'Squire Knight', model: 'squire', hp: 0.9, atk: 0.7, move: 3, jump: 1, r: [1, 2], kind: 'phys' },
  whelp: { name: 'Whelp', model: 'whelp', hp: 0.6, atk: 0.9, move: 4, jump: 3, r: [1, 3], kind: 'magic', el: 'fire' },
  turret: { name: 'Gun Turret', model: 'turret', hp: 0.6, atk: 0.8, move: 0, jump: 0, r: [1, 5], kind: 'phys' },
  totem_sear: { name: 'Spitting Post', model: 'totem', hp: 0.5, atk: 0.75, move: 0, jump: 0, r: [1, 4], kind: 'magic', el: 'fire' },
  totem_heal: { name: 'Mending Post', model: 'totem', hp: 0.5, atk: 0.7, move: 0, jump: 0, r: [0, 3], kind: 'heal' },
  // its lightning jumps to two more close by
  totem_storm: { name: 'Thunder Post', model: 'totem', hp: 0.5, atk: 0.85, move: 0, jump: 0, r: [1, 4], kind: 'magic', el: 'storm', chain: 2 },
  // ---- the second eight's ----
  dire_wolf: { name: 'Great Wolf', model: 'wolf', scale: 1.3, hp: 1, atk: 1.1, move: 5, jump: 2, r: [1, 1], kind: 'phys', st: ['bleed', 2, 0.6] },
  skel_mage: { name: 'Skeletal Mage', model: 'skeleton', hp: 0.5, atk: 0.9, move: 3, jump: 1, r: [1, 4], kind: 'magic', el: 'shadow' },
  reaver: { name: 'Skeletal Reaver', model: 'skeleton', scale: 1.3, hp: 1.1, atk: 1.2, move: 3, jump: 1, r: [1, 1], kind: 'phys', taunt: true },
  totem_stone: { name: 'Standing Stone', model: 'totem', scale: 1.2, hp: 1.3, atk: 0.4, move: 0, jump: 0, r: [1, 1], kind: 'phys', taunt: true },
  totem_wind: { name: 'Quickening Post', model: 'totem', hp: 0.5, atk: 0.5, move: 0, jump: 0, r: [0, 3], kind: 'buff', st: ['haste', 2, 1] },
  ooze: { name: 'Ooze Titan', model: 'slime', scale: 1.7, hp: 1.4, atk: 0.8, move: 3, jump: 2, r: [1, 1], kind: 'magic', el: 'acid', taunt: true },
  captain: { name: 'Knight Captain', model: 'squire', scale: 1.15, hp: 1.1, atk: 1, move: 3, jump: 1, r: [1, 2], kind: 'phys' },
  drake: { name: 'Elder Drake', model: 'whelp', scale: 1.5, hp: 0.9, atk: 1.1, move: 4, jump: 3, r: [1, 4], kind: 'magic', el: 'fire', chain: 1, st: ['burn', 2, 0.5] },
  // a post the dead go for first, that emboldens the nearest friend every turn
  totem_great: { name: 'The Great Post', model: 'totem', scale: 1.6, hp: 1.6, atk: 0.6, move: 0, jump: 0, r: [0, 3], kind: 'buff', st: ['might', 2, 1], taunt: true },
  tesla: { name: 'Brass Coil', model: 'turret', hp: 0.6, atk: 0.85, move: 0, jump: 0, r: [1, 4], kind: 'magic', el: 'storm', chain: 2, st: ['shock', 2, 0.6] },
};

export function findSkill(id) {
  if (SPELLS[id]) return SPELLS[id];
  if (TREE_SKILLS[id]) return TREE_SKILLS[id];
  for (const c of Object.values(CLASSES)) for (const s of c.skills) if (s.id === id) return s;
  return null;
}
