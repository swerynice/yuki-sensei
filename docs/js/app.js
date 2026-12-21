import { api } from './api.js';
import { phases, lessons, getLesson } from './lessons.js';
import * as P from './progress.js';
import { LiveTutor } from './live.js';
import { buildRecap, openHtml } from './recap.js';
import { VOICES } from './config.js';
import { interpret, soundKey, similarity, candidates, saysExactly, givesAnswerAway, containsPhrase } from './hearing.js';
import { soundsHint, sounds } from './pronounce.js';
import { JapaneseEar, earSupported, earEnabled, setEarEnabled } from './ear.js';
import { logEvent, logText, resetLog } from './debuglog.js';

const $ = (s) => document.querySelector(s);
let profile = null;
let mode = null;
let tutor = null;
let log = null;
let bubble = {};
let started = 0;

// ═════════ Login ═════════
let tab = 'login';
document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
  tab = b.dataset.tab;
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('sel', x === b));
  $('#nameRow').hidden = tab !== 'register';
  $('#loginBtn').textContent = tab === 'login' ? 'Einloggen' : 'Account erstellen';
  $('#loginPin').autocomplete = tab === 'login' ? 'current-password' : 'new-password';
  $('#loginError').textContent = '';
}));

$('#loginForm').onsubmit = async (e) => {
  e.preventDefault();
  $('#loginError').textContent = '';
  $('#loginBtn').disabled = true;
  try {
    const user = $('#loginUser').value.trim().toLowerCase();
    const pin = $('#loginPin').value.trim();
    if (!/^[0-9]{6}$/.test(pin)) throw new Error('Der Code muss genau 6 Ziffern haben');
    profile = tab === 'login' ? await api.login(user, pin) : await api.register(user, pin, $('#loginName').value.trim());
    enterApp(tab === 'register');
  } catch (err) {
    $('#loginError').textContent = err.message;
  } finally {
    $('#loginBtn').disabled = false;
  }
};

async function boot() {
  if (api.hasToken()) {
    try {
      profile = await api.me();
      return enterApp(false);
    } catch {}
  }
  $('#loginView').hidden = false;
}

function enterApp(isNew) {
  P.setData(profile.data);
  $('#loginView').hidden = true;
  $('#appView').hidden = false;
  $('#who').textContent = `${profile.display_name} · @${profile.username}`;
  refresh();
  selectMode(localStorage.getItem('yuki_mode_' + profile.username) || nextLessonId());
  if (isNew || (!profile.gemini_key && !profile.shared_available)) openSettings(true);
}

// ═════════ Settings ═════════
$('#setVoice').innerHTML = VOICES.map(([id, label]) => `<option value="${id}">${label}</option>`).join('');

// Always work on the latest server state (another tab/PC – or an import – may have changed it).
async function syncFromServer() {
  if (!profile || tutor) return;
  try {
    profile = await api.me();
    P.setData(profile.data);
    refresh();
  } catch (e) {
    if (e.session) location.reload();
  }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncFromServer(); });

async function openSettings(first) {
  if (!first) await syncFromServer();
  $('#setName').value = profile.display_name || '';
  $('#setOrigin').value = P.data.settings.origin || '';
  $('#setVoice').value = P.data.settings.voice || 'Kore';
  $('#setLang').value = P.data.settings.lang || 'en';
  renderNotes();
  $('#earRow').hidden = !earSupported;
  $('#setEar').checked = earEnabled();
  $('#setKey').value = '';
  $('#setKey').placeholder = profile.gemini_key ? 'gespeichert ✓ (leer = behalten, „-“ = löschen)' : 'AIza… hier einfügen';
  const shared = profile.shared_available && !profile.is_sharer;
  $('#keyChoice').hidden = profile.is_sharer;
  $('#keyShared').disabled = !shared;
  $('#keyShared').parentElement.classList.toggle('disabled', !shared);
  $('#keySharedLabel').textContent = shared
    ? `Key von ${profile.sharer_name} nutzen (Gruppen-Key, du siehst ihn nie)`
    : 'Gruppen-Key nutzen (gerade teilt niemand seinen Key)';
  const keyMode = shared && (P.data.settings.keyMode === 'shared' || !profile.gemini_key) ? 'shared' : 'own';
  $('#keyShared').checked = keyMode === 'shared';
  $('#keyOwn').checked = keyMode === 'own';
  updateKeyRows();
  $('#setShare').checked = !!profile.is_sharer;
  $('#settingsError').textContent = first && !profile.gemini_key && !profile.shared_available ? 'Zum Starten brauchst du einen kostenlosen Gemini-Key.' : '';
  $('.howto').open = !profile.gemini_key && !profile.shared_available;
  $('#settings').showModal();
}

// What Yuki remembers about the student (remember_note) – can be deleted here.
function renderNotes() {
  const notes = P.data.settings.notes || [];
  const ul = $('#notesList');
  $('#notesRow').hidden = !notes.length;
  ul.innerHTML = '';
  notes.forEach((n, i) => {
    const li = document.createElement('li');
    li.textContent = n + ' ';
    const x = document.createElement('button');
    x.type = 'button';
    x.className = 'ghost';
    x.textContent = '✕';
    x.title = 'Vergessen';
    x.onclick = () => { notes.splice(i, 1); P.persist(); renderNotes(); };
    li.append(x);
    ul.append(li);
  });
}

function updateKeyRows() {
  const own = $('#keyOwn').checked || $('#keyChoice').hidden;
  $('#ownKeyRow').hidden = !own;
  $('.howto').hidden = !own;
  // Only someone using their own key can share it (and only if nobody else shares already).
  $('#shareRow').hidden = !own || !profile.gemini_key || (profile.shared_available && !profile.is_sharer);
}
document.querySelectorAll('input[name="keyMode"]').forEach((r) => (r.onchange = updateKeyRows));

$('#settingsBtn').onclick = () => openSettings(false);
$('#settingsSave').onclick = async (e) => {
  e.preventDefault();
  try {
    const keyMode = !$('#keyChoice').hidden && $('#keyShared').checked ? 'shared' : 'own';
    if (keyMode === 'own' && !profile.gemini_key && !$('#setKey').value.trim()) {
      throw new Error('Bitte deinen eigenen Key einfügen – oder den Gruppen-Key auswählen.');
    }
    profile = { ...profile, ...(await api.settings($('#setName').value, keyMode === 'own' ? $('#setKey').value : '')) };
    P.data.settings.keyMode = keyMode;
    P.data.settings.lang = $('#setLang').value;
    if (earSupported) setEarEnabled($('#setEar').checked);
    if (profile.gemini_key && $('#setShare').checked !== !!profile.is_sharer && !(profile.shared_available && !profile.is_sharer)) {
      profile = { ...profile, ...(await api.shareKey($('#setShare').checked)) };
    }
    P.data.settings.origin = $('#setOrigin').value.trim();
    P.data.settings.voice = $('#setVoice').value;
    await P.persistNow();
    $('#who').textContent = `${profile.display_name} · @${profile.username}`;
    $('#settings').close();
  } catch (err) {
    $('#settingsError').textContent = err.message;
  }
};

$('#logoutBtn').onclick = async () => {
  if (tutor) stop();
  await api.logout();
  location.reload();
};

// ═════════ Sidebar ═════════
function nextLessonId() {
  const open = lessons.find((l) => !P.isDone(l.id));
  return String(open ? open.id : 1);
}

function refresh() {
  $('#dueCount').textContent = P.dueCards(999).length;
  $('#streak').textContent = `🔥 ${P.streak()} ${P.streak() === 1 ? 'Tag' : 'Tage'}`;
  $('#doneCount').textContent = `${lessons.filter((l) => P.isDone(l.id)).length}/${lessons.length} Lektionen`;
  const nav = $('#lessonList');
  nav.innerHTML = '';
  for (const ph of phases) {
    const t = document.createElement('div');
    t.className = 'phase-title';
    t.textContent = `Phase ${ph.id} · ${ph.title}`;
    t.title = ph.target;
    nav.append(t);
    for (const l of lessons.filter((x) => x.phase === ph.id)) {
      const p = P.data.lessons[l.id];
      const b = document.createElement('button');
      b.className = 'lesson' + (String(l.id) === mode ? ' active' : '');
      const badge = !p ? '' : { mastered: '⭐', good: '✅' }[p.mastery] || '🔸';
      b.title = p?.testScore ? `Test: ${p.testScore}` : p ? 'Test noch offen' : '';
      b.innerHTML = `<span><span class="num">${l.id}</span>${l.title}</span><span class="badge">${badge}</span>`;
      b.onclick = () => selectMode(String(l.id));
      nav.append(b);
    }
  }
  document.querySelectorAll('.mode').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
}

document.querySelectorAll('.mode').forEach((b) => (b.onclick = () => selectMode(b.dataset.mode)));

function selectMode(m) {
  if (tutor) stop();
  mode = m;
  localStorage.setItem('yuki_mode_' + profile.username, m);
  refresh();
  if (m === 'review') {
    const due = P.dueCards(999);
    $('#lessonPhase').textContent = 'Wiederholung';
    $('#lessonTitle').textContent = 'Wiederholen';
    $('#lessonScenario').textContent = due.length ? `${due.length} Phrasen sind heute fällig. Yuki fragt sie ab.` : 'Heute ist nichts fällig – Yuki wiederholt deine bisherigen Lektionen.';
    fillPhrases(due.map((d) => [d.target, d.english]));
  } else if (m === 'free') {
    $('#lessonPhase').textContent = 'Freies Gespräch';
    $('#lessonTitle').textContent = 'Einfach quatschen';
    $('#lessonScenario').textContent = 'Langsames Gespräch auf Japanisch, auf deinem Niveau.';
    fillPhrases([]);
  } else {
    const l = getLesson(m) || lessons[0];
    const ph = phases.find((p) => p.id === l.phase);
    $('#lessonPhase').textContent = `Phase ${ph.id} · ${ph.title} · Lektion ${l.id}`;
    $('#lessonTitle').textContent = l.title;
    $('#lessonScenario').textContent = l.scenario;
    fillPhrases(l.phrases);
  }
}

function setHidden(h) {
  $('#phrases').classList.toggle('hidden', h);
  $('#hiddenNote').style.display = h ? '' : 'none';
  $('#peekBtn').textContent = h ? '👀 Spicken' : '🙈 Verdecken';
}
$('#peekBtn').onclick = () => {
  const reveal = $('#phrases').classList.contains('hidden');
  setHidden(!reveal);
  if (reveal && tutor) tutor.sendText('(the student peeked at the phrase list)', false);
};

function fillPhrases(list) {
  setHidden(true);
  const ul = $('#phrases');
  ul.innerHTML = list.length ? '' : '<li class="muted">—</li>';
  for (const [jp, en] of list) {
    const li = document.createElement('li');
    li.innerHTML = '<b></b><span></span>';
    li.querySelector('b').textContent = jp;
    li.querySelector('span').textContent = en;
    const hint = soundsHint(jp);
    if (hint) {
      const s = document.createElement('small');
      s.className = 'sounds';
      s.textContent = '🔊 klingt wie: ' + hint;
      li.append(s);
    }
    ul.append(li);
  }
}

// ═════════ Lists ═════════
async function showList(title, loader) {
  $('#listTitle').textContent = title;
  $('#listBody').innerHTML = '<p class="muted">Lädt …</p>';
  $('#listDialog').showModal();
  try {
    await loader($('#listBody'));
  } catch (e) {
    $('#listBody').innerHTML = `<p class="error">${e.message}</p>`;
  }
}

$('#logBtn').onclick = () => showList('🔍 Protokoll der letzten Session', async (body) => {
  const text = logText();
  body.innerHTML = '';
  if (!text) { body.innerHTML = '<p class="muted">Noch nichts aufgezeichnet – starte eine Session.</p>'; return; }
  const p = document.createElement('p');
  p.className = 'muted small';
  p.textContent = 'Kopier das und schick es Claude, wenn Yuki etwas Komisches macht. „Anzeige“ = die App hat deine Sprechblase geändert (mit Grund).';
  const copy = document.createElement('button');
  copy.textContent = '📋 Kopieren';
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(text); copy.textContent = '✅ Kopiert'; } catch { pre.focus(); }
  };
  const pre = document.createElement('textarea');
  pre.className = 'logbox';
  pre.readOnly = true;
  pre.value = text;
  body.append(p, copy, pre);
  pre.scrollTop = pre.scrollHeight;
});

$('#recapsBtn').onclick = () => showList('📄 Meine Lernzettel', async (body) => {
  const list = await api.recaps();
  body.innerHTML = list.length ? '' : '<p class="muted">Noch keine. Nach jeder Session entsteht automatisch einer.</p>';
  for (const r of list) {
    const row = document.createElement('div');
    row.className = 'list-item';
    row.innerHTML = `<span><b></b><br><span class="muted"></span></span><button>Öffnen</button>`;
    row.querySelector('b').textContent = r.title;
    row.querySelector('.muted').textContent = new Date(r.created_at).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' });
    row.querySelector('button').onclick = async () => openHtml((await api.recap(r.id)).html);
    body.append(row);
  }
});

$('#friendsBtn').onclick = () => showList('👥 Wer ist wie weit?', async (body) => {
  const list = await api.leaderboard();
  body.innerHTML = '';
  list.forEach((f, i) => {
    const row = document.createElement('div');
    row.className = 'list-item';
    row.innerHTML = `<span></span><span class="muted"></span>`;
    row.firstChild.textContent = `${['🥇', '🥈', '🥉'][i] || '•'} ${f.name}`;
    row.lastChild.textContent = `${f.lessons} Lektionen · ${f.minutes} Min.`;
    body.append(row);
  });
});

// ═════════ Transcript ═════════
function addMsg(cls, text) {
  const d = document.createElement('div');
  d.className = 'msg ' + cls;
  d.textContent = text;
  $('#transcript').append(d);
  d.scrollIntoView({ block: 'end' });
  return d;
}
// The student only speaks German, English or Japanese. Speech recognition sometimes "hears" Hindi etc. –
// anything in other scripts is dropped and shown as "…".
const OTHER_SCRIPT = /[^\p{Script=Latin}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}\p{N}\p{P}\p{S}\p{Z}\p{M}ー]+/gu;
function cleanYou(text) {
  return text.replace(OTHER_SCRIPT, ' … ').replace(/(\s*…\s*)+/g, ' … ');
}

// Every change to the student's bubble goes through here, so the log shows what replaced what and why.
function setYouText(el, text, why) {
  if (!el || el.textContent === text) return;
  logEvent('Anzeige', `„${el.textContent}“ → „${text}“ (${why})`);
  el.textContent = text;
}

// What Yuki said right before the student's current utterance – tells us which phrase she expects.
let youContext = '';
// Japanese-only second ear, when the guesses were last used, and the check of Yuki's reply to the last utterance.
let ear = null;
let earSince = 0;
let check = null;
let lastPlaying = 0;
// Every phrase the student might plausibly say right now.
function phrasePool() {
  const lessonId = /^\d+$/.test(mode) ? Number(mode) : 0;
  const upTo = Math.max(lessonId, ...lessons.filter((l) => P.isDone(l.id)).map((l) => l.id), 1);
  return [
    ...lessons.filter((l) => l.id <= upTo + (lessonId ? 0 : 1)).flatMap((l) => l.phrases),
    ...P.data.cards.map((c) => [c.target, c.english]),
  ];
}
// When the student's bubble is complete: if the recogniser wrote nonsense that SOUNDS like the phrase
// Yuki expects ("Adidas" → "Ari desu"), show the phrase. The raw recognition stays in the tooltip.
function finishYou(el) {
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  el.dataset.raw = el.textContent.trim();
  logEvent('Du (Gemini)', el.dataset.raw);
  const from = earSince;
  earSince = Date.now();
  check = { phrase: '', mistakes: [], marked: [], tutorText: '', done: false, sent: false, el, from };
  const c = check;
  applyHearing(el, from, c);
  // The ear's final guesses often arrive a moment after Yuki starts answering → look once more.
  if (ear) setTimeout(() => applyHearing(el, from, c), 1500);
}

// Yuki heard the audio herself. When she says it was right, the bubble should show what she accepted,
// not the recogniser's "Hi, Andy": the phrases she marked correct, or else the expected phrase it resembles.
const POSITIVE = /^\W*(spot on|perfect|great|excellent|correct|exactly|yes|right|nice|good job|well done|you('ve)? got it|sugoi|subarashii|kanpeki|yoku dekimashita|genau|richtig|super|sehr gut|perfekt|klasse|stark|top)\b/i;
function confirmDisplay(c) {
  const el = c.el;
  if (!el || !el.isConnected) return;
  const raw = el.dataset.raw;
  if (c.marked.length) {
    const text = c.marked.join(', ');
    if (text !== el.textContent) {
      setYouText(el, text, 'Yuki hat diese Phrase als richtig gezählt');
      el.title = `Yuki hat erkannt: ${text}\nSpracherkennung hat verstanden: ${raw}`;
      el.classList.add('snapped');
    }
    return;
  }
  if (NEGATIVE.test(c.tutorText) && !c.phrase) {
    // Yuki says it wasn't right → don't pretend it was: show what was really heard.
    if (el.classList.contains('snapped') && el.dataset.faithful) {
      setYouText(el, el.dataset.faithful, 'Yuki sagt: nicht richtig → zeige, was wirklich erkannt wurde');
      el.classList.remove('snapped');
    }
    return;
  }
  if (!POSITIVE.test(c.tutorText.trim())) return;
  applyHearing(el, c.from, c, { confirmed: true });
}

function applyHearing(el, from, c, opts = {}) {
  if (el.dataset.ear) return;
  const raw = el.dataset.raw;
  const pool = phrasePool();
  let r = interpret(raw, pool, youContext, opts);
  let heardByEar = '';
  // Second ear (Japanese only): one of its guesses sounds like the phrase Yuki expects → trust it.
  // Only the student's latest utterance counts (not e.g. an earlier "konnichiwa" back to Yuki's greeting):
  // the newest ear chunk plus chunks that started right before it.
  const chunks = ear ? ear.since(from) : [];
  const newest = chunks.length ? Math.max(...chunks.map((x) => x.onset)) : 0;
  const latest = chunks.filter((x) => x.onset >= newest - 2500);
  const earText = latest.map((x) => x.alts[0]).filter(Boolean).join(' ');
  for (const entry of latest) {
    for (const alt of entry.alts) {
      const e = interpret(alt, pool, youContext);
      if (e.snapped && e.expected && (!r.snapped || !r.expected || e.score > r.score)) { r = e; heardByEar = alt; }
    }
  }
  // What was really heard, as honestly as possible: the ear's Japanese guess in romaji, else Gemini's text.
  // Letters German/English don't have ("marş") = the recogniser drifted into another language.
  const earRomaji = earText ? interpret(earText, [], '') : null;
  el.dataset.faithful = earRomaji?.romaji ? earRomaji.text : raw.normalize('NFD').replace(/(?<![aou])[̀-ͯ]/g, '').normalize('NFC').replace(/ı/g, 'i');
  if (!r.snapped && !r.romaji) r = { text: el.dataset.faithful };

  // Exactly the expected phrase (ear or Gemini transcript, not just "similar") = the student said it right,
  // whatever Yuki thinks → she gets corrected if she said "almost".
  if (!c.phrase) {
    // The phrase she is working on is also the one she just logged a mistake / showed a hint for: after
    // "Almost! … ryokou ___ kimashita" her own words no longer name it in full.
    const expected = [...candidates(pool, youContext).filter((x) => x.expected).map((x) => x.text), ...workingOn()];
    for (const text of expected) {
      const src = [raw, ...latest.flatMap((x) => x.alts)].find((h) => saysExactly(h, text, sounds(text)));
      if (src) { c.phrase = text; c.source = src === raw ? 'transcript' : 'ear'; break; }
    }
    if (c.phrase) maybeCorrectYuki(c);
  }
  if (heardByEar) el.dataset.ear = '1';
  el.title = [earText && `Japanisch-Ohr hat verstanden: ${earText}`, `Gemini hat verstanden: ${raw}`].filter(Boolean).join('\n');
  const earAll = latest.map((x) => x.alts.join(' | ')).filter(Boolean).join(' ‖ ');
  const sig = raw + '#' + earAll;
  if (el.dataset.logged !== sig) {
    el.dataset.logged = sig;
    logEvent('Ohr', earAll ? `Japanisch-Ohr: ${earAll}` : 'Japanisch-Ohr: (nichts gehört)');
  }
  if (r.text === el.textContent) return;
  setYouText(el, r.text, r.snapped
    ? `klingt wie erwartete Phrase, Ähnlichkeit ${Math.round((r.score || 0) * 100)} %${heardByEar ? `, laut Japanisch-Ohr („${heardByEar}“)` : ''}`
    : r.romaji ? 'japanische Schrift in Romaji umgewandelt' : 'zeige, was wirklich erkannt wurde');
  if (r.snapped) el.classList.add('snapped');
}

// Yuki answered "not quite" / logged a mistake, but the Japanese ear clearly heard the right phrase →
// undo the mistake and let her know, so the student doesn't have to say it 7 times.
const NEGATIVE = /\b(not quite|almost|close|try again|one more time|once more|not exactly|careful|wrong|nope|not it|not right|listen (closely|again|to)|let's try|nicht ganz|fast richtig|beinahe|knapp|falsch|versuch|achte|eigentlich heißt|nicht richtig|hör (nochmal|genau))/i;
// The phrase Yuki is drilling right now, known from her own tool calls (log_mistake, show_hint).
// Only the latest one, and only for 2 minutes – then she has moved on.
let drilling = null;
const workingOn = () => (drilling && Date.now() - drilling.at < 120000 ? String(drilling.target).split(' / ') : []);
const samePhrase = (a, b) => similarity(soundKey(a), soundKey(b)) >= 0.7;
function maybeCorrectYuki(c) {
  if (!c.phrase || c.sent || !c.done || !tutor) return;
  const wrongly = c.mistakes.filter((m) => samePhrase(m.a.target_romaji, c.phrase));
  if (!wrongly.length && !NEGATIVE.test(c.tutorText)) return;
  c.sent = true;
  for (const m of wrongly) {
    m.undo();
    log.mistakes = log.mistakes.filter((x) => x !== m.a);
    m.nodes.forEach((n) => n.remove());
  }
  if (c.el?.isConnected) { setYouText(c.el, c.phrase, `Speech-Check: genau die Phrase gehört (${c.source})`); c.el.classList.add('snapped'); }
  uncoverWhere((p) => samePhrase(p, c.phrase));
  addMsg('correct', `🎌 ${c.source === 'ear' ? 'Japanisch-Ohr' : 'Spracherkennung'}: „${c.phrase}“ war richtig!`);
  // Only while it is still about the latest answer – once the student is on the next question, an old
  // "that was right" makes Yuki talk about a phrase from turns ago.
  tellYuki(() => check === c && !bubble.you, `(Speech check: ${c.source === 'ear' ? 'a second speech recogniser that listens ONLY for Japanese' : 'the speech recogniser'} clearly heard the student say "${c.phrase}" – exactly the phrase you asked for, word for word. Their pronunciation was fine; you misheard because of their accent. Say briefly that it was actually correct (e.g. "Ah, sorry – that was right!"), do NOT log it as a mistake, and continue with the next step.)`);
}

// Gemini sometimes doesn't stop after her question and says the answer herself ("How about 'I don't
// understand'? Wakarimasen."), then counts it as the student's. A mark_correct is dropped when she said
// the phrase herself after her last question AND nothing the student said sounds like it.
function soundsLike(text, phrase) {
  const t = soundKey(text || ''), k = soundKey(phrase || '');
  if (!t || !k) return false;
  let best = 0;
  for (let len = Math.max(1, k.length - 2); len <= k.length + 2; len++) {
    for (let i = 0; i + len <= t.length || i === 0; i++) best = Math.max(best, similarity(k, t.slice(i, i + len)));
  }
  return best >= 0.6;
}
// Yuki asks "How do you say …?" and says the answer herself in the same breath. Her audio runs ahead of
// what has been played, so the answer is cut before the student hears it, and hidden on screen.
function guardGiveaway() {
  const el = bubble.tutor;
  if (!el || el.dataset.cut) return;
  const text = el.textContent;
  const n = givesAnswerAway(text, phrasePool());
  if (n < 0) return;
  const idx = [...text.matchAll(/[?？]/g)][n].index;
  el.dataset.cut = '1';
  tutor.cutAfterQuestion(n);
  el.textContent = text.slice(0, idx + 1);
  logEvent('Schnitt', `Yuki wollte nach ihrer Frage die Lösung sagen – abgeschnitten: „${text.slice(idx + 1).trim()}“`);
  addMsg('note', '✂️ Yuki wollte die Lösung vorsagen – hab ich abgeschnitten. Jetzt du!');
}

// Covered answers in mistake notes. Uncovered when the phrase is settled: the student says it right,
// Yuki says it herself (hint step 3), she marks it correct, after 4 more of her replies – or on a tap.
let covered = [];
function coverAnswer(target, els) {
  const item = { target: String(target || ''), els, replies: 0 };
  covered.push(item);
  for (const el of els) el.addEventListener('click', () => uncover(item));
}
function uncover(item) {
  item.els.forEach((el) => el.classList.remove('spoiler'));
  covered = covered.filter((x) => x !== item);
}
function uncoverWhere(test) {
  for (const item of [...covered]) if (item.target.split(' / ').some(test)) uncover(item);
}
function afterTutorReply(tutorText, youText) {
  for (const item of [...covered]) {
    item.replies++;
    const parts = item.target.split(' / ');
    if (item.replies > 4 || parts.some((p) => containsPhrase(tutorText, p) || saysExactly(youText || '', p, sounds(p)))) uncover(item);
  }
}

// Hint cards Yuki showed (show_hint). The next answer to that phrase was given WITH help, so a
// mark_correct for it doesn't count. A hint is used up by its first verdict, or goes stale after 90 s
// (then the phrase was asked again as a fresh question).
let hints = [];
function takeHint(target) {
  hints = hints.filter((h) => Date.now() - h.at < 90000);
  const i = hints.findIndex((h) => String(target || '').split(' / ').some((p) => samePhrase(p, h.target)));
  return i < 0 ? null : hints.splice(i, 1)[0];
}
function answeredHerself(target) {
  const afterQuestion = (youContext.match(/\?([^?]*)$/) || [])[1] || '';
  const heard = check?.el ? [check.el.dataset.raw, ...(ear ? ear.since(check.from) : []).flatMap((x) => x.alts)] : [];
  return String(target || '').split(' / ').some((p) =>
    soundsLike(afterQuestion, p) && !heard.some((h) => soundsLike(h, p)));
}

// Notes from the app to Yuki go out only when she is completely quiet (not generating, nothing left
// to play) and the student isn't talking. A note that lands mid-reply cuts her off; Gemini keeps the
// unspoken rest of that sentence and later tacks it onto an unrelated turn ("How do you say 1–5? …,
// it's ryokou de kimashita. Try again!").
let yukiBusy = 0; // time Yuki started her current reply, 0 = idle
let tellQueue = null;
let tellTimer = null;
const yukiIdle = () => (!yukiBusy || Date.now() - yukiBusy > 20000) && tutor.playbackLeft() < 0.2 && Date.now() - lastLoud > 800;
function tellYuki(stillValid, text) {
  tellQueue = { stillValid, text };
  flushTell();
}
function flushTell() {
  clearTimeout(tellTimer);
  if (!tellQueue || !tutor) return (tellQueue = null);
  if (!yukiIdle()) { tellTimer = setTimeout(flushTell, 300); return; }
  const { stillValid, text } = tellQueue;
  tellQueue = null;
  if (!stillValid()) return;
  yukiBusy = Date.now();
  tutor.sendText(text);
}

// Gemini sometimes sends a stray second tutor message right after a turn that just repeats the first
// words of what she said. A tutor message that follows another one (without the student speaking in
// between) is held back until it's clearly new; if it only repeats earlier words, it's dropped.
let lastTutorText = '';
let held = null;
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const wordCount = (s) => s.trim().split(/\s+/).filter(Boolean).length;
function settleHeld() {
  if (!held) return;
  const t = norm(held.textContent);
  if (!t || norm(lastTutorText).includes(t)) held.remove();
  else held.hidden = false;
  held = null;
}

function appendStream(who, text) {
  if (who === 'tutor') { finishYou(bubble.you); bubble.you = null; }
  if (who === 'you') {
    if (!bubble.you) youContext = (lastTutorText + ' ' + (bubble.tutor?.textContent || '')).trim() || youContext;
    settleHeld(); bubble.tutor = null; lastTutorText = ''; text = cleanYou(text);
  }
  if (!bubble[who]) {
    bubble[who] = addMsg(who, '');
    if (who === 'tutor' && lastTutorText) { bubble.tutor.hidden = true; held = bubble.tutor; }
  }
  const el = bubble[who];
  el.textContent = (el.textContent + text).replace(/^\s*…\s*$/, '…');
  if (held === el && wordCount(el.textContent) > 6 && !norm(lastTutorText).includes(norm(el.textContent))) {
    held.hidden = false;
    held = null;
  }
  el.scrollIntoView({ block: 'end' });
}
function setStatus(t, live) {
  $('#status').textContent = t;
  $('#status').classList.toggle('live', !!live);
}

// ═════════ Silence check-in ═════════
// (a) Yuki finished and the student says nothing for a while → she asks if all is OK.
// (b) The student said something but Yuki doesn't answer → she asks them to repeat.
const QUIET_AFTER_TUTOR = 10000;
// Gemini sometimes doesn't notice the student has finished → nudge her quickly with what was understood.
const QUIET_AFTER_STUDENT = 3500;
let quietTimer = null;
let nudged = false;
let lastLoud = 0;
let lastTutorDone = 0;

function clearQuiet() { clearTimeout(quietTimer); quietTimer = null; }
function armQuiet(kind) {
  clearQuiet();
  if (!tutor || nudged) return;
  const wait = (kind === 'student' ? QUIET_AFTER_STUDENT : QUIET_AFTER_TUTOR) + tutor.playbackLeft() * 1000;
  quietTimer = setTimeout(() => {
    if (!tutor || nudged) return;
    // still talking/playing, or Yuki is mid-reply (e.g. silently calling a tool) – a note now would cut her off
    if (Date.now() - lastLoud < 2500 || tutor.playbackLeft() > 0.2 || (yukiBusy && Date.now() - yukiBusy < 20000)) return armQuiet(kind);
    nudged = true;
    let said = '';
    if (kind === 'student' && bubble.you) { finishYou(bubble.you); said = bubble.you.textContent.trim(); }
    tutor.sendText(kind === 'student'
      ? `(The student finished speaking a few seconds ago but you did not reply.${said ? ` The speech recogniser understood roughly: "${said}" (it is often wrong for Japanese – trust what you heard).` : ''} Reply to their answer now as you normally would. Only if you really did not understand it, briefly ask them to repeat – in their explanation language.)`
      : '(The student has been silent for about 10 seconds. Check in briefly and warmly in their explanation language: is everything OK, should you explain or repeat something, or give a hint? One short sentence.)');
  }, wait);
}

// ═════════ Session ═════════
function useShared() {
  return profile.shared_available && !profile.is_sharer && (P.data.settings.keyMode === 'shared' || !profile.gemini_key);
}
async function getAuth() {
  if (!useShared() && profile.gemini_key) return { apiKey: profile.gemini_key, ephemeral: false };
  return { apiKey: await api.liveToken(), ephemeral: true };
}

async function start() {
  await syncFromServer();
  if (!profile.gemini_key && !profile.shared_available) return openSettings(true);
  $('#transcript').innerHTML = '';
  $('#mistakes').innerHTML = '';
  bubble = {};
  lastTutorText = '';
  youContext = '';
  held = null;
  nudged = false;
  lastLoud = 0;
  yukiBusy = 0;
  tellQueue = null;
  hints = [];
  drilling = null;
  covered = [];
  log = {
    mistakes: [], corrects: [], finish: null, recapDone: false,
    reviewed: mode === 'review' ? P.dueCards(40).map((c) => [c.target, c.english]) : [],
  };
  started = Date.now();
  setStatus('verbinde …');
  $('#startBtn').textContent = '■ Stop';
  $('#startBtn').classList.add('on');
  tutor = new LiveTutor({ getAuth, profile, mode, voice: P.data.settings.voice, lang: P.data.settings.lang || 'en', onEvent: handle });
  resetLog();
  logEvent('Start', `Modus: ${mode}`);
  const send = tutor.sendText.bind(tutor);
  tutor.sendText = (text, turnComplete) => { logEvent('App → Yuki', text); return send(text, turnComplete); };
  check = null;
  earSince = Date.now();
  try {
    await tutor.start();
    if (earEnabled()) {
      ear = new JapaneseEar(() => !tutor || tutor.playbackLeft() > 0 || Date.now() - lastPlaying < 500);
      ear.start();
    }
  } catch (e) {
    addMsg('note', '⚠️ ' + (/api key/i.test(e.message) ? 'Dein Gemini-Key funktioniert nicht – bitte in den Einstellungen prüfen.' : e.message));
    stop(true);
  }
}

function handle(m) {
  const lessonId = /^\d+$/.test(mode) ? Number(mode) : null;
  switch (m.type) {
    case 'level':
      $('#meterFill').style.width = Math.min(100, m.peak * 160) + '%';
      if (m.peak > 0.08) lastLoud = Date.now();
      if (tutor?.playbackLeft() > 0) lastPlaying = Date.now();
      // Japanese ear: off while Yuki is audible, back on the moment she's done (it needs a few hundred ms to
      // start, and the student often answers right away – the old 400 ms tail cut off their first word).
      if (ear && tutor) {
        if (tutor.playbackLeft() > 0) ear.pause();
        else ear.resume();
      }
      break;
    case 'status': setStatus('live', true); if (m.text === 'reconnected') addMsg('note', '(Verbindung erneuert)'); break;
    case 'you':
      appendStream('you', m.text);
      nudged = false;
      // A late transcript chunk right after Yuki's turn belongs to speech she already answered.
      armQuiet(Date.now() - lastTutorDone < 1500 ? 'tutor' : 'student');
      break;
    case 'tutor':
      yukiBusy ||= Date.now();
      clearQuiet();
      if (bubble.tutor?.dataset.cut) break; // rest of a reply that was cut after her question
      appendStream('tutor', m.text);
      guardGiveaway();
      break;
    case 'interrupted': bubble.tutor = null; break;
    case 'turn_complete':
      yukiBusy = 0;
      lastTutorDone = Date.now();
      armQuiet('tutor');
      settleHeld();
      if (bubble.tutor) { lastTutorText += ' ' + bubble.tutor.textContent; logEvent('Yuki', bubble.tutor.textContent.trim()); }
      afterTutorReply(bubble.tutor?.textContent || '', check?.el ? `${check.el.textContent} ${check.el.dataset.raw || ''}` : '');
      finishYou(bubble.you);
      if (ending && Date.now() - ending.at > 1000) finishEnding();
      if (check && !check.done) {
        check.done = true;
        check.tutorText = lastTutorText;
        maybeCorrectYuki(check);
        confirmDisplay(check);
      }
      bubble = {};
      break;
    case 'error': logEvent('Fehler', m.text); addMsg('note', '⚠️ ' + m.text); break;
    case 'closed':
      addMsg('note', /api key/i.test(m.text) ? '⚠️ Dein Gemini-Key funktioniert nicht – bitte in den Einstellungen prüfen.' : 'Verbindung beendet: ' + m.text);
      stop();
      break;
    case 'tool': {
      yukiBusy ||= Date.now();
      const a = m.args;
      logEvent('Tool', `${m.name} ${JSON.stringify(a)}${m.scheduling === 'SILENT' ? ' (stumm – sie hatte schon gefragt)' : ' (sie redet danach weiter)'}`);
      // A tool call can come before any spoken reply – it belongs to the student's last utterance.
      if (bubble.you) { finishYou(bubble.you); bubble.you = null; }
      if (m.name === 'log_mistake') {
        // She logs a mistake for EXACTLY what the student just said → she misheard, whatever she asked.
        if (check && !check.phrase && !check.done && check.el && a.target_romaji) {
          const heard = [check.el.dataset.raw, ...(ear ? ear.since(check.from) : []).flatMap((x) => x.alts)];
          for (const p of String(a.target_romaji).split(' / ')) {
            const src = heard.find((h) => saysExactly(h, p, sounds(p)));
            if (src) { check.phrase = p; check.source = src === check.el.dataset.raw ? 'transcript' : 'ear'; break; }
          }
        }
        // Already confirmed by the Japanese ear for this utterance → don't record it at all.
        if (check && check.phrase && !check.done && samePhrase(a.target_romaji, check.phrase)) {
          check.mistakes.push({ a, undo: () => {}, nodes: [] });
          break;
        }
        takeHint(a.target_romaji); // verdict on the hinted answer – the hint is used up
        if (a.target_romaji) drilling = { target: a.target_romaji, at: Date.now() };
        log.mistakes.push(a);
        const undo = P.logMistake({ lessonId, ...a });
        // The answer stays covered while Yuki is still giving hints – otherwise the note spoils it.
        const note = addMsg('mistake', '');
        note.innerHTML = '📝 <span class="spoiler" title="Antippen zum Aufdecken"></span> = <span></span><span class="spoiler"></span>';
        const [noteAns, noteEn, noteTip] = note.querySelectorAll('span');
        noteAns.textContent = a.target_romaji;
        noteEn.textContent = a.english;
        noteTip.textContent = a.tip ? ' · ' + a.tip : '';
        const li = document.createElement('li');
        li.innerHTML = '<b class="spoiler" title="Antippen zum Aufdecken"></b><span></span><span class="spoiler"></span>';
        const [liAns, liEn, liTip] = li.children;
        liAns.textContent = a.target_romaji;
        liEn.textContent = a.english;
        liTip.textContent = a.tip ? ' · ' + a.tip : '';
        $('#mistakes').append(li);
        coverAnswer(a.target_romaji, [noteAns, noteTip, liAns, liTip]);
        if (check && !check.sent) {
          check.mistakes.push({ a, undo, nodes: [note, li] });
          maybeCorrectYuki(check);
        }
      } else if (m.name === 'show_hint') {
        const text = String(a.hint || '').trim();
        if (!text) break;
        hints.push({ target: a.target_romaji || text, at: Date.now() });
        if (a.target_romaji) drilling = { target: a.target_romaji, at: Date.now() };
        const card = addMsg('hint', '');
        card.innerHTML = '<small>💡 Hinweis</small><b></b>';
        card.querySelector('b').textContent = text;
      } else if (m.name === 'remember_note') {
        const note = String(a.note || '').trim();
        const old = String(a.replaces || '').trim();
        let notes = (P.data.settings.notes ||= []);
        // Yuki quotes old notes from memory – match loosely (case, punctuation, quotes).
        const loose = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
        const gone = old ? notes.filter((n) => loose(n) === loose(old) || (loose(old).length > 12 && loose(n).startsWith(loose(old)))) : [];
        if (gone.length) notes = P.data.settings.notes = notes.filter((n) => !gone.includes(n));
        if (note && !notes.includes(note)) {
          notes.push(note);
          // Keep the list short: drop the oldest strength/weakness first, wishes last.
          while (notes.length > 40) notes.splice(Math.max(0, notes.findIndex((n) => !/^wish:/i.test(n))), 1);
        }
        if (note || gone.length) P.persist();
        if (note && gone.length) addMsg('note', `🧠 Yuki aktualisiert: ${gone[0]} → ${note}`);
        else if (note) addMsg('note', '🧠 Yuki merkt sich: ' + note);
        else if (gone.length) addMsg('note', '🧠 Yuki streicht: ' + gone[0]);
      } else if (m.name === 'mark_correct') {
        if (answeredHerself(a.target_romaji)) {
          addMsg('note', `⚠️ Nicht gezählt: „${a.target_romaji}“ hat Yuki selbst vorgesagt, nicht du.`);
          break;
        }
        if (takeHint(a.target_romaji)) {
          addMsg('note', `💡 Mit Hinweis geschafft: „${a.target_romaji}“ zählt noch nicht als sitzt – kommt nochmal dran.`);
          break;
        }
        if (drilling && samePhrase(drilling.target, a.target_romaji)) drilling = null;
        uncoverWhere((p) => samePhrase(p, a.target_romaji));
        log.corrects.push(a.target_romaji);
        P.markCorrect(a);
        if (check && !check.done && a.target_romaji) {
          // "hai / iie" marked as one card but asked as two → show each said part once.
          for (const t of String(a.target_romaji).split(' / ')) if (!check.marked.includes(t)) check.marked.push(t);
        }
        addMsg('correct', `✅ sitzt jetzt: ${a.target_romaji}`);
      } else if (m.name === 'finish_lesson') {
        log.finish = a;
        if (lessonId) {
          P.finishLesson({ lessonId, ...a });
          P.addLessonCards(lessonId, getLesson(lessonId).phrases);
        }
        addMsg('note', `🏁 ${a.mastery}${a.test_score ? ' · Test ' + a.test_score : ''} – ${a.summary}`);
        setHidden(false);
        refresh();
        writeRecap();
      }
      break;
    }
  }
}

async function writeRecap() {
  [...covered].forEach(uncover); // session over – nothing left to guess
  if (!log || log.recapDone) return;
  // Every real session gets a sheet – also reviews and free talk, even if Yuki logged nothing.
  const minutes = (Date.now() - (started || Date.now())) / 60000;
  if (!log.finish && !log.mistakes.length && !log.corrects.length && minutes < 2) return;
  log.recapDone = true;
  const lessonId = /^\d+$/.test(mode) ? Number(mode) : null;
  const lesson = lessonId ? getLesson(lessonId) : null;
  const title = lesson ? `Lektion ${lesson.id}: ${lesson.title}` : mode === 'review' ? 'Wiederholung' : 'Freies Gespräch';
  const next = nextLessonId();
  const dueLeft = P.dueCards(999).length;
  const html = buildRecap({
    title, name: profile.display_name,
    mastery: log.finish?.mastery, testScore: log.finish?.test_score, summary: log.finish?.summary,
    grammar: lesson?.grammar, mistakes: log.mistakes, corrects: log.corrects,
    phrases: lesson?.phrases || log.reviewed,
    phrasesTitle: mode === 'review' ? '🔁 Heute wiederholt' : null,
    nextUp: `${dueLeft ? `Noch ${dueLeft} Phrasen fällig – morgen wieder 🔁 Wiederholen. ` : ''}Nächste Lektion: ${next} – ${getLesson(next)?.title || ''}`,
  });
  try {
    await api.addRecap(title, html);
    const d = addMsg('recap', '📄 Dein Lernzettel von heute ist gespeichert: ');
    const b = document.createElement('a');
    b.href = '#';
    b.textContent = 'öffnen';
    b.onclick = (e) => { e.preventDefault(); openHtml(html); };
    d.append(b);
  } catch (e) {
    addMsg('note', '⚠️ Lernzettel konnte nicht gespeichert werden: ' + e.message);
  }
}

function stop(silent) {
  const t = tutor;
  tutor = null;
  if (ending) { clearTimeout(ending.timer); ending = null; }
  clearQuiet();
  t?.stop();
  ear?.stop();
  ear = null;
  if (!silent && started) {
    P.logSession({ mode, minutes: Math.round((Date.now() - started) / 60000), mistakes: log?.mistakes.length || 0 });
    writeRecap();
  }
  started = 0;
  $('#meterFill').style.width = '0';
  $('#startBtn').textContent = '▶ Start';
  $('#startBtn').classList.remove('on');
  setStatus('offline');
  refresh();
}

// Stop pressed mid-session: give Yuki a moment to update her memory (strengths/weaknesses) first.
// Pressing Stop again ends immediately.
let ending = null;
function endSession() {
  if (ending) return finishEnding();
  const minutes = (Date.now() - (started || Date.now())) / 60000;
  if (minutes < 2 || log?.finish) return stop(); // finish_lesson already came with its memory update
  ending = { at: Date.now(), timer: setTimeout(finishEnding, 12000) };
  clearQuiet();
  nudged = true; // no silence check-ins while wrapping up
  setStatus('Yuki speichert …', true);
  $('#startBtn').textContent = '■ Sofort stoppen';
  tutor.sendText('(Session ending: the student pressed Stop. Do your MEMORY UPDATE now – silently, with remember_note calls – then say only ONE short goodbye sentence in their explanation language.)');
}
function finishEnding() {
  if (!ending) return;
  clearTimeout(ending.timer);
  ending = null;
  // Let the goodbye finish playing.
  const wait = Math.min(4000, (tutor?.playbackLeft() || 0) * 1000);
  setTimeout(() => tutor && stop(), wait);
}

$('#startBtn').onclick = () => (tutor ? endSession() : start());
$('#textForm').onsubmit = (e) => {
  e.preventDefault();
  const t = $('#textInput').value.trim();
  if (!t || !tutor) return;
  tutor.sendText(t);
  nudged = false;
  clearQuiet();
  addMsg('you', '⌨ ' + t);
  $('#textInput').value = '';
};
window.addEventListener('beforeunload', () => { if (tutor) stop(); });

boot();
