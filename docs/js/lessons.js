// Curriculum: spoken travel Japanese, beginner → confident tourist.
// Romaji only (no kana/kanji). Explanations in English.
// Each lesson = one scenario with "chunks" (whole phrases) + one small grammar idea.

export const phases = [
  { id: 1, title: 'Survival Basics', target: 'Dec 2026 – Jan 2027' },
  { id: 2, title: 'Food & Restaurants', target: 'Feb – Mar 2027' },
  { id: 3, title: 'Getting Around', target: 'Apr – May 2027' },
  { id: 4, title: 'Shopping & Hobbies', target: 'Jun – Jul 2027' },
  { id: 5, title: 'Talking with People', target: 'Aug – Sep 2027' },
  { id: 6, title: 'Emergencies & Final Prep', target: 'Sep – Oct 2027' },
];

export const lessons = [
  // ───────── Phase 1: Survival Basics ─────────
  {
    id: 1, phase: 1, title: 'Greetings & Magic Words',
    scenario: 'You walk into a small shop in Tokyo in the afternoon. Greet the clerk, thank them, and say goodbye.',
    grammar: 'Japanese drops "I/you" a lot. Politeness comes from the ending -masu / desu and from gozaimasu.',
    phrases: [
      ['konnichiwa', 'hello / good afternoon'],
      ['ohayou gozaimasu', 'good morning (polite)'],
      ['konbanwa', 'good evening'],
      ['arigatou gozaimasu', 'thank you (polite)'],
      ['sumimasen', 'excuse me / sorry / thanks for the trouble'],
      ['hai / iie', 'yes / no'],
      ['onegaishimasu', 'please (when asking for something)'],
      ['daijoubu desu', "I'm fine / no thanks / it's OK"],
      ['sayounara / ja, mata', 'goodbye / see you'],
    ],
  },
  {
    id: 2, phase: 1, title: 'Introducing Yourself',
    scenario: 'You meet a Japanese person at a bar. Introduce yourself: name, where you are from, that you speak a little Japanese.',
    grammar: 'X wa Y desu = "X is Y". wa marks the topic. Japanese has no L – names with L use R (Ali → "Ari").',
    phrases: [
      ['hajimemashite', 'nice to meet you (first time)'],
      ['___ desu', "I'm ___ (your name)"],
      ['Doitsu kara kimashita', 'I came from Germany'],
      ['Doitsu-jin desu', "I'm German"],
      ['yoroshiku onegaishimasu', 'nice to meet you / please treat me well'],
      ['Nihongo wa sukoshi dake hanasemasu', 'I speak only a little Japanese'],
      ['o-namae wa nan desu ka?', "what's your name?"],
      ['ryokou de kimashita', 'I came for a trip'],
    ],
  },
  {
    id: 3, phase: 1, title: '"I Don\'t Understand" Toolkit',
    scenario: 'A station worker speaks too fast. Ask them to repeat, slow down, or switch to English, and ask how to say a word.',
    grammar: 'ka at the end = question mark. kudasai = "please give me / please do".',
    phrases: [
      ['wakarimasen', "I don't understand"],
      ['wakarimashita', 'I understood / got it'],
      ['mou ichido onegaishimasu', 'once more, please'],
      ['yukkuri onegaishimasu', 'slowly, please'],
      ['Eigo de daijoubu desu ka?', 'is English OK?'],
      ['___ wa Nihongo de nan desu ka?', 'how do you say ___ in Japanese?'],
      ['chotto matte kudasai', 'please wait a moment'],
      ['kaite kudasai', 'please write it down (e.g. on your phone)'],
    ],
  },
  {
    id: 4, phase: 1, title: 'Numbers & Prices',
    scenario: 'At a market stall you ask prices and understand the answer in yen.',
    grammar: 'Numbers stack: 25 = ni-juu-go. 100 hyaku, 1000 sen, 10,000 man (!). 3000 = san-zen, 300 = san-byaku, 600 = rop-pyaku, 800 = hap-pyaku.',
    phrases: [
      ['ichi, ni, san, yon, go', '1, 2, 3, 4, 5'],
      ['roku, nana, hachi, kyuu, juu', '6, 7, 8, 9, 10'],
      ['hyaku / sen / ichi-man', '100 / 1,000 / 10,000'],
      ['ikura desu ka?', 'how much is it?'],
      ['sen go-hyaku en desu', "it's 1,500 yen"],
      ['takai desu ne', "that's expensive, huh"],
      ['yasui!', 'cheap!'],
    ],
  },
  {
    id: 5, phase: 1, title: 'This, That & Asking for Things',
    scenario: 'In a bakery you point at items and buy them, ask what something is, and ask if they have something.',
    grammar: 'kore (this, near me) / sore (that, near you) / are (over there). X o kudasai = "X, please". X wa arimasu ka = "do you have X?"',
    phrases: [
      ['kore o kudasai', 'this one, please'],
      ['sore o futatsu kudasai', 'two of those, please'],
      ['kore wa nan desu ka?', 'what is this?'],
      ['___ wa arimasu ka?', 'do you have ___?'],
      ['arimasen', "we don't have it / there isn't"],
      ['hitotsu, futatsu, mittsu', 'one, two, three (things)'],
      ['ijou desu', "that's all"],
    ],
  },
  {
    id: 6, phase: 1, title: 'At the Konbini',
    scenario: 'You buy an onigiri, a drink and a bento at 7-Eleven. The clerk asks the standard questions fast.',
    grammar: 'You mostly need to UNDERSTAND the clerk. Answer with hai, onegaishimasu or daijoubu desu.',
    phrases: [
      ['fukuro wa irimasu ka?', '(clerk) do you need a bag?'],
      ['atatamemasu ka?', '(clerk) shall I heat it up?'],
      ['o-hashi wa otsukai desu ka?', '(clerk) will you use chopsticks?'],
      ['pointo kaado wa omochi desu ka?', '(clerk) do you have a points card?'],
      ['kaado de onegaishimasu', 'by card, please'],
      ['genkin de', 'with cash'],
      ['reshiito wa daijoubu desu', "I don't need the receipt"],
    ],
  },

  // ───────── Phase 2: Food & Restaurants ─────────
  {
    id: 7, phase: 2, title: 'Entering a Restaurant',
    scenario: 'You and your friend enter an izakaya. The staff greets you and asks how many people.',
    grammar: 'Counting people: hitori (1), futari (2), san-nin (3), yo-nin (4). Staff shouts "irasshaimase!" = welcome, no reply needed.',
    phrases: [
      ['irasshaimase!', '(staff) welcome!'],
      ['nanmei-sama desu ka?', '(staff) how many people?'],
      ['futari desu', 'two people'],
      ['kochira e douzo', '(staff) this way, please'],
      ['Eigo no menyuu wa arimasu ka?', 'do you have an English menu?'],
      ['yoyaku shite imasen', "we don't have a reservation"],
      ['dono gurai machimasu ka?', 'how long is the wait?'],
    ],
  },
  {
    id: 8, phase: 2, title: 'Ordering Food',
    scenario: 'You order dishes and drinks, ask for a recommendation and call the waiter.',
    grammar: 'X o hitotsu onegaishimasu = one X, please. X to Y = X and Y. Call staff with "sumimasen!"',
    phrases: [
      ['sumimasen!', '(to call the waiter) excuse me!'],
      ['go-chuumon wa o-kimari desu ka?', '(staff) are you ready to order?'],
      ['shoushou o-machi kudasai', '(staff) one moment, please'],
      ['osusume wa nan desu ka?', "what's your recommendation?"],
      ['kore to kore o onegaishimasu', 'this and this, please'],
      ['nama biiru o futatsu', 'two draft beers'],
      ['o-mizu o kudasai', 'water, please'],
      ['___ nuki de onegaishimasu', 'without ___, please'],
      ['oishii desu!', "it's delicious!"],
    ],
  },
  {
    id: 9, phase: 2, title: 'Allergies & Dietary Needs',
    scenario: 'Your friend has a peanut and shrimp allergy. You explain this clearly and ask whether a dish contains it.',
    grammar: 'X arerugii ga arimasu = has an X allergy. X ga taberaremasen = cannot eat X. X wa haitte imasu ka = does it contain X?',
    phrases: [
      ['tomodachi wa piinattsu arerugii ga arimasu', 'my friend has a peanut allergy'],
      ['watashi wa ebi arerugii ga arimasu', 'I have a shrimp allergy'],
      ['kore ni piinattsu wa haitte imasu ka?', 'does this contain peanuts?'],
      ['butaniku ga taberaremasen', "I can't eat pork"],
      ['arukooru wa nomimasen', "I don't drink alcohol"],
      ['totemo abunai desu', "it's very dangerous (serious allergy)"],
      ['ebi, kani, tamago, gyuunyuu, komugi, soba, nattsu', 'shrimp, crab, egg, milk, wheat, buckwheat, nuts'],
    ],
  },
  {
    id: 10, phase: 2, title: 'Paying & Thanking',
    scenario: 'After dinner you ask for the bill, split it, pay by card and thank the staff on the way out.',
    grammar: 'Fixed phrases. gochisousama deshita = "thank you for the meal", said when leaving.',
    phrases: [
      ['o-kaikei onegaishimasu', 'the bill, please'],
      ['betsubetsu de onegaishimasu', 'separately, please'],
      ['issho de', 'together (one bill)'],
      ['zenbu de ___ en desu', "(staff) that's ___ yen altogether"],
      ['kaado wa tsukaemasu ka?', 'can I use a card?'],
      ['gochisousama deshita', 'thank you for the meal'],
      ['oishikatta desu', 'it was delicious'],
    ],
  },
  {
    id: 11, phase: 2, title: 'Ramen, Sushi & Street Food',
    scenario: 'At a ramen shop with a ticket machine and custom options, then at a conveyor-belt sushi place.',
    grammar: 'Adjective before noun: karai raamen = spicy ramen. ~mo = also.',
    phrases: [
      ['kono kikai no tsukaikata ga wakarimasen', "I don't know how to use this machine"],
      ['oomori de', 'large portion'],
      ['men wa katame de', 'firm noodles, please'],
      ['karai desu ka?', 'is it spicy?'],
      ['wasabi nuki de', 'without wasabi'],
      ['kore mo onegaishimasu', 'this one too, please'],
      ['onaka ga ippai desu', "I'm full"],
    ],
  },

  // ───────── Phase 3: Getting Around ─────────
  {
    id: 12, phase: 3, title: 'Asking for Directions',
    scenario: 'You are lost in Shibuya and ask a passer-by how to get to the station, a toilet, and your hotel.',
    grammar: 'X wa doko desu ka = where is X? Understand the answer: massugu (straight), migi (right), hidari (left), te-form + kudasai = "please do".',
    phrases: [
      ['sumimasen, eki wa doko desu ka?', 'excuse me, where is the station?'],
      ['toire wa doko desu ka?', 'where is the toilet?'],
      ['massugu itte kudasai', 'go straight, please'],
      ['migi ni magatte kudasai', 'turn right, please'],
      ['hidari / kado / shingou', 'left / corner / traffic light'],
      ['chikai desu ka? tooi desu ka?', 'is it near? is it far?'],
      ['aruite nan-pun gurai desu ka?', 'about how many minutes on foot?'],
    ],
  },
  {
    id: 13, phase: 3, title: 'Trains & Subway',
    scenario: 'You need to get from Tokyo station to Akihabara. Ask about platforms, transfers and whether this train goes there.',
    grammar: 'X made = to/until X. X ni ikimasu = goes to X. nan-bansen = which platform number.',
    phrases: [
      ['kono densha wa Akihabara ni ikimasu ka?', 'does this train go to Akihabara?'],
      ['Akihabara made ikura desu ka?', 'how much to Akihabara?'],
      ['nan-bansen desu ka?', 'which platform?'],
      ['norikae wa doko desu ka?', 'where do I transfer?'],
      ['tsugi wa ___ desu ka?', 'is the next one ___?'],
      ['tsugi no eki de norikaete kudasai', '(staff) change trains at the next station'],
      ['kippu o nakushimashita', 'I lost my ticket'],
    ],
  },
  {
    id: 14, phase: 3, title: 'Taxi',
    scenario: 'You take a taxi to your hotel, ask how long it takes and where to stop.',
    grammar: 'X made onegaishimasu = to X, please. koko de = here (at this place).',
    phrases: [
      ['___ made onegaishimasu', 'to ___, please'],
      ['kono juusho made onegaishimasu', 'to this address, please (show phone)'],
      ['dono gurai kakarimasu ka?', 'how long does it take?'],
      ['koko de tomete kudasai', 'please stop here'],
      ['isoide imasu', "I'm in a hurry"],
    ],
  },
  {
    id: 15, phase: 3, title: 'Hotel',
    scenario: 'Check in, ask for the Wi-Fi password, store luggage, and report a problem with the room.',
    grammar: '~te moraemasu ka = could you (do) for me? Very useful polite request.',
    phrases: [
      ['chekku-in onegaishimasu', 'check-in, please'],
      ['___ no namae de yoyaku shite imasu', 'I have a reservation under (name)'],
      ['nimotsu o azukatte moraemasu ka?', 'could you keep my luggage?'],
      ['Wai-Fai no pasuwaado wa nan desu ka?', "what's the Wi-Fi password?"],
      ['heya no eakon ga ugokimasen', "the room's AC doesn't work"],
      ['chekku-auto wa nan-ji desu ka?', 'what time is checkout?'],
    ],
  },

  // ───────── Phase 4: Shopping & Hobbies ─────────
  {
    id: 16, phase: 4, title: 'Shopping & Tax-Free',
    scenario: 'In a clothing store: browse, ask for another size or color, try something on, buy tax-free.',
    grammar: '~te mo ii desu ka = may I ~? (shichaku shite mo ii desu ka = may I try it on?)',
    phrases: [
      ['miteru dake desu', "I'm just looking"],
      ['shichaku shite mo ii desu ka?', 'may I try it on?'],
      ['hoka no iro wa arimasu ka?', 'do you have another color?'],
      ['motto ookii saizu wa arimasu ka?', 'do you have a bigger size?'],
      ['menzei dekimasu ka?', 'can I get tax-free?'],
      ['pasupooto o o-negai shimasu', '(staff) your passport, please'],
      ['kore ni shimasu', "I'll take this one"],
    ],
  },
  {
    id: 17, phase: 4, title: 'Pokémon Cards',
    scenario: 'At a Pokémon Center and a card shop in Akihabara: ask for booster packs, boxes, single cards, purchase limits and restocks.',
    grammar: 'X ga hoshii desu = I want X. ~tai desu = I want to ~ (kaitai desu = I want to buy).',
    phrases: [
      ['Pokemon kaado wa arimasu ka?', 'do you have Pokémon cards?'],
      ['kakuchou pakku o go-pakku kudasai', 'five booster packs, please'],
      ['bokkusu de kaitai desu', 'I want to buy a (whole) box'],
      ['hitori nan-ko made desu ka?', 'how many per person (limit)?'],
      ['urikire desu ka?', 'is it sold out?'],
      ['o-hitori-sama ikko made desu', '(staff) one per person'],
      ['tsugi no nyuuka wa itsu desu ka?', 'when is the next restock?'],
      ['kono kaado no shinguru wa arimasu ka?', 'do you have this card as a single?'],
    ],
  },
  {
    id: 18, phase: 4, title: 'Arcades, Anime Shops & Fun',
    scenario: 'At a Game Center and an anime shop: ask how a machine works, get change, ask where a figure section is.',
    grammar: 'doko ni arimasu ka = where is it (located)? ryougae = changing money (coins).',
    phrases: [
      ['ryougae-ki wa doko desu ka?', 'where is the change machine?'],
      ['kore wa dou yatte asobimasu ka?', 'how do you play this?'],
      ['figyua wa nan-kai desu ka?', 'which floor are the figures on?'],
      ['shashin o totte mo ii desu ka?', 'may I take a photo?'],
      ['sugoi!', 'amazing!'],
    ],
  },

  // ───────── Phase 5: Talking with People ─────────
  {
    id: 19, phase: 5, title: 'Small Talk',
    scenario: 'A friendly local starts chatting: where you are from, how long you stay, what you like about Japan.',
    grammar: 'X ga suki desu = I like X. dou desu ka = how is it?',
    phrases: [
      ['Nihon ga daisuki desu', 'I love Japan'],
      ['isshuukan imasu', "I'm staying for one week"],
      ['ramen ga suki desu', 'I like ramen'],
      ['nani ga osusume desu ka?', 'what do you recommend?'],
      ['Nihon wa nikai-me desu', "it's my second time in Japan"],
      ['shumi wa geemu desu', 'my hobby is games'],
    ],
  },
  {
    id: 20, phase: 5, title: 'Past & Plans',
    scenario: 'Tell someone what you did yesterday and what you will do tomorrow.',
    grammar: 'Past: -mashita (ikimashita = went). Negative: -masen. Tomorrow: ashita, yesterday: kinou.',
    phrases: [
      ['kinou nani o shimashita ka?', 'what did you do yesterday?'],
      ['kinou Asakusa ni ikimashita', 'yesterday I went to Asakusa'],
      ['ashita Kyouto ni ikimasu', "tomorrow I'll go to Kyoto"],
      ['tanoshikatta desu', 'it was fun'],
      ['mada itte imasen', "I haven't gone yet"],
    ],
  },
  {
    id: 21, phase: 5, title: 'Making Friends',
    scenario: 'At an izakaya you connect with locals: compliment, toast, exchange Instagram/LINE.',
    grammar: '~mashou = let\'s ~ (nomimashou = let\'s drink).',
    phrases: [
      ['kanpai!', 'cheers!'],
      ['issho ni nomimashou', "let's drink together"],
      ['Insuta yatte imasu ka?', 'do you use Instagram?'],
      ['LINE o koukan shimasen ka?', 'shall we exchange LINE?'],
      ['tanoshii desu ne', 'this is fun, right?'],
      ['mata aimashou', "let's meet again"],
    ],
  },

  // ───────── Phase 6: Emergencies ─────────
  {
    id: 22, phase: 6, title: 'Pharmacy & Feeling Sick',
    scenario: 'You have a headache and your friend has a stomach ache. Ask for medicine at a drugstore.',
    grammar: 'X ga itai desu = X hurts. atama (head), onaka (stomach), nodo (throat).',
    phrases: [
      ['atama ga itai desu', 'I have a headache'],
      ['onaka ga itai desu', 'my stomach hurts'],
      ['zutsuu-yaku wa arimasu ka?', 'do you have headache medicine?'],
      ['netsu ga arimasu', 'I have a fever'],
      ['kusuri no arerugii ga arimasu', 'I have a medicine allergy'],
    ],
  },
  {
    id: 23, phase: 6, title: 'Emergencies & Lost Items',
    scenario: 'Your friend has an allergic reaction / you lost your wallet. Get help fast.',
    grammar: 'Short and loud. kyuukyuusha = ambulance (call 119), keisatsu = police (110), kouban = police box.',
    phrases: [
      ['tasukete!', 'help!'],
      ['kyuukyuusha o yonde kudasai!', 'please call an ambulance!'],
      ['tomodachi ga arerugii hannou o okoshite imasu', 'my friend is having an allergic reaction'],
      ['saifu o nakushimashita', 'I lost my wallet'],
      ['kouban wa doko desu ka?', 'where is the police box?'],
      ['byouin ni ikitai desu', 'I want to go to a hospital'],
    ],
  },
  {
    id: 24, phase: 6, title: 'Final Mission: A Day in Tokyo',
    scenario: 'A full role-play mixing everything: hotel → train → lunch with allergies → Pokémon Center → izakaya with locals.',
    grammar: 'No new grammar — speed and confidence.',
    phrases: [],
  },
];

export function getLesson(id) {
  return lessons.find((l) => l.id === Number(id));
}
