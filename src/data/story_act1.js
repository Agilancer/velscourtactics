// Act I. The Hollow, the pines and the four roads. Lisandra brings the forty-fourth down the Long Road; the four who
// hold the roads are put down; her lie comes out; the cellar of the Last Toll is opened.
// The shapes of a quest, a step and a scene are at the head of game/quests.js.
const L = 'Lisandra';

export const OPENING_CHOICE = {
  id: 'buried', title: 'Lisandra asks one thing before the trees',
  sub: 'Nobody takes this road who has not buried someone. Who was it?',
  options: [
    { id: 'father', name: 'My father', desc: 'He was standing in the yard the morning after we buried him.',
      scene: [[L, 'Then you have already done the hardest of it once. I am sorry. It does not get lighter for being done again.'], ['', 'She walks a step behind you and says nothing more until the trees.']] },
    { id: 'spouse', name: 'The one I married', desc: 'I closed the door on them myself. I can still hear the latch.',
      scene: [[L, 'You closed the door. Most cannot. I have known people stand in the doorway until it was too late to shut.'], ['', 'She walks a step behind you and says nothing more until the trees.']] },
    { id: 'daughter', name: 'My daughter', desc: 'She was six. I have not said her name aloud since.',
      scene: [[L, 'Six.'], [L, 'You need not say it to me. If the day comes when you want to, I will listen.'], ['', 'She walks a step behind you and says nothing more until the trees.']] },
  ],
};

export const ACT1 = [
  { id: 'm01', line: 'main', act: 1, name: 'What Walks in the Pines',
    steps: [
      { t: 'kill', kind: 'any', n: 2, say: 'Put down the two dead standing in the pines south of the road.',
        scene: [
          [L, 'They stayed down. Thank you.'],
          [L, 'His name was Aldwin Marsh. He carted flour for the mill. She kept bees. I ought to know more about them than that, and I do not.'],
          [L, 'The Hollow will have seen it from the wall. Go in. Aggie Thorne keeps the inn, and she will want to look at you before anyone else does.'],
        ], note: 'Put down a carter and his wife in the south pines. Lisandra knew their names.' },
    ],
    reward: { gold: 60, xp: 0.6, consum: { potion: 3 } }, done: 'The two in the south pines are at rest.' },

  { id: 'm02', line: 'main', act: 1, name: 'A Bed at the Last Toll', after: 'm01',
    steps: [
      { t: 'talk', npc: 'aggie', zone: 'hollow', poi: 'hollow.inn', say: 'Speak to Aggie Thorne at the Last Toll, the inn on the square.',
        scene: [
          ['Aggie', 'So she has brought another one.'],
          ['Aggie', 'Sit. I will not ask your business. I know your business. It is the same as theirs was.'],
          [L, 'Aggie.'],
          ['Aggie', 'I am giving a guest a bed, Lisandra. I have said nothing.'],
          ['Aggie', 'Four copper a night, paid before. You will want company before you go past the tree line. There are people in this town with nothing left to keep them in it. Ask them.'],
          ['Aggie', 'And read the board in the square. The Watch pays by the head.'],
        ], note: 'Aggie Thorne gave me a bed at the Last Toll. She has seen others come down the road with Lisandra.' },
    ],
    reward: { gold: 40, xp: 0.3 }, done: 'A bed at the Last Toll, four copper a night.' },

  { id: 'm03', line: 'main', act: 1, name: 'Company', after: 'm02',
    steps: [
      { t: 'have', party: 4, say: 'Find three people in the Hollow willing to walk into the pines with you.',
        scene: [
          [L, 'Four of you. Good.'],
          [L, 'People do not follow a saying. They follow whoever asked them by name. Remember that you asked.'],
          [L, 'The Watch keeps the gate at night. Jory Pell has stood it eleven years. Speak to him. He will tell you what the pines have become, and he will not dress it.'],
        ], note: 'Three of the Hollow have agreed to walk with me.' },
    ],
    reward: { gold: 120, xp: 0.5 }, done: 'There are four of us.' },

  { id: 'm04', line: 'main', act: 1, name: 'The Night Watch', after: 'm03',
    steps: [
      { t: 'talk', npc: 'jory', zone: 'hollow', say: 'Speak to Jory Pell, the night watchman, by the south gap.',
        scene: [
          ['Jory', 'You are the one she brought. I saw you come down at dusk.'],
          ['Jory', 'They come to the tree line every night and stand there. A hundred, some nights. They do not try the trees. They only look in.'],
          ['Jory', 'Some of them talk. The possessed, we call those. They have the voices they had. Last week one stood at the east gap and asked for his supper.'],
          ['Jory', 'It was my brother. Tam. He went out for firewood in the spring.'],
          ['Jory', 'I cannot do it. I have tried twice. If you are going out, there are three who walk together by the east track, and he is one. I would count it a kindness.'],
        ], note: 'Jory Pell’s brother Tam walks with the possessed by the east track. Jory asked me to do what he cannot.' },
      { t: 'kill', kind: 'possessed', n: 3, say: 'Put down three of the possessed in the pines. One of them is Tam Pell.' },
      { t: 'talk', npc: 'jory', zone: 'hollow', say: 'Go back to Jory Pell.',
        scene: [
          ['Jory', 'Is it done?'],
          ['', 'One of the three wore a watchman’s coat with the badge cut off. He did not ask for his supper. He said Jory’s name twice, and then he said he was cold.'],
        ],
        choice: { id: 'tam', title: 'What Tam Pell said', sub: 'Jory is waiting.',
          options: [
            { id: 'truth', name: 'Tell him what his brother said', desc: 'He said your name. He said he was cold.',
              scene: [['Jory', 'Cold.'], ['Jory', 'He always felt it. He wore two coats in June.'], ['Jory', 'Thank you for not sparing me. I would have known.'], [L, 'That was hard to say. I have not always managed it.']],
              note: 'I told Jory what his brother said at the end.' },
            { id: 'lie', name: 'Tell him it was quick and silent', desc: 'He never knew anyone. It was over in a moment.',
              scene: [['Jory', 'Good. That is good.'], ['Jory', 'I had been afraid he was still in there.'], ['', 'He holds the gate that night as he always does. He does not look toward the east gap.'], [L, 'I would have told him the same.']],
              note: 'I told Jory his brother knew nothing at the end. It was not so.' },
          ] } },
    ],
    reward: { gold: 160, xp: 0.8 }, done: 'Tam Pell is at rest.' },

  { id: 'm05', line: 'main', act: 1, name: 'The Tally', after: 'm04',
    intro: [
      [L, 'Four roads leave the Hollow, and something holds each of them. While those four stand, the dead in the pines grow bolder every day. You have seen the Watch’s writs.'],
      [L, 'The north road is the nearest to a soldier’s problem. Begin there. Fill the skins at the well first. It is a long walk and a cold one.'],
    ],
    steps: [
      { t: 'find', zone: 'hollow', poi: 'hollow.well', say: 'Draw water at the well in the square.',
        scene: [
          ['', 'The rim of the well is cut with tally marks in fives. Forty-three. The first are worn smooth. The last few are sharp.'],
          ['', 'A small knife is wedged between two stones of the rim, where a hand could find it in the dark.'],
          [L, 'People keep count of things here. It is a habit of the town.'],
          ['', 'She fills the skins herself and does not look at the rim.'],
        ], note: 'Forty-three marks are cut into the rim of the well. Lisandra did not want to talk about them.' },
    ],
    reward: { xp: 0.3 }, done: 'Forty-three marks on the well.' },

  { id: 'm06', line: 'main', act: 1, name: 'The North Road', after: 'm05',
    steps: [
      { t: 'go', zone: 'hollow', poi: 'hollow.fort', say: 'Take the north road through the pines to the Frozen Border Fort.',
        scene: [
          ['', 'The Border Fort stands with its gate open and drifted full. There are men on the wall. None of them turns.'],
          [L, 'It held the north road for the Hollow. The garrison was sixty. The relief was due four winters ago.'],
          ['Leif', 'That is Corporal Dane on the gate tower. He taught me to lay a fire in a wind.', 'hero:leif'],
          ['Halvard', 'The Warden stands the inner yard. He does not sit and he does not sleep. I played to him a month before I understood he could not hear it.', 'hero:halvard'],
          ['Ragna', 'Sixty on the roll, and I brought him forty more. He counted them in at the gate himself.', 'hero:ragna'],
          [L, 'He will ask for your orders. You have none. Be ready for what he does about that.'],
        ], note: 'Reached the Border Fort. The garrison is still on the wall.' },
      { t: 'boss', zone: 'hollow', kind: 'warden', say: 'Face the Warden in the yard of the Border Fort.',
        before: [
          ['', 'A tall man in a rimed coat stands in the yard with a glaive grounded beside him. Frost has grown over one eye. The other finds you.'],
          ['The Warden', 'Halt. Name and company.'],
          ['The Warden', 'You come from the south. The relief comes from the south. Show me your orders.'],
          ['The Warden', 'No orders.'],
          ['The Warden', 'Then you are not the relief, and this post is not relieved, and you are inside my wall. Sergeant. Turn out the guard.'],
        ],
        after: [
          ['', 'He goes down on one knee and stays there with both hands on the glaive. He makes no move to rise. All he is doing is keeping the butt of it on the flagstone where it has stood.'],
          ['The Warden', 'Sixty men. I wrote for relief each month. I sealed the letters myself.'],
          ['The Warden', 'Is this post relieved?'],
        ],
        choice: { id: 'warden', title: 'The Warden’s question', sub: 'He will not let go of the glaive until he is answered.',
          options: [
            { id: 'relieved', name: 'Tell him he is relieved', desc: 'The relief has come. You may stand down, Warden.',
              scene: [
                ['The Warden', 'Then I have the honour to hand over the north road. Sixty on the roll. None absent.'],
                ['', 'He lays the glaive down along the line of the gate, squarely, and does not move again. Along the wall the men lower their heads, one after another.'],
                ['Leif', 'I should have said it to him weeks ago. I did not think I was allowed.', 'hero:leif'],
                [L, 'That was kind. I have said things of that sort to people. I never learned afterward whether it was right.'],
              ], note: 'I told the Warden the relief had come. He handed over the road and lay down.' },
            { id: 'truth', name: 'Tell him nobody is coming', desc: 'There is no relief. There was never going to be. You held it alone.',
              scene: [
                ['The Warden', 'No relief.'],
                ['The Warden', 'I knew by the second winter. I kept writing. A garrison needs to see its commander write.'],
                ['The Warden', 'Then I relieve myself. Let it be entered that the post was held.'],
                ['', 'He lays the glaive down along the line of the gate, squarely, and does not move again. Along the wall the men lower their heads, one after another.'],
                ['Leif', 'It will be entered, sir. I will see it written.', 'hero:leif'],
                [L, 'I could not have told him that. I have had the chance, with others. I did not take it.'],
              ], note: 'I told the Warden no relief was ever coming. He relieved himself of the post.' },
          ] },
        then: [
          ['', 'Inside his coat is a packet of letters, sealed and never sent, and one that was received. It is in a careful old hand. It says the bearer is the one the road was promised, and asks the Warden to give him passage north.'],
          ['', 'It is dated nineteen years ago. The bearer’s name is Edmund Hale.'],
          [L, 'Give me that, please.'],
          [L, 'He was a cooper’s son. I will tell you about him. I would rather not do it here.'],
        ], set: { letter: 1 }, note: 'The Warden carried a nineteen-year-old letter in Lisandra’s hand, naming a man called Edmund Hale as the one the road was promised.' },
    ],
    reward: { gold: 400, xp: 1, items: [{ slot: 'weapon', rar: 2 }] }, done: 'The north road is open. The Border Fort is quiet.' },

  { id: 'm07', line: 'main', act: 1, name: 'The East Road', after: 'm06',
    intro: [[L, 'East next. There is a court out in the Badlands that has not let anyone leave it in thirty years. Carry more water than you think you need.']],
    steps: [
      { t: 'go', zone: 'hollow', poi: 'hollow.court', say: 'Take the east road into the Red Badlands, to the Dry Court.',
        scene: [
          ['', 'The Dry Court is mud brick the colour of the ground, with a gate of black wood made to be barred from within. The bar lies in two pieces in the dust outside.'],
          ['Rodrigo', 'That was my doing. I am told he had it mended, and that it was broken again by the ones who left after me.', 'hero:rodrigo'],
          [L, 'King Amaro held this country when it had water. When the wells went to sand he forbade anyone to leave. He said the water would come back and find nobody here to drink it.'],
          [L, 'His daughter left all the same, with half the court. He had her name cut out of the lintel.'],
          ['Lorenzo', 'He keeps one cistern sealed under the throne. I have seen the lid. I did not try it.', 'hero:lorenzo'],
        ], note: 'Reached the Dry Court. Its king forbade his people to leave when the wells failed.' },
      { t: 'boss', zone: 'hollow', kind: 'dryking', say: 'Enter the Dry Court and face its king.',
        before: [
          ['', 'The court stands in two rows down the hall, dry as reeds, each in the place their rank gave them. At the far end a man sits on a throne built of water jars. Every jar is empty.'],
          ['The Dry King', 'You come without tribute.'],
          ['The Dry King', 'It is no matter. Nobody has brought tribute in some time. Approach and be counted. I am keeping the count for when the water returns. It will want to know who stayed.'],
          [L, 'Your Majesty. The wells are sand to a depth of ninety feet. The water is not coming.'],
          ['The Dry King', 'It left without my leave. It will return without it. In the meantime, nobody goes. Close the doors.'],
        ],
        after: [
          ['', 'He comes apart quietly, like a wall of dry brick. The court does not fall with him. Row by row they turn toward the open gate and stand looking at it.'],
          ['', 'Under the throne is the lid of a cistern, sealed with lead and the king’s seal. When you put your ear to the stone, water moves beneath it.'],
          ['Rodrigo', 'He had water. All the years we stood that gate with our tongues split, he had water under his chair.', 'hero:rodrigo'],
          [L, 'He was saving it to prime the wells. A dry well will not draw until water is poured into it. He believed they would need it. He was a careful man.'],
        ],
        choice: { id: 'cistern', title: 'The sealed cistern', sub: 'There is enough in it for one purpose.',
          options: [
            { id: 'lastwater', name: 'Break the seal for Last Water', desc: 'The living at the oasis are down to one muddy pool. This would see them through two summers.',
              scene: [
                ['', 'It takes a day to carry up. The people of Last Water come with jars and say very little. An old woman kneels and touches the king’s seal before the lead is cut.'],
                ['Paloma', 'Two summers. He could have given us that himself.', 'hero:paloma'],
                [L, 'He could not. To give it away was to say the wells were not coming back.'],
              ], note: 'I broke the Dry King’s seal and gave his cistern to the living at Last Water.' },
            { id: 'sealed', name: 'Leave it sealed, and take his ring to his daughter', give: 'seal_ring', desc: 'It was his to give and hers to inherit. She went east, into the Glass Sea.',
              scene: [
                ['', 'The ring comes off his hand easily. The cistern stays shut, and the court goes on looking at the gate.'],
                [L, 'If she is alive she is past sixty. If she is not, she will still want it.'],
                ['Rodrigo', 'I knew her. She asked each of us on the gate to come with her. I said I had my post.', 'hero:rodrigo'],
              ], note: 'I left the Dry King’s cistern sealed and took his seal ring, for his daughter in the east.' },
          ] } },
    ],
    reward: { gold: 400, xp: 1, items: [{ slot: 'ring', rar: 2 }] }, done: 'The east road is open. The Dry Court is looking at its own gate.' },

  { id: 'm08', line: 'main', act: 1, name: 'The South Road', after: 'm07',
    intro: [[L, 'South. You will hear the Abbey before you see it. Do not be comforted by the sound.']],
    steps: [
      { t: 'go', zone: 'hollow', poi: 'hollow.abbey', say: 'Take the south road into the Drowned Fen, to the Swamp Abbey.',
        scene: [
          ['', 'The Swamp Abbey stands to its window sills in black water. A bell is ringing inside it, slow and even. On every bank and bar of mud round the walls the drowned are standing, facing the sound.'],
          [L, 'They are not attacking it. Look at them. They have come to be rung through.'],
          [L, 'It is what was done for the dead, once. A bell was rung and they went on. The Abbey kept one of the small bells, for the fen villages.'],
          ['Clemency', 'Evensong. She never missed it. She rang it the night my mother died, and I felt something go out of the room. I was nine. I have not felt it since.', 'hero:clemency'],
          ['Wymond', 'The water came in one night, from the south. Nobody at the Abbey opened anything. I want that understood before we go in.', 'hero:wymond'],
        ], note: 'Reached the Swamp Abbey. The drowned stand round it at dusk, listening to the bell.' },
      { t: 'boss', zone: 'hollow', kind: 'abbess', say: 'Go into the flooded choir and stop the bell.',
        before: [
          ['', 'She stands at the bell rope in the flooded choir, the water to her waist, her habit grown over with weed. Her hands are worn to the bone by the rope. She does not stop pulling when she turns her head.'],
          ['The Abbess', 'You are late for the office. Take a place. There is room on the north side.'],
          ['The Abbess', 'I ring them through each evening. They come and they stand and I ring, and in the morning they are still there. I am doing it wrongly. I have gone over the rite and I cannot find the fault.'],
          [L, 'Mother Ysolde. The fault is not in the rite.'],
          ['The Abbess', 'Then it is in me, and I will ring until it is mended. You are disturbing the office. Sisters.'],
        ],
        after: [
          ['', 'She lets go of the rope only when she can no longer stand. The bell swings on by itself, four strokes, five, and hangs still. Outside, every one of the drowned has turned to face the door.'],
          ['The Abbess', 'Is it open? I rang and rang. Did it open?'],
          [L, 'Not yet, Mother.'],
          ['The Abbess', 'Then someone must keep on.'],
          ['', 'She does not speak again.'],
        ],
        choice: { id: 'abbeybell', title: 'The Abbey bell', sub: 'The drowned are waiting outside for it.',
          options: [
            { id: 'rung', name: 'Ring it for them once more', desc: 'It will not send them on. It is what they came for.',
              scene: [
                ['', 'You take the rope. It is stiff with her blood. The bell speaks once over the water, and the drowned lower their heads, all of them together. For the length of that note not one of them moves.'],
                ['Clemency', 'There. I felt it. A little. Did you feel it?', 'hero:clemency'],
                [L, 'They will come back tomorrow at dusk, and nobody will be here.'],
                ['Eluned', 'Then I will come when I can. Somebody should.', 'hero:eluned'],
              ], note: 'I rang the Abbey bell once more for the drowned. They will keep coming to it.' },
            { id: 'silenced', name: 'Take the clapper out', give: 'clapper', desc: 'While it can ring, they will keep coming. Let them stop hoping.',
              scene: [
                ['', 'The clapper comes free with a turn of the pin. It is bronze, the length of your forearm, and warm. Outside, the drowned stand a while longer. Then, in ones and twos, they turn and walk back into the water.'],
                ['Clemency', 'They looked at us before they went. Did you see how they looked?', 'hero:clemency'],
                [L, 'It was never going to open for them. Now they know it.'],
                [L, 'Keep that. Bronze of that making is not cast any more.'],
              ], note: 'I took the clapper from the Abbey bell. The drowned went back into the water.' },
          ] },
        then: [[L, 'There were greater bells than this one. Four of them. I will tell you where they hung, when we have finished with the roads.']] },
    ],
    reward: { gold: 400, xp: 1, items: [{ slot: 'amulet', rar: 2 }] }, done: 'The south road is open. Nobody rings evensong at the Abbey.' },

  { id: 'm09', line: 'main', act: 1, name: 'The West Road', after: 'm08',
    intro: [[L, 'West is the last. The Reach has been burning eleven years. Cover your mouths, and do not trust any ground that is warm.']],
    steps: [
      { t: 'go', zone: 'hollow', poi: 'hollow.halt', say: 'Take the west road into the Cinder Reach, to Cinder Halt.',
        scene: [
          ['', 'Cinder Halt is a platform, a water tower and an engine shed with its roof burned off. Smoke stands straight up from the shed. On the platform the signal arm is at stop.'],
          ['Constance', 'I left it so. Nobody has moved it.', 'hero:constance'],
          [L, 'The line carried ore out of the west and people to their work. The last train out took the Company’s officers and their strongboxes. It was to come back for the families.'],
          ['Pasquale', 'I was on it. I sang in the officers’ carriage. I got down here to see my mother, and it went on without me. I have had nineteen years to think about that.', 'hero:pasquale'],
          ['Dafydd', 'Tobias Garrow has the fire. Best stoker on the line. He was told to keep steam up for the relief train. Nobody ever told him to stop.', 'hero:dafydd'],
          [L, 'The seam under the Reach caught from his furnace eleven years ago. It has burned ever since. He does not know that either.'],
        ], note: 'Reached Cinder Halt. A stoker has kept steam up for a train nineteen years late.' },
      { t: 'boss', zone: 'hollow', kind: 'stoker', say: 'Go into the engine shed at Cinder Halt.',
        before: [
          ['', 'He is black from the waist up, and red where the skin has split. He feeds the firebox with a long shovel and does not look round. The gauge above him broke long ago. He taps it each time he passes.'],
          ['The Stoker', 'Platform is closed. Wait behind the line.'],
          ['The Stoker', 'She is due. I have had pressure up since the officers’ train. When she whistles at the cutting I mean to be ready to couple and go. There are four hundred waiting on this platform.'],
          ['', 'The platform is empty.'],
          [L, 'Mr. Garrow. The line is cut in nine places west of here. I have walked it.'],
          ['The Stoker', 'Then they will mend it. That is not my trade. My trade is the fire. Stand clear. I am opening her up.'],
        ],
        after: [
          ['', 'He sits down against the tender with the shovel across his knees. The fire in the box burns on, lower, with nobody feeding it.'],
          ['The Stoker', 'Is that her? I heard a whistle.'],
          ['Dafydd', 'That was the wind in the tower, Toby.', 'hero:dafydd'],
          ['The Stoker', 'Somebody mind the fire. Do not let it drop. They will want to leave the moment she is in.'],
          ['', 'He stops there. The firebox will burn a day or two on what he stacked. The seam below it will burn a hundred years.'],
          ['Bodil', 'There are eleven at the Halt who warm themselves at that shed. I will have to tell them.', 'hero:bodil'],
          [L, 'Nineteen years. I know something of being told to wait.'],
        ], note: 'The Stoker is down. He asked that someone mind the fire.' },
    ],
    reward: { gold: 400, xp: 1, items: [{ slot: 'armor', rar: 2 }] }, done: 'The west road is open. The fire at Cinder Halt is going out.' },

  { id: 'm10', line: 'main', act: 1, name: 'Forty-Three', after: 'm09',
    intro: [
      [L, 'The four roads are open. We should go back to the Hollow.'],
      [L, 'There is something I have to say to you there, and I want Aggie Thorne in the room when I say it. She will stop me if I shade it.'],
    ],
    steps: [
      { t: 'talk', npc: 'aggie', zone: 'hollow', poi: 'hollow.inn', say: 'Go back to the Last Toll. Lisandra has something to tell you in front of Aggie Thorne.',
        scene: [
          ['Aggie', 'All four. I did not think I would see it.'],
          ['Aggie', 'Lisandra. You tell it, or I fetch the book.'],
          [L, 'Fetch the book. It is fairer.'],
          ['', 'Aggie Thorne sets the guest book of the Last Toll on the table and opens it near the end. One page is ruled by hand. Forty-three names, each with a date of arrival. Against each, in a second column, a place: the north road, the pines, the Fen, the Halt. There is no third column.'],
          ['Jasper', 'That is my hand, from the twentieth on. I took it over from my father. I never asked what the list was for.', 'hero:jasper'],
          [L, 'I walked each of them down the Long Road. I told each of them what I told you. That one would come who could put the dead back in the ground, and that I believed it was them.'],
          [L, 'There is no such saying. I made it up for the first of them, a woman named Hester Marrow, because she would not have come for the truth. It worked. So I kept it.'],
          [L, 'Edmund Hale was the nineteenth. You have seen what he carried.', 'letter'],
          [L, 'The truth is that killing them does not put them back in the ground. There is a door they are meant to go through, and it has been held shut two hundred years. Somebody has to go and open it. I cannot leave this hill for long. I did not think anyone would walk into that for a stranger.'],
          ['Aggie', 'Forty-three of my beds. I changed the linen after every one.'],
        ],
        choice: { id: 'lis', title: 'Lisandra’s lie', sub: 'She is waiting to hear what you will do with it.',
          options: [
            { id: 'forgiven', name: 'I would not have come for the truth either', desc: 'She was right about that much. Let it lie, and walk on together.',
              scene: [
                [L, 'No. You would not. Nobody would. That does not make it clean.'],
                [L, 'Thank you. I will not say it to anyone again, and I will not lie to you again. I do not ask you to believe the second part yet.'],
                ['Aggie', 'You are softer than I would be.'],
              ], note: 'Lisandra invented the saying about the one who would come down the road. She told it to forty-three people before me, and none came back. I let it lie.' },
            { id: 'terms', name: 'From now on you tell me everything', desc: 'No more sayings. What she knows, when she knows it. On those terms she stays.',
              scene: [
                [L, 'That is fair. It is more than fair.'],
                [L, 'Then here is the first of it. I will not tell you everything tonight. Some of it I have not said aloud in two hundred years, and I do not know how it goes. But I will put nothing false in its place.'],
                ['Aggie', 'I will hold her to that. I am good at it.'],
              ], note: 'Lisandra invented the saying about the one who would come down the road. She told it to forty-three people before me, and none came back. She owes me the truth from now on.' },
          ] },
        then: [
          ['Homunculus', 'I mended harness for half the names on that page. They went out believing they were chosen. I do not think I can pray tonight.', 'hero:homunculus'],
          ['Stevie', 'I fitted most of them. I took the mail back off nine.', 'hero:stevie'],
          ['Mortimer', 'I buried none of the forty-three. Nothing was ever brought home to bury. I had wondered about that.', 'hero:mortimer'],
        ], banter: 'lie' },
    ],
    reward: { xp: 0.6 }, done: 'I am the forty-fourth.' },

  { id: 'm11', line: 'main', act: 1, name: 'The House of the Ringers', after: 'm10',
    intro: [['Aggie', 'Since we are telling truths. Come down to the cellar. Mind the third step.']],
    steps: [
      { t: 'find', zone: 'hollow', poi: 'hollow.inn', say: 'Follow Aggie Thorne down into the cellar of the Last Toll.',
        scene: [
          ['', 'The cellar under the Last Toll is far older than the inn. The roof is vaulted stone, black with old smoke. Four oak frames stand against the walls, each tall enough to hang a bell the height of a man. All four are empty. The bearings are freshly greased.'],
          ['Aggie', 'My mother greased them, and hers before. Nobody told us to stop.'],
          ['Aggie', 'This was the house of the ringers. A woman named Tessariel founded it, longer ago than anyone here can count. When someone died within hearing, they rang, and the dead went up the hill and through. That was all the order did.'],
          [L, 'When the door was shut the bells went on ringing for a time, and the dead kept coming to them with nowhere to go. So the ringers took the four great bells down and carried them away, one down each road, as far as they could be carried. They meant to keep them from being broken up.'],
          [L, 'None of the bearers came back. I have walked each road to its end looking for word of them. I never dared go past the end.'],
          ['Aggie', 'Hang four bells in this cellar and ring them together, and it is said the old road under the hill will open. I do not know where it goes. My mother did not know.'],
          [L, 'I know where it goes. One thing at a time. The bells first.'],
          ['Ismene', 'Bell bronze of that age would hold a charge. It may be the only worked magic left that is not in a book. I should like very much to put my hand on one.', 'hero:ismene'],
        ], note: 'The Last Toll was the house of the ringers. Four great bells were carried away down the four roads when the door was shut. Hung again, they are said to open a road under the hill.', banter: 'roads' },
    ],
    reward: { gold: 300, xp: 0.6, points: 1, flags: ['roads'], open: ['frostgate', 'glasssea', 'blackvigil', 'emberroad'] },
    done: 'Four bells, one past the end of each road. The frames in the cellar are waiting.' },
];
