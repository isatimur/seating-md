// Kraft: rustic brown paper with a fibre grain. Handwritten names in Caveat,
// rubber-stamp labels in Special Elite, a slab serif for the list, white twine.

import { SCRIPT } from './stack.mjs';

const INK = '#2a1d13';
const GREEN = '#24402f';
const TWINE = '#fffaf1';
// Paper grain: SVG fractal noise tinted brown, tiled.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='260' height='260'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .21 0 0 0 0 .1 0 0 0 .42 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;
const FIBRE = 'repeating-linear-gradient(97deg,rgba(255,255,255,.035) 0 1px,transparent 1px 7px)';

export default {
  id: 'kraft',
  label: 'Rustic kraft',
  mood: 'Brown kraft paper, handwritten names, rubber-stamp labels and white twine.',
  fonts: ['Caveat:wght@500;700', 'Special+Elite', 'Bitter:ital,wght@0,400;0,600;1,400'],
  ornament: `<svg viewBox="0 0 240 30" width="240" height="30" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M6 15c16-6 32 6 48 0s32-6 48 0"/><path d="M138 15c16 6 32-6 48 0s32 6 48 0"/><path d="M120 15c-9-11-21-11-19-3 2 7 13 6 19 3z"/><path d="M120 15c9-11 21-11 19-3-2 7-13 6-19 3z"/><path d="M120 15c-5 6-9 10-15 12"/><path d="M120 15c5 6 9 10 15 12"/><circle cx="120" cy="15" r="2.6" fill="currentColor" stroke="none"/></svg>`,
  css: `
.theme-kraft{--paper:#c39d73;--ink:${INK};--muted:#4b3524;--accent:${GREEN};--line:rgba(42,29,19,.35);--card:#c39d73;--card-ink:${INK};--fold:rgba(42,29,19,.35);--cut:rgba(42,29,19,.25);
  --plan-table:rgba(255,250,241,.86);--plan-edge:${INK};--plan-chair:${INK};--plan-wall:${INK};--plan-feature:rgba(255,250,241,.28);--plan-feature-2:rgba(42,29,19,.16);
  --f-display:"Caveat","Bitter",${SCRIPT},cursive;--f-name:"Caveat","Bitter",${SCRIPT},cursive;
  --f-text:"Bitter","Rockwell",Georgia,${SCRIPT},serif;--f-label:"Special Elite","Courier New",${SCRIPT},monospace;
  --work-accent:${GREEN};--work-tint:#f1e6d6}
.theme-kraft .chart,.theme-kraft .tent,.theme-kraft .escort,.theme-kraft .tn{background-color:#c39d73;background-image:${GRAIN},${FIBRE}}
.theme-kraft .ch-frame{inset:calc(var(--k)*10mm);border:calc(var(--k)*.9mm) dashed rgba(255,250,241,.9);border-radius:calc(var(--k)*3mm)}
.theme-kraft .ch-kicker{letter-spacing:.2em;color:${INK}}
.theme-kraft .ch-title{font-weight:700;font-size:7.4em;line-height:.95;transform:rotate(-1.5deg);margin:.1em 0 .05em}
.theme-kraft .ch-sub{font-family:"Caveat",cursive;font-style:normal;font-size:2.3em;color:${GREEN}}
.theme-kraft .orn{color:${TWINE}}
.theme-kraft .ch-note{font-style:italic}
.theme-kraft .ch-label{color:${INK};letter-spacing:.24em}
.theme-kraft .ch-label::before,.theme-kraft .ch-label::after{border-top:calc(var(--k)*.6mm) dashed rgba(255,250,241,.9)}
.theme-kraft .ix-letter{font-weight:700;font-size:2.6em;line-height:.9;color:${GREEN}}
.theme-kraft .ix-list li{font-size:1.02em}
.theme-kraft .ix-dots{border-bottom-color:${INK};opacity:.45}
.theme-kraft .ix-table{font-family:"Special Elite",monospace;font-weight:400;color:${INK};background:${TWINE};padding:0 .35em;border-radius:.15em}
.theme-kraft .ch-cols{column-rule:calc(var(--k)*.3mm) dashed rgba(42,29,19,.35)}
.theme-kraft .fp-num{font-family:"Caveat",cursive;font-weight:700}
.theme-kraft .fp-name,.theme-kraft .fp-feature-label{font-family:"Special Elite",monospace}
.theme-kraft .fp-feature .fp-feature-tag{fill:${TWINE}}
.theme-kraft .face-in::before{content:"";position:absolute;inset:3mm;border:.45mm dashed rgba(255,250,241,.9);border-radius:1.5mm;pointer-events:none}
.theme-kraft .pc-name{--fbase:36pt;font-weight:700;line-height:1.1}
.theme-kraft .pc-table{color:${INK};background:${TWINE};padding:1mm 2.4mm .6mm;letter-spacing:.16em}
.theme-kraft .es-name{--fbase:25pt;font-weight:700;line-height:1.1}
.theme-kraft .es-table{color:${INK}}
.theme-kraft .es-num{font-family:"Caveat",cursive;font-weight:700;font-size:2.8em;color:${GREEN}}
.theme-kraft .es-tname{font-family:"Special Elite",monospace;font-style:normal;color:${INK}}
.theme-kraft .tn-label{color:${INK}}
.theme-kraft .tn-num{font-family:"Caveat",cursive;font-weight:700;font-size:150pt;line-height:.85;color:${INK}}
.theme-kraft .tn-name{--fbase:34pt;font-weight:700;color:${GREEN}}
.theme-kraft .ct-title{font-family:"Caveat",cursive;font-weight:700;font-size:30pt}
`,
};
