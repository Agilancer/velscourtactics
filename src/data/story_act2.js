// Act II. Beyond the four roads: what became of the bearers who carried the four great bells away, and what each bell
// has been to the people who lived beside it since. Four chains of eight quests, taken in any order, and the peal.
const L = 'Lisandra';
const main = (id, chain, name, after, steps, reward, done, extra = {}) => ({ id, line: 'main', act: 2, chain, name, after, steps, reward, done, ...extra });

// ------------------------------------------------------------------ north: the pass, the hold, the deeps, the Skyreach
const NORTH = [
  main('n1', 'north', 'The Pass', 'm11', [
    { t: 'go', zone: 'frostgate', poi: 'frostgate.shrine', say: 'Go north past the Border Fort, up into Frostgate Pass.',
      scene: [
        ['', 'Past the road’s end the ground climbs for two days. At a wayside shrine with its roof stove in, a few dozen people are camped behind a wall of sledges. They have spears out before you are in bowshot.'],
        ['Maren', 'Close enough. You living?'],
        ['Maren', 'Maren Karn. This is what’s left of the Karn folk on this side. We held the hold up there since before the songs. Now it holds itself, and we sit in the pass and burn the sledges one at a time.'],
        ['Brakka', 'Maren. It’s Brakka. Asa’s girl.', 'hero:brakka'],
        ['Maren', 'Asa’s girl went down to the lowlands knee-high, with the half that left. Look at you. Sit by the fire. You’ll be asked a great deal.', 'hero:brakka'],
        [L, 'We are looking for something that was carried up this road a long time ago. A bell, taller than a man.'],
        ['Maren', 'The Ringers’ Load. It’s in the winter songs. They came to the hold, the hold took them in, and the bell went higher, the songs say. That’s all I can tell you from down here. The hold’s shut to us.'],
        ['Maren', 'And the eyrie over the bridge is shut to you, unless you’re better than we are. The harpies take anything that moves on the span. Their queen’s grown bold since we stopped being able to feed her.'],
      ], note: 'The Karn folk are camped in Frostgate Pass. Their songs remember the bell going up to Karn Hold and higher.' },
    { t: 'find', zone: 'frostgate', poi: 'frostgate.bridge', say: 'Look at the rope bridge over the gorge.',
      scene: [
        ['', 'The rope bridge crosses a gorge with no floor you can see. On the near side is a row of flat stones, each with a bundle on it, wrapped and tied. The bundles are people.'],
        [L, 'They put their dead out for the birds. A body the harpies take does not get up again.'],
        ['', 'One bundle is small, and newer than the others. It is not tied. Whoever laid it there could not finish the knot.'],
        ['Mortimer', 'I’d have done the same, with fewer tools. Leave the knot. It’s not ours to tie.', 'hero:mortimer'],
      ], note: 'The Karn folk lay their dead on stones by the bridge for the harpies. What the birds take does not rise.' },
  ], { gold: 700, xp: 0.5 }, 'The Karn folk remember the bell.'),

  main('n2', 'north', 'The Widow of the Gate', 'n1', [
    { t: 'boss', zone: 'frostgate', say: 'Cross the bridge to the eyrie and deal with the harpy queen.',
      before: [
        ['', 'The eyrie is a shelf of rock, white with droppings and bone. She is the size of a pony, grey at the breast, and she is sitting on a nest lined with grave wrappings. She watches you come with one eye and then the other.'],
        ['', 'Between her feet is a man in a Karn coat. He is alive. He is trying very hard not to move.'],
        [L, 'They have given the birds their dead since before the hold was built. This winter they had too few to give.'],
      ],
      after: [
        ['', 'She falls a long way. The lesser birds go up off the crag all together and do not come down again while you watch.'],
        ['Hesk', 'Hesk Karn. Maren’s boy. I went up to see if the span would bear the sledges, and she had me before I was halfway, and I’ve been on that shelf since yesterday morning, and I didn’t move once.'],
        ['Hesk', 'She wasn’t cruel. She couldn’t tell any more which of us were finished, that’s all.'],
        [L, 'Take him down to his mother. Then somebody will have to tell her about the birds.'],
        ['Hesk', 'I’ll take you to the hold after. I know where the garrison stands. I go up on the ridge every spring and look at them, and Mam says not to, and I do anyway.'],
      ], note: 'The harpy queen of Frostgate is dead. Hesk Karn is alive. The Karn folk have lost the birds that kept their dead from rising.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'helm', rar: 2 }] }, 'Frostgate Pass is open, and its dead have nowhere to go.'),

  main('n3', 'north', 'Guest-Right', 'n2', [
    { t: 'go', zone: 'karnhold', poi: 'karnhold.gate', say: 'Climb to Karn Hold at the head of the valley.',
      scene: [
        ['', 'Karn Hold fills the head of the valley, grey and whole. No smoke rises from any chimney. The gate stands open, and in the gate passage the garrison is drawn up in two ranks, as if for an inspection.'],
        ['Hesk', 'They don’t come out. They stand there till you cross the threshold stone, and then they’re on you, all at once.'],
        ['Brakka', 'My mother’s father’s in that rank. Third from the left. He’s still got his arm-rings on.', 'hero:brakka'],
        [L, 'What are they guarding?'],
        ['Hesk', 'The castellan’s word. He gave guest-right to the bell people, and nobody was to take their load out of his hall while a Karn stood. Then the coughing winter came and every Karn in the hold fell down and got up again, and they’re still keeping it.'],
      ], note: 'Karn Hold’s dead garrison still keeps the castellan’s promise of guest-right to the bell-bearers.' },
    { t: 'find', zone: 'karnhold', poi: 'karnhold.chapel', say: 'Find the garrison chapel inside the hold.',
      scene: [
        ['', 'Six graves lie under the chapel floor, each slab cut with a small bell. Five are dressed stone. The sixth is a hearthstone, laid in a hurry, and the bell on it was scratched with a knife.'],
        ['', 'A child’s mitten lies on the sixth slab. It has been there a very long time.'],
        [L, 'Six bearers, and six graves. So none of them carried it on from here. Someone else did.'],
      ], note: 'All six of the northern bearers are buried in the chapel of Karn Hold. Someone else took the bell on.' },
  ], { gold: 900, xp: 0.5 }, 'The bearers died at Karn Hold. The bell did not stay.'),

  main('n4', 'north', 'The Castellan', 'n3', [
    { t: 'boss', zone: 'karnhold', say: 'Go into the great hall of Karn Hold.',
      before: [
        ['', 'He sits at the high table in mail gone green, a sword laid on the board in front of him. Places are set for six guests at his right hand. The cups are full of dust.'],
        ['The Castellan', 'You crossed my threshold armed. That can be forgiven a stranger once.'],
        ['The Castellan', 'I have guests under this roof. They carry a thing that is not to be touched. I gave my word on it before my household. Say what you want, and I will tell you whether you may have it.'],
        [L, 'Castellan. Your guests are under the chapel floor. Their load left this hall long ago.'],
        ['The Castellan', 'A man may say anything at another man’s table. My word does not rest on what I am told. Stand up, Karns.'],
      ],
      after: [
        ['', 'He goes down beside his chair with one hand still on the table. In the gate passage the ranks fall where they stand, all in the same moment. You hear it from the hall, like a load of slates let go.'],
        ['', 'He says nothing. He is looking at the sixth place.'],
        ['Brakka', 'She took it up. It’s in the songs. Your word was kept.', 'hero:brakka'],
        [L, 'She took it up, Castellan. Your word was kept.', '!hero:brakka'],
        ['', 'His hand slides off the board.'],
        ['', 'A ledger in the undercroft, in a girl’s hand, gives the rest. After the coughing winter the castellan’s daughter, Sunniva, loaded the bell on an ore sledge and took it down through the mine with everyone still on their feet. There were twelve of them. Her last entry is the weight of lamp oil they carried.'],
      ], note: 'The Castellan of Karn Hold is at rest. His daughter Sunniva took the bell down through the mine, twelve of them with a sledge.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'armor', rar: 3 }] }, 'Karn Hold stands empty. The table has been cleared.'),

  main('n5', 'north', 'Under the Mountain', 'n4', [
    { t: 'go', zone: 'deeps', poi: 'deeps.falls', say: 'Follow the mine under Karn Hold down into the Deeps.',
      scene: [
        ['', 'The mine ends and the cave begins. The cold here is wet. A frozen fall hangs the height of a tower, and frozen into it, at the reach of a raised arm, is a row of lamps, each a little higher than the last.'],
        ['Hesk', 'They hung them as they went, so the ones behind would know the way. Only nobody was behind.'],
        [L, 'Count them again as we climb. I want to know how many reached the top.'],
      ], note: 'Sunniva’s party left a row of lamps frozen into the falls of the Deeps.' },
    { t: 'find', zone: 'deeps', poi: 'deeps.nest', say: 'Follow the sledge tracks deeper.',
      scene: [
        ['', 'Sledge tracks, cut in the ice and never thawed. Here they stop. The sledge lies on its side, its runners gnawed. There are four lamps on the wall.'],
        ['', 'From the sledge the tracks go on as footprints, close together and deep. They were carrying it by hand.'],
      ], note: 'The sledge was lost in the Deeps. Four of the twelve went on, carrying the bell.' },
  ], { gold: 1200, xp: 0.5 }, 'Four of twelve were left, and no sledge.'),

  main('n6', 'north', 'The Old Borer', 'n5', [
    { t: 'boss', zone: 'deeps', say: 'Get past whatever made the great round tunnel.',
      before: [
        ['', 'The tunnel is round, smooth as a pipe, and wider than a barn door. It was not dug with tools. Far down it something turns over, and the ice on the walls creaks.'],
        ['Hesk', 'The miners called it the Borer. It liked their fires, so they kept one burning for it at the bottom of the lowest gallery and it stayed down there. Nobody’s kept that fire since before I was born.'],
        ['', 'It has come up to look for one.'],
      ],
      after: [
        ['', 'It lies across the bore, steaming. Beyond it the tunnel climbs toward grey light. On the wall at the mouth hang two lamps, side by side.'],
        [L, 'Two.'],
        [L, 'Twelve went into this mountain with a bell on a sledge. Two walked out of the top of it carrying the thing between them.'],
      ], note: 'The Old Borer is dead. Two of Sunniva’s twelve came out at the top of the mountain with the bell.' },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The way through the mountain is open.'),

  main('n7', 'north', 'Highfold', 'n6', [
    { t: 'go', zone: 'skyreach', poi: 'skyreach.stair', say: 'Climb out of the Deeps onto the Skyreach.',
      scene: [
        ['', 'Above the cave mouth a thousand steps are cut in the mountain. At their foot is a village of stone houses with turf on the roofs. Smoke rises from every chimney. Children stop and stare. They have never seen a stranger.'],
        ['Yrsa', 'You came up through the dark. Then the worm’s dead, or you are. Sit down. You’ll want broth.'],
        ['Yrsa', 'I’m Yrsa. This is Highfold. We’re the children of the two who carried it up, Sunniva Karn and a miner called Odd. They hung it where it would be heard, and built a house under it, and then another.'],
        ['Yrsa', 'Listen.'],
        ['', 'There is a sound, very low. You have been hearing it since the cave mouth and took it for wind. It comes from the top of the stair.'],
        ['Yrsa', 'It hums when the air moves. While it hums, nothing dead comes above the snowline. We bury our people in the ground here and they stay there. I’m told that’s unusual now.'],
        [L, 'It is.'],
      ], note: 'Highfold, a living village on the Skyreach, was founded by the two who carried the bell up. While it hums, their dead stay buried.' },
    { t: 'find', zone: 'skyreach', poi: 'skyreach.belfry', say: 'Climb the Thousand Steps to the High Belfry.',
      scene: [
        ['', 'The High Belfry is four pillars and a slab, open on every side. The Bell of the North hangs in it, green and plain, with no mark on it of any kind. Wound round the pillars and the frame and the bell itself, asleep, with frost on its back, is a black dragon.'],
        ['Yrsa', 'It came when my grandmother was a girl. Hasn’t eaten since. It lies against the bronze the way a dog lies against a stove. We leave it be and it leaves us be.'],
        [L, 'There is something in the metal still, and it can feel it. Nothing else like that is left in the north for it to lie against.'],
        ['Ismene', 'It’s starving, and meat wouldn’t help it. I know that look. I’ve seen it in my own glass.', 'hero:ismene'],
      ], note: 'A black dragon sleeps coiled round the Bell of the North. It came for the warmth in the bronze.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the North hangs over a living village, with a dragon asleep on it.'),

  main('n8', 'north', 'The Bell of the North', 'n7', [
    { t: 'choice', say: 'Yrsa of Highfold wants to speak with you about the bell.',
      scene: [
        ['Yrsa', 'You’ve come for it. I knew when none of you would look at me.'],
        ['Yrsa', 'Take it down and the dead come up the stair. There’s ninety of us. Thirty couldn’t walk the pass in winter. I’m one.'],
        ['Yrsa', 'Six days and the thaw opens the east shoulder, and a sledge can go down it. We could all leave together. Or you go now, with the ones who can keep your pace, and the rest of us sit by our fires. We’ve had two hundred years nobody else had.'],
        [L, 'Every day we wait, the dead grow bolder below. I will not tell you it costs nothing.'],
      ],
      choice: { id: 'highfold', title: 'Highfold and the Bell', sub: 'A village lives under it. Its old cannot walk the pass in winter.',
        options: [
          { id: 'wait', name: 'Wait for the thaw', desc: 'All of Highfold comes down the mountain together. The dead in the lowlands will not be idle while you wait.',
            scene: [
              ['Yrsa', 'Then we’ll pack. I’ll have to show the children how to tie a sledge load. Nobody here’s ever needed to know.'],
              ['Brakka', 'My people did it the other way once. Half went, half stayed. Good to see it done different.', 'hero:brakka'],
            ], note: 'I chose to wait for the thaw, so that all of Highfold could come down together.' },
          { id: 'now', name: 'Take the Bell now', desc: 'Those who can keep up come with you. The old stay by their fires, Yrsa among them.',
            scene: [
              ['Yrsa', 'Then go. Take the young ones.'],
              ['', 'She says nothing else to you. She goes from door to door, telling each house which of them will be staying.'],
              ['Brakka', 'This is how the Karn were halved. I was small. I remember who was left on the wall.', 'hero:brakka'],
            ], note: 'I chose to take the Bell at once. Highfold’s old stayed behind.' },
        ] } },
    { t: 'wait', days: 6, when: 'highfold=wait', dread: 14, say: 'Wait at Highfold for the thaw to open the east shoulder. Rest, and the days will pass.',
      scene: [['', 'On the sixth morning water is running under the snow of the east shoulder. Highfold has its sledges loaded. The old sit in chairs lashed to runners, wrapped to the eyes.']] },
    { t: 'boss', zone: 'skyreach', say: 'Take the Bell of the North from the High Belfry.',
      before: [
        ['', 'It wakes when the first rope goes round the bell. It does not roar. It lifts its head and looks at the rope, and then at you, and sets one foot on the frame.'],
        [L, 'It will not let go of the last warm thing in the world. I do not blame it.'],
      ],
      after: [
        ['', 'The dragon lies along the stair with its head on the top step. Snow is already settling on it. In the belfry the Bell turns a little on its bearings, and the hum goes on, lower.'],
        ['', 'All of Highfold goes down the east shoulder behind the sledge. The old are carried in their chairs. At the last turn Yrsa has them stop, so that she can look at the roofs.', 'highfold=wait'],
        ['', 'The young go down the east shoulder behind the sledge. The old stand at the foot of the stair to watch them go. Nobody on either side calls out. Smoke is still rising from the chimneys when the mountain hides them.', 'highfold=now'],
        [L, '{bells}.'],
      ], give: 'bell_north', set: { bell_north: 1 }, banter: 'bell', note: 'The Bell of the North is on its way down to the Hollow.' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'The Bell of the North is recovered.'),
];

// ------------------------------------------------------------------ east: the Glass Sea, the Warrens, Asur, the Salt Throne
const EAST = [
  main('e1', 'east', 'The Glass Sea', 'm11', [
    { t: 'go', zone: 'glasssea', poi: 'glasssea.oasis', say: 'Go east past the Dry Court, out onto the Glass Sea.',
      scene: [
        ['', 'East of the Dry Court the sand turns to glass. It lies in sheets and blisters to the horizon, green where it is thick, and it rings underfoot. One well stands in it, ringed with a mud wall. Beside the well a string of camels is kneeling.'],
        ['Idris', 'Peace on you. Idris Tal, of the salt road. Water’s two coppers the skin. She sets the price. I only carry it.'],
        ['Idris', 'The lady who holds this well came out of the west thirty years ago with three hundred people, looking for water. She found it. It’s the only water for a long week in any direction. She doesn’t sell it. She rations it, and her own people come first.'],
        ['Idris', 'Her people are dead, you understand. They stand in ranks by the Buried Gate. Every morning they’re given their measure, and it runs through them into the sand. I’ve watched it. I pay my two coppers for what’s left.'],
        ['Rodrigo', 'The Infanta. She wouldn’t drink till the last of the household had. I saw her do it at the Court when she was a girl.', 'hero:rodrigo'],
        [L, 'We are looking for something that went east on this road a long time ago. It was heavy, and it took several people to carry it.'],
        ['Idris', 'The salt road remembers a heavy thing sold twice. Once at Asur, once at the Salt Throne. I can tell you the road. I can’t take you past the Gate. She opens it to caravans in her own time, and she hasn’t opened it this season.'],
      ], note: 'The Dry King’s daughter holds the only well in the Glass Sea, and rations its water to her dead. The salt road says what the bearers carried was sold at Asur, and again at the Salt Throne.' },
  ], { gold: 700, xp: 0.5 }, 'What the bearers carried was sold twice on the salt road.'),

  main('e2', 'east', 'The Heir', 'e1', [
    { t: 'boss', zone: 'glasssea', say: 'Go to the Heir’s court by the Buried Gate.',
      before: [
        ['', 'She wears her father’s colours over armour fitted to a younger woman. The ranks behind her hold out empty cups. She has a dipper in her hand, and she finishes pouring before she looks up.'],
        ['The Heir', 'You’re from the west. You’ve the Court’s dust on you.'],
        ['The Heir', 'I led three hundred out of my father’s house because he wouldn’t. I found them water. They died in sight of it, of the walk. I’ve given them their measure every day since. They were promised it.'],
        ['', 'You hold out the ring.', 'item:seal_ring'],
        ['The Heir', 'So he’s dead. He sent this, or you took it. It doesn’t matter which. It means I’m queen of a well.', 'item:seal_ring'],
        ['The Heir', 'A queen doesn’t leave her people thirsty. Stand away from the water.', 'item:seal_ring'],
        ['The Heir', 'Does my father still sit?', '!item:seal_ring'],
        [L, 'No, lady. He has been put down.', '!item:seal_ring'],
        ['The Heir', 'Then there’s nobody left to say I was wrong to go. Stand away from the water.', '!item:seal_ring'],
      ],
      after: [
        ['', 'She goes down on the rim of the well with the dipper still in her fist. The ranks do not fall. They wait with their cups out.'],
        ['The Heir', 'Nobody ever came from the west for them. Not once. Not one of you. And you come to get past.'],
        ['', 'You work the dipper out of her fingers, fill it, and go down the line. It takes an hour. When the last cup has been filled and has run out into the sand, they lie down in their ranks, every one of them, and the Buried Gate is only a gate.'],
        ['', 'The ring is on her hand. Nobody saw her put it on.', 'item:seal_ring'],
        ['Rodrigo', 'She asked me to come, and I said I had my post. I’ve just poured water for the ones who said yes.', 'hero:rodrigo'],
      ], take: 'seal_ring', note: 'The Heir is dead at her well. I gave her people their last measure, and they lay down.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'amulet', rar: 2 }] }, 'The Buried Gate is open.'),

  main('e3', 'east', 'The Thieves’ Market', 'e2', [
    { t: 'go', zone: 'warrens', poi: 'warrens.market', say: 'Go down through the Buried Gate into the Warrens.',
      scene: [
        ['', 'Under the Gate the passage drops into warm dark and the smell of lamp fat. The goblins keep a market here. Blankets on the ground, and on the blankets rings, teeth, buckles, spectacles, a child’s shoe. Each lot has a pebble on it with a price scratched in.'],
        ['Nib', 'Buying? Selling? No looking. Looking’s a copper.'],
        ['Nib', 'Want the old city. Everybody tall wants old city. Way’s through King’s heap, and King takes toll. Ring a head, off a dead hand. Not bought here. He smells bought.'],
        ['Nib', 'Don’t look so. Your dead walk about with gold on fingers. Our young need bread. Ring for bread. Fair.'],
        [L, 'What became of the bell that came this way?'],
        ['Nib', 'Too big to carry, too loud to hide. Grandmothers say tall ones in grey brought it through, with help. Paid in bronze nails. Still got the nails. Good nails.'],
      ], note: 'The goblins of the Warrens helped the bearers through, long ago. Their king takes a toll of rings from dead hands.' },
    { t: 'kill', kind: 'any', n: 6, zone: 'warrens', say: 'Take six rings from the dead of the Warrens, for the King’s toll.' },
  ], { gold: 900, xp: 0.5 }, 'Six rings for the toll.'),

  main('e4', 'east', 'King Under the Sand', 'e3', [
    { t: 'boss', zone: 'warrens', say: 'Bring the toll to the King at the Heap.',
      before: [
        ['', 'The Heap is a hill of grave goods as high as a house. On top of it, in a nobleman’s chair with the legs sawn short, sits a goblin in a breastplate made for a boy.'],
        ['King Under the Sand', 'Toll.'],
        ['', 'You set down the rings. He does not look at them.'],
        ['King Under the Sand', 'These from my own halls. Killed in my halls, to pay me. Call that toll?'],
        ['King Under the Sand', 'Hill full of mouths, mine. Tall ones’ world ended. Ours didn’t. Not too proud to dig. Now you come through for last thing in the east worth having, and want me to move my chair.'],
        ['King Under the Sand', 'No.'],
      ],
      after: [
        ['', 'He slides down the Heap on his back and fetches up against a chest of spoons. The goblins watching from the galleries do not come down. One of them begins, very quietly, to pick the rings back up.'],
        ['King Under the Sand', 'Road to old city’s behind the chair. Always was.'],
        ['King Under the Sand', 'Tell them hill’s Nib’s now. She can count.'],
      ], note: 'The goblin king is dead. He left his hill to the broker Nib.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The way to Asur is open.'),

  main('e5', 'east', 'Sunken Asur', 'e4', [
    { t: 'go', zone: 'asur', poi: 'asur.archive', say: 'Go on from the Warrens into the cellars of Sunken Asur.',
      scene: [
        ['', 'Asur was a city of scholars. The sand took the streets, and the cellars are what is left. In the Archive the shelves still stand. At every desk a dead clerk sits copying from one book into another. When the copy is finished it is carried to the far end of the room, and the copying begins again.'],
        ['', 'A page lies where it fell. It is a bill of sale. One bell of the old casting, received from its bearers in exchange for shelter, and sold some years later to House Marrash of the Salt Throne for salt, by the cartload. The seller signs himself Magister Corvane.'],
        ['Ismene', 'Corvane. I learned my first working from a Corvane primer. The preface says its author hoped to live to see the art come back. I’d always assumed he hadn’t.', 'hero:ismene'],
        [L, 'They sheltered here in good faith, and he sold what they carried.'],
      ], note: 'A Magister Corvane of Asur took the eastern bell from its bearers and sold it to House Marrash of the Salt Throne.' },
    { t: 'find', zone: 'asur', poi: 'asur.baths', say: 'Look further into Asur.',
      scene: [
        ['', 'The baths are dry. In the great pool lie bodies in rows, more than you can count from the edge, each tagged at the wrist. The tags are numbered and dated in the same hand as the bill of sale. The oldest dates are older than anyone now living. The newest is last month.'],
        ['', 'Each tag also carries a single word of result. On most it is the word for nothing. On a few, the word for warm. The newest tag says he was nearly there.'],
      ], note: 'Someone in Asur has been raising the dead and recording the results for longer than anyone alive has lived.' },
  ], { gold: 1200, xp: 0.5 }, 'The Magister is still at work.'),

  main('e6', 'east', 'The Magister', 'e5', [
    { t: 'boss', zone: 'asur', say: 'Find Magister Corvane in his sanctum.',
      before: [
        ['', 'He is very thin and very clean. He does not get up from his desk. A dead girl of about twelve lies on the slab beside him with her hands folded. He has two fingers on her wrist, as a physician would.'],
        ['The Magister', 'A moment. I am counting.'],
        ['The Magister', 'No. Nothing. Thank you for waiting.'],
        ['The Magister', 'You have come about the bell. I sold it. I am not ashamed of it. I had a college full of students, and no salt to keep the dead ones from walking into the lecture halls.'],
        ['The Magister', 'The art never left the world. Someone is holding it. All of it, in one place, by one will. I have spent my life proving that, and a good deal longer than my life, and I am very close to being able to say where. I raise the dead because the dead are the only instrument that still registers it. I have been as kind as the work allows.'],
        [L, 'How many, Magister?'],
        ['The Magister', 'More than this city held when it was alive. Every one is tagged. I could not stop now without making all of them meaningless. Surely you see that. Please do not touch the girl.'],
      ],
      after: [
        ['', 'He dies at the desk with the pen in his hand, as he must have hoped to the first time. On the desk is his book of working notes, as thick as a paving stone. The last page has a drawing of a chair.'],
        ['Ismene', 'It’s all here. Method, measure, error. He was right. It’s held, and he has the bearing of it to within a few leagues. He’s also written down, very clearly, how to make a corpse stand.', 'hero:ismene'],
        [L, 'I will tell you what I think before you decide. Burn it. Orrin Vey would use the first half of that book well. Whoever has it after him will use the second.'],
      ],
      choice: { id: 'asur', title: 'The Magister’s notes', sub: 'Everything he learned, and how he learned it.',
        options: [
          { id: 'burn', name: 'Burn the notes', desc: 'Nobody should have a method for raising the dead. Let what he learned die with him.',
            scene: [
              ['', 'Ismene holds the book a moment longer than she needs to before she gives it up.', 'hero:ismene'],
              ['', 'It burns slowly. Vellum does. In the Archive the clerks stop writing, one desk after another, and put down their pens.'],
            ], note: 'I burned the Magister’s notes. Asur’s clerks have put down their pens.' },
          { id: 'keep', name: 'Carry the notes to Orrin Vey', give: 'asur_notes', desc: 'He found where the magic went. The Hollow’s scholar can use that. The rest of what is in the book comes with it.',
            scene: [
              ['', 'The book weighs as much as a child. In the Archive the clerks go on copying.'],
              ['Ismene', 'I’ll read it on the road. Only the chapters on measure. You have my word.', 'hero:ismene'],
            ], note: 'I kept the Magister’s notes for Orrin Vey. They say where the magic is held. They also say how to raise the dead.' },
        ] } },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'weapon', rar: 3 }] }, 'Magister Corvane is dead at his desk.'),

  main('e7', 'east', 'The Salt Road', 'e6', [
    { t: 'go', zone: 'saltthrone', poi: 'saltthrone.gate', say: 'Follow the salt road east to the Salt Throne.',
      scene: [
        ['', 'The Salt Throne stands on a white pan that runs to the edge of the sky. The walls are salt block and the gate is salt block. In niches all along the wall the dead of House Marrash sit upright in their best clothes, crusted white, with their hands on their knees.'],
        ['Oriel', 'They don’t rise. Salt holds them. It’s the one thing my family ever learned that was worth the knowing.'],
        ['Ismene', 'Salt. There was a chapter on salt. I’d tell you what it said.', 'asur=burn&hero:ismene'],
        ['Oriel', 'Oriel Marrash. I’m the last who can lift a brine bucket. I wash them at midsummer and reseat any that have slumped. It takes me the whole summer.'],
        ['Oriel', 'You want the bell. It’s in the loft over the hall. My fathers bought it to ring over our dead, and it wouldn’t ring for us. It only hums. They hung it anyway. We don’t waste a purchase.'],
        ['Oriel', 'You may have it, and gladly, if you can get past the hall. The old drake that guarded our caravans died in the yard in my great-grandfather’s day. They salted it, as was right. They didn’t use enough.'],
        [L, 'You will carry the Magister’s book yourself. I will not have it in my pack.', 'asur=keep'],
      ], note: 'House Marrash keeps its dead from rising with salt. The eastern bell hangs in the loft over their hall, past a salted dragon.' },
    { t: 'find', zone: 'saltthrone', poi: 'saltthrone.cells', say: 'Find a way round through the Brine Cells.',
      scene: [
        ['', 'The Brine Cells are vats cut in the floor. In each vat a body floats, weighted at the ankles, waiting its turn for a niche. One vat is fresh. The woman in it is young, and her hair was combed and pinned before she was put in.'],
        ['', 'A slate at the head of the vat, in the same hand as the labels at the gate, records that she died in the spring of a fall from the wall, and that she is to have the niche by the gate, so that her mother will pass her each morning.'],
      ], note: 'Oriel Marrash’s daughter is in the Brine Cells, waiting for the niche by the gate.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the East is in the loft at the Salt Throne.'),

  main('e8', 'east', 'The Bell of the East', 'e7', [
    { t: 'boss', zone: 'saltthrone', say: 'Cross the throne hall to the bell loft.',
      before: [
        ['', 'It lies across the hall with its head on the dais, white as a plaster cast of a dragon. Where the salt has cracked there is nothing beneath but more white. It opens its eyes, and salt runs out of them.'],
        ['Oriel', 'It still knows the house. It let me by to the loft stair when I was a girl. It won’t know you.'],
      ],
      after: [
        ['', 'It breaks like a statue. In the loft above, the Bell of the East hangs from a beam of cured cedar with a merchant’s lead seal still wired to its crown. It has never been rung here. When your hand touches it, it sounds, once, softly, by itself.'],
        ['Oriel', 'It never did that for us.'],
        ['Oriel', 'Take it. I’ll keep my people as I have. If your door opens, I suppose they’ll go with the rest, salt or no salt.'],
        ['', 'She takes the brine bucket down from its hook and goes out to the gate.'],
        [L, '{bells}.'],
      ], give: 'bell_east', set: { bell_east: 1 }, banter: 'bell', note: 'The Bell of the East is on its way to the Hollow.' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'The Bell of the East is recovered.'),
];

// ------------------------------------------------------------------ south: Blackvigil, the Vaults, Sporehold, the coast
const SOUTH = [
  main('s1', 'south', 'The Causeway', 'm11', [
    { t: 'go', zone: 'blackvigil', poi: 'blackvigil.gate', say: 'Go south past the Abbey, along the causeway to Blackvigil Keep.',
      scene: [
        ['', 'South of the Abbey the road is a causeway with the fen on both hands. At the end of it a black keep stands in the water like a ship. A black pennon hangs from the gate tower. The portcullis is down, and a woman sits on the edge of the causeway mending a diver’s line.'],
        ['Bryn', 'Don’t go up to the grille. He’ll talk to you through it. Then he’ll ask you to forgive him, and when you can’t, he opens it.'],
        ['Bryn', 'Bryn Saltlow. I dive the vaults under the keep for the Vigil’s silver. Only coin that still spends on the coast. Two children to buy passage for.'],
        ['Bryn', 'The knight in there’s Ser Aldous Vane. The Vigil kept the sea wall and the sluices. When the dead came up out of the south fen in their thousands, he opened every sluice in one night and put the fen under to the roof-trees. Eleven villages. He sent riders. The riders had six hours.'],
        ['Clemency', 'The week before the water, Mother moved me to sleep in the gatehouse. She never said why. I left on the Friday.', 'hero:clemency'],
        [L, 'The Hollow is alive because the dead of the south fen never reached it. I have known that for some years. I never said it in the Hollow.'],
        ['Bryn', 'A bell? One was lodged in the deep vault once, by people in grey. Went out by ship. It’s cut on the strongroom wall, if you can read under water.'],
      ], note: 'Ser Aldous Vane of the Vigil drowned the fen to stop the dead of the south. The fen villages went under. The southern bell was lodged in his vaults and later went out by ship.' },
  ], { gold: 700, xp: 0.5 }, 'The fen was drowned on purpose.'),

  main('s2', 'south', 'The Red Knight', 's1', [
    { t: 'boss', zone: 'blackvigil', say: 'Go into Blackvigil Keep and face Ser Aldous Vane.',
      before: [
        ['', 'He meets you in the Vigil Hall, alone and bareheaded, in armour lacquered the red of a sluice gate. A great iron key hangs round his neck on a chain.'],
        ['Ser Aldous', 'Aldous Vane, Knight-Commander of the Vigil. I drowned two thousand people to save every soul between this wall and the Hollow. I set the one against the other.'],
        ['Ser Aldous', 'I did the sum correctly. I have been over it every night for nine years. I would open them again.'],
        ['Ser Aldous', 'I ask everyone who comes. Was it right?'],
        [L, 'I am not the one to ask, Ser Aldous.'],
        ['Ser Aldous', 'Nobody is ever the one. Then we will do it the other way. Defend yourselves. I am not permitted to stop.'],
      ],
      after: [
        ['', 'He kneels to take the chain from his neck and cannot manage the catch. You do it for him.'],
        ['Ser Aldous', 'The wall can be shut again. The key turns the other way. The fen would drain in three summers. I could not make myself do it. If the water goes down, everyone can see what is under it.'],
        ['', 'He holds the key out, and goes on holding it out after he is dead.'],
        ['Clemency', 'Somebody warned the Abbey. It wasn’t him.', 'hero:clemency'],
      ], give: 'sluice_key', note: 'Ser Aldous Vane is dead. I have the key to the sluices of the Vigil.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'armor', rar: 2 }] }, 'Blackvigil Keep is open. I carry its sluice key.'),

  main('s3', 'south', 'The Drowned Vaults', 's2', [
    { t: 'go', zone: 'vaults', poi: 'vaults.strongroom', say: 'Go down into the Vigil’s vaults under the sea bed.',
      scene: [
        ['', 'The Vigil’s vaults run out under the sea. The tide comes into them twice a day. In the strongroom the silver lies in green heaps, and on the wall above the tide line somebody kept a tally of deposits in neat cut strokes.'],
        ['', 'The entry you want is near the top. It records one bell lodged for safekeeping by six of the grey order. A second hand has cut beneath it that the bell was released some years later to four of the same order, to be shipped from the coast, and that two of the six had died of fen fever in the Vigil’s infirmary and were buried at the Vigil’s cost.'],
        ['Bryn', 'Way to the coast’s through the deep vault and out the sea gate. There’s a crab in the deep vault the size of a hay cart. Been there longer than me. I go round it. You’re too many to go round.'],
      ], note: 'Four of the southern bearers took the bell from the Vigil’s vaults to ship it from the coast.' },
    { t: 'kill', kind: ['drowner', 'leechmother'], n: 6, zone: 'vaults', say: 'Clear the drowned from the vaults between the tides.' },
  ], { gold: 900, xp: 0.5 }, 'The bell went on to the coast.'),

  main('s4', 'south', 'The Great Shell', 's3', [
    { t: 'boss', zone: 'vaults', say: 'Get through the deep vault to the sea gate.',
      before: [
        ['', 'It fills the sea gate. Its shell is grown over with oysters and with other things: a helmet, a ship’s lantern, the ribs of a small boat. It has built itself out of everything the tide brought in.'],
        ['Bryn', 'It doesn’t hunt. It waits on the tide. And the tide’s brought it nothing but dead since before my gran dived here.'],
      ],
      after: [
        ['', 'The shell splits along an old seam. Among what spills out is a wooden yoke, the kind two people use to carry a weight between them, bound with grey cloth gone to threads.'],
        [L, 'Four went on from here with the bell. This is how they carried it down to the boat.'],
        ['Bryn', 'Then I can show you where the boats went from. Shore road’s gone. There’s a way through the caves, if you don’t mind what lives there. They won’t mind you. That’s the trouble with them.'],
      ], note: 'The Great Shell is dead. Bryn Saltlow knows a way to the coast through the caves.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'helm', rar: 3 }] }, 'The sea gate of the vaults is clear.'),

  main('s5', 'south', 'Sporehold', 's4', [
    { t: 'go', zone: 'sporehold', poi: 'sporehold.garden', say: 'Take the cave road toward the coast.',
      scene: [
        ['', 'The cave is warm, and it is lit. The light comes from the walls, from pale shelves of fungus as broad as tables. Between the shelves, tending them with small knives, are people. They look up, all together, and smile, all together.'],
        ['Avice', 'You’re very welcome. We haven’t had a visit. Please don’t be frightened of the children. They’ll want to hold your hands.'],
        ['Avice', 'We were Sister Avice. We brought forty from the villages into the caves the night the water came. It was dark, and there was nothing to eat but what grew. So we ate it. After that it was easier.'],
        ['Avice', 'Nobody here has died, do you see. Not in nine years. Old Marta stopped breathing in the second winter and she’s with us still. She’s in the shelf by the stream. Put your ear to it and you’ll hear her. She’s quite content. We all are.'],
        ['Clemency', 'Sister Avice taught me my letters. She had a way of tapping the page. She’s doing it now, on her knee.', 'hero:clemency'],
        [L, 'Sister. Is there a way through to the coast?'],
        ['Avice', 'Through the Heart. But you’d have to cut it to pass, and it would hurt us. All of us. We’d ask you not to. We’d ask you to stay. There’s room. There’s always room.'],
      ], note: 'Villagers who fled the flood into the caves have been taken into a fungus. They are not dead. They share one mind, and say they are content.' },
    { t: 'find', zone: 'sporehold', poi: 'sporehold.nursery', say: 'Go deeper into Sporehold.',
      scene: [
        ['', 'A pool, and round it small beds of moss. In each bed a child is asleep, grown over to the collarbone with fine white thread. Their faces are clean. Somebody washes them.'],
        ['', 'One opens her eyes. She says her name is Pip. She says she is also Marta, and Sister, and the others, and that it is nice. She asks whether you have come to be nice too. Then, in a smaller voice, she asks whether her mother is outside.'],
        [L, 'I do not know what to call this. They are not dead. They are not waiting anywhere. I am not sure they are their own any longer.'],
      ], note: 'There are children in Sporehold. One of them asked after her mother.' },
  ], { gold: 1200, xp: 0.5 }, 'The way to the coast runs through the Heart of Sporehold.'),

  main('s6', 'south', 'The Heart', 's5', [
    { t: 'boss', zone: 'sporehold', say: 'Cut a way through the Heart of Sporehold.',
      before: [
        ['', 'The Heart fills the last chamber, a hill of pale flesh rooted in the rock, breathing. Faces move under its skin, slow as fish under ice. Sister Avice stands in front of it with her arms spread.'],
        ['Avice', 'Please. We’ve asked so nicely.'],
        ['Avice', 'You bury people and they come back wrong, and you cut them down and call it mercy. We found a way for nobody to go at all. Nobody’s alone here. Nobody’s cold. Why must it be your way?'],
        ['', 'The hill behind her opens.'],
      ],
      after: [
        ['', 'The Heart lies open and the way through is clear. It is not dead. The cut edges are already feeling for each other. All through the cave behind you, people have sat down where they stood, holding their heads.'],
        ['Avice', 'That hurt. Oh, that hurt. We’d forgotten what it is to have something only one of us can feel.'],
        ['Avice', 'It’ll mend, if it’s let. Or there’s lamp oil in the store by the stream, jars and jars of it. We kept it against the dark and never needed it.'],
        ['Avice', 'I think I’m asking you. I think that’s me. I can’t tell.'],
        [L, 'I will say it before you choose. Burn it. Nobody in this cave can die, and nobody can leave. I have seen that done to a whole city. I will not leave children in it.'],
      ],
      choice: { id: 'sporehold', title: 'The Heart of Sporehold', sub: 'A village and its children, in one mind, in a cave. It is mending as you watch.',
        options: [
          { id: 'spare', name: 'Leave the Heart to mend', desc: 'They are not dead and they are not suffering. It will spread, slowly.',
            scene: [
              [L, 'No. I told you what I thought, and I will say it again. They cannot go on from here. You have left them in a cave with nowhere to go.'],
              ['Avice', 'Thank you. We’ll remember you kindly. All of us will, at the same moment.'],
              ['Clemency', 'She tapped her knee again as we left. I’ve decided that was her.', 'hero:clemency'],
              ['', 'Pip waves from the nursery as you pass. So does every other child, with the same hand.'],
            ], note: 'I left the Heart of Sporehold alive. It will mend, and it will spread. Lisandra told me plainly I was wrong.' },
          { id: 'burn', name: 'Burn the Sporehold', desc: 'The lamp oil in the store. Whatever they are now, the people they were did not choose it.',
            scene: [
              ['', 'It burns for a night and a day. Nobody runs. Near the end the singing stops and separate voices begin, calling separate names. Then those stop too.'],
              ['Clemency', 'She said my name at the end. Only mine, and only her. I heard it.', 'hero:clemency'],
              ['Eluned', 'I’ll keen for them. I don’t have the children’s names. I’ll have to sing them as numbers.', 'hero:eluned'],
            ], note: 'I burned Sporehold. At the end they called out in separate voices.' },
        ] } },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'amulet', rar: 3 }] }, 'The cave road to the coast is open.'),

  main('s7', 'south', 'The Tidewrack Coast', 's6', [
    { t: 'go', zone: 'tidewrack', poi: 'tidewrack.light', say: 'Come out of the caves onto the Tidewrack Coast.',
      scene: [
        ['', 'The caves open on a grey shore under a tower with no lamp in it. The beach below is all timber: ribs, spars, planking, two hundred years of ships. A village of upturned hulls sits above the tide line. The people in it are burning wreck wood and watching you come.'],
        ['', 'Clemency has not spoken since the caves. When the wreckers make room at their fire she sits on the far side of it from you.', 'sporehold=burn&hero:clemency'],
        [L, 'Walk on. I said what I had to say about the cave while we were in it.', 'sporehold=spare'],
        ['Harl', 'Harl Dunmow. I keep the light. Keep it dark, I mean. That’s the whole of the job.'],
        ['Harl', 'You’ll have heard what we are. It’s true. My people showed a light on this headland on bad nights, and ships came in to it, and we lived on what washed up. One night it was a ship out of the Vigil. Four passengers in grey, and something heavy in the hold.'],
        ['Harl', 'She struck on the bar. The heavy thing went down in the shallows off it, and it’s rung there every tide since. You don’t sleep through it. Nobody here ever has. We put the light out the next morning, and it’s not been lit since.'],
        [L, 'Where does it lie?'],
        ['Harl', 'Lowest ebb, you can walk out to it. Nobody does. What’s left of the crew lies round it, and they don’t lie still.'],
      ], note: 'Wreckers on the Tidewrack Coast drew the bell ship onto the bar long ago. The bell has rung under the tide ever since.' },
    { t: 'find', zone: 'tidewrack', poi: 'tidewrack.wreck', say: 'Search the wreck on the bar.',
      scene: [
        ['', 'The wreck lies broken-backed on the bar. In the stern cabin, above the water, four hammocks still hang. A sea chest holds four grey habits, folded, and a slate.'],
        ['', 'The slate is a letter, scratched in haste by one of the four. She writes that they have seen a light and the master is steering for it, and that she does not like the look of the water. If the load is lost, she asks whoever finds this to tell the house at the Hollow that they got it as far as the sea.'],
        [L, 'They did. I will tell the house.'],
      ], note: 'The last of the southern bearers left a slate in the wreck, asking that the house at the Hollow be told they got the bell as far as the sea.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the South lies on the strand at the lowest ebb.'),

  main('s8', 'south', 'The Bell of the South', 's7', [
    { t: 'boss', zone: 'tidewrack', say: 'Walk out on the strand at the bottom of the ebb.',
      before: [
        ['', 'At the bottom of the ebb the strand runs out a quarter of a mile, ribbed and shining. The Bell stands on it mouth down, half sunk, green as the sea. The sand round it is full of bones. As you come near, the bones stand up together on one spine. It has many heads, and each wears a sailor’s cap of weed.'],
        ['Harl', 'That’s the master. The tall head. Still trying to bring her in.'],
      ],
      after: [
        ['', 'It goes down in pieces, and the tide takes the pieces. The Bell comes out of the sand lighter than it should, as if it were helping.'],
        ['Harl', 'It’s stopped. Listen. Never once in my life have I heard this beach without it.'],
        ['Harl', 'I’m lighting the lamp tonight. True light, true bearing. There’s no ships. I know there’s no ships.'],
        [L, '{bells}.'],
      ], give: 'bell_south', set: { bell_south: 1 }, banter: 'bell', note: 'The Bell of the South is on its way to the Hollow. Harl Dunmow has lit the lamp.' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'The Bell of the South is recovered.'),
];

// ------------------------------------------------------------------ west: the Ember Road, the Redoubt, the Underforge, the Caldera
const WEST = [
  main('w1', 'west', 'The Ember Road', 'm11', [
    { t: 'go', zone: 'emberroad', poi: 'emberroad.camp', say: 'Go west past Cinder Halt, along the old line.',
      scene: [
        ['', 'West of the Halt the rails go on through country that is still alight. Beside the line, in a cutting where the air is fit to breathe, a gang of haulers is camped round a train of ore tubs. They are harnessed to the tubs. They have been pulling them by hand.'],
        ['Gwen', 'Gwen Pike, gang boss. We haul for the Underforge. Eight tubs a week or the Forgemaster stops the bread. Engines died with the Stoker’s train. We’re the engines now.'],
        ['Gwen', 'You won’t get by the Breaking Yard. Garran’s got it. Our lead hauler, best back on the road. Died in the traces on the long grade and got up still in harness. Now he pulls an empty tub up and down the yard, and anybody on the rails, he takes for a stone on the line.'],
        ['Dafydd', 'I knew Garran. He carried my father out of the pit on his back. Never asked whose shift it was.', 'hero:dafydd'],
        [L, 'A bell went west on this line in the first years, carried by people in grey.'],
        ['Gwen', 'Underforge, then. Everything bronze went to the Underforge. They were casting bells up there before they cast a nail. It’s in the names of half the galleries.'],
      ], note: 'Living haulers drag ore tubs by hand along the Ember Road. The western bell went to the Underforge.' },
    { t: 'kill', kind: ['cinder', 'slagback'], n: 6, zone: 'emberroad', say: 'Clear the burning dead off the long grade, so the haulers can bring their tubs up.' },
  ], { gold: 700, xp: 0.5 }, 'The long grade is clear for the haulers.'),

  main('w2', 'west', 'Garran the Hauler', 'w1', [
    { t: 'boss', zone: 'emberroad', say: 'Go into the Breaking Yard.',
      before: [
        ['', 'He is very big, and bent forward at the waist against a harness of chain. The tub behind him is empty, and has worn its wheels square. He stops when he sees you on the rails. He leans, and does not understand why the road will not move.'],
        ['Dafydd', 'Garran. It’s Dafydd. Stand down, man. Shift’s over.', 'hero:dafydd'],
        ['', 'He leans harder.'],
      ],
      after: [
        ['', 'He falls forward in the traces, and the chain holds him half upright, as it must have the first time. It takes four of the haulers to get the harness off him. They do it without being asked.'],
        ['Gwen', 'We’ll bury him off the line. He’d not thank us for blocking it.'],
        ['Gwen', 'Road’s open to the Redoubt. Company guards shut that gate on us the night of the fire. You go in there, look at the inside of the doors.'],
      ], note: 'Garran the Hauler is out of his harness.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'ring', rar: 2 }] }, 'The Breaking Yard is clear.'),

  main('w3', 'west', 'The Redoubt', 'w2', [
    { t: 'go', zone: 'redoubt', poi: 'redoubt.muster', say: 'Go on along the line to the Iron Company’s Redoubt.',
      scene: [
        ['', 'The Iron Company built the Redoubt to guard the road to its forges. The outer doors are a foot of iron. On the inside they are scored from top to bottom, in rows, at about the height of a hand.'],
        ['', 'In the Muster Hall the guard roll is still pinned up. Beside it is the order for the night of the fire: the gates to be shut, the Company’s property secured, no person admitted without a pass. It is signed by the Gate Captain.'],
        ['Florian', 'I have the other half of that order in my ledgers. Property secured, four hundred tons. Persons not admitted, one thousand and ninety. They’re in the same column.', 'hero:florian'],
        ['', 'There is a window at the end of the hall. Below it is the road you came in by. For a hundred yards out from the doors it is paved with something that is not stone.'],
      ], note: 'On the night of the fire the Redoubt shut its gates on a thousand and ninety people without passes.' },
  ], { gold: 900, xp: 0.5 }, 'The order was to admit no one without a pass.'),

  main('w4', 'west', 'The Gate Captain', 'w3', [
    { t: 'boss', zone: 'redoubt', say: 'Find the Gate Captain in the Command Hall.',
      before: [
        ['', 'He stands in the Command Hall in plate too heavy for a living man to have worn, with a ring of keys at his belt. He is facing the door. He has been facing the door since the night of the fire.'],
        ['The Gate Captain', 'Passes.'],
        ['The Gate Captain', 'No pass, no admittance. I held this gate against a thousand without passes. Do you think I did not hear them? I have the order in writing. I have read it every day.'],
        [L, 'Captain. The Company is gone. Nobody is left to revoke it.'],
        ['The Gate Captain', 'Then it stands.'],
      ],
      after: [
        ['The Gate Captain', 'No admittance. It does not say until when.'],
        ['', 'He goes over backward like a wardrobe. The keys are under him. One is for the road gate to the Underforge. Another, small and bright from handling, opens the outer doors from within.'],
        ['', 'It has been in his hand often. It has never been in the lock.'],
        ['Dafydd', 'My mother was at those doors. I’ve got her down as lost in the fire. I’ll go on having her down as that.', 'hero:dafydd'],
      ], note: 'The Gate Captain is dead. He carried the key to the outer doors and never used it.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'armor', rar: 3 }] }, 'The road gate to the Underforge is unlocked.'),

  main('w5', 'west', 'The Underforge', 'w4', [
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Go down into the Underforge.',
      scene: [
        ['', 'The Underforge is a city cut into a mountain and lit red from below. In the Casting Hall the great pits are cold. One small furnace is alight, and round it a dozen living people in leather aprons are pouring a bell no bigger than a bucket.'],
        ['Ilse', 'Stand there till it’s poured. A bell remembers being jostled.'],
        ['Ilse', 'Ilse Brandt, founder. My family cast for the grey order before the Company bought the mountain. We cast the four you’re asking after. The strickle boards are on that wall. I can give you the weight of each to the pound.'],
        ['Ilse', 'The western bell came back here in the first years. The bearers wanted it hidden among our stock, one bell in a hall of bells. Then the Company wanted bronze for bearings and started breaking the stock up. So the last of the bearers took it out by night, up the mountain. That’s all my family knows.'],
        ['Ilse', 'You can’t go up. The road passes the Crucible, and the Forgemaster has the Crucible. Company man. He keeps the big fire in and feeds it the dead who come down the line, and they don’t get up from that. He thinks he’s doing the country a service. I’m not sure he’s wrong. I know he’s stopped checking whether they’re dead first.'],
        [L, 'He burns them, and they stay gone?'],
        ['Ilse', 'To nothing. It’s the one sure way I ever heard of. It takes a fire that size.'],
      ], note: 'Ilse Brandt’s family cast the four bells. The western bell was hidden here, then carried up the mountain. The Forgemaster burns the dead in the Crucible, and not only the dead.' },
    { t: 'find', zone: 'foundry', poi: 'foundry.bellows', say: 'Look at the Bellows Room.',
      scene: [
        ['', 'One wall of the Bellows Room is bronze from floor to roof. It is made of plates the size of a hand, riveted edge to edge, and every plate is stamped with a name and a shift. There are some three thousand. It is the Company’s record of workers killed, kept because the insurers required one.'],
        ['Dafydd', 'Row nine. There. Ewan Coldiron, night shift. They spelled it right. I didn’t think they would.', 'hero:dafydd'],
        ['', 'The plates are bell bronze. The Company broke up old stock to make them.'],
      ], note: 'The Bellows Room holds three thousand bronze name plates: the Company’s record of its dead workers, made from broken bells.' },
  ], { gold: 1200, xp: 0.5 }, 'The bell went up the mountain, past the Crucible.'),

  main('w6', 'west', 'The Forgemaster', 'w5', [
    { t: 'boss', zone: 'foundry', say: 'Cross the Crucible.',
      before: [
        ['', 'The Crucible is a pit of white fire with a gantry over it. He walks the gantry in a leather hood, enormous, pushing a tub. He tips it. What falls out moves on the way down.'],
        ['The Forgemaster', 'Stand off the gantry. Hot work.'],
        ['The Forgemaster', 'I had the output of this mountain to answer for. When the dead started coming up the line, I had a furnace and they’d nowhere to go. Years of it now, and nothing I’ve put in has come back out. Show me another man in this country who can say that of his work.'],
        [L, 'Forgemaster. That last tub was breathing.'],
        ['The Forgemaster', 'They all end the same. I’ve stopped sorting. Sorting’s where the delay comes in.'],
      ],
      after: [
        ['', 'He goes into the Crucible himself, backward, without a sound, and the fire takes him as it took the rest. It burns on. There is nobody to feed it now, and it will take a year to die.'],
        ['Ilse', 'While it’s hot it can still do honest work. Remember that. I may have to remind you.'],
      ], note: 'The Forgemaster went into his own Crucible. The fire will burn another year.' },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'weapon', rar: 3 }] }, 'The road up the mountain is open.'),

  main('w7', 'west', 'The Caldera', 'w6', [
    { t: 'go', zone: 'caldera', poi: 'caldera.rim', say: 'Climb above the Underforge to the rim of the Caldera.',
      scene: [
        ['', 'Above the Underforge the mountain is hollow. From the rim you look down into a bowl of black glass and slow fire. In the middle of it, on an island of rock, sits a shrine no bigger than a shed. Something red is wound round the island with its chin on the shrine’s roof.'],
        ['', 'At the rim is a cairn. Under the top stone is a tin box with a daybook in it. It belonged to the last of the western bearers, a Brother Cael.'],
        ['', 'He writes that he got the bell up the mountain alone on a miner’s truck, that the heat has cracked it from lip to shoulder, and that he is sorry. He writes that a dragon has come to the warmth, and that he has decided to count it as a guard. The last entry says only that he is going down to sit with it.'],
        [L, 'Cracked.'],
        [L, 'A cracked bell rings false. I do not know what a false note does to a door.'],
        [L, 'You still carry the Abbey clapper. Keep it by you. Ilse Brandt will want to see it.', 'item:clapper'],
      ], note: 'Brother Cael, the last western bearer, brought the bell alone to a shrine in the Caldera. The heat cracked it. A red dragon lies round the shrine.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the West is in the Caldera, and it is cracked.'),

  main('w8', 'west', 'The Bell of the West', 'w7', [
    { t: 'boss', zone: 'caldera', say: 'Go down into the Caldera to the shrine.',
      before: [
        ['', 'It is the colour of the fire it lies in. It has slept so long on the island that the glass has flowed up round its feet. When it stands, the glass breaks.'],
        ['', 'By the shrine door sits a man in grey, cross-legged, burned to charcoal, with one hand on the bell.'],
      ],
      after: [
        ['', 'The red dragon slides off the island into the fire and does not come up. The Bell of the West stands in the shrine. At the lip the crack is a hand’s breadth wide. When the wind crosses it, it gives two notes that do not agree.'],
        [L, 'Ilse Brandt said the big fire could still do honest work. Take it down to her.'],
      ], give: 'bell_west_cracked', note: 'The Bell of the West is out of the Caldera. It is cracked from lip to shoulder.' },
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Take the cracked Bell down to Ilse Brandt in the Casting Hall.',
      scene: [
        ['Ilse', 'Lip to shoulder. I can see daylight through it.'],
        ['Ilse', 'I can recast it. The Crucible’s hot enough, and I’ve the strickle. But a recast wants a tenth more metal than the bell holds, to make up the loss in the pour, and it has to be the same bronze. There’s only one lot of that bronze left in this mountain.'],
        ['Ilse', 'The plates. The Bellows wall. Three hundred of them would do it. There’s three thousand names up there, and nothing else in the world to say those people lived.'],
        ['Ilse', 'Or you hang it as it is. It’ll sound. It won’t sound true. I’m a founder. I can’t tell you what a false bell does at a door. I can tell you I’d not hang one in a church.'],
        ['Ilse', 'What’s that in your pack? The bronze. Let me see it.', 'item:clapper'],
        ['Ilse', 'That’s the same metal. It won’t make up the whole, but it spares the wall. With that in the pour I’d want the top row of plates and no more.', 'item:clapper'],
        [L, 'You will want to know what I think. Recast it. Forty-three people went down the roads for that door, and I sent every one of them. I will not have it hear a false note to spare a wall.', '!item:clapper'],
        [L, 'You will want to know what I think. Recast it, with the clapper if she says it will serve. I sent forty-three people down the roads for that door. I will not have it hear a false note.', 'item:clapper'],
      ],
      choice: { id: 'westbell', title: 'The cracked Bell', sub: 'The only bronze that will mend it is the wall of names.',
        options: [
          { id: 'recast', name: 'Recast it with the name plates', give: 'bell_west', desc: 'A true bell. Three hundred of the three thousand names go into the fire.',
            scene: [
              ['', 'Ilse Brandt chooses the plates herself, from the top rows, where nobody now living could have known the names. She reads each one aloud before it goes in. That takes a day. The pour takes a minute.'],
              ['Ilse', 'Hear that? That’s true. That’s a true bell.'],
              ['Dafydd', 'Row nine’s still there. I checked. I’m ashamed I checked.', 'hero:dafydd'],
              ['Florian', 'I have every one of those names in the ledgers as well. Shift, wage, cause. I hadn’t thought of the ledgers as a memorial. I’ll keep them dry.', 'hero:florian'],
            ], note: 'The Bell of the West was recast true. Three hundred of the names on the Bellows wall went into the pour.' },
          { id: 'cracked', name: 'Hang it cracked', give: 'bell_west_cracked', desc: 'The names stay on the wall. One of the four bells will ring false.',
            scene: [
              ['Ilse', 'Then I’ll bind the lip with an iron band, so the crack goes no further. It’s the best I can do for it.'],
              ['Dafydd', 'Thank you. You don’t know what that wall is. It’s the only time the Company ever wrote us down.', 'hero:dafydd'],
            ], note: 'The Bell of the West will hang cracked, bound with iron. The names stay on the Bellows wall. Lisandra wanted it recast.' },
          { id: 'clapper', name: 'Recast it with the Abbey clapper', when: 'item:clapper', give: 'bell_west', take: 'clapper', desc: 'The clapper and one row of plates. A true bell, and most of the wall stays.',
            scene: [
              ['', 'Ilse Brandt takes the top row of plates and no more. She reads each name aloud before it goes in. The clapper goes in last. The pour takes a minute.'],
              ['Ilse', 'Hear that? True.'],
              ['Clemency', 'Evensong’s in that bell somewhere now.', 'hero:clemency'],
              ['Dafydd', 'One row. I’ll find out who was on it. Somebody ought to know.', 'hero:dafydd'],
            ], note: 'The Bell of the West was recast true, with the Abbey clapper and one row of the name plates. The rest of the wall stands.' },
        ] },
      then: [[L, '{bells}.']], take: 'bell_west_cracked', set: { bell_west: 1 }, banter: 'bell' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'amulet', rar: 3 }] }, 'The Bell of the West is recovered.'),
];

// ------------------------------------------------------------------ the peal
const PEAL = [
  { id: 'm12', line: 'main', act: 2, name: 'The Peal', after: ['n8', 'e8', 's8', 'w8'],
    intro: [[L, 'That is the fourth. Aggie has kept the frames greased since the day we left. She will not say so.']],
    steps: [
      { t: 'go', zone: 'hollow', poi: 'hollow.inn', say: 'Bring the four Bells home to the cellar of the Last Toll.',
        scene: [
          ['', 'It takes the whole Hollow to get them down the cellar stair. The smith forges new hangers. Bram Barleycorn takes the weight on the stair, one bell after another, and will not be spelled.'],
          ['Aggie', 'North frame. East. South. West. Mam made me learn which was which. I thought it was a rhyme.'],
          ['', 'The western bell hangs with an iron band round its lip. Aggie looks at it for a long moment and says nothing about it.', 'westbell=cracked'],
          ['', 'Yrsa of Highfold is carried down the stair in her chair to see it hung. She lays her hand flat on the bronze, as she must have every day of her life.', 'highfold=wait'],
          ['', 'The young of Highfold stand in the square above. They have not unpacked. One of them asks Lisandra whether a bell can be heard from here to the mountain. She tells him the truth.', 'highfold=now'],
          ['Aggie', 'It wants four on the ropes. I’ve the pulls by heart and no arms for it, so I’ll call. On my word. Treble leads.'],
          ['', 'The four bells of the ringers sound together for the first time since they were carried out. It is not loud. It goes through the stone and the ground and out under the trees.'],
          ['', 'Three notes lock. The fourth rides a little under them, sour, like a voice that cannot find the hymn. Aggie’s jaw sets. She does not stop the peal.', 'westbell=cracked'],
          [L, 'That is the note you chose.', 'westbell=cracked'],
          ['Dafydd', 'That’s three hundred of ours you’re hearing.', 'westbell=recast&hero:dafydd'],
          ['', 'Up at the wall Jory Pell shouts for someone to come and look. Along the whole tree line the dead have turned to face the Hollow. Some are kneeling. Here and there one lies down and does not get up.'],
          ['Aggie', 'Some. Not all. It calls them, it can’t send them. Where would it send them?'],
          ['', 'Under the cellar floor something heavy moves. Dust falls from the vault. Behind the western frame a slab the size of a barn door has dropped a hand’s breadth, and warm air is coming round its edges.'],
          [L, 'The under-road. The ringers sealed it with the bells when they took them down, to keep what was at the far end from coming up into the Hollow.'],
          [L, 'I said I knew where it goes. It goes to Carrowmere, where the king kept his court. It is how he came to the hill. I came by it too. I was not always a woman who lived in a cave.'],
          [L, 'You asked for everything, and I am saying it. I was of his household. The rest I will tell you on the road, as it comes. It comes hard.', 'lis=terms'],
          [L, 'I was of his household. Let me tell the rest on the road. I will tell it.', 'lis=forgiven'],
        ], take: ['bell_north', 'bell_east', 'bell_south', 'bell_west', 'bell_west_cracked'], banter: 'hung', note: 'The four Bells rang together in the cellar of the Last Toll. The dead at the tree line turned to them. A road has opened under the hill, to Carrowmere, where the king kept his court. Lisandra says she was of his household.' },
    ],
    reward: { gold: 3000, xp: 1, points: 2, flags: ['bells'], open: ['kingsroad'], boon: true }, done: 'The Bells are hung. The under-road is open.' },
];

export const ACT2 = [...NORTH, ...EAST, ...SOUTH, ...WEST, ...PEAL];
