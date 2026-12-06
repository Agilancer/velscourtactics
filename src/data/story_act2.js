// Act II. Beyond the four roads: what became of the bearers who carried the four great bells away, and what each bell
// has been to the people who lived beside it since. Four chains of eight quests, taken in any order, and the peal.
const L = 'Lisandra';
const main = (id, chain, name, after, steps, reward, done, extra = {}) => ({ id, line: 'main', act: 2, chain, name, after, steps, reward, done, ...extra });

// ------------------------------------------------------------------ north: the pass, the hold, the deeps, the Skyreach
const NORTH = [
  main('n1', 'north', 'The Pass', 'm11', [
    { t: 'go', zone: 'frostgate', poi: 'frostgate.shrine', say: 'Go north past the Border Fort, up into Frostgate Pass.',
      scene: [
        ['', 'Past the road’s end the ground climbs for two days. At a wayside shrine with its roof stove in, thirty people are camped behind a wall of sledges. They have spears out before you are in bowshot.'],
        ['Maren', 'Close enough. Are you living?'],
        ['Maren', 'Maren Karn. These are what is left of the Karn folk on this side. We held the hold above for nine generations. Now it holds itself, and we sit in the pass and burn the sledges one at a time.'],
        ['Brakka', 'Maren. It is Brakka. Asa’s girl.', 'hero:brakka'],
        ['Maren', 'Asa’s girl went down to the lowlands at six, with the half that left. You have her jaw. Sit by the fire. You will be asked a great deal.', 'hero:brakka'],
        [L, 'We are looking for something carried up this road two hundred years ago. A bell, taller than a man, and six people bearing it.'],
        ['Maren', 'The Ringers’ Load. It is in our winter songs. They came to the hold, and the hold took them in, and it is said the bell went higher. I can tell you no more from here. The hold is shut to us.'],
        ['Maren', 'And the eyrie over the bridge is shut to you, unless you are better than we are. The harpies take anything that moves on the span. Their queen has grown bold since we stopped being able to feed her.'],
      ], note: 'The Karn folk are camped in Frostgate Pass. Their songs remember the bell going up to Karn Hold and higher.' },
    { t: 'find', zone: 'frostgate', poi: 'frostgate.bridge', say: 'Look at the rope bridge over the gorge.',
      scene: [
        ['', 'The rope bridge crosses a gorge with no floor you can see. On the near side are nine flat stones, each with a bundle on it, wrapped and tied. The bundles are people.'],
        [L, 'They put their dead out for the birds. A body the harpies take does not get up again. It is not a bad answer.'],
        ['', 'One bundle is small, and newer than the others. It is not tied. Whoever laid it there could not finish the knot.'],
        ['Mortimer', 'I would have done the same, with fewer tools. Leave the knot. It is not ours to tie.', 'hero:mortimer'],
      ], note: 'The Karn folk lay their dead on stones by the bridge for the harpies. What the birds take does not rise.' },
  ], { gold: 700, xp: 0.5 }, 'The Karn folk remember the bell.'),

  main('n2', 'north', 'The Widow of the Gate', 'n1', [
    { t: 'boss', zone: 'frostgate', say: 'Cross the bridge to the eyrie and deal with the harpy queen.',
      before: [
        ['', 'The eyrie is a shelf of rock, white with droppings and bone. She is the size of a pony, grey at the breast, and she is sitting on a nest lined with grave wrappings. She watches you come with one eye and then the other.'],
        ['', 'Between her feet is a man in a Karn coat. He is alive. He is trying very hard not to move.'],
        [L, 'They gave her their dead for two hundred years. This winter they had too few dead to give.'],
      ],
      after: [
        ['', 'She falls a long way. The lesser birds go up off the crag all together and do not come down again while you watch.'],
        ['Hesk', 'Hesk Karn. Maren’s boy. I went up to see whether the span would bear the sledges. I have been on that shelf since yesterday morning.'],
        ['Hesk', 'She was not cruel. I want that said. She could no longer tell which of us were finished.'],
        [L, 'Maren Karn will have her son back. She will also have nowhere to lay her dead.'],
        ['Hesk', 'I will take you to the hold. I know where the garrison stands. I have counted them from the ridge every spring since I could count.'],
      ], note: 'The harpy queen of Frostgate is dead. Hesk Karn is alive. The Karn folk have lost the birds that kept their dead from rising.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'helm', rar: 2 }] }, 'Frostgate Pass is open, and its dead have nowhere to go.'),

  main('n3', 'north', 'Guest-Right', 'n2', [
    { t: 'go', zone: 'karnhold', poi: 'karnhold.gate', say: 'Climb to Karn Hold at the head of the valley.',
      scene: [
        ['', 'Karn Hold fills the head of the valley, grey and whole. No smoke rises from any chimney. The gate stands open, and in the gate passage the garrison is drawn up in two ranks, as if for an inspection.'],
        ['Hesk', 'They do not come out. We tried the gate each spring. They stand until you cross the threshold stone. Then they are on you.'],
        ['Brakka', 'My mother’s father is in that rank. Third from the left. He has the Karn nose.', 'hero:brakka'],
        [L, 'What are they guarding?'],
        ['Hesk', 'The castellan’s word. He gave guest-right to the bell-bearers. Nobody was to take their load from his hall while a Karn stood. Then the coughing winter came, and every Karn in the hold stopped standing, and got up again, and went on keeping his word.'],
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
        ['The Castellan', 'Sunniva. Did she take it up?'],
        ['', 'He is looking at the sixth place.'],
        ['Brakka', 'She took it up. It is in the songs. Your word was kept.', 'hero:brakka'],
        [L, 'She took it up, Castellan. Your word was kept.', '!hero:brakka'],
        ['The Castellan', 'Then the table may be cleared.'],
        ['', 'A ledger in the undercroft, in a girl’s hand, gives the rest. After the coughing winter the castellan’s daughter loaded the bell on an ore sledge and took it down through the mine with eleven others. Her last entry is the weight of lamp oil they carried.'],
      ], note: 'The Castellan of Karn Hold is at rest. His daughter Sunniva took the bell down through the mine with eleven others.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'armor', rar: 3 }] }, 'Karn Hold stands empty. The table has been cleared.'),

  main('n5', 'north', 'Under the Mountain', 'n4', [
    { t: 'go', zone: 'deeps', poi: 'deeps.falls', say: 'Follow the mine under Karn Hold down into the Deeps.',
      scene: [
        ['', 'The mine ends and the cave begins. The cold here is wet. A frozen fall hangs the height of a tower, and frozen into it, at the reach of a raised arm, is a row of lamps. Eleven.'],
        ['Hesk', 'They hung them as they went, so that those behind would know the way. Nobody was behind.'],
        [L, 'Count them again as we climb. I want to know how many reached the top.'],
      ], note: 'Sunniva’s party left a row of lamps frozen into the falls of the Deeps.' },
    { t: 'find', zone: 'deeps', poi: 'deeps.nest', say: 'Follow the sledge tracks deeper.',
      scene: [
        ['', 'Sledge tracks, cut in the ice two hundred years ago and never thawed. Here they stop. The sledge lies on its side, its runners gnawed. There are four lamps on the wall.'],
        ['', 'From the sledge the tracks go on as footprints, close together and deep. They were carrying it by hand.'],
      ], note: 'The sledge was lost in the Deeps. Four of the twelve went on, carrying the bell.' },
  ], { gold: 1200, xp: 0.5 }, 'Four of twelve were left, and no sledge.'),

  main('n6', 'north', 'The Old Borer', 'n5', [
    { t: 'boss', zone: 'deeps', say: 'Get past whatever made the great round tunnel.',
      before: [
        ['', 'The tunnel is round, smooth as a pipe, and wider than a barn door. It was not dug with tools. Far down it something turns over, and the ice on the walls creaks.'],
        ['Hesk', 'The miners called it the Borer. It came to the warmth of their fires. They kept one burning for it at the foot of the lowest gallery, so it would stay there. Nobody has kept that fire in my lifetime.'],
        ['', 'It has come up to look for one.'],
      ],
      after: [
        ['', 'It lies across the bore, steaming. Beyond it the tunnel climbs toward grey light. On the wall at the mouth hang two lamps, side by side.'],
        [L, 'Two.'],
        [L, 'Twelve went into this mountain with a bell on a sledge. Two walked out of the top of it carrying the thing between them. I should like to have known those two.'],
      ], note: 'The Old Borer is dead. Two of Sunniva’s twelve came out at the top of the mountain with the bell.' },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The way through the mountain is open.'),

  main('n7', 'north', 'Highfold', 'n6', [
    { t: 'go', zone: 'skyreach', poi: 'skyreach.stair', say: 'Climb out of the Deeps onto the Skyreach.',
      scene: [
        ['', 'Above the cave mouth a thousand steps are cut in the mountain. At their foot is a village of forty stone houses with turf on the roofs. Smoke rises from every chimney. Children stop and stare. They have never seen a stranger.'],
        ['Yrsa', 'You came up through the dark. Then the worm is dead, or you are. Sit down. You will want broth.'],
        ['Yrsa', 'I am Yrsa. This is Highfold. We are the children of the two who carried it up, Sunniva Karn and a miner called Odd. They hung it where it would be heard, and built a house under it, and here we are.'],
        ['Yrsa', 'Listen.'],
        ['', 'There is a sound, very low. You have been hearing it since the cave mouth and took it for wind. It comes from the top of the stair.'],
        ['Yrsa', 'It hums when the air moves. While it hums, nothing dead comes above the snowline. We bury our people in the ground here and they stay there. I am told that is unusual now.'],
        [L, 'It is.'],
      ], note: 'Highfold, a living village on the Skyreach, was founded by the two who carried the bell up. While it hums, their dead stay buried.' },
    { t: 'find', zone: 'skyreach', poi: 'skyreach.belfry', say: 'Climb the Thousand Steps to the High Belfry.',
      scene: [
        ['', 'The High Belfry is four pillars and a slab, open on every side. The Bell of the North hangs in it, green and plain, with no mark on it of any kind. Wound round the pillars and the frame and the bell itself, asleep, with frost on its back, is a black dragon.'],
        ['Yrsa', 'It came when my grandmother was a girl. It has not eaten since. It lies against the bronze the way a dog lies against a stove. We leave it be, and it leaves us be.'],
        [L, 'There is something in the metal still, and it can feel it. Nothing else like that is left in the north for it to lie against.'],
        ['Ismene', 'It is starving, and meat would not help it. I know that look. I have seen it in my own glass.', 'hero:ismene'],
      ], note: 'A black dragon sleeps coiled round the Bell of the North. It came for the warmth in the bronze.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the North hangs over a living village, with a dragon asleep on it.'),

  main('n8', 'north', 'The Bell of the North', 'n7', [
    { t: 'choice', say: 'Yrsa of Highfold wants to speak with you about the bell.',
      scene: [
        ['Yrsa', 'You have come for it. I knew when none of you would look at me.'],
        ['Yrsa', 'Take it down and the dead will come up the stair. We are ninety. Thirty of us could not walk the pass in winter. I am one.'],
        ['Yrsa', 'In six days the thaw opens the east shoulder, and a sledge can go down it. All ninety could leave together. Or go now, with those who can keep your pace, and the rest of us will sit by our fires. We have had two hundred years that nobody else had.'],
        [L, 'Six days is six days of the dead growing bolder below. I will not tell you it costs nothing.'],
      ],
      choice: { id: 'highfold', title: 'Highfold and the Bell', sub: 'Ninety people live under it. Thirty of them cannot walk the pass in winter.',
        options: [
          { id: 'wait', name: 'Wait six days for the thaw', desc: 'All ninety come down the mountain together. The dead in the lowlands will not be idle while you wait.',
            scene: [
              ['Yrsa', 'Then we will pack. I must show the children how to tie a sledge load. Nobody here has ever needed to know.'],
              ['Brakka', 'My people did the other thing once. Half of us left and half stayed. I am glad to see it done differently.', 'hero:brakka'],
            ], note: 'I chose to wait six days for the thaw, so that all of Highfold could come down together.' },
          { id: 'now', name: 'Take the Bell now', desc: 'Sixty come with you. Thirty stay by their fires, Yrsa among them.',
            scene: [
              ['Yrsa', 'That is the answer I would have given at your age. Do not look back up the stair when you go. It will not help you, and it will not help us.'],
              ['Brakka', 'This is how the Karn folk were halved. I was six. I remember who was left on the wall.', 'hero:brakka'],
            ], note: 'I chose to take the Bell at once. Thirty of Highfold’s old stayed behind.' },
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
        ['', 'Ninety people go down the east shoulder behind the sledge. The old are carried in their chairs. At the last turn Yrsa has them stop, so that she can look at the roofs.', 'highfold=wait'],
        ['', 'Sixty go down the east shoulder behind the sledge. Thirty stand at the foot of the stair to watch them. Nobody on either side calls out. Smoke is still rising from the chimneys when the mountain hides them.', 'highfold=now'],
        [L, '{bells}.'],
      ], give: 'bell_north', set: { bell_north: 1 }, banter: 'bell', note: 'The Bell of the North is on its way down to the Hollow.' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'The Bell of the North is recovered.'),
];

// ------------------------------------------------------------------ east: the Glass Sea, the Warrens, Asur, the Salt Throne
const EAST = [
  main('e1', 'east', 'The Glass Sea', 'm11', [
    { t: 'go', zone: 'glasssea', poi: 'glasssea.oasis', say: 'Go east past the Dry Court, out onto the Glass Sea.',
      scene: [
        ['', 'East of the Dry Court the sand turns to glass. It lies in sheets and blisters to the horizon, green where it is thick, and it rings underfoot. One well stands in it, ringed with a mud wall. Beside the well a caravan of twenty camels is kneeling.'],
        ['Idris', 'Peace on you. Idris Tal, of the salt road. Water is two coppers the skin. She sets the price. I only carry it.'],
        ['Idris', 'The lady who holds this well came out of the west sixty years ago with three hundred people, looking for water. She found it. It is the only water for nine days in any direction. She does not sell it. She rations it, and her own people come first.'],
        ['Idris', 'Her people are dead, you understand. They stand in ranks by the Buried Gate. Each morning they are given their measure, and it runs through them into the sand. I have watched it. I pay my two coppers for what is left.'],
        ['Rodrigo', 'The Infanta. She would not drink until the last of the household had. I saw her do it at the Court when she was a girl.', 'hero:rodrigo'],
        [L, 'We are looking for something that went east on this road two hundred years ago. It was heavy, and six people were carrying it.'],
        ['Idris', 'The salt road remembers a heavy thing sold twice. Once at Asur, once at the Salt Throne. I can tell you the road. I cannot take you past the Gate. She opens it to caravans in her own time, and she has not opened it this season.'],
      ], note: 'The Dry King’s daughter holds the only well in the Glass Sea, and rations its water to her dead. The salt road says what the bearers carried was sold at Asur, and again at the Salt Throne.' },
  ], { gold: 700, xp: 0.5 }, 'What the bearers carried was sold twice on the salt road.'),

  main('e2', 'east', 'The Heir', 'e1', [
    { t: 'boss', zone: 'glasssea', say: 'Go to the Heir’s court by the Buried Gate.',
      before: [
        ['', 'She wears her father’s colours over armour fitted to a younger woman. The ranks behind her hold out empty cups. She has a dipper in her hand, and she finishes pouring before she looks up.'],
        ['The Heir', 'You are from the west. You have the Court’s dust on you.'],
        ['The Heir', 'I led three hundred out of my father’s house because he would not. I found them water. They died within sight of it, of the walk. I have given them their measure every day since. They were promised it.'],
        ['', 'You hold out the ring.', 'item:seal_ring'],
        ['The Heir', 'So he is dead. He sent this, or you took it. It does not matter which. It means I am queen of a well.', 'item:seal_ring'],
        ['The Heir', 'A queen does not leave her people thirsty. Stand away from the water.', 'item:seal_ring'],
        ['The Heir', 'Does my father still sit?', '!item:seal_ring'],
        [L, 'No, lady. He has been put down.', '!item:seal_ring'],
        ['The Heir', 'Then nobody is left to say I was wrong to go. Stand away from the water.', '!item:seal_ring'],
      ],
      after: [
        ['', 'She sits down on the rim of the well to die, like someone tired. The ranks do not fall. They wait with their cups out.'],
        ['The Heir', 'They have not had today’s.'],
        ['', 'You fill the dipper and go down the line. It takes an hour. When the last cup has been filled and has run out into the sand, they lie down in their ranks, all three hundred, and the Buried Gate is only a gate.'],
        ['', 'The ring is on her hand. Nobody saw her put it on.', 'item:seal_ring'],
        ['Rodrigo', 'She asked me to come, and I said I had my post. I have just poured water for the ones who said yes.', 'hero:rodrigo'],
      ], take: 'seal_ring', note: 'The Heir is dead at her well. I gave her people their last measure, and they lay down.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'amulet', rar: 2 }] }, 'The Buried Gate is open.'),

  main('e3', 'east', 'The Thieves’ Market', 'e2', [
    { t: 'go', zone: 'warrens', poi: 'warrens.market', say: 'Go down through the Buried Gate into the Warrens.',
      scene: [
        ['', 'Under the Gate the passage drops into warm dark and the smell of lamp fat. The goblins keep a market here. Blankets on the ground, and on the blankets rings, teeth, buckles, spectacles, a child’s shoe. Each lot has a pebble on it with a price scratched in.'],
        ['Nib', 'Buying or selling. No looking. Looking is a copper.'],
        ['Nib', 'You want the old city. Everybody tall wants the old city. The way is through the King’s heap, and the King takes a toll. One ring a head, off a dead hand. Not bought here. He can smell bought.'],
        ['Nib', 'Do not look at me so. Your dead leave gold on their fingers and walk about in it. Our young need bread. The King calls it a harvest. I call it a living.'],
        [L, 'What became of the bell that came this way?'],
        ['Nib', 'Too big to carry, too loud to hide. The grandmothers say tall ones in grey brought it through with our help, and paid in bronze nails. We still have the nails. Good nails.'],
      ], note: 'The goblins of the Warrens helped the bearers through, long ago. Their king takes a toll of rings from dead hands.' },
    { t: 'kill', kind: 'any', n: 6, zone: 'warrens', say: 'Take six rings from the dead of the Warrens, for the King’s toll.' },
  ], { gold: 900, xp: 0.5 }, 'Six rings for the toll.'),

  main('e4', 'east', 'King Under the Sand', 'e3', [
    { t: 'boss', zone: 'warrens', say: 'Bring the toll to the King at the Heap.',
      before: [
        ['', 'The Heap is a hill of grave goods as high as a house. On top of it, in a nobleman’s chair with the legs sawn short, sits a goblin in a breastplate made for a boy.'],
        ['King Under the Sand', 'Toll.'],
        ['', 'You set down six rings. He does not look at them.'],
        ['King Under the Sand', 'These are from my own halls. You killed in my halls to pay me. And you call that a toll.'],
        ['King Under the Sand', 'I have four hundred mouths in this hill. The tall ones’ world ended and ours did not, because we were not too proud to dig. Now you come through to take the last thing in the east worth having, and you want me to move my chair.'],
        ['King Under the Sand', 'No.'],
      ],
      after: [
        ['', 'He slides down the Heap on his back and fetches up against a chest of spoons. The goblins watching from the galleries do not come down. One of them begins, very quietly, to pick the rings back up.'],
        ['King Under the Sand', 'The road to the old city is behind the chair. It was always behind the chair.'],
        ['King Under the Sand', 'Tell them the hill is Nib’s now. She can count.'],
      ], note: 'The goblin king is dead. He left his hill to the broker Nib.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The way to Asur is open.'),

  main('e5', 'east', 'Sunken Asur', 'e4', [
    { t: 'go', zone: 'asur', poi: 'asur.archive', say: 'Go on from the Warrens into the cellars of Sunken Asur.',
      scene: [
        ['', 'Asur was a city of scholars. The sand took the streets, and the cellars are what is left. In the Archive the shelves still stand. At every desk a dead clerk sits copying from one book into another. When the copy is finished it is carried to the far end of the room, and the copying begins again.'],
        ['', 'A page lies where it fell. It is a bill of sale. One bell of the old casting, received from its bearers in exchange for shelter, and sold some years later to House Marrash of the Salt Throne for two hundred measures of salt. The seller signs himself Magister Corvane.'],
        ['Ismene', 'Corvane. I learned my first working from a Corvane primer. The preface says its author hoped to live to see the art return. I had assumed he did not.', 'hero:ismene'],
        [L, 'They sheltered here in good faith, and he sold what they carried.'],
      ], note: 'A Magister Corvane of Asur took the eastern bell from its bearers and sold it to House Marrash of the Salt Throne.' },
    { t: 'find', zone: 'asur', poi: 'asur.baths', say: 'Look further into Asur.',
      scene: [
        ['', 'The baths are dry. In the great pool lie several hundred bodies in rows, each tagged at the wrist. The tags are numbered and dated in the same hand as the bill of sale. The dates run from a hundred and ninety years ago to last month.'],
        ['', 'Each tag also carries a single word of result. On most it is the word for nothing. On a few, the word for warm. The newest tag says he was nearly there.'],
      ], note: 'Someone in Asur has been raising the dead and recording the results for a hundred and ninety years.' },
  ], { gold: 1200, xp: 0.5 }, 'The Magister is still at work.'),

  main('e6', 'east', 'The Magister', 'e5', [
    { t: 'boss', zone: 'asur', say: 'Find Magister Corvane in his sanctum.',
      before: [
        ['', 'He is very thin and very clean. He does not get up from his desk. A dead girl of about twelve lies on the slab beside him with her hands folded. He has two fingers on her wrist, as a physician would.'],
        ['The Magister', 'A moment. I am counting.'],
        ['The Magister', 'No. Nothing. Thank you for waiting.'],
        ['The Magister', 'You have come about the bell. I sold it. I am not ashamed of it. I had three hundred students, and no salt to keep the dead ones from walking into the lecture halls. I have regretted the price. Never the sale.'],
        ['The Magister', 'The art never left the world. Someone is holding it. All of it, in one place, by one will. I have spent two hundred years proving that, and I am very close to being able to say where. I raise the dead because the dead are the only instrument that still registers it. I have been as kind as the work allows.'],
        [L, 'How many, Magister?'],
        ['The Magister', 'Eleven thousand and some. I have the figure exactly. Every one is tagged. I could not stop now without making all of them meaningless. Surely you see that. Please do not touch the girl.'],
      ],
      after: [
        ['', 'He dies at the desk with the pen in his hand, as he must have hoped to the first time. On the desk is a book of working notes, two hundred years thick. The last page has a drawing of a chair.'],
        ['Ismene', 'It is all here. Method, measure, error. He was right. It is held, and he has the bearing of it to within a few leagues. He has also written down, very clearly, how to make a corpse stand.', 'hero:ismene'],
        [L, 'He was right about where it went. I could have told him that, if he had asked a nurse.', 'done:k2'],
      ],
      choice: { id: 'asur', title: 'The Magister’s notes', sub: 'Two hundred years of method. What he learned, and how he learned it.',
        options: [
          { id: 'burn', name: 'Burn the notes', desc: 'Nobody should have a method for raising the dead. Let what he learned die with him.',
            scene: [
              ['', 'They burn slowly. Vellum does. In the Archive the clerks stop writing, one desk after another, and put down their pens.'],
              ['Ismene', 'Two hundred years of work. I understand why. I will not pretend I do not mind.', 'hero:ismene'],
              [L, 'Eleven thousand people minded more.'],
            ], note: 'I burned the Magister’s notes. Asur’s clerks have put down their pens.' },
          { id: 'keep', name: 'Carry the notes to Orrin Vey', give: 'asur_notes', desc: 'He found where the magic went. The Hollow’s scholar can use that. The rest of what is in the book comes with it.',
            scene: [
              ['', 'The book weighs as much as a child. In the Archive the clerks go on copying.'],
              ['Ismene', 'I will read it on the road. Only the chapters on measure. I give you my word.', 'hero:ismene'],
              [L, 'Orrin Vey is a careful man. I have known careful men.'],
            ], note: 'I kept the Magister’s notes for Orrin Vey. They say where the magic is held. They also say how to raise the dead.' },
        ] } },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'weapon', rar: 3 }] }, 'Magister Corvane is dead at his desk.'),

  main('e7', 'east', 'The Salt Road', 'e6', [
    { t: 'go', zone: 'saltthrone', poi: 'saltthrone.gate', say: 'Follow the salt road east to the Salt Throne.',
      scene: [
        ['', 'The Salt Throne stands on a white pan that runs to the edge of the sky. The walls are salt block and the gate is salt block. In niches all along the wall the dead of House Marrash sit upright in their best clothes, crusted white, with their hands on their knees.'],
        ['Oriel', 'They do not rise. Salt holds them. It is the one thing my family ever learned that was worth knowing.'],
        ['Oriel', 'Oriel Marrash. I am the last who can lift a brine bucket. I wash them at midsummer and reseat any that have slumped. There are four hundred and six.'],
        ['Oriel', 'You want the bell. It is in the loft over the hall. My fathers bought it to ring over our dead, and it would not ring for us. It only hums. They hung it anyway. We do not waste a purchase.'],
        ['Oriel', 'You may have it, and gladly, if you can pass the hall. The old drake that guarded our caravans died in the yard in my great-grandfather’s day. They salted it, as was right. They did not use enough.'],
      ], note: 'House Marrash keeps its dead from rising with salt. The eastern bell hangs in the loft over their hall, past a salted dragon.' },
    { t: 'find', zone: 'saltthrone', poi: 'saltthrone.cells', say: 'Find a way round through the Brine Cells.',
      scene: [
        ['', 'The Brine Cells are vats cut in the floor. In each vat a body floats, weighted at the ankles, waiting its turn for a niche. One vat is fresh. The woman in it has Oriel’s nose and is perhaps twenty.'],
        ['', 'A slate at the head of the vat records that she was the housekeeper’s daughter, that she died in the spring of a fall from the wall, and that she is to have the niche by the gate, so that her mother will pass her each morning.'],
      ], note: 'Oriel Marrash’s daughter is in the Brine Cells, waiting for the niche by the gate.' },
  ], { gold: 1500, xp: 0.5 }, 'The Bell of the East is in the loft at the Salt Throne.'),

  main('e8', 'east', 'The Bell of the East', 'e7', [
    { t: 'boss', zone: 'saltthrone', say: 'Cross the throne hall to the bell loft.',
      before: [
        ['', 'It lies across the hall with its head on the dais, white as a plaster cast of a dragon. Where the salt has cracked there is nothing beneath but more white. It opens its eyes, and salt runs out of them.'],
        ['Oriel', 'It still knows the house. It let me by to the loft stair when I was a girl. It will not know you.'],
      ],
      after: [
        ['', 'It breaks like a statue. In the loft above, the Bell of the East hangs from a beam of cured cedar with a merchant’s lead seal still wired to its crown. It has never been rung here. When your hand touches it, it sounds, once, softly, by itself.'],
        ['Oriel', 'It never did that for us.'],
        ['Oriel', 'Take it. I will keep my people as I have. If your door opens, I suppose they will go with the rest, salt or no salt. I find I do not know what I would do with my mornings.'],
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
        ['Bryn', 'Do not go up to the grille. He will speak to you through it. Then he will ask you to forgive him, and when you cannot, he opens it.'],
        ['Bryn', 'Bryn Saltlow. I dive the vaults under the keep for the Vigil’s silver. It is the only coin that still spends on the coast. I have two children to buy passage for.'],
        ['Bryn', 'The knight in there is Ser Aldous Vane. The Vigil kept the sea wall and the sluices. When the dead came up out of the south fen in their thousands, he opened every sluice in one night and put the fen under eight feet of water. Eleven villages. He sent riders to warn them. The riders had six hours.'],
        ['Clemency', 'One came to the Abbey a week before. Not a rider. A boy, with a letter for the Abbess. I carried it up to her. I watched her read it. I left the next morning and told myself I had reasons of my own.', 'hero:clemency'],
        [L, 'The Hollow is alive because the dead of the south fen never reached it. I have known that for some years. I never said it in the Hollow.'],
        ['Bryn', 'A bell? One was lodged in the deep vault once, by people in grey. It went out by ship. The tally is cut on the strongroom wall, if you can read under water.'],
      ], note: 'Ser Aldous Vane of the Vigil drowned the fen to stop the dead of the south. Eleven villages went under. The southern bell was lodged in his vaults and later went out by ship.' },
  ], { gold: 700, xp: 0.5 }, 'The fen was drowned on purpose.'),

  main('s2', 'south', 'The Red Knight', 's1', [
    { t: 'boss', zone: 'blackvigil', say: 'Go into Blackvigil Keep and face Ser Aldous Vane.',
      before: [
        ['', 'He meets you in the Vigil Hall, alone and bareheaded, in armour lacquered the red of a sluice gate. A great iron key hangs round his neck on a chain.'],
        ['Ser Aldous', 'Aldous Vane, Knight-Commander of the Vigil. I drowned two thousand people to save forty thousand. I have the count of both.'],
        ['Ser Aldous', 'I did the sum correctly. I have been over it every night for nine years. I would open them again.'],
        ['Ser Aldous', 'I ask everyone who comes. Was it right?'],
        [L, 'I am not the one to ask, Ser Aldous. I have done sums of that kind.'],
        ['Ser Aldous', 'Nobody is ever the one. Then we will do it the other way. Defend yourselves. I am not permitted to stop.'],
      ],
      after: [
        ['', 'He kneels to take the chain from his neck and cannot manage the catch. You do it for him.'],
        ['Ser Aldous', 'The wall can be shut again. The key turns the other way. The fen would drain in three summers. I could not make myself do it. If the water goes down, everyone can see what is under it.'],
        ['', 'He holds the key out, and goes on holding it out after he is dead.'],
        ['Clemency', 'He warned us. I had the letter in my hands. Two thousand drowned, and I was one of the few who were told.', 'hero:clemency'],
      ], give: 'sluice_key', note: 'Ser Aldous Vane is dead. I have the key to the sluices of the Vigil.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'armor', rar: 2 }] }, 'Blackvigil Keep is open. I carry its sluice key.'),

  main('s3', 'south', 'The Drowned Vaults', 's2', [
    { t: 'go', zone: 'vaults', poi: 'vaults.strongroom', say: 'Go down into the Vigil’s vaults under the sea bed.',
      scene: [
        ['', 'The Vigil’s vaults run out under the sea. The tide comes into them twice a day. In the strongroom the silver lies in green heaps, and on the wall above the tide line somebody kept a tally of deposits in neat cut strokes.'],
        ['', 'The entry you want is near the top. It records one bell lodged for safekeeping by six of the grey order. A second hand has cut beneath it that the bell was released nine years later to four of the same order, to be shipped from the coast, and that two of the six had died of fen fever in the Vigil’s infirmary and were buried at the Vigil’s cost.'],
        ['Bryn', 'The way to the coast is through the deep vault and out by the sea gate. There is a crab in the deep vault the size of a hay cart. It has been there longer than I have. I go round it. You are too many to go round.'],
      ], note: 'Four of the southern bearers took the bell from the Vigil’s vaults to ship it from the coast.' },
    { t: 'kill', kind: ['drowner', 'leechmother'], n: 6, zone: 'vaults', say: 'Clear the drowned from the vaults between the tides.' },
  ], { gold: 900, xp: 0.5 }, 'The bell went on to the coast.'),

  main('s4', 'south', 'The Great Shell', 's3', [
    { t: 'boss', zone: 'vaults', say: 'Get through the deep vault to the sea gate.',
      before: [
        ['', 'It fills the sea gate. Its shell is grown over with oysters and with other things: a helmet, a ship’s lantern, the ribs of a small boat. It has built itself out of everything the tide brought in.'],
        ['Bryn', 'It does not hunt. It waits for what the tide brings. For two hundred years the tide has brought it the dead.'],
      ],
      after: [
        ['', 'The shell splits along an old seam. Among what spills out is a wooden yoke, the kind two people use to carry a weight between them, bound with grey cloth gone to threads.'],
        [L, 'Four went on from here with the bell. This is how they carried it down to the boat.'],
        ['Bryn', 'Then I can show you where the boats went from. The shore road is gone. There is a way through the caves, if you do not mind what lives there. They will not mind you. That is the trouble with them.'],
      ], note: 'The Great Shell is dead. Bryn Saltlow knows a way to the coast through the caves.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'helm', rar: 3 }] }, 'The sea gate of the vaults is clear.'),

  main('s5', 'south', 'Sporehold', 's4', [
    { t: 'go', zone: 'sporehold', poi: 'sporehold.garden', say: 'Take the cave road toward the coast.',
      scene: [
        ['', 'The cave is warm, and it is lit. The light comes from the walls, from pale shelves of fungus as broad as tables. Between the shelves, tending them with small knives, are people. They look up, all together, and smile, all together.'],
        ['Avice', 'You are very welcome. We have not had a visit. Please do not be frightened of the children. They will want to hold your hands.'],
        ['Avice', 'We were Sister Avice. We brought forty from the villages into the caves the night the water came. It was dark, and there was nothing to eat but what grew. So we ate it. After that it was easier.'],
        ['Avice', 'Nobody here has died, do you see. Nine years. Old Marta stopped breathing in the second winter and she is with us still. She is in the shelf by the stream. Put your ear to it and you will hear her. She is quite content. We all are.'],
        ['Clemency', 'Sister Avice taught me my letters. She had a way of tapping the page. She is doing it now, on her knee.', 'hero:clemency'],
        [L, 'Sister. Is there a way through to the coast?'],
        ['Avice', 'Through the Heart. But you would have to cut it to pass, and it would hurt us. All of us. We would ask you not to. We would ask you to stay. There is room. There is always room.'],
      ], note: 'Forty villagers who fled the flood into the caves have been taken into a fungus. They are not dead. They share one mind, and say they are content.' },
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
        ['Avice', 'Please. We have asked so nicely.'],
        ['Avice', 'You bury people and they come back wrong, and you cut them down and call it mercy. We found a way for nobody to go at all. Nobody is alone here. Nobody is cold. Why must it be your way?'],
        ['', 'The hill behind her opens.'],
      ],
      after: [
        ['', 'The Heart lies open and the way through is clear. It is not dead. The cut edges are already feeling for each other. All through the cave behind you, people have sat down where they stood, holding their heads.'],
        ['Avice', 'That hurt. Oh, that hurt. We had forgotten what it is to have something only one of us can feel.'],
        ['Avice', 'It will mend, if it is let. Or there is lamp oil in the store by the stream. Forty jars. We kept it against the dark and never needed it.'],
        ['Avice', 'I think I am asking you. I think that is me. I cannot tell.'],
      ],
      choice: { id: 'sporehold', title: 'The Heart of Sporehold', sub: 'Forty people and their children, in one mind, in a cave. It is mending as you watch.',
        options: [
          { id: 'spare', name: 'Leave the Heart to mend', desc: 'They are not dead and they are not suffering. It will spread, slowly.',
            scene: [
              ['Avice', 'Thank you. We will remember you kindly. All of us will, at the same moment.'],
              ['', 'Pip waves from the nursery as you pass. So does every other child, with the same hand.'],
              ['Clemency', 'She tapped her knee again as we left. I have decided that was her.', 'hero:clemency'],
              [L, 'I have kept a door for two hundred years so that people might go where they were meant to. I do not know where these are meant to go.'],
            ], note: 'I left the Heart of Sporehold alive. It will mend, and it will spread.' },
          { id: 'burn', name: 'Burn the Sporehold', desc: 'Forty jars of oil. Whatever they are now, the people they were did not choose it.',
            scene: [
              ['', 'It burns for a night and a day. Nobody runs. Near the end the singing stops and separate voices begin, calling separate names. Then those stop too.'],
              ['Clemency', 'She said my name at the end. Only mine, and only her. I heard it.', 'hero:clemency'],
              [L, 'Then she had herself back for a moment. I cannot tell you that was worth it. I hope it was.'],
              ['Eluned', 'I will keen for them. Forty-one verses. I do not have the children’s names. I will have to sing them as numbers.', 'hero:eluned'],
            ], note: 'I burned Sporehold. At the end they called out in separate voices.' },
        ] } },
  ], { gold: 1500, xp: 0.9, items: [{ slot: 'amulet', rar: 3 }] }, 'The cave road to the coast is open.'),

  main('s7', 'south', 'The Tidewrack Coast', 's6', [
    { t: 'go', zone: 'tidewrack', poi: 'tidewrack.light', say: 'Come out of the caves onto the Tidewrack Coast.',
      scene: [
        ['', 'The caves open on a grey shore under a tower with no lamp in it. The beach below is all timber: ribs, spars, planking, two hundred years of ships. A village of upturned hulls sits above the tide line. The people in it are burning wreck wood and watching you come.'],
        ['Harl', 'Harl Dunmow. I keep the light. That is to say, I keep it dark. Seeing that it is never lit is the whole of the keeper’s work here.'],
        ['Harl', 'You will have heard what we are. It is true. My people showed a light on this headland on bad nights, and ships came in to it, and we lived on what washed up. One night it was a ship out of the Vigil, with four passengers in grey and something heavy in the hold.'],
        ['Harl', 'She struck on the bar. The heavy thing went down in six fathoms, and it has rung there with every tide since. Two hundred years. You do not sleep through it. Nobody here has ever slept through it. We put the light out the next morning, and it has not been lit again.'],
        [L, 'Where does it lie?'],
        ['Harl', 'At the lowest ebb you can walk to it. Nobody does. What is left of the crew lies round it, and they are not lying still.'],
      ], note: 'Wreckers on the Tidewrack Coast drew the bell ship onto the bar two hundred years ago. The bell has rung under the tide ever since.' },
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
        ['Harl', 'That is the master’s head, the tall one. He is still trying to bring her in.'],
      ],
      after: [
        ['', 'It goes down in pieces, and the tide takes the pieces. The Bell comes out of the sand lighter than it should, as if it were helping.'],
        ['Harl', 'It has stopped. Listen. I have never in my life heard this beach without it.'],
        ['Harl', 'I am going to light the lamp tonight. A true light, on the true bearing. There are no ships. I know there are no ships.'],
        [L, '{bells}.'],
      ], give: 'bell_south', set: { bell_south: 1 }, banter: 'bell', note: 'The Bell of the South is on its way to the Hollow. Harl Dunmow has lit the lamp.' },
  ], { gold: 2500, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'The Bell of the South is recovered.'),
];

// ------------------------------------------------------------------ west: the Ember Road, the Redoubt, the Underforge, the Caldera
const WEST = [
  main('w1', 'west', 'The Ember Road', 'm11', [
    { t: 'go', zone: 'emberroad', poi: 'emberroad.camp', say: 'Go west past Cinder Halt, along the old line.',
      scene: [
        ['', 'West of the Halt the rails go on through country that is still alight. Beside the line, in a cutting where the air is fit to breathe, forty people are camped round a train of ore tubs. They are harnessed to the tubs. They have been pulling them by hand.'],
        ['Gwen', 'Gwen Pike, gang boss. We haul for the Underforge. Eight tubs a week, or the Forgemaster stops sending bread up the line. The engines died with the Stoker’s train. We are the engines.'],
        ['Gwen', 'You will not get by the Breaking Yard. Garran has it. He was our lead hauler, the strongest man on the road, and he died in the traces on the long grade. He got up still in harness. He pulls an empty tub up and down the yard, and anybody standing on the rails he takes for an obstruction.'],
        ['Dafydd', 'I knew Garran. He carried my father out of the pit on his back. He never asked which shift it was.', 'hero:dafydd'],
        [L, 'A bell went west on this line in the first years, with six in grey.'],
        ['Gwen', 'To the Underforge, then. Everything bronze went to the Underforge. They cast bells there before they cast anything else. It is in the names of half the galleries.'],
      ], note: 'Living haulers drag ore tubs by hand along the Ember Road. The western bell went to the Underforge.' },
    { t: 'kill', kind: ['cinder', 'slagback'], n: 6, zone: 'emberroad', say: 'Clear the burning dead off the long grade, so the haulers can bring their tubs up.' },
  ], { gold: 700, xp: 0.5 }, 'The long grade is clear for the haulers.'),

  main('w2', 'west', 'Garran the Hauler', 'w1', [
    { t: 'boss', zone: 'emberroad', say: 'Go into the Breaking Yard.',
      before: [
        ['', 'He is very big, and bent forward at the waist against a harness of chain. The tub behind him is empty, and has worn its wheels square. He stops when he sees you on the rails. He leans, and does not understand why the road will not move.'],
        ['Dafydd', 'Garran. It is Dafydd. Stand down, man. The shift is over.', 'hero:dafydd'],
        ['', 'He leans harder.'],
      ],
      after: [
        ['', 'He falls forward in the traces, and the chain holds him half upright, as it must have the first time. It takes four of the haulers to get the harness off him. They do it without being asked.'],
        ['Gwen', 'We will bury him off the line. He would not thank us for blocking it.'],
        ['Gwen', 'The road is open to the Redoubt. The Company’s guards shut that gate on us the night of the fire. If you go in there, look at the inside of the doors.'],
      ], note: 'Garran the Hauler is out of his harness.' },
  ], { gold: 900, xp: 0.8, items: [{ slot: 'ring', rar: 2 }] }, 'The Breaking Yard is clear.'),

  main('w3', 'west', 'The Redoubt', 'w2', [
    { t: 'go', zone: 'redoubt', poi: 'redoubt.muster', say: 'Go on along the line to the Iron Company’s Redoubt.',
      scene: [
        ['', 'The Iron Company built the Redoubt to guard the road to its forges. The outer doors are a foot of iron. On the inside they are scored from top to bottom, in rows, at about the height of a hand.'],
        ['', 'In the Muster Hall the guard roll is still pinned up. Beside it is the order for the night of the fire: the gates to be shut, the Company’s property secured, no person admitted without a pass. It is signed by the Gate Captain.'],
        ['Florian', 'I have the other half of that order in my ledgers. Property secured, four hundred tons. Persons not admitted, one thousand and ninety. They are in the same column.', 'hero:florian'],
        ['', 'There is a window at the end of the hall. Below it is the road you came in by. For a hundred yards out from the doors it is paved with something that is not stone.'],
      ], note: 'On the night of the fire the Redoubt shut its gates on a thousand and ninety people without passes.' },
  ], { gold: 900, xp: 0.5 }, 'The order was to admit no one without a pass.'),

  main('w4', 'west', 'The Gate Captain', 'w3', [
    { t: 'boss', zone: 'redoubt', say: 'Find the Gate Captain in the Command Hall.',
      before: [
        ['', 'He stands in the Command Hall in plate too heavy for a living man to have worn, with a ring of keys at his belt. He is facing the door. He has been facing the door for eleven years.'],
        ['The Gate Captain', 'Passes.'],
        ['The Gate Captain', 'No pass, no admittance. I held this gate against a thousand without passes. Do you think I did not hear them? I have the order in writing. I have read it every day. It does not say until when.'],
        [L, 'Captain. The Company is gone. Nobody is left to revoke it.'],
        ['The Gate Captain', 'Then it stands.'],
      ],
      after: [
        ['', 'He goes over backward like a wardrobe. The keys are under him. One is for the road gate to the Underforge. Another, small and bright from handling, opens the outer doors from within.'],
        ['', 'It has been in his hand often. It has never been in the lock.'],
        ['Dafydd', 'My mother was at those doors. I have her down as lost in the fire. I will go on having her down as that.', 'hero:dafydd'],
      ], note: 'The Gate Captain is dead. He carried the key to the outer doors and never used it.' },
  ], { gold: 1200, xp: 0.9, items: [{ slot: 'armor', rar: 3 }] }, 'The road gate to the Underforge is unlocked.'),

  main('w5', 'west', 'The Underforge', 'w4', [
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Go down into the Underforge.',
      scene: [
        ['', 'The Underforge is a city cut into a mountain and lit red from below. In the Casting Hall the great pits are cold. One small furnace is alight, and round it a dozen living people in leather aprons are pouring a bell no bigger than a bucket.'],
        ['Ilse', 'Stand there until it is poured. A bell remembers being jostled.'],
        ['Ilse', 'Ilse Brandt, founder. My family cast for the grey order before the Company bought the mountain. We cast the four you are asking about. The strickle boards are on that wall. I can tell you the weight of each to the pound.'],
        ['Ilse', 'The western bell came back here in the first years. The bearers wanted it hidden among our stock, one bell in a hall of bells. Then the Company wanted bronze for bearings and began breaking the stock up. So the last of the bearers took it out by night, up the mountain. That is all my family knows.'],
        ['Ilse', 'You cannot go up. The road passes the Crucible, and the Forgemaster has the Crucible. He was the Company’s man. He keeps the big fire in. He feeds it with the dead who come down the line. They do not get up from that. He believes he is doing the country a service. I am not certain he is wrong. I know that he no longer checks whether they are dead first.'],
        [L, 'He burns them, and they stay gone?'],
        ['Ilse', 'To nothing. It is the one sure way I ever heard of. It takes a fire that size.'],
      ], note: 'Ilse Brandt’s family cast the four bells. The western bell was hidden here, then carried up the mountain. The Forgemaster burns the dead in the Crucible, and not only the dead.' },
    { t: 'find', zone: 'foundry', poi: 'foundry.bellows', say: 'Look at the Bellows Room.',
      scene: [
        ['', 'One wall of the Bellows Room is bronze from floor to roof. It is made of plates the size of a hand, riveted edge to edge, and every plate is stamped with a name and a shift. There are some three thousand. It is the Company’s record of workers killed, kept because the insurers required one.'],
        ['Dafydd', 'Row nine. There. Ewan Coldiron, night shift. They spelled it right. I did not think they would.', 'hero:dafydd'],
        ['', 'The plates are bell bronze. The Company broke up old stock to make them.'],
      ], note: 'The Bellows Room holds three thousand bronze name plates: the Company’s record of its dead workers, made from broken bells.' },
  ], { gold: 1200, xp: 0.5 }, 'The bell went up the mountain, past the Crucible.'),

  main('w6', 'west', 'The Forgemaster', 'w5', [
    { t: 'boss', zone: 'foundry', say: 'Cross the Crucible.',
      before: [
        ['', 'The Crucible is a pit of white fire with a gantry over it. He walks the gantry in a leather hood, enormous, pushing a tub. He tips it. What falls out moves on the way down.'],
        ['The Forgemaster', 'Stand off the gantry. Hot work.'],
        ['The Forgemaster', 'I had the output of this mountain to answer for. When the dead began coming up the line I had a furnace, and they had nowhere to go. Eleven years, and nothing I have put in has come back out. Show me another man in this country who can say that of his work.'],
        [L, 'Forgemaster. That last tub was breathing.'],
        ['The Forgemaster', 'They all end the same. I have stopped sorting. Sorting is where the delay comes in.'],
      ],
      after: [
        ['', 'He goes into the Crucible himself, backward, without a sound, and the fire takes him as it took the rest. It burns on. There is nobody to feed it now, and it will take a year to die.'],
        ['Ilse', 'While it is hot it can still do honest work. Remember that. I may have to remind you.'],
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
        ['Ilse', 'I can recast it. The Crucible is hot enough, and I have the strickle. But a recast wants a tenth more metal than the bell holds, to make up the loss in the pour, and it must be the same bronze. There is only one lot of that bronze left in this mountain.'],
        ['Ilse', 'The plates. The Bellows wall. Three hundred of them would do it. There are three thousand names up there, and nothing else in the world to say those people lived.'],
        ['Ilse', 'Or you hang it as it is. It will sound. It will not sound true. I am a founder. I cannot tell you what a false bell does at a door. I can tell you I would not hang one in a church.'],
      ],
      choice: { id: 'westbell', title: 'The cracked Bell', sub: 'The only bronze that will mend it is the wall of names.',
        options: [
          { id: 'recast', name: 'Recast it with the name plates', desc: 'A true bell. Three hundred of the three thousand names go into the fire.',
            scene: [
              ['', 'Ilse Brandt chooses the plates herself, from the top rows, where nobody now living could have known the names. She reads each one aloud before it goes in. That takes a day. The pour takes a minute.'],
              ['Dafydd', 'Row nine is still there. I checked. I am ashamed that I checked.', 'hero:dafydd'],
              ['Florian', 'I have every one of those names in the ledgers as well. Shift, wage, cause. I had not thought of the ledgers as a memorial. I will keep them dry.', 'hero:florian'],
              ['Ilse', 'It is true. Do you hear that? Forty years I have waited to hear one of ours come out true.'],
            ], note: 'The Bell of the West was recast true. Three hundred of the names on the Bellows wall went into the pour.' },
          { id: 'cracked', name: 'Hang it cracked', desc: 'The names stay on the wall. One of the four bells will ring false.',
            scene: [
              ['Ilse', 'Then I will bind the lip with an iron band, so the crack goes no further. It is the best I can do for it.'],
              ['Dafydd', 'Thank you. You do not know what that wall is. It is the only time the Company ever wrote us down.', 'hero:dafydd'],
              [L, 'Three true and one cracked. We will learn what that opens.'],
            ], note: 'The Bell of the West will hang cracked, bound with iron. The names stay on the Bellows wall.' },
        ] },
      then: [[L, '{bells}.']], give: 'bell_west', take: 'bell_west_cracked', set: { bell_west: 1 }, banter: 'bell' },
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
          ['Aggie', 'North frame. East. South. West. My mother made me learn which was which. I thought it was a rhyme.'],
          ['', 'The western bell hangs with an iron band round its lip. Aggie looks at it for a long moment and says nothing about it.', 'westbell=cracked'],
          ['', 'Yrsa of Highfold is carried down the stair in her chair to see it hung. She lays her hand flat on the bronze, as she must have every day of her life.', 'highfold=wait'],
          ['', 'Sixty of Highfold stand in the square above. They have not unpacked. One of the young men asks Lisandra whether a bell can be heard from here to the mountain. She tells him the truth.', 'highfold=now'],
          ['Aggie', 'It wants four on the ropes. I have the pulls by heart and no arms for it. I will call the changes. On my word. Treble leads.'],
          ['', 'The four bells of the ringers sound together for the first time in two hundred years. It is not loud. It goes through the stone and the ground and out under the trees.'],
          ['', 'Three notes lock. The fourth rides a little under them, sour, like a voice that cannot find the hymn. Aggie’s jaw sets. She does not stop the peal.', 'westbell=cracked'],
          ['', 'Up at the wall Jory Pell shouts for someone to come and look. Along the whole tree line the dead have turned to face the Hollow. Some are kneeling. Here and there one lies down and does not get up.'],
          ['Aggie', 'Some. Not all. It calls them. It cannot send them. There is nowhere to send them to.'],
          ['', 'Under the cellar floor something heavy moves. Dust falls from the vault. Behind the western frame a slab the size of a barn door has dropped a hand’s breadth, and warm air is coming round its edges.'],
          [L, 'The under-road. The ringers sealed it with the bells when they took them down, to keep what was at the far end from coming up into the Hollow.'],
          [L, 'I said I knew where it goes. It goes to Carrowmere, where the king kept his court. It is how he came to the hill. I came by it too. I was not always a woman who lived in a cave.'],
          [L, 'You asked for everything, and I am saying it. I was of his household. The rest I will tell you on the road, as it comes. It comes hard.', 'lis=terms'],
          [L, 'I was of his household. Let me tell the rest on the road. I will tell it.', 'lis=forgiven'],
        ], take: ['bell_north', 'bell_east', 'bell_south', 'bell_west'], banter: 'hung', note: 'The four Bells rang together in the cellar of the Last Toll. The dead at the tree line turned to them. A road has opened under the hill, to Carrowmere, where the king kept his court. Lisandra says she was of his household.' },
    ],
    reward: { gold: 3000, xp: 1, points: 2, flags: ['bells'], open: ['kingsroad'], boon: true }, done: 'The Bells are hung. The under-road is open.' },
];

export const ACT2 = [...NORTH, ...EAST, ...SOUTH, ...WEST, ...PEAL];
