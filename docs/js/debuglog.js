// Small session log ("🔍 Protokoll"): what Gemini heard, what the Japanese ear heard, what Yuki said, every
// tool call and app note, and every change to the student's bubble (and why). Kept in memory and saved to
// localStorage, so the last session can still be opened after Stop or a reload.

const STORE = 'yuki-log-last';
const MAX = 1500;
let entries = [];
let start = 0;
let saveTimer = null;

export function resetLog() {
  entries = [];
  start = Date.now();
  save();
}

/** kind: short German label, text: the content. */
export function logEvent(kind, text) {
  if (!start) start = Date.now();
  entries.push({ t: Date.now(), kind, text: String(text ?? '') });
  if (entries.length > MAX) entries.splice(0, entries.length - MAX);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 1000);
}

function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ start, entries })); } catch {}
}

export function logText() {
  let data = { start, entries };
  if (!entries.length) {
    try { data = JSON.parse(localStorage.getItem(STORE)) || data; } catch {}
  }
  if (!data.entries?.length) return '';
  const t0 = data.start || data.entries[0].t;
  const head = `Yuki-sensei Protokoll – ${new Date(t0).toLocaleString('de-DE')}`;
  const lines = data.entries.map((e) => {
    const s = Math.round((e.t - t0) / 100) / 10;
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = (s % 60).toFixed(1).padStart(4, '0');
    return `[${mm}:${ss}] ${e.kind.padEnd(14)} ${e.text}`;
  });
  return [head, '', ...lines].join('\n');
}
