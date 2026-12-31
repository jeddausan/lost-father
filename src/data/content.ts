import type { LevelId } from '../world/levels';

export interface ItemDef {
  name: string;
  description: string;
  /** Using it up: the button's label and what Isko thinks. */
  use?: { label: string; thought: string };
}
export interface DocumentDef {
  title: string;
  kind: 'note' | 'photo' | 'map';
  body: string[];
  /** What Isko writes in his journal after seeing it. */
  journal: string;
}

export const ITEMS: Record<string, ItemDef> = {
  flashlight: { name: 'Flashlight ni Tatay', description: 'Yung bakal na lagi niyang dala pag brownout. May tape sa hawakan kasi nabagsak ko dati.' },
  'susi-aparador': { name: 'Maliit na susi', description: 'Nasa dulo ng drawer, sa ilalim ng mga turnilyo. Sa aparador ito ni Tatay.' },
  bag: { name: 'Bag ko', description: 'Pang-eskuwela. Tinanggal ko muna ang mga libro.' },
  dyaket: { name: 'Jacket ni Tatay', description: 'Lampas sa kamay ko ang manggas. Amoy panghinang.' },
  programa: { name: 'Programa ng Radyo Hiraya', description: 'Maliit na papel na nakaipit sa loob ng aparador. Nakasulat ang pangalan ni Nanay.' },
  tinapay: { name: 'Pandesal', description: 'Apat, nasa supot. Mainit pa nung ibinigay ni Aling Nena.', use: { label: 'Kumain ng isa', thought: 'kain-tinapay' } },
  tubig: { name: 'Bote ng tubig', description: 'Dating bote ng softdrinks. Puno hanggang leeg.' },
  salamin: { name: 'Salamin ni Lola Sela', description: 'May mantsa pa ng daliri ang isang lente.' },
  mapa: { name: 'Mapa ni Lola Sela', description: 'Bukid, gubat, ilog, tulay, Hiraya. Iginuhit niya noong lumikas sila.' },
  bola: { name: 'Bola ni Junjun', description: 'Kalbo na, pero tumatalbog pa.' },
  lubid: { name: 'Lubid ni Tatay', description: 'Bago pa, kulay dilaw. Ito yung binili niya kay Aling Nena.' },
  kawayan: { name: 'Mga putol na kawayan', description: 'Mabigat, pero kaya kong hilahin. Kailangan ko ng tatlo.' },
  gasolina: { name: 'Galon ng gasolina', description: 'Mga kalahati pa. Dumidikit sa kamay ang amoy.' },
  piyus: { name: 'Piyus', description: 'Buo pa ang manipis na alambre sa loob. Itinuro sa akin ni Tatay kung paano tumingin.' },
  'tape-log': { name: 'Tape na may petsang Lunes', description: 'Sulat-kamay ni Tatay ang nasa label. Kahapon lang ito.' },
  'tape-paaralan': { name: 'Tape: Kuwentong Pambata', description: 'Galing sa paaralan. Boses ni Nanay ang nakasulat sa label.' },
  'tape-kapilya': { name: 'Tape: Simbang Gabi', description: 'Nakabalot sa plastik, nasa altar. May petsa ng huling Pasko nila sa Hiraya.' },
};

export const DOCUMENTS: Record<string, DocumentDef> = {
  'sulat-tatay': {
    title: 'Sulat ni Tatay',
    kind: 'note',
    body: [
      'Lunes ng umaga',
      'Isko,',
      'May kukunin lang ako. Babalik ako bago maghapunan. May kanin sa kaldero, may itlog sa paminggalan.',
      'Pag umulan, kunin mo ang jacket sa aparador. Nasa drawer nito ang susi, sa ilalim ng mga turnilyo.',
      "'Wag mong bubuksan ang likod ng radyo ha.",
      'Tatay',
    ],
    journal: 'Lunes pa ang sulat ni Tatay. Bago maghapunan daw siya babalik. Martes na ngayon.',
  },
  litrato: {
    title: 'Litrato',
    kind: 'photo',
    body: ['Si Tatay, hawak ang radyong pula. Ako yung malabo. Gumalaw kasi ako. Si Nanay ang kumuha nito, kaya wala siya.'],
    journal: 'Wala si Nanay sa litrato kasi siya ang may hawak ng kamera. Lagi siyang ganun.',
  },
  listahan: {
    title: 'Listahan ni Tatay',
    kind: 'note',
    body: ['Mga aayusin', 'bisagra ng gate', 'bisikleta ni Isko (preno sa harap)', 'radyo', 'radyo ulit', 'mag-sorry kay Isko nung Linggo'],
    journal: 'May listahan si Tatay sa aparador. Yung huli, hindi naman yun nadadaan sa turnilyo.',
  },
  programa: {
    title: 'Programa',
    kind: 'note',
    body: ['RADYO HIRAYA', 'Sitio Hiraya, sa itaas ng San Roque', 'Tuwing alas-sais ng gabi', '“Uwi Na Kayo”', 'kasama si Luz Salazar', '(Sa likod, sulat ni Tatay: Nandoon pa ang mga tape.)'],
    journal: 'May programa si Nanay sa Radyo Hiraya. Sabi ni Tatay sa likod, nandoon pa ang mga tape. Doon siguro siya pumunta.',
  },
  mapa: {
    title: 'Mapa ni Lola Sela',
    kind: 'map',
    body: ['San Roque. Bukid. Gubat. Ilog. Tulay. Hiraya.', 'Sa gilid: “Kung sira ang tulay, sundan ang ilog pababa. May mababaw na tawiran.”'],
    journal: 'Binigyan ako ni Lola Sela ng mapa. Bukid, gubat, ilog, tulay, tapos akyat papuntang Hiraya.',
  },
  abiso: {
    title: 'Abiso ng barangay',
    kind: 'note',
    body: ['ABISO', 'Bawal umakyat sa Sitio Hiraya. Malambot pa ang lupa at luma na ang tulay.', 'Inilikas na ang lahat ng 22 pamilya. Wala nang tao sa itaas.', 'Kap. D. Dolor'],
    journal: 'Sabi sa abiso, wala nang tao sa Hiraya. Dalawampu’t dalawang pamilya ang bumaba.',
  },
  likas: {
    title: 'Basang papel',
    kind: 'note',
    body: ['Kay sinumang makakita nito,', 'Dito kami nagpalipas ng gabi pagbaba. Labing-isa kami, pati si Lola Sela. Walang nasaktan sa amin.', 'Nauna si Ramon na may dalang ilaw. Binalikan niya kaming lahat, isa-isa.', 'Salamat, Ramon.'],
    journal: 'Noong gumuho ang bundok, binalikan daw ni Tatay ang lahat, isa-isa. Hindi niya iyon kinuwento sa akin.',
  },
  paalala: {
    title: 'Paalala sa istasyon',
    kind: 'note',
    body: [
      'PAGBUKAS NG ISTASYON',
      '1. Gasolina sa generator. Nasa kapilya ang reserba, tuyo roon.',
      '2. Tingnan ang piyus. Pag pundi, may ekstra si Ma’am Cora sa mesa niya.',
      '3. Sa panel: ILAW muna, tapos DECK. TRANSMITTER ang huli. Laging huli, Ramon!',
      'Luz',
    ],
    journal: 'May paalala si Nanay sa istasyon: gasolina sa kapilya, piyus sa mesa ng titser, at sa panel, laging huli ang transmitter.',
  },
};

/** Journal entries that do not come from a document. */
export const LOGS: Record<string, string> = {
  'dalawang-plato': 'Dalawa ang plato sa mesa. Hindi nagalaw ang kanya.',
  kalendaryo: 'Noong Linggo ang anibersaryo ni Nanay. Sinabi ko kay Tatay na hindi ko na maalala ang boses niya. Hindi na kami nag-usap pagkatapos.',
  radyo: 'Alas-sais ng umaga, kumaluskos ang radyo. May ritmo, parang may nagsasalita sa ilalim ng tubig. Tapos nawala.',
  nena: 'Bumili si Tatay ng lubid at baterya kay Aling Nena kahapon ng umaga.',
  berto: 'Sigurado si Mang Berto na nasa Maynila si Tatay. Pero naglakad daw si Tatay papuntang bukid. Walang bus sa bukid.',
  sela: 'Hindi mahanap ni Lola Sela ang salamin niya. Nagdasal daw siya, tapos umupo kung saan naghihintay ng sasakyan.',
  dolor: 'Sarado ang daan paakyat, sabi ni Kapitan Dolor.',
  junjun: 'Itinuro ni Junjun kung paano buksan ang harang: iangat ang trangka, itulak sa baba.',
  kubol: 'Tumigil si Tatay sa kubol. May balat ng bateryang binili niya kahapon.',
  tanda: 'Pinunit ni Tatay ang tuwalya niya at itinali sa mga puno. Para makabalik siya. O para masundan siya.',
  siga: 'May pinagsigaan sa gubat. Malamig na ang abo.',
  tulay: 'Bumigay ang tulay. Nakatali pa ang lubid ni Tatay sa poste. Nasa kabila ang mga bakas niya.',
  tawid: 'Nakatawid ako. Tatlong kawayan, isang lubid. Tama si Tatay, ang buhol ang mahalaga.',
  tape: 'Si Tatay ang kumakaluskos sa radyo tuwing alas-sais. Tumatawag siya sa bahay. Tumatawag siya sa akin.',
  boses: 'Narinig ko si Nanay.',
  sagot: 'Sumagot si Tatay. Nabali ang binti niya. Nasa kubo siya sa itaas ng istasyon, sa may ilaw.',
  natagpuan: 'Nahanap ko si Tatay.',
};

export const OBJECTIVES: Record<string, string> = {
  'bahay-hanap': 'Hanapin si Tatay sa bahay',
  'bahay-bakas': 'Alamin kung saan siya pumunta',
  'bahay-aparador': 'Buksan ang aparador ni Tatay',
  'bahay-radyo': 'Pakinggan ang radyo sa sala',
  'bahay-gamit': 'Kunin ang bag at ang flashlight',
  'bahay-alis': 'Lumabas sa gate at hanapin si Tatay',
  'sr-tanong': 'Magtanong sa mga tao tungkol kay Tatay',
  'sr-sela': 'Kausapin si Lola Sela sa kapilya',
  'sr-salamin': 'Hanapin ang salamin ni Lola Sela',
  'sr-ibalik': 'Ibalik kay Lola Sela ang salamin niya',
  'sr-daan': 'Alamin kung paano buksan ang harang sa bukid',
  'sr-alis': 'Dumaan sa harang papuntang bukid',
  'gb-bukid': 'Sundan ang daan sa bukid',
  'gb-tanda': 'Sundan ang mga telang itinali ni Tatay',
  'gb-tulay': 'Hanapin ang tulay sa mapa',
  'gb-kawayan': 'Sundan ang ilog pababa at mag-ipon ng kawayan',
  'gb-tawid': 'Gumawa ng tawiran sa mababaw na bahagi ng ilog',
  'gb-muhon': 'Umakyat papuntang Sitio Hiraya',
  'hy-istasyon': 'Hanapin ang istasyon ng Radyo Hiraya',
  'hy-kuryente': 'Paandarin ang generator',
  'hy-panel': 'Buksan ang kuryente sa panel, sa tamang ayos',
  'hy-tape': 'Patugtugin ang tape na may petsang Lunes',
  'hy-tawag': 'Tumawag gamit ang transmitter',
  'hy-akyat': 'Umakyat sa kubo sa itaas ng istasyon',
  'tk-akyat': 'Sundan ang mga poste papunta sa ilaw',
  'tk-tatay': 'Lapitan si Tatay',
  'tk-hintay': 'Samahan si Tatay',
  'uwi-radyo': 'Buksan ang radyo',
  'uwi-mesa': 'Umupo sa mesa',
};

/** Isko's thoughts. Several lines follow one another. */
export const THOUGHTS: Record<string, string[]> = {
  gising: ['Umaga na.', 'Hindi ko siya narinig na umuwi.'],
  'tawag-tatay': ['Tay?', '...', 'Tay, gising na ako.'],
  plato: ['Dalawang plato. Kumain na ako kagabi nung antok na antok na ako.', 'Yung kanya, malinis pa.'],
  kaldero: ['Malamig na ang kanin.'],
  'kama-tatay': ['Hindi nagulo ang kama niya.', 'Hindi siya natulog dito.'],
  'silya-tatay': ['Upuan ni Tatay. Walang umuupo rito pag nandito siya. Wala ring umuupo pag wala siya.'],
  kalendaryo: ['Yung may bilog, nung Linggo. Tatlong taon na si Nanay.', 'Sinabi ko kay Tatay na hindi ko na maalala ang boses niya.', '“Tama na, Isko.” Yun lang ang sinabi niya.'],
  orasan: ['Mag-aalas-sais pa lang.'],
  'orasan-huli': ['Lampas alas-sais na.'],
  altar: ['Nay, kung alam mo kung nasaan siya... sabihan mo naman ako.'],
  tokador: ['Suklay ni Nanay. Hindi ito ginagalaw ni Tatay, pero walang alikabok.'],
  drowing: ['Drowing ko nung Grade 2. Tatlo pa kami rito. Mas malaki ang radyo kaysa sa bahay.'],
  trak: ['Ginawa ni Tatay galing sa lata ng sardinas. Tumatakbo pa.'],
  'radyo-sira': ['Radyo ni Tatay. Tatlong buwan na niyang inaayos.', 'Kaluskos lang ang lumalabas.'],
  'radyo-tunog': ['May tunog. Kaluskos lang... pero may ritmo.', 'Parang may nagsasalita na nasa ilalim ng tubig.', 'Ayun. Nawala na.', 'Alas-sais. Radyo Hiraya. Nandoon siguro si Tatay.'],
  'radyo-hudyat': ['Ano yun? Galing sa sala.'],
  'di-pa-handa': ['Hindi pa ako puwedeng umalis. Hindi ko pa alam kung saan siya hahanapin.'],
  'kulang-gamit': ['Kailangan ko ng bag at flashlight. Baka gabihin ako.'],
  alis: ['Hahanapin ko siya. Uuwi kami bago maghapunan.'],
  gulay: ['Mga tanim ni Nanay. Si Tatay na ang nagdidilig. Sobra lagi ang tubig.'],
  bahay: ['Mamaya na ako uuwi. Kasama na si Tatay.'],
  poso: ['Ang lamig ng tubig.'],
  'sayang-salamin': ['May salamin sa upuan. Kay Lola Sela yata ito.'],
  'bola-nakita': ['Ayun ang bola. Walang multo. Semento lang.'],
  harang: ['Nakatrangka. “BAWAL UMAKYAT. Kap. Dolor.”'],
  'harang-mapa': ['Kaya ko nang buksan. Pero hindi ko pa alam ang daan pagkatapos nito.'],
  trangka: ['Iangat ang trangka, tapos itulak sa baba...', 'Ayan.'],
  kapilya: ['Dito kami nagsisindi ng kandila para kay Nanay.'],
  'abiso-hall': ['May mga abiso sa pader. Yung isa, tungkol sa Hiraya.'],
  tricycle: ['Tricycle ni Mang Berto. Mas malakas ang radyo kaysa sa makina.'],
  bukid: ['Dito kami dumadaan ni Tatay pag nanghuhuli ng tutubi. Hindi kami lumalampas sa kubol.'],
  kubol: ['Balat ng baterya. Bago pa. Kay Aling Nena ito galing.', 'Tumigil siya rito.'],
  kalabaw: ['Hello, Kalabaw. May nakita ka bang Tatay?'],
  'pasok-gubat': ['Dito na nagsisimula ang gubat.', 'Matanda na ako para matakot.', '...Medyo.'],
  'tanda-1': ['Tuwalya ni Tatay! Pinunit niya at itinali sa puno.'],
  'tanda-2': ['Isa pa. Doon siya dumaan.'],
  'tanda-3': ['Pangatlo. Umuulan na siguro nung itinali niya ito. Mahigpit ang buhol.'],
  siga: ['Nagsiga siya rito. May lata pa ng kape.', 'Malamig na.'],
  kulog: ['Malayo pa yung kulog. Isa, dalawa, tatlo, apat... malayo pa.'],
  tulay: ['Ang tulay...', 'Putol. Pero nakatali pa ang lubid ni Tatay sa poste.', 'May bakas ng bota sa kabila. Nakatawid siya. Nakatawid siya bago bumigay.', 'Sabi ni Lola Sela, sundan ang ilog pababa.'],
  'tulay-pangako': ['Nangako ako kay Lola Sela. Hindi ako tatawid dito.'],
  agos: ['Ang lakas ng agos! Dito muna ako sa gilid.'],
  'kawayan-1': ['May mga putol na kawayan. Puwede itong pantawid. Kailangan ko ng tatlo.'],
  'kawayan-2': ['Dalawa na.'],
  'kawayan-3': ['Tatlo. Kasya na ito.'],
  'tawid-kulang': ['Mababaw rito, pero malakas pa rin ang agos. Kung may mailalatag akong kawayan...'],
  'tawid-lubid': ['May kawayan na ako, pero kailangan ko ng pantali.', 'Yung lubid ni Tatay... nakatali pa sa tulay.'],
  'tawid-gawa': ['Dalawang ikot, isang hila, isang buhol. Ganyan ang turo ni Tatay.', 'Ayan. Huwag titingin sa baba.'],
  troso: ['May natumbang puno. Bagong putol ang mga sanga. Dito siya dumaan.'],
  tanawin: ['Kita rito ang San Roque. Ang liit ng bahay namin.'],
  muhon: ['Sitio Hiraya.', 'Dito nakatira si Nanay bago ako ipanganak.'],
  hiraya: ['Ang tahimik.', 'Dati raw, dalawampu’t dalawang pamilya ang nakatira rito.'],
  guho: ['Bahay ito dati. May nakasabit pang hanger.'],
  'kapilya-lubog': ['Hanggang bintana ang lupa. Kailangan kong yumuko nang kaunti.'],
  pisara: ['“Ang ating sitio ay ang ating tahanan.” May tisa pa sa sahig.'],
  'antena-wala': ['Ang taas. Si Tatay ang umaakyat dito dati, sabi ni Nanay. Nakapikit daw siya.'],
  'istasyon-dilim': ['Madilim. Walang kuryente.', 'May bakas ng putik sa sahig. Sapatos ni Tatay ito.'],
  'deck-patay': ['Tape deck. Patay. Kailangan ng kuryente.'],
  'deck-walang-tape': ['Umuugong lang. Kailangan ng tape.'],
  'transmitter-patay': ['Transmitter. Patay. Kailangan ng kuryente.'],
  'panel-patay': ['Walang kuryenteng dumarating dito. Sa generator muna.'],
  'transmitter-mamaya': ['Pakikinggan ko muna ang tape na iniwan niya.'],
  'mic': ['Mikropono ni Nanay. May marka pa ng lipstick.'],
  'poster': ['“Radyo Hiraya: Boses ng Bundok.” Drowing ni Nanay ito. Kilala ko ang mga ibon niya.'],
  'gen-kulang': ['Walang laman ang tangke, at pundi ang piyus.'],
  'gen-gasolina': ['Ayan, may gasolina na. Yung piyus na lang.'],
  'gen-piyus': ['Napalitan ko na ang piyus. Gasolina na lang ang kulang.'],
  'gen-andar': ['Isang hila... dalawa...', 'Umandar!'],
  'ilaw-itaas': ['May ilaw sa itaas. Doon siya.'],
  'daan-itaas': ['May daan paakyat sa likod ng istasyon. Pero hindi ko pa alam kung ano ang nandoon.'],
  akyat: ['Mga poste. Sundan ko lang ang mga poste.'],
  pagod: ['Ang sakit na ng paa ko.', 'Kaunti na lang.'],
  dulas: ['Dito siguro siya nadulas. Ang haba ng bakas sa putik.'],
  'ilaw-malapit': ['Nakikita ko na siya.'],
  umaga: ['Hindi kami natulog. Binilang namin ang mga ilaw sa San Roque hanggang isa-isa silang namatay.'],
  'uwi-gising': ['Dalawang linggo na kaming nakauwi.', 'Maingay ulit ang bahay.'],
  'uwi-tricycle': ['Libre na raw ang sakay ko habang-buhay, sabi ni Mang Berto. Hindi siya nasa Maynila, e.'],
  'uwi-kama': ['Magulo na ulit ang kama niya.'],
  'uwi-listahan': ['Binura na niya yung huli sa listahan.'],
  'kain-tinapay': ['Kumagat ako ng isa. Yung tatlo, kay Tatay.'],
};

export const CHAPTERS: Record<LevelId, { chapter: number; heading: string; title: string; line: string }> = {
  bahay: { chapter: 1, heading: 'Kabanata 1', title: 'Ang Bahay na Walang Laman', line: 'Martes ng umaga. Umulan buong gabi.' },
  'san-roque': { chapter: 2, heading: 'Kabanata 2', title: 'San Roque', line: 'May nakakita siguro sa kanya.' },
  gubat: { chapter: 3, heading: 'Kabanata 3', title: 'Lampas ng Gubat', line: 'Bukid, gubat, ilog, tulay.' },
  hiraya: { chapter: 4, heading: 'Kabanata 4', title: 'Sitio Hiraya', line: 'Malapit nang mag-alas-sais.' },
  itaas: { chapter: 5, heading: 'Kabanata 5', title: 'Si Tatay', line: 'Sundan ang mga poste. Huwag tatakbo.' },
  uwi: { chapter: 5, heading: 'Pagkatapos', title: 'Uwi', line: 'Makalipas ang dalawang linggo.' },
};

export const ENDINGS = {
  lahat: { title: 'Kasama ang Lahat', body: 'Nagsabi ka ng totoo, kaya may umakyat para sa inyo.' },
  dalawa: { title: 'Tayong Dalawa', body: 'Kayong dalawa lang ang nagbantay hanggang mag-umaga.' },
  boses: 'Narinig ulit ng bahay ang boses ni Nanay.',
  tape: 'May dalawa pang tape na naiwan sa Hiraya.',
  close: 'Nakauwi na sila.',
};

/** Names of people and things as they appear in prompts. */
export const NAMES = {
  nena: 'Aling Nena', berto: 'Mang Berto', sela: 'Lola Sela', dolor: 'Kapitan Dolor', junjun: 'Junjun', baby: 'Ate Baby', kanor: 'Mang Kanor', tatay: 'Tatay',
  aparador: 'aparador', paminggalan: 'paminggalan', gate: 'gate', harang: 'harang',
  aparadorLocked: 'Nakakandado. Itinatago ni Tatay ang susi.',
};
/** Prompts for one-off actions. */
export const DO = {
  tingnan: (what: string) => `Tingnan ang ${what}`,
  basahin: (what: string) => `Basahin ang ${what}`,
  sulat: 'sulat', litrato: 'litrato', listahan: 'listahan', programa: 'programa', abiso: 'abiso', papel: 'basang papel', paalala: 'paalala',
  plato: 'mga plato', kaldero: 'kaldero', kama: 'kama ni Tatay', silya: 'silya ni Tatay', kalendaryo: 'kalendaryo', orasan: 'orasan', altar: 'altar',
  tokador: 'tokador', drowing: 'drowing', trak: 'trak-trakan', radyo: 'radyo', halaman: 'mga halaman', poso: 'poso', tricycle: 'tricycle', bakas: 'mga bakas', kalabaw: 'kalabaw',
  tela: 'tela', siga: 'pinagsigaan', tulay: 'tulay', troso: 'natumbang puno', muhon: 'muhon', guho: 'guho', pisara: 'pisara', antena: 'antena', mic: 'mikropono', poster: 'poster',
  makinig: 'Makinig sa radyo', buksanRadyo: 'Buksan ang radyo', kunin: (what: string) => `Kunin ang ${what}`,
  uminom: 'Maghilamos sa poso', lubid: 'Kalagin ang lubid', kawayan: 'Kumuha ng kawayan', tawid: 'Ilatag ang kawayan', generator: 'Paandarin ang generator', gasolina: 'Lagyan ng gasolina', piyus: 'Palitan ang piyus',
  bahay: 'bahay', tapeDeck: 'tape deck', transmitterIto: 'transmitter',
  panel: 'Buksan ang panel', deck: 'Patugtugin ang tape', transmitter: 'Tumawag', tumabi: 'Tumabi kay Tatay', upo: 'Umupo sa mesa', trangka: 'Iangat ang trangka',
  itemFlashlight: 'flashlight', itemSusi: 'susi', itemBag: 'bag', itemDyaket: 'jacket ni Tatay', itemSalamin: 'salamin', itemBola: 'bola', itemGasolina: 'galon', itemPiyus: 'piyus', itemTape: 'tape',
};
