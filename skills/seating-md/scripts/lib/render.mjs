// Render an event to self-contained, print-ready HTML files:
//   chart    the seating chart poster: floor plan and an A-Z list of guests
//   cards    tent place cards, two per sheet, upright on both faces after folding
//   escort   escort cards, ten per sheet, in A-Z order for the welcome table
//   numbers  table number tents, one per sheet
//   caterer  the caterer's list, grouped by table, with dietary notes
// A small inline script shrinks text until it fits (data-fit="ok" on <html>).

import { esc, langDir, labelsFor, sortKey, indexLetter, collator, textDir } from './text.mjs';
import { POSTERS, DEFAULT_POSTER, PAPERS, DEFAULT_PAPER, KINDS, KIND_IDS, TENT, ESCORT } from './papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from '../themes/index.mjs';
import { seat } from './assign.mjs';
import { floorPlanSvg } from './plan.mjs';

// ---------------------------------------------------------------- model

/** Seat the guests and sort them. Throws when the plan is incomplete or breaks a rule. */
export function prepare(doc, { assign } = {}) {
  const tableOf = seat(doc, { assign });
  const lang = doc.lang || 'en';
  const coll = collator(lang);
  const tableBy = new Map(doc.tables.map((t) => [t.number, t]));
  const guests = doc.guests.map((g, i) => ({ ...g, index: i, tableNo: tableOf[i], tableRef: tableBy.get(tableOf[i]), key: sortKey(g.name, doc.sortBy) }));
  const sorted = [...guests].sort((a, b) => coll.compare(a.key, b.key) || coll.compare(a.name, b.name) || a.index - b.index);
  const tables = [...doc.tables].sort((a, b) => a.number - b.number);
  const byTable = new Map(tables.map((t) => [t.number, sorted.filter((g) => g.tableNo === t.number)]));
  const counts = new Map(tables.map((t) => [t.number, byTable.get(t.number).length]));
  return { doc, lang, labels: labelsFor(lang, doc.labels), guests, sorted, tables, byTable, counts };
}

// ---------------------------------------------------------------- shared

function pickTheme(id) {
  const theme = THEMES[id];
  if (!theme) throw new Error(`unknown theme "${id}"; use one of: ${THEME_IDS.join(', ')}`);
  return theme;
}

function pickSize(kind, { poster, paper }, doc) {
  if (KINDS[kind].paper === 'poster') {
    const id = poster || doc.poster || DEFAULT_POSTER;
    if (!POSTERS[id]) throw new Error(`unknown poster size "${id}"; use one of: ${Object.keys(POSTERS).join(', ')}`);
    return { id, ...POSTERS[id] };
  }
  const id = paper || doc.paper || DEFAULT_PAPER;
  if (!PAPERS[id]) throw new Error(`unknown paper "${id}"; use one of: ${Object.keys(PAPERS).join(', ')}`);
  return { id, ...PAPERS[id] };
}

// Web fonts for scripts the theme fonts do not cover, added only when used.
const SCRIPT_FONTS = [
  [/[\p{Script=Greek}\p{Script=Cyrillic}]/u, 'Noto+Serif:wght@400;600'],
  [/\p{Script=Arabic}/u, 'Noto+Naskh+Arabic:wght@400;600'],
  [/\p{Script=Hebrew}/u, 'Noto+Serif+Hebrew:wght@400;600'],
  [/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, 'Noto+Serif+JP:wght@400;600'],
  [/\p{Script=Hangul}/u, 'Noto+Serif+KR:wght@400;600'],
  [/\p{Script=Devanagari}/u, 'Noto+Serif+Devanagari:wght@400;600'],
  [/\p{Script=Thai}/u, 'Noto+Serif+Thai:wght@400;600'],
];

function fontLink(themes, doc) {
  const text = JSON.stringify(doc);
  const families = [...new Set([...themes.flatMap((t) => t.fonts || []), ...SCRIPT_FONTS.filter(([re]) => re.test(text)).map(([, f]) => f)])];
  if (!families.length) return '';
  return `<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&amp;')}&amp;display=swap">`;
}

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact;-webkit-text-size-adjust:100%}
body{background:#d8d5cf;min-height:100vh;padding:40px 16px}
.doc{display:flex;flex-direction:column;align-items:center;gap:36px;color:var(--ink);font-family:var(--f-text)}
.page{position:relative;flex:none;width:var(--pw);height:var(--ph);overflow:hidden;background:var(--sheet,#fff);box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 44px rgba(0,0,0,.18);overflow-wrap:anywhere}
.fit{font-size:calc(var(--fbase,1em) * var(--fs,1))}
.fit-one{white-space:nowrap;overflow:hidden;overflow-wrap:normal}
.orn{display:flex;justify-content:center;color:var(--accent)}
.orn svg{display:block;height:auto}
.face{position:absolute;left:0;right:0;overflow:hidden}
.face-back{transform:rotate(180deg)}
.face-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
/* chart */
.chart{display:flex;flex-direction:column;background:var(--paper);padding:calc(var(--k)*30mm) calc(var(--k)*26mm) calc(var(--k)*22mm);font-size:calc(var(--k)*12.5pt)}
.ch-frame{position:absolute;pointer-events:none}
.ch-head{flex:none;text-align:center;position:relative}
.ch-kicker{font-family:var(--f-label);font-size:1.05em;letter-spacing:.28em;text-transform:uppercase;color:var(--accent)}
.ch-title{font-family:var(--f-display);font-weight:400;font-size:5.4em;line-height:1.02;margin:.12em 0 .06em;text-wrap:balance}
.ch-sub{font-size:1.5em;font-style:italic;color:var(--muted)}
.ch-head .orn{margin:.9em 0 .2em}
.ch-head .orn svg{width:calc(var(--k)*110mm)}
.ch-note{margin-top:.5em;font-size:1.15em;color:var(--muted)}
.ch-label{font-family:var(--f-label);font-size:1em;letter-spacing:.3em;text-transform:uppercase;color:var(--accent);text-align:center;display:flex;align-items:center;gap:1.2em}
.ch-label::before,.ch-label::after{content:"";flex:1;height:0;border-top:.25mm solid var(--line)}
.ch-plan{flex:none;height:calc(var(--ph) * var(--plan-share,.3));margin-top:1.6em;display:flex;flex-direction:column;gap:.8em}
.ch-plan svg{flex:1;min-height:0;width:100%}
.ch-find{margin:1.6em 0 1em;flex:none}
.ch-index{flex:1 1 auto;min-height:0;overflow:hidden;--fbase:1em}
.ch-cols{column-count:var(--cols,4);column-gap:2.4em;column-rule:.2mm solid var(--line)}
.ix-group{margin-bottom:.7em}
.ix-letter{font-family:var(--f-display);font-size:1.9em;line-height:1.1;color:var(--accent);break-after:avoid;margin-bottom:.1em}
.ix-list{list-style:none}
.ix-list li{display:flex;align-items:baseline;gap:.35em;line-height:1.48;break-inside:avoid}
.ix-name{flex:0 1 auto;min-width:0}
.ix-dots{flex:1 1 1em;min-width:.8em;border-bottom:.3mm dotted var(--muted);opacity:.7;transform:translateY(-.28em)}
.ix-table{flex:none;font-family:var(--f-label);font-variant-numeric:tabular-nums lining-nums;font-weight:600;color:var(--accent)}
/* fp: floor plan */
.fp-room{fill:var(--plan-floor,transparent);stroke:var(--plan-wall,var(--ink));stroke-width:9}
.fp-top{fill:var(--plan-table,var(--paper));stroke:var(--plan-edge,var(--ink));stroke-width:5}
.fp-chair{fill:var(--plan-chair,var(--accent));stroke:none}
.fp-chair-open{fill:none;stroke:var(--plan-chair,var(--accent));stroke-width:3;stroke-dasharray:6 5}
.fp-num{fill:var(--plan-ink,var(--ink));font-family:var(--f-display)}
.fp-num-inline{font-family:var(--f-label)}
.fp-name{fill:var(--plan-ink,var(--ink));font-family:var(--f-label);letter-spacing:.04em}
.fp-feature rect{fill:var(--plan-feature,rgba(0,0,0,.04));stroke:var(--plan-edge,var(--ink));stroke-width:3;stroke-dasharray:14 8}
.fp-feature .fp-feature-tag{fill:var(--paper);stroke:none}
.fp-feature-label{fill:var(--muted);font-family:var(--f-label);letter-spacing:.12em}
.fp-check-a{fill:var(--paper)}.fp-check-b{fill:var(--plan-feature-2,rgba(0,0,0,.08))}
.fp-hatch-a{fill:var(--paper)}.fp-hatch-b{stroke:var(--plan-feature-2,rgba(0,0,0,.12));stroke-width:6}
.fp-scale line{stroke:var(--muted);stroke-width:4}.fp-scale text{fill:var(--muted);font-family:var(--f-label)}
/* sheets of cards */
.sheet{display:flex;align-items:center;justify-content:center}
.tents{display:flex;flex-direction:column;gap:${TENT.gap}mm}
.tent{position:relative;width:${TENT.w}mm;height:${TENT.face * 2}mm;background:var(--card,var(--paper));color:var(--card-ink,var(--ink))}
.tent .face{height:${TENT.face}mm}
.tent .face-back{top:0}.tent .face-front{bottom:0}
.tent::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:.25mm dashed var(--fold,rgba(0,0,0,.25))}
.fold-tag{position:absolute;top:50%;left:calc(100% + 3mm);transform:translateY(-50%);font:7pt/1 system-ui,sans-serif;color:#8a8a8a;letter-spacing:.08em;text-transform:uppercase;white-space:nowrap}
.crop{position:absolute;width:5mm;height:5mm;border-color:#9a9a9a;border-style:solid;border-width:0}
.c-tl{top:-6mm;left:-6mm;border-right-width:.2mm;border-bottom-width:.2mm}
.c-tr{top:-6mm;right:-6mm;border-left-width:.2mm;border-bottom-width:.2mm}
.c-bl{bottom:-6mm;left:-6mm;border-right-width:.2mm;border-top-width:.2mm}
.c-br{bottom:-6mm;right:-6mm;border-left-width:.2mm;border-top-width:.2mm}
.pc{padding:7mm 9mm 6mm;gap:1.6mm}
.pc .orn svg{width:34mm}
.pc-name{--fbase:30pt;width:100%;line-height:1.25;font-family:var(--f-name)}
.pc-table{font-family:var(--f-label);font-size:8pt;letter-spacing:.24em;text-transform:uppercase;color:var(--accent)}
.escorts{display:grid;grid-template-columns:repeat(${ESCORT.cols},${ESCORT.w}mm);grid-auto-rows:${ESCORT.h}mm;gap:${ESCORT.gapY}mm ${ESCORT.gapX}mm;align-content:center}
.escort{position:relative;background:var(--card,var(--paper));color:var(--card-ink,var(--ink));outline:.2mm solid var(--cut,rgba(0,0,0,.14));overflow:hidden}
.es{padding:5mm 6mm;gap:1mm}
.es-name{--fbase:19pt;width:100%;line-height:1.3;font-family:var(--f-name)}
.es-table{font-family:var(--f-label);font-size:7.5pt;letter-spacing:.22em;text-transform:uppercase;color:var(--accent);display:flex;align-items:baseline;gap:.6em}
.es-num{font-family:var(--f-display);font-size:2.3em;letter-spacing:0;color:var(--card-ink,var(--ink))}
.es-tname{font-size:8.5pt;font-style:italic;color:var(--muted)}
.tn{background:var(--paper)}
.tn .face{height:50%}
.tn .face-back{top:0}.tn .face-front{bottom:0}
.tn::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:.25mm dashed var(--fold,rgba(0,0,0,.25))}
.tn-in{gap:2mm;padding:16mm}
.tn-label{font-family:var(--f-label);font-size:13pt;letter-spacing:.42em;text-transform:uppercase;color:var(--accent)}
.tn-num{font-family:var(--f-display);font-size:118pt;line-height:.92;font-variant-numeric:lining-nums}
.tn-name{--fbase:24pt;width:100%;font-family:var(--f-name);line-height:1.3}
.tn .orn svg{width:46mm}
/* caterer: flowing pages */
.flow{width:var(--pw);min-height:var(--ph);background:#fff;color:#1d1d1d;padding:16mm 16mm 18mm;box-shadow:0 1px 2px rgba(0,0,0,.1),0 18px 44px rgba(0,0,0,.18);font-family:var(--f-text);font-size:9.5pt;line-height:1.4;overflow-wrap:anywhere}
.ct-kicker{font-family:var(--f-label);font-size:8pt;letter-spacing:.26em;text-transform:uppercase;color:var(--work-accent,var(--accent))}
.ct-title{font-family:var(--f-display);font-weight:400;font-size:24pt;line-height:1.1;margin:.15em 0 .1em;color:#111}
.ct-meta{color:#555}
.ct-sum{display:grid;grid-template-columns:repeat(3,1fr) 2.4fr;gap:3mm;margin:7mm 0 8mm;align-items:start}
.ct-box{border:.3mm solid #cfcfcf;padding:3mm 3.5mm;break-inside:avoid}
.ct-box strong{display:block;font-family:var(--f-display);font-weight:400;font-size:22pt;line-height:1;color:#111;font-variant-numeric:lining-nums tabular-nums}
.ct-box>span{font-family:var(--f-label);font-size:7pt;letter-spacing:.2em;text-transform:uppercase;color:#666}
.ct-diets{list-style:none;display:grid;grid-template-columns:1fr auto;gap:.5mm 4mm;margin-top:1.5mm;font-size:8.5pt}
.ct-diets li{display:contents}
.ct-diets em{font-style:normal;font-weight:700;text-align:end;font-variant-numeric:tabular-nums}
.ct-table{break-inside:avoid;margin-bottom:6mm}
.ct-table h2{display:flex;align-items:baseline;justify-content:space-between;gap:4mm;font-family:var(--f-display);font-weight:400;font-size:14pt;border-bottom:.5mm solid var(--work-accent,var(--accent));padding-bottom:1mm;margin-bottom:1mm;color:#111}
.ct-table h2 small{font-family:var(--f-label);font-size:7.5pt;letter-spacing:.16em;text-transform:uppercase;color:#666;white-space:nowrap}
.ct-table table{width:100%;border-collapse:collapse}
.ct-table th{font-family:var(--f-label);font-weight:600;font-size:7pt;letter-spacing:.18em;text-transform:uppercase;color:#777;text-align:start;padding:1.2mm 2mm}
.ct-table td{padding:1.3mm 2mm;border-bottom:.2mm solid #e4e4e4;vertical-align:top}
.ct-table td:first-child{width:52%}
.ct-diet{background:var(--work-tint,#f4f1e8);font-weight:600}
.ct-kid{display:inline-block;margin-inline-start:2mm;padding:0 1.6mm;border:.25mm solid #999;border-radius:2mm;font-family:var(--f-label);font-size:6.5pt;letter-spacing:.12em;text-transform:uppercase;color:#555;vertical-align:.15em}
.ct-none{color:#9a9a9a}
@media print{
  html,body{width:var(--pw)}
  body{background:none;padding:0;min-height:0}
  .doc{display:block}
  .page{box-shadow:none;break-after:page}
  .page:last-child{break-after:auto}
  .flow{box-shadow:none;padding:0;min-height:0;width:auto}
}
/* preview */
.pv{display:flex;flex-wrap:wrap;gap:40px;justify-content:center;align-items:flex-start}
.pv-fig{display:flex;flex-direction:column;align-items:center;gap:14px}
.pv-fig figcaption{font:500 15px/1.3 system-ui,-apple-system,"Segoe UI",sans-serif;color:#222}
.pv-fig figcaption span{color:#5f6368;font-weight:400}
.pv-fig .doc{gap:18px}
.pv-chart{zoom:.3}
.pv-card{zoom:.62}
.pv-card .tent::after{display:none}
`;

// Fit text: binary search on --fs between data-min and data-max for every .fit.
// Elements with data-key count toward the readable-size check (data-scale on <html>).
// One-line names (.fit-one) check width only: tall script glyphs must not shrink them.
const FIT_SCRIPT = `(function(){function over(e){return (!e.classList.contains('fit-one')&&e.scrollHeight>e.clientHeight+1)||e.scrollWidth>e.clientWidth+1}
function one(e){var hi=parseFloat(e.getAttribute('data-max')||'1'),lo=parseFloat(e.getAttribute('data-min')||'0.4');e.style.setProperty('--fs',String(hi));if(!over(e)){e.setAttribute('data-scale',String(hi));return true}
for(var i=0;i<12;i++){var m=(lo+hi)/2;e.style.setProperty('--fs',String(m));if(over(e))hi=m;else lo=m}var s=Math.floor(lo*1000)/1000;e.style.setProperty('--fs',String(s));e.setAttribute('data-scale',String(s));return !over(e)}
function fit(){var bad=0,low=1;document.querySelectorAll('.fit').forEach(function(e){if(!one(e))bad++;if(e.hasAttribute('data-key'))low=Math.min(low,parseFloat(e.getAttribute('data-scale')))});var r=document.documentElement;r.setAttribute('data-fit',bad?'overflow':'ok');r.setAttribute('data-scale',String(low))}
fit();if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);addEventListener('load',fit);addEventListener('beforeprint',fit)})();`;

function page({ doc, themes, size, body, webfonts, kind, title }) {
  const lang = doc.lang || 'en';
  const margin = kind === 'caterer' ? '14mm 14mm 16mm' : '0';
  return `<!doctype html>
<html lang="${esc(lang)}" dir="${langDir(lang)}" data-fit="pending">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
${webfonts ? fontLink(themes, doc) : ''}
<style>
@page{size:${size.w}mm ${size.h}mm;margin:${margin}}
:root{--pw:${size.w}mm;--ph:${size.h}mm}
${BASE_CSS}
${themes.map((t) => t.css).join('\n')}
</style>
</head>
<body class="kind-${kind}">
${body}
<script>${FIT_SCRIPT}</script>
</body>
</html>
`;
}

const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const tableWord = (m, t) => `${esc(m.labels.table)} ${t.number}${t.name ? ` · ${esc(t.name)}` : ''}`;
const dirAttr = (text) => (textDir(text) === 'auto' ? ' dir="auto"' : ` dir="${textDir(text)}"`);
const orn = (theme, cls = '') => (theme.ornament ? `<div class="orn${cls}" aria-hidden="true">${theme.ornament}</div>` : '');
const plural = (m, count, one, many) => `${count} ${count === 1 ? m.labels[one] : m.labels[many]}`;

// ---------------------------------------------------------------- kinds

function chartBody(m, theme, size, id) {
  const { doc, labels } = m;
  const k = (size.w / 420).toFixed(4);
  const groups = [];
  for (const g of m.sorted) {
    const letter = indexLetter(g.key);
    if (!groups.length || groups.at(-1).letter !== letter) groups.push({ letter, items: [] });
    groups.at(-1).items.push(g);
  }
  const cols = m.sorted.length <= 24 ? 2 : m.sorted.length <= 60 ? 3 : m.sorted.length <= 90 ? 4 : 5;
  const kicker = [doc.date, doc.venue].filter(Boolean).map(esc).join(' <span class="dot">·</span> ');
  const share = size.h / size.w > 1.45 ? 0.33 : 0.3;
  return `<section class="page chart" style="--k:${k};--plan-share:${share}">
<div class="ch-frame" aria-hidden="true"></div>
<header class="ch-head">
${kicker ? `<p class="ch-kicker">${kicker}</p>` : ''}
<h1 class="ch-title"${dirAttr(doc.title)}>${esc(doc.title)}</h1>
${doc.subtitle ? `<p class="ch-sub"${dirAttr(doc.subtitle)}>${esc(doc.subtitle)}</p>` : ''}
${orn(theme)}
${doc.note ? `<p class="ch-note"${dirAttr(doc.note)}>${esc(doc.note)}</p>` : ''}
</header>
<figure class="ch-plan"><figcaption class="ch-label">${esc(labels.plan)}</figcaption>${floorPlanSvg(doc, { counts: m.counts, labels, id })}</figure>
<h2 class="ch-label ch-find">${esc(labels.findSeat)}</h2>
<div class="ch-index fit" data-key data-max="2" data-min="0.4" style="--cols:${cols}"><div class="ch-cols">
${groups
  .map(
    (gr) =>
      `<section class="ix-group"><h3 class="ix-letter">${esc(gr.letter)}</h3><ol class="ix-list">${gr.items
        .map((g) => `<li><span class="ix-name"${dirAttr(g.name)}>${esc(g.name)}</span><span class="ix-dots"></span><span class="ix-table">${g.tableNo}</span></li>`)
        .join('')}</ol></section>`,
  )
  .join('\n')}
</div></div>
</section>`;
}

const crops = '<span class="crop c-tl"></span><span class="crop c-tr"></span><span class="crop c-bl"></span><span class="crop c-br"></span>';

function placeFace(m, theme, g) {
  return `<div class="face-in pc">${orn(theme)}<p class="pc-name fit fit-one" data-min="0.3"${dirAttr(g.name)}>${esc(g.name)}</p><p class="pc-table">${tableWord(m, g.tableRef)}</p></div>`;
}

function cardsBody(m, theme) {
  return chunk(m.sorted, KINDS.cards.perSheet)
    .map(
      (pair) => `<section class="page sheet"><div class="tents">${pair
        .map(
          (g) => `<article class="tent" data-guest="${g.index}">
<div class="face face-back">${placeFace(m, theme, g)}</div>
<div class="face face-front">${placeFace(m, theme, g)}</div>
${crops}<span class="fold-tag">${esc(m.labels.fold)}</span></article>`,
        )
        .join('\n')}</div></section>`,
    )
    .join('\n');
}

function escortBody(m) {
  return chunk(m.sorted, KINDS.escort.perSheet)
    .map(
      (set) => `<section class="page sheet"><div class="escorts">${set
        .map(
          (g) => `<article class="escort"><div class="face-in es"><p class="es-name fit fit-one" data-min="0.35"${dirAttr(g.name)}>${esc(g.name)}</p><p class="es-table"><span>${esc(m.labels.table)}</span><span class="es-num">${g.tableNo}</span></p>${g.tableRef.name ? `<p class="es-tname"${dirAttr(g.tableRef.name)}>${esc(g.tableRef.name)}</p>` : ''}</div></article>`,
        )
        .join('\n')}</div></section>`,
    )
    .join('\n');
}

function numberFace(m, theme, t) {
  return `<div class="face-in tn-in"><p class="tn-label">${esc(m.labels.table)}</p><p class="tn-num">${t.number}</p>${orn(theme)}${t.name ? `<p class="tn-name fit fit-one" data-min="0.4"${dirAttr(t.name)}>${esc(t.name)}</p>` : ''}</div>`;
}

function numbersBody(m, theme) {
  return m.tables
    .map((t) => `<section class="page tn" data-table="${t.number}"><div class="face face-back">${numberFace(m, theme, t)}</div><div class="face face-front">${numberFace(m, theme, t)}</div></section>`)
    .join('\n');
}

/** Dietary notes counted case-insensitively, in first-seen spelling. */
export function dietaryCounts(guests) {
  const map = new Map();
  for (const g of guests) {
    const note = String(g.dietary || '').trim();
    if (!note) continue;
    const k = note.toLocaleLowerCase();
    if (!map.has(k)) map.set(k, { note, count: 0 });
    map.get(k).count++;
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.note.localeCompare(b.note));
}

function catererBody(m) {
  const { doc, labels } = m;
  const kids = m.guests.filter((g) => g.child).length;
  const diets = dietaryCounts(m.guests);
  const meta = [doc.date, doc.venue].filter(Boolean).map(esc).join(' · ');
  const tables = m.tables
    .filter((t) => m.byTable.get(t.number).length)
    .map((t) => {
      const list = m.byTable.get(t.number);
      const tk = list.filter((g) => g.child).length;
      const info = [plural(m, list.length, 'guest', 'guests'), tk ? plural(m, tk, 'child', 'children') : ''].filter(Boolean).map(esc).join(' · ');
      return `<section class="ct-table" data-table="${t.number}"><h2><span>${tableWord(m, t)}</span><small>${info}</small></h2>
<table><thead><tr><th>${esc(labels.name)}</th><th>${esc(labels.dietary)}</th></tr></thead><tbody>${list
        .map((g) => `<tr${g.dietary ? ' class="ct-diet"' : ''}><td${dirAttr(g.name)}>${esc(g.name)}${g.child ? `<span class="ct-kid">${esc(labels.child)}</span>` : ''}</td><td${g.dietary ? dirAttr(g.dietary) : ''}>${g.dietary ? esc(g.dietary) : `<span class="ct-none">—</span>`}</td></tr>`)
        .join('')}</tbody></table></section>`;
    })
    .join('\n');
  return `<article class="flow">
<header><p class="ct-kicker">${esc(labels.caterer)}</p><h1 class="ct-title"${dirAttr(doc.title)}>${esc(doc.title)}</h1>${meta ? `<p class="ct-meta">${meta}</p>` : ''}</header>
<section class="ct-sum">
<div class="ct-box"><strong>${m.guests.length}</strong><span>${esc(labels.guests)}</span></div>
<div class="ct-box"><strong>${m.guests.length - kids}</strong><span>${esc(labels.adults)}</span></div>
<div class="ct-box"><strong>${kids}</strong><span>${esc(labels.children)}</span></div>
<div class="ct-box"><span>${esc(labels.dietary)}</span>${diets.length ? `<ul class="ct-diets">${diets.map((d) => `<li><span${dirAttr(d.note)}>${esc(d.note)}</span><em>${d.count}</em></li>`).join('')}</ul>` : `<p class="ct-none">${esc(labels.none)}</p>`}</div>
</section>
${tables}
</article>`;
}

// ---------------------------------------------------------------- public

/** The number of printed pages a kind needs, or null when the text flows. */
export function expectedPages(m, kind) {
  if (kind === 'chart') return 1;
  if (kind === 'numbers') return m.tables.length;
  if (kind === 'caterer') return null;
  return Math.ceil(m.guests.length / KINDS[kind].perSheet);
}

/** Render one kind of output. Options override the event's theme and sizes. */
export function renderKind(doc, kind, { theme, poster, paper, webfonts = true, assign, model } = {}) {
  if (!KINDS[kind]) throw new Error(`unknown output "${kind}"; use one of: ${KIND_IDS.join(', ')}`);
  const t = pickTheme(theme || doc.theme || DEFAULT_THEME);
  const size = pickSize(kind, { poster, paper }, doc);
  const m = model || prepare(doc, { assign });
  const inner =
    kind === 'chart' ? chartBody(m, t, size, t.id) : kind === 'cards' ? cardsBody(m, t) : kind === 'escort' ? escortBody(m, t) : kind === 'numbers' ? numbersBody(m, t) : catererBody(m);
  const body = `<main class="doc theme-${t.id} doc-${kind}">\n${inner}\n</main>`;
  return page({ doc, themes: [t], size, body, webfonts, kind, title: `${doc.title} · ${KINDS[kind].label}` });
}

/** Render every kind. Returns { [file name]: html }. */
export function renderAll(doc, opts = {}) {
  const model = prepare(doc, opts);
  return Object.fromEntries(KIND_IDS.map((kind) => [KINDS[kind].file, renderKind(doc, kind, { ...opts, model })]));
}

/** The chart, a place card and an escort card in several themes, side by side. */
export function renderPreview(doc, { themes = THEME_IDS.slice(0, 3), poster, paper, webfonts = true, assign } = {}) {
  const list = themes.map(pickTheme);
  const size = pickSize('chart', { poster }, doc);
  const m = prepare(doc, { assign });
  const g = m.sorted[0];
  const figs = list
    .map(
      (t) => `<figure class="pv-fig"><div class="doc theme-${t.id}"><div class="pv-chart">${chartBody(m, t, size, `pv-${t.id}`)}</div>
<div class="pv-card"><article class="tent" style="height:${TENT.face}mm"><div class="face face-front" style="top:0">${placeFace(m, t, g)}</div></article></div></div>
<figcaption>${esc(t.id)} <span>· ${esc(t.label)}</span></figcaption></figure>`,
    )
    .join('\n');
  void paper;
  return page({ doc, themes: list, size, body: `<div class="pv">${figs}</div>`, webfonts, kind: 'preview', title: `${doc.title} · themes` });
}
