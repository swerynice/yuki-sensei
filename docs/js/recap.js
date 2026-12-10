// "Heute gelernt" sheet: self-contained HTML, stored in the account, printable as PDF (A5).
import { soundsHint } from './pronounce.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);

const css = `
@page { size: A5; margin: 10mm; }
body { font-family: "Segoe UI", system-ui, sans-serif; color: #1d1b19; font-size: 11pt; line-height: 1.35; max-width: 640px; margin: 20px auto; padding: 0 14px; }
.top { background: #c8102e; color: #fff; border-radius: 10px; padding: 10px 14px; }
.top h1 { margin: 0; font-size: 16pt; }
.top div { opacity: .9; font-size: 9.5pt; }
.score { display: inline-block; background: #fff; color: #c8102e; border-radius: 99px; padding: 1px 10px; font-weight: 700; margin-top: 6px; }
h2 { font-size: 12.5pt; margin: 16px 0 6px; border-bottom: 2px solid #c8102e; padding-bottom: 2px; }
table { width: 100%; border-collapse: collapse; }
td { padding: 5px 4px; border-bottom: 1px solid #e6e1d8; vertical-align: top; }
td.jp { font-weight: 600; width: 52%; }
.box { background: #f6f4ef; border-radius: 8px; padding: 8px 10px; font-size: 10pt; }
.bad td.jp { color: #b06a00; }
.said { color: #888; font-size: 9pt; }
ol li { margin: 4px 0; }
.page { break-before: page; }
.muted { color: #777; font-size: 9pt; }
.print { position: fixed; top: 12px; right: 12px; background: #c8102e; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; font: inherit; cursor: pointer; }
details summary { cursor: pointer; font-weight: 600; margin-top: 10px; }
@media print { .print { display: none; } body { margin: 0; max-width: none; } details > *:not(summary) { display: block; } details summary { display: none; } }
`;

export function buildRecap(r) {
  const nice = new Date().toLocaleDateString('de-DE');
  const seen = new Set();
  const mistakes = (r.mistakes || []).filter((m) => m.target_romaji && !seen.has(m.target_romaji) && seen.add(m.target_romaji));
  const quiz = shuffle(
    [...(r.phrases || []).filter(([jp]) => !jp.includes('___')), ...mistakes.map((m) => [m.target_romaji, m.english])]
      .filter(([jp], i, a) => a.findIndex(([x]) => x === jp) === i),
  );
  const masteryText = { mastered: '⭐ Gemeistert', good: '✅ Gut', needs_practice: '🔸 Nochmal üben' }[r.mastery] || '';
  const rows = (list) => `<table>${list.map(([jp, en]) => {
    const hint = soundsHint(jp);
    return `<tr><td class="jp">${esc(jp)}${hint ? `<div class="said">🔊 ${esc(hint)}</div>` : ''}</td><td>${esc(en)}</td></tr>`;
  }).join('')}</table>`;

  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(r.title)} – ${nice}</title><style>${css}</style></head><body>
<button class="print" onclick="print()">📄 Als PDF speichern</button>
<div class="top">
  <div>Heute gelernt · ${nice}${r.name ? ' · ' + esc(r.name) : ''}</div>
  <h1>${esc(r.title)}</h1>
  ${masteryText || r.testScore ? `<span class="score">${masteryText}${r.testScore ? ' · Test ' + esc(r.testScore) : ''}</span>` : ''}
</div>
${r.summary ? `<p class="box">🗣️ <b>Yuki sagt:</b> ${esc(r.summary)}</p>` : ''}
${mistakes.length ? `<h2>⚠️ Daran hapert's noch</h2><table class="bad">${mistakes.map((m) => `<tr><td class="jp">${esc(m.target_romaji)}${m.user_said ? `<div class="said">du: „${esc(m.user_said)}“</div>` : ''}</td><td>${esc(m.english)}${m.tip ? `<div class="said">💡 ${esc(m.tip)}</div>` : ''}</td></tr>`).join('')}</table>` : ''}
${r.phrases?.length ? `<h2>${esc(r.phrasesTitle || '📌 Deine Phrasen')}</h2>${rows(r.phrases)}` : ''}
${r.corrects?.length ? `<h2>✅ Sitzt jetzt</h2><p>${r.corrects.map(esc).join(' · ')}</p>` : ''}
${r.grammar ? `<h2>💡 Merksatz</h2><p class="box">${esc(r.grammar)}</p>` : ''}
${quiz.length ? `<h2 class="page">🧠 Selbsttest (laut sagen!)</h2>
<p class="muted">Sag die Antwort laut auf Japanisch, bevor du nachschaust.</p>
<ol>${quiz.map(([, en]) => `<li>${esc(en)}</li>`).join('')}</ol>
<details><summary>Lösungen anzeigen</summary><div class="page"><h2>Lösungen</h2><ol>${quiz.map(([jp]) => `<li><b>${esc(jp)}</b></li>`).join('')}</ol></div></details>` : ''}
${r.nextUp ? `<h2>➡️ Als Nächstes</h2><p class="box">${esc(r.nextUp)}</p>` : ''}
<p class="muted">Nächstes Mal: zuerst 🔁 Wiederholen. Diese Phrasen kommen nach 1 → 3 → 7 → 14 → 30 Tagen wieder.</p>
</body></html>`;
}

export function openHtml(html) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
  window.open(url, '_blank');
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
