// Garden: a botanical print. Soft Fraunces italics, Karla labels, a sage
// arbor arch around the chart, leafy sprigs and rose-coloured chairs.

import { SCRIPT } from './stack.mjs';

const FOREST = '#213a2b';
const SAGE = '#5f8457';
const ROSE = '#b5657a';

// Leaves along a curved stem, as rotated ellipses; two rose berries.
const LEAVES = [
  [44, 15, -35], [64, 25, 30], [84, 13, -25], [104, 24, 35], [136, 25, -35], [156, 14, 28], [176, 26, -28], [196, 15, 35],
];
const sprig = `<svg viewBox="0 0 240 40" width="240" height="40"><path d="M24 20C70 8 170 33 216 19" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>${LEAVES.map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="10" ry="3.8" transform="rotate(${r} ${x} ${y})" fill="currentColor"/>`).join('')}<circle cx="120" cy="21" r="3.6" fill="${ROSE}"/><circle cx="127" cy="16" r="2.4" fill="${ROSE}"/><circle cx="20" cy="21" r="2" fill="currentColor"/><circle cx="220" cy="19" r="2" fill="currentColor"/></svg>`;

export default {
  id: 'garden',
  label: 'Garden',
  mood: 'Botanical print: soft serif italics, sage leaves, a garden arch and rose accents.',
  fonts: ['Fraunces:ital,opsz,wght@0,9..144,300..600;1,9..144,300..600', 'Karla:wght@400;500;700'],
  ornament: sprig,
  css: `
.theme-garden{--paper:#f3f6ef;--ink:${FOREST};--muted:#58705e;--accent:${SAGE};--line:rgba(95,132,87,.45);--card:#f3f6ef;--card-ink:${FOREST};--cut:rgba(33,58,43,.18);
  --plan-table:#e2ead9;--plan-edge:${FOREST};--plan-chair:${ROSE};--plan-wall:${SAGE};--plan-feature:rgba(95,132,87,.08);--plan-feature-2:rgba(95,132,87,.22);
  --f-display:"Fraunces","Iowan Old Style",Georgia,${SCRIPT},serif;--f-name:"Fraunces","Iowan Old Style",Georgia,${SCRIPT},serif;
  --f-text:"Fraunces","Iowan Old Style",Georgia,${SCRIPT},serif;--f-label:"Karla","Avenir Next","Segoe UI",${SCRIPT},sans-serif;
  --work-accent:${SAGE};--work-tint:#eaf1e4}
.theme-garden .ch-frame{inset:calc(var(--k)*12mm);border:calc(var(--k)*.6mm) solid ${SAGE};border-radius:50% 50% calc(var(--k)*4mm) calc(var(--k)*4mm) / calc(var(--k)*80mm) calc(var(--k)*80mm) calc(var(--k)*4mm) calc(var(--k)*4mm)}
.theme-garden .ch-frame::after{content:"";position:absolute;inset:calc(var(--k)*3mm);border:calc(var(--k)*.2mm) solid ${SAGE};border-radius:inherit}
.theme-garden .chart{padding-top:calc(var(--k)*40mm)}
.theme-garden .ch-kicker{font-weight:700;letter-spacing:.3em;color:${ROSE}}
.theme-garden .ch-title{font-style:italic;font-weight:300;font-size:6.6em;line-height:1;letter-spacing:-.01em;font-variation-settings:"SOFT" 100,"WONK" 1}
.theme-garden .ch-sub{font-weight:300;font-size:1.7em;color:${FOREST}}
.theme-garden .ch-label{font-weight:700;letter-spacing:.32em}
.theme-garden .ix-letter{font-style:italic;font-weight:400;font-size:2.4em;line-height:1;color:${ROSE};font-variation-settings:"SOFT" 100}
.theme-garden .ix-list li{font-size:1.06em;font-weight:400}
.theme-garden .ix-table{font-family:"Karla",sans-serif;font-weight:700;color:${SAGE}}
.theme-garden .fp-top{stroke:${SAGE};stroke-width:5}
.theme-garden .fp-num{font-style:italic;font-weight:400}
.theme-garden .fp-name{font-weight:500}
.theme-garden .pc .orn svg{width:42mm}
.theme-garden .pc-name{--fbase:31pt;font-style:italic;font-weight:300;font-variation-settings:"SOFT" 100,"WONK" 1}
.theme-garden .pc-table{font-weight:700;color:${SAGE}}
.theme-garden .face-in::before{content:"";position:absolute;inset:3.4mm;border:.3mm solid ${SAGE};border-radius:3mm;pointer-events:none}
.theme-garden .escort{border-top:2.2mm solid ${SAGE}}
.theme-garden .es-name{--fbase:21pt;font-style:italic;font-weight:300;font-variation-settings:"SOFT" 100}
.theme-garden .es-table{font-weight:700}
.theme-garden .es-num{font-style:italic;font-weight:400;color:${ROSE}}
.theme-garden .tn-num{font-style:italic;font-weight:300;font-size:150pt;line-height:.9;color:${FOREST};font-variation-settings:"SOFT" 100,"WONK" 1}
.theme-garden .tn-label{font-weight:700;color:${ROSE}}
.theme-garden .tn-name{--fbase:28pt;font-style:italic;font-weight:300}
.theme-garden .tn .orn svg{width:60mm}
.theme-garden .ct-title{font-style:italic;font-weight:300}
`,
};
