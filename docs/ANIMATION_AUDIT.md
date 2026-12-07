# Animation audit: every blow of every class

Every class's blows: the three basic tiers and the eight skills, 17 classes, 187 takes. Each was filmed front and back on the class's bodies in Blender (`tools/blender/takes.py sheet`) and measured, then made over by `tools/blender/punch.py` (the recipe is in its docstring and in docs/MODELS.md section 13) on every bank of the class: both bodies, the recruits wearing it, and `hero_<class>`. What the baked takes had in common: the anticipation was only the three-frame blend in from the stance (the source clip was already at the top of its wind-up), and they idled back to the stance over a second or more, so a blow read as a pose reached and a long wait. After: a real wind-up with a beat at the top, a strike half again as fast that lands at its top speed, a frame or two held on the blow, the upper body turned further and coiled away before the strike, a brisker recovery; none longer than it was, every basic's first blow within half a second.

Measured with `tools/blender/takes.py measure` on each class's `<class>_m` body (the `_f` bodies, the recruits and `hero_<class>` carry the same takes frame for frame and got the same recipe). dur: seconds; hit: the first blow, seconds; peak: the striking tip's top speed about it, m/s; wind: how far the tip travels from the stance before the strike starts, m. Verdicts: **cool** (big, fast, wound up, lands at top speed), **ok**, **weak** (too little motion, no wind-up, floaty or late, a duplicate in its own class, or a mismatch with what the skill says).

Verdicts over the 187: before 69 cool, 83 ok, 35 weak; after 126 cool, 58 ok, 3 weak.

## paladin

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| swing_1 | 1.92 / 0.42 / 12.8 / 0.28 | 1.33 / 0.50 / 27.5 / 0.50 | weak → cool | wind-up was the blend; 1.9 s, mostly idling back |
| swing_2 | 1.04 / 0.54 / 35.1 / 1.11 | 1.04 / 0.50 / 53.8 / 0.91 | ok → cool | before: late blow |
| swing_3 | 1.79 / 0.38 / 36.3 / 1.17 | 1.58 / 0.42 / 39.5 / 1.02 | cool → cool |  |
| sk_smite | 1.88 / 0.46 / 39.4 / 1.49 | 1.88 / 0.75 / 55.0 / 1.73 | weak → cool | the same motion as swing_1 (5 degrees apart). Made over: the mace raised to the sky (radiant spark's raise), then the smite's own blow |
| sk_shield_bash | 1.46 / 0.42 / 26.8 / 1.48 | 1.29 / 0.50 / 28.1 / 1.59 | weak → ok | the blow off its peak and the shield's wind-up a blend; now wound up and landing at speed (a foot 4 cm through the floor as baked) |
| sk_holy_bolt | 1.79 / 0.58 / 3.7 / 0.54 | 1.33 / 0.58 / 8.1 / 0.57 | weak → ok | little motion (a hand thrown out); pushed harder |
| sk_lay_on_hands | 2.58 / 0.75 / 8.1 / 0.87 | 1.46 / 0.71 / 7.7 / 0.96 | ok → ok | 2.6 s kneel; now 1.5 s |
| sk_blessed_light | 3.17 / 0.50 / 26.2 / 0.96 | 1.33 / 0.46 / 29.9 / 1.04 | ok → cool | 3.2 s, floaty; now 1.4 s |
| sk_radiant_spark | 1.29 / 0.58 / 5.1 / 1.32 | 1.21 / 0.54 / 10.7 / 0.47 | ok → cool |  |
| sk_consecration | 2.17 / 0.92 / 17.0 / 1.89 | 1.67 / 0.79 / 20.4 / 1.86 | ok → ok | on the hero body the push would bring the mace into the head: timing only there; after: foot through floor |
| sk_judgment_beam | 1.46 / 0.58 / 23.4 / 1.45 | 1.17 / 0.54 / 41.3 / 1.53 | cool → cool |  |

Staging: fine as it was (smite's pillar, the shield bash's slam, the holy bolt a thrown lance of light).

## ranger

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| shoot_1 | 1.54 / 0.50 / 7.8 / 0.46 | 1.29 / 0.50 / 10.8 / 0.55 | ok → ok | the bow draw (the peak is the bow's tip: little by nature). The shots share one draw, told apart by tilt and timing; the chest's 140-degree turn reads. A bow's blow is the release: the bow is still as the arrow goes, its tip fastest in the draw |
| shoot_2 | 2.25 / 1.21 / 13.4 / 1.09 | 1.29 / 0.50 / 17.0 / 1.01 | ok → ok | late first blow for a basic (1.2 s: a long draw); now half a second. A bow's blow is the release: the bow is still as the arrow goes, its tip fastest in the draw |
| shoot_3 | 2.71 / 0.67 / 15.6 / 1.17 | 2.29 / 0.50 / 19.1 / 1.10 | ok → cool | 2.7 s two-shot; shortened |
| sk_quick_shot | 1.17 / 0.33 / 8.4 / 0.50 | 1.12 / 0.46 / 6.1 / 0.77 | ok → ok | the same draw as pinning shot, quicker. A bow's blow is the release: the bow is still as the arrow goes, its tip fastest in the draw |
| sk_piercing_arrow | 2.29 / 1.08 / 3.2 / 1.46 | 1.83 / 0.88 / 4.1 / 1.61 | ok → ok | drawn all the way back, as the skill says; long by design |
| sk_multishot | 1.71 / 0.67 / 13.2 / 1.13 | 1.50 / 0.63 / 16.5 / 1.19 | ok → cool | before: blow off its speed peak |
| sk_pinning_shot | 1.71 / 0.50 / 10.6 / 0.62 | 1.38 / 0.58 / 10.6 / 0.62 | ok → ok | the same draw as shoot_1, told apart by its aim low. A bow's blow is the release: the bow is still as the arrow goes, its tip fastest in the draw |
| sk_rain_of_arrows | 1.71 / 0.67 / 3.8 / 1.11 | 1.58 / 0.71 / 9.3 / 1.16 | ok → ok | lofted (tilt). A bow's blow is the release: the bow is still as the arrow goes, its tip fastest in the draw |
| sk_net_shot | 1.33 / 0.50 / 22.7 / 1.94 | 1.12 / 0.50 / 19.5 / 1.64 | cool → ok | an overhand throw, not a shot (no frame held on the release now; the peak here is the bow's, the throwing hand's own is 26 m/s on the release). The staging was an arrow, now a weighted bundle on a low arc |
| sk_wolf_pack | 2.50 / 0.75 / 1.6 / 0.39 | 1.50 / 0.62 / 1.8 / 0.38 | ok → ok | a whistle: a summons, calm by nature; after: little motion |
| sk_spike_trap | 1.96 / 0.75 / 2.7 / 0.75 | 1.50 / 0.71 / 3.2 / 0.76 | ok → ok | kneels and sets it |

Staging: net_shot flew as a pale arrow; now a weighted net bundle (an orb of rope colour, a low arc), the root's tendrils on landing.

## wizard

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| bolt_1 | 1.46 / 0.54 / 5.5 / 0.64 | 1.29 / 0.50 / 11.3 / 0.72 | weak → cool | before: late blow, blow off its speed peak |
| bolt_2 | 1.71 / 0.58 / 16.6 / 2.45 | 1.33 / 0.50 / 15.1 / 1.98 | ok → ok | before: late blow; after: blow off its speed peak |
| bolt_3 | 2.17 / 1.08 / 8.5 / 0.96 | 1.29 / 0.50 / 14.9 / 1.01 | weak → ok | before: late blow, blow off its speed peak |
| sk_fire_bolt | 1.12 / 0.33 / 41.7 / 1.94 | 0.96 / 0.38 / 43.8 / 1.97 | cool → cool |  |
| sk_ice_lance | 1.38 / 0.29 / 25.0 / 0.97 | 1.29 / 0.42 / 30.5 / 0.99 | cool → cool |  |
| sk_frost_nova | 1.71 / 0.21 / 29.5 / 1.48 | 1.25 / 0.38 / 18.1 / 0.99 | cool → cool |  |
| sk_teleport | 2.08 / 0.58 / 31.7 / 0.54 | 1.29 / 0.54 / 27.6 / 0.52 | cool → cool |  |
| sk_chain_lightning | 1.79 / 0.54 / 1.6 / 1.49 | 1.38 / 0.58 / 8.7 / 0.48 | weak → ok | before: little motion |
| sk_living_bomb | 1.33 / 0.50 / 18.7 / 0.82 | 1.12 / 0.46 / 22.9 / 0.99 | cool → cool |  |
| sk_meteor | 1.62 / 0.58 / 1.5 / 0.75 | 1.38 / 0.62 / 32.3 / 0.75 | weak → cool | before: little motion |
| sk_blizzard | 2.00 / 0.50 / 18.4 / 1.93 | 1.62 / 0.58 / 32.4 / 2.62 | cool → cool |  |

## necromancer

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| bolt_1 | 1.12 / 0.33 / 6.8 / 0.25 | 1.12 / 0.42 / 8.6 / 0.25 | ok → ok |  |
| bolt_2 | 1.88 / 0.58 / 9.4 / 0.65 | 1.54 / 0.50 / 12.7 / 0.64 | weak → cool | before: late blow, blow off its speed peak |
| bolt_3 | 2.25 / 1.17 / 3.4 / 0.75 | 1.29 / 0.50 / 8.9 / 0.61 | weak → ok | before: little motion, late blow, blow off its speed peak |
| sk_bone_spike | 1.96 / 0.75 / 5.3 / 1.21 | 1.42 / 0.62 / 6.6 / 1.22 | ok → ok |  |
| sk_blood_drain | 1.79 / 0.54 / 8.7 / 0.43 | 1.42 / 0.50 / 13.3 / 0.47 | weak → cool | the same motion as doom; now doom is its own |
| sk_raise_skeleton | 1.96 / 1.08 / 6.0 / 0.89 | 1.71 / 0.83 / 5.1 / 0.90 | ok → ok |  |
| sk_doom | 1.62 / 0.50 / 10.6 / 0.43 | 1.62 / 0.79 / 14.5 / 0.70 | weak → cool | the same motion as blood_drain (11 degrees). Made over: the wand raised over the head (weaken's), then brought down at them |
| sk_weaken | 2.75 / 0.42 / 8.6 / 0.56 | 1.33 / 0.50 / 4.7 / 0.39 | ok → ok | a 2.75 s curse (the wand held up a long while); now 1.3 s. Its piece is doom's raise now too; after: foot through floor |
| sk_bone_armor | 3.17 / 0.50 / 7.4 / 0.65 | 1.38 / 0.50 / 10.0 / 0.65 | ok → cool | before: floaty/long |
| sk_corpse_explosion | 1.92 / 0.42 / 13.4 / 0.72 | 1.46 / 0.42 / 24.9 / 0.97 | cool → cool |  |
| sk_bone_spear | 1.38 / 0.29 / 23.3 / 0.95 | 1.38 / 0.42 / 28.1 / 0.95 | cool → cool |  |

## barbarian

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| swing_1 | 1.33 / 0.42 / 20.5 / 0.81 | 1.25 / 0.50 / 40.9 / 1.37 | ok → cool | before: blow off its speed peak |
| swing_2 | 1.79 / 0.46 / 33.7 / 0.92 | 1.58 / 0.50 / 41.9 / 1.28 | cool → cool |  |
| swing_3 | 2.33 / 0.42 / 35.3 / 1.51 | 2.29 / 0.46 / 58.4 / 1.42 | ok → cool | before: floaty/long |
| sk_bash | 1.38 / 0.42 / 32.5 / 0.86 | 1.38 / 0.50 / 37.0 / 0.86 | cool → cool |  |
| sk_taunt | 2.50 / 0.42 / 14.7 / 0.61 | 1.25 / 0.42 / 17.6 / 0.66 | ok → cool | before: floaty/long |
| sk_leap | 2.08 / 0.58 / 42.0 / 1.68 | 1.42 / 0.58 / 28.6 / 1.52 | cool → cool |  |
| sk_hurl | 1.33 / 0.50 / 35.6 / 1.65 | 1.12 / 0.50 / 41.9 / 1.66 | cool → cool | a throw: no frame held on the release, so the arm whips on through it |
| sk_whirlwind | 2.00 / 0.50 / 41.2 / 1.54 | 1.62 / 0.50 / 51.7 / 1.56 | cool → cool |  |
| sk_executioner | 1.79 / 0.75 / 19.2 / 1.54 | 1.67 / 0.75 / 30.2 / 1.33 | cool → cool |  |
| sk_earthquake | 2.17 / 0.92 / 18.4 / 2.24 | 1.71 / 0.84 / 22.7 / 2.23 | cool → cool |  |
| sk_wrath_of_the_berserker | 3.17 / 0.50 / 14.2 / 0.67 | 1.75 / 0.46 / 16.6 / 0.68 | ok → cool | before: floaty/long |

Staging: The Red Mist (wrath_of_the_berserker, level 24) played as a small self buff: now big (the column, the flash, the shake).

## dragoon

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| thrust_1 | 1.62 / 0.29 / 34.9 / 1.71 | 1.33 / 0.46 / 29.2 / 2.33 | ok → cool | before: blow off its speed peak |
| thrust_2 | 1.71 / 0.58 / 17.0 / 1.86 | 1.33 / 0.50 / 20.0 / 1.77 | ok → cool | before: late blow |
| thrust_3 | 3.29 / 0.42 / 34.6 / 1.64 | 3.12 / 0.50 / 21.7 / 1.55 | weak → ok | a 3.3 s three-thrust combo (cut to 3.1 s: the three blows hold it long); the push is held back on the recruits' bodies; after: floaty/long |
| sk_lance_jab | 1.75 / 0.42 / 26.8 / 1.13 | 1.42 / 0.54 / 20.6 / 2.00 | ok → cool | before: blow off its speed peak |
| sk_twin_thrust | 1.38 / 0.29 / 45.8 / 1.98 | 1.38 / 0.46 / 39.8 / 1.04 | ok → ok | before: blow off its speed peak |
| sk_skewer | 1.79 / 0.38 / 28.5 / 1.86 | 1.58 / 0.50 / 26.2 / 2.32 | ok → cool | before: blow off its speed peak |
| sk_jump | 2.17 / 0.92 / 23.3 / 2.91 | 1.62 / 0.84 / 30.4 / 2.88 | ok → cool | before: blow off its speed peak |
| sk_dragon_dive | 2.08 / 0.58 / 49.4 / 1.66 | 1.54 / 0.58 / 44.0 / 1.40 | cool → cool |  |
| sk_comet_dive | 1.46 / 0.62 / 30.8 / 0.66 | 1.29 / 0.62 / 25.6 / 0.51 | cool → cool |  |
| sk_dragon_breath | 2.67 / 0.33 / 54.0 / 3.09 | 1.29 / 0.38 / 57.9 / 3.11 | ok → cool | before: floaty/long |
| sk_frost_breath | 2.75 / 0.42 / 10.9 / 0.69 | 1.67 / 0.50 / 9.8 / 0.93 | ok → ok | 2.75 s, a long breath held; now 1.7 s |

## totem master

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| bolt_1 | 1.62 / 0.29 / 25.6 / 1.28 | 1.29 / 0.42 / 36.7 / 1.47 | weak → ok | the same motion as hex (8 degrees): now hex is its own (the staff lifted first); after: blow off its speed peak |
| bolt_2 | 1.62 / 0.50 / 22.0 / 0.87 | 1.42 / 0.50 / 20.7 / 0.87 | cool → cool |  |
| bolt_3 | 1.79 / 0.46 / 20.3 / 1.92 | 1.62 / 0.50 / 30.2 / 2.12 | cool → cool |  |
| sk_spirit_strike | 1.12 / 0.33 / 16.7 / 0.76 | 1.08 / 0.38 / 20.4 / 0.96 | cool → cool |  |
| sk_spirit_chain | 1.79 / 0.54 / 3.9 / 0.81 | 1.42 / 0.58 / 4.7 / 0.22 | weak → ok | before: little motion, foot through floor |
| sk_healing_totem | 1.96 / 0.75 / 6.3 / 1.05 | 1.46 / 0.67 / 9.5 / 1.04 | ok → ok |  |
| sk_hex | 1.62 / 0.29 / 19.4 / 0.95 | 1.54 / 0.71 / 19.9 / 1.69 | weak → cool | the same motion as bolt_1 (8 degrees). Made over: the staff lifted high (the thunderhead's), then stabbed at the foe |
| sk_searing_totem | 1.88 / 0.46 / 13.9 / 1.75 | 1.29 / 0.46 / 23.2 / 1.77 | cool → cool |  |
| sk_spirit_walk | 2.08 / 0.58 / 30.6 / 0.55 | 1.29 / 0.54 / 26.2 / 0.53 | cool → cool |  |
| sk_earth_shock | 2.17 / 0.92 / 24.3 / 2.73 | 1.67 / 0.79 / 26.9 / 2.29 | cool → cool |  |
| sk_thunderhead_totem | 1.62 / 0.58 / 1.6 / 1.70 | 1.42 / 0.62 / 34.7 / 1.70 | weak → cool | before: little motion |

## death knight

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| swing_1 | 1.92 / 0.42 / 38.8 / 0.97 | 1.79 / 0.50 / 61.5 / 2.09 | cool → cool |  |
| swing_2 | 1.00 / 0.50 / 45.0 / 2.06 | 1.00 / 0.46 / 73.1 / 2.19 | cool → cool |  |
| swing_3 | 1.46 / 0.58 / 31.3 / 2.02 | 1.17 / 0.50 / 63.1 / 2.10 | ok → cool | before: late blow |
| sk_frost_strike | 1.38 / 0.42 / 38.6 / 1.26 | 1.38 / 0.50 / 43.9 / 1.26 | cool → cool |  |
| sk_death_grip | 1.54 / 0.54 / 6.3 / 0.89 | 1.38 / 0.50 / 9.2 / 1.06 | ok → ok |  |
| sk_death_coil | 1.71 / 0.58 / 50.5 / 1.43 | 1.42 / 0.54 / 32.6 / 1.90 | cool → cool |  |
| sk_icebound_fortitude | 3.17 / 0.50 / 34.7 / 1.43 | 1.33 / 0.46 / 40.4 / 1.42 | ok → cool | before: floaty/long |
| sk_raise_ghoul | 1.96 / 1.08 / 15.2 / 2.19 | 1.46 / 0.83 / 14.9 / 2.19 | cool → cool |  |
| sk_blood_boil | 1.79 / 0.46 / 42.1 / 1.10 | 1.46 / 0.46 / 52.6 / 1.56 | cool → cool |  |
| sk_obliterate | 2.58 / 0.75 / 31.1 / 1.25 | 1.46 / 0.67 / 22.7 / 1.33 | weak → ok | 2.6 s, the blow late and slow off its peak; now 1.5 s, the blow at its top speed |
| sk_remorseless_winter | 2.00 / 0.50 / 51.0 / 1.60 | 1.58 / 0.50 / 62.8 / 1.72 | cool → cool |  |

## arcane sorcerer

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| bolt_1 | 1.12 / 0.33 / 6.1 / 0.39 | 1.12 / 0.42 / 9.0 / 0.49 | ok → ok |  |
| bolt_2 | 1.62 / 0.50 / 7.7 / 0.44 | 1.42 / 0.50 / 10.6 / 0.58 | ok → cool |  |
| bolt_3 | 2.00 / 0.50 / 11.8 / 0.40 | 1.54 / 0.50 / 20.6 / 0.85 | cool → cool |  |
| sk_star_missiles | 1.58 / 0.50 / 2.5 / 0.32 | 1.21 / 0.46 / 5.7 / 0.38 | weak → ok | little motion (a hand flicked); pushed harder, and the push held back on the hero body. One blow in the take for the skill's three stars (the others come 170 ms apart) |
| sk_starlight_step | 2.08 / 0.58 / 32.5 / 0.55 | 1.29 / 0.54 / 27.0 / 0.55 | cool → cool |  |
| sk_moonbeam | 1.88 / 0.58 / 6.9 / 0.32 | 1.58 / 0.58 / 8.3 / 0.32 | ok → ok |  |
| sk_repulse | 1.29 / 0.42 / 5.8 / 0.30 | 1.29 / 0.50 / 6.2 / 0.36 | ok → ok |  |
| sk_falling_star | 1.62 / 0.58 / 1.3 / 0.51 | 1.42 / 0.62 / 5.3 / 0.31 | weak → ok | little motion (a hand raised); pushed harder |
| sk_gravity_well | 3.17 / 0.50 / 4.9 / 0.34 | 1.42 / 0.54 / 12.5 / 0.37 | ok → cool | before: floaty/long |
| sk_black_hole | 2.12 / 0.58 / 12.6 / 0.68 | 1.33 / 0.54 / 12.5 / 0.71 | cool → cool |  |
| sk_supernova | 2.17 / 0.92 / 14.3 / 2.16 | 1.62 / 0.79 / 19.1 / 1.88 | cool → cool |  |

## carrion witch

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| bolt_1 | 1.33 / 0.50 / 17.5 / 0.78 | 1.12 / 0.50 / 23.7 / 0.97 | cool → cool | a throw: no frame held on the release, so the arm whips on through it |
| bolt_2 | 1.12 / 0.33 / 35.2 / 1.76 | 1.12 / 0.42 / 34.4 / 1.63 | ok → ok | before: blow off its speed peak |
| bolt_3 | 1.92 / 0.42 / 29.7 / 1.75 | 1.38 / 0.50 / 28.1 / 2.54 | ok → cool | before: blow off its speed peak |
| sk_rot_bolt | 1.62 / 0.50 / 7.1 / 0.55 | 1.33 / 0.46 / 9.8 / 0.65 | ok → ok |  |
| sk_eye_gouge | 1.88 / 0.83 / 10.2 / 2.28 | 1.46 / 0.71 / 13.8 / 2.38 | cool → cool |  |
| sk_crow_swarm | 2.00 / 0.50 / 20.7 / 1.68 | 1.50 / 0.58 / 28.5 / 1.92 | cool → cool |  |
| sk_puppeteer | 1.71 / 0.58 / 16.7 / 2.42 | 1.33 / 0.54 / 16.8 / 2.17 | cool → cool |  |
| sk_voodoo_doll | 1.62 / 0.29 / 26.9 / 1.52 | 1.25 / 0.38 / 19.4 / 1.61 | cool → cool |  |
| sk_pandemic | 1.79 / 0.46 / 31.6 / 2.38 | 1.58 / 0.54 / 26.2 / 2.47 | cool → cool |  |
| sk_toxic_rain | 1.62 / 0.58 / 1.5 / 0.94 | 1.42 / 0.62 / 32.1 / 0.94 | weak → ok | little motion as baked (1.5 m/s): now 32 m/s, the arms flung up; after: foot through floor |
| sk_nevermore | 2.17 / 0.92 / 18.9 / 3.63 | 1.62 / 0.79 / 23.1 / 3.22 | ok → ok | before: foot through floor |

Staging: eye_gouge ('one crow, with one idea') flew a swarm of nine: now one crow; nevermore ('every crow in the county') flew the same nine as crow_swarm: now twenty.

## bard

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| strum_1 | 1.92 / 0.42 / 6.3 / 0.60 | 1.33 / 0.46 / 9.2 / 0.60 | ok → ok |  |
| strum_2 | 1.88 / 0.58 / 9.4 / 0.42 | 1.54 / 0.50 / 11.8 / 0.46 | weak → cool | before: late blow, blow off its speed peak |
| strum_3 | 1.71 / 0.58 / 15.8 / 1.21 | 1.33 / 0.50 / 16.6 / 1.23 | ok → cool | before: late blow |
| sk_plucked_note | 1.12 / 0.33 / 8.3 / 0.51 | 1.12 / 0.38 / 8.3 / 0.67 | ok → ok |  |
| sk_song_of_swiftness | 2.33 / 0.25 / 3.4 / 0.36 | 1.25 / 0.33 / 2.8 / 0.17 | ok → ok | a calm buff; was 2.3 s, now 1.25 s; still little to it |
| sk_ballad_of_valor | 3.17 / 0.50 / 7.5 / 0.90 | 1.88 / 0.50 / 10.5 / 0.89 | ok → cool | before: floaty/long |
| sk_sound_wave | 1.79 / 0.54 / 1.2 / 0.24 | 1.42 / 0.58 / 1.7 / 0.09 | weak → weak | a strum held at the chest: little motion by nature, and the lute keeps the push off (the hands may come no nearer the trunk); after: foot through floor |
| sk_hymn_of_mending | 3.08 / 0.33 / 12.8 / 0.65 | 1.33 / 0.46 / 13.9 / 0.65 | ok → cool | before: floaty/long |
| sk_encore | 2.75 / 0.42 / 7.7 / 0.46 | 1.38 / 0.50 / 4.6 / 0.29 | ok → ok | 2.75 s, floaty; now 1.4 s |
| sk_lullaby | 1.54 / 0.42 / 8.8 / 0.55 | 1.17 / 0.42 / 9.1 / 0.66 | ok → ok |  |
| sk_anthem_of_heroes | 2.67 / 0.33 / 15.3 / 0.81 | 1.25 / 0.38 / 17.1 / 0.83 | ok → cool | before: floaty/long |

## slime lord

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| swing_1 | 1.92 / 0.42 / 15.4 / 0.44 | 1.33 / 0.50 / 38.7 / 1.03 | cool → cool |  |
| swing_2 | 1.42 / 0.29 / 39.6 / 0.79 | 1.38 / 0.46 / 29.6 / 0.79 | cool → cool |  |
| swing_3 | 3.29 / 0.42 / 19.5 / 1.20 | 3.12 / 0.46 / 29.7 / 1.39 | ok → ok | a 3.3 s three-blow combo (cut to 3.1 s: three blows hold it long); after: floaty/long |
| sk_slime_ball | 1.38 / 0.71 / 31.4 / 1.43 | 1.12 / 0.62 / 30.3 / 1.56 | cool → cool |  |
| sk_engulf | 1.79 / 0.54 / 6.4 / 0.78 | 1.50 / 0.63 / 10.2 / 0.84 | weak → weak | a lunge to swallow: low and slow by nature, the blow off its peak; a foot 4 cm through the floor as baked |
| sk_slimeling | 1.71 / 0.21 / 16.2 / 0.54 | 1.21 / 0.38 / 18.3 / 0.69 | cool → cool |  |
| sk_slime_armor | 3.17 / 0.50 / 29.6 / 0.95 | 1.33 / 0.46 / 33.3 / 1.00 | ok → cool | before: floaty/long |
| sk_body_slam | 2.08 / 0.58 / 48.4 / 1.24 | 1.38 / 0.58 / 44.9 / 1.52 | cool → cool | a foot 2 cm through the floor on landing (in the game gait.js lifts it back onto the floor) |
| sk_bounce | 2.17 / 0.92 / 18.6 / 1.77 | 1.67 / 0.75 / 22.4 / 1.75 | cool → cool |  |
| sk_acid_splash | 1.38 / 0.42 / 33.4 / 0.82 | 1.38 / 0.46 / 38.2 / 1.01 | cool → cool |  |
| sk_devour | 2.29 / 0.42 / 6.5 / 0.43 | 1.33 / 0.46 / 6.4 / 0.61 | ok → ok | before: blow off its speed peak |

## boomerang knight

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| throw_1 | 1.33 / 0.50 / 25.4 / 0.97 | 1.12 / 0.50 / 32.1 / 1.00 | cool → cool | a throw: no frame held on the release, so the arm whips on through it |
| throw_2 | 1.83 / 0.42 / 33.8 / 1.38 | 1.54 / 0.46 / 43.9 / 1.34 | cool → cool |  |
| throw_3 | 1.79 / 0.46 / 21.8 / 0.81 | 1.58 / 0.50 / 26.4 / 0.78 | cool → cool |  |
| sk_boomerang | 1.67 / 0.42 / 14.3 / 0.82 | 1.33 / 0.46 / 14.9 / 0.96 | ok → cool | before: blow off its speed peak |
| sk_ricochet | 1.29 / 0.42 / 17.5 / 1.06 | 1.21 / 0.50 / 35.3 / 1.17 | cool → cool |  |
| sk_twin_rang | 2.50 / 0.42 / 21.0 / 1.45 | 2.29 / 0.46 / 34.6 / 1.30 | ok → cool | before: floaty/long |
| sk_riposte | 1.46 / 0.29 / 9.3 / 0.29 | 1.17 / 0.38 / 11.6 / 0.32 | ok → cool |  |
| sk_swirling_blades | 2.00 / 0.50 / 27.6 / 0.98 | 1.67 / 0.54 / 36.2 / 0.92 | cool → cool |  |
| sk_gust | 1.58 / 0.29 / 7.9 / 0.50 | 1.50 / 0.46 / 4.7 / 0.36 | ok → ok | before: blow off its speed peak |
| sk_typhoon | 2.33 / 0.42 / 24.9 / 1.00 | 2.29 / 0.46 / 35.3 / 1.01 | ok → cool | two blows in the take for the skill's one |
| sk_thousand_cuts | 3.08 / 0.29 / 23.3 / 0.71 | 3.08 / 0.42 / 27.9 / 0.71 | ok → ok | 3.1 s for four cuts (the take has three blows; the fourth comes 170 ms after); after: floaty/long |

## lancer

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| thrust_1 | 1.62 / 0.50 / 19.3 / 0.38 | 1.33 / 0.50 / 24.8 / 0.40 | cool → cool |  |
| thrust_2 | 1.92 / 0.71 / 22.4 / 0.94 | 1.33 / 0.50 / 20.2 / 0.96 | ok → cool | before: late blow |
| thrust_3 | 1.71 / 0.54 / 3.3 / 0.32 | 1.71 / 0.50 / 10.9 / 0.44 | weak → cool | before: little motion, late blow, blow off its speed peak |
| sk_lance_thrust | 1.79 / 0.50 / 20.4 / 0.77 | 1.62 / 0.50 / 25.4 / 0.86 | cool → cool |  |
| sk_shield_slam | 1.46 / 0.42 / 12.7 / 0.61 | 1.33 / 0.50 / 14.2 / 0.78 | weak → ok | before: blow off its speed peak, foot through floor |
| sk_lance_charge | 1.46 / 0.79 / 47.0 / 0.79 | 1.38 / 0.71 / 42.6 / 0.78 | ok → ok | before: foot through floor |
| sk_lance_of_light | 2.08 / 0.50 / 29.6 / 0.97 | 1.38 / 0.46 / 31.7 / 1.04 | cool → cool |  |
| sk_squire_knight | 2.75 / 0.42 / 6.2 / 0.39 | 1.62 / 0.50 / 3.9 / 0.54 | ok → ok | a summons; 2.75 s, now 1.6 s; after: foot through floor |
| sk_hold_the_line | 2.67 / 0.33 / 17.6 / 0.54 | 1.08 / 0.33 / 16.0 / 0.48 | ok → cool | before: floaty/long |
| sk_tower_shield | 1.75 / 0.42 / 3.0 / 0.18 | 1.21 / 0.46 / 4.7 / 0.28 | ok → ok |  |
| sk_bastion_of_ten | 3.17 / 0.50 / 8.7 / 0.73 | 1.92 / 0.50 / 11.6 / 0.78 | ok → cool | before: floaty/long |

## dragon knight

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| swing_1 | 1.42 / 0.29 / 44.5 / 0.31 | 1.38 / 0.46 / 35.8 / 0.42 | cool → cool |  |
| swing_2 | 1.42 / 0.50 / 25.6 / 1.83 | 1.42 / 0.50 / 34.1 / 1.83 | cool → cool |  |
| swing_3 | 1.96 / 0.46 / 30.4 / 1.91 | 1.71 / 0.50 / 33.2 / 1.83 | cool → cool |  |
| sk_flame_slash | 1.67 / 0.42 / 25.5 / 0.73 | 1.33 / 0.46 / 26.7 / 0.82 | cool → cool |  |
| sk_tail_swipe | 1.79 / 0.46 / 38.8 / 1.36 | 1.58 / 0.50 / 49.0 / 1.39 | cool → cool |  |
| sk_fire_breath | 2.67 / 0.33 / 10.7 / 0.80 | 1.17 / 0.42 / 19.0 / 1.33 | ok → cool | before: floaty/long |
| sk_dragon_leap | 2.17 / 0.92 / 19.1 / 2.30 | 1.67 / 0.75 / 15.7 / 2.43 | cool → cool |  |
| sk_dragon_scales | 1.75 / 0.42 / 13.3 / 0.83 | 1.50 / 0.46 / 12.3 / 1.09 | cool → cool |  |
| sk_primal_roar | 2.75 / 0.42 / 21.9 / 1.24 | 1.25 / 0.50 / 13.6 / 0.82 | ok → cool | before: floaty/long |
| sk_summon_whelp | 2.50 / 0.75 / 5.4 / 1.25 | 1.62 / 0.75 / 6.8 / 0.48 | ok → ok | a summons; 2.5 s, now 1.6 s |
| sk_dragon_form | 2.50 / 0.42 / 12.3 / 0.74 | 1.29 / 0.42 / 13.6 / 0.73 | ok → cool | before: floaty/long |

Staging: dragon_form (level 24, the transformation) played as a small self buff: now big (the flame nova, the flash).

## gunner

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| shoot_1 | 1.79 / 0.54 / 2.7 / 0.32 | 1.33 / 0.50 / 4.5 / 0.35 | weak → cool | the pistol barely moved (an aim held): now each shot kicks the arm up about the shoulder and rocks the chest back |
| shoot_2 | 1.29 / 0.21 / 2.7 / 0.27 | 1.29 / 0.42 / 6.4 / 0.28 | weak → cool | as shoot_1 (the four pistol takes were 1-3 degrees apart; the kick and the timing tell them apart now) |
| shoot_3 | 2.12 / 0.50 / 2.7 / 0.32 | 2.08 / 0.50 / 4.5 / 0.35 | weak → cool | as shoot_1, two shots, two kicks |
| sk_pistol_shot | 2.42 / 1.00 / 2.7 / 0.32 | 1.67 / 0.83 / 4.5 / 0.35 | weak → cool | a long, careful aim (2.4 s) and no kick: now 1.7 s, and it kicks |
| sk_buckshot | 1.83 / 0.21 / 2.4 / 0.20 | 1.33 / 0.42 / 7.0 / 0.20 | weak → cool | the kick-back laid him flat on the floor for half a second (moves.py kick_back): cut at the rock back, up again |
| sk_grenade | 1.33 / 0.50 / 19.0 / 0.88 | 1.12 / 0.50 / 23.9 / 0.89 | cool → cool | a throw: no frame held on the release, so the arm whips on through it |
| sk_landmine | 1.96 / 0.75 / 3.8 / 1.01 | 1.54 / 0.71 / 5.0 / 1.02 | ok → ok | kneels and sets it |
| sk_gun_turret | 2.58 / 0.75 / 1.8 / 0.72 | 1.79 / 0.62 / 3.5 / 0.73 | weak → ok | sets the turret down: little motion by nature |
| sk_rail_gun | 3.04 / 1.00 / 2.7 / 0.21 | 1.67 / 0.83 / 5.8 / 0.22 | weak → cool | 3.0 s, and flat on the floor after: cut at the rock back, a bigger kick, 1.7 s |
| sk_bullet_hell | 2.58 / 0.21 / 4.0 / 0.24 | 2.12 / 0.42 / 4.6 / 0.41 | weak → cool | five shots in the take for four in the skill: the fifth (and the long aim after it) cut, 2.6 to 2.1 s; each shot kicks |
| sk_orbital_strike | 1.96 / 0.54 / 4.2 / 0.44 | 1.46 / 0.63 / 5.9 / 0.47 | ok → ok | calls it down: a hand raised; after: blow off its speed peak |

## ninja

| take | before: dur / hit / peak / wind | after: dur / hit / peak / wind | verdict | notes |
|---|---|---|---|---|
| slash_1 | 1.62 / 0.29 / 19.6 / 0.95 | 1.29 / 0.42 / 29.5 / 0.94 | cool → cool |  |
| slash_2 | 2.04 / 0.29 / 17.7 / 1.08 | 2.04 / 0.46 / 13.0 / 1.10 | ok → cool | before: blow off its speed peak |
| slash_3 | 1.58 / 0.42 / 27.9 / 0.81 | 1.58 / 0.46 / 25.6 / 0.83 | cool → cool |  |
| sk_throwing_stars | 2.83 / 0.42 / 10.2 / 0.63 | 2.83 / 0.46 / 11.4 / 0.55 | weak → weak | 2.8 s; the push is dropped (the hero body's hand would come into the head), so only the timing changed; after: floaty/long, blow off its speed peak |
| sk_shadow_step | 2.00 / 0.92 / 15.5 / 1.53 | 1.71 / 0.84 / 11.7 / 1.53 | ok → cool | before: blow off its speed peak |
| sk_smoke_bomb | 1.33 / 0.50 / 23.4 / 0.55 | 1.08 / 0.46 / 30.3 / 0.64 | cool → cool | a throw: no frame held on the release, so the arm whips on through it |
| sk_caltrops | 1.71 / 0.75 / 3.7 / 0.65 | 1.71 / 0.71 / 3.5 / 0.68 | ok → ok |  |
| sk_venom_edge | 1.38 / 0.29 / 12.7 / 0.94 | 1.38 / 0.46 / 10.1 / 0.94 | ok → cool | two blows in the take for the skill's one |
| sk_vanish | 1.75 / 0.50 / 5.5 / 0.33 | 1.54 / 0.58 / 5.8 / 0.36 | ok → ok |  |
| sk_hundred_cuts | 2.54 / 0.29 / 17.8 / 1.10 | 2.54 / 0.42 / 14.3 / 1.05 | ok → ok | three blows in the take for the skill's five (the rest come 170 ms apart); the push halved on the hero body; after: floaty/long |
| sk_last_cut | 1.92 / 0.50 / 9.8 / 0.21 | 1.42 / 0.50 / 10.7 / 0.21 | ok → cool | the finisher was a small crouched cut: pushed as hard as the checks allow (1.8 asked, 0.45 on the hero body), staged now as a heavy shadow slash |

Staging: smoke_bomb left no smoke: now it does; last_cut, a shadow cut, burst into ice shards (shatter): now a heavy shadow slash.

## Totals (187 takes, on the `_m` bodies)

| | before | after |
|---|---|---|
| mean length | 1.93 s | 1.48 s (none longer; 361 s of takes in all, now 276 s) |
| a basic's first blow | 0.21 to 1.21 s | 0.42 to 0.50 s |
| median top speed about the blow | 16.6 m/s | 19.4 m/s (130 faster, 42 slower; see below) |
| blow more than 2 frames off its top speed | 73 | 37 (casts and bows mostly: their fastest is the wind-up, the blow a release) |
| median chest turn | 84 degrees | 94 degrees |
| median wind-up travel | 0.89 m | 0.96 m |
| median jerk out of the stance (`pop`) | 8.5 m/s | 7.6 m/s |

Slower about the blow, and why: a few takes hold a frame on the blow where the baked one swept on through it (barbarian leap 42 to 29 m/s, dragoon thrust_3 35 to 22, death knight death coil 50 to 33 and obliterate 31 to 23, slime lord swing_2 40 to 30); still fast, still landing on their peak. Some casts and calm takes lost a jerk that read as speed (weaken, encore, gust, squire knight, primal roar, frost nova: their old peak was the snap out of the stance). The ninja's slash_2, shadow step and venom edge are pushed less on the hero body (the clearance check).

## What changed

- **Every bank** in `assets/models/clips/mx` (91: the 17 classes' two bodies, the recruits wearing them, `hero_<class>`), every blow of each made over by `tools/blender/punch.py` with its class's one plan (`"punched": 1` on each take; `MX_attack` copied from the basic's first tier).
- **Composed** (`COMPOSE`): paladin smite (radiant spark's raise, then the smite), totem master hex (thunderhead's lift, then the stab), necromancer doom (weaken's raise, then the doom), gunner buckshot and rail gun (cut at the rock back, before the kick-back laid him on the floor), gunner bullet hell (the fifth shot cut: four shots for the skill's four).
- **Recipes** (`RECIPES`): the gunner's shots kick (the arm thrown up about the shoulder, the chest rocked back: 20 degrees, buckshot 24, rail gun 26, bullet hell 12 a shot); throws hold no frame on the release (ranger net shot, barbarian hurl, carrion witch bolt_1, boomerang knight throw_1, ninja smoke bomb, gunner grenade); the ninja's last cut pushed harder (1.8).
- **Held back by the clearance check** (a hand, or what it holds, may come no nearer the trunk or the head than it did; the push halved, then dropped, for that take on every bank of the class): paladin swing_1, swing_2, swing_3, lay on hands (0.5), consecration (0); ranger shoot_2 (0.25), shoot_3, multishot (0.5); wizard fire bolt (0.5); necromancer bolt_1, bolt_2 (0.5), bolt_3, bone spike (0.8 of 1.6); barbarian earthquake (0); dragoon thrust_3 (0.25); totem master bolt_2 (0), bolt_3 (0.5); arcane sorcerer moonbeam (0.5), repulse (0.4 of 1.6), star missiles (0.8 of 1.6); carrion witch bolt_2 (0.25), pandemic (0.5); bard strum_2, plucked note, lullaby (0.25); slime lord bounce (0), swing_3 (0.5); boomerang knight throw_3, boomerang, typhoon, thousand cuts (0.5); dragon knight flame slash (0.5); ninja slash_2 (0.25), slash_3, hundred cuts (0.5), last cut (0.45 of 1.8), throwing stars, shadow step (0); gunner grenade (0.25). Their timing is made over all the same.
- **Staging** (`LOOK` in `src/game/show.js`): net shot a weighted bundle on a low arc (was an arrow); eye gouge one crow (was a swarm of nine); nevermore twenty crows (was nine; a swarm's count is `n` now); smoke bomb leaves its smoke; last cut a heavy shadow slash (was an ice shatter); The Red Mist (wrath of the berserker) and dragon form big (the column, the flash, the shake).
- `src/game/battle.js` is unchanged: it times a blow off the bank's `hits` as before.

## Left as it is

- Calm takes (buffs, summons, a whistle, a trap set) keep little motion: bard song of swiftness and sound wave, ranger wolf pack, gunner gun turret.
- Hit counts that differ between take and skill (the rest come 170 ms apart, as the game does it): star missiles 1 for 3, thousand cuts 3 for 4, hundred cuts 3 for 5, typhoon 2 for 1, venom edge 2 for 1.
- The ranger's shots share one bow draw (five to seven degrees apart), told apart by tilt and timing.
- Combos stay long: slime lord swing_3 (3.1 s), dragoon thrust_3 (3.1 s), boomerang knight thousand cuts (3.1 s), ninja throwing stars (2.8 s).
- A foot 2 to 4 cm through the floor in a few takes as baked (shield bash, toxic rain, engulf, weaken and doom's kneel, sound wave); in the game gait.js lifts a foot that has gone through back onto the floor.
- The ninja's last cut is still smallish on the hero body (the check holds its push to a quarter of what was asked).

## Seeing it again

    python tools/blender/takes.py sheet <class>_m <folder>                  the strips, front ("back" for the back)
    TAKES_MX=<baked banks> python tools/blender/takes.py sheet <class>_m <folder>   the same, as baked
    python tools/blender/punch.py restore <class> <baked banks>; python tools/blender/punch.py apply <class>
