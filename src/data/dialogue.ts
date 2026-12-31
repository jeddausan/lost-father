import type { World } from '../interaction/Interactable';

/** Who is speaking. "isip" is Isko thinking; it shows no name. */
export const SPEAKERS = {
  isko: 'Isko', isip: '', tatay: 'Tatay', nanay: 'Nanay', nena: 'Aling Nena', berto: 'Mang Berto', sela: 'Lola Sela', dolor: 'Kapitan Dolor', junjun: 'Junjun', baby: 'Ate Baby', kanor: 'Mang Kanor', radyo: 'Radyo',
} as const;
export type Speaker = keyof typeof SPEAKERS;

export interface Choice {
  text: string;
  go?: string;
  if?: (w: World) => boolean;
}
export interface Talk {
  /** "speaker: words", one per line of dialogue. */
  say: string[];
  /** Runs when the last line has been read. */
  then?: (w: World) => void;
  choices?: Choice[];
  go?: string | ((w: World) => string | undefined);
}
export interface Conversation {
  start: (w: World) => string;
  talks: Record<string, Talk>;
}

const told = (w: World) => !!w.state.decisions.sinabi;

export const DIALOGUE: Record<string, Conversation> = {
  nena: {
    start: (w) => (w.flag('nena') ? 'ulit' : 'una'),
    talks: {
      una: {
        say: [
          'nena: O, Isko! Ang aga mo. Bibili ka ba? Hindi? Eh bakit ganyan ang mukha mo, nak?',
          'isko: Aling Nena, nakita n’yo po ba si Tatay?',
          'nena: Kahapon ng umaga, oo! Bumili ng lubid, sampung metro, saka apat na baterya. Sabi ko, aakyat ka ba ng bundok? Tumawa lang. Hindi naman siya palatawa, ’no?',
          'nena: Bakit, hindi pa ba umuuwi?',
        ],
        choices: [
          { text: 'Hindi pa po. Mag-isa lang ako sa bahay.', go: 'totoo' },
          { text: 'Pauwi na rin po siguro ’yon.', go: 'iwas' },
        ],
      },
      totoo: {
        say: [
          'nena: Naku, Diyos ko. Halika nga rito. Kumain ka na ba? Hindi pa, kita ko.',
          'nena: Magsasabi ako kay Kapitan. Huwag kang lalayo, ha?',
          'isko: Opo.',
          'isip: Hindi ko sinabi kung gaano kalayo ang malayo.',
        ],
        then: (w) => w.decide('sinabi', 'nena'),
        go: 'tinapay',
      },
      iwas: {
        say: ['nena: Hmm. Sige. Pero pag gumabi at wala pa rin, dito ka matutulog. Hindi ’yan tanong.'],
        go: 'tinapay',
      },
      tinapay: {
        say: [
          'nena: O, pandesal. Saka tubig. Huwag mo nang bayaran, ililista ko sa tatay mo.',
          'isko: Salamat po. Aling Nena, alam n’yo po ba ’yung Radyo Hiraya?',
          'nena: Aba, matagal nang patay ’yon! Nasa sitio sa itaas, noong may tao pa roon. Si Lola Sela ang taga-Hiraya. Nasa kapilya ’yon pag ganitong oras.',
        ],
        then: (w) => {
          w.set('nena');
          w.log('nena');
          w.give('tinapay');
          w.give('tubig');
        },
      },
      ulit: {
        say: ['nena: O, nak? Si Lola Sela, nasa kapilya. Kumain ka muna bago ka maglakad.'],
        choices: [
          { text: 'Aling Nena, hindi pa po talaga umuuwi si Tatay.', go: 'huli', if: (w) => !told(w) },
          { text: 'Sige po.' },
        ],
      },
      huli: {
        say: ['nena: Sabi ko na. Sabi ko na nga ba. Ako na ang bahala kay Kapitan. At ikaw, nak, salamat at nagsabi ka.'],
        then: (w) => w.decide('sinabi', 'nena'),
      },
    },
  },

  berto: {
    start: (w) => (w.flag('berto') ? 'ulit' : 'una'),
    talks: {
      una: {
        say: [
          'isko: Mang Berto, nakita n’yo po ba si Tatay?',
          'berto: Si Ramon? Nasa Maynila na ’yon, iho. Siguradong-sigurado ako.',
          'isko: Sinabi po ba niya?',
          'berto: Hindi na kailangang sabihin. May dalang bag, nagmamadali. Saan pa ba pupunta ang taong may bag?',
          'isko: Sumakay po ba siya sa inyo?',
          'berto: Ah... hindi. Naglakad. Papunta roon.',
          'isko: Papuntang bukid po ’yun.',
          'berto: ...Baka may bagong ruta.',
          'isip: Walang bus sa bukid.',
        ],
        then: (w) => {
          w.set('berto');
          w.log('berto');
        },
      },
      ulit: {
        say: ['berto: Maynila, iho. Tandaan mo ang sinabi ko. Pag nagkamali ako, libre ang sakay mo habang-buhay.'],
      },
    },
  },

  sela: {
    start: (w) => (w.flag('sela-tapos') ? 'ulit' : w.has('salamin') ? 'bigay' : w.flag('sela') ? 'hanap' : 'una'),
    talks: {
      una: {
        say: [
          'sela: Luz? ...Ay, hindi. Ikaw pala, Isko. Kamukha mo siya pag nasa likod mo ang ilaw.',
          'isko: Lola Sela, saan po ’yung Radyo Hiraya?',
          'sela: Sa Hiraya. Sa amin. Bago gumuho ang bundok.',
          'sela: Gabi-gabi, boses ng nanay mo ang nagpapauwi sa mga tao. “Uwi na kayo, luto na ang kanin.” Kahit ’yung mga walang kanin, umuuwi.',
          'isko: ...Hindi ko na po maalala ang boses niya.',
          'sela: Nasa tainga mo pa ’yon, iho. Natabunan lang.',
          'isko: Paano po pumunta roon?',
          'sela: May mapa akong iginuhit. Lagi kong dala. Kaso... wala ang salamin ko. Puro ulap ang nakikita ko.',
          'isko: Saan n’yo po huling hinubad?',
          'sela: Nagdasal ako rito. Tapos umupo ako roon sa hintayan ng sasakyan. Pinunasan ko, dumating si Berto, nagkuwento... mahaba.',
        ],
        then: (w) => {
          w.set('sela');
          w.log('sela');
        },
        go: (w) => (w.has('salamin') ? 'bigay' : undefined),
      },
      hanap: { say: ['sela: Doon sa hintayan ng sasakyan, iho. Doon ko yata pinunasan ang salamin.'] },
      bigay: {
        say: [
          'isko: Lola, ito po. Naiwan n’yo sa waiting shed.',
          'sela: Ay. Ayan. May mukha ka na ulit.',
          'sela: Ito ang mapa. Bukid, gubat, ilog, tapos ang tulay. Pagkatapos ng tulay, akyat lang nang akyat.',
          'sela: Bakit mo hinahanap ang Hiraya, iho?',
        ],
        then: (w) => {
          w.drop('salamin');
          w.set('sela-salamin');
        },
        choices: [
          { text: 'Nandoon po yata si Tatay. Hindi pa siya umuuwi.', go: 'totoo' },
          { text: 'Para po sa project sa eskuwela.', go: 'iwas' },
        ],
      },
      totoo: {
        say: [
          'sela: ...Umakyat siyang mag-isa? Matigas talaga ang ulo ng batang ’yon.',
          'sela: Ipapaalam ko kay Dolor. Pero kilala kita. Anak ka ng nanay mo. Nasa daan ka na bago pa ako makatayo.',
        ],
        then: (w) => w.decide('sinabi', 'sela'),
        go: 'mapa',
      },
      iwas: {
        say: ['sela: Project.', 'isip: Matagal niya akong tiningnan. Malinaw na kasi ang mata niya.', 'sela: ...Sige.'],
        go: 'mapa',
      },
      mapa: {
        say: ['sela: Pag may kulang na tabla ang tulay, huwag kang tatawid. Sundan mo ang ilog pababa. Mangako ka.', 'isko: Promise po.'],
        then: (w) => {
          w.set('sela-tapos');
          w.give('mapa');
          w.read('mapa');
        },
      },
      ulit: { say: ['sela: Mag-ingat ka, iho. At pag narinig mo ulit si Luz, ikumusta mo ako.'] },
    },
  },

  dolor: {
    start: (w) => (w.flag('dolor') ? 'ulit' : 'una'),
    talks: {
      una: {
        say: [
          'dolor: Isko. Wala kang pasok?',
          'isko: Sem break po, Kap. Bukas po ba ang daan papuntang Hiraya?',
          'dolor: Sarado. May harang, at may dahilan. Malambot ang lupa pag umuulan, at umulan buong gabi.',
          'dolor: Dalawampu’t dalawang pamilya ang inilikas namin mula roon. Ayoko nang umakyat para maghanap ng bata.',
          'dolor: Bakit mo naitanong?',
        ],
        then: (w) => {
          w.set('dolor');
          w.log('dolor');
        },
        choices: [
          { text: 'Nandoon po si Tatay. Kahapon pa po siya umalis.', go: 'totoo' },
          { text: 'Wala lang po.', go: 'iwas' },
        ],
      },
      totoo: {
        say: [
          'isip: Ibinaba niya ang ballpen.',
          'dolor: Kahapon pa. At ngayon mo lang... hindi. Tama na nagsabi ka.',
          'dolor: Iikot kami sa kalsada ng munisipyo. Aabutin kami ng gabi. Kukuha ako ng mga tao at ilaw.',
          'dolor: Dito ka lang, Isko. Utos ’yan.',
          'isko: ...Opo.',
          'isip: Alam naming dalawa na mahina ang “opo” na ’yon.',
        ],
        then: (w) => w.decide('sinabi', 'dolor'),
      },
      iwas: { say: ['dolor: “Wala lang.” Hmm.', 'dolor: Kung may problema, dito ang pinto, Isko. Hindi sa bundok.'] },
      ulit: {
        say: ['dolor: Sarado pa rin ang harang, Isko.'],
        choices: [
          { text: 'Kap, nasa Hiraya po si Tatay. Hindi pa umuuwi.', go: 'totoo', if: (w) => !told(w) },
          { text: 'Opo, Kap.' },
        ],
      },
    },
  },

  junjun: {
    start: (w) => (w.flag('trangka') ? 'ulit' : w.has('bola') ? 'bigay' : w.flag('junjun') ? 'hanap' : 'una'),
    talks: {
      una: {
        say: [
          'junjun: Uy, Isko! Laro tayo! Ay. Wala pala akong bola.',
          'junjun: Napunta sa likod ng bahay na hindi matapos-tapos. May multo raw do’n.',
          'isko: Walang multo do’n.',
          'junjun: E ’di ikaw kumuha!',
        ],
        then: (w) => w.set('junjun'),
        go: (w) => (w.has('bola') ? 'bigay' : undefined),
      },
      hanap: { say: ['junjun: Nasa likod no’ng bahay na puro hollow blocks. Ingat sa multo!'] },
      bigay: {
        say: [
          'isko: O, bola mo. Semento lang ang multo.',
          'junjun: Astig!',
          'isko: Jun, paano buksan ’yung harang papuntang bukid?',
          'junjun: ’Yung kay Kap? Madali lang. Iangat mo ’yung trangka, tapos itulak mo sa baba. Do’n kami dumadaan pag may gagamba.',
          'junjun: Teka, aakyat ka? Bakit?',
        ],
        then: (w) => {
          w.drop('bola');
          w.set('trangka');
          w.log('junjun');
        },
        choices: [
          { text: 'Nasa itaas si Tatay. Hindi pa umuuwi.', go: 'totoo' },
          { text: 'Manghuhuli lang ng gagamba.', go: 'iwas' },
        ],
      },
      totoo: {
        say: [
          'junjun: ...Seryoso? Sama ako.',
          'isko: Hindi. Pag madilim na at wala pa ako, sabihin mo kay Kap.',
          'junjun: Sige. Promise. Pero bumalik ka, ha. Wala akong kalaro.',
        ],
        then: (w) => w.decide('sinabi', 'junjun'),
      },
      iwas: { say: ['junjun: Daya, hindi mo ’ko sinama! Hulihin mo ’yung malaki, ha!'] },
      ulit: { say: ['junjun: Iangat, tapos itulak sa baba. Kaya mo ’yan!'] },
    },
  },

  baby: {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'isko: Ate Baby, dumaan po ba rito si Tatay kahapon?',
          'baby: Hindi ko napansin, Isko. Nagwawalis ako kahapon. Nagwawalis din ako ngayon. Hindi nauubos ang dahon.',
          'baby: Subukan mo kay Aling Nena. Alam niya kahit ’yung hindi pa nangyayari.',
        ],
      },
    },
  },
  kanor: {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'isko: Mang Kanor! Nakita n’yo po ba si Tatay?',
          'kanor: Kahapon. Kumaway, may dalang lubid. Hindi ko naitanong kung saan pupunta.',
          'kanor: Dapat pala nagtanong ako, ’no?',
          'isko: Okay lang po.',
          'kanor: Pag nakita mo siya, sabihin mo, ayos na ulit ang radyo ko. Salamat kamo.',
        ],
      },
    },
  },

  panel: {
    start: (w) => (w.flag('panel-deck') ? 'deck-na' : w.flag('panel-ilaw') ? 'ilaw-na' : 'simula'),
    talks: {
      simula: {
        say: ['isip: Tatlong switch. ILAW. DECK. TRANSMITTER.'],
        choices: [
          { text: 'ILAW', go: 'ilaw' },
          { text: 'DECK', go: 'bagsak' },
          { text: 'TRANSMITTER', go: 'bagsak' },
          { text: 'Mamaya na' },
        ],
      },
      ilaw: {
        say: ['isip: Kumurap ang bombilya, tapos nagliwanag.'],
        then: (w) => {
          w.set('panel-ilaw');
          w.sound('click');
        },
        go: 'ilaw-na',
      },
      'ilaw-na': {
        say: ['isip: Bukas na ang ILAW.'],
        choices: [
          { text: 'DECK', go: 'deck' },
          { text: 'TRANSMITTER', go: 'bagsak' },
          { text: 'Mamaya na' },
        ],
      },
      deck: {
        say: ['isip: Umugong ang tape deck.'],
        then: (w) => {
          w.set('panel-deck');
          w.sound('click');
        },
        go: 'deck-na',
      },
      'deck-na': {
        say: ['isip: ILAW, DECK. Isa na lang.'],
        choices: [{ text: 'TRANSMITTER', go: 'lahat' }, { text: 'Mamaya na' }],
      },
      lahat: {
        say: ['isip: Umilaw ang mga metro. Laging huli ang transmitter. Opo, Nay.'],
        then: (w) => {
          w.set('panel');
          w.sound('unlock');
        },
      },
      bagsak: {
        say: ['isip: TSAK! Namatay lahat. Mali ang ayos. May paalala yata si Nanay tungkol dito.'],
        then: (w) => {
          w.set('panel-ilaw', false);
          w.set('panel-deck', false);
          w.sound('locked');
        },
      },
    },
  },

  'tape-log': {
    start: () => 'log',
    talks: {
      log: {
        say: [
          'isip: Umikot ang tape. Kaluskos. Tapos may umubo.',
          'tatay: Ayan, umiilaw pa. ...Lunes, alas-tres ng hapon. Si Ramon Salazar ito. Wala namang makikinig, pero laging sinasabi ni Luz, itala mo.',
          'tatay: Bumigay ang tulay pagkatawid ko. Walang masama sa akin. Pero hindi na ako makakababa roon.',
          'tatay: Huling patak na ito ng gasolina. Dadalhin ko ang maliit na transmitter sa kubo sa itaas. Mas malakas ang signal doon.',
          'tatay: Tuwing alas-sais, tatawag ako sa bahay. Umaga at gabi. Hindi ko pa naaayos ang radyo roon, kaya baka kaluskos lang ang marinig niya.',
          'tatay: Isko, anak. Kung kaluskos lang ako... ako pa rin ’yon.',
          'isip: ’Yung radyo sa sala. Alas-sais ng umaga.',
          'isip: Siya ’yon. Siya pala ’yon.',
        ],
        then: (w) => {
          w.log('tape');
          w.music('alaala');
        },
        go: 'nanay',
      },
      nanay: {
        say: [
          'isip: May naiwan pa sa dulo ng tape. Mas luma.',
          'nanay: ...at bago tayo magpaalam, binabati ko si Isko, na ayaw matulog hangga’t hindi ako umuuwi. Anak, pauwi na si Nanay.',
          'nanay: At sa lahat ng nasa bukid pa, nasa ilog, nasa daan: uwi na kayo, luto na ang kanin. Ito si Luz, Radyo Hiraya.',
          'isip: Ganun pala.',
          'isip: Mas mababa kaysa sa naaalala ko. Parang laging nakangiti.',
        ],
        then: (w) => {
          w.log('boses');
          w.set('tape-narinig');
        },
      },
    },
  },
  'tape-paaralan': {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'nanay: Mga bata, umupo na kayo sa tabi ng radyo. Ang kuwento natin ngayon, tungkol sa pagong na ayaw umuwi.',
          'nanay: “Bakit pa ako uuwi,” sabi ng pagong, “dala ko naman ang bahay ko.” Sagot ng nanay niya, “Oo nga, anak. Pero wala ako riyan sa loob.”',
          'isip: Pinatugtog ko ulit nang isang beses.',
        ],
        then: (w) => w.set('narinig-paaralan'),
      },
    },
  },
  'tape-kapilya': {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'nanay: Maligayang Pasko, Hiraya! Malamig, madulas ang daan, at sunog ang bibingka ni Ramon. Pero kumpleto tayo.',
          'isip: May tumatawa sa likod. Si Tatay ’yon. Hindi ko pa siya naririnig na tumawa nang ganun.',
        ],
        then: (w) => w.set('narinig-kapilya'),
      },
    },
  },

  tawag: {
    start: () => 'una',
    talks: {
      una: {
        say: [
          'isip: Alas-sais na. Pinindot ko ang pulang switch at hinawakan ang mikropono ni Nanay.',
          'isko: Hello? ...Hello po? Si Isko ’to. Tay?',
          'radyo: ...',
          'radyo: ...',
          'tatay: ...Isko? Isko! Nasaan ka?',
          'isko: Nasa istasyon po.',
          'tatay: Nasa ist... Mag-isa ka?',
        ],
        choices: [
          { text: 'Opo. Hinahanap kita.', go: 'hanap' },
          { text: 'Kasama ko po ’yung flashlight mo.', go: 'ilaw' },
        ],
      },
      hanap: { say: ['tatay: ...Anak.'], go: 'binti' },
      ilaw: { say: ['isip: May tunog na parang tawa. O hikbi. Mahirap malaman sa radyo.'], go: 'binti' },
      binti: {
        say: [
          'tatay: Nadulas ako kagabi. Nabali ang binti ko. Buhay ako, may bubong ako, may tubig-ulan. Pero hindi ako makalakad.',
          'tatay: Huwag ka nang umakyat. Madilim na.',
          'isko: Kita ko po ’yung ilaw n’yo mula rito.',
          'tatay: ...Matigas ang ulo mo.',
          'isko: Mana lang po.',
          'tatay: Sundan mo ang mga poste. Huwag kang tatakbo. Lalakasan ko ang lampara.',
        ],
        then: (w) => {
          w.set('tawag');
          w.log('sagot');
          w.think('ilaw-itaas');
        },
      },
    },
  },

  tatay: {
    start: () => 'kita',
    talks: {
      kita: {
        say: ['isko: Tay.', 'tatay: Isko.', 'isip: Matagal na walang nagsalita. Ulan lang sa pawid.', 'tatay: Ang lamig ng kamay mo. Halika rito.'],
        go: (w) => (w.has('dyaket') ? 'dyaket' : w.has('tubig') ? 'tubig' : 'linggo'),
      },
      dyaket: {
        say: ['isko: Suot ko ’yung jacket mo.', 'tatay: Kita ko. Malapit nang magkasya.'],
        go: (w) => (w.has('tubig') ? 'tubig' : 'linggo'),
      },
      tubig: {
        say: ['isko: May tubig ako. Saka pandesal, galing kay Aling Nena.', 'tatay: Inilista na naman niya ’yan, ’no?'],
        then: (w) => {
          w.drop('tubig');
          w.drop('tinapay');
        },
        go: 'linggo',
      },
      linggo: {
        say: [
          'tatay: Nung Linggo...',
          'tatay: Hindi ako galit sa ’yo. Natakot ako. Nung sinabi mong hindi mo na maalala ang boses niya, napansin kong ako rin pala. Hindi ko na rin marinig.',
        ],
        choices: [
          { text: 'Bakit hindi mo sinabi?', go: 'bakit' },
          { text: 'Ang sakit nung sinabi mo.', go: 'sakit' },
          { text: '(Umupo lang sa tabi niya.)', go: 'tabi' },
        ],
      },
      bakit: {
        say: ['tatay: Kasi ako ang tatay. Akala ko, ako dapat ang nakakaalala.', 'isko: Puwede namang tayong dalawa.'],
        then: (w) => w.decide('linggo', 'bakit'),
        go: 'sorry',
      },
      sakit: {
        say: ['tatay: Alam ko. Nakalista nga.', 'isko: Nakita ko. Nasa dulo.', 'tatay: Dapat nasa una.'],
        then: (w) => w.decide('linggo', 'sakit'),
        go: 'sorry',
      },
      tabi: {
        say: ['isip: Umupo ako sa tabi niya. Inakbayan niya ako. Amoy panghinang at ulan.'],
        then: (w) => w.decide('linggo', 'tabi'),
        go: 'sorry',
      },
      sorry: {
        say: [
          'tatay: Sorry, anak.',
          'isko: Sorry din po.',
          'isko: Narinig ko siya, Tay. Sa tape.',
          'tatay: ...Ano’ng sabi?',
          'isko: Uwi na raw tayo. Luto na ang kanin.',
          'isip: Tumawa siya. Tapos umiyak. Puwede palang sabay ’yon.',
        ],
        then: (w) => {
          w.set('natagpuan');
          w.log('natagpuan');
          w.music('uwi');
        },
        go: (w) => (told(w) ? 'may-ilaw' : 'wala-pa'),
      },
      'may-ilaw': {
        say: ['isko: Tay, tingnan mo. Sa baba.', 'tatay: Mga ilaw?', 'isko: Nagsabi po ako ng totoo.'],
        then: (w) => w.set('mga-ilaw'),
      },
      'wala-pa': {
        say: [
          'tatay: May pinagsabihan ka ba na aakyat ka?',
          'isko: ...Wala po.',
          'tatay: Isko.',
          'isko: Alam ko po. Pareho lang tayo.',
          'tatay: ...Oo nga. Tatawag ako sa barangay hanggang may sumagot. Dito ka lang sa tabi ko.',
        ],
        then: (w) => w.set('magdamag'),
      },
    },
  },
  dating: {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'dolor: Ramon! Isko!',
          'berto: Sabi ko na nga ba! Sabi ko, nasa bundok ’yan!',
          'dolor: Ang sabi mo, nasa Maynila.',
          'berto: ...May bundok din sa Maynila.',
          'dolor: Sinabi kong dito ka lang, Isko.',
          'isko: Sorry po, Kap.',
          'dolor: ...Salamat at nagsabi ka. Kung hindi, bukas pa kami nandito.',
          'tatay: Isko. Uwi na tayo.',
        ],
        then: (w) => w.decide('wakas', 'lahat'),
      },
    },
  },
  umaga: {
    start: () => 'a',
    talks: {
      a: {
        say: [
          'isip: Buong gabi siyang tumatawag. “San Roque, San Roque, si Ramon ito.” Nung napagod siya, ako naman.',
          'isip: Nung nagliliwanag na, may sumagot.',
          'radyo: ...Ramon? Isko? Si Dolor ito. Diyan lang kayo. Aakyat na kami.',
          'tatay: Narinig mo ’yon?',
          'isko: Opo. Malinaw.',
          'tatay: Sa susunod, magsasabi tayo. Pareho.',
          'isko: Opo. Uwi na tayo, Tay.',
        ],
        then: (w) => w.decide('wakas', 'dalawa'),
      },
    },
  },

  'uwi-tatay': {
    start: (w) => (w.flag('radyo-ayos') ? 'pagkatapos' : 'una'),
    talks: {
      una: {
        say: ['tatay: Naikabit ko na ang huling turnilyo. Ikaw ang magbukas.', 'isko: Hindi ba sasabog?', 'tatay: Lumayo ka nang kaunti pagkatapos.'],
      },
      pagkatapos: { say: ['tatay: Halika na. Lalamig ang kanin.'] },
    },
  },
  'uwi-radyo': {
    start: (w) => (w.has('tape-paaralan') && w.has('tape-kapilya') ? 'boses' : 'isa'),
    talks: {
      boses: {
        say: [
          'isip: Kumaluskos muna. Tapos luminaw.',
          'nanay: Maligayang Pasko, Hiraya! Malamig, madulas ang daan, at sunog ang bibingka ni Ramon.',
          'tatay: Hindi sunog ’yon. Tostado.',
          'nanay: ...uwi na kayo, luto na ang kanin. Ito si Luz.',
          'isip: Walang nagsalita. Pero hindi tulad ng dati. Ngayon, nakikinig kami.',
        ],
        then: (w) => {
          w.set('radyo-ayos');
          w.set('may-boses');
          w.music('uwi');
        },
      },
      isa: {
        say: [
          'isip: Kumaluskos muna. Tapos luminaw.',
          'nanay: ...uwi na kayo, luto na ang kanin. Ito si Luz, Radyo Hiraya.',
          'tatay: May mga naiwan pang tape sa itaas. Sa paaralan. Sa kapilya.',
          'isko: Babalikan natin pag magaling ka na.',
          'tatay: Magpapaalam muna tayo kay Kapitan.',
        ],
        then: (w) => {
          w.set('radyo-ayos');
          w.music('uwi');
        },
      },
    },
  },
  hapunan: {
    start: () => 'a',
    talks: {
      a: {
        say: ['tatay: O, kain na.', 'isko: Tay, tatlo ’yung plato.', 'tatay: Oo. Gusto ko lang.', 'isko: ...Ako rin.'],
        then: (w) => w.finish(),
      },
    },
  },
};
