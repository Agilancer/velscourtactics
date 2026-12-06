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
        [L, 'What walks in your country is the body. This is the rest of them. Everyone who has died since he shut the way. They came down the stair and found the arch barred, and they were told to wait. They have been patient. It is the only thing they are allowed to be.'],
      ], banter: 'planes', note: 'Beyond the door the dead stand in a line, the persons whose bodies walk in the world. They were told to wait.' },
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
        ['', 'You tell him what you told Jory instead. He looks at you for a while. He says: I suppose that was kind. I would have liked him to know I was thinking of the dog.', 'tam=lie'],
        ['', 'Near the arch the line is older. Forty-three stand together, a little apart from the rest, and all of them are looking at Lisandra.'],
        ['Hester Marrow', 'There she is. I said she would come down herself one day. I did not think it would take her forty-three of us.'],
        [L, 'Hester.'],
        ['Hester Marrow', 'I got as far as the Dry Court. I want you to know that. I was on the stair to the cistern when they pulled me down. A potter from Thornby, with a hatchet. I thought I was the one in the saying for eleven days. I have never been so happy. I could spit.'],
        ['Edmund Hale', 'I had your letter in my coat when the Warden took me. I thought, she will be sorry to lose the letter.'],
        [L, 'I was sorry to lose you, Edmund. I cut the mark the same night. I cut all of them the same night.'],
        ['Hester Marrow', 'We know. We have talked about you a good deal down here. Half of us would do it again. The other half would like a word with you. But it will keep. Get that arch open first.'],
        [L, 'They are being gentle with me. I had it ready for them to be otherwise.', 'lis=forgiven'],
        [L, 'I told you I would keep nothing back. So: I did not expect them to speak to me. I do not know what to do with it.', 'lis=terms'],
      ], note: 'In the line beyond the door I found the one I buried. I found Tam Pell, and the forty-three Lisandra sent before me. Hester Marrow says half of them would do it again.' },
  ], { gold: 9000, xp: 0.6 }, 'I have seen who waits beyond the door.'),

  main(4, 'a2', 'The Doorward', 'a1', [
    { t: 'boss', zone: 'threshold', say: 'Open the Waiting Arch.',
      before: [
        ['', 'A lich stands in the Waiting Arch with a staff across it. It wears the remains of a porter’s livery. Whenever one of the line comes near, it says the same four words, and they go back.'],
        ['The Doorward', 'Not yet. In time.'],
        ['The Doorward', 'You are out of order. The living do not come before the dead. Go to the back.'],
        [L, 'It was the palace porter. It kept the visitors’ book. He gave it the arch because it had never once let anyone in early.'],
      ],
      after: [
        ['', 'The staff breaks. The arch stands open, and beyond it the grey goes on. The line does not move. They have waited so long that they look to you to learn if it is allowed.'],
        ['Hester Marrow', 'Well, go on, the lot of you. It is only more waiting further in. But it is further in.'],
        ['', 'The line begins to walk.'],
      ], note: 'The Waiting Arch is open. The dead have moved further in. It is still not the way out.' },
  ], { gold: 9000, xp: 1, items: [{ slot: 'helm', rar: 4 }] }, 'The Arch is open.'),

  main(4, 'a3', 'The Mourning Rift', 'a2', [
    { t: 'go', zone: 'mourningrift', poi: 'mourningrift.nave', say: 'Follow the sound of singing into the Mourning Rift.',
      scene: [
        ['', 'Past the arch the ground splits, and the road goes down into the split. The walls are hung with black cloth that nobody wove. From the bottom comes singing, many voices on one slow line, and each voice is singing a different name.'],
        [L, 'This is made out of the living. Every time somebody up there says a dead name at a graveside, or in bed at night, it comes down here and joins that. It holds them. You cannot walk away from someone who is calling you.'],
        ['', 'The dead in the Rift stand with their faces turned up. Each of them is listening for one voice.'],
      ], note: 'In the Mourning Rift the grief of the living is a sound, and it holds the dead where they stand.' },
    { t: 'find', zone: 'mourningrift', poi: 'mourningrift.cloister', say: 'Speak to the sister who is not singing.',
      scene: [
        ['', 'In a side passage an old dead nun sits with her back to the singing and her fingers in her ears.'],
        ['Sister Odile', 'Do not tell me it is beautiful. Everyone who comes through tells me it is beautiful.'],
        ['Sister Odile', 'Odile, of the Abbey in the fen. I kept the necrology. I wrote each sister’s name in the book the day she died, and we read them aloud each year on the day. I thought it was the kindest thing we did. Then I came down here and found forty years of sisters standing in a row because of it.'],
        ['Sister Odile', 'The thing at the altar is the whole of it together. It will not hurt the dead. It loves them. It will go for you, because you are alive and you have come to take them away from it.'],
        ['Clemency', 'Sister. Is my name in the book?', 'hero:clemency'],
        ['Sister Odile', 'Sister Clemency. It is. Somebody wrote you in as lost, when you left. I am glad to see they were wrong. I should cross it out, and I have no pen.', 'hero:clemency'],
      ], note: 'Sister Odile kept the Abbey’s book of the dead. She believes the reading of names is what holds her sisters here.' },
    { t: 'boss', zone: 'mourningrift', say: 'Go down to the Black Altar.',
      before: [
        ['', 'At the Black Altar the singing has a body. It is tall and veiled and has too many mouths, and every mouth is shaped round a name. When it sees you, one mouth after another stops and turns your way.'],
        ['The Choir', 'You have someone here. We know the name. We have sung it. Give us your voice as well, and they will never be let go of.'],
      ],
      after: [
        ['', 'It comes apart into single voices. They do not stop. They go on thinly, here and there, each by itself, and the dead in the Rift find that they can turn their heads.'],
        ['Sister Odile', 'There. Now it is only people missing people. That, we can bear.'],
      ], note: 'The Choir is broken into its voices. The dead in the Rift can turn away when they choose.' },
  ], { gold: 10000, xp: 1, items: [{ slot: 'amulet', rar: 4 }] }, 'The Rift is passable.'),

  main(4, 'a4', 'The Ashen Plane', 'a3', [
    { t: 'go', zone: 'ashenplane', poi: 'ashenplane.shore', say: 'Cross the Rift to the Ashen Plane.',
      scene: [
        ['', 'The Rift opens on a flat shore of ash under a sky like the inside of a flue. The burned are here. Nothing of them walks in the world, so nothing here has a face. They are shapes of grey heat, like the air over a road in summer, and they sit in rows.'],
        [L, 'The Company’s dead. And every village that learned to burn its own. They did right by the living. This is what it bought the dead: no body to walk, and no door to go through. They are the only ones who have nothing at all.'],
      ], note: 'The burned wait on a shore of ash. Nothing of them walks in the world, and they have no way on.' },
    { t: 'find', zone: 'ashenplane', poi: 'ashenplane.stacks', say: 'Find the Underforge’s dead among the rows.',
      scene: [
        ['', 'One row is three thousand long. You know the count before you have walked a tenth of it.'],
        ['', 'A shape near the end of row nine stands as you pass. It has no mouth, and yet you hear a man clear his throat.'],
        ['Ewan Coldiron', 'You were in the Bellows Room. We felt somebody read the plates. It is like a hand on the shoulder. Who has the forge now?'],
        ['Dafydd', 'Ewan. It is Dafydd. I am sixty-one. You would not know me.', 'hero:dafydd'],
        ['Ewan Coldiron', 'I know the voice. You sound like Da. Are you still on the shovel? You should have got off the shovel.', 'hero:dafydd'],
        ['Ewan Coldiron', 'Three hundred of us heard our names go into the pour. I was one. It was not pain. It was like being said aloud. When that bell rings up there, three hundred of us stand up without meaning to.', 'westbell=recast'],
        ['Ewan Coldiron', 'The others ask me what it is like. I tell them it is like being sent for.', 'westbell=recast'],
        ['Ewan Coldiron', 'The plates are still on the wall, then. All of them. Good. It is not much, a plate. But nobody else here has even that. The bell has a crack in its voice. We hear it. We like it better. It sounds like one of us.', 'westbell=cracked'],
      ], note: 'Ewan Coldiron, night shift, spoke for the three thousand of the Underforge.' },
    { t: 'boss', zone: 'ashenplane', say: 'Put out the Pyre.',
      before: [
        ['', 'In the middle of the plane the fire that burned them is still burning. It has no fuel. A man in a scorched leather apron walks round it with a rake, and rakes nothing toward it.'],
        ['The Stoker', 'You again. I said somebody should mind the fire. I did not mean me. And here I am.'],
        ['The Stoker', 'It wants feeding. It has only them to eat. So it burns them over, a row a night, and they sit down again in the morning. Put it out if you can. I have kept a good many fires. I never once wanted to see one die before this.'],
      ],
      after: [
        ['', 'The Pyre goes down into a bed of white ash and then into nothing. For the first time the plane is cool. Along the rows the shapes of heat lose their shimmer and are only grey. Some of them begin to have faces.'],
        ['The Stoker', 'That is a fire properly out. Look. No smoke. I shall sit down, I think. I have not sat down since the train was due.'],
      ], note: 'The Pyre is out. The burned are beginning to have faces again.' },
  ], { gold: 11000, xp: 1, items: [{ slot: 'weapon', rar: 4 }] }, 'The Ashen Plane is cool.'),

  main(4, 'a5', 'The Still Water', 'a4', [
    { t: 'go', zone: 'stillwater', poi: 'stillwater.jetty', say: 'Go down from the ash to the Still Water.',
      scene: [
        ['', 'The ash ends at a jetty. Beyond it lies black water without a ripple, and standing in the water to the waist, in their thousands, are the drowned. Each of them holds a lantern just clear of the surface. None of the lanterns is lit.'],
        ['', 'At the end of the jetty stands a woman in an abbess’s habit, wet to the neck.'],
        ['The Abbess', 'You came. I did not know whether the living could.'],
        ['The Abbess', 'They heard the bell that last time. All of them, down here. They lifted their lanterns. It is the only time I have seen them move together. They are holding them up still, as you see. They think it will ring again.', 'abbeybell=rung'],
        ['The Abbess', 'You took the clapper out. It has been quiet since. I was angry. Then, in the quiet, I heard them. They talk, when nothing calls them. They have been telling each other their names. I have learned four hundred. I had been ringing over the top of that for all those years.', 'abbeybell=silenced'],
        ['Clemency', 'Mother.', 'hero:clemency'],
        ['The Abbess', 'Clemency. You have got thin. You did right to leave. I ought to have told you so at the gate, and I shut it on you instead.', 'hero:clemency'],
      ], note: 'The drowned stand in the Still Water with unlit lanterns. The Abbess is with them.' },
    { t: 'find', zone: 'stillwater', poi: 'stillwater.lanterns', say: 'Cross the Lantern Field.',
      scene: [
        ['', 'Among the lanterns there is an open circle of water, thirty yards across, and one man standing in the middle of it in red plate. The eleven villages of the fen stand all round him. Not one of them will stand next to him.'],
        ['Ser Aldous', 'You need not stop. Nobody does.'],
        ['Ser Aldous', 'I have counted them. Two thousand and six. I had always said about two thousand. It is strange what a difference the six make, when you can see them.'],
        ['Ser Aldous', 'I would do it again. I have had time to be sure. The dead of the south would have been in your Hollow in a week. I want that said, once, by somebody. And then I want to say that I am sorry, and I do not know how to say both, so I stand here.'],
        ['', 'A woman at the edge of the circle, holding a child’s lantern as well as her own, says without turning her head: we heard you.'],
      ], note: 'Ser Aldous Vane stands alone among the two thousand and six he drowned. He would do it again, and he is sorry.' },
    { t: 'boss', zone: 'stillwater', say: 'Look into the Eye of the Water.',
      before: [
        ['', 'Where the water is deepest it shows a face, and the face is yours. It stands up out of the surface wearing what you would be wearing if you had stayed at home: house clothes, and no sword. It looks well. It looks rested.'],
        ['The Reflection', 'One of us shut the door and sat down. One of us went with her up the road. I should like to know which of us was right. There is only one way I can find out.'],
      ],
      after: [
        ['', 'It goes back into the water without a splash. The surface moves, for the first time, in a ring that spreads to the shore. One lantern catches. Then the next one to it.'],
        ['The Abbess', 'Oh. Look. They did not need me for that at all.'],
      ], note: 'The Reflection is gone. The lanterns of the drowned are alight.' },
  ], { gold: 12000, xp: 1, items: [{ slot: 'ring', rar: 4 }] }, 'The lanterns are lit.'),

  main(4, 'a6', 'The Hollow Star', 'a5', [
    { t: 'go', zone: 'hollowstar', poi: 'hollowstar.shard', say: 'Follow the lanterns to where the sky is broken.',
      scene: [
        ['', 'Past the water the grey sky has a hole in it, and through the hole hangs a star with nothing in the middle. The ground under it is black glass. The oldest dead are here, the first to come down after the way was shut. They have waited two hundred years, and it has worn them. You can see the star through some of them.'],
        ['', 'A line of them is walking, slowly, up a ramp of glass toward the star’s empty centre. Where each one reaches it there is a small light, and then nobody.'],
        ['', 'A woman with ink on her fingers sits at the foot of the ramp with a great brass instrument of rings. She moves one ring a notch for each of them.'],
        ['Ansa', 'Three hundred and twelve in the line today. It was forty a day when I began to count.'],
        ['Ansa', 'Ansa Verrin. I was astronomer to the house of the ringers. I died the week the door shut, so I am the first in the whole line. I ought to be mad. I count things, and it keeps me.'],
        ['Ansa', 'That is not the way on. Something lives in the star. It came when the dark behind the door had nowhere to drain. It tells them it is the way on. They know that it is lying, most of them. They go anyway. They would rather end than stand another year.'],
        ['Ansa', 'Stand on the ramp and they will stop. They are polite, the old dead. They will not push past you. Then they will go back to the line, and they will stand, and I do not know for how long, because I do not know what you mean to do at the end of this road. Do you?'],
      ], note: 'Under the Hollow Star the oldest of the dead are walking into a thing that unmakes them, because the only other choice is to go on waiting.' },
    { t: 'choice', say: 'Decide what to do about the line on the ramp.',
      choice: { id: 'star', title: 'The line on the ramp', sub: 'Three hundred and twelve of the oldest dead are walking toward an ending. It is not the way on. It is the only one they have been offered.',
        options: [
          { id: 'stop', name: 'Stand on the ramp', desc: 'They go back to the line and wait for whatever you do at the end of the road.',
            scene: [
              ['', 'You stand on the ramp. The first of them stops a yard from you, an old man you can see the ground through. He looks at you for some time. Then he turns round, and the three hundred behind him turn round, and they walk back down.'],
              ['', 'As he passes Ansa he says: I hope they know what they are about.'],
              ['Ansa', 'So do I. I have moved the ring back. Do not make me a liar.'],
              [L, 'I would have done the same. I have told a great many people to wait.'],
            ], note: 'I stood on the ramp. Three hundred and twelve of the oldest dead went back to wait on what I do.' },
          { id: 'letgo', name: 'Stand aside', desc: 'It is their ending to choose. Three hundred and twelve go into the star before you fight it.',
            scene: [
              ['', 'You stand aside. It takes most of an hour. They go up one by one, and each makes a small light, and Ansa moves her ring. A few of them nod to you as they pass. One woman stops and says: thank you for not telling me what is best.'],
              ['', 'When the ramp is empty Ansa sits with her hands in her lap.'],
              ['Ansa', 'Three hundred and twelve. I shall write that they went of their own will, and were let.'],
              [L, 'He would call that murder. I have been calling it the opposite for two hundred years, and I could not watch.'],
            ], note: 'I stood aside. Three hundred and twelve of the oldest dead ended themselves in the star, by their own choice.' },
        ] } },
    { t: 'boss', zone: 'hollowstar', say: 'Kill what lives in the star.',
      before: [
        ['', 'It comes down out of the centre when the ramp is empty: a mouth with a body behind it, older than the kingdom, grown fat. It has never been alive, and so it has never had to wait for anything.'],
      ],
      after: [
        ['', 'The star goes dark and is only a hole. Wind comes through it, the first you have felt on this side of the door. It is cold, and it smells of nothing at all.'],
        ['Ansa', 'There is the draught I have been missing. It comes from behind his door. So there is a behind.'],
        ['Ansa', 'I shall come as far as the gate with you. I should like to see the end of the count.'],
      ], note: 'The thing in the star is dead. A wind blows through from behind the last door.' },
  ], { gold: 13000, xp: 1, points: 1, items: [{ slot: 'armor', rar: 4 }] }, 'The star is empty.'),

  main(4, 'a7', 'The Long Winter', 'a6', [
    { t: 'go', zone: 'longwinter', poi: 'longwinter.drift', say: 'Walk into the wind, across the Long Winter.',
      scene: [
        ['', 'The wind blows across a plain of snow that has never melted. Soldiers are here: every man and woman who died under arms since the way was shut, in a column a mile wide, standing easy. Frost has grown on them like fur.'],
        ['', 'A man in a warden’s cloak comes down the column to meet you. He walks like a man doing his rounds.'],
        ['The Warden', 'You relieved me. I have not forgotten it. I have relieved eleven hundred since, on my own authority. I tell each of them: your watch is done, stand easy. It is not true yet. It helps them stand.', 'warden=relieved'],
        ['The Warden', 'You told me nobody was coming. I have told every one of these the same. Some took it hard. But there is not a soldier here now who is waiting for orders that will not arrive. We wait because we choose to. That is not the same thing.', 'warden=truth'],
        ['Ragna', 'Warden. Shieldwall, with forty. Are mine here?', 'hero:ragna'],
        ['The Warden', 'Sergeant. Third file from the left, all forty, dressed by the right. They would not fall out until you were seen to.', 'hero:ragna'],
        ['Leif', 'Sir. Private Palehelm. Is Corporal Dane with you? He had the gate tower.', 'hero:leif'],
        ['The Warden', 'Fourth file. He will know you. Go on over, Private. I can hold the column a minute. It is all I am good at.', 'hero:leif'],
      ], note: 'The soldiers who died since the door was shut stand in column on the Long Winter. The Warden of the Border Fort has the keeping of them.' },
    { t: 'kill', kind: 'any', n: 8, zone: 'longwinter', say: 'Clear the frost things from the Frozen Column.',
      scene: [
        ['', 'The things that live in the cold have been taking soldiers from the edge of the column, the way wolves take from a flock. The Warden counts the files when you are done, twice, and finds no gap.'],
      ] },
    { t: 'boss', zone: 'longwinter', say: 'Break the Last Frost at the Heart of Winter.',
      before: [
        ['', 'At the Heart of Winter stands a hill of ice with a shape inside it. It is what the cold becomes when it has been left two hundred years with nothing to do except keep.'],
        ['The Warden', 'Past that is his court. We were never let that far. Officers only, and then only with a ticket.'],
      ],
      after: [
        ['', 'The ice goes to slush, and the slush to water, and the water runs off downhill toward a red gate.'],
        ['The Warden', 'I will bring the column up behind you as far as the gate. Not to fight. We have done that. To be counted, when the counting is done.'],
      ], note: 'The Last Frost is broken. The Warden is bringing the soldiers up to the gate of the Red Court.' },
  ], { gold: 14000, xp: 1, items: [{ slot: 'helm', rar: 4 }] }, 'The Long Winter is crossed.'),

  main(4, 'a8', 'The Red Court', 'a7', [
    { t: 'go', zone: 'redcourt', poi: 'redcourt.hall', say: 'Go in at the gate of the Red Court.',
      scene: [
        ['', 'The Red Court is a palace built from the memory of one. Its halls are the halls of Carrowmere, a little too long. In the Hall of Petitions benches run the length of the room, and on the benches sit the dead of quality and the dead of no account, side by side, each holding a slip of red card with a number on it.'],
        ['', 'A man with a broken shoe looks at your empty hands.'],
        ['Petitioner', 'No ticket? You will want a ticket. The Chamberlain gives them out at the far door. Mine is four thousand and nine. They were calling two hundred and something when I sat down. That was in my grandfather’s time. I do not mean to complain.'],
        ['Petitioner', 'I want to ask His Majesty if I may go. That is all. I am sure he has his reasons. I should just like to be told them.'],
      ], note: 'In the Red Court the dead wait on benches with numbered tickets, to ask the king whether they may go.' },
    { t: 'find', zone: 'redcourt', poi: 'redcourt.cells', say: 'See what is kept in the Withdrawing Rooms.',
      scene: [
        ['', 'Behind the hall is a row of small rooms with the doors off. In each a petitioner is sitting who asked the question aloud, out of turn. Nobody has harmed them. Each has been given a chair, and a window that looks on a wall, and has been asked to consider.'],
        ['', 'One of them is a physician in a stained coat. His hands will not keep still.'],
        ['The Physician', 'I attended the prince. Eleven days. I told His Majesty on the ninth that there was nothing more in my art, and that the kind thing was poppy and an open window. He thanked me. He was always courteous. Then he had me shown out, and sent for a hedge witch, and after her a priest, and when those were no use he took the stair himself.'],
        ['The Physician', 'I have been considering for two hundred years whether I was wrong. I was not wrong. The boy was dying. I did not know then that a king could decline to accept it.'],
        [L, 'You were not wrong, Master Orme. I was holding the basin.'],
      ], note: 'The prince’s physician told the king on the ninth day that nothing more could be done. The king thanked him and sent for others.' },
    { t: 'boss', zone: 'redcourt', say: 'Get past the Lord Chamberlain.',
      before: [
        ['', 'At the far door stands a tall dead courtier with a white staff and a book of numbers. He does not look up.'],
        ['The Lord Chamberlain', 'Ticket.'],
        ['The Lord Chamberlain', 'Nurse Maye. You are not on today’s list. You are on no list. His Majesty’s instruction about you was particular, and I have had it by heart since he gave it. She is to wait where I left her.'],
        [L, 'Meric. How many has he seen? In all this time. How many numbers have you called?'],
        ['The Lord Chamberlain', 'His Majesty is occupied with the door. It needs the whole of his attention. When he can spare a moment, the audiences will resume. Until then my office is to see that nobody is disappointed, and nobody can be disappointed who has not yet been heard.'],
        ['The Lord Chamberlain', 'Two hundred and six. I called two hundred and six, the first year. I will thank you not to say it in the hall.'],
      ],
      after: [
        ['', 'His book falls open on the floor. After the two hundred and sixth entry every page is ruled, numbered and blank.'],
        ['', 'In the hall behind you a bench creaks. Someone has stood up without being called. Then the bench beside it.'],
      ], note: 'The Lord Chamberlain is down. The king has heard no petition in two hundred years.' },
  ], { gold: 15000, xp: 1, points: 1, items: [{ slot: 'weapon', rar: 4 }], open: ['lastdoor'] }, 'The way to the Last Door is clear.'),
];

export const ACT5 = [
  main(5, 'v1', 'The Hall of Hands', 'a8', [
    { t: 'go', zone: 'lastdoor', poi: 'lastdoor.hall', say: 'Go on from the Red Court to the Last Door.',
      scene: [
        ['', 'Beyond the court a passage runs straight and without windows. The walls are covered in prints of hands, pressed into the plaster when it was wet. They begin at the height of a man. Further in they are lower. Near the end they are at the height of a child, and then there are no more.'],
        [L, 'He let the household come this far with him. Each of us put a hand to the wall as we were sent back. That one is mine. I had smaller hands than I remembered.'],
        [L, 'There is one print past mine. That is Cathal’s. He was not sent back.'],
      ], note: 'In the Hall of Hands the king’s household left their prints where each was turned back. Only his champion went on.' },
    { t: 'boss', zone: 'lastdoor', say: 'Face the Door’s Keeper.',
      before: [
        ['', 'A knight in red plate stands at the end of the passage before an iron gate. He has stood so long that his feet have worn two hollows in the stone. He lifts his visor when he hears her step. The face under it is forty years old and has not changed.'],
        ['The Door’s Keeper', 'Lis.'],
        [L, 'Cathal.'],
        ['The Door’s Keeper', 'You are grey. It suits you. I have thought about what you would look like. I never got it right.'],
        ['The Door’s Keeper', 'I cannot let you by. He gave me one order when the gate shut, and he looked me in the face to give it. No one comes through. Her least of all. She will wake him.'],
        [L, 'Wake him. Then the boy is asleep. He is not gone.'],
        ['The Door’s Keeper', 'He sleeps at the edge. He has never been told. The king goes in each day and sits with him an hour. It is the only hour he leaves the door. I have stood here two hundred years so that a child would not find out he had died. I could not think of a better use for a soldier. I have tried.'],
        [L, 'He asked for the window open, Cathal. He knew before any of us.'],
        ['The Door’s Keeper', 'I know he did. I was at the foot of the bed. Put your guard up, love. I am still better than you, and I am going to have to mean it.'],
      ],
      after: [
        ['', 'He sits down with his back against the gate. It is the first time his feet have left the hollows. She kneels and takes his helmet off for him, as she must have done a thousand times at a tilt yard.'],
        ['The Door’s Keeper', 'There. It is done. I am glad it was you.'],
        ['The Door’s Keeper', 'The gate opens to my hand. Help me up to it. And Lis. When you see the boy. Do not let his father do the talking.'],
        ['', 'He sets his palm to the iron, and it opens. He does not come through. He stays where he is, seated, watching her go.'],
      ], note: 'Cathal Maye, the king’s champion and Lisandra’s husband, kept the last gate for two hundred years so that the prince would not learn he had died. He opened it for her.' },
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
        [L, 'I did, sire. Two hundred years. I thought that was fair measure.'],
        ['The King', 'It was. I do not reproach you. Sit, all of you, if you can find anything to sit on. I have not had visitors. Meric tells me the hall is full, but I cannot leave this.'],
        ['The King', 'You have come to tell me to open it. You have seen the cities, and the line, and you think I am a monster or a madman. I am neither. I am a man who looked.'],
        ['The King', 'There is a spy-hole in this door, at the height of my eye. I carried my son up that stair because the priests told me there was a country on the far side, and I meant to see it before I gave him to it. Come here. Look for yourself. I will lean aside. Be quick. It pushes.'],
        ['', 'You put your eye to the hole. There is nothing. It is not a dark room. It is a dark with no far wall, and there is no road in it, and no light, and it leans against the wood like water against a lock gate.'],
        ['The King', 'That is what every priest in my kingdom was sending children into, with singing. I shut it. I have kept it shut with my own back, and with every scrap of power I could drink out of the ground to do it. Since that day no one who has died has been lost. Not one. They wait, yes. They are bored, and cold, and they do not like me. They are also still themselves. Tell me which of them you would spend.'],
        ['The King', 'Your own dead are in my keeping. You saw them at the stair. You spoke with them. Open this and you will not do that again.'],
        [L, 'He asked to go, sire. Before you ever looked. He was not afraid of it. He asked me whether you would be all right.'],
        ['The King', 'He was nine. He did not know what he was asking for. I do. That is what a father is for.'],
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
        ['Corin', 'Nurse? It is dark. You said there would not be dark.'],
        [L, 'I am here. I said a number of things. Some of them were to make you brave.'],
        ['Corin', 'Did I die? I think I did. I think it was a long time ago. Father kept saying I was only tired.'],
        ['The King', 'Corin. Lie down. You are not well.'],
        ['Corin', 'I am not anything, Father. It is all right. I did not mind it. I minded you being so frightened.'],
        ['', 'The boy gets out of bed and walks across the stone in his nightshirt. He goes to the door. He is too short for the spy-hole. He puts his ear to the wood.'],
        ['Corin', 'It is not empty. Something is going on in there. I cannot tell what. It is like hearing a house from the garden.'],
        ['The King', 'There is nothing. I looked.'],
        ['Corin', 'You looked through a hole, Father. For about a minute. You were crying.'],
        ['', 'Nobody speaks. The king takes his hand from the door. He looks at you. He has kept this door for two hundred years, and he does not want to be the one to say.'],
      ],
      choice: { id: 'door', title: 'The Last Door', sub: 'The king saw nothing behind it. His son hears something. Nobody in the room knows. Everyone who has died in two hundred years is waiting on what you say, and there is no hurry. Take as long as you need.',
        options: [
          { id: 'open', name: 'Open it', desc: 'The dead go through, all of them, into whatever is there. Nothing rises again. Nobody you buried will be waiting at the stair.',
            scene: [
              ['', 'It takes all of you to draw the bar. The door swings inward. The dark does not come out. It stays where it is, as a night stays outside an open door.'],
              ['Corin', 'I will go first. Then the others can see it is all right.'],
              ['', 'He looks back once from the sill, at his father. Then he walks in, a white nightshirt getting smaller. It is a long time before you cannot see him. He does not stop, and he does not fall.'],
              ['The King', 'I cannot see him.'],
              [L, 'No, sire. You could not see him in the nursery either, half the time. He was there.'],
              ['', 'The king gets to his feet. He straightens his coat. He goes through the door after his son, quickly, like a man who has left a child alone too long.'],
              ['', 'Behind you, in the passage, there are footsteps. A great many. The first of the line has reached the gate.'],
            ], note: 'I opened the Last Door. The prince went through first, and his father after him. The dead are going through.' },
          { id: 'shut', name: 'Keep it shut', desc: 'The dead stay themselves, and stay waiting. Their bodies go on rising. The king keeps his door, and knows now that his son knows.',
            scene: [
              ['', 'You tell him to sit down. For a moment he does not understand. Then he is back in the chair, with his shoulders against the wood, and his eyes are closed.'],
              ['The King', 'Thank you. You saw it. You understand. I did not think anyone would.'],
              ['Corin', 'Then I will stay up, Father. Since I am awake. I can sit with you. You can tell me what you have been doing.'],
              ['', 'The boy drags his blanket across the floor and sits against the door beside the chair. The king puts a hand on his head. It is the first time in two hundred years that he has touched him awake.'],
              [L, 'I will go back to the hill. Somebody will be along. They always are.'],
              [L, 'I shall tell the next one the truth. I do not think many will come for it. Perhaps that is as it should be.'],
            ], note: 'I left the Last Door shut. The king sits against it still, and his son sits awake beside him.' },
          { id: 'keeper', name: 'Let Lisandra keep it', when: 'lis=forgiven', desc: 'She takes his chair and opens the door to any of the dead who ask. Those who would rather wait may wait. She does not come home.',
            scene: [
              [L, 'Neither. If you will hear me.'],
              [L, 'He shut it on all of them because one child might be going into nothing. I sent forty-three people down a road because I could not bear to say what was at the end of it. Neither of us ever asked anybody. So let there be someone here who asks.'],
              [L, 'I will sit in that chair. Whoever comes to this door and wants it open, I will open it for them, and shut it behind them. Whoever would rather wait, may. I am good at waiting. I have had the practice.'],
              ['The King', 'It will push, Nurse Maye. Every hour. You do not know what it is to hold it.'],
              [L, 'Then you may stay and show me, sire. There is room on the floor.'],
              ['Corin', 'May I go now, Nurse? I have been asking for a long time.'],
              ['', 'She opens the door the width of a child. He goes through sideways, as a boy goes through any door, and she shuts it after him and stands with her forehead against the wood.'],
              [L, 'Go home, {name}. You did not come here to stand with me. You forgave me a lie once, on a night when you had every right not to. I have not forgotten it. It is why I can do this.'],
            ], note: 'Lisandra took the king’s chair. She will open the Last Door for any of the dead who ask, and for no one who does not. The prince asked.' },
        ] } },
  ], { gold: 25000, xp: 1.5, points: 3, items: [{ slot: 'weapon', rar: 4 }, { slot: 'amulet', rar: 4 }], set: { ended: 1 } }, 'It is decided.'),

  main(5, 'v3', 'Forty-Four', 'v2', [
    { t: 'go', zone: 'hollow', poi: 'hollow.well', say: 'Go home to Herrington Hollow.',
      scene: [
        // the door opened
        ['', 'You come down out of the pines on a clear morning. The gate of the Hollow is standing open. Nobody is on the wall.', 'door=open'],
        ['', 'In the south pines nothing is standing that should not be. Along the road there are bodies lying at the verge with their hands folded, where they lay down when the door opened. The Hollow has been out since first light with carts. It will take all week. Nobody is complaining.', 'door=open'],
        ['', 'At the threshold of your own house there is nothing. You stand on it for a while anyway.', 'door=open'],
        // the door kept shut
        ['', 'You come down out of the pines at dusk. The gate of the Hollow is barred, and they make you speak before they open it. Jory Pell is on the wall with his rattle.', 'door=shut'],
        ['', 'Two of the dead are standing in the south pines. They are new. It is as it was. But the Bells in the cellar keep the tree line clear for a mile, and for the first time in two hundred years the Hollow knows why they rise, and where the rest of them is, and that they are not in pain.', 'door=shut'],
        ['', 'Somewhere beyond the hill, the one you buried is standing in a line, and is still entirely who they were. You could walk back and say good morning. People have started to.', 'door=shut'],
        // Lisandra keeps it
        ['', 'You come down out of the pines in the afternoon. The gate of the Hollow is open, with one man on it.', 'door=keeper'],
        ['', 'The dead in the south pines are fewer. Some have lain down. Some stand yet. Word has gone along the line beyond the hill that there is a woman at the door who will ask what you want and then do it, and the line has begun to move, slowly, with gaps in it where people have stopped to think.', 'door=keeper'],
        ['', 'The cave on the hill is empty. The cot is made. She left the kettle.', 'door=keeper'],
        // what the Hollow says
        ['Aggie', 'So. You came back. None of the others did. I had the bed kept, and I told myself I was a fool for it.'],
        ['Aggie', 'Tam Pell was found lying by the east track, straight as a board, with his hands crossed. Jory buried him yesterday. He put the dog’s collar in with him. He said you would know why.', 'door=open&tam=truth'],
        ['Aggie', 'Tam Pell was found lying by the east track with his hands crossed. Jory buried him yesterday. He is easier than I have seen him.', 'door=open&tam=lie'],
        ['Aggie', 'A girl came in from Last Water with a waterskin for you. Full. She says the cistern is sweet, and they have dug a channel.', 'cistern=lastwater'],
        ['Aggie', 'A woman came in off the east road with her father’s ring on a cord. She did not stay. She said to tell you she has put him in the ground at Last Water, and he stayed.', 'cistern=sealed&door=open'],
        ['Aggie', 'The Karn folk have sent down a cheese the size of a cartwheel. Highfold got its thaw before the Bell left. A boy called Hesk carried the cheese the whole way.', 'highfold=wait'],
        ['Aggie', 'Nothing has come down from Highfold. I hear they buried eleven that week, and had to bury them twice.', 'highfold=now'],
        ['Aggie', 'Carrowmere has sent a letter, by a dead man in a clean smock. It says the city regrets that it is unable to attend, owing to being at rest. It is signed by a Dame Hollis, for the household.', 'door=open&play=burn'],
        ['Aggie', 'There are living people on the King’s Road. Pale as roots, the carter says, and they flinch at the sky. They have a woman called Rook at the head of them. They are asking whether anybody is using the mill.', 'play=stage'],
        ['Aggie', 'Orrin has those notes of yours spread over my best table. He says he can lay a body so that it stays laid, door or no door, with a pint of brine and four words. He has been wrong before. He was not wrong about the brine.', 'asur=keep&!door=open'],
        ['Aggie', 'There are forty strangers camped in the south field, who finish each other’s sentences. They say a fungus let them go when the door opened. One of the children keeps asking for her mother. Her mother is standing right there, looking as if she had been hit.', 'sporehold=spare&door=open'],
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
        ['Aggie', 'Come down a minute. Bring a lamp. I want you to tell me I am not seeing things.'],
        ['', 'In the cellar of the Last Toll the four Bells hang still. Under them, where the floor was sound flagstone a month ago, a stair goes down. The treads are worn in the middle. It has been used a great deal, and not lately.'],
        ['Aggie', 'It was not there. I have had this house thirty years. I know my own cellar.'],
        ['Aggie', 'It is the same dark as behind his door. I am sure of it. The dead that went through are on a road in there, and the road goes down, and there are things on it that were never alive and do not care to be walked past. Two came back up my stair last night to say so. They were very civil. They asked if somebody could see to it.', 'door=open|door=keeper'],
        ['Aggie', 'It is the same dark as behind his door. I am sure of it. He holds the door. Nobody is holding this. Things come up it at night and try the cellar hatch. I have a barrel on it. I do not think a barrel is the answer.', 'door=shut'],
        ['Aggie', 'I am not asking. You have done enough for ten. I am only saying there is a stair, and it goes a long way, and you are the only one I know who has come back from anywhere.'],
        ['', 'She leaves the lamp on the top step.'],
      ], note: 'A stair has opened under the Bells, in the cellar of the Last Toll. It goes down into the dark that lies behind the Last Door. Aggie did not ask me to go.' },
  ], { gold: 5000, xp: 0.5, open: ['longdark'], set: { longdark: 1 } }, 'There is a stair under the Last Toll, and no bottom to it that anyone has found.'),
];
