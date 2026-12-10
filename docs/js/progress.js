// Progress + spaced repetition (Leitner boxes). Lives in memory, saved to the account after each change.
import { api } from './api.js';

const INTERVALS = [0, 1, 3, 7, 14, 30, 60];
export let data = blank();

function blank() {
  return { settings: { origin: '', voice: 'Kore' }, sessions: [], lessons: {}, cards: [] };
}

export function setData(d) {
  data = { ...blank(), ...(d || {}) };
  data.settings = { ...blank().settings, ...(data.settings || {}) };
}

let saveTimer;
export function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => api.save(data).catch((e) => console.error('save failed', e)), 400);
}
export const persistNow = () => api.save(data);

const pad = (n) => String(n).padStart(2, '0');
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => localDay(new Date());
function addDays(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return localDay(d);
}
const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
const findCard = (t) => data.cards.find((c) => norm(c.target) === norm(t));

/** Returns an undo function (used when the Japanese ear shows the student was actually right). */
export function logMistake({ lessonId, target_romaji, english, user_said, tip }) {
  let c = findCard(target_romaji);
  const before = c ? { ...c } : null;
  const undo = () => {
    if (before) Object.assign(c, before);
    else data.cards = data.cards.filter((x) => x !== c);
    persist();
  };
  if (!c) {
    c = { target: target_romaji, english: english || '', lessonId: lessonId ?? null, box: 1, created: today(), mistakes: 0 };
    data.cards.push(c);
  }
  c.box = 1;
  c.mistakes = (c.mistakes || 0) + 1;
  c.lastSaid = user_said || c.lastSaid || '';
  c.tip = tip || c.tip || '';
  c.due = addDays(INTERVALS[1]);
  persist();
  return undo;
}

export function markCorrect({ target_romaji }) {
  const c = findCard(target_romaji);
  if (!c) return;
  c.box = Math.min(c.box + 1, INTERVALS.length - 1);
  c.due = addDays(INTERVALS[c.box]);
  persist();
}

export function addLessonCards(lessonId, phrases, dueInDays = 1) {
  for (const [jp, en] of phrases) {
    if (jp.includes('___') || findCard(jp)) continue;
    data.cards.push({ target: jp, english: en, lessonId, box: 1, created: today(), mistakes: 0, due: addDays(dueInDays) });
  }
  persist();
}

export function finishLesson({ lessonId, summary, mastery, test_score }) {
  const l = data.lessons[lessonId] || { sessions: 0 };
  l.sessions += 1;
  l.lastDate = today();
  l.mastery = mastery;
  l.summary = summary;
  l.testScore = test_score || '';
  data.lessons[lessonId] = l;
  persist();
}

export function logSession(entry) {
  data.sessions.push({ date: new Date().toISOString(), ...entry });
  if (data.sessions.length > 500) data.sessions = data.sessions.slice(-500);
  persist();
}

export function dueCards(limit = 15) {
  const t = today();
  return data.cards
    .filter((c) => c.due <= t)
    .sort((a, b) => a.box - b.box || a.due.localeCompare(b.due))
    .slice(0, limit);
}

export const isDone = (id) => ['good', 'mastered'].includes(data.lessons[id]?.mastery);

export function streak() {
  const days = new Set(data.sessions.filter((s) => s.minutes >= 3).map((s) => localDay(new Date(s.date))));
  let n = 0;
  const d = new Date();
  if (!days.has(localDay(d))) d.setDate(d.getDate() - 1);
  while (days.has(localDay(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
