import type { SPEAKERS as S } from '../dialogue';

export const SPEAKERS: Record<keyof typeof S, string> = {
  isko: 'Isko', isip: '', tatay: 'Tatay', nanay: 'Nanay', nena: 'Aling Nena', berto: 'Mang Berto', sela: 'Lola Sela', dolor: 'Kapitan Dolor', junjun: 'Junjun', baby: 'Ate Baby', kanor: 'Mang Kanor', radyo: 'Radio',
};

/**
 * Every conversation in English: conversation, talk, then its lines and its answers.
 * Who speaks, and what each answer leads to, comes from dialogue.ts, so keep the same order.
 */
export const WORDS: Record<string, Record<string, [lines: string[], answers?: string[]]>> = {
  nena: {
    una: [
      [
        'Oh, Isko! You’re early. Buying something? No? Then why the long face, child?',
        'Aling Nena, have you seen Tatay?',
        'Yesterday morning, yes! He bought rope, ten meters, and four batteries. I said, are you climbing a mountain? He just laughed. And he’s not one to laugh, is he?',
        'Why, isn’t he home yet?',
      ],
      ['Not yet. I’m alone in the house.', 'He’s probably on his way.'],
    ],
    totoo: [[
      'Oh, my goodness. Come here. Have you eaten? No, I can see you haven’t.',
      'I’ll tell Kapitan. Don’t go far, all right?',
      'Yes, Aling Nena.',
      'I didn’t say how far far was.',
    ]],
    iwas: [['Hmm. All right. But if it gets dark and he’s still not back, you’re sleeping here. That wasn’t a question.']],
    tinapay: [[
      'Here, pandesal. And water. Don’t pay me, I’ll put it on your father’s tab.',
      'Thank you. Aling Nena, do you know Radyo Hiraya?',
      'My, that’s been off the air for years! It was in the sitio up there, back when people still lived in it. Lola Sela is from Hiraya. She’s in the chapel around this time.',
    ]],
    ulit: [['Yes, child? Lola Sela is at the chapel. Eat something before you walk.'], ['Aling Nena, Tatay really hasn’t come home.', 'Okay.']],
    huli: [['I knew it. I just knew it. Leave Kapitan to me. And you, child, thank you for telling me.']],
  },
  berto: {
    una: [[
      'Mang Berto, have you seen Tatay?',
      'Ramon? He’s in Manila by now, son. I’m absolutely certain.',
      'Did he tell you that?',
      'He didn’t have to. He had a bag and he was in a hurry. Where else does a man with a bag go?',
      'Did he ride with you?',
      'Ah... no. He walked. That way.',
      'That’s the way to the fields.',
      '...Maybe there’s a new route.',
      'There’s no bus in the fields.',
    ]],
    ulit: [['Manila, son. Mark my words. If I’m wrong, you ride free for life.']],
  },
  sela: {
    una: [[
      'Luz? ...Oh, no. It’s you, Isko. You look just like her with the light behind you.',
      'Lola Sela, where is Radyo Hiraya?',
      'In Hiraya. Where we’re from. Before the mountain came down.',
      'Every night, it was your mother’s voice that sent people home. “Come home now, the rice is cooked.” Even the ones with no rice went home.',
      '...I can’t remember her voice anymore.',
      'It’s still in your ear, child. It’s only been buried.',
      'How do I get there?',
      'I drew a map once. I always carry it. But... I don’t have my glasses. All I see is clouds.',
      'Where did you last take them off?',
      'I prayed here. Then I sat over there where people wait for a ride. I was wiping them when Berto came along with a story... a long one.',
    ]],
    hanap: [['Over where people wait for a ride, child. I think that’s where I was wiping my glasses.']],
    bigay: [
      [
        'Lola, here. You left them in the waiting shed.',
        'Ah. There. You have a face again.',
        'Here’s the map. Fields, forest, river, then the bridge. After the bridge, just keep climbing.',
        'Why are you looking for Hiraya, child?',
      ],
      ['I think Tatay is there. He hasn’t come home.', 'It’s for a school project.'],
    ],
    totoo: [[
      '...He went up alone? That boy always was hardheaded.',
      'I’ll let Dolor know. But I know you. You’re your mother’s child. You’ll be on the path before I can stand up.',
    ]],
    iwas: [['A project.', 'She looked at me for a long time. She can see clearly now.', '...All right.']],
    mapa: [['If the bridge is missing any boards, don’t cross it. Follow the river down. Promise me.', 'I promise.']],
    ulit: [['Be careful, child. And if you hear Luz again, tell her I said hello.']],
  },
  dolor: {
    una: [
      [
        'Isko. No school?',
        'It’s sem break, Kap. Is the way to Hiraya open?',
        'It’s closed. There’s a barrier, and there’s a reason for it. The ground goes soft when it rains, and it rained all night.',
        'We moved twenty-two families out of there. I don’t want to go back up looking for a child.',
        'Why do you ask?',
      ],
      ['Tatay is up there. He left yesterday.', 'No reason.'],
    ],
    totoo: [[
      'He put down his pen.',
      'Since yesterday. And you only now... no. You were right to tell me.',
      'We’ll go around by the municipal road. It’ll take us until night. I’ll get people and lights.',
      'You stay here, Isko. That’s an order.',
      '...Yes, Kap.',
      'We both knew how weak that “yes” was.',
    ]],
    iwas: [['“No reason.” Hmm.', 'If something’s wrong, this is the door, Isko. Not the mountain.']],
    ulit: [['The barrier is still closed, Isko.'], ['Kap, Tatay is in Hiraya. He hasn’t come home.', 'Yes, Kap.']],
  },
  junjun: {
    una: [[
      'Hey, Isko! Let’s play! Oh. I don’t have my ball.',
      'It went behind the house they never finish. They say there’s a ghost in there.',
      'There’s no ghost in there.',
      'Then you go get it!',
    ]],
    hanap: [['It’s behind the house that’s all hollow blocks. Watch out for the ghost!']],
    bigay: [
      [
        'Here’s your ball. The ghost was just cement.',
        'Awesome!',
        'Jun, how do you open the barrier to the fields?',
        'Kap’s one? Easy. Lift the latch, then push it at the bottom. That’s how we get through in spider season.',
        'Wait, are you going up? Why?',
      ],
      ['Tatay is up there. He hasn’t come home.', 'Just catching spiders.'],
    ],
    totoo: [['...Seriously? I’m coming with you.', 'No. If it gets dark and I’m not back, tell Kap.', 'Okay. Promise. But come back, okay? I don’t have anyone else to play with.']],
    iwas: [['No fair, you didn’t ask me! Catch a big one!']],
    ulit: [['Lift, then push at the bottom. You can do it!']],
  },
  baby: {
    a: [[
      'Ate Baby, did Tatay come by here yesterday?',
      'I didn’t notice, Isko. I was sweeping yesterday. I’m sweeping today. The leaves never run out.',
      'Try Aling Nena. She even knows what hasn’t happened yet.',
    ]],
  },
  kanor: {
    a: [[
      'Mang Kanor! Have you seen Tatay?',
      'Yesterday. He waved, he had a rope with him. I didn’t ask where he was going.',
      'I should have asked, shouldn’t I?',
      'It’s okay.',
      'When you see him, tell him my radio works again. Tell him I said thanks.',
    ]],
  },
  panel: {
    simula: [['Three switches. ILAW, that’s the lights. DECK. TRANSMITTER.'], ['ILAW (lights)', 'DECK', 'TRANSMITTER', 'Later']],
    ilaw: [['The bulb flickered, then it lit up.']],
    'ilaw-na': [['The lights are on.'], ['DECK', 'TRANSMITTER', 'Later']],
    deck: [['The tape deck started to hum.']],
    'deck-na': [['Lights, DECK. One more.'], ['TRANSMITTER', 'Later']],
    lahat: [['The meters lit up. The transmitter always goes last. Yes, Nay.']],
    bagsak: [['CLACK! Everything went off. That’s the wrong order. I think Nanay left instructions about this.']],
  },
  'tape-log': {
    log: [[
      'The tape turned. Crackling. Then someone coughed.',
      'There, the light’s still on. ...Monday, three in the afternoon. This is Ramon Salazar. Nobody’s listening, but Luz always said, write it down.',
      'The bridge gave way after I crossed. I’m not hurt. But I can’t get back down that way.',
      'This is the last of the gasoline. I’m taking the small transmitter to the hut up top. The signal’s stronger there.',
      'At six o’clock, I’ll call the house. Morning and evening. I haven’t fixed the radio there yet, so all he’ll hear might be crackling.',
      'Isko, son. If I’m only a crackle... it’s still me.',
      'The radio in the living room. Six in the morning.',
      'That was him. It was him all along.',
    ]],
    nanay: [[
      'There was something left at the end of the tape. Older.',
      '...and before we say goodbye, hello to Isko, who won’t go to sleep until I’m home. Nanay’s on her way, my love.',
      'And to everyone still in the fields, at the river, on the road: come home now, the rice is cooked. This is Luz, Radyo Hiraya.',
      'So that’s how she sounded.',
      'Lower than I remembered. Like she was always smiling.',
    ]],
  },
  'tape-paaralan': {
    a: [[
      'Children, sit down by the radio. Today’s story is about a turtle who didn’t want to go home.',
      '“Why should I go home,” said the turtle, “when I carry my house with me?” And his mother said, “That’s true, my child. But I’m not in there.”',
      'I played it one more time.',
    ]],
  },
  'tape-kapilya': {
    a: [[
      'Merry Christmas, Hiraya! It’s cold, the road is slippery, and Ramon burned the bibingka. But we’re all here.',
      'Someone’s laughing in the background. That’s Tatay. I’ve never heard him laugh like that.',
    ]],
  },
  tawag: {
    una: [
      [
        'It’s six o’clock. I pressed the red switch and held Nanay’s microphone.',
        'Hello? ...Hello? This is Isko. Tay?',
        '...',
        '...',
        '...Isko? Isko! Where are you?',
        'I’m at the station.',
        'At the st... Are you alone?',
      ],
      ['Yes. I’m looking for you.', 'I have your flashlight with me.'],
    ],
    hanap: [['...Son.']],
    ilaw: [['There was a sound like a laugh. Or a sob. It’s hard to tell on a radio.']],
    binti: [[
      'I slipped last night. My leg is broken. I’m alive, I have a roof, I have rainwater. But I can’t walk.',
      'Don’t come up. It’s dark.',
      'I can see your light from here.',
      '...You’re hardheaded.',
      'I got it from you.',
      'Follow the posts. Don’t run. I’ll turn the lamp up.',
    ]],
  },
  tatay: {
    kita: [['Tay.', 'Isko.', 'Nobody spoke for a long time. Just rain on the thatch.', 'Your hands are so cold. Come here.']],
    dyaket: [['I’m wearing your jacket.', 'I see that. It almost fits.']],
    tubig: [['I have water. And pandesal, from Aling Nena.', 'She put it on my tab again, didn’t she?']],
    linggo: [
      [
        'On Sunday...',
        'I wasn’t angry with you. I was scared. When you said you couldn’t remember her voice, I realized neither could I. I couldn’t hear it anymore.',
      ],
      ['Why didn’t you tell me?', 'It hurt when you said that.', '(Just sit down beside him.)'],
    ],
    bakit: [['Because I’m the father. I thought I was the one who had to remember.', 'It could be both of us.']],
    sakit: [['I know. It’s on my list.', 'I saw. It was at the end.', 'It should have been first.']],
    tabi: [['I sat down beside him. He put his arm around me. He smelled of solder and rain.']],
    sorry: [[
      'I’m sorry, son.',
      'I’m sorry too.',
      'I heard her, Tay. On the tape.',
      '...What did she say?',
      'She said to come home now. The rice is cooked.',
      'He laughed. Then he cried. I didn’t know you could do both.',
    ]],
    'may-ilaw': [['Tay, look. Down there.', 'Lights?', 'I told them the truth.']],
    'wala-pa': [[
      'Did you tell anyone you were coming up?',
      '...No.',
      'Isko.',
      'I know. We’re just the same.',
      '...We are. I’ll keep calling the barangay until someone answers. You stay right here beside me.',
    ]],
  },
  dating: {
    a: [[
      'Ramon! Isko!',
      'I knew it! I said he was on the mountain!',
      'You said he was in Manila.',
      '...There are mountains in Manila too.',
      'I told you to stay put, Isko.',
      'Sorry, Kap.',
      '...Thank you for telling me. If you hadn’t, we wouldn’t be here until tomorrow.',
      'Isko. Let’s go home.',
    ]],
  },
  umaga: {
    a: [[
      'He kept calling all night. “San Roque, San Roque, this is Ramon.” When he got tired, I took over.',
      'When it was getting light, someone answered.',
      '...Ramon? Isko? This is Dolor. Stay where you are. We’re coming up.',
      'Did you hear that?',
      'Yes. Loud and clear.',
      'Next time, we tell someone. Both of us.',
      'Yes. Let’s go home, Tay.',
    ]],
  },
  'uwi-tatay': {
    una: [['I’ve put in the last screw. You turn it on.', 'Will it explode?', 'Stand back a little, after.']],
    pagkatapos: [['Come on. The rice is getting cold.']],
  },
  'uwi-radyo': {
    boses: [[
      'It crackled first. Then it came in clear.',
      'Merry Christmas, Hiraya! It’s cold, the road is slippery, and Ramon burned the bibingka.',
      'It wasn’t burned. It was toasted.',
      '...come home now, the rice is cooked. This is Luz.',
      'Nobody spoke. But it wasn’t like before. This time, we were listening.',
    ]],
    isa: [[
      'It crackled first. Then it came in clear.',
      '...come home now, the rice is cooked. This is Luz, Radyo Hiraya.',
      'There are still tapes up there. At the school. In the chapel.',
      'We’ll go back when you’re better.',
      'And we’ll ask Kapitan first.',
    ]],
  },
  hapunan: {
    a: [['Come on, let’s eat.', 'Tay, there are three plates.', 'Yes. I just wanted to.', '...Me too.']],
  },
};
