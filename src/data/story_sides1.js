// Things asked of the party along the way: the Hollow, and the lands down the four roads. A side quest is met at a
// place (`at`) or from a person (`giver`); its `offer` is what is said as it is taken up.
const L = 'Lisandra';
export const side = (id, at, name, offer, steps, reward, done, x = {}) => {
  const zone = at.split('.')[0];
  return { id, line: 'side', zone, at, name, offer, steps: steps.map((s) => ({ zone, ...s })), reward, done, ...x };
};
const pay = (gold, x = {}) => ({ gold, xp: 0.4, ...x });

export const SIDES1 = [
  // ---- Herrington Hollow ----
  side('h_kit', 'hollow.well', 'Not to Wave', [
    ['Kit', 'My da is the one by the split pine. He has the red scarf. Mam made it.'],
    ['Kit', 'Mam says he is not my da now and I am not to wave. But he looks at the wall. He does. Can you make him lie down? Then Mam could stop coming to look when she thinks I am asleep.'],
  ], [
    { t: 'kill', kind: 'any', n: 3, poi: 'hollow.splitpine', say: 'Find the man in the red scarf at the tree line and put him down.',
      scene: [
        ['', 'He is by the split pine, as the boy said. He does not look at the wall. He looks at nothing. The scarf is knitted in a child’s first uneven rows at one end and a woman’s even ones at the other.'],
        ['', 'You bring the scarf back. Kit holds it a while, and then gives it to his mother without being told to.'],
        ['Kit', 'Did he say anything?'],
        ['', 'You tell him no. He nods, as if that were the answer he had prepared for.'],
      ], note: 'Put down Kit’s father at the split pine and brought home his scarf.' },
  ], pay(80), 'Kit’s father is lying down.', { giver: 'kit', after: 'm02' }),

  side('h_agnes', 'hollow.well', 'Two of the Sons', [
    ['Dowager Agnes', 'Four sons. Two are in the churchyard and stayed there. Two went into the pines with a woodcutting party in the bad year and came back to the tree line, and they have stood there since. Wat and Colm.'],
    ['Dowager Agnes', 'I am ninety-one. I should like to go knowing they went first. Colm has a clasp knife of his father’s. I want it for the box.'],
  ], [
    { t: 'kill', kind: 'any', n: 4, poi: 'hollow.woodline', say: 'Put down Agnes’s two sons, among the woodcutters at the tree line.',
      scene: [
        ['', 'They stand together, as brothers will. The knife is on the younger one’s belt. Its blade has worn thin from honing.'],
        ['Dowager Agnes', 'That is it. He never could leave an edge alone.'],
        ['Dowager Agnes', 'There. Four of four. Now I may please myself.'],
      ], note: 'Agnes’s sons Wat and Colm are at rest. She has the knife.' },
  ], pay(120), 'All four of Agnes’s sons are in the ground.', { giver: 'agnes', after: 'm03' }),

  // ---- Frostgate Pass ----
  side('fr_toll', 'frostgate.shrine', 'The Toll of Everything', [
    ['', 'A Karn herdsman is sitting at the Wayside Shrine with a child’s felt boot in his hands.'],
    ['Herdsman', 'The kobolds took the toll from us at the second bend. Everything, they said. I thought they meant the goats. They took the goats, and then they took Sigga. She is seven.'],
  ], [
    { t: 'kill', kind: 'kobold', n: 6, say: 'Break the kobolds’ toll at the second bend.',
      scene: [
        ['', 'Behind their barricade is a hollow full of sick kobolds laid on goat hides. A small girl with one boot is going among them with a pan of snow water. She looks up, cross at the noise.'],
        ['Sigga', 'You have woken the little ones. They only wanted somebody to carry water. Theirs all died. I said I would stay until the fever broke.'],
        ['', 'Her father stands there a long moment. Then he sets down his axe and goes to fill the other pan.'],
      ], note: 'The kobolds of the pass took a Karn child to nurse their sick. She had agreed to stay.' },
  ], pay(600), 'Sigga will come home when the fever breaks.'),

  side('fr_bird', 'frostgate.bridge', 'A Last Bird', [
    ['Ottar', 'I am next. Look at me. A month, the women say. When I go, there are no birds to take me, and I will get up and walk into my daughter’s tent.'],
    ['Ottar', 'Hesk says there was an egg in the high nest that had not hatched. Wolves are up there after it. One bird would do, for one old man.'],
  ], [
    { t: 'kill', kind: 'werewolf', n: 4, say: 'Drive the wolves off the Eyrie path.' },
    { t: 'find', poi: 'frostgate.eyrie', say: 'Look in the high nest.',
      scene: [
        ['', 'The egg has hatched. The chick is the size of a goose, blind yet, and it has a woman’s chin. Hesk Karn has been climbing up to feed it mutton from his own bowl.'],
        ['Hesk', 'Do not tell them it is me. They would say it is unlucky. One of its kind had me by the hair.'],
        ['Hesk', 'In a year it will be as big as its mother, and it will have to be fed more than mutton. We know that. Ottar says it is a fair bargain. He says the old always paid it.'],
      ], note: 'One harpy chick survives in the Eyrie. The Karn folk are raising it, knowing what it will be.' },
  ], pay(700), 'The Karn folk will have one bird.', { when: 'done:n2' }),

  // ---- Karn Hold ----
  side('kh_cup', 'karnhold.hall', 'The Sixth Cup', [
    ['', 'In the Great Hall a dead steward is laying the high table. He sets six places, and five cups. He looks at the sixth place. He takes everything up again and begins over. He has worn a path in the flagstones.'],
  ], [
    { t: 'find', poi: 'karnhold.undercroft', say: 'Find the sixth guest cup in the Undercroft.',
      scene: [
        ['', 'The cup is in the Undercroft, on a shelf by a pallet, with a spoon in it. Whoever lay sick here was given the guest cup to drink from, and died before it could go back up.'],
      ], give: 'guest_cup' },
    { t: 'bring', item: 'guest_cup', poi: 'karnhold.hall', say: 'Take the cup to the steward.',
      scene: [
        ['', 'You set the cup at the sixth place. The steward looks at it. He straightens it a quarter turn. Then he walks to the foot of the table and sits down on the servants’ bench, and does not get up.'],
      ], take: 'guest_cup', note: 'The steward of Karn Hold had been laying a table one cup short for two hundred years.' },
  ], pay(900), 'The table at Karn Hold is laid.'),

  side('kh_wall', 'karnhold.undercroft', 'Walled In', [
    ['', 'Part of the Undercroft has been bricked off, and the bricks have been pushed out from within. On the inner face of the wall, at every height a hand could reach, are tally scratches in fives.'],
    [L, 'A sick ward. They sealed their own fevered in, so that the guests upstairs would not take it. Somebody in there counted days.'],
  ], [
    { t: 'kill', kind: 'plague_knight', n: 5, say: 'Put down the plague knights that came out of the walled ward.',
      scene: [
        ['', 'The last of them has a mason’s trowel through its belt. It bricked the others in, and then went in itself and closed the gap from that side.'],
        ['', 'The tally stops at forty-one days.'],
      ], note: 'The fevered of Karn Hold were walled into the Undercroft by one of their own, who went in last.' },
  ], pay(900), 'The sick ward of Karn Hold is empty.'),

  // ---- The Deeps ----
  side('dp_lamps', 'deeps.falls', 'Twelve Lamps', [
    ['', 'There are eleven lamps frozen into the falls. Sunniva’s party was twelve, and by the custom each of them left a light.'],
    ['Leif', 'One of them did not get to set theirs down. It will be further in.', 'hero:leif'],
  ], [
    { t: 'kill', kind: 'spider', n: 6, say: 'Clear the spiders from the passage to the Bore.' },
    { t: 'find', poi: 'deeps.bore', say: 'Look for the twelfth lamp at the Bore.',
      scene: [
        ['', 'It is at the lip of the Bore, standing upright on a ledge, with a mitten laid beside it. Whoever carried it took the mitten off to work the flint, and set the lamp down, and never struck the light.'],
        ['', 'You strike it. The oil is two hundred years old. It catches at the third spark and burns blue.'],
      ], note: 'Lit the twelfth lamp of Sunniva’s party at the lip of the Bore.' },
  ], pay(1100), 'Twelve lamps are accounted for.'),

  side('dp_eggs', 'deeps.nest', 'The Shieldbearers’ Terms', [
    ['', 'A kobold in a mail shirt made for a child steps out with its shield lowered and its other hand open. It points at you, then down a side gallery hung with web, then at a clutch of leathery eggs behind it. It holds up six claws.'],
  ], [
    { t: 'kill', kind: 'spider', n: 6, say: 'Kill six of the spiders that raid the kobolds’ clutch.',
      scene: [
        ['', 'The shieldbearer counts the legs you bring. It lays down its shield, face up, and pushes it across to you. There is nothing else in the nest worth giving, and it knows it.'],
        ['', 'You push it back. It considers this for some time. Then it goes to the gallery mouth and moves a stone, and behind the stone is a dry way down that is not on any map of the mine.'],
      ], note: 'The kobolds of the Deeps asked for help in the only words they had, and paid with a road.' },
  ], pay(1100), 'The clutch is safe. The kobolds showed a dry way down.'),

  // ---- The Skyreach ----
  side('sk_goat', 'skyreach.stair', 'The Ones Who Stayed Up', [
    ['Tove', 'The goatmen on the upper steps take a kid from the fold each new moon. We let them. It is cheaper than fighting. Now they have taken my nephew’s dog, and he went up after it, and he is eleven.'],
  ], [
    { t: 'kill', kind: 'goatman', n: 5, say: 'Go up the Thousand Steps after the boy.',
      scene: [
        ['', 'The boy is sitting in the goatmen’s shelter with the dog across his knees, unhurt. The walls are hung with Highfold weaving, very old. In a niche is a row of herders’ crooks, and each has a name burned into it.'],
        ['Tove', 'Those are our names. Those are the families who went up to tend the Bell in the first years and did not come down.'],
        ['Tove', 'We have been paying a kid a month to our own cousins. And calling them beasts.'],
      ], note: 'The goatmen of the Skyreach are what became of the Highfold families who lived too long beside the Bell.' },
  ], pay(1400), 'The boy is home. Highfold knows who lives above it.', { when: '!done:n8' }),

  side('sk_graves', 'skyreach.roost', 'Two Graves on the Roof', [
    ['Gudrun', 'The two who carried the Bell up are buried at the Roost. Founders’ Day is in a week, and we have not been able to lay the wreath in nine years. The dragonlings nest on the stones for the warmth.'],
  ], [
    { t: 'kill', kind: 'dragonling', n: 4, say: 'Clear the dragonlings off the founders’ graves.' },
    { t: 'find', poi: 'skyreach.roost', say: 'Lay Highfold’s wreath at the Roost.',
      scene: [
        ['', 'There are two cairns under the droppings and the shed scale. Between them is a third, very small, that no story in Highfold mentions.'],
        ['', 'You lay the wreath across all three.'],
      ], note: 'There are three graves at the Roost. Highfold only ever spoke of two.' },
  ], pay(1400), 'The wreath is laid.', { when: '!done:n8' }),

  // ---- The Glass Sea ----
  side('gs_credit', 'glasssea.oasis', 'Water on Credit', [
    ['Water-Seller', 'That family comes at dusk. Father, mother, three small. They died of thirst a mile out, in my mother’s day, and still they come with the jar and hold it up. My mother filled it. So do I. It runs out through the crack before they are back over the dune.'],
    ['Water-Seller', 'I am not a hard woman. But I have living customers, and they will not queue behind that.'],
  ], [
    { t: 'kill', kind: 'husk', n: 5, say: 'Lay the family down, out past the dune.',
      scene: [
        ['', 'They do not defend themselves. The mother keeps hold of the jar until the end. The water-seller comes out afterwards, walking, with a full skin, and pours it on the sand where they lie.'],
        ['Water-Seller', 'On the house. Tell nobody.'],
      ], note: 'A family that died of thirst had come to the Last Well with a cracked jar every dusk for forty years.' },
  ], pay(600), 'The family with the jar comes no more.'),

  side('gs_door', 'glasssea.ruin', 'Rope Street', [
    ['', 'An old woman is sieving sand at the Buried Gate with a wicker tray. Beside her is a heap of what she has found: hinges, a thimble, half a tile.'],
    ['Sifter', 'Rope Street ran from here to the court. I was born at number nine. I have found number four and number six. If I had my own doorstone I should know where to sit of an evening.'],
  ], [
    { t: 'kill', kind: 'slinger', n: 4, say: 'Drive the slingers off the line of the old street.' },
    { t: 'find', poi: 'glasssea.court', say: 'Look for the ninth doorstone, toward the Heir’s Court.',
      scene: [
        ['', 'The ninth doorstone has a hollow worn in it by feet and a groove at one side where a child sharpened something, over years. You mark the place with a lance shaft.'],
        ['Sifter', 'That is my groove. I did that with a nail. My mother smacked me for it.'],
        ['', 'She sits down on the stone with her tray in her lap and looks along a street that is not there.'],
      ], note: 'An old woman of the Glass Sea has her doorstep back.' },
  ], pay(600), 'Number nine, Rope Street, has been found.'),

  // ---- The Warrens ----
  side('wr_rings', 'warrens.throne', 'The Heap', [
    ['Nib', 'He took a ring from every dead hand that came through. Two hundred years of rings. Now the heap is mine, and I do not want it. Goblins do not wear rings. We have the wrong knuckles.'],
    ['Nib', 'They are names, are they not? For your kind. Take a sack to somebody who reads them.'],
  ], [
    { t: 'talk', npc: 'jamie', zone: 'hollow', poi: 'hollow.well', say: 'Carry a sack of the goblin king’s rings to Jamie the jeweller in the Hollow.',
      scene: [
        ['Jamie', 'Put them down. Gently. Do you know what you have brought?'],
        ['Jamie', 'This is a Marrow ring. The Thornby potters. And this is the pair to one in my third tray, which came off a hand in the pines eleven years ago. Husband and wife. I have had half of it all this time.'],
        ['Jamie', 'I can put names to a third of these. It will take me the winter. Tell the goblin he has done a decent thing, and that I will send for the rest.'],
      ], note: 'The goblin king’s heap of rings has gone to the Hollow, to be matched to names.' },
  ], pay(1000, { items: [{ slot: 'ring', rar: 3 }] }), 'Nib’s rings are being read.', { when: 'done:e4', giver: 'nib' }),

  side('wr_diggers', 'warrens.market', 'Small Hands', [
    ['Goblin Broker', 'You bury deep, your people. We dig it. Salt-road folk pay us by the grave. Good work. Honest. Six of my diggers went down to the old cistern for water and did not come up, and I have eleven graves ordered.'],
  ], [
    { t: 'kill', kind: 'spider', n: 5, say: 'Clear the spiders from the way to the cistern.' },
    { t: 'find', poi: 'warrens.cistern', say: 'Look for the six diggers at the Cistern.',
      scene: [
        ['', 'Five are wrapped and hung. The sixth is alive behind a grating, very small and very angry, with a spade. It has dug itself a shelf and a drain, and squared the corners.'],
        ['', 'It will not come out until you have cut the other five down and laid them flat. Then it measures each of them with a knotted string, and begins to dig.'],
      ], note: 'One goblin gravedigger survived at the cistern. It buried its fellows before it would leave.' },
  ], pay(900), 'One digger came home. Five have graves of regulation depth.'),

  // ---- Sunken Asur ----
  side('as_forty', 'asur.baths', 'Subject Forty', [
    ['', 'One of the figures in the Baths does not move as the others do. It is a tailor’s dummy of wicker and wax with a brass tag riveted to its chest. It raises one hand, slowly, and points to its own mouth, which is painted on.'],
    [L, 'There is someone in that. He put a living person’s wits into a thing that could not die, to see how long they lasted.'],
  ], [
    { t: 'find', poi: 'asur.sanctum', say: 'Find the Magister’s record of Subject Forty.',
      scene: [
        ['', 'The entry gives a name, Leda Marsh, seamstress, and a date a hundred and sixty years gone. Under “duration” the column has been extended across four pages. The last note says only: still responsive. Does not ask any longer.'],
        ['', 'The method of undoing is on the facing page. It is one stitch, cut.'],
      ], give: 'leda_page' },
    { t: 'bring', item: 'leda_page', poi: 'asur.baths', say: 'Go back to the Baths and cut the stitch.',
      scene: [
        ['', 'You say her name to her. The wicker head turns. You cut the stitch under the tag. The figure stands exactly as it stood before, and it is plainly empty.'],
      ], take: 'leda_page', note: 'A seamstress named Leda Marsh was kept a hundred and sixty years in a wax figure. She is out of it.' },
  ], pay(1200), 'Leda Marsh has been let go.'),

  side('as_primer', 'asur.archive', 'The Primer', [
    ['', 'On a reading desk in the Archive lies a child’s primer. It teaches the raising of a dead mouse, in eleven lessons, with woodcuts. The owner has written a name inside the cover, and under it the names of six earlier owners, each crossed out.'],
  ], [
    { t: 'kill', kind: 'necromancer', n: 5, say: 'Put down the grave callers who studied under the Magister.',
      scene: [
        ['', 'They were his school. He took in orphans of the sand, a few each generation, and taught them the one art he had. The youngest of those you have killed was perhaps fourteen. She had the primer’s seventh name sewn into her collar.'],
        [L, 'He fed them. He taught them their letters. Nobody else in two hundred years offered those children anything at all.'],
      ], note: 'The grave callers of Asur were orphans the Magister took in and taught.' },
  ], pay(1200), 'The Magister’s school is closed.'),

  // ---- The Salt Throne ----
  side('st_niche', 'saltthrone.gate', 'A Niche by the Gate', [
    ['Groom', 'The family goes into salt by the gate, each in a niche, and none of them has ever risen. The rest of us go into the pit behind the stables. We rise. My father is in the pit. He has been trying the stable door for a week.'],
    ['Groom', 'There are empty niches. There is salt in the Brine Cells. I cannot be seen to do it.'],
  ], [
    { t: 'find', poi: 'saltthrone.cells', say: 'Take a measure of salt from the Brine Cells.', give: 'salt',
      scene: [['', 'A measure for a man is a sack the size of a bolster. There are four hundred such sacks, sealed with the house’s mark, and a tally of who is permitted one.']] },
    { t: 'bring', item: 'salt', poi: 'saltthrone.gate', say: 'Salt the old groom into an empty niche.',
      scene: [
        ['', 'You do it at night. He is a small man and the niche was cut for a lord. In the morning Oriel Marrash stops before it on her way out. She looks for some time at the stranger among her ancestors.'],
        ['Oriel', 'That was Pell, who taught me to ride. Leave him. And have the mason cut twenty more.'],
      ], take: 'salt', note: 'An old groom lies in salt among the lords of House Marrash. The lady has ordered more niches cut.' },
  ], pay(1500), 'The servants of the Salt Throne will be salted too.'),

  side('st_magi', 'saltthrone.hall', 'What Keeps It Salted', [
    ['Steward', 'The beast in the loft stays dead because three hired magi renew the brine on it each new moon. That is the arrangement. They have doubled their price. It is not paid in coin. Two kitchen girls went up with the last payment and have not come down.'],
  ], [
    { t: 'kill', kind: 'evil_wizard', n: 3, say: 'Deal with the three forsworn magi.',
      scene: [
        ['', 'The kitchen girls are in the magi’s chamber, alive, bled white, with glass tubes in their arms. The art has to be drawn out of something now. It no longer comes from the ground.'],
        ['', 'Among the magi’s papers is the first contract, two hundred years old. The price then was one servant a year. The house has paid it every year.'],
      ], note: 'House Marrash paid its magi in servants, one a year for two hundred years.' },
  ], pay(1500, { items: [{ slot: 'amulet', rar: 3 }] }), 'The magi are dead. The house knows what it was paying.'),

  // ---- Blackvigil Keep ----
  side('bv_lamps', 'blackvigil.gate', 'Eleven Lamps', [
    ['Lamp Woman', 'One lamp on the causeway for each village. My grandmother began it. They are lit by dusk and out by midnight. The drowned come up and pinch the wicks, very gently, like someone putting a child’s light out.'],
    ['Lamp Woman', 'I do not think they mean harm. I think they do not want to be looked for. But I promised her.'],
  ], [
    { t: 'kill', kind: 'drowner', n: 6, say: 'Keep the causeway through one night, so that the lamps burn until dawn.',
      scene: [
        ['', 'Eleven lamps burn until the sky greys. Out in the fen, where the church towers of the villages stand clear of the water, something answers: a glimmer in one belfry, and then in another.'],
        ['Lamp Woman', 'There is nobody out there to light those.'],
      ], note: 'The eleven lamps on the causeway burned a whole night. Lights answered from the drowned villages.' },
  ], pay(600), 'The lamps burned until dawn.'),

  side('bv_marks', 'blackvigil.hall', 'Chalk on the Door', [
    ['', 'In the Vigil Hall there is a book of the fever year. Every house in the fen is listed, with a column for the chalk mark put on its door: a cross for sick, a ring for clean. A cross meant the knights came with torches.'],
    ['Clemency', 'There are too many crosses. I nursed in that fever. It was never in Reddick at all.', 'hero:clemency'],
  ], [
    { t: 'kill', kind: 'plague_knight', n: 4, say: 'Put down the plague knights who carried the torches.' },
    { t: 'find', poi: 'blackvigil.undercroft', say: 'Find the physician’s own notes in the Flooded Stores.',
      scene: [
        ['', 'The physician’s case is on a high shelf. His notes say the fever was in three villages. The book upstairs marks nine. Between his list and the fair copy, somebody added six, and every one of the six was behind with the Vigil’s grain levy.'],
      ], note: 'The Vigil burned nine villages for fever. Six of them had no fever. They were behind with their levy.' },
  ], pay(700), 'The fever book of the Vigil has been read against the physician’s notes.'),

  // ---- The Drowned Vaults ----
  side('dv_deeds', 'vaults.strongroom', 'Title', [
    ['Bryn', 'The deeds to every farm in the fen were lodged here. The farms are under ten feet of water. All the same, there are families on the high ground who would give a year’s eels to have the paper. I think it is so they can say where they are from.'],
  ], [
    { t: 'kill', kind: 'crab', n: 4, say: 'Clear the crabs from the stair to the Deep Vault.' },
    { t: 'find', poi: 'vaults.deep', say: 'Bring up the deed box from the Deep Vault.',
      scene: [
        ['', 'The box is lead-lined and the deeds are dry. Bryn reads the first one aloud: a house, a byre, three strips in the common field, and a right to cut reed “as far as a man may throw a sickle”.'],
        ['Bryn', 'That is ours. Saltlow. My people threw the sickle.'],
      ], note: 'The deeds of the drowned farms are out of the vaults.' },
  ], pay(900), 'The fen families have their title, to land under water.'),

  side('dv_wheel', 'vaults.sluice', 'The Wheel', [
    ['', 'At the Sluice a skeleton is chained by one ankle to the great wheel. It is small. Scratched into the iron beside it is a row of stick figures, a tall one and a short one, hand in hand, drawn over and over.'],
  ], [
    { t: 'kill', kind: 'leechmother', n: 3, say: 'Kill the leech mothers nesting in the wheel pit.',
      scene: [
        ['', 'In the pit, under the nest, is a second skeleton, a grown man’s, with the key to the ankle chain in its hand. He was coming back for her when the water came in. He got to within four yards.'],
        ['', 'You unlock the chain, though there is nobody to free. It seems wrong to leave it fastened.'],
      ], note: 'The sluice keeper’s daughter was chained to the wheel as surety for his obedience. He died four yards short of her with the key.' },
  ], pay(900), 'The chain at the Sluice is unlocked.'),

  // ---- Sporehold ----
  side('sp_mother', 'sporehold.nursery', 'Her Mother', [
    ['Child', 'Have you seen my mam? Her name is Jenet. Everybody here is everybody, but I am still only me, and I cannot find which one she is.'],
  ], [
    { t: 'find', poi: 'sporehold.garden', say: 'Look for a woman named Jenet in the Pale Garden.',
      scene: [
        ['', 'In the Pale Garden a woman’s face is growing out of the wall, eyes shut, calm. When you say the name, forty mouths in the room answer together.'],
        ['The Garden', 'Jenet is here. Jenet is very well. Jenet says: tell her to eat her crusts.'],
        ['', 'Then one mouth alone, more slowly, as if the words had to be carried a long way.'],
        ['The Garden', 'Tell her I can see her from here. From all of here.'],
      ] },
    { t: 'go', poi: 'sporehold.nursery', say: 'Tell the child.',
      scene: [
        ['Child', 'She can see me? Now?'],
        ['', 'The child looks round at the walls, which are the same pale stuff in every direction. She waves, uncertainly, at all of them.'],
      ], note: 'A child in Sporehold asked which of the forty was her mother. All of them answered.' },
  ], pay(1200), 'The child knows where her mother is. It is everywhere she looks.'),

  side('sp_left', 'sporehold.garden', 'The One Who Left', [
    ['', 'A man is camped at the edge of the Garden, just beyond where the pale growth stops. His left arm is scar from wrist to shoulder.'],
    ['Corwin', 'I cut myself out. Eleven years ago. Took most of the skin. I wanted my own thoughts back, and I have them, and they are poor company.'],
    ['Corwin', 'My wife is still in there. She had my marriage token on a cord. If I had it, I think I could walk off. I have been meaning to walk off for eleven years.'],
  ], [
    { t: 'find', poi: 'sporehold.heart', say: 'Look for Corwin’s marriage token near the Heart.',
      scene: [
        ['', 'The token is a holed stone on a cord, grown half into the wall. When you take hold of it, a hand you had not seen closes round the cord. Then it opens.'],
      ], give: 'token' },
    { t: 'bring', item: 'token', poi: 'sporehold.garden', say: 'Take the token back to Corwin.',
      scene: [
        ['Corwin', 'She let go of it. Did she? She held on first, and then let go?'],
        ['', 'He puts it round his neck. He packs his camp. He gets as far as the mouth of the cave, and sits down there instead, facing in.'],
        ['Corwin', 'Further than I have got before. I will try again tomorrow.'],
      ], take: 'token', note: 'A man who cut himself out of the Sporehold has his marriage token back. He has not managed to leave.' },
  ], pay(1200), 'Corwin got as far as the cave mouth.'),

  // ---- The Tidewrack Coast ----
  side('tw_chest', 'tidewrack.light', 'What the Dunmows Took', [
    ['Harl', 'My people showed a false light on this bar for six generations. I have a shed full of what came ashore. Most is rotten. One chest I never opened. It has a ship’s name on it, and I have been afraid it would have people’s names in it too.'],
  ], [
    { t: 'kill', kind: 'crab', n: 4, say: 'Clear the crabs from Harl’s shed on the strand.' },
    { t: 'find', poi: 'tidewrack.wreck', say: 'Match the chest to its ship, among the wrecks.',
      scene: [
        ['', 'The chest belongs to a coaster whose ribs still stand on the bar. Inside is the master’s muster book: nineteen hands, with the port each came from, and beside every name the person to be told.'],
        ['Harl', 'Nineteen letters, then. Two hundred years late. I do not know if the ports are still there.'],
        ['Harl', 'I shall write them anyway. And sign my own name, Dunmow. They ought to know who is sorry.'],
      ], note: 'Harl Dunmow, last of a family of wreckers, means to write to the kin of nineteen drowned sailors.' },
  ], pay(1400), 'Harl is writing nineteen letters.'),

  side('tw_boats', 'tidewrack.strand', 'Before Full Light', [
    ['Net Mender', 'The fish run at first grey, and the bats hunt at first grey. So the boats go out late and come home light, and we are a hungry village. My man went out early last spring, because the children were thin. I have his net float. The sea sent that back.'],
  ], [
    { t: 'kill', kind: 'werebat', n: 4, say: 'Kill the werebats that hunt the strand at dawn.',
      scene: [
        ['', 'The next morning the boats go out in the grey, all six. The net mender stands on the strand with the float in her hand until they are hull down.'],
        ['', 'Then she wades in to the knee and sets the float on the water, and lets the ebb have it.'],
      ], note: 'The fishing boats of the Tidewrack went out at first light.' },
  ], pay(1400), 'The boats go out at dawn.'),

  // ---- The Ember Road ----
  side('er_brasses', 'emberroad.camp', 'Brasses', [
    ['Gwen', 'Every hauler has a brass on the collar of the harness with a number. Die in the traces, and the Company strikes your number, and that is your funeral. Five of mine went down on the long grade this year and got up again. I want the brasses. We read the numbers out at the fire. It is ours, what there is of it.'],
  ], [
    { t: 'kill', kind: ['cinder', 'slagback'], n: 5, say: 'Take the collar brasses from five dead haulers on the long grade.',
      scene: [
        ['', 'Gwen Pike reads the five numbers at the fire. After each one the gang says a name, all together. The Company never wrote the names down, so the gang has kept them by heart.'],
      ], note: 'Five haulers’ numbers were read at the fire on the Ember Road, and answered with their names.' },
  ], pay(600), 'Five brasses hang in the Haulers’ Camp.'),

  side('er_word', 'emberroad.halt', 'Down Traces', [
    ['', 'A boy of sixteen with a hauler’s shoulders is talking low and fast to four others behind the water butt at Slag Halt. He stops when he sees you. Then he decides something.'],
    ['Joss', 'If the tubs stop, the Forgemaster stops the bread. But if the forge hands stop the same day, he has nobody to bake it or eat it. They do not know we would. Somebody has to walk up and tell them, who is not in a harness.'],
  ], [
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Carry word from the haulers to the hands of the Underforge.',
      scene: [
        ['Ilse', 'A boy sent you. Of course it was a boy. Everybody old enough to know better has already tried it and buried somebody.'],
        ['Ilse', 'Tell him this. The casting floor will stand idle on the first of the month, from the noon whistle, for one hour. One hour I can answer for. If the tubs stop the same hour, each will know the other meant it. Then we shall see.'],
      ], note: 'The haulers of the Ember Road and the hands of the Underforge have agreed to stop work together, for one hour.' },
  ], pay(700), 'One hour, on the first of the month.'),

  // ---- The Redoubt ----
  side('rd_passes', 'redoubt.muster', 'Without Passes', [
    ['', 'On the Muster Hall floor, under a fallen desk, is a pass. It is stamped and signed, and the space for the bearer’s name is blank. The date is the night of the fire.'],
  ], [
    { t: 'find', poi: 'redoubt.armoury', say: 'Find where the blank pass came from.',
      scene: [
        ['', 'In the Armoury a clerk’s skeleton lies face down with a stamp in its hand and a hole in the back of its skull. Round it are three hundred passes, stamped, signed and blank. He was making them as fast as he could ink the stamp.'],
        ['', 'He was shot from behind at his desk. The officer who did it filed a report, which is on the wall: “Clerk Second Class Amery, for issuing instruments without authority.”'],
        ['Florian', 'I knew Amery. He could not add a column to save his life. They kept him on because his hand was pretty.', 'hero:florian'],
      ], note: 'On the night of the fire a pass clerk named Amery stamped three hundred blank passes before he was shot at his desk.' },
  ], pay(900), 'Clerk Amery’s three hundred passes have been found.'),

  side('rd_doors', 'redoubt.span', 'The Inside of the Doors', [
    ['', 'The outer doors of the Redoubt are bronze, twice the height of a man. The outside is smooth. The inside is covered in dents, each the size of a fist.'],
    [L, 'Those were made from this side. By the guards.'],
  ], [
    { t: 'kill', kind: 'armored_giant', n: 3, say: 'Put down the armoured giants on the Long Span.',
      scene: [
        ['', 'Inside the plate, each giant is a dozen guardsmen fused in the heat, still in a rank. Their orders were to hold the door shut. Some of them beat on it to be let out and open it, and others held them back, and the fire took them like that.'],
      ], note: 'The guards of the Redoubt fought each other over whether to open the doors. The fire took both sides.' },
  ], pay(900, { items: [{ slot: 'helm', rar: 3 }] }), 'The Long Span is clear.'),

  // ---- The Underforge ----
  side('uf_plate', 'foundry.bellows', 'Misspelled', [
    ['Widow', 'Row fourteen. They have him as Garrow. It was Garrod, with a D. Forty years I have come and looked at it. I asked the Forgemaster once. He said the Company’s record was the record.'],
  ], [
    { t: 'talk', npc: 'ilse', poi: 'foundry.casting', say: 'Ask Ilse Brandt to recast one name plate.',
      scene: [
        ['Ilse', 'One letter. I shall have to melt the plate for one letter. Yes. Give it here.'],
        ['', 'She casts it that afternoon and carries it up herself. The widow reads it with her finger, twice.'],
        ['Widow', 'With a D. There he is.'],
      ], note: 'A name plate in the Bellows Room was recast to correct one letter.' },
  ], pay(1200), 'Garrod, with a D.'),

  side('uf_fire', 'foundry.crucible', 'A Year of Fire', [
    ['Charge Hand', 'The Crucible is what keeps our dead down. A body that goes in does not come back. With the Forgemaster in it, it will burn a year. After that somebody has to feed it, and it will not burn on coal alone. That was his secret. We all knew it.'],
    ['Charge Hand', 'We will find another way or we will not. For today the charging floor is thick with slagbacks, and I cannot get a barrow through.'],
  ], [
    { t: 'kill', kind: 'slagback', n: 5, say: 'Clear the slagbacks off the charging floor.',
      scene: [
        ['Charge Hand', 'That is the floor clear. A year, then. Ilse says bronze remembers heat. She says a bell might hold a place the way that fire does. I do not understand her. I hope she is right.'],
      ], note: 'The Crucible of the Underforge will burn one more year. After that the forge must find another way to keep its dead down.' },
  ], pay(1200), 'The charging floor is clear.', { when: 'done:w6' }),

  // ---- The Caldera ----
  side('cd_cael', 'caldera.rim', 'Brother Cael', [
    ['', 'Brother Cael’s daybook ends in the middle of a line. The cairn at the Rim has no body under it. He built it for himself, wrote his last page, and walked on down toward the Vents.'],
  ], [
    { t: 'kill', kind: 'goatman', n: 4, say: 'Get past the goatmen on the path to the Vents.' },
    { t: 'find', poi: 'caldera.vents', say: 'Look for Brother Cael at the Vents.',
      scene: [
        ['', 'He is sitting against a rock, facing the shrine, dried by the heat to something like leather. He never rose. Nothing rises this near the Bell. Across his knees is the carrying pole, worn through at the shoulder end.'],
        ['', 'You carry him up to the cairn he built. He weighs very little.'],
      ], note: 'Brother Cael, who carried the western Bell alone, is under his own cairn.' },
  ], pay(1500), 'Brother Cael is buried.'),

  side('cd_clutch', 'caldera.heart', 'Kill Them Small', [
    ['', 'In the ash of the Fire’s Heart, where the red dragon lay, there are four eggs. Three have hatched. The dragonlings are the length of your arm and are already quarrelling over a goat.'],
    [L, 'In ten years each of those is what you have just killed. There is no kind way to say it.'],
  ], [
    { t: 'kill', kind: 'dragonling', n: 4, say: 'Kill the red dragon’s clutch while they are small.',
      scene: [
        ['', 'The fourth hatches while you are about it. It does not fight. It crawls to the nearest warm thing, which is your boot, and goes to sleep there.'],
        ['', 'You do what you came to do. Nobody speaks on the way down.'],
      ], note: 'Killed the red dragon’s clutch in the Caldera. The last one hatched as I stood over it.' },
  ], pay(1500, { items: [{ slot: 'weapon', rar: 3 }] }), 'There will be no dragon in the Caldera.', { when: 'done:w8' }),
];
