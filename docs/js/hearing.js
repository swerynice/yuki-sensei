// "What did the student mean?" – the speech recogniser often writes nonsense for beginner Japanese
// ("Adidas" for "Ari desu", "よくできました" for "ryokou de kimashita"). Yuki herself hears the audio and is
// fine; only the on-screen text is wrong. Here we compare how the recognised text SOUNDS with the phrases
// Yuki is expecting right now, and if it's close enough we show the expected phrase instead.

import { sounds } from './pronounce.js';

// ───── kana → romaji ─────
const KANA = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko',
  さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to',
  な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo',
  ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n',
  が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo',
  だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo',
  ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゃ: 'ya', ゅ: 'yu', ょ: 'yo', ゎ: 'wa',
};

// ───── kanji words in the lessons (longest match wins) + common stems; unknown kanji become "*" ─────
const READINGS = Object.fromEntries(`
今日は:konnichiwa 今晩は:konbanwa お早う:ohayou 有難う:arigatou 有り難う:arigatou 御座います:gozaimasu 大丈夫:daijoubu
御願い:onegai お願い:onegai 願:nega 初めまして:hajimemashite 始めまして:hajimemashite 宜しく:yoroshiku
独逸:doitsu ドイツ人:doitsujin 日本人:nihonjin 日本語:nihongo 日本:nihon 英語:eigo 少し:sukoshi 話:hana 名前:namae
旅行:ryokou 来:ki 分か:waka 一度:ichido 待:ma 書:ka 下さい:kudasai 幾ら:ikura 高:taka 安:yasu
一つ:hitotsu 二つ:futatsu 三つ:mittsu 以上:ijou 有:a 無:na 袋:fukuro 要:i 温:atata 箸:hashi 使い方:tsukaikata 使:tsuka
持:mo 現金:genkin 何名様:nanmeisama 一人:hitori 二人:futari 予約:yoyaku 勧:susu 生:nama 水:mizu 抜:nu 美味し:oishi
友達:tomodachi 私:watashi 海老:ebi 入荷:nyuuka 入:hai 豚肉:butaniku 食:ta 飲:no 危:abu 蟹:kani 卵:tamago 牛乳:gyuunyuu
小麦:komugi 蕎麦:soba 会計:kaikei 別々:betsubetsu 一緒:issho 御馳走様:gochisousama ご馳走様:gochisousama 機械:kikai
大盛:oomori 麺:men 硬:kata 固:kata 辛:kara お腹:onaka 一杯:ippai 駅:eki 何処:doko 真っ直ぐ:massugu 旅:tabi 行:i
右:migi 曲:ma 左:hidari 角:kado 信号:shingou 近:chika 遠:too 歩:aru 何分:nanpun 電車:densha 秋葉原:akihabara
番線:bansen 乗り換え:norikae 乗換:norikae 次:tsugi 切符:kippu 住所:juusho 掛:ka 此処:koko 止:to 停:to 急:iso
荷物:nimotsu 預:azu 部屋:heya 動:ugo 何時:nanji 見:mi 試着:shichaku 他:hoka 色:iro 大き:ooki 免税:menzei 出来:deki
拡張:kakuchou 買:ka 何個:nanko 売り切れ:urikire 両替機:ryougaeki 両替:ryougae 遊:aso 何階:nankai 写真:shashin 撮:to
凄:sugo 大好き:daisuki 好き:suki 一週間:isshuukan 居:i 二回目:nikaime 趣味:shumi 昨日:kinou 浅草:asakusa
明日:ashita 京都:kyouto 楽:tano 未だ:mada 乾杯:kanpai 交換:koukan 会:a 頭痛薬:zutsuuyaku 頭:atama 痛:ita 熱:netsu
可愛い:kawaii 可愛:kawa 高い:takai 安い:yasui 綺麗:kirei 元気:genki 本当:hontou 寒:samu 暑:atsu 怖:kowa 甘:ama 長:naga 早:haya 速:haya
若:waka 赤:aka 白:shiro 黒:kuro 青:ao 新:atara 古:furu 多:oo 良:yo 悪:waru 静:shizu 狭:sema 広:hiro 重:omo 軽:karu
薬:kusuri 助:tasu 救急車:kyuukyuusha 呼:yo 反応:hannou 起:o 財布:saifu 交番:kouban 病院:byouin
何:nan 人:hito 前:mae 名:na 様:sama 方:kata 度:do 番:ban 回:kai 階:kai 個:ko 分:fun 時:ji 本:hon 日:hi 語:go 今:ima
手:te 紙:kami 考:kanga 女:onna 男:otoko 召:me 上:a 大:oo 小:chii 中:naka 気:ki 元:gen 学:gaku 生:sei 先:saki 国:kuni
一:ichi 二:ni 三:san 四:yon 五:go 六:roku 七:nana 八:hachi 九:kyuu 十:juu 百:hyaku 千:sen 万:man 円:en
`.trim().split(/\s+/).map((p) => p.split(':')));
const KANJI_KEYS = Object.keys(READINGS).sort((a, b) => b.length - a.length);
const MAX_KEY = KANJI_KEYS[0].length;

// Single capital letters are often the recogniser spelling out a sound ("R E" = "Ari").
const LETTER = { A: 'ei', B: 'bi', C: 'shi', D: 'di', E: 'i', F: 'efu', G: 'ji', H: 'ech', I: 'ai', J: 'jei', K: 'kei', L: 'eru',
  M: 'emu', N: 'enu', O: 'o', P: 'pi', Q: 'kyu', R: 'ar', S: 'esu', T: 'ti', U: 'yu', V: 'bi', W: 'dabuyu', X: 'ekusu', Y: 'wai', Z: 'zetto' };

const isKanji = (ch) => /\p{Script=Han}/u.test(ch);
const toHira = (ch) => (ch >= 'ァ' && ch <= 'ヶ' ? String.fromCharCode(ch.charCodeAt(0) - 0x60) : ch);

/** Any text (romaji, kana, kanji, mixed) → rough romaji. Unknown kanji → "*". */
export function toRomaji(text) {
  let s = String(text).replace(/\b([A-Z])\b/g, (_, c) => LETTER[c] + ' ');
  let out = '';
  for (let i = 0; i < s.length; ) {
    if (isKanji(s[i]) || /[ァ-ヶ]/.test(s[i])) {
      let hit = null;
      for (let n = Math.min(MAX_KEY, s.length - i); n > 0 && !hit; n--) if (READINGS[s.slice(i, i + n)]) hit = s.slice(i, i + n);
      if (hit) { out += READINGS[hit] + ' '; i += hit.length; continue; }
      if (isKanji(s[i])) { out += '*'; i++; continue; }
    }
    const ch = toHira(s[i]);
    const next = toHira(s[i + 1] || '');
    if (ch === 'っ') { i++; const nx = KANA[toHira(s[i] || '')] || ''; out += nx[0] && !'aeiou'.includes(nx[0]) ? nx[0] : ''; continue; }
    if (ch === 'ー') { const v = out.match(/[aeiou](?=[^a-z]*$)/); out += v ? v[0] : ''; i++; continue; }
    if (KANA[ch]) {
      let r = KANA[ch];
      if ('ゃゅょ'.includes(next) && next) {
        r = /^(shi|chi|ji)$/.test(r) ? r.slice(0, -1) + KANA[next].slice(1) : r.slice(0, -1) + KANA[next];
        i += 2;
      } else if ('ぁぃぅぇぉ'.includes(next) && next && r.length > 1) {
        r = r.slice(0, -1) + KANA[next];
        i += 2;
      } else i++;
      out += r;
      continue;
    }
    out += ch;
    i++;
  }
  // は as the particle "wa" in the fixed greetings
  return out.replace(/(konnichi|konban)ha/g, '$1wa');
}

/** Rough "how it sounds" key: same for "desu"/"des", "ou"/"o", "shi"/"si", "tte"/"te", "l"/"r" … */
export function soundKey(text) {
  return toRomaji(text)
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss').replace(/ı/g, 'i')
    .replace(/[^a-z*]/g, '')
    .replace(/sh/g, 's').replace(/ch/g, 't').replace(/ts/g, 't').replace(/dz/g, 'z').replace(/j/g, 'z')
    .replace(/f/g, 'h').replace(/l/g, 'r').replace(/v/g, 'b').replace(/c/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks')
    .replace(/w(?=o)/g, '')
    .replace(/ou/g, 'o').replace(/ei/g, 'e')
    .replace(/([aeiou])\1+/g, '$1')
    .replace(/su(?![aeiou])/g, 's')
    .replace(/([^aeiou*])\1+/g, '$1');
}

// Sounds a German/English speaker's recogniser confuses with each other → cheap substitution.
const CLOSE = ['rd', 'rl', 'dz', 'tz', 'hw', 'bp', 'bm', 'gk', 'dt', 'sz', 'mn', 'ie', 'ou', 'ao', 'ea', 'yi'];
const close = (a, b) => CLOSE.includes(a + b) || CLOSE.includes(b + a);

/**
 * Strict comparison key: only spelling variants that sound identical are merged (ou/oo → o, ei → e, uu → u,
 * whispered vowels like kimash'ta). Double consonants and different words stay different (kaite ≠ kaette).
 */
export function strictKey(text) {
  return toRomaji(text).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z']/g, '')
    .replace(/ou|oo/g, 'o').replace(/ei/g, 'e').replace(/uu/g, 'u');
}
// A Japanese recogniser "corrects" some lesson phrases into a common phrase that sounds almost the same.
// When the student was asked for the lesson phrase, these outputs mean they said it right.
const MISHEARD_AS = {
  ryokodekimashita: ['よくできました', 'yokudekimashita', 'よく出来ました'],
};
/** True if `heard` is exactly `phrase` (also accepting the natural whispered-vowel versions). */
export function saysExactly(heard, phrase, naturalForm) {
  const h = strictKey(heard).replace(/'/g, '');
  if (!h) return false;
  if (h === strictKey(phrase) || (naturalForm && h === strictKey(naturalForm).replace(/'/g, ''))) return true;
  return (MISHEARD_AS[strictKey(phrase)] || []).some((m) => strictKey(m) === h);
}

/** 0..1 similarity of two sound keys. "*" (unknown kanji) in `a` can stand for 0–4 sounds. */
export function similarity(a, b) {
  if (!a || !b) return 0;
  const n = a.length, m = b.length;
  const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1).fill(Infinity));
  D[0][0] = 0;
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= m; j++) {
      const d = D[i][j];
      if (d === Infinity) continue;
      if (i < n && a[i] === '*') {
        for (let k = 0; k <= 4 && j + k <= m; k++) D[i + 1][j + k] = Math.min(D[i + 1][j + k], d + 0.4);
        continue;
      }
      if (i < n) D[i + 1][j] = Math.min(D[i + 1][j], d + 1);
      if (j < m) D[i][j + 1] = Math.min(D[i][j + 1], d + 1);
      if (i < n && j < m) {
        const c = a[i] === b[j] ? 0 : close(a[i], b[j]) ? 0.5 : 1;
        D[i + 1][j + 1] = Math.min(D[i + 1][j + 1], d + c);
      }
    }
  }
  const len = Math.max(n, m);
  return Math.max(0, 1 - D[n][m] / len);
}

// Clearly German/English sentences are never "snapped" to Japanese.
const PLAIN = new Set(('i you he she it we they the a an is are was do does did what how why can could please thank thanks okay ok yes no ' +
  'my me and or but not this that came come from for trip ich du er sie es wir ihr das der die ein eine ist bin bist und oder aber nicht ' +
  'was wie warum kann bitte danke ja nein mein mich dich von nach noch mal nochmal sorry wait warte').split(' '));
function looksLikePlainSentence(text) {
  const words = text.toLowerCase().match(/[a-zäöüß']+/g) || [];
  if (words.length < 2 || /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(text)) return false;
  return words.filter((w) => PLAIN.has(w)).length >= Math.max(1, words.length / 3);
}

const clean = (p) => p.replace(/\([^)]*\)/g, '').replace(/[“”"„]/g, '').replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '');
const englishKey = (s) => clean(s).toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ').trim();
const ROMAJI = /^[A-Za-zāēīōū' ,-]+[?!]?$/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Build the candidate list for one student utterance.
 * phrases: [[romaji, english], …] the student might say; tutorText: what Yuki said just before.
 */
export function candidates(phrases, tutorText) {
  const tutor = ' ' + (tutorText || '').toLowerCase().replace(/[^a-z' ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  // "Mentioned" only counts near the end (her question) – not "Konnichiwa, Ali!" at the start of a long turn.
  const tail = (tutorText || '').split(/(?<=[.!?])\s+/).slice(-2).join(' ');
  const tutorRomaji = ' ' + soundKey(tail) + ' ';
  const list = [];
  const add = (text, expected) => {
    text = clean(text);
    if (!text || text.length < 2) return;
    const key = soundKey(text);
    if (key.length < 2) return;
    const old = list.find((c) => c.key === key);
    if (old) old.expected ||= expected;
    else list.push({ text, key, expected });
  };

  const quoted = (w) => new RegExp(`["“„']${esc(w)}["”“']`, 'i').test(tutorText || '');
  for (const [jp, en] of phrases) {
    const alts = jp.split(' / ');
    // "hai / iie" asked together ("yes" and "no") → the student may say both: "hai, iie".
    if (alts.length > 1 && !jp.includes('___')) {
      const ens = en.split(' / ').map(englishKey);
      add(alts.join(', '), ens.length > 1 && ens.every((e) => quoted(e) || (e.length > 3 && tutor.includes(' ' + e + ' '))));
    }
    for (const [k, alt] of alts.entries()) {
      if (alt.includes('___')) {
        // "___ desu" → find what Yuki filled in ("Ari desu").
        // The blank is a name/place → capitalised word(s) only ("Ari desu", not "wa ikura desu").
        const re = new RegExp(alt.replace(/[?!]/g, '').trim().split('___').map((x) => esc(x.trim())).join(' ?([A-Z][A-Za-z-]*(?: [A-Z][A-Za-z-]*)?) ?'));
        const m = (tutorText || '').match(re);
        if (m) { add(m[0], true); continue; }
        // Asked in English: 'How do you say "I'm Ari"?' → "Ari desu".
        const enRe = clean(en.split(' / ')[0]).split('___').map((x) => esc(x.trim()));
        if (enRe.length === 2 && enRe[0]) {
          const e = (tutorText || '').match(new RegExp(enRe[0] + ' ([A-Z][A-Za-z-]+)'));
          if (e) add(alt.replace('___', e[1]), true);
        }
        continue;
      }
      const meanings = en.split(' / ');
      const meaning = englishKey(meanings[alts.length === meanings.length ? k : 0]);
      // Yuki often writes the natural whispered form ("ryokō de kimash'ta") – that counts as mentioning it too.
      const mentioned = [alt, sounds(alt)].some((f) => soundKey(f).length > 3 && tutorRomaji.includes(soundKey(f)));
      const asked = (meaning.length > 3 && tutor.includes(' ' + meaning + ' ')) || (meaning.length > 1 && quoted(meaning));
      add(alt, mentioned || asked);
    }
  }
  // A gap prompt ("ryokou ___ kimashita", "sen go-hyaku ___ ___") still names the phrase she's after:
  // every phrase that fits around the blanks is expected.
  // English words in front ("It's ryokou ___ …") are skipped by trying every start word.
  for (const sentence of (tutorText || '').split(/[.!?:"“”„]+/)) {
    if (!/_{2,}/.test(sentence)) continue;
    const words = sentence.replace(/_{2,}/g, ' ___ ').trim().split(/[\s,]+/).filter(Boolean);
    for (let i = 0; i < words.length && words[i] !== '___'; i++) {
      const parts = words.slice(i).join(' ').split('___').map((x) => soundKey(x));
      if (parts.join('').length < 3) continue;
      const re = new RegExp('^' + parts.map(esc).join('.{1,12}') + '$');
      for (const [jp] of phrases) for (const alt of jp.split(' / ')) if (!alt.includes('___') && re.test(soundKey(clean(alt)))) add(alt, true);
    }
    if (words[0] === '___') {
      const parts = words.join(' ').split('___').map((x) => soundKey(x));
      const re = new RegExp('^' + parts.map(esc).join('.{1,12}') + '$');
      if (parts.join('').length >= 3) for (const [jp] of phrases) for (const alt of jp.split(' / ')) if (!alt.includes('___') && re.test(soundKey(clean(alt)))) add(alt, true);
    }
  }
  // Anything Yuki put in quotes that looks like romaji ("Hai, Doitsu kara kimashita").
  for (const m of (tutorText || '').matchAll(/["“„]([^"“”„]{2,60})["”“]/g)) {
    const q = clean(m[1]).replace(/[?!]$/, '');
    if (ROMAJI.test(q) && !looksLikePlainSentence(q)) add(clean(m[1]), true);
  }
  return list;
}

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u;

/** Does `text` contain something that sounds like `phrase` (sliding window over the sound key)? */
export function containsPhrase(text, phrase, min = 0.75) {
  const t = soundKey(text || ''), k = soundKey(phrase || '');
  if (!t || k.length < 3) return false;
  for (let len = Math.max(1, k.length - 2); len <= k.length + 2; len++) {
    for (let i = 0; i + len <= t.length || i === 0; i++) if (similarity(k, t.slice(i, i + len)) >= min) return true;
  }
  return false;
}

// Yuki's recall questions: "How do you say …?", "What about … in Japanese?", "Wie sagt man …?"
const RECALL = /how do you say|how would you say|in japanese|what about|what's the word|auf japanisch|wie sagt man|was heißt/i;

/**
 * Yuki asks a recall question and then says the answer herself in the same breath
 * ("What about "how much is it?" in Japanese? Ikura desu ka?"). Returns the number (0-based) of the
 * question mark after which she gives the answer away, or -1. Not a giveaway: a phrase she already said
 * IN the question (listening game "obasan? obaasan?", "What does ikura desu ka mean?"), or English/German
 * talk after the question ("Take your time.").
 */
export function givesAnswerAway(text, phrases) {
  const marks = [...String(text || '').matchAll(/[?？]/g)].map((m) => m.index);
  for (const [n, idx] of marks.entries()) {
    if (/^\s*["”“'’]/.test(text.slice(idx + 1))) continue; // "how much is it?" – a quoted question, not hers
    const question = text.slice(0, idx + 1);
    const after = text.slice(idx + 1).trim();
    if (!after) continue;
    const first = after.split(/(?<=[.!?。！？])\s*/)[0];
    const fresh = (p) => !containsPhrase(question, p, 0.8);
    // a) the phrase her question asks for (by its meaning) shows up after the question
    for (const c of candidates(phrases, question)) {
      if (c.expected && fresh(c.text) && containsPhrase(after, c.text)) return n;
    }
    if (!RECALL.test(question.split(/(?<=[.!?])\s+/).pop())) continue;
    // b) after a recall question, the next bit is Japanese script or as a whole a known phrase
    if (JAPANESE.test(first)) return n;
    if (looksLikePlainSentence(first)) continue;
    for (const [jp] of phrases) {
      for (const alt of jp.split(' / ')) {
        if (alt.includes('___') || !fresh(alt)) continue;
        const a = soundKey(alt), f = soundKey(first);
        if (a.length >= 3 && f.length >= 3 && similarity(a, f) >= 0.75) return n;
      }
    }
  }
  return -1;
}

/**
 * Returns { text, snapped } – the expected phrase (romaji) if the recognised text sounds like it.
 * Otherwise Japanese script is turned into romaji when possible (the student doesn't read kana/kanji).
 */
export function interpret(heard, phrases, tutorText, { confirmed = false } = {}) {
  // confirmed = Yuki said it was right ("Spot on!") → she heard the expected phrase, so even a poor
  // transcript ("Hi, Andy" for "hai, iie") may be replaced by it – but only by an expected phrase.
  const raw = String(heard || '').trim();
  // Several sentences (e.g. the phrase said twice because Yuki didn't answer) → check each one.
  const parts = raw.split(/(?<=[.!?。？！])\s*/).map((p) => p.trim()).filter((p) => p.replace(/[.!?。？！\s]/g, ''));
  if (parts.length > 1) {
    const rs = parts.map((p) => interpret(p, phrases, tutorText, { confirmed }));
    if (rs.some((r) => r.snapped)) {
      return {
        text: rs.map((r) => r.text.replace(/[.。]$/, '')).join('. '), snapped: true,
        score: Math.max(...rs.map((r) => r.score || 0)), expected: rs.some((r) => r.expected),
      };
    }
  }
  const fallback = () => {
    if (!JAPANESE.test(raw)) return { text: raw, snapped: false };
    const r = toRomaji(raw).replace(/[。、]/g, (p) => (p === '、' ? ', ' : '. ')).replace(/\s+/g, ' ').trim();
    return r.includes('*') || JAPANESE.test(r) ? { text: raw, snapped: false } : { text: r, snapped: false, romaji: true };
  };
  if (!raw || raw === '…' || (!confirmed && looksLikePlainSentence(raw))) return { text: raw, snapped: false };
  const key = soundKey(raw);
  if (key.replace(/\*/g, '').length < 2) return fallback();
  // "R E -" = the recogniser gave up halfway → compare with the start of each phrase only.
  const cut = /[-–…]\s*$/.test(raw);
  let best = null;
  for (const c of candidates(phrases, tutorText)) {
    const loose = confirmed && c.expected;
    const target = cut ? c.key.slice(0, Math.max(key.length + 1, 3)) : c.key;
    const ratio = key.length / target.length;
    // Much longer than the phrase = they said more than that (e.g. "konnichiwa, hai, iie") – don't cut it down.
    if (ratio < (loose ? 0.3 : 0.4) || ratio > (loose ? 2 : 1.5)) continue;
    const score = similarity(key, target);
    // Only clear look-alikes are replaced – "mou ichido kudasai" must NOT become "… onegaishimasu".
    // Phrases Yuki didn't just ask for (old cards, other lessons) only when it's almost exactly that –
    // otherwise a price answer "Go en desu" heard as "Ai desu" turns into the old intro "Ari desu".
    let need = loose ? 0.35 : c.expected ? 0.75 : 0.92;
    // Several unknown kanji ("**いですね") can stand for almost anything – "可愛いですね" (kawaii) must not
    // turn into "takai desu ne" and look as if it was recognised right.
    if (!loose && (key.match(/\*/g) || []).length >= 2) need = Math.max(need, 0.97);
    // A clean Japanese transcript (all kanji known) is a real, different word – not accent noise like "Adidas".
    else if (!loose && JAPANESE.test(raw) && !key.includes('*')) need = Math.max(need, 0.88);
    if (score >= need && (!best || score + (c.expected ? 0.1 : 0) > best.score + (best.expected ? 0.1 : 0))) best = { ...c, score };
  }
  if (!best) return fallback();
  return { text: best.text, snapped: true, score: best.score, expected: !!best.expected };
}
