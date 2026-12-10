// "Second ear": the browser's own speech recognition, locked to Japanese only.
// Gemini's recogniser listens for Japanese AND German/English at once, so an accented "Arigatou" can come out
// as "Adidas". This ear can only answer in Japanese and gives several guesses per utterance, which the app
// compares with the phrase Yuki is expecting (see hearing.js).
// Works in Chrome/Edge (desktop) and Safari; on phones it may clash with the main microphone, so it's opt-in there.

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const STORE = 'yuki-ear';
const isPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

export const earSupported = !!SR;
export function earEnabled() {
  if (!SR) return false;
  const v = localStorage.getItem(STORE);
  return v ? v === 'on' : !isPhone;
}
export function setEarEnabled(on) { localStorage.setItem(STORE, on ? 'on' : 'off'); }

export class JapaneseEar {
  /**
   * isBlocked(): true while Yuki's voice is coming out of the speakers – what the ear hears then is her, not the student.
   * Entries: { alts: [text…], onset: ms, final: bool } – updated live; read them with since().
   */
  constructor(isBlocked) {
    this.isBlocked = isBlocked;
    this.entries = [];
    this.byIndex = new Map();
    this.running = false;
    this.failures = 0;
  }

  start() {
    if (!SR || this.running) return;
    this.running = true;
    this.open();
  }

  /**
   * While Yuki speaks the ear is switched OFF completely (not just ignored): the Japanese recogniser can
   * deliver her "Konnichiwa" seconds later, after she's done, and it would look like the student said it.
   */
  pause() {
    if (this.paused || !this.running) return;
    this.paused = true;
    clearTimeout(this.reopenTimer);
    try { this.rec?.abort(); } catch {}
    this.rec = null;
  }

  resume() {
    if (!this.paused || !this.running) return;
    this.paused = false;
    this.open();
  }

  open() {
    if (!this.running || this.paused) return;
    const rec = new SR();
    rec.lang = 'ja-JP';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    this.byIndex = new Map();
    rec.onresult = (e) => {
      if (this.rec !== rec) return; // late result from a recogniser that was switched off
      this.failures = 0;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        let entry = this.byIndex.get(i);
        if (!entry) {
          // Started while Yuki was audible → it's (at least partly) her voice; ignore the whole chunk.
          entry = { alts: [], onset: Date.now(), final: false, blocked: this.isBlocked() };
          this.byIndex.set(i, entry);
          if (!entry.blocked) this.entries.push(entry);
        }
        entry.alts = Array.from(res, (a) => a.transcript.trim()).filter(Boolean);
        entry.final = res.isFinal;
      }
      const cutoff = Date.now() - 60000;
      this.entries = this.entries.filter((x) => x.onset > cutoff);
    };
    rec.onerror = (e) => {
      // No mic access for the ear / not allowed on this device → switch it off for this session, the app works without it.
      if (['not-allowed', 'service-not-allowed', 'audio-capture', 'language-not-supported'].includes(e.error)) this.running = false;
      else if (e.error !== 'no-speech' && e.error !== 'aborted') this.failures++;
    };
    // Chrome ends recognition after a while of silence – just reopen it (with a pause if it keeps failing).
    rec.onend = () => {
      if (!this.running || this.paused || this.rec !== rec) return;
      if (this.failures > 5) { this.running = false; return; }
      this.reopenTimer = setTimeout(() => this.open(), this.failures ? 1000 * this.failures : 100);
    };
    try { rec.start(); this.rec = rec; } catch { this.running = false; }
  }

  /** All guesses for speech that began after `t` (ms timestamp). */
  since(t) {
    return this.entries.filter((x) => x.onset > t);
  }

  stop() {
    this.running = false;
    try { this.rec?.abort(); } catch {}
    this.rec = null;
    this.entries = [];
  }
}
