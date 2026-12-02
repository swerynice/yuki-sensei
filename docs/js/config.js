// Public config. The publishable key is meant to be public: tables are locked, only the yuki_* functions are callable.
export const SUPABASE_URL = 'https://qfzelctlpfhbcitiobpw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_IFG6oTrrVj8p4x3DLumsvg_Qg6XSpaq';
export const GEMINI_MODEL = 'gemini-3.8-live';
// Google's built-in voices. Kore = the voice Yuki always had.
export const VOICES = [
  ['Kore', 'Kore – weiblich, klar (Standard, so wie bisher)'],
  ['Aoede', 'Aoede – weiblich, locker'],
  ['Leda', 'Leda – weiblich, jung'],
  ['Zephyr', 'Zephyr – weiblich, hell'],
  ['Puck', 'Puck – männlich, gut gelaunt'],
  ['Charon', 'Charon – männlich, ruhig'],
  ['Fenrir', 'Fenrir – männlich, energisch'],
];
