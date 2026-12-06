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
    ['Kit', 'My da’s the one by the split pine. He’s got the red scarf. Mam made it and I did the first bit.'],
    ['Kit', 'Mam says he’s not my da now and I’m not to wave. But he looks at the wall. He does. Can you make him lie down? Then Mam could stop going out to look when she thinks I’m asleep.'],
  ], [
    { t: 'kill', kind: 'any', n: 1, poi: 'hollow.splitpine', say: 'Find the man in the red scarf by the split pine and put him down.',
      scene: [
        ['', 'He is by the split pine, as the boy said. He does not look at the wall. He looks at nothing. The scarf is knitted in a child’s first uneven rows at one end and a woman’s even ones at the other.'],
        ['', 'You bring the scarf back. Kit holds it a while, and then gives it to his mother without being told to.'],
        ['Kit', 'Did he say anything?'],
        ['', 'You tell him no. He nods, as if that were the answer he had prepared for.'],
      ], note: 'Put down Kit’s father at the split pine and brought home his scarf.' },
  ], pay(80), 'Kit’s father is lying down.', { giver: 'kit', after: 'm02' }),

  side('h_agnes', 'hollow.well', 'Two of the Sons', [
    ['Dowager Agnes', 'Four sons. Two are in the churchyard and stayed there. Two went into the pines with a woodcutting party in the bad year and came back to the tree line, and they’ve stood there since. Wat and Colm.'],
    ['Dowager Agnes', 'I’m past ninety. I’d like to go knowing they went first. Colm’s got a clasp knife of his father’s. I want it for the box.'],
  ], [
    { t: 'kill', kind: 'any', n: 4, poi: 'hollow.woodline', say: 'Put down Agnes’s two sons, among the woodcutters at the tree line.',
      scene: [
        ['', 'They stand together, as brothers will. The knife is on the younger one’s belt. Its blade has worn thin from honing.'],
        ['Dowager Agnes', 'That’s it. He never could leave an edge alone.'],
        ['Dowager Agnes', 'There. All four where they ought to be. Now I can please myself.'],
      ], note: 'Agnes’s sons Wat and Colm are at rest. She has the knife.' },
  ], pay(120), 'All four of Agnes’s sons are in the ground.', { giver: 'agnes', after: 'm03' }),

  // ---- Frostgate Pass ----
  side('fr_toll', 'frostgate.shrine', 'The Toll of Everything', [
    ['', 'A Karn herdsman is sitting at the Wayside Shrine with a child’s felt boot in his hands.'],
    ['Herdsman', 'The kobolds took the toll off us at the second bend. Everything, they said. I thought they meant the goats. They took the goats, and then they took Sigga. She’s seven.'],
  ], [
    { t: 'kill', kind: 'kobold', n: 6, say: 'Break the kobolds’ toll at the second bend.',
      scene: [
        ['', 'Behind their barricade is a hollow full of sick kobolds laid on goat hides. A small girl with one boot is going among them with a pan of snow water. She looks up, cross at the noise.'],
        ['Sigga', 'You’ve woke the little ones. They only wanted somebody to carry water, and theirs all died, and I said I’d stay till the fever broke.'],
        ['', 'She looks past you at the barricade, and at what is lying in front of it.'],
        ['Sigga', 'Those were the ones who could still walk. They went to the road for help.'],
        ['', 'Nobody answers her. Her father stands with the axe in his hand for a long moment, looking at the bodies.'],
      ],
      choice: { id: 'sigga', title: 'Sigga', sub: 'She is seven, and she gave her word. The fever in the hollow may be catching. Her father is waiting to be told.',
        options: [
          { id: 'stay', name: 'Let her stay until the fever breaks', desc: 'She gave her word, and you have just killed everyone else who could carry water. Her father can stay with her.',
            scene: [['', 'He sets down his axe, takes the other pan, and goes out to the drift to fill it.']],
            note: 'Sigga stayed with the sick kobolds of the pass, and her father with her.' },
          { id: 'home', name: 'Take her home', desc: 'She is seven, and nobody knows what this fever does to a child. Carry her down and leave the kobolds to it.',
            scene: [
              ['', 'He picks her up, pan and all. She kicks him the whole way down to the shrine, and does not speak to him, or to you.'],
              ['', 'Behind you, in the hollow, the kobolds lie on their hides and wait for somebody to bring water.'],
            ], note: 'I sent Sigga home with her father. The sick kobolds were left with nobody to carry water.' },
        ] },
      note: 'The kobolds of the pass took a Karn child to nurse their sick. The ones I killed at the barricade had gone to the road for help.' },
  ], pay(600), 'The toll at the second bend is broken.'),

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
        ['', 'Maren Karn has watched all of it from the big chair, where Brakka’s knife-mark is cut in the arm. She gets up, fills the sixth cup from her own jug, and sets it down in front of him.', 'kchair=maren'],
        ['', 'At the head of the hall the big chair stands empty, with a fur thrown over the seat, kept for Brakka. One of the Karn children fills the sixth cup and carries it down to him, both hands round it.', 'kchair=sit'],
      ], take: 'guest_cup', note: 'The steward of Karn Hold had been laying a table one cup short since the Hold fell.' },
  ], pay(900), 'The table at Karn Hold is laid.'),

  side('kh_wall', 'karnhold.undercroft', 'Walled In', [
    ['', 'Part of the Undercroft has been bricked off, and the bricks have been pushed out from within. On the inner face of the wall, at every height a hand could reach, are tally scratches in fives.'],
    [L, 'A sick ward. They walled their own fevered in, so that the guests above would not take it. Somebody in there counted the days.'],
  ], [
    { t: 'kill', kind: 'plague_knight', n: 5, say: 'Put down the plague knights that came out of the walled ward.',
      scene: [
        ['', 'The last of them has a mason’s trowel through its belt. It bricked the others in, and then went in itself and closed the gap from that side.'],
        ['', 'The tally on the wall stops halfway through a five.'],
      ], note: 'The fevered of Karn Hold were walled into the Undercroft by one of their own, who went in last.' },
  ], pay(900), 'The sick ward of Karn Hold is empty.'),

  // ---- The Deeps ----
  side('dp_lamps', 'deeps.falls', 'The Last Lamp', [
    ['', 'Sunniva’s party each left a light in the falls, by the custom. Counted against her ledger, the row is one lamp short.'],
    ['Leif', 'One of them didn’t get to set theirs down. It’ll be further in.', 'hero:leif'],
  ], [
    { t: 'kill', kind: 'spider', n: 6, say: 'Clear the spiders from the passage to the Bore.' },
    { t: 'find', poi: 'deeps.bore', say: 'Look for the last lamp at the Bore.',
      scene: [
        ['', 'It is at the lip of the Bore, standing upright on a ledge, with a mitten laid beside it. Whoever carried it took the mitten off to work the flint, and set the lamp down, and never struck the light.'],
        ['', 'You strike it. The oil has stood since the Hold fell. It catches at the third spark and burns blue.'],
      ], note: 'Lit the last lamp of Sunniva’s party at the lip of the Bore.' },
  ], pay(1100), 'Every lamp of Sunniva’s party is lit.'),

  side('dp_eggs', 'deeps.nest', 'The Shieldbearers’ Terms', [
    ['', 'A kobold in a mail shirt made for a child steps out with its shield lowered and its other hand open. It points at you, then down a side gallery hung with web, then at a clutch of leathery eggs behind it. It holds up six claws.'],
    ['', 'On a thong round its neck hangs a child’s felt boot. It touches the boot, and points back up the mountain, toward the pass and the second bend.', 'sigga=stay'],
    ['', 'It keeps the shield between you the whole time, and watches your hands, and does not come one step nearer than it must.', 'sigga=home'],
  ], [
    { t: 'kill', kind: 'spider', n: 6, say: 'Kill six of the spiders that raid the kobolds’ clutch.',
      scene: [
        ['', 'The shieldbearer counts the legs you bring. It lays down its shield, face up, and pushes it across to you. There is nothing else in the nest worth giving, and it knows it.'],
        ['', 'You push it back. It considers this for some time. Then it goes to the gallery mouth and moves a stone, and behind the stone is a dry way down that is not on any map of the mine.'],
      ], note: 'The kobolds of the Deeps asked for help in the only words they had, and paid with a road.' },
  ], pay(1100), 'The clutch is safe. The kobolds showed a dry way down.'),

  // ---- The Skyreach ----
  side('sk_goat', 'skyreach.stair', 'The Ones Who Stayed Up', [
    ['Tove', 'The goatmen on the upper steps take a kid from the fold each new moon. We let them. It’s cheaper than fighting. Now they’ve taken my nephew’s dog, and he went up after it, and he’s not old enough to know better.'],
  ], [
    { t: 'kill', kind: 'goatman', n: 5, say: 'Go up the Thousand Steps after the boy.',
      scene: [
        ['', 'The boy is sitting in the goatmen’s shelter with the dog across his knees, unhurt. The walls are hung with Highfold weaving, very old. In a niche is a row of herders’ crooks, and each has a name burned into it.'],
        ['Tove', 'Those are our names. Those are the families that went up to tend the Bell in the first years and never came down.'],
        ['Tove', 'We’ve been paying a kid a month to our own cousins. And calling them beasts.'],
        ['', 'On the steps below, where you came up, the ones you killed lie across the treads. One of them has a crook like the ones in the niche still in its hand.'],
      ],
      choice: { id: 'goats', title: 'The fold and the upper steps', sub: 'The goatmen are Highfold’s own, gone strange beside the Bell. They took a boy’s dog, and the boy after it.',
        options: [
          { id: 'share', name: 'Go on sharing the fold', desc: 'They are kin. Let Highfold keep giving them their kid each new moon, and call it what it is.',
            scene: [['Tove', 'Then they’ll have their kid. I’ll carry it up myself, and say their names when I do. Somebody ought to have been doing that all along.']],
            note: 'Highfold will go on sharing the fold with the goatmen, its own cousins.' },
          { id: 'drive', name: 'Bar the upper gate', desc: 'Kin or not, they took a child’s dog to bring the child. Keep the goats and shut the gate on the steps.',
            scene: [
              ['Tove', 'Cousins. They took the dog to get the boy, and they’d have had him. We’ll bar the upper gate.'],
              ['', 'The boy carries the dog down past the bodies on the steps with his face turned to the wall.'],
            ], note: 'Highfold has barred its upper gate against the goatmen.' },
        ] },
      note: 'The goatmen of the Skyreach are what became of the Highfold families who lived too long beside the Bell. I killed some of them on the steps.' },
  ], pay(1400), 'The boy is home. Highfold knows who lives above it.', { when: '!done:n8' }),

  side('sk_graves', 'skyreach.roost', 'Two Graves on the Roof', [
    ['Gudrun', 'The two who carried the Bell up are buried at the Roost. Founders’ Day’s in a week, and we’ve not laid the wreath since the dragonlings came. They nest on the stones for the warmth.'],
    ['Gudrun', 'The goatmen came down to the fold gate last night on their own feet, and stood, and Tove gave them the kid by hand. First time in my life I’ve seen one close.', 'goats=share'],
    ['Gudrun', 'Something comes down to the upper gate every night since we barred it. Stands there till dawn. Nobody goes to look.', 'goats=drive'],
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
    ['Water-Seller', 'That family comes at dusk. Father, mother, three small. They died of thirst a mile out, in my mother’s day, and still they come with the jar and hold it up. My mother filled it. So do I. It runs out through the crack before they’re back over the dune.'],
    ['Water-Seller', 'I’m not a hard woman. But I’ve living customers, and they won’t queue behind that.'],
  ], [
    { t: 'kill', kind: 'husk', n: 5, say: 'Lay the family down, out past the dune.',
      scene: [
        ['', 'They do not defend themselves. The mother keeps hold of the jar until the end. The water-seller comes out afterwards, walking, with a full skin, and pours it on the sand where they lie.'],
        ['Water-Seller', 'On the house. Tell nobody.'],
      ], note: 'A family that died of thirst had come to the Last Well with a cracked jar every dusk since the water-seller’s mother’s day.' },
  ], pay(600), 'The family with the jar comes no more.'),

  side('gs_door', 'glasssea.ruin', 'Rope Street', [
    ['', 'An old woman is sieving sand at the Buried Gate with a wicker tray. Beside her is a heap of what she has found: hinges, a thimble, half a tile.'],
    ['Sifter', 'Rope Street ran from here to the court. I was born at number nine. I’ve found four and six. If I had my own doorstone I’d know where to sit of an evening.'],
  ], [
    { t: 'kill', kind: 'slinger', n: 4, say: 'Drive the slingers off the line of the old street.' },
    { t: 'find', poi: 'glasssea.court', say: 'Look for the ninth doorstone, toward the Heir’s Court.',
      scene: [
        ['', 'The ninth doorstone has a hollow worn in it by feet and a groove at one side where a child sharpened something, over years. You mark the place with a lance shaft.'],
        ['Sifter', 'That’s my groove. I did that with a nail. My mother smacked me for it.'],
        ['', 'She sits down on the stone with her tray in her lap and looks along a street that is not there.'],
      ], note: 'An old woman of the Glass Sea has her doorstep back.' },
  ], pay(600), 'Number nine, Rope Street, has been found.'),

  // ---- The Warrens ----
  side('wr_rings', 'warrens.throne', 'The Heap', [
    ['Nib', 'Old king took a ring off every dead hand that came through. Back and back, further than anybody’s grandmother. Heap is Nib’s now. Nib doesn’t want it. Goblins don’t wear rings. Wrong knuckles.'],
    ['Nib', 'You. Paid hunter woman’s debt, all of it, good coin. Good customer. Nib remembers.', 'debt=paid'],
    ['Nib', 'You. Broke Nib’s stick. Nib remembers. Still. Rings are rings.', 'debt=broke'],
    ['Nib', 'Names, for your kind. Yes? Take a sack to somebody who reads them.'],
  ], [
    { t: 'talk', npc: 'jamie', zone: 'hollow', poi: 'hollow.well', say: 'Carry a sack of the goblin king’s rings to Jamie the jeweller in the Hollow.',
      scene: [
        ['Jamie', 'Put them down. Gently. D’you know what you’ve brought?'],
        ['Jamie', 'This is a Marrow ring. The Thornby potters. And this is the pair to one in my third tray, that came off a hand in the pines the winter I opened the shop. Husband and wife. I’ve had half of it all this time.'],
        ['Jamie', 'I can put names to a third of these. It’ll take me the winter. Tell the goblin he’s done a decent thing, and I’ll send for the rest.'],
      ], note: 'The goblin king’s heap of rings has gone to the Hollow, to be matched to names.' },
  ], pay(1000, { items: [{ slot: 'ring', rar: 3 }] }), 'Nib’s rings are being read.', { when: 'done:e4', giver: 'nib' }),

  side('wr_diggers', 'warrens.market', 'Small Hands', [
    ['Goblin Broker', 'You bury deep, your kind. We dig it. Salt-road folk pay by the grave. Good work. Honest. Six diggers went down to old cistern for water. Didn’t come up. Graves ordered, nobody digging.'],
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
        ['', 'The entry gives a name, Leda Crane, seamstress, and a date in the first years after the war. Under “duration” the column has been extended across four pages. The last note says only: still responsive. Does not ask any longer.'],
        ['', 'The method of undoing is on the facing page. It is one stitch, cut.'],
      ], give: 'leda_page' },
    { t: 'bring', item: 'leda_page', poi: 'asur.baths', say: 'Go back to the Baths and cut the stitch.',
      scene: [
        ['', 'You say her name to her. The wicker head turns. You cut the stitch under the tag. The figure stands exactly as it stood before, and it is plainly empty.'],
      ], take: 'leda_page', note: 'A seamstress named Leda Crane was kept in a wax figure since the first years after the war. She is out of it.' },
  ], pay(1200), 'Leda Crane has been let go.'),

  side('as_primer', 'asur.archive', 'The Primer', [
    ['', 'On a reading desk in the Archive lies a child’s primer. It teaches the raising of a dead mouse, a lesson to a page, with woodcuts. The owner has written a name inside the cover, and under it a column of earlier owners, each crossed out.'],
  ], [
    { t: 'kill', kind: 'necromancer', n: 5, say: 'Put down the grave callers who studied under the Magister.',
      scene: [
        ['', 'They were his school. He took in orphans of the sand, a few each generation, and taught them the one art he had. The youngest of those you have killed was perhaps fourteen. She had the name from inside the primer’s cover sewn into her collar.'],
        [L, 'He fed them. He taught them their letters. Nobody else ever offered those children anything at all.'],
      ], note: 'The grave callers of Asur were orphans the Magister took in and taught.' },
  ], pay(1200), 'The Magister’s school is closed.'),

  // ---- The Salt Throne ----
  side('st_niche', 'saltthrone.gate', 'A Niche by the Gate', [
    ['Groom', 'The family goes into salt by the gate, each in a niche, and none of them’s ever risen. The rest of us go in the pit behind the stables. We rise. My father’s in the pit. He’s been trying the stable door all week.'],
    ['Groom', 'There’s empty niches. There’s salt in the Brine Cells. I can’t be seen to do it.'],
  ], [
    { t: 'find', poi: 'saltthrone.cells', say: 'Take a measure of salt from the Brine Cells.', give: 'salt',
      scene: [['', 'A measure for a man is a sack the size of a bolster. The sacks stand in rows to the roof, sealed with the house’s mark, and a tally hangs by the door of who is permitted one.']] },
    { t: 'bring', item: 'salt', poi: 'saltthrone.gate', say: 'Salt the old groom into an empty niche.',
      scene: [
        ['', 'You do it at night. He is a small man and the niche was cut for a lord. In the morning Oriel Marrash stops before it on her way out. She looks for some time at the stranger among her ancestors.'],
        ['Oriel', 'That was Wick, who taught me to ride. Leave him.'],
        ['Oriel', 'My steward brought me a paper last week, about the brine and what it cost. I hadn’t read it in my life. I have now.', 'steward=lady'],
        ['Oriel', 'The servants’ hall sent me a paper last week, with every name of theirs this house paid for its brine. They didn’t ask for anything. They didn’t have to.', 'steward=hall'],
        ['Oriel', 'Have the mason cut twenty more.'],
      ], take: 'salt', note: 'An old groom lies in salt among the lords of House Marrash. The lady has ordered more niches cut.' },
  ], pay(1500), 'The servants of the Salt Throne will be salted too.'),

  side('st_magi', 'saltthrone.hall', 'What Keeps It Salted', [
    ['Steward', 'The beast in the loft stays dead because three hired magi renew the brine on it each new moon. That’s the arrangement. They’ve doubled their price. It isn’t paid in coin. Two kitchen girls went up with the last payment and haven’t come down.'],
  ], [
    { t: 'kill', kind: 'evil_wizard', n: 3, say: 'Deal with the three forsworn magi.',
      scene: [
        ['', 'The kitchen girls are in the magi’s chamber, alive, bled white, with glass tubes in their arms. The art has to be drawn out of something now. It no longer comes from the ground.'],
        ['Ismene', 'The Magister knew where it went. You burned the page that said so. This is what people do instead.', 'hero:ismene&asur=burn'],
        ['', 'Among the magi’s papers is the first contract, older than the house’s oldest niche. The price then was one servant a year. The house has paid it every year since.'],
        ['Steward', 'I took them up. The girls, and the ones before. I was told it was the arrangement. I didn’t ask what for.'],
      ],
      choice: { id: 'steward', title: 'The first contract', sub: 'House Marrash has paid for its brine in servants, one a year, for as long as the house has stood. The steward carried each payment up the stair.',
        options: [
          { id: 'lady', name: 'Take it to the lady', desc: 'The house paid it. Put the contract and the steward in front of Oriel Marrash, and let her answer for her house.',
            scene: [['Steward', 'Yes. She should have it from me. I’ll take it up myself, the same stair.']],
            note: 'The steward of the Salt Throne took the magi’s contract to Oriel Marrash himself.' },
          { id: 'hall', name: 'Give it to the servants’ hall', desc: 'It was paid in their sisters and sons. Let them read it first, and decide what to do with it, and with him.',
            scene: [['', 'The steward watches you go down the kitchen stair with the contract. He does not follow.']],
            note: 'I gave the magi’s contract to the servants of the Salt Throne.' },
        ] },
      note: 'House Marrash paid its magi in servants, one a year, as long as the house has stood.' },
  ], pay(1500, { items: [{ slot: 'amulet', rar: 3 }] }), 'The magi are dead. The house knows what it was paying.'),

  // ---- Blackvigil Keep ----
  side('bv_lamps', 'blackvigil.gate', 'Lamps on the Causeway', [
    ['Lamp Woman', 'One lamp on the causeway for each village. My grandmother began it. They’re lit by dusk and out by midnight. The drowned come up and pinch the wicks, very gently, like somebody putting a child’s light out.'],
    ['Lamp Woman', 'I don’t think they mean harm. I think they don’t want to be looked for. But I promised her.'],
  ], [
    { t: 'kill', kind: 'drowner', n: 6, say: 'Keep the causeway through one night, so that the lamps burn until dawn.',
      scene: [
        ['', 'The lamps burn until the sky greys. Out in the fen, where the church towers of the villages stand clear of the water, something answers: a glimmer in one belfry, and then in another.'],
        ['Lamp Woman', 'There’s nobody out there to light those.'],
      ], note: 'The lamps on the causeway burned a whole night. Lights answered from the drowned villages.' },
  ], pay(600), 'The lamps burned until dawn.'),

  side('bv_marks', 'blackvigil.hall', 'Chalk on the Door', [
    ['', 'In the Vigil Hall there is a book of the fever year. Every house in the fen is listed, with a column for the chalk mark put on its door: a cross for sick, a ring for clean. A cross meant the knights came with torches.'],
    ['Clemency', 'There’s too many crosses. I nursed in that fever. It wasn’t in Reddick at all.', 'hero:clemency'],
  ], [
    { t: 'kill', kind: 'plague_knight', n: 4, say: 'Put down the plague knights who carried the torches.' },
    { t: 'find', poi: 'blackvigil.undercroft', say: 'Find the physician’s own notes in the Flooded Stores.',
      scene: [
        ['', 'The physician’s case is on a high shelf. His notes say the fever was in three villages. The book upstairs marks three times as many. Every village added between his list and the fair copy was behind with the Vigil’s grain levy.'],
      ], note: 'The Vigil burned villages for fever that never had it. They were behind with their levy.' },
  ], pay(700), 'The fever book of the Vigil has been read against the physician’s notes.'),

  // ---- The Drowned Vaults ----
  side('dv_deeds', 'vaults.strongroom', 'Title', [
    ['Bryn', 'Deeds to every farm in the fen were lodged here. Farms are under ten feet of water. All the same, there’s families on the high ground would give a year’s eels for the paper. So they can say where they’re from, I reckon.'],
  ], [
    { t: 'kill', kind: 'crab', n: 4, say: 'Clear the crabs from the stair to the Deep Vault.' },
    { t: 'find', poi: 'vaults.deep', say: 'Bring up the deed box from the Deep Vault.',
      scene: [
        ['', 'The box is lead-lined and the deeds are dry. Bryn reads the first one aloud: a house, a byre, three strips in the common field, and a right to cut reed “as far as a man may throw a sickle”.'],
        ['Bryn', 'That’s ours. Saltlow. My people threw the sickle.'],
        ['Bryn', 'You’ve Aldous’s key on you. I saw it. Those gates were opened to drown us. Shut them, and the sea’s kept out, and the fen drains off in a year or two. The farms come up.', 'item:sluice_key'],
        ['Bryn', 'So does whatever’s standing on them. They’ve stood in the water since. They’d be stood in a field.', 'item:sluice_key'],
      ],
      choice: { id: 'fen', title: 'The fen under water', sub: 'The deeds are for farms under ten feet of water. Ser Aldous’s key turns the Vigil’s sluices either way.',
        options: [
          { id: 'leave', name: 'Leave the fen as it is', desc: 'The drowned stand in the water where they fell. Leave them there, and let the families keep their paper for a place under it.',
            scene: [['Bryn', 'Aye. Paper’ll do. They can point at the water and say that’s ours.']] },
          { id: 'drain', name: 'Shut the sluices', when: 'item:sluice_key', desc: 'Close the gates Aldous opened. In a year or two the farms come up out of the water, and so does everyone standing on them.',
            scene: [['Bryn', 'Shut them, then. I’ll show you the wheel.']] },
        ] },
      note: 'The deeds of the drowned farms are out of the vaults.' },
    { t: 'find', poi: 'vaults.sluice', when: 'fen=drain', say: 'Shut the Vigil’s sluices with Ser Aldous’s key.',
      scene: [
        ['', 'The key fits a housing in the floor beside the great wheel. It turns hard, and then all at once. Somewhere below, through the stone, gates the height of a house grind shut against the sea.'],
        ['', 'Nothing seems to change. Bryn stands at the slit window over the fen for an hour, and at the end of it says the water is a finger lower on the post.'],
      ], take: 'sluice_key', note: 'I shut the Vigil’s sluices with Ser Aldous’s key. The fen is draining. The drowned will be left standing in their own fields.' },
  ], pay(900), 'The fen families have their title.'),

  side('dv_wheel', 'vaults.sluice', 'The Wheel', [
    ['', 'At the Sluice a skeleton is chained by one ankle to the great wheel. It is small. Scratched into the iron beside it is a row of stick figures, a tall one and a short one, hand in hand, drawn over and over.'],
  ], [
    { t: 'kill', kind: 'leechmother', n: 3, say: 'Kill the leech mothers nesting in the wheel pit.',
      scene: [
        ['', 'In the pit, under the nest, is a second skeleton, a grown man’s, with the key to the ankle chain in its hand. He was coming back for her when the water came in. He got to within a few yards.'],
        ['', 'You unlock the chain, though there is nobody to free. It seems wrong to leave it fastened.'],
      ], note: 'The sluice keeper’s daughter was chained to the wheel as surety for his obedience. He died four yards short of her with the key.' },
  ], pay(900), 'The chain at the Sluice is unlocked.'),

  // ---- Sporehold ----
  side('sp_mother', 'sporehold.nursery', 'Her Mother', [
    ['Child', 'Have you seen my mam? Her name’s Jenet. Everybody here’s everybody, but I’m still only me, and I can’t find which one she is.'],
  ], [
    { t: 'find', poi: 'sporehold.garden', say: 'Look for a woman named Jenet in the Pale Garden.',
      scene: [
        ['', 'In the Pale Garden a woman’s face is growing out of the wall, eyes shut, calm. When you say the name, every mouth in the room answers together.'],
        ['The Garden', 'Jenet is here. Jenet is very well. Jenet says: tell her to eat her crusts.'],
        ['', 'Then one mouth alone, more slowly, as if the words had to be carried a long way.'],
        ['The Garden', 'Tell her I can see her from here. From all of here.'],
      ] },
    { t: 'go', poi: 'sporehold.nursery', say: 'Tell the child.',
      scene: [
        ['Child', 'She can see me? Now?'],
        ['', 'The child looks round at the walls, which are the same pale stuff in every direction. She waves, uncertainly, at all of them.'],
      ], note: 'A child in Sporehold asked which of them was her mother. All of them answered.' },
  ], pay(1200), 'The child has waved to her mother.', { when: '!sporehold=burn' }),

  side('sp_left', 'sporehold.garden', 'The One Who Left', [
    ['', 'A man is camped at the edge of the Garden, just beyond where the pale growth stops. His left arm is scar from wrist to shoulder.'],
    ['Corwin', 'I cut myself out. Eight years ago. Took most of the skin. I wanted my own thoughts back, and I’ve got them, and they’re poor company.'],
    ['Corwin', 'My wife’s still in there. She had my marriage token on a cord. If I had it, I think I could walk off. I’ve been meaning to walk off since the day I cut.'],
  ], [
    { t: 'find', poi: 'sporehold.heart', say: 'Look for Corwin’s marriage token near the Heart.',
      scene: [
        ['', 'The token is a holed stone on a cord, grown half into the wall. When you take hold of it, a hand you had not seen closes round the cord. Then it opens.'],
      ],
      choice: { id: 'token', title: 'The marriage token', sub: 'Her hand closed on the cord, and then it opened. Corwin is waiting at the edge of the Garden.',
        options: [
          { id: 'taken', name: 'Take it back to Corwin', give: 'token', desc: 'He asked for it. He thinks he can leave if he has it.' },
          { id: 'left', name: 'Leave it in her hand', desc: 'She held on before she let go. Let her keep it, and tell him so.',
            scene: [['', 'You fold the hand closed round the cord again. It stays closed.']] },
        ] } },
    { t: 'bring', item: 'token', poi: 'sporehold.garden', when: 'token=taken', say: 'Take the token back to Corwin.',
      scene: [
        ['Corwin', 'She let go of it. Did she? She held on first, and then let go?'],
        ['', 'He puts it round his neck. He packs his camp. He gets as far as the mouth of the cave, and sits down there instead, facing in.'],
        ['Corwin', 'Further than I’ve got before. I’ll try again tomorrow.'],
      ], take: 'token', note: 'A man who cut himself out of the Sporehold has his marriage token back. He has not managed to leave.' },
    { t: 'go', poi: 'sporehold.garden', when: 'token=left', say: 'Tell Corwin where his token is.',
      scene: [
        ['', 'You tell him that she has it, and that her hand stayed closed on it.'],
        ['Corwin', 'She’s got it. Right. Right. Then I don’t have to carry it.'],
        ['', 'He packs his camp, slowly, and walks out past the cave mouth without stopping, and on down the cave road toward the coast. He does not look back. You watch for that.'],
      ], note: 'Corwin’s wife kept his marriage token in the wall of the Sporehold. He walked out toward the coast.' },
  ], pay(1200), 'Corwin knows where his token is.', { when: '!sporehold=burn' }),

  // ---- The Tidewrack Coast ----
  side('tw_chest', 'tidewrack.light', 'What the Dunmows Took', [
    ['Harl', 'My people showed a false light on this bar for generations. I’ve a shed full of what came ashore. Most’s rotten. One chest I never opened. It’s got a ship’s name on it, and I’ve been afraid it’d have people’s names in it too.'],
  ], [
    { t: 'kill', kind: 'crab', n: 4, say: 'Clear the crabs from Harl’s shed on the strand.' },
    { t: 'find', poi: 'tidewrack.wreck', say: 'Match the chest to its ship, among the wrecks.',
      scene: [
        ['', 'The chest belongs to a coaster whose ribs still stand on the bar. Inside is the master’s muster book: the whole crew, with the port each came from, and beside every name the person to be told.'],
        ['Harl', 'A letter for every name, then. Late. I don’t know if the ports are still there.'],
        ['Harl', 'I’ll write them anyway. Question is what I put at the bottom.'],
      ],
      choice: { id: 'letters', title: 'The bottom of the letter', sub: 'Harl Dunmow is the last of the wreckers. The coast will know whose light it was if he signs.',
        options: [
          { id: 'sign', name: 'Sign them Dunmow', desc: 'They ought to know whose light it was, and who is sorry for it. The coast will know too.',
            scene: [['Harl', 'Dunmow, then. They ought to know who’s sorry. Folk here’ll know as well. Can’t be helped.']] },
          { id: 'unsigned', name: 'Send them unsigned', desc: 'The Dunmows are one old man now. The letters can say what happened without hanging it on him.',
            scene: [['Harl', 'No name. Just the ship, and the man, and where she struck. That’s what they’ll want to know.']] },
        ] },
      note: 'Harl Dunmow, last of a family of wreckers, means to write to the kin of every sailor in the muster book.' },
  ], pay(1400), 'Harl is writing his letters.'),

  side('tw_boats', 'tidewrack.strand', 'Before Full Light', [
    ['Net Mender', 'Fish run at first grey, and the bats hunt at first grey. So the boats go out late and come home light, and we’re a hungry village. My man went out early last spring, because the children were thin. I’ve got his net float. The sea sent that back.'],
    ['Net Mender', 'Harl Dunmow’s been sending letters to the ports, with his own name at the bottom, sorry for his light. Nobody here’ll take his fish now. He leaves it on the steps.', 'letters=sign'],
    ['Net Mender', 'Somebody up at the light’s been sending letters out to the ports, about the old wrecks. No name on them. Nobody’s asked.', 'letters=unsigned'],
  ], [
    { t: 'kill', kind: 'werebat', n: 4, say: 'Kill the werebats that hunt the strand at dawn.',
      scene: [
        ['', 'The next morning the boats go out in the grey, every one.'],
        ['', 'In the last boat, pulling at an oar he has not got the knack of yet, is a man whose left arm is scarred from wrist to shoulder.', 'token=left'],
        ['', 'Clemency watches from the far end of the strand, alone. When you go along the shingle to stand by her, she does not look round.', 'hero:clemency&sporehold=burn'],
        ['Clemency', 'Don’t. I’m watching the boats.', 'hero:clemency&sporehold=burn'],
        ['', 'The net mender stands at the water’s edge with the float in her hand until the boats are hull down. Then she wades in to the knee and sets the float on the water, and lets the ebb have it.'],
      ], note: 'The fishing boats of the Tidewrack went out at first light.' },
  ], pay(1400), 'The boats go out at dawn.'),

  // ---- The Ember Road ----
  side('er_brasses', 'emberroad.camp', 'Brasses', [
    ['Gwen', 'Every hauler’s got a brass on the harness collar with a number. Die in the traces and the Company strikes your number, and that’s your funeral. Five of mine went down on the long grade this year and got up again. I want the brasses back. We read the numbers out at the fire. It’s ours, what there is of it.'],
  ], [
    { t: 'kill', kind: ['cinder', 'slagback'], n: 5, say: 'Take the collar brasses from five dead haulers on the long grade.',
      scene: [
        ['', 'Gwen Pike reads the five numbers at the fire. After each one the gang says a name, all together. The Company never wrote the names down, so the gang has kept them by heart.'],
      ], note: 'Five haulers’ numbers were read at the fire on the Ember Road, and answered with their names.' },
  ], pay(600), 'Five brasses hang in the Haulers’ Camp.'),

  side('er_word', 'emberroad.halt', 'Down Traces', [
    ['', 'A boy of sixteen with a hauler’s shoulders is talking low and fast to four others behind the water butt at Slag Halt. He stops when he sees you. Then he decides something.'],
    ['Joss', 'If the tubs stop, the Forgemaster stops the bread. But if the forge hands stop the same day, he’s got nobody to bake it nor eat it. They don’t know we would. Somebody’s got to walk up and tell them who isn’t in a harness.'],
    ['Joss', 'The Coldiron man read us the Company’s books at the fire. Balance held against burial, under every name. Nobody’s needed talking round since.', 'docked=books'],
  ], [
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Carry word from the haulers to the hands of the Underforge.',
      scene: [
        ['Ilse', 'A boy sent you. Course it was a boy. Everybody old enough to know better’s already tried it and buried somebody.'],
        ['Ilse', 'Tell him this. The casting floor stands idle on the first of the month, from the noon whistle, for one hour. One hour I can answer for. If the tubs stop the same hour, each’ll know the other meant it. Then we’ll see.'],
      ], note: 'The haulers of the Ember Road and the hands of the Underforge have agreed to stop work together, for one hour.' },
  ], pay(700), 'One hour, on the first of the month.'),

  // ---- The Redoubt ----
  side('rd_passes', 'redoubt.muster', 'Without Passes', [
    ['', 'On the Muster Hall floor, under a fallen desk, is a pass. It is stamped and signed, and the space for the bearer’s name is blank. The date is the night of the fire.'],
  ], [
    { t: 'find', poi: 'redoubt.armoury', say: 'Find where the blank pass came from.',
      scene: [
        ['', 'In the Armoury a clerk’s skeleton lies face down with a stamp in its hand and a hole in the back of its skull. Round it, in drifts, are passes, stamped, signed and blank. He was making them as fast as he could ink the stamp.'],
        ['', 'He was shot from behind at his desk. The officer who did it filed a report, which is on the wall: “Clerk Second Class Amery, for issuing instruments without authority.”'],
        ['Florian', 'I knew Amery. He couldn’t add a column to save his life. They kept him on for his pretty hand.', 'hero:florian'],
      ], note: 'On the night of the fire a pass clerk named Amery stamped blank passes by the hundred before he was shot at his desk.' },
  ], pay(900), 'Clerk Amery’s passes have been found.'),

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
    ['Widow', 'That one. They’ve got him as Corran. It was Corren, with an E. Every spring since, I’ve come and looked at it. I asked the Forgemaster once. He said the Company’s record was the record.'],
    ['Dafydd', 'Hers is still up, then. The top rows aren’t. You’ll have seen.', 'hero:dafydd&westbell=recast'],
  ], [
    { t: 'talk', npc: 'ilse', poi: 'foundry.casting', say: 'Ask Ilse Brandt to recast one name plate.',
      scene: [
        ['Ilse', 'One letter. I’ll have to melt the plate for one letter. Yes. Give it here.'],
        ['', 'She casts it that afternoon and carries it up herself. The widow reads it with her finger, twice.'],
        ['Widow', 'With an E. There he is.'],
      ], note: 'A name plate in the Bellows Room was recast to correct one letter.' },
  ], pay(1200), 'Corren, with an E.'),

  side('uf_fire', 'foundry.crucible', 'A Year of Fire', [
    ['Charge Hand', 'The Crucible’s what keeps our dead down. A body that goes in doesn’t come back. With the Forgemaster in it, it’ll burn a year. After that somebody has to feed it, and it won’t burn on coal alone. That was his secret. We all knew it.'],
    ['Charge Hand', 'We’ll find another way or we won’t. For today the charging floor’s thick with slagbacks, and I can’t get a barrow through.'],
  ], [
    { t: 'kill', kind: 'slagback', n: 5, say: 'Clear the slagbacks off the charging floor.',
      scene: [
        ['Charge Hand', 'That’s the floor clear. A year, then. Ilse says bronze remembers heat. She says a bell might hold a place the way that fire does. I don’t follow her. I hope she’s right.'],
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
    [L, 'In ten years each of those is what you have just killed. There is no kind way to say it. Kill them now.'],
  ], [
    { t: 'kill', kind: 'dragonling', n: 4, say: 'Kill the red dragon’s clutch while they are small.',
      scene: [
        ['', 'The last egg hatches while you are about it. The thing that comes out does not fight. It crawls to the nearest warm thing, which is your boot, and goes to sleep there.'],
      ],
      choice: { id: 'clutch', title: 'The last of the clutch', sub: 'It is asleep on your boot. In ten years it will be what lay in the Fire’s Heart.',
        options: [
          { id: 'kill', name: 'Do what you came to do', desc: 'Lisandra is right, and it will not be easier later.',
            scene: [['', 'You do what you came to do. Nobody speaks on the way down.']],
            note: 'Killed the red dragon’s clutch in the Caldera. The last one hatched as I stood over it.' },
          { id: 'spare', name: 'Carry it down', desc: 'The Underforge needs a fire that will not go out, and does not want feeding with the dead. Take it to the Charge Hand.',
            scene: [
              ['', 'You carry it down the mountain in a pot of warm ash. It does not wake.'],
              [L, 'I told you what it will be. I will not say it again.'],
            ], note: 'I spared the last of the red dragon’s clutch, against Lisandra’s word, and carried it down from the Caldera.' },
        ] } },
    { t: 'go', zone: 'foundry', poi: 'foundry.crucible', when: 'clutch=spare', say: 'Take the hatchling to the Charge Hand at the Crucible.',
      scene: [
        ['', 'The Charge Hand looks into the pot for a long time. Then he tips it out on the warm bricks at the edge of the charging floor, where the hatchling turns round twice and goes back to sleep.'],
        ['Charge Hand', 'It’ll want feeding. So does the Crucible. Goats I can find.'],
        ['Charge Hand', 'And when it’s grown, it’s grown. We’ll have had the use of it till then.'],
      ], note: 'The red hatchling sleeps on the charging floor of the Underforge. It may keep the Crucible lit without the dead.' },
  ], pay(1500, { items: [{ slot: 'weapon', rar: 3 }] }), 'The red dragon’s clutch is dealt with.', { when: 'done:w8' }),
];
