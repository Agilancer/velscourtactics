// Act IV: the planes beyond the door in the hill, where the persons of the dead are kept waiting. Act V: the Last
// Door, the Seat, the choice, and what the Hollow looks like afterwards. Lines that depend on what was chosen earlier
// carry their condition as a third field.
// (The Red Court, the Last Door and the Seat are his: nothing of the ringers is seen or named there.)
const L = 'Lisandra';
const main = (act, id, name, after, steps, reward, done, extra = {}) => ({ id, line: 'main', act, name, after, steps, reward, done, ...extra });

export const ACT4 = [
  main(4, 'a1', 'The Threshold', 'k14', [
    { t: 'go', zone: 'threshold', poi: 'threshold.steps', say: 'Go through the door in the hill.',
      scene: [
        ['', 'Beyond the door a stair of grey stone goes down under a grey sky. There is no sun and no wind. Your boots make no sound on the steps, and when you speak your voice comes back a little late.'],
        ['', 'At the foot of the stair a road runs to an arch. Along the road, as far as you can see, people are standing in a line. They stand in their burial clothes with their hands at their sides. Nobody is talking.'],
        [L, 'So this is where he put them.'],
        [L, 'I have never been past the door. I do not know what this is.'],
      ], banter: 'planes', note: 'Beyond the door the dead stand in a line, as far as I can see, in their burial clothes. Lisandra has never been past the door either.' },
    { t: 'find', zone: 'threshold', poi: 'threshold.queue', say: 'Walk along the line.',
      scene: [
        ['', 'The newest stand nearest the stair. You know the flour carter from the south pines, and his wife. He nods to you as he would to a man who had helped him with a wheel.'],
        ['', 'Twenty places on, a man steps half out of the line and then back into it. It is your father. He has on the shirt you buried him in.', 'buried=father'],
        ['', 'He says your name. He asks whether the roof held through the winter. You tell him it did. He says that is good, and that you were always better with your hands than he let on. Then somebody behind him moves up, and he has to move up too.', 'buried=father'],
        ['', 'Twenty places on, someone turns round before you have made a sound. It is the one you married. They knew your step.', 'buried=spouse'],
        ['', 'They say: you shut the door. You say yes. They say: good. I was afraid you would let me in. Neither of you can touch the other. You stand as near as that allows, for as long as the line stands still.', 'buried=spouse'],
        ['', 'Twenty places on there is a gap in the line at the height of a man’s waist. She is standing in it. She has her hand in the hand of an old woman you do not know, who nods to you, as if to say she has been keeping an eye.', 'buried=daughter'],
        ['', 'She tells you she has learned to count to a thousand here, because there is time. She asks if you are staying. You say not yet. She says all right. You say her name aloud, and it is the first time since.', 'buried=daughter'],
        ['', 'Further on stands a young man with a watchman’s rattle at his belt. Tam Pell. He asks whether you gave Jory his message.'],
        ['', 'You tell him you did. He lets out a breath he does not have.', 'tam=truth'],
        ['', 'You tell him what you told Jory instead. He looks at you for a while. He says: I suppose that was kind. I’d have liked him to know about the dog.', 'tam=lie'],
        ['', 'Near the arch the line is older. Forty-three stand together, a little apart from the rest, and all of them are looking at Lisandra.'],
        ['Hester Marrow', 'There she is. I said she’d come down herself one day. I didn’t think it’d take her forty-three of us.'],
        [L, 'Hester.'],
        ['Hester Marrow', 'I got as far as the Dry Court. Nobody’s taking that off me. I was on the stair to the cistern when they pulled me down, and one of them was a man I used to buy clay from. I thought I was the one in the saying for the best part of a fortnight. I’ve never been so happy. I could spit.'],
        ['Hester Marrow', 'You’ll have been putting us down up there, you and her. That’s only the half of us that walks. The rest comes down that stair, and a porter at the arch says wait, and you wait. There’s nothing else to do here. We’ve tried.'],
        ['Edmund Lark', 'I had your letter in my coat when they found me below the fort. The Warden kept it. He was a careful man.'],
        [L, 'I was sorry to lose you, Edmund. I cut the mark the same night. I cut all of them the same night.'],
        ['Hester Marrow', 'We know. We’ve talked about you a good deal down here. Half of us would do it again. The other half would like a word. It’ll keep. Get that arch open first.'],
        [L, 'I did not think they would speak to me at all.', 'lis=terms'],
      ], note: 'In the line beyond the door I found the one I buried. I found Tam Pell, and the forty-three Lisandra sent before me. Hester Marrow says half of them would do it again. The dead are told to wait at the arch.' },
  ], { gold: 9000, xp: 0.6 }, 'I have seen who waits beyond the door.'),

  main(4, 'a2', 'The Doorward', 'a1', [
    { t: 'boss', zone: 'threshold', say: 'Open the Waiting Arch.',
      before: [
        ['', 'A lich stands in the Waiting Arch with a staff across it. It wears the remains of a porter’s livery. Whenever one of the line comes near, it says the same four words, and they go back.'],
        ['The Doorward', 'Not yet. In time.'],
        ['The Doorward', 'You are out of order. The living do not come before the dead. Go to the back.'],
        [L, 'That was the palace porter. He kept the visitors’ book. The king gave him the arch because he had never once let anyone in early.'],
      ],
      after: [
        ['', 'The staff breaks. The arch stands open, and beyond it the grey goes on. The line does not move. They have waited so long that they look to you to learn if it is allowed.'],
        ['Hester Marrow', 'Well, go on, the lot of you. It’s only more waiting further in. But it’s further in.'],
        ['', 'The line begins to walk.'],
      ], note: 'The Waiting Arch is open. The dead have moved further in. It is still not the way out.' },
  ], { gold: 9000, xp: 1, items: [{ slot: 'helm', rar: 4 }] }, 'The Arch is open.'),

  main(4, 'a3', 'The Mourning Rift', 'a2', [
    { t: 'go', zone: 'mourningrift', poi: 'mourningrift.nave', say: 'Follow the sound of singing into the Mourning Rift.',
      scene: [
        ['', 'Past the arch the ground splits, and the road goes down into the split. The walls are hung with black cloth that nobody wove. From the bottom comes singing, many voices on one slow line, and each voice is singing a different name.'],
        ['', 'The dead in the Rift stand with their faces turned up. Each of them is listening for one voice. When a name goes by that is not theirs, they do not look round.'],
      ], note: 'In the Mourning Rift the dead stand listening to a singing made of names.' },
    { t: 'find', zone: 'mourningrift', poi: 'mourningrift.cloister', say: 'Speak to the sister who is not singing.',
      scene: [
        ['', 'In a side passage an old dead nun sits with her back to the singing and her fingers in her ears.'],
        ['Sister Odile', 'Don’t tell me it’s beautiful. Everyone who comes through tells me it’s beautiful.'],
        ['Sister Odile', 'Odile, of the Abbey in the fen. I kept the necrology. I wrote each sister’s name in the book the day she died, and once a year on the day we read them all out. I thought it was the kindest thing we did. Then I came down here and found every sister we ever read out standing in a row, listening for it.'],
        ['Sister Odile', 'Every name that’s said up there, at a graveside or in bed at night, comes down here and joins that. The thing at the altar is all of it together. It won’t hurt the dead. It loves them. It’ll go for you, because you’re alive and you’ve come to take them off it.'],
        ['Clemency', 'Sister. Is my name in the book?', 'hero:clemency'],
        ['Sister Odile', 'Sister Clemency. It is. Somebody wrote you in as lost, when you left. I’m glad to see they were wrong. I ought to cross it out, and I’ve no pen.', 'hero:clemency'],
      ], note: 'Sister Odile kept the Abbey’s book of the dead. She says every name the living say comes down into the Rift, and holds the dead there.' },
    { t: 'boss', zone: 'mourningrift', say: 'Go down to the Black Altar.',
      before: [
        ['', 'At the Black Altar the singing has a body. It is tall and veiled and has too many mouths, and every mouth is shaped round a name. When it sees you, one mouth after another stops and turns your way.'],
        ['', 'One voice in it is not singing. It is reading, flat and careful, down a list of sisters’ names, the way a list is read once a year on the day.'],
        ['The Choir', 'You have someone here. We know the name. We have sung it. Give us your voice as well, and they will never be let go of.'],
      ],
      after: [
        ['', 'It comes apart into single voices. They do not stop. They go on thinly, here and there, each by itself, and the dead in the Rift find that they can turn their heads.'],
        ['', 'In the side passage Sister Odile takes her fingers out of her ears.'],
        ['Sister Odile', 'That flat one was me. Every year, on the day. I never could hold a note.'],
      ], note: 'The Choir is broken into its voices. The dead in the Rift can turn away when they choose.' },
  ], { gold: 10000, xp: 1, items: [{ slot: 'amulet', rar: 4 }] }, 'The Rift is passable.'),

  main(4, 'a4', 'The Ashen Plane', 'a3', [
    { t: 'go', zone: 'ashenplane', poi: 'ashenplane.shore', say: 'Cross the Rift to the Ashen Plane.',
      scene: [
        ['', 'The Rift opens on a flat shore of ash under a sky like the inside of a flue. The burned are here. They have no faces. They are shapes of grey heat, like the air over a road in summer, and they sit in rows.'],
        ['', 'Somewhere out on the plane a man is shouting at a fire to behave itself.'],
      ], note: 'The burned wait on a shore of ash, in rows, without faces.' },
    { t: 'find', zone: 'ashenplane', poi: 'ashenplane.stacks', say: 'Find the Underforge’s dead among the rows.',
      scene: [
        ['', 'One row is three thousand long. You know the count before you have walked a tenth of it.'],
        ['', 'A shape third from the end of one row stands as you pass. It has no mouth, and yet you hear a man clear his throat.'],
        ['Ewan Coldiron', 'You were in the Bellows Room. We felt somebody read the plates. It’s like a hand on your shoulder. Who’s got the forge now?'],
        ['Dafydd', 'Ewan. It’s Dafydd. I’m sixty-one. You’d not know me.', 'hero:dafydd'],
        ['Ewan Coldiron', 'I know the voice. You sound like Da. Are you still on the shovel? You should’ve got off the shovel.', 'hero:dafydd'],
        ['Ewan Coldiron', 'Nothing of us walks up top. Burned is burned. So we get no faces down here, and no door either. We sit. Somebody reads a plate up there and one of us stands up for a minute. That’s our lot.'],
        ['Ewan Coldiron', 'Three hundred of us heard our names go into the pour. Not mine. I heard them go, though. Now when that bell rings up there, three hundred stand up without meaning to. They say it’s like being sent for.', 'westbell=recast'],
        ['Ewan Coldiron', 'One row of us went into the pour, they say. The top row. Somebody brought bronze from an abbey to make up the rest. Fewer than it might’ve been. I’d like to know who.', 'westbell=clapper'],
        ['Ewan Coldiron', 'The plates are still on the wall, then. All of them. Good. It’s not much, a plate. Nobody else down here has even that. The bell’s got a crack in its voice. We hear it. Sounds like one of us.', 'westbell=cracked'],
      ], note: 'Ewan Coldiron, night shift, spoke for the three thousand of the Underforge. Nothing of the burned walks in the world, and they have no door.' },
    { t: 'boss', zone: 'ashenplane', say: 'Put out the Pyre.',
      before: [
        ['', 'In the middle of the plane the fire that burned them is still burning. It has no fuel. In the heart of it a big man in a leather hood walks a gantry that is not there, pushing a tub, and tips it, and goes back for another.'],
        ['', 'At the edge, black from the waist up, a stoker leans on his shovel and watches him.'],
        ['The Stoker', 'You again. I said somebody ought to mind the fire. I didn’t mean me.'],
        ['The Stoker', 'That’s the Forgemaster in there. Walked into his own pot, backwards, and brought the heat down with him. Down here what’s to hand is them. A row a night, and they sit down again in the morning. Put it out if you can. I’ve kept a good many fires. I never wanted to see one die before this.'],
        ['The Forgemaster', 'Stand off the gantry. I don’t sort. Sorting’s where the delay comes in.'],
      ],
      after: [
        ['', 'The Pyre goes down into a bed of white ash and then into nothing. The man in the hood is the last of it to go out. He sets the tub down first.'],
        ['', 'For the first time the plane is cool. Along the rows the shapes of heat lose their shimmer and are only grey. Some of them begin to have faces.'],
        ['The Stoker', 'That’s a fire properly out. Look. No smoke. I’ll sit down, I think. Somebody else can mind the fire.'],
      ], note: 'The Pyre was the Forgemaster, who went into his own Crucible. It is out. The burned are beginning to have faces again.' },
  ], { gold: 11000, xp: 1, items: [{ slot: 'weapon', rar: 4 }] }, 'The Ashen Plane is cool.'),

  main(4, 'a5', 'The Still Water', 'a4', [
    { t: 'go', zone: 'stillwater', poi: 'stillwater.jetty', say: 'Go down from the ash to the Still Water.',
      scene: [
        ['', 'The ash ends at a jetty. Beyond it lies black water without a ripple, and standing in the water to the waist, in their thousands, are the drowned. Each of them holds a lantern just clear of the surface. None of the lanterns is lit.'],
        ['', 'At the end of the jetty stands a woman in an abbess’s habit, wet to the neck.'],
        ['The Abbess', 'You came. I did not know whether the living could.'],
        ['The Abbess', 'They heard the bell that last time. All of them, down here. They lifted their lanterns. It is the only time I have seen them move together. They are holding them up still, as you see. They think it will ring again.', 'abbeybell=rung'],
        ['The Abbess', 'You took the clapper out. It has been quiet since. I was angry. Then, in the quiet, I heard them. They talk, when nothing calls them. They have been telling each other their names. I have learned a great many. I had been ringing over the top of that for all those years.', 'abbeybell=silenced'],
        ['Clemency', 'Mother.', 'hero:clemency'],
        ['The Abbess', 'Clemency. You have got thin. Stand by me a while, when this is done. There are things I ought to have said at the gate.', 'hero:clemency'],
      ], note: 'The drowned stand in the Still Water with unlit lanterns. The Abbess is with them.' },
    { t: 'find', zone: 'stillwater', poi: 'stillwater.lanterns', say: 'Cross the Lantern Field.',
      scene: [
        ['', 'Among the lanterns there is an open circle of water, a stone’s throw across, and one man standing in the middle of it in red plate. The eleven villages of the fen stand all round him. Not one of them will stand next to him.'],
        ['Ser Aldous', 'You need not stop. Nobody does.'],
        ['Ser Aldous', 'I have counted them, standing here. I used to say about two thousand. I do not say about any more.'],
        ['Ser Aldous', 'I would do it again. I have had time to be sure. The dead of the south would have been in your Hollow in a week. I want that said, once, by somebody. And then I want to say that I am sorry, and I do not know how to say both, so I stand here.'],
        ['', 'A woman at the edge of the circle, holding a child’s lantern as well as her own, says without turning her head: we heard you.'],
      ], note: 'Ser Aldous Vane stands alone among the people he drowned. He would do it again, and he is sorry.' },
    { t: 'boss', zone: 'stillwater', say: 'Look into the Eye of the Water.',
      before: [
        ['', 'Where the water is deepest it shows a face, and the face is yours. It stands up out of the surface wearing what you would be wearing if you had stayed at home: house clothes, and no sword. It looks well. It looks rested.'],
        ['The Reflection', 'I lifted the latch. That night, when they knocked. I let them in, and we had a week before they stopped knowing me. I’d do it again for the week.', 'buried=spouse'],
        ['The Reflection', 'I stayed in the yard with him. I fed him. Every morning I tell him the roof’s held, and every morning he stands there and lets me. I never took the road.', 'buried=father'],
        ['The Reflection', 'I stayed by her stone. I say her name every morning. You’ve said it once. Which of us do you think she hears?', 'buried=daughter'],
        ['The Reflection', 'One of us stayed home. One of us went with her up the road. I’d like to know which of us was right, and there’s only one way I can find out.'],
      ],
      after: [
        ['', 'It goes back into the water without a splash. The surface moves, for the first time, in a ring that spreads to the shore. One lantern catches. Then the next one to it.'],
        ['The Abbess', 'Oh. Look. They did not need me for that at all.'],
      ], note: 'The Reflection is gone. The lanterns of the drowned are alight.' },
  ], { gold: 12000, xp: 1, items: [{ slot: 'ring', rar: 4 }] }, 'The lanterns are lit.'),

  main(4, 'a6', 'The Hollow Star', 'a5', [
    { t: 'go', zone: 'hollowstar', poi: 'hollowstar.shard', say: 'Follow the lanterns to where the sky is broken.',
      scene: [
        ['', 'Past the water the grey sky has a hole in it, and through the hole hangs a star with nothing in the middle. The ground under it is black glass. The oldest dead are here, the first to come down after the way was shut. They have waited longest, and it has worn them. You can see the star through some of them.'],
        ['', 'A line of them is walking, slowly, up a ramp of glass toward the star’s empty centre. Where each one reaches it there is a small light, and then nobody.'],
        ['', 'A woman with ink on her fingers sits at the foot of the ramp with a great brass instrument of rings. She moves one ring a notch for each of them.'],
        ['Ansa', 'Three hundred and twelve in the line today. It was seven a day when I began to count, and I thought seven was a scandal.'],
        ['Ansa', 'Ansa Verrin. I was astronomer at Asur. I died the week the door shut, which makes me, as near as I can establish, the first in the whole line. I ought to be mad by now. I count things, and it keeps me.'],
        ['Ansa', 'That isn’t the way on. Something lives in the star. It came, I think, when the dark behind his door had nowhere else to go. It tells them it’s the way on. Most of them know it’s lying. They go anyway. They’d rather end than stand another year.'],
        ['Ansa', 'Stand on the ramp and they’ll stop. They’re polite, the old dead; they won’t push past you. Then they’ll go back to the line and stand, for I don’t know how long, because I don’t know what you mean to do at the end of this road. Do you?'],
        [L, 'Stand on the ramp. We are nearly at his door. Let them see it open before they choose this.'],
      ], note: 'Under the Hollow Star the oldest of the dead are walking into a thing that unmakes them, because the only other choice is to go on waiting.' },
    { t: 'choice', say: 'Decide what to do about the line on the ramp.',
      choice: { id: 'star', title: 'The line on the ramp', sub: 'Three hundred and twelve of the oldest dead are walking toward an ending. It is the only way they have been offered.',
        options: [
          { id: 'stop', name: 'Stand on the ramp', desc: 'They go back to the line and wait for whatever you do at the end of the road.',
            scene: [
              ['', 'You stand on the ramp. The first of them stops a yard from you, an old man you can see the ground through. He looks at you for some time. Then he turns round, and the three hundred behind him turn round, and they walk back down.'],
              ['', 'As he passes Ansa he says: I hope they know what they’re about.'],
              ['Ansa', 'So do I. I’ve moved the ring back. Don’t make me a liar.'],
            ], note: 'I stood on the ramp. The oldest of the dead went back to wait on what I do.' },
          { id: 'letgo', name: 'Stand aside', desc: 'It is their ending to choose. They go into the star before you fight it.',
            scene: [
              ['', 'You stand aside. It takes most of an hour. They go up one by one, and each makes a small light, and Ansa moves her ring. A few of them nod to you as they pass. One woman stops and says: thank you for not telling me what is best.'],
              ['', 'Lisandra does not watch. She stands at the foot of the ramp with her back to it until the last light has gone.'],
              ['', 'When the ramp is empty Ansa sits with her hands in her lap.'],
              ['Ansa', 'Three hundred and twelve. I’ll write that they went of their own will, and were let.'],
            ], note: 'I stood aside. The oldest of the dead ended themselves in the star, by their own choice. Lisandra had asked me to stop them.' },
        ] } },
    { t: 'boss', zone: 'hollowstar', say: 'Kill what lives in the star.',
      before: [
        ['', 'It comes down out of the centre when the ramp is empty: a mouth with a body behind it, older than the kingdom, grown fat. It has never been alive, and so it has never had to wait for anything.'],
        ['', 'It has kept one thing from everyone it took. It asks it now, in an old man’s voice, and then in a girl’s, and then in a great many.'],
        ['The Elder Thing', 'Is this the way on?'],
      ],
      after: [
        ['', 'The star goes dark and is only a hole. Wind comes through it, the first you have felt on this side of the door. It is cold, and it smells of nothing at all.'],
        ['Ansa', 'There’s the draught I’ve been missing. It comes from behind his door. So there is a behind.'],
        ['Ansa', 'I’ll come as far as the gate with you. I’d like to see the end of the count.'],
      ], note: 'The thing in the star is dead. A wind blows through from behind the last door.' },
  ], { gold: 13000, xp: 1, points: 1, items: [{ slot: 'armor', rar: 4 }] }, 'The star is empty.'),

  main(4, 'a7', 'The Long Winter', 'a6', [
    { t: 'go', zone: 'longwinter', poi: 'longwinter.drift', say: 'Walk into the wind, across the Long Winter.',
      scene: [
        ['', 'The wind blows across a plain of snow that has never melted. Soldiers are here: every man and woman who died under arms since the way was shut, in a column a mile wide, standing easy. Frost has grown on them like fur.'],
        ['', 'A man in a warden’s cloak comes down the column to meet you. He walks like a man doing his rounds.'],
        ['The Warden', 'You relieved me. I have not forgotten it. I have relieved seven hundred and three since, on my own authority. I tell each one: your watch is done, stand easy. It is not true yet. It helps them stand.', 'warden=relieved'],
        ['The Warden', 'You told me nobody was coming. I have told every one of these the same. Some took it hard. But there is not a soldier here now waiting on orders that will not come. We wait because we choose to.', 'warden=truth'],
        ['Ragna', 'Warden. Shieldwall, with a draft of recruits. Are mine here?', 'hero:ragna'],
        ['The Warden', 'Sergeant. Third file from the left, the whole draft, dressed by the right. They would not fall out till you were seen to.', 'hero:ragna'],
        ['Leif', 'Sir. Private Palehelm. Is Corporal Dane with you? He had the gate tower.', 'hero:leif'],
        ['The Warden', 'Fourth file. He will know you. Go on over, Private. I can hold the column a minute. It is what I am for.', 'hero:leif'],
        ['', 'Lisandra speaks to Ansa and to the Warden, and not to you, until the Heart of Winter.', 'star=letgo'],
      ], note: 'The soldiers who died since the door was shut stand in column on the Long Winter. The Warden of the Border Fort has the keeping of them.' },
    { t: 'kill', kind: 'any', n: 8, zone: 'longwinter', say: 'Clear the frost things from the Stopped Column.',
      scene: [
        ['', 'The things that live in the cold have been taking soldiers from the edge of the column, the way wolves take from a flock. The Warden counts the files when you are done, twice, and finds no gap.'],
      ] },
    { t: 'boss', zone: 'longwinter', say: 'Break the Last Frost at the Heart of Winter.',
      before: [
        ['', 'At the Heart of Winter stands a hill of ice, and in the middle of it, upright, a man in a captain’s cloak with one hand raised, the way an officer halts a column.'],
        ['The Warden', 'Captain Stannard. Karn Hold relief. He was to march sixty to my fort at the thaw. He halted them to wait for it, and the cold came in round him while he waited, and kept on coming.'],
        ['The Warden', 'Past him is the king’s court. We were never let that far. Officers only, and then only with a ticket.'],
        ['Captain Stannard', 'Relief will stand fast. We march at the thaw.'],
      ],
      after: [
        ['', 'The ice goes to slush, and the slush to water, and the water runs off downhill toward a red gate. The captain stands in it to his ankles.'],
        ['Captain Stannard', 'That is the thaw. Relief will march.'],
        ['', 'He steps off down the slope toward the column at the regulation pace, alone, and does not look back to see who follows.'],
        ['The Warden', 'I will bring the column up behind you as far as the gate. Not to fight. We have done that.'],
      ], note: 'The Last Frost had a man in it: Captain Stannard of the Karn Hold relief, who halted for a thaw. It is broken. The Warden is bringing the soldiers up to the gate of the Red Court.' },
  ], { gold: 14000, xp: 1, items: [{ slot: 'helm', rar: 4 }] }, 'The Long Winter is crossed.'),

  main(4, 'a8', 'The Red Court', 'a7', [
    { t: 'go', zone: 'redcourt', poi: 'redcourt.hall', say: 'Go in at the gate of the Red Court.',
      scene: [
        ['', 'The Red Court is a palace built from the memory of one. Its halls are the halls of Carrowmere, a little too long. In the Hall of Petitions benches run the length of the room, and on the benches sit the dead of quality and the dead of no account, side by side, each holding a slip of red card with a number on it.'],
        ['', 'A man with a broken shoe looks at your empty hands.'],
        ['Petitioner', 'No ticket? You’ll want a ticket. The Chamberlain gives them out at the far door. Mine’s four thousand and nine. The board said seventeen when I sat down. It still says seventeen. I don’t mean to complain.'],
        ['Petitioner', 'I want to ask His Majesty if I may go. That’s all. I’m sure he has his reasons. I’d just like to be told them.'],
      ], note: 'In the Red Court the dead wait on benches with numbered tickets, to ask the king whether they may go.' },
    { t: 'find', zone: 'redcourt', poi: 'redcourt.cells', say: 'See what is kept in the Withdrawing Rooms.',
      scene: [
        ['', 'Behind the hall is a row of small rooms with the doors off. In each a petitioner is sitting who asked the question aloud, out of turn. Nobody has harmed them. Each has been given a chair, and a window that looks on a wall, and has been asked to consider.'],
        ['', 'One of them is a physician in a stained coat. His hands will not keep still.'],
        ['The Physician', 'I attended the prince. Eleven days. Long before the end I told His Majesty there was nothing more in my art, and that the kind thing, the only thing, was poppy and an open window. He thanked me. He was always courteous. Then he had me shown out, and sent for a hedge witch, and after her a priest, and when those were no use he took the stair himself.'],
        ['The Physician', 'I’ve had a long time to consider whether I was wrong. I wasn’t. The boy was dying. What I didn’t know then was that a king could decline to accept it.'],
        [L, 'You were not wrong, Master Orme. I was holding the basin.'],
      ], note: 'The prince’s physician told the king long before the end that nothing more could be done. The king thanked him and sent for others.' },
    { t: 'boss', zone: 'redcourt', say: 'Get past the Lord Chamberlain.',
      before: [
        ['', 'At the far door stands a tall dead courtier with a white staff and a book of numbers. He does not look up.'],
        ['The Lord Chamberlain', 'Ticket.'],
        ['The Lord Chamberlain', 'Nurse Maye. Your name is on no list, today’s or any other. His Majesty’s instruction about you was particular, and I have had it by heart since he gave it. She is to wait where I left her.'],
        [L, 'Meric. How many has he seen? In all this time. How many numbers have you called?'],
        ['The Lord Chamberlain', 'His Majesty is occupied with the door. It needs the whole of his attention. When he can spare a moment, the audiences will resume. Until then my office is to see that nobody is disappointed, and nobody can be disappointed who has not yet been heard.'],
        ['The Lord Chamberlain', 'Seventeen. I called seventeen, the first year. I will thank you not to say it in the hall.'],
      ],
      after: [
        ['', 'His book falls open on the floor. After the seventeenth entry every page is ruled, numbered and blank.'],
        ['', 'In the hall behind you a bench creaks. Someone has stood up without being called. Then the bench beside it.'],
      ], note: 'The Lord Chamberlain is down. The king heard seventeen petitions in the first year, and none since.' },
  ], { gold: 15000, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 4 }], open: ['lastdoor'] }, 'The way to the Last Door is clear.'),
];

// At the Seat (v2) the party may lay before the king what it carried here: [option id, what must hold, its name, its
// words, its lines]. With three or more heard (HEARD) he opens the door with his own hand. DISAGREED: where the
// player went against Lisandra on the road.
const CARRIED = 'item:petition,done:kb_ledger,play=stage,star=letgo,bill=present';
const HEARD = `3+:${CARRIED}&!raise=none`;
const DISAGREED = 'asur=keep,sporehold=spare,play=burn,westbell=cracked,star=letgo';
const RAISES = [
  ['petition', 'item:petition', 'The rebels’ petition', 'Its seal has never been broken. Let him be the one to break it.', [
    ['', 'You give him the rebels’ petition. The seal on it has never been broken. He breaks it, and reads it through twice.'],
    ['The King', 'This never reached me. I am not certain I would have read it if it had.'],
  ]],
  ['ledger', 'done:kb_ledger', 'Hadrien’s black book', 'Every house that would not swear, and the day its bread stopped.', [
    ['', 'You tell him what Hadrien kept in a black book: every house that would not swear, and the day its bread stopped.'],
    ['The King', 'Hadrien. I left him the cellar keys and told him I would be back by the feast. If his books balance, I know what he wrote in the other column to make them.'],
  ]],
  ['stage', 'play=stage', 'Ferrow’s fourth act', 'Carrowmere has seen the boy ask to go.', [
    ['', 'You describe the Playhouse to him: Ferrow on his knees to make the height, the window nailed shut, a full house that heard the boy ask to go.'],
    ['The King', 'I stood in Ferrow’s room and told him what the play would be. So now they know that I heard my son ask.'],
  ]],
  ['star', 'star=letgo', 'The ramp under the star', 'The oldest of the dead walked into a lie sooner than wait another year.', [
    ['', 'The oldest of the dead walked up the ramp under the Hollow Star into a thing they knew was lying, sooner than wait another year in his keeping. Ansa Verrin counted them. You give him her figure.'],
    ['The King', 'I said that no one who has died has been lost. I said it to you just now, in this room.'],
  ]],
  ['bill', 'bill=present', 'Ismene’s bill', 'Her eyes, the years it took her to light a candle, and every child since.', [
    ['Ismene', 'I came with a bill, Majesty. My eyes, and the years it took me to light a candle, and every child since who ought to have had it for nothing. I’ve seen your accounts. I know you kept none of it. I’m presenting it anyway.', 'hero:ismene'],
    ['', 'You give him the bill Ismene drew up: her eyes, and the years it took her to light a candle, and every child since who ought to have had it for nothing.', '!hero:ismene'],
    ['The King', 'Nobody has sent me a bill. They sent petitions, and then soldiers. I took it out of the ground. I did not think of it as taken from anyone.'],
  ]],
];
const also = (lines, c) => lines.map(([who, text, w]) => [who, text, w ? `${w}&${c}` : c]);

export const ACT5 = [
  main(5, 'v1', 'The Hall of Hands', 'a8', [
    { t: 'go', zone: 'lastdoor', poi: 'lastdoor.hall', say: 'Go on from the Red Court to the Last Door.',
      scene: [
        ['', 'Beyond the court a passage runs straight and without windows. The walls are covered in prints of hands, pressed into the plaster when it was wet: a big man’s, a woman’s, a scullion’s with the fingers splayed. Further in there are fewer. Near the end there are only a handful, and then one, and then none.'],
        [L, 'He let the household come this far. Meric’s. The cooks’. Mine is not here; he sent me back at the first door.'],
        [L, 'There is one print past all of them. Cathal’s.'],
      ], note: 'In the Hall of Hands the king’s household left their prints where each was turned back. Lisandra’s is not there: she was sent back at the door in the hill. Only his champion went on.' },
    { t: 'boss', zone: 'lastdoor', say: 'Face the Door’s Keeper.',
      before: [
        ['', 'A knight in red plate stands at the end of the passage before an iron gate. He has stood so long that his feet have worn two hollows in the stone. He lifts his visor when he hears her step. The face under it is a man’s in his prime, not yet grey, and it has not changed.'],
        ['The Door’s Keeper', 'Lis.'],
        [L, 'Cathal.'],
        ['The Door’s Keeper', 'You are grey. It suits you. I have thought about what you would look like. I never got it right.'],
        ['The Door’s Keeper', 'I cannot let you by. He gave me one order when the gate shut, and he looked me in the face to give it. No one comes through. Her least of all. She will wake him.'],
        [L, 'Wake him. Then the boy is asleep. He is not gone.'],
        ['The Door’s Keeper', 'He sleeps at the edge. He has never been told. The king goes in each day and sits with him an hour. It is the only hour he leaves the door. I have stood here all this while so that a child would not find out he had died. I could not think of a better use for a soldier. I have tried.'],
        [L, 'He asked for the window open, Cathal. He knew before any of us.'],
        ['The Door’s Keeper', 'I know he did. I was at the foot of the bed. Put your guard up, love. I am still better than you, and I am going to have to mean it.'],
      ],
      after: [
        ['', 'He sits down with his back against the gate. It is the first time his feet have left the hollows. She kneels and takes his helmet off for him, as she must have done after every tilt he ever rode.'],
        ['The Door’s Keeper', 'There. It is done. I am glad it was you.'],
        ['The Door’s Keeper', 'The gate opens to my hand. Help me up to it. And Lis. When you see the boy. Do not let his father do the talking.'],
        ['', 'He sets his palm to the iron, and it opens. He does not come through. He stays where he is, seated, watching her go.'],
      ], note: 'Cathal Maye, the king’s champion and Lisandra’s husband, kept the last gate all this while so that the prince would not learn he had died. He opened it for her.' },
  ], { gold: 18000, xp: 1, items: [{ slot: 'armor', rar: 4 }], open: ['seat'] }, 'The last gate is open.'),

  main(5, 'v2', 'The Seat', 'v1', [
    { t: 'go', zone: 'seat', poi: 'seat.chapel', say: 'Go through the gate. Find the boy first.',
      scene: [
        ['', 'Beyond the gate is one great room without a roof. At the far end is a door, taller than a church, of black wood. A chair has been set against it, and a man sits in the chair with his back to the door.'],
        ['', 'To one side, in an alcove with a rail, there is a child’s bed, with a nightlight that burns without oil. A boy of nine is asleep in it with one arm out of the covers.'],
        [L, 'He has grown his hair. No. It was like that. I had forgotten.'],
        ['', 'She does not touch him. She stands at the rail with both hands on it.'],
      ], note: 'The prince sleeps in an alcove beside the Last Door. He has never been told that he died.' },
    { t: 'go', zone: 'seat', poi: 'seat.hall', say: 'Go before the king.',
      scene: [
        ['', 'He does not rise. He cannot. He is a tall man, gone thin, in a plain red coat, and his shoulders are pressed to the wood behind him as a man holds a door against weather.'],
        ['The King', 'Nurse Maye. I told you to wait.'],
        [L, 'Velscour.'],
        ['', 'He turns his head at the name, slowly, as if it had been called to him from a long way off.'],
        [L, 'I waited, sire. Two hundred years. I thought that was fair measure.'],
        ['The King', 'It was. I do not reproach you. Sit, all of you, if you can find anything to sit on. I have not had visitors. Meric tells me the hall is full, but I cannot leave this.'],
        ['The King', 'You have come to tell me to open it. You have seen the cities, and the line, and you think I am a monster or a madman.'],
        ['The King', 'There is a spy-hole in this door, at the height of my eye. I carried my son up that stair because the priests told me there was a country on the far side, and I meant to see it before I gave him to it. Come here. Look for yourself. I will lean aside. Be quick. It pushes.'],
        ['', 'You put your eye to the hole. There is nothing. The dark has no far wall. There is no road in it and no light, and it leans against the wood like water against a lock gate.'],
        ['The King', 'That is what every priest in my kingdom was sending children into, with singing. I shut it. I have kept it shut with my own back, and with every scrap of power I could drink out of the ground to do it. Since that day no one who has died has been lost. Not one. They wait, yes. They are bored, and cold, and they do not like me. They are also still themselves. Tell me which of them you would spend.'],
        ['The King', 'Your own dead are in my keeping. You saw them at the stair. You spoke with them. Open this and you will not do that again.'],
        [L, 'He asked to go, sire. Before you ever looked. He was not afraid of it. He asked me whether you would be all right.'],
        ['The King', 'He was nine. He did not know what he was asking for. I do.'],
      ],
      // what the party has carried here, if it has: the player says what goes in front of him first, or nothing
      choice: { id: 'raise', when: `1+:${CARRIED}`, title: 'What do you put in front of him?', sub: 'He has heard every argument. He has not heard what you carried here. What you set down first, he takes up first.',
        options: [
          { id: 'all', name: 'Everything you carried', desc: 'Lay it all in front of him, in the order the road gave it to you.' },
          ...RAISES.map(([id, c, name, desc, lines]) => ({ id, when: `${c}&2+:${CARRIED}`, name: `${name} first`, desc, scene: lines })),
          { id: 'none', name: 'Nothing. Let the boy be the one.', desc: 'Lay nothing in front of him. If anything is to move him, let it be his son.',
            scene: [['', 'You keep what you carried. The king waits for it, and when it does not come something in his face lets go, as if he had braced for a blow.']],
            note: 'I laid nothing in front of the king. If anything moves him, let it be his son.' },
        ] },
      then: [
        ...RAISES.flatMap(([id, c, , , lines]) => also(lines, `${c}&!raise=${id}&!raise=none`)),
        ['', 'When he speaks again it is more slowly, as if he were reading the words back to himself and checking that they still hold.', HEARD],
        ['The King', 'I will not be moved off this door by argument. I have heard every argument. I made most of them to myself in the first year. If you mean to have it open, you will have to take me off it. I ask one thing. Do it quietly. He is asleep.'],
      ], banter: 'seat', note: 'The king showed me what he saw through the Last Door: a dark with no road in it. He shut the door so that nobody who died would be lost to that. He will not be argued off it.' },
    { t: 'boss', zone: 'seat', say: 'Take the king off the door.',
      before: [
        ['', 'He stands. The door moves a hand’s breadth behind him, and he sets his heel against it and draws on everything he has ever taken out of the ground.'],
        ['The King', 'Quietly, I said.'],
      ],
      after: [
        ['', 'He is on his knees with one hand still flat on the wood. The door has not opened. It holds, for the moment, by itself.'],
        ['', 'In the alcove the nightlight has gone out. The boy is sitting up.'],
        ['Corin', 'Nurse? It’s dark. You said there wouldn’t be dark.'],
        [L, 'I am here. I said a number of things. Some of them were to make you brave.'],
        ['Corin', 'Did I die? I think I did. I think it was a long time ago. Father kept saying I was only tired.'],
        ['The King', 'Corin. Lie down. You are not well.'],
        ['Corin', 'I’m not anything now, Father. It’s all right. It didn’t hurt.'],
        ['', 'The boy gets out of bed and walks across the stone in his nightshirt. He goes to the door. He is too short for the spy-hole. He puts his ear to the wood.'],
        ['Corin', 'It isn’t empty. Something’s going on in there. I can’t tell what. It’s like hearing a house from the garden.'],
        ['Corin', 'And somebody’s singing. One of them’s out of tune, and keeps coming in under the others.', 'westbell=cracked'],
        ['The King', 'There is nothing. I looked.'],
        ['Corin', 'You looked through a hole, Father. For about a minute. You were crying.'],
        ['', 'Nobody speaks. The king takes his hand from the door. He looks at you. He has kept this door since the day his son died, and he does not want to be the one to say.'],
        [L, 'It is yours to say, {name}. Not mine, and not his.'],
        // where the player went against her on the road: three times or more, one line for all of it; else the last
        [L, 'You have not taken my word since Asur. Not once. Do not take it now. Say what you see.', `5+:${DISAGREED}`],
        [L, 'You have gone against me more often than you have gone with me. Do not take my word now. Say what you see.', `3+:${DISAGREED}&!5+:${DISAGREED}`],
        [L, 'You let them go up the ramp. I would have kept them waiting for this.', `star=letgo&!3+:${DISAGREED}`],
        [L, 'You left the names on the Bellows wall. I would have spent them.', `westbell=cracked&!star=letgo&!3+:${DISAGREED}`],
        [L, 'You put Ferrow’s pages in the footlights. I wanted them played.', `play=burn&!westbell=cracked&!star=letgo&!3+:${DISAGREED}`],
        [L, 'You left the children in Sporehold. I said use the oil, and I have not changed my mind.', `sporehold=spare&!play=burn&!westbell=cracked&!star=letgo&!3+:${DISAGREED}`],
        [L, 'You carried the Magister’s book home when I said burn it.', `asur=keep&!sporehold=spare&!play=burn&!westbell=cracked&!star=letgo&!3+:${DISAGREED}`],
        [L, 'You did not take my word then. Do not take it now. Say what you see.', `1+:${DISAGREED}&!3+:${DISAGREED}`],
      ],
      choice: { id: 'door', clock: false, title: 'The Last Door', sub: 'The king saw nothing behind it. His son hears something. Nobody in the room knows. Everyone who has died since he shut it is waiting on what you say, and there is no hurry. Take as long as you need.',
        options: [
          { id: 'open', name: 'Open it', desc: 'The dead go through, all of them, into whatever is there. Nothing rises again. Nobody you buried will be waiting at the stair.',
            scene: [
              ['', 'Before any of you can reach the bar, the king gets up off his knees and puts his own hand to it.', HEARD],
              ['The King', 'Let me. It is my door.', HEARD],
              ['', 'It takes all of you to draw the bar. The door swings inward. The dark does not come out. It stays where it is, as a night stays outside an open door.'],
              ['Corin', 'I’ll go first. Then the others can see it’s all right.'],
              ['', 'He looks back once from the sill, at his father, who is on his feet now. Then he walks in, a white nightshirt getting smaller. It is a long time before you cannot see him. He does not stop, and he does not fall.'],
              ['The King', 'I cannot see him.'],
              [L, 'No, sire. You could not see him in the nursery either, half the time. He was there.'],
              ['', 'The king straightens his coat. He goes through the door after his son, quickly, like a man who has left a child alone too long.'],
              ['', 'Behind you, in the passage, there are footsteps. A great many. The first of the line has reached the gate.'],
            ], note: 'I opened the Last Door. The prince went through first, and his father after him. The dead are going through.' },
          { id: 'shut', name: 'Keep it shut', desc: 'The dead stay themselves, and stay waiting. Their bodies go on rising. The king keeps his door, and knows now that his son knows.',
            scene: [
              ['', 'You tell him to sit down. For a moment he does not understand. Then he is back in the chair, with his shoulders against the wood, and his eyes are closed.'],
              ['The King', 'Thank you. You saw it. You understand. I did not think anyone would.'],
              ['Corin', 'Then I’ll stay up, Father. Since I’m awake. I can sit with you, and you can tell me what you’ve been doing.'],
              ['', 'The boy drags his blanket across the floor and sits against the door beside the chair. The king puts a hand on his head. It is the first time since the stair that he has touched him awake.'],
              ['The King', 'Put the petition on the arm of the chair, where I can reach it. I will read it properly this time.', `${HEARD}&item:petition`],
              ['', 'He opens his eyes again, and asks you to tell him once more what you laid in front of him. This time he listens to the end with them open.', `${HEARD}&!item:petition`],
              [L, 'I will go back to the hill. Somebody will be along. They always are.'],
            ], note: 'I left the Last Door shut. The king sits against it still, and his son sits awake beside him.' },
          { id: 'keeper', name: 'Let Lisandra keep it', when: 'lis=forgiven|lis=terms', desc: 'She takes his chair and opens the door to any of the dead who ask. Those who would rather wait may wait. She does not come home.',
            scene: [
              [L, 'Neither. If you will hear me.'],
              [L, 'He shut it on all of them because one child might be going into nothing. I sent forty-three people down a road because I could not bear to say what was at the end of it. Neither of us ever asked anybody. So let there be someone here who asks.'],
              [L, 'I will sit in that chair. Whoever comes to this door and wants it open, I will open it for them, and shut it behind them. Whoever would rather wait, may. I am good at waiting. I have had the practice.'],
              ['The King', 'It will push, Nurse Maye. Every hour. You do not know what it is to hold it.'],
              [L, 'Then you may stay and show me, sire. There is room on the floor.'],
              ['Corin', 'May I go now, Nurse? I’ve been asking for a long time.'],
              ['', 'She opens the door the width of a child. He goes through sideways, as a boy goes through any door, and she shuts it after him and stands with her forehead against the wood.'],
              [L, 'Go home, {name}. You did not come here to stand with me.'],
              [L, 'You forgave me a lie once, on a night when you had every right not to. I have not forgotten it.', 'lis=forgiven'],
              [L, 'You held me to all of it, and I have told you all of it. I have never been able to say that to anyone.', 'lis=terms'],
              ['', 'She sits down in his chair and sets her back to the door. After a while the king lowers himself to the floor beside her, with his shoulder to the wood.', `!3+:${CARRIED}|raise=none`],
              ['', 'She sits down in his chair. For the first hour the king holds the door himself, standing, with his shoulder to the wood, so that she can sit a while before she starts. Then he lowers himself to the floor beside her.', HEARD],
            ], note: 'Lisandra took the king’s chair. She will open the Last Door for any of the dead who ask, and for no one who does not. The prince asked.' },
        ] } },
  ], { gold: 25000, xp: 1.5, points: 3, items: [{ slot: 'weapon', rar: 4 }, { slot: 'amulet', rar: 4 }], set: { ended: 1 } }, 'It is decided.'),

  main(5, 'v3', 'Forty-Four', 'v2', [
    { t: 'go', zone: 'hollow', poi: 'hollow.well', say: 'Go home to Herrington Hollow.',
      scene: [
        // the door opened
        ['', 'You come down out of the pines on a clear morning. The gate of the Hollow is standing open. Nobody is on the wall.', 'door=open'],
        ['', 'In the south pines nothing is standing that should not be. Along the road there are bodies lying at the verge with their hands folded, where they lay down when the door opened. The Hollow has been out since first light with carts. It will take all week. Nobody is complaining.', 'door=open&!westbell=cracked'],
        ['', 'In the south pines almost nothing is standing that should not be. Along the road there are bodies lying at the verge with their hands folded, where they lay down when the door opened. The Hollow has been out since first light with carts.', 'door=open&westbell=cracked'],
        ['', 'Out past the east gap a few of the dead are still on their feet, facing the Hollow, the way they faced it on the night of the peal. Jory says they lean a little when the west bell is rung, and that is all they do.', 'door=open&westbell=cracked'],
        ['', 'At the threshold of your own house there is nothing. You stand on it for a while anyway.', 'door=open'],
        // the door kept shut
        ['', 'You come down out of the pines at dusk. The gate of the Hollow is barred, and they make you speak before they open it. Jory Pell is on the wall with his rattle.', 'door=shut'],
        ['', 'A few of the dead are standing in the south pines. They are new. It is as it was. But the Bells in the cellar keep the tree line clear for a mile, and for the first time anyone can remember the Hollow knows why they rise, and where the rest of them is, and that they are not in pain.', 'door=shut'],
        ['', 'Somewhere beyond the hill, the one you buried is standing in a line, and is still entirely who they were. You could walk back and say good morning. People have started to.', 'door=shut'],
        // Lisandra keeps it
        ['', 'You come down out of the pines in the afternoon. The gate of the Hollow is open, with one man on it.', 'door=keeper'],
        ['', 'The dead in the south pines are fewer. Some have lain down. Some stand yet. Word has gone along the line beyond the hill that there is a woman at the door who will ask what you want and then do it, and the line has begun to move, slowly, with gaps in it where people have stopped to think.', 'door=keeper'],
        ['', 'The cave on the hill is empty. The cot is made. She left the kettle.', 'door=keeper'],
        // what the Hollow says
        ['Aggie', 'So. You came back. None of the others did. I kept the bed, and told myself I was a fool for it. It’s four copper, same as before.'],
        ['Aggie', 'Tam Pell was found by the east track, straight as a board, with his hands crossed. Jory buried him yesterday. Put the dog’s collar in with him. Said you’d know why.', 'door=open&tam=truth'],
        ['Aggie', 'Tam Pell was found by the east track with his hands crossed. Jory buried him yesterday. He’s easier than I’ve seen him.', 'door=open&tam=lie'],
        ['Aggie', 'A girl came in from Last Water with a waterskin for you. Full. Says the cistern’s sweet, and they’ve dug a channel.', 'cistern=lastwater'],
        ['Aggie', 'Idris Tal came through on the salt road. Says the well in the Glass Sea is anybody’s now, and somebody’s buried a woman beside it with a ring on her hand. She’s stayed buried.', 'cistern=sealed&door=open'],
        ['Aggie', 'The Karn folk sent down a cheese the size of a cartwheel. Highfold got its thaw before the Bell left, they say. A boy called Hesk carried it the whole way. What am I meant to do with a cheese that size?', 'highfold=wait'],
        ['Aggie', 'Nothing’s come down from Highfold. I hear they buried the old ones that winter, and had to do it twice.', 'highfold=now'],
        ['Aggie', 'One of those drain folk from Carrowmere came up the King’s Road with a letter. Living, and squinting at everything. It says the Sworn lay down in the square at noon. Dame Hollis was found in the nursery, by the window.', 'door=open&play=burn'],
        ['Aggie', 'There are living people on the King’s Road. They squint at the sky, the carter says, and duck when a cloud goes over. They’ve a woman called Rook at the head of them, asking whether anybody’s using the mill.', 'play=stage'],
        ['Aggie', 'Orrin’s got those notes of yours all over my best table. Says he can lay a body so it stays laid, door or no door, with a pint of brine and four words. He’s been wrong before. He wasn’t wrong about the brine.', 'asur=keep&!door=open'],
        ['Aggie', 'There’s a crowd of strangers camped in the south field who finish each other’s sentences. Say a fungus let them go when the door opened. One of the children keeps asking for her mother. Her mother’s standing right there, looking as if she’d been hit.', 'sporehold=spare&door=open'],
        // Lisandra, if she came home
        [L, 'I am coming apart, a little. Look. You can see the grain of the table through my hand. It does not hurt. I was only ever held together by the waiting.', 'door=open'],
        [L, 'I should like to go up the hill once more and through, while there is enough of me to walk. Cathal is sitting by a gate and I told him I would not be long. Will you come as far as the well?', 'door=open'],
        [L, 'I am going back up to the cave. The next one will be along in a year or two. I shall tell them all of it, from the pines on. If they still want to go, I will know they are the right one.', 'door=shut'],
        // the well
        ['', 'At the well in the square the forty-three marks are where they were, worn smooth at the top of the row and sharp at the bottom.'],
        ['', 'She takes the knife from her sleeve, the small one, and cuts one more. She does it slowly. It is deeper than the others.', 'door=open|door=shut'],
        [L, 'Forty-four. That is the one who came back.', 'door=open|door=shut'],
        ['', 'There is a small knife on the rim, laid where you would be sure to find it. You cut the mark yourself. It is not as neat as hers.', 'door=keeper'],
        ['', 'Forty-four marks on the rim.'],
      ], note: 'I came home to Herrington Hollow. There are forty-four marks on the rim of the well.' },
  ], { gold: 20000, xp: 1, points: 2, boon: true }, 'Forty-four marks on the rim.'),

  main(5, 'v4', 'The Long Dark', 'v3', [
    { t: 'talk', npc: 'aggie', zone: 'hollow', poi: 'hollow.inn', say: 'Aggie has something to show you in the cellar.',
      scene: [
        ['Aggie', 'Come down a minute. Bring a lamp. I want you to tell me I’m not seeing things.'],
        ['', 'In the cellar of the Last Toll the four Bells hang still. Under them, where the floor was sound flagstone a month ago, a stair goes down. The treads are worn in the middle. It has been used a great deal, and not lately.'],
        ['Aggie', 'That wasn’t there. I’ve had this house thirty years. Don’t tell me I don’t know my own cellar.'],
        ['Aggie', 'A couple of the dead came back up it last night. Very civil. They say it’s the same dark as behind his door, and the ones who went through are on a road in it, going down, and there are things on the road that were never alive and don’t care to be walked past. They asked if somebody could see to it.', 'door=open|door=keeper'],
        ['Aggie', 'Things come up it at night and try the cellar hatch. He holds his door, you say. Nobody’s holding this one. I’ve a barrel on the hatch. I don’t think a barrel’s the answer, do you?', 'door=shut'],
        ['Aggie', 'I’m not asking. You’ve done enough for ten. I’m only saying there’s a stair, and it goes a long way, and you’re the only one I know who’s come back from anywhere.'],
        ['', 'She leaves the lamp on the top step.'],
      ], note: 'A stair has opened under the Bells, in the cellar of the Last Toll. It goes down into the dark that lies behind the Last Door. Aggie did not ask me to go.' },
  ], { gold: 5000, xp: 0.5, open: ['longdark'], set: { longdark: 1 } }, 'There is a stair under the Last Toll, and no bottom to it that anyone has found.'),

  // ---- the Long Dark: what is met on the way down, a scene at a time, further apart the deeper it goes ----
  main(6, 'dk1', 'The First Flights', 'v4', [
    { t: 'kill', kind: 'any', n: 25, zone: 'longdark', say: 'Go down the stair under the Last Toll, and clear what stands on it.',
      scene: [
        ['', 'Feet on the stair above you, a great many, not hurrying. A light comes round the turn. It is the lamp Aggie left on the top step, and Hester Marrow is carrying it.', 'door=open|door=keeper'],
        ['Hester Marrow', 'Shift over, love. I went first last time and all. I’m getting used to it.', 'door=open|door=keeper'],
        ['', 'The forty-three go past you in file. Edmund Lark touches his cap. The last of them stops on the step above you and asks after Lisandra. You tell him what you can. He nods, and goes on after the light.', 'door=open|door=keeper'],
        ['', 'The lamp goes down ahead of you a turn at a time, until it is a spark, and then the stair is dark again.', 'door=open|door=keeper'],
        ['', 'A few flights down, the wall of the stair has split, and grey light comes through the crack. On the other side is a road you know, and the line standing on it, a long way off and very near.', 'door=shut'],
        ['', 'Hester Marrow sees your lamp through the crack. She says something to the woman behind her, and forty-three faces turn your way.', 'door=shut'],
        ['Hester Marrow', 'Still here. Tell her that. She’ll want to know we’ve not gone anywhere.', 'door=shut'],
        ['', 'She puts her hand flat on the stone on her side of the crack, and goes back to standing.', 'door=shut'],
      ], note: 'On the first flights of the stair I saw Hester Marrow and the forty-three.' },
  ], { gold: 20000, xp: 0.3 }, 'Hester Marrow has been seen on the stair.'),

  main(6, 'dk2', 'Where the Stair Becomes a Road', 'dk1', [
    { t: 'kill', kind: 'any', n: 200, zone: 'longdark', say: 'Go further down the Long Dark.',
      scene: [
        ['', 'The stair widens here into a road, and the column of the Long Winter comes down it four abreast, in step, with the frost going off them in the warmth. It takes most of an hour to pass. The Warden walks at its side, doing his rounds.', 'door=open|door=keeper'],
        ['The Warden', 'Column of the Long Winter, going down. All files present. Nobody fell out on the stair. I counted twice. I will count them again at the bottom, if there is a bottom.', 'door=open'],
        ['The Warden', 'Column of the Long Winter, going down. Short a few files. They have stopped up top to think it over, and she lets them. The rest present. I counted twice. I will count them again at the bottom, if there is a bottom.', 'door=keeper'],
        ['', 'In the fourth file a corporal lifts a hand to Leif, and Leif lifts his back.', 'hero:leif&door=open|hero:leif&door=keeper'],
        ['', 'He gives the word. The column steps off, and the sound of it goes on under your feet long after the last file has gone.', 'door=open|door=keeper'],
        ['', 'Somebody is coming down the stair behind you with a lantern and a rattle. It is Jory Pell, out of breath, with a loaf under his arm.', 'door=shut'],
        ['Jory', 'Aggie sent this. Said you’d forget to eat. I said you’d manage. She said take it anyway.', 'door=shut'],
        ['Jory', 'I went over the hill on Sunday. To the line. Tam’s there. He asked who was feeding the dog. I said I was. I am. I told him I was.', 'door=shut&tam=truth'],
        ['Jory', 'I went over the hill on Sunday, to the line. Tam’s there. He knew me straight off. He said you’d told me he didn’t know anybody, at the end. He said it was kind of you.', 'door=shut&tam=lie'],
        ['Jory', 'I’m not angry. I don’t think I’m angry.', 'door=shut&tam=lie'],
        ['', 'He gives you the loaf, and stands a while looking down the stair, and goes back up.', 'door=shut'],
      ], note: 'Further down, where the stair becomes a road, somebody came by who knew me.' },
  ], { gold: 20000, xp: 0.3 }, 'The stair is a road now.'),

  main(6, 'dkc', 'The Champion', 'dk2', [
    { t: 'kill', kind: 'any', n: 300, zone: 'longdark', say: 'Go further down the Long Dark.',
      scene: [
        ['', 'A man in red plate is coming down the road at a soldier’s pace, with his helmet under his arm. It is Cathal Maye.'],
        ['Cathal Maye', 'She asked me whether I wanted it open. In all this while, that is the first thing anyone has asked me. I said I would rather sit where I could see her. She said I might. I sat a year. Then I asked.'],
        ['Cathal Maye', 'So I am going on ahead. She will be a long time. The line is slower now. People stop at the door to think, and she lets them.'],
        ['Cathal Maye', 'I am to tell you the kettle in the cave is yours.'],
        ['', 'He nods to you, as one soldier to another, and goes on down.'],
      ], note: 'Cathal Maye passed me in the Long Dark. Lisandra opened the door for him when he asked.' },
  ], { gold: 20000, xp: 0.3 }, 'Cathal has gone on ahead.', { when: 'door=keeper' }),

  main(6, 'dk3', 'The King’s House', 'dk2', [
    { t: 'kill', kind: 'any', n: 450, zone: 'longdark', say: 'Go further down the Long Dark.',
      scene: [
        ['', 'On a landing a little old woman in a housekeeper’s cap is coming down as fast as her knees will let her, with a boy’s coat folded over her arm.', 'door=open|door=keeper'],
        ['Dame Hollis', 'Have you seen His Highness? He went on ahead without his coat. He always does. It is cold on a stair.', 'door=open|door=keeper'],
        ['', 'You tell her he went down a long way ahead, and did not stop, and did not fall.', 'door=open'],
        ['', 'You tell her he went through the door a long while ago, sideways, the way a boy goes through any door.', 'door=keeper'],
        ['Dame Hollis', 'Then I shall catch him up. Thank you. Mind the step. It is worn.', 'door=open|door=keeper'],
        ['', 'She goes on down with the coat, one hand on the wall.', 'door=open|door=keeper'],
        ['', 'On a landing, set into the wall of the stair, is the back of a door. It is very tall, of black wood, and you know it by the grain. You are on the side of it he has never seen.', 'door=shut'],
        ['', 'On the far side, faint through the wood, a boy is talking.', 'door=shut'],
        ['Corin', 'And then what did the hart do?', 'door=shut'],
        ['The King', 'It looked at me. It had every right. I had the spear back, and I put it down.', 'door=shut'],
        ['Corin', 'Why?', 'door=shut'],
        ['The King', 'You had a fever. I have told you this.', 'door=shut'],
        ['Corin', 'Tell it again.', 'door=shut'],
        ['', 'The stair goes on down past the door. You leave them to it.', 'door=shut'],
      ], note: 'Far down the stair I met the king’s household again.' },
  ], { gold: 20000, xp: 0.3 }, 'Something of the king’s house was on the stair.'),

  main(6, 'dk4', 'Far Down', 'dk3', [
    { t: 'kill', kind: 'any', n: 700, zone: 'longdark', say: 'Go further down the Long Dark.',
      scene: [
        ['', 'On a ledge above the road Ansa Verrin sits with her brass instrument set up beside her. She saw the end of the count at the gate, as she meant to. Now she is writing.', 'door=open'],
        ['Ansa', 'I had the whole count through the gate, and shut the book on the sill, and then I thought: but where are they all going? Nobody has ever counted that. So I came down. There is a bottom, I can hear it from here, and I want the figure.', 'door=open'],
        ['', 'On a ledge above the road Ansa Verrin sits with her brass instrument set up beside her and a book open on each knee.', 'door=keeper'],
        ['Ansa', 'Gone on, and gone back to think. I keep both. Every so often one of the second sort comes by after all, going down, and I move them from one book to the other.', 'door=keeper'],
        ['Ansa', 'The ones you turned back on the ramp came by a while ago. There’s no telling mornings down here. The old man asked me to tell you they knew what you were about, in the end.', 'star=stop&door=open|star=stop&door=keeper'],
        ['Ansa', 'I still have the three hundred and twelve in the margin. They’d have come by here. I keep looking up.', 'star=letgo&door=open|star=letgo&door=keeper'],
        ['', 'Far below, somebody is singing. It is an old slow tune, the sort sung walking behind a coffin, and it is coming up out of the dark, not going down into it.', 'door=shut'],
        ['', 'You go on down toward it.', 'door=shut'],
      ], note: 'Far down in the Long Dark, there is somebody below me.' },
  ], { gold: 25000, xp: 0.3 }, 'There is somebody further down.'),

  main(6, 'dk5', 'Further Than Anyone', 'dk4', [
    { t: 'kill', kind: 'any', n: 1000, zone: 'longdark', say: 'Go further down the Long Dark than anyone has.',
      scene: [
        ['', 'On the road below, among a great many going down, someone stops and turns, and lets the others go round.', 'door=open|door=keeper'],
        ['', 'It is your father, in the shirt you buried him in. He has a stone in his hand that he picked up on the stair for no reason, the way he always did. He says he wanted to see you once without a line behind him. Then he tells you to get back up, and he means it kindly.', 'buried=father&door=open|buried=father&door=keeper'],
        ['', 'It is the one you married. They knew your step again. You still cannot touch. They walk beside you down flight after flight without a word, which was always the best of it, and at the next turn they take it and you do not.', 'buried=spouse&door=open|buried=spouse&door=keeper'],
        ['', 'It is your daughter, and the old woman still has her by the hand. She tells you she is counting the steps, and that she is on a thousand and four, and that she will tell you the whole number when you come. You say her name again.', 'buried=daughter&door=open|buried=daughter&door=keeper'],
        ['', 'A wind comes up the stair from below. Under the Hollow Star the wind from behind his door smelled of nothing at all. This one smells of rain on a road.', 'door=shut'],
        ['', 'You stand in it a while before you go back up.', 'door=shut'],
      ], note: 'Further down the Long Dark than anyone has been, I found the bottom of the sound.' },
  ], { gold: 30000, xp: 0.5, points: 1 }, 'I have been further down than anyone.'),
];
