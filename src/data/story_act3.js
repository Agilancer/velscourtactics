// Act III. The under-road and the Middle Kingdoms: the king's own country, dead and still loyal. What he did and why,
// told by the people who paid for it; who Lisandra was; the cup that opens the door in the hill.
// (His places: nothing of the ringers is seen here. People say "the king", "he", "the grey order".)
const L = 'Lisandra';
const main = (id, name, after, steps, reward, done, extra = {}) => ({ id, line: 'main', act: 3, name, after, steps, reward, done, ...extra });

export const ACT3 = [
  main('k1', 'The King’s Road', 'm12', [
    { t: 'go', zone: 'kingsroad', poi: 'kingsroad.mile', say: 'Take the road under the hill.',
      scene: [
        ['', 'The road under the hill is paved, and wide enough for carriages to pass. It runs a day in the dark and comes out under a sky the colour of pewter, into country with hedges and milestones. Nothing in the fields is growing. Everything in the fields is mown.'],
        ['', 'At a milestone a dead man in a road-mender’s smock is sweeping the paving with a birch broom. He stops, takes off his cap to you, and goes on sweeping.'],
        ['Varn', 'Good day. Mind the wet patch. I’ve sanded it.'],
        ['Varn', 'Varn, your honour. I’ve this mile and the next. Had them when I was alive, and nobody’s told me otherwise. His Majesty will want the road fit when he comes home.'],
        [L, 'How long have you had this mile, Varn?'],
        ['Varn', 'Couldn’t say, mistress. I don’t sleep now, so there’s nothing to count by. It was hard at the start. Everybody was hungry, and then nobody was. But the work’s the same, and I like to see it done.'],
        ['Varn', 'There’s a toll at the bridge ahead. They’ll ask your name. Give it. It’s only for the book.'],
        ['', 'A woman’s ribbon is tied round the broom handle. It is new. Somebody still ties one on for him.'],
      ], banter: 'underroad', note: 'The road under the hill comes out in the king’s country. The dead here keep at their work, and speak, and are waiting for him to come home.' },
  ], { gold: 3000, xp: 0.5 }, 'The King’s Road is swept.'),

  main('k2', 'The Toll', 'k1', [
    { t: 'boss', zone: 'kingsroad', say: 'Cross Kingsbridge.',
      before: [
        ['', 'A toll house stands at the head of the bridge. A ledger as big as a door lies open on a trestle. Behind it stands the Toll Taker, who was once a very large man and is now a good deal more. He holds out a pen.'],
        ['The Toll Taker', 'Name. Parish. Purpose on the king’s road.'],
        ['The Toll Taker', 'You are warm. The warm are not entered. The warm go back.'],
        [L, 'Enter me, then. Lisandra Maye, of the royal nursery, returning.'],
        ['The Toll Taker', 'That name is in the book. It is entered as gone up the hill with the prince and not come down. A name that has not come down cannot come down. You are in error. Step off the bridge.'],
      ],
      after: [
        ['', 'He falls across his ledger. The page under his hand is the first in the book. The entry he spoke of is there, in faded brown. Against her name a clerk has made the small careful tick that marks the faithful.'],
        [L, 'Royal nursery. Yes. You heard it.'],
        [L, 'I was nurse to the king’s son. His name was Corin, and he was nine.'],
        [L, 'The Magister spent his years finding what any nurse in that house could have told him.', 'done:e6'],
        [L, 'That is as much as I can say standing on a bridge.'],
      ], note: 'Lisandra gave her name at the toll: Lisandra Maye, of the royal nursery. She was nurse to the king’s son, Corin, who was nine.' },
  ], { gold: 3500, xp: 0.8, items: [{ slot: 'helm', rar: 3 }] }, 'Kingsbridge is open. Lisandra was the prince’s nurse.'),

  main('k3', 'Carrowmere', 'k2', [
    { t: 'go', zone: 'carrow', poi: 'carrow.gate', say: 'Go on to Carrowmere, the king’s city.',
      scene: [
        ['', 'Carrowmere stands on its lake as it always did. The lamps along the Mere Gate are lit and trimmed. The gate guard are dead, in polished helmets, and they present arms.'],
        ['', 'Inside, the streets are swept. A dead woman scrubs a doorstep. A dead baker sets out trays with nothing on them, and a dead child takes a nothing from the tray and says thank you. Everyone is thin as a rake and moves with great care, as if they might spill.'],
        ['', 'An old dead woman in a housekeeper’s cap stops in the road. She drops her basket. She makes a curtsey that takes her nearly to the ground.'],
        ['Dame Hollis', 'Nurse Maye. Oh, my dear. You have come home.'],
        ['Dame Hollis', 'Is His Highness with you? Is he better? We kept the nursery aired. Every week. I did the windows myself.'],
        ['', 'Up and down the street they are stopping, one after another. They are all looking at Lisandra, and all of them are smiling.'],
        [L, 'Hollis. He is with his father.'],
        ['Dame Hollis', 'Then he is in the best of hands, and so are we all. I shall tell the kitchens.'],
        [L, 'Do not say anything to me for a while. Please.'],
      ], banter: 'carrow', note: 'Carrowmere is a city of the dead who keep their shops and sweep their steps. They knew Lisandra at once, and asked whether the prince was better.' },
    { t: 'find', zone: 'carrow', poi: 'carrow.market', say: 'Walk through the Lamp Market.',
      scene: [
        ['', 'In the Lamp Market a dead crier reads the day’s notices to a dead crowd. The first is the price of bread, which is what it was. The second is the roll of the Spent: the names of citizens worn too thin to work, who will go up the Cathedral Steps at dusk with the city’s thanks.'],
        ['The Crier', 'Hear it. By His Majesty’s mercy no citizen of Carrowmere is lost. By the citizens’ duty no citizen is idle. Long may he keep the door.'],
        ['', 'The crowd says the last sentence with him. A man near you says it a little late, and looks round to see whether anyone noticed.'],
        ['', 'Dame Hollis has followed you from the gate. She takes Lisandra’s hand, opens it, and presses something into it: a bread token of stamped tin, the kind given out at a siege, worn smooth on one side by a thumb.'],
        ['Dame Hollis', 'For His Highness, when he is better. I kept it back, the first winter. I did not need it after that.'],
        ['', 'Lisandra closes her hand on it.'],
      ], note: 'Carrowmere starved in the first winter of the hunger, and rose, and went on serving. Dame Hollis kept back her bread token for the prince. Each dusk the city sends its worn-out dead up the Cathedral Steps.' },
  ], { gold: 3500, xp: 0.6 }, 'Carrowmere is as he left it. They have been at pains.'),

  main('k4', 'The Unsworn', 'k3', [
    { t: 'go', zone: 'carrow', poi: 'carrow.drain', say: 'Someone is signalling from a drain at the foot of the market wall.',
      scene: [
        ['', 'A grating at the foot of the market wall has been lifted from below. A hand comes out of the drain and beckons. It is a living hand, filthy, with bitten nails.'],
        ['Tamsen', 'Down. Quick. Before the lamplighter comes round.'],
      ] },
    { t: 'go', zone: 'carrowsewers', poi: 'carrowsewers.cistern', say: 'Follow the living woman down under Carrowmere.',
      scene: [
        ['', 'Under the city is a cistern as big as a church. On its ledges, in huts built of barrel staves, live a few hundred people. They are pale as roots. The children have never seen the sky, and do not believe the older ones about it.'],
        ['Tamsen', 'Tamsen Rook. We’re the Unsworn. When the hunger came, the king’s people asked every house to take an oath: serve him living or dead, and count it mercy. Our lot wouldn’t swear. So they got no bread. They came down here to die out of sight, and some of them didn’t.'],
        ['Tamsen', 'We rake the drains. We eat what the lake gives. When one of us dies we weight them and sink them at the outfall, quick, before they can go up top and take the oath after all. They do, you know. A dead Unsworn goes up the ladder, and by morning she’s sweeping a step and blessing his name. That’s the worst thing I know.'],
        ['Tamsen', 'You’re in our stories. The nurse who carried the boy up the hill. The Sworn tell it you bore him to his healing. We tell it different.'],
        [L, 'Tell it your way. I will not stop you.'],
        ['Tamsen', 'That the boy was dead before you reached the stair. That you knew. That you carried him anyway, because the king was walking behind you, and you were afraid.'],
        [L, 'Yes.'],
        [L, 'He had been dead an hour. He was nine, and he weighed nothing. I knew, and the king knew that I knew, and neither of us said it. At the door he took the boy from me and said: wait here until we come back. I have waited.'],
        [L, 'That is the thing I could not say in the Hollow. Now I have said it.', 'lis=terms'],
        ['Tamsen', 'I thought you’d be sorrier.'],
        [L, 'I am sorrier than you can see.'],
        ['Tamsen', 'You want the old road north, to the barrows and the door-forts. It runs from the cathedral square, and the Mouth sits on the square. Nothing gets past while it sits. That’s where the Spent go at dusk, with the city’s thanks.'],
      ], note: 'Living people, the Unsworn, hide under Carrowmere. Their forebears refused the oath to serve the king dead or alive. Lisandra told them the truth: the prince was already dead when she carried him up the hill, and she and the king both knew it.' },
  ], { gold: 3500, xp: 0.6 }, 'The boy was dead before the stair. Lisandra has said so aloud.'),

  main('k5', 'The Mouth', 'k4', [
    { t: 'boss', zone: 'carrow', say: 'Go up to the Cathedral Steps at dusk.',
      before: [
        ['', 'Where the cathedral of Carrowmere stood there is a pit with teeth. The steps go down into it. At dusk the Spent come up the street in a line, each with a lamp, and the city lines the way and applauds them, softly, with thin hands. At the top step each one sets down the lamp and goes in.'],
        [L, 'The cathedral stood there. You could see its spire from the nursery window.'],
        [L, 'They feed it so that it will not widen. They believe that. It may even be so.'],
        ['', 'The last of the Spent is Dame Hollis. She has her cap on straight. She sees Lisandra and lifts a hand.'],
        ['Dame Hollis', 'I shall tell His Highness you were asking after him.'],
      ],
      after: [
        ['', 'The pit closes like a wound. The city stands in the square with its lamps and does not know what to do with the dusk. Somebody begins to clap, and stops.'],
        ['', 'Dame Hollis is still on the top step. Nobody has told her she may go home.'],
        [L, 'Go home, Hollis. Air the nursery.'],
        ['Dame Hollis', 'Yes, Nurse Maye.'],
      ], note: 'The Mouth on the Cathedral Steps is closed. The city of Carrowmere has nowhere to send its Spent.' },
  ], { gold: 4500, xp: 0.9, items: [{ slot: 'weapon', rar: 3 }] }, 'The cathedral square is clear.'),

  main('k6', 'The Playhouse', 'k5', [
    { t: 'go', zone: 'playhouse', poi: 'playhouse.green', say: 'Go to the Playhouse by the north gate.',
      scene: [
        ['', 'The Playhouse stands by the north gate with its doors open and its lamps lit. A bill is pasted up outside for tonight’s performance. It is the same play as every night. The bill has been pasted over itself so many times that it stands out from the wall like a board.'],
        ['', 'In the Green Room the company is making up. The dead players paint life onto their faces with great skill. Where a player has worn out, a dressmaker’s dummy has been set in the place, in costume, and the others speak to it as to a colleague.'],
        ['Lucan', 'Five minutes, please. Who let the public back here?'],
        ['Lucan', 'Lucan Ferrow, Master of the King’s Players. I wrote the piece. The Mercy, in five acts. His Majesty commissioned it the week he left. I play him. I have played him sixty thousand times. I flatter myself that I have the walk.'],
        ['Lucan', 'Sit in the pit. It is a good play. The boy sickens, the physicians despair, the king defies heaven and carries his son to the door to bar it against death. Curtain. They weep every night. They have nothing to weep with, and they weep.'],
        [L, 'I was there, Master Ferrow. That is not how the fourth act went.'],
        ['Lucan', 'No.'],
        ['Lucan', 'No, it is not. I had it from the prince’s own tutor, who was in the room. I wrote it down that same night, as it happened. Then I was told what the play would be, and I wrote that. The true act is in the Wardrobe, in the lining of the king’s second coat. I have never burned it. I have never been able to say why.'],
      ], note: 'The King’s Players have staged the same play every night since he left: the king carrying his son to the door to bar it against death. Its author kept a true fourth act hidden.' },
    { t: 'find', zone: 'playhouse', poi: 'playhouse.wardrobe', say: 'Find the king’s second coat in the Wardrobe.',
      scene: [
        ['', 'The Wardrobe is hung with the same few costumes, rank on rank, each remade as the last wore through. In the lining of a red coat is a sheaf of pages in a quick hand.'],
        ['', 'It is a scene for three players. The boy is in bed. He is told he is very ill. He asks whether it will hurt, and is told it will not. He asks whether his father will be all right, and nobody answers. Then he says he would like the window open when it is time, so that he can hear the bells from the hill, because Nurse told him they were pretty. The king has the window nailed shut.'],
        [L, 'I did tell him that. It was the dark that frightened him. Dying did not. I told him there would be bells.'],
        [L, 'He asked to go. That is what is in that coat. He asked, and his father could not let him.'],
      ], give: 'true_act', note: 'The true fourth act: the prince was not afraid. He asked for the window open so he could hear the bells. The king had it nailed shut.' },
  ], { gold: 4500, xp: 0.6 }, 'The prince asked to go.'),

  main('k7', 'The Player King', 'k6', [
    { t: 'boss', zone: 'playhouse', say: 'Take the pages to the stage.',
      before: [
        ['', 'The curtain is up. The house is full of the dead of Carrowmere, row on row, lamps in their laps. On stage Lucan Ferrow, crowned, is carrying a dummy in a nightshirt up a painted hill.'],
        ['', 'He sees the pages in your hand. He stops. In all those performances he has never stopped.'],
        ['Lucan', 'Not from the pit. If it is done, it is done from the stage, by the company, with the lamps down. I will not have it read at them like a writ.'],
        ['Lucan', 'And I cannot. Do you understand? I put this crown on each night, and somewhere in the third act I am him. He will not have it staged. He never would. I am sorry. Places, everyone.'],
        ['', 'What stands up inside the red coat is taller than Lucan Ferrow ever was.'],
      ],
      after: [
        ['', 'He sits on the edge of the stage with the crown in his lap, an old dead actor in a red coat. The audience has not moved. They think it was part of the play.'],
        ['Lucan', 'They are waiting for the fifth act. I could give them the true fourth first. They would believe it from me. I am the only one they would believe it from.'],
        ['Lucan', 'Or put it in the footlights, and I will bring the curtain down as usual. They will go home and sweep their steps and be content. It is a great deal, to be content. I should know. I wrote it for them.'],
        [L, 'Let him play it. They have thanked the king every night for a thing he did not do.'],
      ],
      choice: { id: 'play', title: 'The true fourth act', sub: 'A full house of the loyal dead is waiting for the play to go on.',
        options: [
          { id: 'burn', name: 'Burn the pages', desc: 'Carrowmere keeps the story it has lived on. The Sworn stay sworn, and content.',
            scene: [
              ['', 'The pages go into the footlights one at a time. Lucan Ferrow watches each one catch. Then he stands, settles the crown, and gives the fifth act to a full house. They weep. He takes four calls.'],
              ['Lucan', 'Same again tomorrow, then.'],
              [L, 'I know why you did it. I did it forty-three times.'],
            ], note: 'I burned the true act. Carrowmere keeps its play. Lisandra had asked me to let it be played.' },
          { id: 'stage', name: 'Have him play the true act', desc: 'The city learns that the prince asked to go. Nobody can say what it will do with that.',
            scene: [
              ['', 'He plays it very simply. In the end he plays the boy himself, on his knees to make the height. When the window is nailed shut there is no sound in the house at all.'],
              ['', 'Then a woman in the third row sets her lamp on the floor and lies down across the seats. Then another. By the time the curtain falls a third of the house is at rest. The others are on their feet. Some of them are screaming. It is the first loud noise Carrowmere has made since the door was shut.'],
              ['Lucan', 'They heard it. Every one of them heard it.'],
              ['', 'He bows to the house, very low, in the red coat, and does not come up from it.'],
            ], note: 'Lucan Ferrow played the true act to a full house. A third of Carrowmere lay down. The rest know now, and are not quiet.' },
        ] }, take: 'true_act' },
  ], { gold: 5000, xp: 0.9, points: 1, items: [{ slot: 'amulet', rar: 3 }] }, 'The Playhouse has given its last new performance.'),

  main('k8', 'The White Hart', 'k7', [
    { t: 'go', zone: 'greywood', poi: 'greywood.lodge', say: 'Take the north road into the Greywood.',
      scene: [
        ['', 'Lisandra walks the north road ahead of you, and does not wait at the turns.', 'play=burn'],
        ['', 'North of the city the royal forest stands dead on its feet. Every tree is grey and whole, without a leaf, and not one has fallen. At the hunting lodge the hounds are in the kennel, bones in a heap. An old dead man in green is oiling a boar spear.'],
        ['Bercan', 'Bercan, huntsman. If you’re for the north road, keep to the ride. Don’t go into the glade. That’s his beast.'],
        ['Bercan', 'The white hart. The king hunted it nine seasons and never had it. Wouldn’t let another man try. The last day he rode, we had it at bay in the glade. He had the spear back. And a page came up on a lathered pony to say the prince was running a fever.'],
        ['Bercan', 'He put the spear down. Like that. Said, another day, Bercan. Turned his horse and was at the palace in an hour, and he never rode again.'],
        ['Bercan', 'I think of that when people speak ill of him. They do, in the drains. A man who’d leave that hart standing for a fever. You don’t know what he was like about that hart.'],
        [L, 'He sat by the bed eleven days, Bercan. He did not sleep. I had to make him eat.'],
        ['Bercan', 'There. You see.'],
        ['Bercan', 'It’s in the glade yet. Died with the wood and got up with the wood. It’s waiting for him to come back and finish, and it’ll let nothing by that isn’t him.'],
      ], note: 'The king’s huntsman remembers him leaving a nine-season hunt unfinished the hour he heard his son had a fever. He sat eleven days by the bed.' },
    { t: 'boss', zone: 'greywood', say: 'Go into the White Glade.',
      before: [
        ['', 'The glade is white with dead grass. The hart stands in the middle of it, taller than a horse, its antlers grown together overhead like the ribs of a roof. It has a spear wound in the shoulder that was never given. The hide has opened there, waiting for it.'],
        ['Bercan', 'Nine seasons. Look at him. Nobody was to touch him but the king.'],
      ],
      after: [
        ['', 'It kneels like a horse and lays its head on its forelegs. Bercan comes into the glade with his cap off. He stands over it a long time.'],
        ['Bercan', 'He’d have wanted to do that himself. He didn’t come. Somebody had to.'],
        ['Bercan', 'If you see him. Tell him the hart was taken clean, by a stranger, and that Bercan kept the hounds.'],
      ], note: 'The white hart is down. Bercan asked that the king be told.' },
  ], { gold: 5000, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The Greywood ride is open.'),

  main('k9', 'The Barrow Wife', 'k8', [
    { t: 'go', zone: 'barrowdowns', poi: 'barrowdowns.ring', say: 'Go on north to the Barrow Downs.',
      scene: [
        ['', 'Beyond the wood the land rises into downs, and every down has a door in it. The kings of this country were buried here time out of mind, each in his own hill, facing north toward the door they had gone through.'],
        ['', 'At the standing ring a woman in black sits on the lintel of an open barrow. She is calling a name down into it, over and over, in the voice you would use to call a man in from the field.'],
        [L, 'A grave caller. Somebody who will not stop asking.'],
        ['The Barrow Wife', 'Edrin. Edrin, come up. It’s getting dark.'],
      ], note: 'On the Barrow Downs a widow calls her husband up out of his grave, again and again.' },
    { t: 'boss', zone: 'barrowdowns', say: 'Stop the Barrow Wife’s calling.',
      before: [
        ['The Barrow Wife', 'He comes. He always comes. He stands there and doesn’t know me, and then he goes back down, and I call him again. You won’t stop me. He’s nearly remembering. Yesterday he looked at my hands.'],
        ['The Barrow Wife', 'I’ve called up half the Downs to keep him company. They’re old kings, and they’re kind to him. They won’t be kind to you.'],
      ],
      after: [
        ['', 'She stops in the middle of the name. Down in the barrow, something that was climbing the stair stops too.'],
        ['The Barrow Wife', 'Oh. He’s gone back down by himself. He never did that before.'],
        ['The Barrow Wife', 'The big hill, the king’s hill. They put the steward in it with the crown on. I never called him. He got up by himself, out of shame.'],
      ], note: 'The Barrow Wife is silent. She said the steward buried in the Kingsbarrow rose by himself.' },
  ], { gold: 5500, xp: 0.9, items: [{ slot: 'helm', rar: 3 }] }, 'The Downs are quiet.'),

  main('k10', 'Kingsbarrow', 'k9', [
    { t: 'go', zone: 'kingsbarrow', poi: 'kingsbarrow.gallery', say: 'Go down into the Kingsbarrow.',
      scene: [
        ['', 'The Kingsbarrow is the last and largest of the hills. A gallery runs down into it past a long row of kings carved in chalk, each above his own sealed door. The last niche but one has a statue and no door. The king it was cut for never came to lie in it.'],
        ['', 'The last has a door and no statue. The door has been broken open from the inside.'],
        [L, 'The steward. That will be Hadrien. He kept the cellar books when I was in the nursery. He could not leave a sum open overnight.'],
      ], note: 'The king’s own tomb in the Kingsbarrow is empty. Beside it lies Hadrien, the steward who was crowned in his absence and ruled through the famine.' },
    { t: 'boss', zone: 'kingsbarrow', say: 'Find the Barrow King in the First Tomb.',
      before: [
        ['', 'He sits in the First Tomb on a bier too grand for him, in a crown a size too large, a great bone of a man with a ledger open on his knees. He is still doing the accounts of the famine.'],
        ['The Barrow King', 'Petitioners are heard on the first day of the month.'],
        ['The Barrow King', 'I did not ask for it. Write that down. I was a steward. I kept the cellar books. When he did not come back they came to me and said the people must have someone, and I said, then let it be someone who can count. There was bread in the city for one in ten. I made the Oath so that there would be a rule for who ate. A hard rule is better than none. I have never been sure of that. I have had to act as if I were.'],
        [L, 'Hadrien. It is Lisandra Maye.'],
        ['The Barrow King', 'The nurse. You went up the hill. You were out of it. Do you know what I would have given to be told to wait by a door?'],
        ['The Barrow King', 'I hold his signet in trust. Nobody takes it who is not him. Guards.'],
      ],
      after: [
        ['', 'The crown rolls off and lies on the floor. He was bald under it. He looks relieved.'],
        ['The Barrow King', 'Take the signet. His knights in the Underfort will hear whoever carries it. Some of them.'],
        ['The Barrow King', 'I kept the books. They balance.'],
      ], give: 'signet', note: 'Hadrien the steward is at rest. He said he kept the books, and they balance. I carry the king’s signet.' },
  ], { gold: 6000, xp: 1, items: [{ slot: 'armor', rar: 4 }] }, 'I carry the king’s signet.'),

  main('k11', 'The High March', 'k10', [
    { t: 'go', zone: 'highmarch', poi: 'highmarch.beacon', say: 'Climb out of the Downs to the High March.',
      scene: [
        ['', 'The road climbs out of the Downs to the old border. On the last height stands a beacon tower, its basket full of wood that was laid for a war and never lit. A dead watchman stands beside it with a torch that went out long since.'],
        ['The Watchman', 'Is it war? I’m to light it if it’s war. Nobody’s told me it’s over.'],
        [L, 'Which war, soldier?'],
        ['The Watchman', 'The Door War. The border lords came against His Majesty to make him open it, and half the country with them. We met them on the Marches below.'],
        ['The Watchman', 'I saw the field from here. I saw him ride out alone between the hosts with a cup in his hand. Then the light went the wrong way, into him, and the grass went white for nine miles, and nobody on that field was holding a sword any more. Ours either. I’m to light the beacon if it’s war. I don’t know what that was.'],
      ], note: 'A war was fought to make the king open the door. He ended it alone, in an afternoon, with a cup in his hand. Nobody on the field survived it, on either side.' },
    { t: 'boss', zone: 'highmarch', say: 'Clear the Wind Fort that bars the pass.',
      before: [
        ['', 'Harpies nest in the Wind Fort. The oldest of them, the Matron, came down on the Marches the day of the battle, as her kind always had, and found nothing on the field to eat. Not a body. She stayed anyway.'],
        ['', 'Her nest fills the top of the tower. It is made of cloth: strips of the standards from the field below, the king’s red and the border lords’ colours together, carried up a strip at a time, year after year, until every pole on the field stood bare.'],
      ],
      after: [
        ['', 'The Matron comes down across the top of her nest with her wings spread over it, the way a hen covers chicks. The wind takes the loose strips off the tower and out over the Marches.'],
        ['', 'The pass is clear. Below it the Marches run north, black and level, to the foot of a hill you know. You are looking at the back of the hill above Herrington Hollow. You have walked a month to come round to its other side.'],
      ], note: 'The Matron of the March is dead on her nest of standards. The hill above the Hollow is in sight, from behind.' },
  ], { gold: 6000, xp: 0.9, items: [{ slot: 'ring', rar: 3 }] }, 'The pass over the High March is open.'),

  main('k12', 'The Underfort', 'k11', [
    { t: 'go', zone: 'underfort', poi: 'underfort.muster', say: 'Go down into the Underfort, under the roots of the hill.',
      scene: [
        ['', 'His knights dug the Underfort into the roots of the hill after the Door War, to guard the way to the door from the kingdom’s side. In the Hall of Oaths their shields hang in rows, red, each above a stand of arms. The rows go back further than the light. The knights are at their posts beyond.'],
        ['', 'The oath they took is cut into the wall. It is short. To hold the way until the king returns, to admit no one living, and to ask no questions of the dead.'],
        [L, 'I knew these men. I danced with some of them. My husband trained half the lancers in the tilt yard at Carrowmere.'],
        [L, 'I have not told you that I had a husband.'],
        [L, 'You asked for everything. I left this out. I am telling you now.', 'lis=terms'],
        [L, 'Cathal. He was the king’s champion. He went through the door at the king’s shoulder. I was told to wait on the near side. I suppose he was told something on the far.'],
      ], note: 'The king’s knights hold the Underfort on the oath they took after the Door War. Lisandra’s husband Cathal was the king’s champion, and went through the door with him.' },
    { t: 'boss', zone: 'underfort', say: 'Go to the Oath Bridge with the signet.',
      before: [
        ['', 'The Knight Commander stands at the head of the Oath Bridge in red plate with his visor down. Behind him the bridge is lined with lancers, butts to the stone, as far as the lamps reach.'],
        ['', 'You hold up the signet.', 'item:signet'],
        ['The Knight Commander', 'That is the king’s ring. It is not on the king’s hand.'],
        ['The Knight Commander', 'I am Brannoch Tey. I have held this bridge on one order since the gate closed. The ring gives you the right to be heard. It does not give you the right to pass. Speak.'],
        [L, 'Brannoch. The city feeds its own to a pit. The door-forts are full of men who cannot remember what the war was. He has not come back, and he is not coming back. Somebody has to go to him.'],
        ['The Knight Commander', 'Lady Maye. I thought it was your voice. Cathal spoke of you every watch, until the gate closed behind him.'],
        ['The Knight Commander', 'I believe you. It makes no difference. If I let you by on belief, then for two hundred years I could have let anyone by, and I have turned back some who begged. I can be beaten. I cannot stand aside. Do me that courtesy.'],
      ],
      after: [
        ['', 'He goes to one knee, and then with care lies down on his side, as a man in plate must. Along the bridge the lancers ground their points. They do not attack. They have been waiting for someone to outrank them.'],
        ['The Knight Commander', 'The door will not open to the living. He sealed it with the same act that ended the war. The cup he drank from lies where he dropped it, on the Field of Standards, and a green drake sleeps on it. Carry the cup to the door. The door will know it.'],
        ['The Knight Commander', 'If you see Cathal. Tell him Tey held.'],
      ], note: 'Brannoch Tey, the Knight Commander, would not stand aside and could be beaten. The door in the hill will open to whoever carries the king’s cup from the Field of Standards.' },
  ], { gold: 7000, xp: 1, items: [{ slot: 'weapon', rar: 4 }] }, 'The Oath Bridge is open.'),

  main('k13', 'The Black Marches', 'k12', [
    { t: 'go', zone: 'marches', poi: 'marches.field', say: 'Go out onto the Black Marches, to the Field of Standards.',
      scene: [
        ['', 'The Field of Standards is white grass to the edge of sight, stiff as wire, and it breaks underfoot. The standards still stand where they were planted, thousands of poles with the cloth long gone, all leaning one way, toward the middle.'],
        ['', 'Nothing lies under them. No bones, no mail. Whatever he drank out of this ground, he drank the dead as well.'],
        [L, 'This is where it was finished. He rode out with a cup.'],
        [L, 'He did it to end a war in an afternoon with nobody killed by a sword. He will tell you that. It is true.'],
      ], note: 'On the Field of Standards the king drank the last of the land’s magic, and two armies with it.' },
    { t: 'boss', zone: 'marches', say: 'Find the cup in the Green Hollow.',
      before: [
        ['', 'In the middle of the field is a hollow, and in the hollow lies a green dragon, bloated, its hide dull, its eyes filmed over. It has fed since the war on what leaks from this ground, and it has not done it any good. Under its jaw, in the white grass, is a small silver cup.'],
      ],
      after: [
        ['', 'The dragon dies slowly and badly, and what comes out of it sinks into the ground and is gone. The cup is cold. It is a child’s christening cup, with the dents of a child’s teeth in the rim.'],
        [L, 'That was Corin’s. It stood on the nursery shelf. I polished it.'],
        [L, 'He took the nearest thing to hand that he loved.'],
        [L, 'The door is in my cave, behind the cot. We go home first.'],
      ], give: 'cup', note: 'The cup the king drank the land from was his son’s christening cup. I have it.' },
  ], { gold: 8000, xp: 1, points: 1, items: [{ slot: 'amulet', rar: 4 }] }, 'I have the cup.'),

  main('k14', 'The Door in the Hill', 'k13', [
    { t: 'go', zone: 'hollow', poi: 'hollow.hill', say: 'Carry the cup home, to Lisandra’s cave on the hill above the Hollow.',
      scene: [
        ['', 'Above the Hollow, where the Long Road comes out of the pines, there is a cave with a cot, a kettle and two hundred years of soot. Behind the cot is a door. It is oak, and low, and ordinary. There is no handle on this side.'],
        [L, 'I have slept with my back to that for longer than your country has had its name.'],
        ['', 'You set the cup on the sill. The door opens inward, slowly, like any door. Beyond it, everything is grey.', '!westbell=cracked'],
        ['', 'You set the cup on the sill. The door opens inward a hand’s breadth and sticks, and only goes on when you put your shoulder to it. Under the noise of the hinge there is a note, very faint, a little flat. Beyond the door, everything is grey.', 'westbell=cracked'],
        [L, 'Do you hear that, under the hinge? That is the west bell’s note. The door has kept it.', 'westbell=cracked'],
        [L, 'I can go through with the cup. Without it I could not. I tried, the first year, until my hands would not close.'],
        [L, 'Once I am past it I am not the keeper any more. I do not know what holds me together after that. I should like to find out in your company, if you will have me there.'],
      ], banter: 'door', note: 'The door in the hill opened to the cup. Lisandra is coming through it with me.' },
  ], { gold: 4000, xp: 0.6, points: 1, flags: ['act3'], open: ['threshold'] }, 'The door in the hill is open to the living.'),
];
