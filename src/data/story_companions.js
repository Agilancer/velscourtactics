// What twelve of the company want for themselves. Each line begins by itself once its companion has joined and the
// road has come far enough (`after`), and each is tied to places the road passes through.
const L = 'Lisandra';
const comp = (hero, id, name, after, intro, steps, reward, done) => ({ id, line: 'companion', hero, name, after, intro, steps, reward, done });

export const COMPANIONS = [
  comp('mortimer', 'c_mortimer', 'The Blue Dress', 'm05', [
    ['Mortimer', 'I keep a ledger. Every burial in thirty years, with the day, the plot, and what I dressed them in. People think the last is morbid. It is how I know them now, at a distance, in the trees.'],
    ['Mortimer', 'The first entry is my wife. Edda. I was a joiner then. Nobody else would wash her, so I did, and afterwards I found I could not go back to making chairs.'],
    ['Mortimer', 'She is not in the pines. I have looked at every one of them. I should like to go through the ledger properly. Will you come down to the crypt with me?'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.crypt', say: 'Go down to the Old Crypt with Mortimer.',
      scene: [
        ['', 'He reads the ledger by a candle stub, one finger on the line. Every few entries he looks up at a niche, and nods, or does not.'],
        ['Mortimer', 'Empty. Empty. Still here, God rest him. Empty. Six of mine have gone out of this room that I have not yet seen in the trees. I dressed them. I ought to be the one.'],
      ], note: 'Mortimer keeps a ledger of everyone he has buried, and what he dressed them in.' },
    { t: 'kill', kind: 'any', n: 6, zone: 'hollow', poi: 'hollow.cryptwood', say: 'Help Mortimer put down six of those he buried.',
      scene: [
        ['Mortimer', 'Aldith Crane, in her market shawl. Old Peter, in his brother’s coat, because his own was past wearing. I have struck all six from the book.'],
        ['Mortimer', 'Edda was a fen woman. From Saltlow, on the causeway. I have been a fool. She would not stand about in a pine wood. She would walk home.'],
      ], note: 'Six of Mortimer’s dead are down. His wife Edda was from the fen. He thinks she has walked home.' },
    { t: 'find', zone: 'blackvigil', poi: 'blackvigil.chapel', say: 'Look for Edda among the dead at Blackvigil, when the south road is open.',
      scene: [
        ['', 'In the Watch Chapel the names of the eleven drowned villages are cut into the wall. A woman in a blue dress stands with her face a hand’s breadth from the stone, at the place where it says Saltlow.'],
        ['Mortimer', 'That is the blue. It was her good one. I thought she would want to be seen in it.'],
        ['', 'He asks you to wait by the door. He is not long. When he comes back he has her wedding ring, and he puts it on his smallest finger, where it almost fits.'],
        ['Mortimer', 'She did not know me. I did not expect it. I told her about the chairs anyway.'],
      ], note: 'Mortimer found his wife in the Watch Chapel at Blackvigil and laid her down himself.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'Mortimer wants to look along the line beyond the door.',
      scene: [
        ['', 'She is a long way down the line, among the thirty-year dead. She is wearing the blue. She looks at Mortimer for some time, as you would at a face you know from somewhere.'],
        ['Edda', 'You got old. You have my ring on the wrong finger.'],
        ['Mortimer', 'It will not go on the right one.'],
        ['Edda', 'I wanted the grey, Mort. The blue pinched under the arms. Thirty years I have been standing in it.'],
        ['Mortimer', 'I am sorry. I thought you would want to look well.'],
        ['Edda', 'I know you did. It was a kind thought. Next time, ask.'],
      ], note: 'Edda Vael told her husband she had wanted the grey dress.' },
  ], { gold: 4000, xp: 0.8, points: 1, items: [{ slot: 'ring', rar: 3 }] }, 'Mortimer has struck the first name from his ledger.'),

  comp('wren', 'c_wren', 'Nine Houses', 'm04', [
    ['Wren', 'I have not been back to Ashgrove. I tell people there is nobody to go home to. That is so. It is also so that there are nine doorsteps there with people standing on them, and I know each of them, and I have left them standing.'],
    ['Wren', 'I do not want help with the bow. I want somebody there, so that I cannot turn round at the first house.'],
  ], [
    { t: 'kill', kind: 'any', n: 9, zone: 'hollow', poi: 'hollow.ashgrove', say: 'Go with Wren to Ashgrove, on the east track. Nine are standing there.',
      scene: [
        ['Wren', 'The Cobbs. Old Mother Reave. The Dunnings, both, and the lodger. Hal Tarrow, who taught me to string a bow. That is eight houses.'],
        ['Wren', 'The ninth was ours. There was nobody on the step. I looked inside. My mother’s loom is standing with the work still on it. That is all.'],
      ], note: 'Wren put down the dead of Ashgrove, house by house. Her own house was empty.' },
    { t: 'wait', days: 2, say: 'Wren is digging at Ashgrove. She has asked for two days and no help.',
      scene: [
        ['', 'She comes back with her hands wrapped in rag. She has dug eight graves in two days, with a spade from the Cobbs’ shed.'],
        ['Wren', 'I heard the dogs that night. I was a mile out, up an oak, waiting on a buck. I heard every dog in Ashgrove start at once, and then stop, one after another. I knew what that was. I stayed in the tree until it was light.'],
      ] },
    { t: 'choice', say: 'Wren has asked you a question.',
      choice: { id: 'wren', title: 'Wren’s question', sub: 'She stayed in the tree until it was light. She asks what you would have done.',
        options: [
          { id: 'same', name: 'I would have stayed in the tree', desc: 'One bow would have made a tenth grave.',
            scene: [['Wren', 'I have told myself that. It sounds different from somebody else. I do not know that I believe it yet. Thank you for saying it plainly.']] },
          { id: 'unknown', name: 'I do not know what I would have done', desc: 'Nobody knows that until the night comes.',
            scene: [['Wren', 'No. That is honest. Everybody else has been very sure, one way or the other. None of them were up the tree.']] },
        ] },
      note: 'Wren heard the dogs of Ashgrove stop one by one, and stayed in her tree until morning.' },
    { t: 'go', zone: 'warrens', poi: 'warrens.market', say: 'Wren’s family is unaccounted for. Hides from the east track were sold on the salt road. Look in the Thieves’ Market.',
      scene: [
        ['', 'At a goblin stall in the Thieves’ Market hangs a row of deer hides, scraped the Ashgrove way, flesh side out. The woman minding them is sixty and has Wren’s jaw.'],
        ['Wren', 'Mother.'],
        ['', 'It comes out that they left for the salt road with the season’s hides nine days before the dead came. They were robbed on the way, and stranded here, and they have been working off a debt to a goblin broker. They heard the dead had gone through the east track. They believed she was the one who was gone.'],
        ['Wren', 'Nine houses. Eight graves. I have been burying my own family for a year, and they were here selling hides.'],
        ['', 'She is laughing and cannot stop. Her mother holds her by both wrists until she can.'],
      ], note: 'Wren’s family were on the salt road the night Ashgrove fell. They are alive, in the Warrens. She is not the last of Ashgrove.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'Ashgrove has eight graves and a family owed a road home.'),

  comp('brakka', 'c_brakka', 'Going Back', 'n2', [
    ['Brakka', 'The birds are dead. I am not sorry. One of them had my cousin by the hair. But my mother was laid out on those stones, and the birds took her clean, and she did not rise. That is finished now. The next Karn to die gets up.'],
    ['Brakka', 'So we cannot stay in the pass. We go back up to the Hold, where there is rock to bury under and a door to shut. Someone has to go first and light the hearth. It is the law. A Karn hall is nobody’s until its fire is lit by one of the blood.'],
  ], [
    { t: 'find', zone: 'frostgate', poi: 'frostgate.eyrie', say: 'Climb to the Eyrie with Brakka for what the birds kept.',
      scene: [
        ['', 'The nest is woven of fleece and hair, and of small bright things. Brakka goes through it on her knees. She finds eleven arm-rings, and knows nine of them.'],
        ['Brakka', 'This was my mother’s. See the notch. She cut that on my brother’s head, by accident, and never mended it. She said it would remind him to duck.'],
      ], give: 'karn_ring', note: 'Brakka found her mother’s arm-ring in the harpies’ nest.' },
    { t: 'kill', kind: ['ghoul', 'bone_knight', 'plague_knight'], n: 8, zone: 'karnhold', say: 'Clear the Great Hall of Karn Hold.',
      scene: [
        ['Brakka', 'They were ours once, every one of them. Guest-right kept them standing. I have thanked each one. It is all I had to give them.'],
      ] },
    { t: 'find', zone: 'karnhold', poi: 'karnhold.hall', say: 'Stand by while Brakka lights the hearth of Karn Hold.',
      scene: [
        ['', 'The hearth of the Great Hall is big enough to stable a horse in. The last fire laid in it is two hundred years old. Brakka does not use it. She clears it out with her hands and lays her own.'],
        ['', 'She hangs the notched ring on the hook over the mantel, where nine other hooks are empty.'],
        ['Brakka', 'I am Brakka, Ingrid’s daughter. I light this for Karn. Whoever comes to this fire in peace eats before I do.'],
        ['Brakka', 'There. It is said. I will send word down to Maren. They can be here before the snow shuts the pass.'],
        ['Brakka', 'I am not staying. Somebody else can sit in the big chair. I told you once that nobody goes back by talking about it. Now they can go, and I have a road to finish.'],
      ], take: 'karn_ring', note: 'Brakka lit the hearth of Karn Hold. The Karn folk can go home.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'There is a fire in Karn Hold.'),

  comp('ismene', 'c_ismene', 'Who Is Owed', 'e5', [
    ['Ismene', 'There is a register here. The Chair at Asur kept a list of every child born with the art, by year. I want the last page.'],
  ], [
    { t: 'find', zone: 'asur', poi: 'asur.archive', say: 'Find the Register of the Gifted in the Archive of Asur.',
      scene: [
        ['', 'The register runs to ninety volumes. In the last, the entries thin. A year with forty names. A year with six. Then a single line, a girl, born in a village called Thornby. After that the clerk has ruled the columns for another eleven years and written nothing in them.'],
        ['Ismene', 'He kept ruling the page. Eleven years. He must have thought it was a bad harvest.'],
        ['Ismene', 'I learned every word I have out of books that were written for children who could already do it. Imagine a manual of swimming, and no water anywhere. It took me nine years to light a candle. I should like to see the place where the water went.'],
      ], note: 'The last child born with the art was a girl from Thornby, two hundred years ago. The clerk went on ruling the page for eleven years.' },
    { t: 'go', zone: 'marches', poi: 'marches.field', say: 'Take Ismene to the Field of Standards, where the land was drunk dry.',
      scene: [
        ['', 'Ismene kneels in the black grass and breaks off a blade. She holds it close, the way she holds a page. Then she holds it at arm’s length and reads the lettering on a standard pole thirty yards off, aloud, without her glass.'],
        ['Ismene', 'There is some left in the ground here. A film, like the damp in a cup. I can feel what it would have been to have it come when called.'],
        ['Ismene', 'It is gone again. Well. Now I know what I was robbed of. I had only ever had it described to me.'],
      ], note: 'On the Field of Standards Ismene felt, for a moment, what the art was like before it was taken.' },
    { t: 'find', zone: 'seat', poi: 'seat.cells', say: 'Ismene wants to see the Counting Room at the Seat.',
      scene: [
        ['', 'In a room off the great hall there are shelves, and on them, in the king’s own hand, an account. Every acre he drank, and the yield. Against each is written what it was spent on. It is the same entry down every page for two hundred years: the door.'],
        ['Ismene', 'I came to present a bill. I had the sum worked out. Nine years of my life, my eyes, and every child since who should have had it for nothing.'],
        ['Ismene', 'There is nothing to collect. He did not keep a grain of it. He poured it all into holding a door shut with his back. I do not know who I am to be angry at now. I shall have to think.'],
        [L, 'He never spent a thing on himself. Not then either. It made him very hard to refuse.'],
      ], note: 'The king kept accounts. Everything he took from the land was spent on holding the Last Door.' },
  ], { gold: 9000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 4 }] }, 'Ismene has seen the account. Nothing was kept back.'),

  comp('leif', 'c_leif', 'The Relief', 'm06', [
    ['Leif', 'Permission to speak. The Warden is down and the fort stands empty. Nobody has closed the watch. There is a form for it. The roll is read at the gate and the last sentry is stood down by name. I was the last sentry. I cannot stand myself down.'],
  ], [
    { t: 'go', zone: 'hollow', poi: 'hollow.fort', say: 'Go back to the Border Fort with Leif and read the roll.',
      scene: [
        ['', 'He reads the roll at the gate in a parade voice, sixty names and then forty more. After each he waits the regulation moment for an answer. Then he says “stood down”, and makes a mark.'],
        ['Leif', 'Private Palehelm. Present.'],
        ['', 'He looks at you. It takes you a moment to see what he needs.'],
        ['', 'You tell him he is stood down. He makes the mark. His hand is shaking so that it goes through the paper.'],
      ], note: 'Leif read the roll of the Border Fort at its gate, and was stood down.' },
    { t: 'wait', days: 1, say: 'Leif has asked to keep one more night on the wall, off duty.',
      scene: [
        ['Leif', 'I slept. On the wall, sitting up, with nobody posted. Eleven weeks I did not dare. Nothing came.'],
        ['Leif', 'There is one thing in the orderly room I never understood. A standing order, older than the Warden. Relief will come from Karn Hold at the thaw. Every warden signed under it when he took the fort. Forty signatures. Nobody ever crossed it out.'],
      ] },
    { t: 'find', zone: 'karnhold', poi: 'karnhold.gate', say: 'Look for the Border Fort’s relief order at Karn Hold.',
      scene: [
        ['', 'In the gatehouse of Karn Hold a marching order is nailed to the duty board. A company of sixty, to relieve the Border Fort at the thaw. It is sealed and countersigned, and dated the spring the Hold fell. The sixty packs are still in a row beneath it, strapped and ready.'],
        ['Leif', 'They were coming. They had their packs on the floor.'],
        ['Leif', 'Two hundred years of garrisons waited on that. My father’s father, and me. And it was true the whole time. It was only late.'],
        ['', 'He takes the order down, folds it in four, and puts it inside his coat.'],
        ['Leif', 'I will file it at the fort. Received, with the date. Somebody should close it properly.'],
      ], note: 'The relief promised to the Border Fort was real. Sixty packs lie ready in the gatehouse of Karn Hold, where the company died before it could march.' },
  ], { gold: 2500, xp: 0.8, points: 1, items: [{ slot: 'helm', rar: 3 }] }, 'The Border Fort’s oldest order is closed.'),

  comp('rodrigo', 'c_rodrigo', 'The Four Who Walked', 'm07', [
    ['Rodrigo', 'Four came through the gate with me that night. Benat, Ysolde, the boy Marco, and old Teresa from the kitchens. We split up at the first well, so that one company would not drink it dry. I said I would find them when I had found water. I found the Hollow, and I stopped looking.'],
  ], [
    { t: 'go', zone: 'glasssea', poi: 'glasssea.oasis', say: 'Ask at the Last Well for the four who left the Dry Court with Rodrigo.',
      scene: [
        ['', 'The water-sellers at the Last Well keep a tally stick for every stranger who has drunk on credit. Three sticks have a gate notched at the top, which is the sign for Dry Court folk.'],
        ['Rodrigo', 'Benat paid his off. This one is Teresa’s. It stops after six notches. And this is the boy’s. It is still being cut. Last notch nine days ago.'],
        ['Rodrigo', 'Nothing for Ysolde. She never came this far.'],
      ], note: 'Three of the four who left the Dry Court with Rodrigo reached the Last Well. One is still drinking there on credit.' },
    { t: 'find', zone: 'glasssea', poi: 'glasssea.ruin', say: 'Look for Ysolde at the Buried Gate.',
      scene: [
        ['', 'In the lee of the Buried Gate is a low cairn of glass slag. A lance is planted at its head, with a Dry Court pennon on it, bleached white. Somebody built this with care, and came back at least once to straighten the lance.'],
        ['Rodrigo', 'Benat built that. He always planted a lance too deep. She died two days from the gate. Two days. If I had not told them to scatter she would have had my water.'],
        ['Rodrigo', 'She would also have had my company, and I was poor company that year. I will leave it. He did it well.'],
      ], note: 'Ysolde of the Dry Court gate is buried under glass at the Buried Gate. She died two days after she walked out.' },
    { t: 'go', zone: 'warrens', poi: 'warrens.cistern', say: 'The boy Marco carries water for the goblins. Find him at their cistern.',
      scene: [
        ['', 'A lanky young man with a yoke and two skins is filling them at the goblins’ cistern. He was twelve when he walked out of the Dry Court. He is not twelve now. He sets the skins down very carefully when he sees who it is.'],
        ['Marco', 'Sergeant. You said you would come back when you found water.'],
        ['Rodrigo', 'I found it. I ought to have come back the same week. I have no reason to give you that would stand.'],
        ['Marco', 'Teresa said you would not come. Benat said you would. They argued about it until she died. He has a farm now, north of the salt road, with a real well. He said if you ever turned up I was to tell you the gate is open.'],
        ['Marco', 'It is what he calls the farm. Open Gate. He thought that was very clever.'],
        ['Rodrigo', 'It is. It is clever. Tell him I said so.'],
      ], note: 'Marco, the boy who left the Dry Court, is grown and alive. Benat has a farm with a well. They named it for the gate Rodrigo opened.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'Two of the four are living. One has a well.'),

  comp('paloma', 'c_paloma', 'One Boot', 'm07', [
    ['Paloma', 'Tomas walked east. Everybody at Last Water saw him go. He said the water must be going somewhere, and he would follow the dry bed until he found where. He was a stubborn man. I should have gone with him. I had bread in the oven.'],
  ], [
    { t: 'go', zone: 'hollow', poi: 'hollow.court', say: 'Follow the dry riverbed east from Last Water, as far as the Dry Court.',
      scene: [
        ['', 'The bed of the old river runs under the wall of the Dry Court through a culvert. In the dust of the culvert, kept from the wind, is a line of prints going in: a boot, a bare foot, a boot, a bare foot.'],
        ['Paloma', 'That is him. He rolls the left. I have darned every sock he owned on that side.'],
        ['Paloma', 'He went under the wall. Nobody came out of there for six years. But he was not of the Court. He owed that king nothing. He would not have stood still for him.'],
      ], note: 'Paloma’s husband left tracks under the wall of the Dry Court: one boot, one bare foot.' },
    { t: 'find', zone: 'glasssea', poi: 'glasssea.court', say: 'The river went on east under the sand. Look for Tomas in the Heir’s Court.',
      scene: [
        ['', 'In a storeroom of the Heir’s Court, among the water jars, is a pallet and a row of scratches on the wall, for days. There are a great many. Above them someone has drawn a map of the river with a nail, culvert to culvert, all the way to a place marked with a cross.'],
        ['Paloma', 'She kept him. The Heir. A man who knew where the water went was worth more than a well. He drew this for her. Six years.'],
        ['', 'At the foot of the pallet is one boot. It has been resoled twice with jar leather, by a man who had time.'],
        ['Paloma', 'So he had a boot on each foot at the end. Just never a pair.'],
      ], give: 'boot', note: 'Tomas Greywater was held six years in the Heir’s Court, mapping the buried river for her.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'Paloma has both boots. She wants to look along the line beyond the door.',
      scene: [
        ['', 'He is among the recent dead, a broad man with a walker’s lean. He is barefoot on one side. He sees what she is carrying before he sees her face.'],
        ['Tomas', 'You went to the cobbler’s.'],
        ['Paloma', 'It was ready the day after you left. You never could wait a day for anything.'],
        ['Tomas', 'I found where it went, Pal. It goes under the Glass Sea and comes up sweet in a cistern, in a place the size of our kitchen. I was going to come home and tell you.'],
        ['Paloma', 'I know where it comes up. I have had a drink of it.', 'cistern=lastwater'],
        ['Paloma', 'I know. They have it sealed. It will be there when it is wanted.', 'cistern=sealed'],
        ['', 'She kneels and puts the boots on him, one and then the other, and ties them. It is not a thing that should be possible here. Neither of them remarks on it.'],
      ], take: 'boot', note: 'Paloma found her husband in the line and gave him his boots.' },
  ], { gold: 4000, xp: 0.8, points: 1, items: [{ slot: 'ring', rar: 3 }] }, 'Tomas Greywater has both his boots.'),

  comp('clemency', 'c_clemency', 'The Week Before', 'm08', [
    ['Clemency', 'I told you nobody sent me away. That is not all of it. On the Tuesday the Abbess moved me from the dormitory to the gatehouse, to sleep by the porter. She gave no reason. On the Friday I walked out, because it felt like a punishment. On the Monday the water came through the dormitory first.'],
    ['Clemency', 'She knew, or she did not. If she knew, she chose one of us to send to the dry end of the house. I want to see my cell, and I want to see the porter’s book.'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.abbey', say: 'Go back to the Swamp Abbey with Clemency for the porter’s book.',
      scene: [
        ['', 'The porter’s book is on its shelf in the gatehouse, above the tide line. The last week is in the Abbess’s own hand, since the porter was ill.'],
        ['', 'On the Tuesday there is a note. The sluice warden at the Vigil has written to say the gates are unsound and he fears for the low ground, and that he has orders not to say so. The Abbess records that she cannot move twenty sisters on a rumour without starting a flight from every village in the fen. She will move one. The youngest.'],
        ['Clemency', 'The youngest. That is all it was. I was no better than the others. I was born latest.'],
      ], note: 'The Abbess was warned the sluices were unsound. She could not move the whole house without starting a panic, so she moved the youngest novice to the gatehouse. That was Clemency.' },
    { t: 'find', zone: 'blackvigil', poi: 'blackvigil.undercroft', say: 'A sluice warden at the Vigil wrote the warning. Find what became of him.',
      scene: [
        ['', 'In the Flooded Stores a cell door stands open under two feet of water. A man was shut in here before the flood, and never let out. He scratched the stone as high as he could reach: a list of the eleven villages, each with a tick, and beside the Abbey a tick and a question mark.'],
        ['Clemency', 'He warned them all. Every village. Ser Aldous locked him up for it, and then did the thing he had warned them of.'],
        ['Clemency', 'He did not know whether his letter reached us. It did. One of us is alive because of it. I should like him to know that. I do not know how to tell a man two feet under water.'],
        ['', 'She says it aloud anyway, with her hand flat on the wall beside the question mark.'],
      ], note: 'A sluice warden named in no record warned every village in the fen and was locked in the Vigil’s stores for it. His warning saved one novice.' },
    { t: 'find', zone: 'stillwater', poi: 'stillwater.jetty', say: 'Look for the sluice warden among the drowned in the Still Water.',
      scene: [
        ['', 'He stands a little apart from the villages, a small man with a ring of keys at his belt, holding his lantern lower than the rest, as if he were not sure he had a right to one.'],
        ['Clemency', 'You wrote to the Abbey on a Tuesday. The letter came. She moved one of us to high ground. It was me.'],
        ['The Sluice Warden', 'One.'],
        ['Clemency', 'One.'],
        ['The Sluice Warden', 'I had thought none. I have stood here thinking none. One is a great deal more than none. What is your name?'],
        ['Clemency', 'Clemency Hopewell.'],
        ['The Sluice Warden', 'Mine was Piers Lode. Nobody has asked. You may tell them, if it comes up.'],
      ], note: 'The sluice warden’s name was Piers Lode. He knows now that his warning saved one.' },
  ], { gold: 5000, xp: 0.8, points: 1, items: [{ slot: 'amulet', rar: 3 }] }, 'Clemency knows why she was moved. Piers Lode knows it was not for nothing.'),

  comp('eluned', 'c_eluned', 'The Long Verses', 's1', [
    ['Eluned', 'A keen has a verse for every way of dying. Fever, childbed, the plough, the water. You sing the one that fits, with the name in it, and they stay down. That is the craft. For the eleven villages there was no verse. Nobody had drowned two thousand at once before. I sang the water verse two thousand times, and it did not hold.'],
    ['Eluned', 'I need the names. All of them. Then I can make the verse that fits.'],
  ], [
    { t: 'find', zone: 'blackvigil', poi: 'blackvigil.chapel', say: 'Copy the names of the drowned from the wall of the Watch Chapel.',
      scene: [
        ['', 'She does not write them down. She walks the wall with one hand on the stone and says each name once, under her breath. It takes four hours.'],
        ['Eluned', 'Two thousand and four. I counted as I went.'],
        ['Eluned', 'There ought to be more. There were infants not yet named. A keen for a child with no name uses the mother’s. I will need to know whose they were.'],
      ], note: 'Eluned learned the two thousand and four names on the chapel wall by saying each one once.' },
    { t: 'find', zone: 'vaults', poi: 'vaults.strongroom', say: 'The Vigil kept parish rolls in its Strongroom. Find the births.',
      scene: [
        ['', 'The parish rolls are in a lead box, dry. In the last month before the flood two births are entered with a blank where the name should be: a girl to Maud Saltlow, a boy to Anne Reddick.'],
        ['Eluned', 'Two thousand and six. Maud’s girl. Anne’s boy. That is how they will go in.'],
        ['Eluned', 'It is a long verse. It will take me a night to sing through, and I must not stop. If I stop, I start again.'],
      ], note: 'Two unnamed infants bring the count of the drowned to two thousand and six.' },
    { t: 'go', zone: 'tidewrack', poi: 'tidewrack.strand', say: 'Eluned will sing the verse on the Bell Strand, where the fen water meets the sea.',
      scene: [
        ['', 'She sings from dusk. The verse has a slow line that comes round like an oar stroke, and on every stroke there is a name. The company takes turns to sit up with her. Nobody suggests she rest.'],
        ['', 'A little before dawn she reaches Maud’s girl and Anne’s boy. She sings them twice, and then she is quiet.'],
        ['', 'Out on the bar, at the turn of the tide, shapes that had been standing in the shallows since before any of you were born lie down in the water, in ones and twos, and then in dozens.'],
        ['Eluned', 'That is the verse. I shall teach it to somebody. It ought not to be only in me.'],
      ], note: 'Eluned sang the names of the drowned through one night on the Bell Strand. At the turn of the tide they began to lie down.' },
  ], { gold: 4000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'There is a verse for the eleven villages now.'),

  comp('dafydd', 'c_dafydd', 'Docked', 'm09', [
    ['Dafydd', 'The foreman is called Gethin Pryce. Was. He docked a man a day’s pay if he coughed on the line, on the ground that a cough is time not spent shovelling. My father dropped on the night shift. Pryce docked him the rest of the shift and sent the stoppage slip to my mother.'],
    ['Dafydd', 'I kept the slip. I have had it in my cap for thirty years.'],
  ], [
    { t: 'kill', kind: ['slagback', 'cinder'], n: 6, zone: 'emberroad', say: 'Pryce walks the line with a furnace on his back. Hunt the slagbacks of the Ember Road until he is found.',
      scene: [
        ['', 'The sixth has a tally board chained to its wrist, and is still trying to mark it with a hand that has run like wax. Dafydd asks for it to be left to him. He takes his time.'],
        ['Dafydd', 'That was him. I thought I should feel more. He did not know me. I have shovelled for that man since I was fourteen, and he did not know me from a post.'],
        ['', 'He takes the board. On it, under thirty years of soot, are the stoppages for the last shift before the fire. Every man on the line is on it.'],
        ['Dafydd', 'He docked the whole shift. For leaving their places. The night of the fire.'],
      ], give: 'tally', note: 'Dafydd killed the foreman Pryce on the Ember Road. Pryce’s tally board docks every man on the line for leaving his place, on the night of the fire.' },
    { t: 'find', zone: 'redoubt', poi: 'redoubt.command', say: 'The stoppages were sent to the Company’s pay office in the Redoubt. Find the wage books.',
      scene: [
        ['', 'The wage books fill a wall of the Command Hall. Dafydd cannot read fast, and will not be helped. He goes down the columns with a blackened thumb.'],
        ['Dafydd', 'Here. Coldiron, E. Thirty-one years. Stoppages, stoppages. And a line at the foot in another hand. Balance held against burial.'],
        ['Dafydd', 'They kept back his pay to bury him. And then they burned him in the Crucible for nothing, and kept the balance too. It is the same line under every name on this page.'],
        ['Florian', 'It is a suspense account. I posted to it for eleven years. I was told it was for the families. I never once saw a draft go out of it. I did not ask.', 'hero:florian'],
      ], note: 'The Iron Company held back each dead worker’s pay “against burial”, then burned them and kept it.' },
    { t: 'bring', item: 'tally', zone: 'foundry', poi: 'foundry.bellows', say: 'Take the foreman’s tally board to the Bellows Room.',
      scene: [
        ['', 'In the Bellows Room, under the three thousand plates, Dafydd sets the tally board on the floor and breaks it across his knee. He puts the halves in the mouth of the great bellows.'],
        ['', 'Then he takes the slip out of his cap. He unfolds it, and reads it once more, and pins it to the wall beside row nine with a horseshoe nail.'],
        ['Dafydd', 'There. That goes with the plate. If they are going to keep a record, they can keep the whole of it.'],
        ['Dafydd', 'I am sixty-one. I have been angry since I was fourteen. I do not know what I am like without it. Quieter, I suppose.'],
      ], take: 'tally', note: 'Dafydd pinned his father’s stoppage slip beside his plate in the Bellows Room.' },
  ], { gold: 4000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'The record in the Bellows Room is whole.'),

  comp('jasper', 'c_jasper', 'One All the Way Through', 'm10', [
    ['Jasper', 'Forty-three names in the town book, and for each of them I have a day and a direction. “Went into the pines with the grey woman, north.” I wrote them because nobody else would. I should like to finish even one.'],
    ['Jasper', 'Lisandra will not talk to me about them. She says she remembers each one and that it is hers to carry. I think it is the town’s as well.'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.well', say: 'Jasper wants to match the marks on the well to the names in his book.',
      scene: [
        ['', 'He lays the town book open on the rim and goes along the marks with a wax pencil, numbering them. Lisandra watches from across the square. She does not stop him.'],
        ['Jasper', 'The nineteenth is Edmund Lark. I have him. The first is only “a woman from Thornby, a potter”. Hester Marrow, you say. Good. That is two.'],
        [L, 'The thirty-first was Anwen Price. She sang. Write that she sang.'],
        ['', 'It is all she offers. Jasper writes it down as if it were a deed to land.'],
      ], note: 'Jasper has begun matching the forty-three marks on the well to the names in the town book.' },
    { t: 'find', zone: 'hollow', poi: 'hollow.fort', say: 'Some of the forty-three died on the north road. Search the Border Fort for what they carried.',
      scene: [
        ['', 'In the guardroom is a shelf of effects taken from strangers found dead on the road, each tied in a cloth with a date. The garrison kept them in case of claim. There are seven bundles.'],
        ['Jasper', 'A pipe. A child’s shoe, carried for luck. A letter begun, to a sister, that gets as far as “I am well and”. I can put a name to five of these by the dates.'],
        ['Jasper', 'I am going to write to the sister. I do not know if there is still a sister.'],
      ], note: 'Seven bundles of belongings at the Border Fort. Jasper has matched five to names.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'The forty-three stand together beyond the door. Take Jasper to them.',
      scene: [
        ['', 'Jasper stands in front of the forty-three with the book open and his pencil out, and for some time he cannot speak. Hester Marrow takes pity on him.'],
        ['Hester Marrow', 'You are the one who wrote us down. We heard. Go on, then. Start with me. I was born at Thornby, the year of the wet harvest. My father threw pots and so did I. I had a sweetheart called Will, and I was unkind to him.'],
        ['', 'It takes the rest of that grey day. They queue for him, patiently, as they have learned to. He fills the book and writes on into the endpapers.'],
        ['Jasper', 'Forty-three, all the way through. I asked each of them how they would like it to end. Most said: “and was missed.” I have put that.'],
      ], note: 'Jasper wrote down the lives of all forty-three, as they told them. Most asked that it end: and was missed.' },
  ], { gold: 5000, xp: 0.8, points: 1, items: [{ slot: 'amulet', rar: 3 }] }, 'The town book has forty-three lives in it.'),

  comp('homunculus', 'c_homunculus', 'The Praying and the Hammer', 'm11', [
    ['Homunculus', 'The frames in Aggie’s cellar are oak, and sound. A bell does not hang from a frame, though. It hangs from a headstock, the cross-piece it swings on, and the ringers took those with them. If four bells are coming home, they will need hanging, and I will need to know how it was done.'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.inn', say: 'Look over the old frame in the cellar of the Last Toll with Homunculus.',
      scene: [
        ['', 'He goes over the sockets in the cellar wall with his fingertips, and then with a rule.'],
        ['Homunculus', 'You see the wear on the sockets. Bronze did that, not iron. The headstocks were bronze, and they went with the bells. Without them you can hang a bell as you would a ham. It will not ring. It will clank.'],
        ['Homunculus', 'They were cast where the bells were. I can forge iron. I cannot cast bronze. Somebody at the Underforge will have to show me, and I do not learn quickly.'],
      ], note: 'The bell frames in the cellar of the Last Toll have lost their bronze headstocks. Homunculus means to learn to cast them.' },
    { t: 'go', zone: 'foundry', poi: 'foundry.casting', say: 'Take Homunculus to the Casting Hall of the Underforge.',
      scene: [
        ['', 'Ilse Brandt gives him the worst job in the hall, which is ramming sand, and watches him do it for half a day without a word.'],
        ['Ilse', 'You pray while you ram. I can see your lips. What do you say?'],
        ['Homunculus', 'I ask that it come out sound.'],
        ['Ilse', 'So do I. Only I ask the sand. You may pour.'],
        ['', 'The first headstock comes out with a cold shut across the middle, and she has him break it up. The second also. The third rings when she flicks it with a fingernail.'],
        ['Homunculus', 'I have prayed at that anvil every night for twenty years, and never once felt answered. That is the first thing I have made that answered back.'],
      ], give: 'headstock', note: 'Homunculus cast a sound bronze headstock at the Underforge, on the third pour.' },
    { t: 'bring', item: 'headstock', zone: 'hollow', poi: 'hollow.inn', say: 'Carry the headstocks home and hang the frame.',
      scene: [
        ['', 'He fits the frame in a day and a night, alone, by lamplight, with the cellar door shut. In the morning he calls Aggie down to see it. It looks like nothing much: old oak, four bronze yokes, and room under each.'],
        ['Homunculus', 'I thought it was one or the other, the praying or the hammer. I thought I had been doing the wrong one. I think now it is the same thing, done with different ends of the arm.'],
        ['Aggie', 'It is a very fine frame. You have got sand in my cellar.'],
      ], take: 'headstock', note: 'The frames in the cellar of the Last Toll are whole again, with headstocks of Homunculus’s casting.' },
  ], { gold: 3500, xp: 0.8, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'The Bells will hang from a frame made in the Hollow.'),
];
