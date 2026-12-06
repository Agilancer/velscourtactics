// Things asked of the party in the king’s country, on the planes beyond the door, and on the stair under the Last
// Toll. (The king’s places: nothing of the ringers is seen or named in them.)
import { side } from './story_sides1.js';
const L = 'Lisandra';
const pay = (gold, x = {}) => ({ gold, xp: 0.4, ...x });

export const SIDES2 = [
  // ---- The King’s Road ----
  side('kr_mile', 'kingsroad.mile', 'The Next Mile', [
    ['Varn', 'The mile after mine was Dorrit’s. She ties this ribbon on for me each spring. This spring she didn’t come. Her mile’s got leaves on it. She’d never leave leaves.'],
    ['Varn', 'When one of us stops minding the work, we stop minding everything. I’ve seen it. I’d go myself, but I can’t leave my mile.'],
  ], [
    { t: 'kill', kind: 'ghoul', n: 5, say: 'See what has become of the mender of the next mile.',
      scene: [
        ['', 'Dorrit’s broom lies across the paving. She is among the ghouls in the ditch, on all fours, with a hank of ribbon still round her wrist. She has forgotten the road, and after the road she forgot the rest.'],
        ['', 'You bring Varn the broom. He stands it against the milestone beside his own.'],
        ['Varn', 'I’ll do both miles. It’s only a matter of starting earlier. I don’t sleep.'],
      ], note: 'A dead road-mender who stopped her work became a ghoul. Varn sweeps her mile as well as his own.' },
  ], pay(3000), 'Varn has two miles.'),

  side('kr_gibbet', 'kingsroad.toll', 'Found on the King’s Road', [
    ['', 'Beside the Toll House stands a row of gibbets. The cages are full, and what is in them is long dead and still moving a little. In the last cage there is somebody breathing.'],
  ], [
    { t: 'kill', kind: 'bone_knight', n: 3, say: 'Deal with the road patrol that guards the gibbets.' },
    { t: 'find', poi: 'kingsroad.bridge', say: 'Cut down the living prisoner and get her off the road.',
      scene: [
        ['', 'She is perhaps fifteen, the colour of a mushroom, and she has a sack of windfall crab apples tied to her belt that nobody thought to take.'],
        ['Moll', 'I came up for these. There’s a tree by the bridge. The little ones have never had fruit.'],
        ['Moll', 'My da’s in the end cage, by the Toll House. They had him a month before they had me. He’s still moving. You saw.'],
        ['Moll', 'We sink ours. Weighted, at the outfall, so they can’t go up the ladder and swear. He never swore. But he’d be warm, up in the city. They feed them up there.'],
      ],
      choice: { id: 'gibbet', title: 'The end cage', sub: 'Her father is dead in a gibbet by the Toll House, and still moving. The Unsworn sink their dead. The Sworn take them in.',
        options: [
          { id: 'sink', name: 'Carry him down to be sunk', desc: 'He never swore. Take him down to the outfall and let his own people sink him, the way they do.',
            scene: [['', 'You go back to the Toll House and cut him down. He weighs less than the sack of apples looked.']] },
          { id: 'city', name: 'Cut him loose and let him go', desc: 'He has hung in a cage for a month. Let him walk to the city, where the dead sweep steps and are fed and warm, and she can look at him on market days.',
            scene: [
              ['', 'You go back and open the end cage. He climbs down stiffly, the way the dead do, and stands on the paving looking toward the lamps of Carrowmere. Then he walks off up the road toward them.'],
              ['Moll', 'He’ll sweep a step. They all do. I’ll go up and find which one.'],
            ] },
        ] },
      then: [['', 'She will not be walked home. She goes down a culvert under the bridge like an eel, and the sack goes after her.']],
      note: 'The patrols on the King’s Road hang the living. Cut down a girl who had come up from the drains for apples.' },
    { t: 'go', zone: 'carrowsewers', poi: 'carrowsewers.outfall', when: 'gibbet=sink', say: 'Carry the girl’s father down to the Outfall.',
      scene: [
        ['', 'At the Outfall the girl ties the weights on herself, the way she has been shown, and checks each knot twice. Tamsen says the words. He goes down without a sound, and the black water closes over him and is still.'],
        ['', 'Afterwards the girl sits on the lip of the outfall and eats one of the crab apples, slowly, the whole of it, core and all.'],
      ], note: 'The girl’s father was sunk at the Outfall, the Unsworn way.' },
  ], pay(3000), 'One of the living is off the King’s Road.'),

  // ---- Carrowmere ----
  side('cw_baker', 'carrow.market', 'Nothing from the Tray', [
    ['Baker', 'The child who takes from my tray each morning is mine. Pia. She used to say thank you, and the name of the bun. Last month it was only thank you. This week she holds out her hand and says nothing.'],
    ['Baker', 'You know what comes after nothing. They go to the waifs, in the alleys, and bite. I can’t do it. I’ve tried to make myself. I set out the tray instead.'],
  ], [
    { t: 'kill', kind: 'child', n: 3, say: 'Find Pia among the waifs before she is one of them altogether.',
      scene: [
        ['', 'She is in an alley behind the Lamp Market with two that have already turned. She does not know you. When it is done she is holding a round stone the size of a bun.'],
        ['', 'The baker takes the stone. He puts it on the tray, in the middle, and squares it with the others that are not there.'],
      ], note: 'A dead baker in Carrowmere asked me to put his daughter down before she forgot herself entirely.' },
  ], pay(3500), 'Pia is at rest. Her father sets out the tray.'),

  side('cw_oil', 'carrow.gate', 'Where the Oil Comes From', [
    ['Lamplighter', 'Every lamp in the city, trimmed and filled each evening. I’ve done it since the Mercy. The oil’s left for me in a jar at the foot of the Cathedral Steps. Nobody presses olives now. Nobody boils a whale. I’ve never asked. I’m asking you to go and look, and then to decide whether to tell me.'],
  ], [
    { t: 'find', poi: 'carrow.steps', say: 'Find out where the lamp oil of Carrowmere is made.',
      scene: [
        ['', 'There is a low house beside the Steps with a chimney. Inside are copper pans, a press, and a rack of the plain grey smocks the Spent wear to go up. Not all of the Spent go as far as the top step.'],
        ['', 'A clerk’s slate on the wall keeps the yield. It is reckoned in lamps per citizen.'],
        ['', 'When you come back to the Mere Gate the lamplighter is waiting with his pole, and does not ask. He waits for you to decide.'],
      ],
      choice: { id: 'oil', title: 'Where the oil comes from', sub: 'He asked you to look, and then to decide whether to tell him.',
        options: [
          { id: 'told', name: 'Tell him', desc: 'He asked to know. He will be lighting the city either way.',
            scene: [
              ['', 'You tell him what is in the low house by the Steps.'],
              ['Lamplighter', 'If I stop, the city’s dark, and they’ll know why. I’ll light them. I’ll know what I’m lighting.'],
              ['', 'He shoulders his pole and goes up the street, lighting as he goes, and does not hurry.'],
            ], note: 'The lamps of Carrowmere burn oil rendered from the city’s own worn-out dead. I told the lamplighter. He lights them still.' },
          { id: 'kept', name: 'Tell him there is a press by the Steps', desc: 'It is true, as far as it goes. Let him go on lighting the city without carrying this as well.',
            scene: [
              ['', 'You tell him there is a press in a low house by the Steps, which is true.'],
              ['Lamplighter', 'A press. Good. I’d wondered. I’ll go round, then.'],
              ['', 'He shoulders his pole and goes up the street, lighting as he goes.'],
            ], note: 'The lamps of Carrowmere burn oil rendered from the city’s own worn-out dead. I did not tell the lamplighter.' },
        ] } },
  ], pay(3500), 'The lamps of Carrowmere are lit.'),

  // ---- Under Carrowmere ----
  side('cs_mother', 'carrowsewers.hoard', 'The Drain Mother', [
    ['Tamsen', 'There’s a crab at the outfall with a back like an upturned boat. We call it the Mother, because it’s eaten enough of ours. We sink our dead there, weighted. It takes them before they’re properly down. It’s had the taste since before my grandmother. Lately it comes up the drains for the ones not dead yet.'],
    ['Tamsen', 'Moll’s da went down at the outfall last week, proper. She tied the weights herself. I’d sooner the Mother didn’t have him.', 'gibbet=sink'],
    ['Tamsen', 'Moll goes up the ladder of a morning to look at her da sweeping a step by the Lamp Market. I can’t stop her. I’ve stopped trying.', 'gibbet=city'],
  ], [
    { t: 'boss', say: 'Kill the Drain Mother at the outfall.',
      after: [
        ['', 'Its shell is crusted with the sinking stones of the Unsworn dead, generations of them, each with a hole bored through for the rope. The rakers start prising them off before it has stopped moving.'],
        ['Tamsen', 'Every one of those was somebody. We’ll set them along the ledge. It’s the nearest we’ve had to a churchyard.'],
      ], note: 'The Drain Mother is dead. The Unsworn have made a churchyard of the stones from its shell.' },
  ], pay(4500, { items: [{ slot: 'armor', rar: 3 }] }), 'The outfall is safe to bury at.'),

  side('cs_sky', 'carrowsewers.outfall', 'Weighted', [
    ['Raker', 'My mother’s dying. Two days, perhaps. I’ve the stone ready and the rope. She knows. She cut the rope to length herself.'],
    ['Raker', 'She asks one thing. She was born down here. She wants to see what’s over the city before she goes under it. I can’t carry her up alone, and if the Sworn see us we hang.'],
  ], [
    { t: 'go', zone: 'carrow', poi: 'carrow.drain', say: 'Help carry the old woman up to the grating of the Great Drain at dusk.',
      scene: [
        ['', 'You lift the grating a hand’s width. She lies on the top rungs with her face to the gap. The sky over Carrowmere is the colour of pewter going to slate. One star is out.'],
        ['Old Woman', 'Is that all of it? It goes on like that the whole way over?'],
        ['', 'You tell her it does.'],
        ['Old Woman', 'They told us it was blue. I’m glad I looked. I’d have gone down thinking I’d missed something.'],
        ['', 'Overhead the lamplighter comes along the street with his pole. He stops at the grating, and looks down at her face in the gap, and goes on to the next post, and leaves the lamp above her dark.', 'oil=told'],
        ['', 'Overhead the lamplighter comes along the street, whistling, and lights the lamp above the grating. In its glare the star goes out.', 'oil=kept'],
      ], note: 'An old woman of the Unsworn saw the sky once, through a drain grating, before she died.' },
  ], pay(4000), 'She saw the sky.'),

  // ---- The Playhouse ----
  side('ph_nurse', 'playhouse.green', 'The Part of the Nurse', [
    ['', 'In the Green Room one costume hangs apart: a grey gown and a white cap. A dummy stood in for this part, and the dummy has walked off. The call boy, dead, holds the prompt copy open at a page and looks at Lisandra with terrible hope.'],
    [L, 'No. I see what he wants. No.'],
  ], [
    { t: 'kill', kind: 'mannequin', n: 4, say: 'Find the dummy that played the Nurse, among the figures in the wings.',
      scene: [
        ['', 'You bring the dummy back in pieces. The call boy looks at the pieces, and at the gown, and at Lisandra.'],
        ['', 'She takes the prompt copy from him and reads the Nurse’s part through, standing. It runs to most of a page. In the play the Nurse says the king is the bravest of men, and that she would follow him through any door.'],
        [L, 'I never said that. I said: “He is too heavy for you, sire, let me.” That was all I said the whole way up.'],
        ['', 'She gives the book back. She does not put on the gown.'],
      ], note: 'In the king’s play the Nurse has a page of praise. Lisandra said one thing on the stair, and it was not in it.' },
  ], pay(4500), 'The part of the Nurse will not be played.'),

  side('ph_gallery', 'playhouse.stage', 'The Gallery', [
    ['Usher', 'Something sits in the upper gallery and drinks. When the house weeps at the fifth act, it leans over the rail. People come away from that gallery thinner. We can’t refuse to seat them. Every seat’s a subscription.'],
  ], [
    { t: 'kill', kind: 'night_demon', n: 3, say: 'Clear the night demons from the upper gallery.',
      scene: [
        ['', 'In the front row of the gallery, where they fed most, sits a dead man in a schoolmaster’s gown, worn almost to transparency. He has come every night since the play was first given, and sat as near to it as he could.'],
        ['Tutor', 'I was the prince’s tutor. I told Master Ferrow what I saw in that room, and then I watched him write the other thing. I’ve attended since, as a penance. I thought it ought to cost me something.'],
      ], note: 'The prince’s tutor has sat through the false play every night since it opened, by choice, where it would cost him most.' },
  ], pay(4500, { items: [{ slot: 'ring', rar: 3 }] }), 'The gallery is clear.'),

  // ---- The Greywood ----
  side('gw_horn', 'greywood.lodge', 'Called In', [
    ['Bercan', 'When His Majesty turned for home that day, nobody blew the recall. The beaters were out in the wood with their sticks. They’re out there yet. A beater doesn’t come in till he hears the horn. I can’t blow it. It’s the king’s to blow, or his deputy’s.'],
    ['Bercan', 'It’s hanging on the Hart Stones. I didn’t see who carried it out there.'],
  ], [
    { t: 'kill', kind: 'werewolf', n: 4, say: 'Get past what the beaters have become, on the way to the Hart Stones.' },
    { t: 'find', poi: 'greywood.stones', say: 'Blow the recall at the Hart Stones.',
      scene: [
        ['', 'The horn is silver, and green with age. The note it gives is cracked and carries a long way. All through the Greywood things stop and lift their heads.'],
        ['', 'They come in by ones and twos, on four legs and then on two, and stand before the lodge with their sticks grounded. Bercan goes down the line and says each man’s name to his face.'],
        ['Bercan', 'Stand down, lads. The hunt’s over. He’s sorry to have kept you.'],
        ['', 'He was told to say no such thing. They lie down where they stand.'],
      ], note: 'Blew the recall in the Greywood. The beaters came in from the king’s last hunt.' },
  ], pay(5000), 'The beaters have been called in.'),

  side('gw_snare', 'greywood.stones', 'Forest Law', [
    ['', 'A man-trap has closed on the leg of a living boy, under the Hart Stones. He has a brace of dead rabbits, which are the only fresh meat you have seen in this country. His eyes are dry. He is watching the goatmen that are watching him.'],
  ], [
    { t: 'kill', kind: 'goatman', n: 4, say: 'Drive off the goatmen and free the boy.',
      scene: [
        ['', 'Bercan arrives while you are forcing the jaws. He looks at the boy and the rabbits. Poaching in the royal forest is a hanging matter, and he is the king’s huntsman.'],
        ['Bercan', 'That trap’s one of mine. I set it in the old king’s time and forgot it. So the fault’s the forest’s. That’s the law, if you read it a certain way.'],
        ['Bercan', 'Take the rabbits, boy. There’s a warren by the north ride nobody watches of a Tuesday.'],
      ], note: 'The king’s huntsman let a living poacher go, and told him where the warren was.' },
  ], pay(5000), 'The boy went home with two rabbits.'),

  // ---- The Barrow Downs ----
  side('bd_dig', 'barrowdowns.dig', 'The Robbers’ Dig', [
    ['', 'A shaft has been sunk into the side of a small barrow, shored with stolen fence rails. From the bottom a voice is saying, steadily, the same four words: I am still here.'],
  ], [
    { t: 'kill', kind: 'bone_knight', n: 3, say: 'Put down what the robbers woke, and get the trapped man out.',
      scene: [
        ['', 'He is one of the Unsworn, pinned under a door slab, with a dead lord’s gold torc in his fist. He holds it out to you before you have the slab off him.'],
        ['Robber', 'Take it. I don’t want it. We don’t want any of it. Only you can’t eat chalk, and the Sworn’ll trade a turnip for gold, because they remember they used to want it.'],
      ], note: 'The living rob the barrows for gold to trade to the dead, who have no use for it and take it out of habit.' },
  ], pay(5500, { items: [{ slot: 'amulet', rar: 3 }] }), 'The robber is out from under the slab.'),

  side('bd_edrin', 'barrowdowns.mound', 'Edrin', [
    ['The Barrow Wife', 'He’s on the stair again. I didn’t call. I’ve not said his name since you came. He comes up alone and sits on the top step and looks at his hands. I don’t know what he wants. I’m afraid to ask him.'],
  ], [
    { t: 'kill', kind: 'witch', n: 3, say: 'Silence the bone witches who keep the Downs awake.' },
    { t: 'find', poi: 'barrowdowns.mound', say: 'Go up to the Great Mound and see Edrin.',
      scene: [
        ['', 'He sits on the top step, a big slow man in a rotted wedding coat. His hands are open on his knees. On the left one, where a ring should be, the finger has a groove worn in it.'],
        ['', 'She took the ring off him when she buried him, for a keepsake. She has it on a chain. She gives it to you, and you put it back.'],
        ['', 'He closes the hand. He stands, and bows to her as he might have at a dance, and goes down the stair for the last time.'],
        ['', 'She puts the empty chain round her own neck, and tucks it in.'],
      ], note: 'The Barrow Wife’s husband kept climbing out of his grave for the wedding ring she had kept.' },
  ], pay(5500), 'Edrin has his ring.', { when: 'done:k9' }),

  // ---- Kingsbarrow ----
  side('kb_mason', 'kingsbarrow.gallery', 'The Last Face', [
    ['', 'A dead mason stands on a trestle before the last statue with a chisel. The body of the statue is finished. The face is a smooth oval. He raises the chisel to it, and lowers it, and raises it.'],
    ['', 'Then he turns and holds the chisel out toward the Grave Goods, where the death masks of the kings are kept, and waits, as a man waits to be handed something.'],
  ], [
    { t: 'find', poi: 'kingsbarrow.hoard', say: 'See whether anything among the Grave Goods would serve the mason.',
      scene: [
        ['', 'Among the Grave Goods, in a case, lie the death masks of the kings in plaster, each in its place. The last place holds something else: a child’s first attempt at a portrait, in chalk on slate. It shows a tall man with a great many buttons, and it is signed with a C.'],
        ['', 'You take the slate to the mason. He looks at it for the length of a held breath. Then he begins, very quickly, to cut.'],
        ['', 'The face he carves has kind eyes and far too many buttons under it.'],
      ], note: 'The king’s statue in the Kingsbarrow has a face at last, carved from a drawing his son made.' },
  ], pay(6000), 'The last statue is finished.'),

  side('kb_ledger', 'kingsbarrow.hoard', 'The Bread Book', [
    ['', 'Hadrien’s ledgers are stacked by his bier. One is bound in black. It lists, by street and house, every family that refused the Oath, and the day its ration was stopped.'],
  ], [
    { t: 'go', zone: 'carrowsewers', poi: 'carrowsewers.cistern', say: 'Carry the black ledger to Tamsen Rook, under Carrowmere.',
      scene: [
        ['Tamsen', 'Rook. Tanner’s Row, the third house. Father, mother, five children. Ration stopped at the first frost.'],
        ['Tamsen', 'We didn’t know which house. We didn’t know there’d been five. We’ve had nothing with our names in it but the stones we sink.'],
        ['', 'She reads the book aloud that night on the ledge, by a rush light, to everyone the cistern holds. For each house, somebody stands up.'],
        ['', 'The watch stands at the head of the ledge in the old king’s mail while she reads. Nothing comes down the outfall.', 'mail=ledge'],
        ['', 'The rakers sit nearest her, in the old king’s mail, with the dents hammered out of it. When she reads a house whose hanged they brought down from the gibbets, they stand for it.', 'mail=rakers'],
      ], note: 'The steward’s black ledger names every family denied bread for refusing the Oath. The Unsworn have it.' },
  ], pay(6000), 'The Unsworn know what houses they came from.', { when: 'done:k10' }),

  // ---- The High March ----
  side('hm_war', 'highmarch.beacon', 'Is It War', [
    ['The Watchman', 'You’ve been down on the Marches. You’ve seen it. I’ll ask you plain, as one who’s stood a long watch. Is it war, or is it over? I’ve got to have it from somebody with authority. Anybody’s authority.'],
  ], [
    { t: 'find', poi: 'highmarch.fort', say: 'Look in the Wind Fort for the last dispatch.',
      scene: [
        ['', 'The dispatch rider is in the Wind Fort’s stable, dead beside a dead horse, with the satchel still buckled. He was four miles from the beacon. The dispatch is one line, under the king’s seal: hostilities concluded, stand down all posts.'],
      ], give: 'dispatch' },
    { t: 'bring', item: 'dispatch', poi: 'highmarch.beacon', say: 'Carry the dispatch to the Cold Beacon.',
      scene: [
        ['', 'He reads it three times. Then he does a thing you do not expect. He strikes a light and puts it to the basket.'],
        ['The Watchman', 'Order for peace is the same as for war. One fire. They’d see it in Carrowmere and know there was news.'],
        ['', 'The wood in the basket is as dry as paper. The beacon burns very high and is ash in a quarter of an hour. He watches it out, and then he sits down against the tower.'],
      ], take: 'dispatch', note: 'The watchman of the High March received the order ending the Door War, two hundred years late, and lit his beacon.' },
  ], pay(6000), 'The beacon of the High March has been lit.', { when: 'done:k11' }),

  side('hm_span', 'highmarch.span', 'The Other Side’s Case', [
    ['', 'A woman’s body in a border lord’s mail lies on the March Span, where the harpies have not been able to shift it. Under the hand is an oilcloth packet.'],
  ], [
    { t: 'kill', kind: 'harpy', n: 4, say: 'Drive the harpies off the Span.',
      scene: [
        ['', 'The packet holds the rebels’ petition, the one they marched to deliver. It is not long. It says that their fathers and mothers are standing in the fields. It says they do not ask the king to give up his son. They ask him to let them give up theirs.'],
        ['', 'There are signatures and marks to the foot of every sheet. The last pages are all in one hand, written for people who could not hold a pen.'],
        [L, 'He never saw this. It never reached him. I do not say it would have changed anything.'],
      ], give: 'petition', note: 'The petition of the Door War rebels never reached the king. They asked only to be allowed to let their own dead go.' },
  ], pay(6000), 'I carry the rebels’ petition.'),

  // ---- The Underfort ----
  side('ufo_banner', 'underfort.armoury', 'The Banner Room', [
    ['', 'The Banner Room holds the colours of the king’s own companies, cased. One case is open and empty: the Champion’s Lancers.'],
    [L, 'Cathal’s. He would have taken it through with him. Then what is that on the peg?'],
  ], [
    { t: 'kill', kind: 'dread_lancer', n: 3, say: 'Get past the lancers who keep the Banner Room.',
      scene: [
        ['', 'On the peg under the empty case hangs a strip of grey linen, cut from a sleeve, stiff with old sweat. It is a tilt favour, such as a rider ties to his lance.'],
        [L, 'That is from my second-best gown. I was so angry with him. It was the only grey I had that fitted.'],
        [L, 'He left the colours on the far side and my sleeve on this. I do not know what he meant by it. I think he meant he was coming back for one of them.'],
      ], note: 'In the Underfort, where his company’s banner should hang, Cathal Maye left a strip of Lisandra’s sleeve.' },
  ], pay(7000), 'Lisandra has her sleeve back.'),

  side('ufo_daybook', 'underfort.command', 'Turned Back', [
    ['', 'The Commander’s daybook lies on his table. Page after page of the same entry: all quiet. A handful of times in all those pages there is a different one.'],
  ], [
    { t: 'kill', kind: 'dread_knight', n: 3, say: 'Clear the Commander’s Seat so the daybook can be read.',
      scene: [
        ['', 'Each time the living came to the Oath Bridge and asked to pass, he wrote it down. A priest. Two brothers with a cart. A woman carrying a child who had been dead some days, who asked only that the door be opened long enough to put him through.'],
        ['', 'Beside that entry, in a different ink, added later: “Turned back. She did not argue. I have thought of her every watch since. B.T.”'],
      ], note: 'Brannoch Tey turned back every petitioner who came to the Oath Bridge, and remembered one of them every watch after.' },
  ], pay(7000, { items: [{ slot: 'helm', rar: 4 }] }), 'The Commander’s daybook has been read.'),

  // ---- The Black Marches ----
  side('bm_inside', 'marches.works', 'The Man Inside', [
    ['', 'One of the knights in the Siege Works does not attack. It stands with its sword point in the ground. From inside the helm, very faintly, a man’s voice is speaking.'],
    ['Voice', 'I can hear you. I can’t hold it off for long. Rhys of the March. I led the left. Tell me. Did he open it?'],
  ], [
    { t: 'kill', kind: 'possessed_knight', n: 3, say: 'Empty the armour of the knights in the Siege Works.',
      scene: [
        ['', 'You tell him, while the armour is coming apart, how it stands with the door.'],
        ['Voice', 'Then somebody got as far as his chair. That’s further than any of us got. Good. Good.', 'ended'],
        ['Voice', 'Not yet. But you’re going on. That’s more than I’d hoped to hear.', '!ended'],
      ], note: 'A rebel lord trapped in his own armour since the Door War asked whether the door had been opened.' },
  ], pay(8000), 'Rhys of the March is out of his armour.'),

  side('bm_herald', 'marches.field', 'The Roll of Both Armies', [
    ['', 'A dead herald walks the Field of Standards with a roll of vellum as thick as a man’s thigh. At each pole he stops, reads the device from the ferrule, and writes.'],
    ['Herald', 'Somebody has to make the roll of the slain. It’s the herald’s office after a battle, for both sides. I’ve a good part of it. The dragonlings knock the poles down, and then I can’t tell whose they were.'],
  ], [
    { t: 'kill', kind: 'dragonling', n: 4, say: 'Kill the dragonlings that root among the standards.',
      scene: [
        ['Herald', 'Thank you. There’s a deal still to go. I write one a minute, when the light’s good. I’ll be done by spring.'],
        ['', 'At the foot of one pole a strip of grey cloth is tied low down, and beside it a single blade of grass has come up green. The herald stops there longer than at the others.', 'lily=ground'],
        ['', 'Where Lily Belle knelt, the white grass has gone grey and soft. The herald walks round the place without writing anything.', 'lily=veil'],
        ['', 'He goes on to the next pole, reads the device off the ferrule, and writes.'],
      ], note: 'A herald is writing the roll of both armies of the Door War, one name a minute.' },
  ], pay(8000), 'The herald can read the standards.'),

  // ---- The Threshold ----
  side('th_cart', 'threshold.queue', 'The Flour Cart', [
    ['Aldwin', 'You’re the one from the pines. I bear you no grudge. You did it clean.'],
    ['Aldwin', 'It’s only this. My cart’s at the ford below the mill, where I left it, with the sacks still under a tilt. The miller’s owed for them and thinks I ran off with it. It’s been on my mind. You’ve a lot of time to mind things here.'],
  ], [
    { t: 'go', zone: 'hollow', poi: 'hollow.inn', say: 'Tell them in the Hollow where Aldwin Marsh’s flour cart is.',
      scene: [
        ['Aggie', 'At the ford. Under a tilt. Two years, and nobody looked under the tilt.'],
        ['Aggie', 'The miller’s called that man a thief in my taproom every week since. I’ll enjoy this. No. I won’t. I’ll tell him quiet, and then pour him something.'],
      ], note: 'Aldwin Marsh, the carter I put down in the pines, wanted the miller to know he had not stolen the flour.' },
  ], pay(9000), 'The miller knows Aldwin Marsh was honest.'),

  side('th_school', 'threshold.steps', 'Two by Two', [
    ['Schoolmistress', 'The little ones come down the stair alone. Nobody thought of that. I gather them and stand them in a crocodile, two by two, so each has a hand to hold. This morning there’s gaps at the back. Something takes them from the end of the line.'],
  ], [
    { t: 'kill', kind: 'witch', n: 3, say: 'Find what is taking the children from the line.',
      scene: [
        ['', 'The bone witches have the missing ones in a ring of thorn, unharmed. A child’s person is rare stuff, and they were saving it.'],
        ['', 'You walk them back. The schoolmistress counts along the line with her finger, twice, and puts the smallest at the front where she can see her.'],
        ['Schoolmistress', 'All here. Hands, everybody. We don’t let go till we’re told.'],
      ], note: 'A dead schoolmistress keeps the children in the line beyond the door two by two, so each has a hand to hold.' },
  ], pay(9000), 'Two by two, and nobody missing.'),

  // ---- The Mourning Rift ----
  side('mr_nobody', 'mourningrift.nave', 'Nobody’s Voice', [
    ['', 'One man in the Rift is not looking up. He walks about freely among the others, who cannot move, and he looks worse than any of them.'],
    ['Pedlar', 'Nobody’s singing for me. I listened for a year. I had no wife. I sold needles, village to village. I’m the only one here who could leave, and I’ve nowhere I’m wanted.'],
    ['Pedlar', 'Jon Tack. Would you say it somewhere? Once would do.'],
  ], [
    { t: 'go', poi: 'mourningrift.cloister', say: 'Take the pedlar’s name to Sister Odile.',
      scene: [
        ['Sister Odile', 'I’ve sworn off the reading of names. You’ve seen what it does.'],
        ['Sister Odile', 'But it only holds the ones who are called too hard. One voice, once a day, wouldn’t hold a mouse. It’d be company, that’s all. He’d not get far from it, mind.'],
      ],
      choice: { id: 'rift', title: 'Jon Tack', sub: 'He asked for his name to be said once. Sister Odile would say it every day.',
        options: [
          { id: 'odile', name: 'Ask her to say it every day', desc: 'One voice, once a day. It will hold him a little, and he will have somebody.',
            scene: [
              ['', 'She takes her fingers out of her ears. She says, to the black cloth of the wall: Jon Tack, needles. Far off in the Nave, a man stops walking and looks up.'],
              ['Sister Odile', 'Tomorrow, then. And the day after.'],
            ], note: 'A pedlar nobody mourned asked to have his name said. Sister Odile says it once a day.' },
          { id: 'once', name: 'Say it once yourself', desc: 'He asked for once. Say it, and he is free to go, with nobody holding him and nobody waiting.',
            scene: [
              ['', 'You say it yourself, once, to the black cloth of the wall: Jon Tack, needles. Far off in the Nave a man stops walking, and looks up, and then goes on toward the far door of the Rift, and through it.'],
            ], note: 'A pedlar nobody mourned asked to have his name said once. I said it, and he went on through the Rift alone.' },
        ] } },
  ], pay(10000), 'Somebody has said Jon Tack’s name.'),

  side('mr_feeders', 'mourningrift.cloister', 'What Comes to Grief', [
    ['Sister Odile', 'There’s things in the roof that have nothing to do with us. They come for the sound, as flies come to a kitchen. When a new voice joins, fresh, from a new grave, they drop on it. Somewhere up there a widow feels worse and doesn’t know why.'],
    ['Sister Odile', 'I say Jon Tack at noon, and nothing else. He comes and stands under the window for it.', 'rift=odile'],
    ['Sister Odile', 'Your pedlar went out by the far door. I watched him go. Nobody else did.', 'rift=once'],
  ], [
    { t: 'kill', kind: 'night_demon', n: 3, say: 'Kill the night demons that feed in the Rift.',
      scene: [
        ['Sister Odile', 'Better. You’ll not have noticed it. I’ve listened to this since I came down the stair, and the top line’s come clear, like a window wiped.'],
      ], note: 'Night demons in the Mourning Rift fed on the newest grief. They are gone.' },
  ], pay(10000, { items: [{ slot: 'ring', rar: 4 }] }), 'The singing is cleaner.'),

  // ---- The Ashen Plane ----
  side('ap_shift', 'ashenplane.stacks', 'The Whole Shift', [
    ['Ewan Coldiron', 'The last row. See how they sit. That’s the night shift from the fire. They won’t lie back like the rest of us. Something walks the row with a board, and whenever one of them eases, it says: places.'],
  ], [
    { t: 'kill', kind: 'cinder', n: 5, say: 'Put out what walks the last row.',
      scene: [
        ['', 'It was a foreman’s habit of mind with nobody left inside it. When it is gone, the last row sits a moment longer, out of caution. Then one of them leans back on his elbows. Then all of them.'],
        ['', 'Ewan Coldiron asks who keeps the Crucible lit now. You tell him about the red hatchling asleep on the charging floor.', 'clutch=spare'],
        ['Ewan Coldiron', 'A dragon on the bricks. Well, nobody’ll stand over that with a board.', 'clutch=spare'],
        ['Dafydd', 'I broke his board. Didn’t know he’d another one down here.', 'done:c_dafydd&docked=board'],
        ['Dafydd', 'We burned his board at the haulers’ fire. Didn’t know he’d another one down here.', 'done:c_dafydd&docked=books'],
      ], note: 'The night shift that died in the Underforge fire was still being kept at its places.' },
  ], pay(11000), 'The night shift is off the clock.'),

  side('ap_train', 'ashenplane.shore', 'The Four-Ten', [
    ['', 'A crowd is standing on the Cinder Shore in a line two deep, with bags. A man in a conductor’s cap is walking along them, apologising.'],
    ['Conductor', 'The four-ten, ladies and gentlemen. A delay on the line. I’ve no information. I can only say that as soon as the line’s clear, we’ll proceed.'],
    ['Constance', 'It burned on the viaduct. I held the signal for it nineteen years. I’m sorry. I ought to have let the arm fall.', 'hero:constance'],
  ], [
    { t: 'kill', kind: 'slagback', n: 4, say: 'Clear the line, as the conductor asks.',
      scene: [
        ['', 'You tell him the line is clear. It is not a lie. There is nothing on it.'],
        ['Conductor', 'Thank you. Then I can tell them something true. Ladies and gentlemen, the line is clear. We’re waiting only for the board.'],
        ['', 'All down the shore, people pick up their bags.'],
      ], note: 'The passengers of the night train that burned are waiting on the Ashen Plane with their bags in their hands.' },
  ], pay(11000), 'The line is clear. They are waiting for the board.'),

  // ---- The Still Water ----
  side('sw_name', 'stillwater.lanterns', 'Maud’s Girl', [
    ['Maud', 'She was three days old. We hadn’t settled. Her father wanted his mother’s name, and I wanted anything else. Then the water came. On the wall it only says “and child”.'],
    ['Maud', 'I’ve settled. It’s Mereth. His mother’s. He was right, and I’d like him to know I came round to it. It wants cutting on the wall.'],
    ['Maud', 'They say the fen’s going down, up there. The ones of us that stayed up top are stood in mud now, looking at their own hedges.', 'fen=drain'],
  ], [
    { t: 'go', zone: 'blackvigil', poi: 'blackvigil.chapel', say: 'Have the name Mereth cut on the wall of the Watch Chapel at Blackvigil.',
      scene: [
        ['', 'There is room under Maud Saltlow’s name. You cut the letters yourself, with the point of a knife, as evenly as you can. Bryn comes to watch, and afterwards rubs lamp black into them so that they read.'],
        ['Bryn', 'Mereth. That was my gran’s name. Uncle Hew’s mother. So Maud’s girl was my cousin, and nobody told me there’d been one.'],
        ['Bryn', 'The farm’s coming up out of the water. I’ll put her name on the gate.', 'fen=drain'],
      ], note: 'Cut the name of a three-day-old child into the wall at Blackvigil, at her mother’s asking.' },
  ], pay(12000), 'Mereth Saltlow is on the wall.'),

  side('sw_leech', 'stillwater.jetty', 'Under the Lanterns', [
    ['The Abbess', 'The lanterns go out one at a time, from the far edge. Something takes hold of the ankles. They do not cry out. The drowned never do. I hear the lantern go into the water, and that is all.'],
  ], [
    { t: 'kill', kind: 'leechmother', n: 3, say: 'Kill what is pulling the drowned under.',
      scene: [
        ['The Abbess', 'They went down without a word. Watch the far edge.'],
        ['', 'Along the far edge of the field, lanterns come back up out of the water one after another, held high in hands that are streaming.'],
      ], note: 'Leech mothers were pulling the drowned under the Still Water a second time.' },
  ], pay(12000), 'The far lanterns are lit again.'),

  // ---- The Hollow Star ----
  side('hs_ring', 'hollowstar.orrery', 'The Count', [
    ['Ansa', 'My instrument wants its outer ring. The forsworn took it. They thought it was for magic. It’s for arithmetic. With it I can tell you how many are waiting, from the stair to his gate, to within a few hundred. I’ve never had the whole figure.'],
  ], [
    { t: 'kill', kind: 'evil_wizard', n: 3, say: 'Take the outer ring of the orrery back from the forsworn magi.',
      scene: [
        ['', 'She fits the ring and turns the whole instrument through once, very slowly, with her lips moving.'],
        ['Ansa', 'Four million, one hundred and six thousand. And some hundreds I won’t swear to.'],
        ['Ansa', 'I thought I wanted to know. Hester Marrow’s in that. So am I.'],
        ['', 'She writes the figure in the margin of her almanac, small, and closes it.'],
      ], note: 'Ansa Verrin counted the waiting dead: four million, one hundred and six thousand.' },
  ], pay(13000, { items: [{ slot: 'amulet', rar: 4 }] }), 'The count is made.'),

  side('hs_first', 'hollowstar.shard', 'The First Roof', [
    ['', 'An old dead man sits by the First Shard, so worn that you can read the ground through him. He is turning a builder’s plumb bob over in his fingers.'],
    ['Old Man', 'I had a name. I put a roof up, the first one in some place. A hollow, with a well. I think they called the place after me. If I knew what they called it, I’d know what I was called.'],
  ], [
    { t: 'find', zone: 'hollow', poi: 'hollow.crypt', say: 'Look at the oldest niche in the crypt of Herrington Hollow.',
      scene: [
        ['', 'The oldest niche is at the back, under the stair. The stone is worn nearly smooth. What can still be made out is a plumb line, cut into it, and one name.'],
        ['Jamie', 'That’s our mark. I’ve walked past that niche every All Souls since I could walk. I never read it. Nobody can, it’s worn too far. But I know the name. Everybody in my family knows the name.', 'hero:jamie'],
      ], set: { founder: 1 } },
    { t: 'go', poi: 'hollowstar.shard', say: 'Go back and tell the old man his name.',
      scene: [
        ['', 'You tell him: Aubrey Herrington. And that there is a street of roofs now.', '!hero:jamie'],
        ['Old Man', 'Herrington. Yes. A street. I only ever meant the one. My wife wanted to be out of the wind.', '!hero:jamie'],
        ['', 'Jamie crouches down by the old man, so that their heads are level, and tells him himself.', 'hero:jamie'],
        ['Jamie', 'You’re Aubrey Herrington. You put up the first roof in the Hollow, and they named it for you. There’s a street of roofs now. I’m one of yours. Jamie. I keep a shop by the well.', 'hero:jamie'],
        ['Old Man', 'Herrington. Yes. One of mine. I only ever meant the one roof. My wife wanted to be out of the wind.', 'hero:jamie'],
        ['', 'Jamie holds out his hand with the plumb-line ring on it. The old man looks at the mark for a long time, and touches it with a finger you can see the ground through.', 'hero:jamie&item:plumb_ring'],
        ['', 'He is easier to see than he was. He puts the plumb bob in his pocket.'],
      ], note: 'The first Herrington, who built the first roof in the Hollow, had forgotten his own name. I told it to him.' },
  ], pay(13000), 'Aubrey Herrington knows his name.'),

  // ---- The Long Winter ----
  side('lw_packs', 'longwinter.drift', 'Sixty Packs', [
    ['', 'One company in the column stands with its packs on, though every other has grounded them. Its sergeant comes to attention as you pass.'],
    ['Sergeant', 'Karn Hold relief, for the Border Fort. March at the thaw. Is there a thaw? Company’s ready to move. Been ready since the order.'],
  ], [
    { t: 'kill', kind: 'rimewalker', n: 5, say: 'Clear the rimewalkers from the head of the column.',
      scene: [
        ['', 'You give the sergeant the marching order from the gatehouse of Karn Hold. He reads it to the bottom, and the countersign, and turns it over to see if there is anything on the back.', 'relief=carry'],
        ['Sergeant', 'That’s ours. Captain’s seal. Never left the gatehouse, did it.', 'relief=carry'],
        ['', 'He buttons it inside his coat, where it would have gone the morning they marched, if they had.', 'relief=carry'],
        ['', 'You tell him the fort has stood down. That its last sentry was relieved, by name, at the gate, and the order filed there: Received.', 'done:c_leif&relief=file'],
        ['', 'You tell him the fort has fallen quiet, and that nobody is waiting on that wall now.', '!relief=carry&!done:c_leif'],
        ['Leif', 'Sergeant.', 'hero:leif'],
        ['', 'Leif salutes him. The sergeant returns it, which he is not obliged to do.', 'hero:leif'],
        ['Brakka', 'The Hold’s lit again, Sergeant. There’s a fire in the hall, and Maren Karn in the high seat.', 'hero:brakka&kchair=maren'],
        ['Brakka', 'The Hold’s lit again, Sergeant. There’s a fire in the hall. The high seat’s mine, when I’m home.', 'hero:brakka&kchair=sit'],
        ['Sergeant', 'Then the post’s relieved. Company. Ground packs.'],
        ['', 'The packs come off all down the file. The sound is like a roof shedding snow.'],
      ], take: 'relief_order', note: 'The relief company from Karn Hold had been standing ready to march since the spring the Hold fell.' },
  ], pay(14000), 'The Karn Hold relief has grounded its packs.'),

  side('lw_out', 'longwinter.column', 'Outside the Column', [
    ['', 'Well apart from the Stopped Column a single soldier stands alone in the snow, facing it. Now and then a man in the nearest file turns his head to look at him, and then looks to his front again.'],
    ['The Warden', 'He ran at the Marches, the morning of the cup. He lived another thirty years and died a miller. He came down the stair and went straight there, and he has not moved. I cannot order him in. He is not on any roll of mine.'],
  ], [
    { t: 'talk', npc: 'deserter', poi: 'longwinter.column', say: 'Speak to the soldier who stands outside the column.',
      scene: [
        ['Deserter', 'I’m where I ought to be. I left them once. I don’t get to stand in it now.'],
        ['', 'You tell him that everyone who held their ground on that field was dead by noon, and that he is the only man of his company who ever saw his children.'],
        ['Deserter', 'I know it. I’ve thought of nothing else.'],
        ['', 'Behind you there is a sound of boots. The nearest file has taken one pace to the left, and there is a gap in it the width of a man.'],
        ['Deserter', 'Oh.'],
      ], note: 'A deserter from the Door War stood outside the column of the dead. They made room.' },
  ], pay(14000, { items: [{ slot: 'armor', rar: 4 }] }), 'The column made room.'),

  // ---- The Red Court ----
  side('rc_ticket', 'redcourt.hall', 'Four Thousand and Nine', [
    ['Petitioner', 'You’re going further in than I’ll get. Would you look, from the Silent Gallery? They say you can see his chair from there. I only want to know if he ever gets up. If he never gets up, then nobody’s ever called. I could stop listening for my number.'],
  ], [
    { t: 'find', poi: 'redcourt.chapel', say: 'Look down from the Silent Gallery.',
      scene: [
        ['', 'From the gallery a slit window looks down a long passage to a gate, and through the bars of the gate, very small, to a man in a chair with his back against a door. You watch for an hour. He does not shift his weight.'],
        ['', 'You go back and tell the petitioner.'],
        ['Petitioner', 'Not once. Thank you. That’s a great relief. I’ve been sitting very straight, in case.'],
        ['', 'He folds his ticket in four and puts it in his broken shoe, to keep out the cold. He leans back on the bench.'],
      ], note: 'From the Silent Gallery the king can be seen in his chair. He never rises. I told a petitioner so, and he was glad to know.' },
  ], pay(15000), 'Four thousand and nine has stopped listening for his number.'),

  side('rc_witch', 'redcourt.cells', 'Asked to Consider', [
    ['', 'In the last of the Withdrawing Rooms sits an old countrywoman with burrs still in her skirt. Two knights stand at her door, which is the only door here that has a guard.'],
    ['Hedge Witch', 'They fetched me after the physician. I looked at the boy and I looked at the father. I said: there’s nothing wrong with this child that you can mend. He’s trying to tell you something, and you keep sending for people so as not to hear it. I’ve been considering that ever since. I’ve not changed my mind.'],
  ], [
    { t: 'kill', kind: 'dread_knight', n: 3, say: 'Remove the guard from the Withdrawing Rooms.',
      scene: [
        ['', 'She gets up, stiffly, and goes along the row. At each room she puts her head in and says: you can come out, it’s finished with. Some come. Some have been considering so long that they do not know how to stop.'],
      ], note: 'A hedge witch told the king his son was trying to tell him something. She was kept ever since to reconsider.' },
  ], pay(15000, { items: [{ slot: 'helm', rar: 4 }] }), 'The Withdrawing Rooms are unguarded.'),

  // ---- The Last Door ----
  side('ld_keys', 'lastdoor.keys', 'The Key Room', [
    ['', 'Every key of the palace at Carrowmere hangs here on a labelled hook, brought through by the household and given up. Pantry. Stillroom. Muniment room. Nursery.'],
    [L, 'I gave that one to Cathal myself. I had no pocket.'],
  ], [
    { t: 'kill', kind: 'night_demon', n: 3, say: 'Clear the Key Room of what has nested in it.',
      scene: [
        ['', 'She takes the nursery key off its hook and holds it. It is a small iron key with a loop of blue thread through the bow, so that it could be found in an apron.'],
        [L, 'Hollis aired that room every week, all that time, and I had the key. She must have gone in by the window.'],
        ['', 'She puts it in her sleeve, where the knife is.'],
      ], note: 'Lisandra took back the key to the royal nursery.' },
  ], pay(18000), 'Lisandra has the nursery key.'),

  side('ld_hale', 'lastdoor.door', 'Tey Held', [
    ['', 'Cathal Maye is sitting where you left him, with his back against the gate post. He has his helmet in his lap, and is turning it round and round by the rim.'],
  ], [
    { t: 'talk', npc: 'cathal', poi: 'lastdoor.door', say: 'Give Cathal the Knight Commander’s message.',
      scene: [
        ['', 'You tell him: Tey held.'],
        ['The Door’s Keeper', 'Did he. Brannoch. All those years on that bridge, with nobody to tell him he was doing it well. He always needed telling. I used to do it. He would go red to the ears.'],
        ['The Door’s Keeper', 'If you pass that way again, tell him this. So did I. And that I am sorry I made him the senior.'],
      ], note: 'Told Cathal Maye that Brannoch Tey held the bridge.' },
  ], pay(18000), 'Cathal has the Commander’s message.', { when: 'done:v1&done:k12' }),

  // ---- The Seat ----
  side('se_hart', 'seat.hall', 'Taken Clean', [
    ['', 'The king is in his chair. He looks up when you come, without alarm. He has the look of a man whose worst hour is behind him.'],
  ], [
    { t: 'find', poi: 'seat.hall', say: 'Give the king his huntsman’s message.',
      scene: [
        ['', 'You tell him that the white hart was taken clean, by a stranger, and that Bercan kept the hounds.'],
        ['The King', 'The hart. I had him at bay, in the glade. I have not thought of that in a hundred years.'],
        ['The King', 'Bercan kept the hounds. He would. I never thanked that man. I never thanked any of them. I thought there would be time afterwards. I have had nothing else, and I did not use it for that.'],
        ['Corin', 'You could thank them now, Father. I’ll write it. You say it and I’ll write, and I’ll do my letters properly.', 'door=shut'],
      ], note: 'Told the king that his hart was taken, and his hounds kept. He had never thanked his huntsman.' },
  ], pay(20000), 'The king has his huntsman’s message.', { when: 'done:v2&done:k8&!door=open' }),

  side('se_called', 'seat.gate', 'Called', [
    ['', 'At the Open Gate stands the petitioner from the Red Court, in his broken shoe, with his ticket in his hand. He has come the whole length of the passage by himself.'],
    ['Petitioner', 'Nobody called my number. I came anyway. Would you walk in with me? I’ve never been in. I’d not know where to stand.'],
  ], [
    { t: 'find', poi: 'seat.hall', say: 'Walk the petitioner into the hall.',
      scene: [
        ['', 'The door stands open, and the dark beyond it stays where it is. The line goes past it and in, steadily, nobody pushing.', 'door=open'],
        ['', 'He takes the ticket out of his shoe, unfolds it, and gives it to you, as if you were the usher. Four thousand and nine.', 'door=open'],
        ['Petitioner', 'I’ll not need that. Thank you for looking, that time.', 'door=open&done:rc_ticket'],
        ['', 'He joins the line without asking anybody, and goes in at the door with the rest.', 'door=open'],
        ['', 'The king is in his chair against the door, with his son asleep against his knee. The petitioner stops at a respectful distance and holds out his ticket.', 'door=shut'],
        ['Petitioner', 'Majesty. Four thousand and nine. I’ve waited my turn. May I go?', 'door=shut'],
        ['The King', 'No. I am sorry. It would be no kindness, and I will not do for one what I will not do for all of you. Sit by the wall, if you will. My son likes to see faces when he wakes.', 'door=shut'],
        ['', 'The petitioner sits down by the wall, very straight, with the ticket on his knee.', 'door=shut'],
        ['', 'Lisandra is in the chair against the door, with the king on the floor beside her. She looks up when the petitioner stops in front of her.', 'door=keeper'],
        [L, 'What is it you want?', 'door=keeper'],
        ['Petitioner', 'To go in, if it’s all the same. I’ve waited my turn. Four thousand and nine.', 'door=keeper'],
        [L, 'Then go in. Nobody needs a number at this door.', 'door=keeper'],
        ['', 'She stands and opens the door the width of a man. He goes through holding his ticket out in front of him, in case anyone on the far side should ask to see it.', 'door=keeper'],
        ['', 'Ismene’s bill is on the arm of the chair, folded back the wrong way along its creases. Somebody has opened it out to the last line and shut it again. She sees it there and leaves it where it is.', 'hero:ismene&bill=present&!door=open'],
      ], note: 'The petitioner with ticket four thousand and nine came to the Seat on his own.' },
  ], pay(20000), 'Four thousand and nine has been seen to.', { when: 'done:v2' }),

  // ---- The Hollow Star, afterwards ----
  side('se_count', 'hollowstar.orrery', 'The End of the Count', [
    ['', 'Ansa Verrin is at the Orrery with the outer ring fitted and her pen behind her ear. Below the platform the line of the dead runs on under the dark star, toward the stair and the door.'],
    ['Ansa', 'I said I’d like to see the end of the count. Come and stand by me a minute. It’s a thing to have somebody for.'],
  ], [
    { t: 'find', poi: 'hollowstar.orrery', say: 'Stand with Ansa at the Orrery.',
      scene: [
        ['', 'The line is moving under the star in a steady file, not hurrying. She moves the ring a notch for each.', 'door=open'],
        ['Ansa', 'It’ll take years. I’ll go last. Somebody has to, to shut the book. I find I don’t mind the wait, now it has an end.', 'door=open'],
        ['', 'The line under the star is not moving. It stands as it has always stood. She moves no ring.', 'door=shut'],
        ['Ansa', 'So the count goes on. Very well. I had it right at four million, one hundred and six thousand, and I’ll keep it right. I can keep up with the stair on a bad day.', 'door=shut'],
        ['', 'The line moves under the star with long gaps in it. Now and then one of the file turns round and comes back the other way, and nods up at Ansa as they pass.', 'door=keeper'],
        ['Ansa', 'I’ll need two columns. Gone on, and come back to think. I’ve never had to rule two columns before.', 'door=keeper'],
        ['Ansa', 'Three hundred and twelve short, whichever way it goes. I’ve got them in the margin. I won’t have them left out.', 'star=letgo'],
      ], note: 'Stood with Ansa Verrin at the Orrery while she counted.' },
  ], pay(20000, { points: 1 }), 'Ansa is keeping the count.', { when: 'done:v2' }),

  // ---- The Long Dark ----
  side('lk_stair', 'longdark.stair', 'Somebody to See to It', [
    ['', 'Two of the dead are waiting on the first landing, a man and a woman in their burial best. They have the patient look of people at a counter.'],
    ['Woman', 'We don’t like to trouble you. It’s only there’s a road down, and things on it. They’re not dead things. They were never anything. They stand in the way, and we’re not fighters. We laid hedges.'],
  ], [
    { t: 'kill', kind: 'any', n: 10, zone: 'longdark', say: 'Clear the upper flights of the stair.',
      scene: [
        ['', 'The two of them go down past you, with thanks, counting the steps under their breath. At the turn of the stair the man looks back.'],
        ['Man', 'It goes a long way. We can hear that. But you can tell there’s a bottom from the way it sounds.'],
        ['', 'He goes on down after his wife, counting again from where he left off.'],
      ], note: 'The dead who go down the stair under the Last Toll cannot fight what stands on it. I cleared the upper flights.' },
  ], pay(20000, { points: 1 }), 'The upper flights of the stair are clear.'),

  side('lk_lamp', 'longdark.deep', 'A Lamp Left Burning', [
    ['', 'Far down, where the stair has become a road, a lamp is burning on a ledge. It is a taproom lamp with a tin shade. Aggie Thorne left it on the top step. Somebody has carried it this far and set it down.'],
  ], [
    { t: 'find', poi: 'longdark.deep', say: 'See who carried Aggie’s lamp into the Deep.',
      scene: [
        ['', 'Scratched in the soot on the shade, with a fingernail, are forty-three short strokes, and under them a potter’s mark.', 'door=open|door=keeper'],
        ['', 'Hester Marrow came this way with the lamp, and the rest of them after her. She has left it for whoever is next. The oil is nearly gone. You fill it from your own.', 'door=open|door=keeper'],
        ['', 'Beside it lies a bell-ringer’s leather glove, stiff with age. One of the house came down here alone, long ago, to see what was under the cellar, and got this far. The lamp is Aggie’s. Nobody carried it. It has been standing on the top step all this while, and the ledge here has a ring of old soot where a lamp once stood.', 'door=shut'],
        ['', 'You trim the wick and leave it burning.'],
      ], note: 'Aggie’s lamp is burning on a ledge far down the Long Dark. I filled it and left it there.' },
  ], pay(25000, { items: [{ slot: 'weapon', rar: 4 }] }), 'There is a light in the Long Dark.', { when: 'done:dk1' }),
];
