import { api } from './api.js';
import { phases, lessons, getLesson } from './lessons.js';
import * as P from './progress.js';
import { LiveTutor } from './live.js';
import { buildRecap, openHtml } from './recap.js';
import { VOICES } from './config.js';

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
  $('#setKey').value = '';
  $('#setKey').placeholder = profile.gemini_key ? 'gespeichert ✓ (leer = behalten, „-“ = löschen)' : 'AIza… hier einfügen';
  const shared = profile.shared_available && !profile.is_sharer;
  $('#sharedInfo').hidden = !shared;
  $('#sharedInfo').textContent = `✅ ${profile.sharer_name} teilt einen Key mit der Gruppe – du kannst sofort loslegen, ein eigener Key ist nicht nötig.`;
  $('#keyOptional').textContent = shared ? '(optional)' : '';
  $('#shareRow').hidden = !profile.gemini_key || (profile.shared_available && !profile.is_sharer);
  $('#setShare').checked = !!profile.is_sharer;
  $('#settingsError').textContent = first && !profile.gemini_key && !profile.shared_available ? 'Zum Starten brauchst du einen kostenlosen Gemini-Key.' : '';
  $('.howto').open = !profile.gemini_key && !profile.shared_available;
  $('#settings').showModal();
}

$('#settingsBtn').onclick = () => openSettings(false);
$('#settingsSave').onclick = async (e) => {
  e.preventDefault();
  try {
    profile = { ...profile, ...(await api.settings($('#setName').value, $('#setKey').value)) };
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
function appendStream(who, text) {
  if (who === 'tutor') bubble.you = null;
  if (who === 'you') bubble.tutor = null;
  if (!bubble[who]) bubble[who] = addMsg(who, '');
  bubble[who].textContent += text;
  bubble[who].scrollIntoView({ block: 'end' });
}
function setStatus(t, live) {
  $('#status').textContent = t;
  $('#status').classList.toggle('live', !!live);
}

// ═════════ Session ═════════
async function getAuth() {
  if (profile.gemini_key) return { apiKey: profile.gemini_key, ephemeral: false };
  return { apiKey: await api.liveToken(), ephemeral: true };
}

async function start() {
  await syncFromServer();
  if (!profile.gemini_key && !profile.shared_available) return openSettings(true);
  $('#transcript').innerHTML = '';
  $('#mistakes').innerHTML = '';
  bubble = {};
  log = { mistakes: [], corrects: [], finish: null, recapDone: false };
  started = Date.now();
  setStatus('verbinde …');
  $('#startBtn').textContent = '■ Stop';
  $('#startBtn').classList.add('on');
  tutor = new LiveTutor({ getAuth, profile, mode, voice: P.data.settings.voice, onEvent: handle });
  try {
    await tutor.start();
  } catch (e) {
    addMsg('note', '⚠️ ' + (/api key/i.test(e.message) ? 'Dein Gemini-Key funktioniert nicht – bitte in den Einstellungen prüfen.' : e.message));
    stop(true);
  }
}

function handle(m) {
  const lessonId = /^\d+$/.test(mode) ? Number(mode) : null;
  switch (m.type) {
    case 'level': $('#meterFill').style.width = Math.min(100, m.peak * 160) + '%'; break;
    case 'status': setStatus('live', true); if (m.text === 'reconnected') addMsg('note', '(Verbindung erneuert)'); break;
    case 'you': appendStream('you', m.text); break;
    case 'tutor': appendStream('tutor', m.text); break;
    case 'interrupted': bubble.tutor = null; break;
    case 'turn_complete': bubble = {}; break;
    case 'error': addMsg('note', '⚠️ ' + m.text); break;
    case 'closed':
      addMsg('note', /api key/i.test(m.text) ? '⚠️ Dein Gemini-Key funktioniert nicht – bitte in den Einstellungen prüfen.' : 'Verbindung beendet: ' + m.text);
      stop();
      break;
    case 'tool': {
      const a = m.args;
      if (m.name === 'log_mistake') {
        log.mistakes.push(a);
        P.logMistake({ lessonId, ...a });
        addMsg('mistake', `📝 ${a.target_romaji} = ${a.english}${a.tip ? ' · ' + a.tip : ''}`);
        const li = document.createElement('li');
        li.innerHTML = '<b></b><span></span>';
        li.querySelector('b').textContent = a.target_romaji;
        li.querySelector('span').textContent = a.english + (a.tip ? ' · ' + a.tip : '');
        $('#mistakes').append(li);
      } else if (m.name === 'mark_correct') {
        log.corrects.push(a.target_romaji);
        P.markCorrect(a);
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
  if (!log || log.recapDone) return;
  if (!log.finish && !log.mistakes.length && !log.corrects.length) return;
  log.recapDone = true;
  const lessonId = /^\d+$/.test(mode) ? Number(mode) : null;
  const lesson = lessonId ? getLesson(lessonId) : null;
  const title = lesson ? `Lektion ${lesson.id}: ${lesson.title}` : mode === 'review' ? 'Wiederholung' : 'Freies Gespräch';
  const html = buildRecap({
    title, name: profile.display_name,
    mastery: log.finish?.mastery, testScore: log.finish?.test_score, summary: log.finish?.summary,
    grammar: lesson?.grammar, phrases: lesson?.phrases || [], mistakes: log.mistakes, corrects: log.corrects,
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
  t?.stop();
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

$('#startBtn').onclick = () => (tutor ? stop() : start());
$('#textForm').onsubmit = (e) => {
  e.preventDefault();
  const t = $('#textInput').value.trim();
  if (!t || !tutor) return;
  tutor.sendText(t);
  addMsg('you', '⌨ ' + t);
  $('#textInput').value = '';
};
window.addEventListener('beforeunload', () => { if (tutor) stop(); });

boot();
