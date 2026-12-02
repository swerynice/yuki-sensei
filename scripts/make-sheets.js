// Generates printable study sheets (HTML + PDF via Microsoft Edge headless).
// Usage: npm run sheets
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { phases, lessons } from '../docs/js/lessons.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const css = `
@page { size: A4; margin: 14mm; }
body { font-family: "Segoe UI", system-ui, sans-serif; color: #1d1b19; font-size: 11pt; }
h1 { color: #c8102e; margin: 0 0 4px; }
h2 { border-bottom: 2px solid #c8102e; padding-bottom: 3px; margin: 22px 0 6px; font-size: 14pt; }
.lesson { break-inside: avoid; margin-bottom: 14px; }
.lesson h3 { margin: 10px 0 2px; font-size: 12pt; }
.scn, .gr { margin: 2px 0; color: #555; font-size: 9.5pt; }
.gr { background: #f6f4ef; padding: 4px 7px; border-radius: 4px; }
table { width: 100%; border-collapse: collapse; margin-top: 5px; }
td { padding: 4px 6px; border-bottom: 1px solid #e6e1d8; vertical-align: top; }
td.jp { font-weight: 600; width: 55%; }
.tips { columns: 2; font-size: 10pt; }
.card { border: 3px solid #c8102e; border-radius: 10px; padding: 14px 18px; break-inside: avoid; margin-top: 10px; }
.card .ja { font-size: 15pt; line-height: 1.7; }
.card li { font-size: 13pt; list-style: none; margin: 3px 0; }
.page { break-before: page; }
.muted { color: #777; font-size: 9pt; }
`;

const pronunciation = `
<h2>Aussprache-Spickzettel</h2>
<ul class="tips">
<li><b>Vokale</b> immer gleich: a (Vater), i (Igel), u (kurz, fast verschluckt), e (Bett), o (Ofen).</li>
<li><b>Lange Vokale</b> zählen doppelt: <i>ou / uu / ee</i> = lang ziehen (arigatou = arigatoo).</li>
<li><b>u am Ende</b> fällt oft weg: <i>desu</i> ≈ „dess“, <i>-masu</i> ≈ „-mass“.</li>
<li><b>r</b> = kurz getipptes r/l/d (Zungenspitze tippt einmal), nie gerollt.</li>
<li><b>Doppelkonsonant</b> (tt, kk, pp) = kurze Pause davor: <i>kitte</i> „kit-te“.</li>
<li><b>tsu</b> wie „Zu“ in „Zug“. <b>fu</b> = sanftes Pusten zwischen f und h.</li>
<li><b>n</b> am Silbenende ist eine eigene Silbe: <i>kon-ni-chi-wa</i>.</li>
<li><b>Ton</b> eher flach und gleichmäßig, Silben gleich lang (wie ein Metronom).</li>
</ul>`;

const allergyCard = `
<div class="page"></div>
<h2>Allergie-Karte (zum Vorzeigen im Restaurant)</h2>
<p class="muted">Ausdrucken oder als Foto aufs Handy. Zutreffendes ankreuzen. Der japanische Text ist fürs Personal, du musst ihn nicht lesen.</p>
<div class="card">
  <div class="ja">
    すみません。<br>
    私（または友人）は、以下の食べ物に重いアレルギーがあります。<br>
    少量でも危険です。この料理に入っていますか？<br>
    調理器具や油の共有も避けてください。
  </div>
  <p class="muted">Sorry. I (or my friend) have a severe allergy to the foods below. Even small amounts are dangerous. Does this dish contain them? Please also avoid shared utensils/oil.</p>
  <ul>
    <li>☐ ピーナッツ — peanuts</li>
    <li>☐ ナッツ類（くるみ・アーモンドなど） — tree nuts</li>
    <li>☐ えび・かに — shrimp / crab</li>
    <li>☐ 魚介類 — seafood / fish</li>
    <li>☐ 卵 — egg</li>
    <li>☐ 乳製品（牛乳・チーズ） — dairy</li>
    <li>☐ 小麦 — wheat / gluten</li>
    <li>☐ そば — buckwheat</li>
    <li>☐ ごま — sesame</li>
    <li>☐ 豚肉 — pork</li>
    <li>☐ アルコール（みりん・料理酒を含む） — alcohol (incl. mirin / cooking sake)</li>
  </ul>
  <div class="ja">ありがとうございます！</div>
</div>
<div class="card">
  <b>Notfall:</b> Krankenwagen / Feuerwehr <b>119</b> · Polizei <b>110</b> ·
  Japan Visitor Hotline (Englisch, 24 h) <b>050-3816-2787</b><br>
  <span class="ja">救急車を呼んでください！</span> — kyuukyuusha o yonde kudasai! (Bitte rufen Sie einen Krankenwagen!)
</div>`;

function lessonBlock(l) {
  const rows = l.phrases.map(([jp, en]) => `<tr><td class="jp">${esc(jp)}</td><td>${esc(en)}</td></tr>`).join('');
  return `<div class="lesson">
  <h3>${l.id}. ${esc(l.title)}</h3>
  <p class="scn">🎬 ${esc(l.scenario)}</p>
  <p class="gr">💡 ${esc(l.grammar)}</p>
  ${rows ? `<table>${rows}</table>` : ''}
</div>`;
}

function page(title, body) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${css}</style></head><body>${body}</body></html>`;
}

const allBody = `
<h1>Japanisch sprechen – Lernzettel</h1>
<p class="muted">Romaji · Reise-Japanisch · Ziel: Japan, Oktober 2027 · <a href="Lernzettel-komplett.pdf">als PDF</a></p>
${pronunciation}
${phases.map((ph) => `<h2>Phase ${ph.id}: ${esc(ph.title)} <span class="muted">(${esc(ph.target)})</span></h2>${lessons.filter((l) => l.phase === ph.id).map(lessonBlock).join('')}`).join('')}
${allergyCard}`;

const outDir = path.resolve('docs', 'downloads');
fs.mkdirSync(outDir, { recursive: true });
const htmlAll = page('Lernzettel – alle Lektionen', allBody);
fs.writeFileSync(path.join(outDir, 'Lernzettel-komplett.html'), htmlAll);
fs.writeFileSync(path.join(outDir, 'Allergie-Karte.html'), page('Allergie-Karte', allergyCard.replace('<div class="page"></div>', '')));

// PDF via Edge
const edgeCandidates = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
];
const edge = edgeCandidates.find((p) => fs.existsSync(p));
if (!edge) {
  console.log('Edge nicht gefunden – HTML liegt in Lernzettel/, im Browser öffnen und als PDF drucken.');
} else {
  for (const name of ['Lernzettel-komplett', 'Allergie-Karte']) {
    const src = 'file:///' + path.join(outDir, name + '.html').replace(/\\/g, '/');
    execFileSync(edge, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${path.join(outDir, name + '.pdf')}`, src], { stdio: 'ignore' });
    console.log('✓', name + '.pdf');
  }
}
