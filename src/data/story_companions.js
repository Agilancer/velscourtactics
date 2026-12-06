// What twelve of the company want for themselves. Each line begins by itself once its companion has joined and the
// road has come far enough (`after`), and each is tied to places the road passes through.
const L = 'Lisandra';
const comp = (hero, id, name, after, intro, steps, reward, done) => ({ id, line: 'companion', hero, name, after, intro, steps, reward, done });

export const COMPANIONS = [
  comp('mortimer', 'c_mortimer', 'The Blue Dress', 'm05', [
    ['Mortimer', 'I keep a ledger. Every burial since I started, with the day, the plot, and what I dressed them in. People think that last column’s morbid. It’s how I know them now, from a distance, in the trees.'],
    ['Mortimer', 'First entry’s my wife. Edda. I was a joiner then. Nobody else would wash her, so I did, and after that I couldn’t go back to chairs.'],
    ['Mortimer', 'She isn’t in the pines. I’ve looked at every face out there. I’d like to go through the ledger properly, page by page. Will you come down to the crypt with me?'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.crypt', say: 'Go down to the Old Crypt with Mortimer.',
      scene: [
        ['', 'He reads the ledger by a candle stub, one finger on the line. Every few entries he looks up at a niche, and nods, or does not.'],
        ['Mortimer', 'Empty. Empty. Still here, God rest him. Empty. That’s six of mine gone out of this room that I haven’t seen in the trees. I dressed them. It ought to be me.'],
      ], note: 'Mortimer keeps a ledger of everyone he has buried, and what he dressed them in.' },
    { t: 'kill', kind: 'any', n: 6, zone: 'hollow', poi: 'hollow.cryptwood', say: 'Help Mortimer put down six of those he buried.',
      scene: [
        ['Mortimer', 'Aldith Rowe, in her market shawl. Old Peter, in his brother’s coat, because his own was past wearing. That’s the last of them struck through.'],
        ['Mortimer', 'Edda was a fen woman. Saltlow, out on the causeway. I’ve been a fool. She’d never stand about in a pine wood. She’d walk home.'],
      ], note: 'Six of Mortimer’s dead are down. His wife Edda was from the fen. He thinks she has walked home.' },
    { t: 'find', zone: 'blackvigil', poi: 'blackvigil.chapel', say: 'Look for Edda among the dead at Blackvigil, when the south road is open.',
      scene: [
        ['', 'In the Watch Chapel the names of the eleven drowned villages are cut into the wall. A woman in a blue dress stands with her face a hand’s breadth from the stone, at the place where it says Saltlow.'],
        ['Mortimer', 'That’s the blue. Her good one. I thought she’d want to be seen in it.'],
        ['', 'He asks you to wait by the door. He is not long. When he comes back he has her wedding ring, and he puts it on his smallest finger, where it almost fits.'],
        ['Mortimer', 'She didn’t know me. I didn’t expect her to. I told her about the chairs anyway.'],
      ], note: 'Mortimer found his wife in the Watch Chapel at Blackvigil and laid her down himself.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'Mortimer wants to look along the line beyond the door.',
      scene: [
        ['', 'She is a long way down the line, among the Hollow’s dead. She is wearing the blue. She looks at Mortimer for some time, as you would at a face you know from somewhere.'],
        ['Edda', 'You’ve got old. And you’ve my ring on the wrong finger.'],
        ['Mortimer', 'It won’t go on the right one.'],
        ['Edda', 'I wanted the grey, Mort. The blue pinched under the arms. I’ve stood in it ever since.'],
        ['Mortimer', 'I’m sorry. I thought you’d want to look well.'],
        ['Edda', 'I know you did. It was a kind thought. Next time, ask.'],
        ['', 'He opens the ledger at its first page, crosses out the word blue, and writes grey above it.'],
      ], note: 'Edda Vael told her husband she had wanted the grey dress.' },
  ], { gold: 4000, xp: 0.8, points: 1, items: [{ slot: 'ring', rar: 3 }] }, 'Mortimer has struck the first name from his ledger.'),

  comp('wren', 'c_wren', 'Nine Houses', 'm04', [
    ['Wren', 'I haven’t been back to Ashgrove. I tell people there’s nobody to go home to. That’s true. It’s also true there are doorsteps out there with people standing on them, and I know every one, and I’ve left them standing.'],
    ['Wren', 'I don’t want help with the bow. I want somebody there, so I can’t turn round at the first house.'],
  ], [
    { t: 'kill', kind: 'any', n: 9, zone: 'hollow', poi: 'hollow.ashgrove', say: 'Go with Wren to Ashgrove, on the east track. Nine are standing there.',
      scene: [
        ['Wren', 'The Cobbs. Old Mother Reave. The Dunnings, both, and their lodger. Hal Tarrow, who taught me to string a bow. That’s eight houses.'],
        ['Wren', 'The ninth’s ours. Nobody on the step. I went in. Mother’s loom’s standing with the work still on it. That’s all.'],
      ], note: 'Wren put down the dead of Ashgrove, house by house. Her own house was empty.' },
    { t: 'wait', days: 2, say: 'Wren is digging at Ashgrove. She has asked for two days and no help.',
      scene: [
        ['', 'She comes back with her hands wrapped in rag. She has dug a grave for every house but her own, with a spade from the Cobbs’ shed.'],
        ['Wren', 'I heard the dogs that night. I was a mile out, up an oak, waiting on a buck. Every dog in Ashgrove started at once, and then they stopped, one after another. I knew what that was. I stayed in the tree till it was light.'],
      ] },
    { t: 'choice', say: 'Wren has asked you a question.',
      choice: { id: 'wren', title: 'Wren’s question', sub: 'She stayed in the tree until it was light. She asks what you would have done.',
        options: [
          { id: 'same', name: 'I would have stayed in the tree', desc: 'One bow would only have made one more grave.',
            scene: [['Wren', 'I’ve told myself that. Sounds different coming from somebody else. Don’t know that I believe it yet. Thanks for saying it plain.']] },
          { id: 'unknown', name: 'I do not know what I would have done', desc: 'Nobody knows that until the night comes.',
            scene: [['Wren', 'No. That’s honest. Everybody else has been very sure, one way or the other. None of them were up the tree.']] },
        ] },
      note: 'Wren heard the dogs of Ashgrove stop one by one, and stayed in her tree until morning.' },
    { t: 'go', zone: 'warrens', poi: 'warrens.market', say: 'Wren’s family is unaccounted for. Hides from the east track were sold on the salt road. Look in the Thieves’ Market.',
      scene: [
        ['', 'At a goblin stall in the Thieves’ Market hangs a row of deer hides, scraped the Ashgrove way, flesh side out. The woman minding them is grey, and has Wren’s jaw.'],
        ['Wren', 'Mother.'],
        ['', 'It comes out in pieces. They left for the salt road with the season’s hides a week before the dead came. They were robbed on the way and stranded here, and they have been working off a debt to Nib, a goblin of the market, ever since. They heard the dead had gone through the east track. They thought she was the one who was gone.'],
        ['Wren', 'I dug them graves. I’ve had you dead a year, and you were here selling hides.'],
        ['', 'She is laughing and cannot stop. Her mother holds her by both wrists until she can.'],
        ['Wren', 'I heard the dogs, Mam. I was up the oak. I stayed up it till it was light.'],
        ['Wren', 'Somebody I walk with says they’d have stayed up there too. I’m trying to believe them.', 'wren=same'],
        ['Wren', 'Somebody I walk with says nobody knows what they’d do till the night comes. That’s the only thing anybody’s said I could stand to hear.', 'wren=unknown'],
        ['Wren’s mother', 'Then you keep walking with them. Your father would’ve come down that tree with his knife out, and I’d be selling his hides as well.'],
      ],
      choice: { id: 'debt', title: 'What the family owes', sub: 'Nib found them on the salt road with nothing and fed them, and has had their work ever since. The tally stick hangs on a nail behind the stall.',
        options: [
          { id: 'paid', name: 'Pay Nib what they owe', desc: 'It is a fair debt by goblin reckoning. Settle it, and they leave owing nobody.',
            scene: [
              ['Nib', 'Paid. All of it. Good coin, no clipping. Stick goes in fire.'],
              ['', 'Nib breaks the tally stick across a knee, drops the halves in the brazier, and draws a line under something in a book with a great many columns.'],
            ] },
          { id: 'broke', name: 'Break the tally', desc: 'They were robbed and sold their labour to whoever found them. Snap the stick and let them walk.',
            scene: [
              ['', 'You take the tally stick off its nail and break it. Nib watches the halves go into the brazier and says nothing for some time.'],
              ['Nib', 'Debt was fair. Fed them a year. Now debt is nothing. Nib remembers face.'],
            ] },
        ] },
      then: [['', 'Wren’s mother takes the hides down one at a time and rolls them for the road home.']],
      note: 'Wren’s family were on the salt road the night Ashgrove fell. They are alive, in the Warrens, and free to go home. She is not the last of Ashgrove.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 3 }] }, 'Ashgrove has its graves, and a family on the road home.'),

  comp('brakka', 'c_brakka', 'Going Back', 'n2', [
    ['Brakka', 'The birds are dead. I’m not sorry. One of them had my cousin by the hair. But my mother was laid out on those stones, and the birds took her clean, and she didn’t rise. That’s over now. The next Karn to die gets up.'],
    ['Brakka', 'So we can’t stay in the pass. We go back up to the Hold, where there’s rock to bury under and a door to shut. Someone goes first and lights the hearth. That’s law. A Karn hall’s nobody’s till one of the blood lights its fire.'],
  ], [
    { t: 'find', zone: 'frostgate', poi: 'frostgate.eyrie', say: 'Climb to the Eyrie with Brakka for what the birds kept.',
      scene: [
        ['', 'The nest is woven of fleece and hair, and of small bright things. Brakka goes through it on her knees. She finds a double handful of arm-rings, and knows most of them by their marks.'],
        ['Brakka', 'This was my mother’s. See the notch. She cut my brother’s head with it, by accident, and never had it mended. Said it’d remind him to duck.'],
      ], give: 'karn_ring', note: 'Brakka found her mother’s arm-ring in the harpies’ nest.' },
    { t: 'kill', kind: ['ghoul', 'bone_knight', 'plague_knight'], n: 8, zone: 'karnhold', say: 'Clear the Great Hall of Karn Hold.',
      scene: [
        ['Brakka', 'They were ours, every one. Guest-right kept them standing. I’ve thanked each of them. It’s all I had to give.'],
      ] },
    { t: 'find', zone: 'karnhold', poi: 'karnhold.hall', say: 'Stand by while Brakka lights the hearth of Karn Hold.',
      scene: [
        ['', 'The hearth of the Great Hall is big enough to stable a horse in. The last fire laid in it was laid the week the Hold fell. Brakka does not use it. She clears it out with her hands and lays her own.'],
        ['', 'She hangs the notched ring on a hook over the mantel. The hooks on either side of it are empty.'],
        ['Brakka', 'I’m Brakka, Asa’s daughter. I light this for Karn. Whoever comes to this fire in peace eats before I do.'],
        ['Brakka', 'There. It’s said. I’ll send word down to Maren. They can be up before the snow shuts the pass.'],
        ['', 'At the head of the hall is a chair of black oak, wide enough for two, with the arms worn pale where hands have held them.'],
        ['Brakka', 'When they come up, somebody sits in that. By law it’s whoever lit the fire. I told you once nobody goes back by talking about it. Well, I’ve done it, and I’ve still a road to finish with you. You tell me. Do I sit?'],
      ],
      choice: { id: 'kchair', title: 'The big chair', sub: 'Brakka lit the hearth, so the high seat of Karn Hold is hers by law. Maren Karn kept the folk alive in the pass.',
        options: [
          { id: 'sit', name: 'Sit in it', desc: 'The folk coming up the pass should find one of the blood in the chair. Maren can keep it warm until the road is done.',
            scene: [
              ['', 'She sits. The chair was made for a bigger man and she does not fill it. She stays in it until the fire is down to coals, with her hands on the worn places.'],
              ['Brakka', 'Maren keeps it till I’m back. Then it’s mine, and they’ll have to put up with me.'],
            ] },
          { id: 'maren', name: 'Give it to Maren', desc: 'Maren held what was left of the Karn together for a lifetime in the pass. Brakka has a road to finish, and may not come back from it.',
            scene: [
              ['Brakka', 'Maren, then. She kept them fed in the pass all those winters on goat and temper. She’s earned it twice over.'],
              ['', 'She cuts a mark into the arm of the chair with her knife, the sign of Maren’s hearth, so that nobody coming up the pass will argue it.'],
            ] },
        ] },
      take: 'karn_ring', note: 'Brakka lit the hearth of Karn Hold. The Karn folk can go home.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'There is a fire in Karn Hold.'),

  comp('ismene', 'c_ismene', 'Who Is Owed', 'e5', [
    ['Ismene', 'There’s a register here. The Chair at Asur kept a list of every child born with the art, year by year, as long as there were any. I want to see the last page, if it’s survived.'],
  ], [
    { t: 'find', zone: 'asur', poi: 'asur.archive', say: 'Find the Register of the Gifted in the Archive of Asur.',
      scene: [
        ['', 'The register fills a wall. In the last volume the entries thin: a year with a column of names, then a year with a handful. Then a single line, a girl, born in a village called Fallowby. After that the clerk has gone on ruling the columns, page after page, and written nothing in them.'],
        ['Ismene', 'He kept ruling the page. Years of it. I suppose he thought it was a bad harvest, and the next would be better.'],
        ['Ismene', 'I learned every word I have out of books written for children who could already do it. Imagine a manual of swimming, and no water anywhere. It took me until my eyes were going to light a candle. I’d like to see where the water went, if there’s anywhere it can be seen.'],
      ], note: 'The last child born with the art was a girl from Fallowby. The clerk went on ruling the page for years after.' },
    { t: 'go', zone: 'marches', poi: 'marches.field', say: 'Take Ismene to the Field of Standards, where the land was drunk dry.',
      scene: [
        ['Ismene', 'The Magister had the bearing of this to within a few leagues. I’d have liked to check my sums against his. I can’t, now. I’m doing it on my knees instead.', 'asur=burn'],
        ['', 'Ismene kneels in the white grass and breaks off a blade. She holds it close, the way she holds a page. Then she holds it at arm’s length and reads the lettering on a standard pole across the field, aloud, without her glass.', '!lily=veil'],
        ['Ismene', 'There’s some left in the ground here. A film, like the damp in a cup. I can feel what it would have been, to have it come when it was called.', '!lily=veil'],
        ['Ismene', 'It’s gone again. Well. Now I know what was taken. Before, I’d only ever had it described to me.', '!lily=veil'],
        ['', 'Ismene kneels in the white grass for a long time, with her palms flat on it.', 'lily=veil'],
        ['Ismene', 'Nothing. It’s been drawn up, all of it. Lily has what was here, in that veil of hers. I’ve asked her to let me hold it for an evening. She said I might. I haven’t asked yet.', 'lily=veil'],
      ], note: 'On the Field of Standards Ismene looked for what the art was like before it was taken.' },
    { t: 'find', zone: 'redcourt', poi: 'redcourt.cells', say: 'The king’s accounts are kept in the Withdrawing Rooms of the Red Court. Ismene wants to read them.',
      scene: [
        ['', 'In the Withdrawing Rooms there are shelves, and on them an account in the king’s own hand: the early volumes in a firm clerk’s script, the later ones cramped, as if written on a board across the knees. Every acre he drank, and the yield. Against each is written what it was spent on. It is the same entry down every page: the door.'],
        ['Ismene', 'I came to present a bill. I had the sum worked out. My eyes, the years it took me, and every child since who should have had it for nothing.'],
        ['Ismene', 'There’s nothing to collect. He didn’t keep a grain of it. He poured the lot into holding a door shut with his back.'],
        [L, 'He never spent a thing on himself. Not then either. It made him very hard to refuse.'],
      ],
      choice: { id: 'bill', title: 'Ismene’s bill', sub: 'She has the sum written out. He kept none of what he took.',
        options: [
          { id: 'present', name: 'Present it anyway', desc: 'He kept nothing, and he still took it. Let him read what it cost, to the bottom of the page.',
            scene: [
              ['Ismene', 'Yes. I won’t ask him to pay. I’ll ask him to read it through, standing where I can see him do it.', '!done:v2'],
              ['Ismene', 'There’s nobody on the door to read it now. I’ll take it up and leave it on his chair. Somebody ought to find it there.', 'done:v2'],
              ['', 'She folds the bill along its old creases and puts it inside her coat, against the register page.'],
            ] },
          { id: 'drop', name: 'Leave it with his accounts', desc: 'His account and her bill are the same sum from either end. Put them together and let it rest.',
            scene: [
              ['', 'She slides the bill in at the end of the last ledger, after his final entry, and closes the cover on it.'],
            ] },
        ] },
      note: 'The king kept accounts. Everything he took from the land was spent on holding the Last Door.' },
  ], { gold: 9000, xp: 0.8, points: 1, items: [{ slot: 'weapon', rar: 4 }] }, 'Ismene has seen the account. Nothing was kept back.'),

  comp('leif', 'c_leif', 'The Relief', 'm06', [
    ['Leif', 'Permission to speak. Warden’s down, fort’s empty. Nobody’s closed the watch. There’s a form for it. Roll’s read at the gate and the last sentry’s stood down by name. I was last sentry. I can’t stand myself down.'],
  ], [
    { t: 'go', zone: 'hollow', poi: 'hollow.fort', say: 'Go back to the Border Fort with Leif and read the roll.',
      scene: [
        ['', 'He reads the roll at the gate in a parade voice, every name on it, the living and the dead alike. After each he waits the regulation moment for an answer. Then he says “stood down”, and makes a mark.'],
        ['Leif', 'Private Palehelm. Present.'],
        ['', 'He looks at you. It takes you a moment to see what he needs.'],
        ['', 'You tell him he is stood down. He makes the mark. His hand is shaking so that it goes through the paper.'],
      ], note: 'Leif read the roll of the Border Fort at its gate, and was stood down.' },
    { t: 'wait', days: 1, say: 'Leif has asked to keep one more night on the wall, off duty.',
      scene: [
        ['Leif', 'Slept. On the wall, sitting up, nobody posted. Didn’t dare, all those weeks. Nothing came.'],
        ['Leif', 'One thing in the orderly room I never understood. Standing order, older than the Warden. Relief will come from Karn Hold at the thaw. Every warden signed under it when he took the fort. Nobody ever crossed it out.'],
      ] },
    { t: 'find', zone: 'karnhold', poi: 'karnhold.gate', say: 'Look for the Border Fort’s relief order at Karn Hold.',
      scene: [
        ['', 'In the gatehouse of Karn Hold a marching order is nailed to the duty board. A company of sixty, to relieve the Border Fort at the thaw. It is sealed and countersigned, and dated the spring the Hold fell. The company’s packs are still in a row beneath it, strapped and ready.'],
        ['Leif', 'They were coming. They had their packs on the floor.'],
        ['Leif', 'Every garrison that fort ever had waited on this. My father’s father. Me. And it was true the whole time.'],
        ['', 'He takes the order down, folds it in four, and puts it inside his coat.'],
      ],
      choice: { id: 'relief', title: 'The relief order', sub: 'Leif has the order that never left Karn Hold. The company it names is dead, and still standing to.',
        options: [
          { id: 'file', name: 'File it at the fort', desc: 'Close it properly: Received, with the date, under the standing order it answers.',
            scene: [['Leif', 'Right. Received, with the date. Somebody closes it properly. Might as well be the last man on the roll.']] },
          { id: 'carry', name: 'Carry it to the company', give: 'relief_order', desc: 'The dead of this country keep their posts. If that company is still standing to somewhere, it should have its order.',
            scene: [['Leif', 'Carry it, then. If they’re standing to anywhere, they’ll be waiting on paper. I would be.']] },
        ] },
      note: 'The relief promised to the Border Fort was real. The company’s packs lie ready in the gatehouse of Karn Hold, where it died before it could march.' },
    { t: 'go', zone: 'hollow', poi: 'hollow.fort', when: 'relief=file', say: 'Go back to the Border Fort with Leif to file the relief order.',
      scene: [
        ['', 'In the orderly room the standing order hangs where it always has, with the wardens’ names in a column under it. Leif lays the marching order beside it on the desk, dips the pen twice, and writes across the foot of the standing order: Received.'],
        ['Leif', 'With the date. Regulations.'],
        ['', 'He blots it, pins the two papers together, and hangs them back on their nail.'],
      ], note: 'Leif filed the Karn Hold relief order at the Border Fort: Received, with the date.' },
  ], { gold: 2500, xp: 0.8, points: 1, items: [{ slot: 'helm', rar: 3 }] }, 'The Border Fort’s oldest order is closed.'),

  comp('rodrigo', 'c_rodrigo', 'The Four Who Walked', 'm07', [
    ['Rodrigo', 'Four came through the gate with me that night. Benat, Marisol, the boy Marco, and old Teresa from the kitchens. We split at the first well, so one company wouldn’t drink it dry. I said I’d find them when I’d found water. I found the Hollow, and I stopped looking.'],
  ], [
    { t: 'go', zone: 'glasssea', poi: 'glasssea.oasis', say: 'Ask at the Last Well for the four who left the Dry Court with Rodrigo.',
      scene: [
        ['', 'The water-sellers at the Last Well keep a tally stick for every stranger who has drunk on credit. Three sticks have a gate notched at the top, which is the sign for Dry Court folk.'],
        ['Rodrigo', 'Benat paid his off. This one’s Teresa’s. Stops short. And this is the boy’s. Still being cut. That last notch is fresh.'],
        ['Rodrigo', 'Nothing for Marisol. She never got this far.'],
      ], note: 'Three of the four who left the Dry Court with Rodrigo reached the Last Well. One is still drinking there on credit.' },
    { t: 'find', zone: 'glasssea', poi: 'glasssea.ruin', say: 'Look for Marisol at the Buried Gate.',
      scene: [
        ['', 'In the lee of the Buried Gate is a low cairn of glass slag. A lance is planted at its head, with a Dry Court pennon on it, bleached white. Somebody built this with care, and came back at least once to straighten the lance.'],
        ['Rodrigo', 'Benat built that. He always planted a lance too deep. She died two days out from the gate. Two days. If I hadn’t told them to scatter she’d have had my water.'],
        ['Rodrigo', 'She’d have had my company too, and I was poor company that year. I’ll leave it. He did it well.'],
      ], note: 'Marisol of the Dry Court gate is buried under glass at the Buried Gate. She died two days after she walked out.' },
    { t: 'go', zone: 'warrens', poi: 'warrens.cistern', say: 'The boy Marco carries water for the goblins. Find him at their cistern.',
      scene: [
        ['', 'A lanky young man with a yoke and two skins is filling them at the goblins’ cistern. He was twelve when he walked out of the Dry Court. He is not twelve now. He sets the skins down very carefully when he sees who it is.'],
        ['Marco', 'Sergeant. You said you’d come back when you found water.'],
        ['Rodrigo', 'I found it. I ought to have come back the same week. I’ve no reason to give you that would stand up.'],
        ['Marco', 'Teresa said you wouldn’t come. Benat said you would. They argued it till she died. He’s got a farm now, north of the salt road, with a real well. He said if you ever turned up I was to tell you the gate’s open.'],
        ['Marco', 'That’s what he calls the farm. Open Gate. He thinks it’s very clever.'],
        ['Rodrigo', 'It is. Tell him I said so.'],
        ['', 'Rodrigo takes up one of the skins before Marco can, and carries it for him as far as the goblins’ door.'],
      ], note: 'Marco, the boy who left the Dry Court, is grown and alive. Benat has a farm with a well. They named it for the gate Rodrigo opened.' },
  ], { gold: 3000, xp: 0.8, points: 1, items: [{ slot: 'armor', rar: 3 }] }, 'Two of the four are living. One has a well.'),

  comp('paloma', 'c_paloma', 'One Boot', 'm07', [
    ['Paloma', 'Tomas walked east. Everybody at Last Water saw him go. He said the water had to be going somewhere, and he’d follow the dry bed till he found where. Stubborn man. I should’ve gone with him. I had bread in the oven.'],
  ], [
    { t: 'go', zone: 'hollow', poi: 'hollow.court', say: 'Follow the dry riverbed east from Last Water, as far as the Dry Court.',
      scene: [
        ['', 'The bed of the old river runs under the wall of the Dry Court through a culvert. In the dust of the culvert, kept from the wind, is a line of prints going in: a boot, a bare foot, a boot, a bare foot.'],
        ['Paloma', 'That’s him. He rolls the left. I’ve darned every sock he owned on that side.'],
        ['Paloma', 'He went under the wall. Nobody goes in there of their own accord, not since the wells failed. But he wasn’t of the Court. He owed that king nothing. He’d not have stood still for him.'],
      ], note: 'Paloma’s husband left tracks under the wall of the Dry Court: one boot, one bare foot.' },
    { t: 'find', zone: 'glasssea', poi: 'glasssea.court', say: 'The river went on east under the sand. Look for Tomas in the Heir’s Court.',
      scene: [
        ['', 'In a storeroom of the Heir’s Court, among the water jars, is a pallet and a row of scratches on the wall, for days. There are a great many. Above them someone has drawn a map of the river with a nail, culvert to culvert, all the way to a place marked with a cross.'],
        ['Paloma', 'She kept him. The Heir. A man who knew where the water went was worth more to her than a well. He drew this for her. Look at the wall. Years of it.'],
        ['', 'At the foot of the pallet is one boot. It has been resoled twice with jar leather, by a man who had time.'],
        ['Paloma', 'So he had a boot on each foot at the end. Just never a pair.'],
      ], give: 'boot', note: 'Tomas Greywater was held for years in the Heir’s Court, mapping the buried river for her.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'Paloma has both boots. She wants to look along the line beyond the door.',
      scene: [
        ['', 'He is among the recent dead, a broad man with a walker’s lean. He is barefoot on one side. He sees what she is carrying before he sees her face.'],
        ['Tomas', 'You went to the cobbler’s.'],
        ['Paloma', 'It was ready the day after you left. You never could wait a day for anything.'],
        ['Tomas', 'I found where it went, Pal. It goes under the Glass Sea and comes up sweet in a cistern, in a place no bigger than our kitchen. I was coming home to tell you.'],
        ['Paloma', 'I know where it comes up. I’ve had a drink of it.', 'cistern=lastwater'],
        ['Paloma', 'I know. They’ve sealed it. It’ll be there when it’s wanted.', 'cistern=sealed'],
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
