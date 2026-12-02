// Classic: an engraved wedding stationery look. Copperplate script for names,
// Cormorant small caps for labels, navy ink, antique gold double rules.

import { SCRIPT } from './stack.mjs';

const INK = '#1f2b45';
const GOLD = '#9a7f4e';

export default {
  id: 'classic',
  label: 'Classic wedding',
  mood: 'Engraved stationery: copperplate script, navy ink, antique gold double rules.',
  fonts: ['Pinyon+Script', 'Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500', 'Cormorant+SC:wght@500;600'],
  ornament: `<svg viewBox="0 0 240 24" width="240" height="24" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"><path d="M10 12H88"/><path d="M152 12H230"/><path d="M88 12c9 0 11-8 17-8 4 0 5 4 2 6"/><path d="M152 12c-9 0-11-8-17-8-4 0-5 4-2 6"/><path d="M88 12c9 0 11 7 16 7"/><path d="M152 12c-9 0-11 7-16 7"/><path d="M120 5l7 7-7 7-7-7z" fill="currentColor"/><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none"/><circle cx="235" cy="12" r="1.7" fill="currentColor" stroke="none"/></svg>`,
  css: `
.theme-classic{--paper:#fffdf8;--ink:${INK};--muted:#5d6579;--accent:${GOLD};--line:rgba(154,127,78,.45);--card:#fffdf8;--card-ink:${INK};
  --plan-table:#fffdf8;--plan-edge:${INK};--plan-chair:${GOLD};--plan-wall:${INK};--plan-feature:rgba(154,127,78,.07);--plan-feature-2:rgba(154,127,78,.22);
  --f-display:"Pinyon Script","Cormorant Garamond",${SCRIPT},cursive;--f-name:"Pinyon Script","Cormorant Garamond",${SCRIPT},cursive;
  --f-text:"Cormorant Garamond","Iowan Old Style",Georgia,${SCRIPT},serif;--f-label:"Cormorant SC","Cormorant Garamond",Georgia,${SCRIPT},serif;
  --work-accent:${GOLD};--work-tint:#f6f0e3}
.theme-classic .ch-frame{inset:calc(var(--k)*11mm);border:calc(var(--k)*.7mm) solid ${GOLD}}
.theme-classic .ch-frame::after{content:"";position:absolute;inset:calc(var(--k)*2.4mm);border:calc(var(--k)*.25mm) solid ${GOLD}}
.theme-classic .ch-kicker{letter-spacing:.32em;font-weight:600}
.theme-classic .ch-title{font-size:7em;line-height:1.08;margin:.06em 0 0}
.theme-classic .ch-sub{font-size:1.75em;color:${INK}}
.theme-classic .ch-label{font-weight:600;letter-spacing:.36em}
.theme-classic .ix-letter{font-size:2.5em;line-height:1;margin:.05em 0 .12em}
.theme-classic .ix-list li{font-size:1.14em;font-weight:500}
.theme-classic .ix-table{font-family:"Cormorant Garamond",Georgia,serif;font-weight:600;font-size:1.05em}
.theme-classic .fp-num{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500}
.theme-classic .face-in::before{content:"";position:absolute;inset:3.4mm;border:.25mm solid ${GOLD};pointer-events:none}
.theme-classic .face-in::after{content:"";position:absolute;inset:4.4mm;border:.12mm solid ${GOLD};pointer-events:none}
.theme-classic .pc-name{--fbase:31pt;line-height:1.35}
.theme-classic .pc-table{font-weight:600;letter-spacing:.3em;font-size:8.5pt}
.theme-classic .es-name{--fbase:21pt;line-height:1.4}
.theme-classic .es-table{font-weight:600}
.theme-classic .es-num{font-family:"Cormorant Garamond",Georgia,serif;font-weight:500}
.theme-classic .es-tname{font-size:9.5pt}
.theme-classic .tn-num{font-family:"Cormorant Garamond",Georgia,serif;font-weight:400;font-size:132pt}
.theme-classic .tn-label{font-weight:600}
.theme-classic .tn-name{--fbase:30pt}
.theme-classic .ct-title{font-family:"Pinyon Script",${SCRIPT},cursive;font-size:30pt}
`,
};
