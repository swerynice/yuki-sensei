// How a romaji phrase really SOUNDS in natural Tokyo Japanese – the spelling hides several things:
// 1. Whispered (devoiced) i/u between voiceless consonants: kimashita → kimash'ta, sukoshi → s'koshi, hitotsu → h'totsu
// 2. Final u of desu/masu: desu → des, onegaishimasu → onegaishimas
// 3. "ou" and "ei" are just long vowels: arigatou → arigatō, Eigo → Ēgo (not "o-u", "e-i")
// 4. n before b/m/p sounds like m: konbanwa → kombanwa
// Devoicing is "usually", not "always" (pitch accent can stop it) – both versions count as correct.

const VOICELESS = '(?:ch|sh|ts|k|s|t|h|f|p)';
const DEVOICE = new RegExp(`(?<=${VOICELESS})([iu])(?=(${VOICELESS}))`, 'gi');
const first = (s) => s[0].toLowerCase();

export function sounds(romaji) {
  return String(romaji).split(' / ').map(soundsOne).join(' / ');
}

function soundsOne(text) {
  let out = '';
  let last = 0;
  let prevEnd = -9;
  for (const m of text.matchAll(DEVOICE)) {
    const i = m.index;
    const onset = text.slice(Math.max(0, i - 2), i).match(/(ch|sh|ts|[kshtfp])$/i)[0];
    const next = m[2];
    // Two whispered vowels in a row are rare (only the first goes); "kikai", "sushi", "kitte" keep the vowel in writing.
    const sameSound = first(next) === first(onset) || (first(onset) === 's' && first(next) === 's');
    const geminate = text.slice(i + 1, i + 3).toLowerCase() === next.toLowerCase() + next.toLowerCase()[0];
    if (i - prevEnd <= 3 || sameSound || geminate) continue;
    out += text.slice(last, i) + "'";
    last = i + 1;
    prevEnd = i;
  }
  out += text.slice(last);
  return out
    .replace(/(de|ma)su\b/gi, '$1s')
    .replace(/ou/g, 'ō').replace(/Ou/g, 'Ō')
    .replace(/ei/g, 'ē').replace(/Ei/g, 'Ē')
    .replace(/n(?=-?[bmp])/g, 'm');
}

/** The "sounds like" version, or '' when it's said exactly as written. */
export function soundsHint(romaji) {
  const s = sounds(romaji);
  return s === romaji ? '' : s;
}
