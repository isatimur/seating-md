// Mono: modern black and white. A Didone at display sizes, a geometric sans
// for labels, flush-left type, heavy black bars and inverted tables.

import { SCRIPT } from './stack.mjs';

const BLACK = '#0b0b0b';

export default {
  id: 'mono',
  label: 'Modern black and white',
  mood: 'Gallery poster: high-contrast Didone, geometric sans labels, black bars, flush left.',
  fonts: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..800;1,6..96,400..800', 'Jost:wght@400;500;600'],
  ornament: `<svg viewBox="0 0 120 6" width="120" height="6"><rect width="120" height="6" fill="currentColor"/></svg>`,
  css: `
.theme-mono{--paper:#ffffff;--ink:${BLACK};--muted:#5a5a5a;--accent:${BLACK};--line:${BLACK};--card:#ffffff;--card-ink:${BLACK};--cut:rgba(0,0,0,.2);
  --plan-table:${BLACK};--plan-edge:${BLACK};--plan-chair:${BLACK};--plan-ink:#ffffff;--plan-wall:${BLACK};--plan-feature:#ffffff;--plan-feature-2:rgba(0,0,0,.14);
  --f-display:"Bodoni Moda","Didot","Bodoni 72",${SCRIPT},serif;--f-name:"Bodoni Moda","Didot","Bodoni 72",${SCRIPT},serif;
  --f-text:"Jost","Futura","Avenir Next",${SCRIPT},sans-serif;--f-label:"Jost","Futura","Avenir Next",${SCRIPT},sans-serif;
  --work-accent:${BLACK};--work-tint:#efefef}
.theme-mono .chart{border-top:calc(var(--k)*14mm) solid ${BLACK};padding-top:calc(var(--k)*20mm)}
.theme-mono .ch-head{text-align:start}
.theme-mono .ch-kicker{font-weight:600;letter-spacing:.34em;font-size:1em}
.theme-mono .ch-title{font-style:italic;font-weight:500;font-size:7.6em;line-height:.92;letter-spacing:-.02em;margin:.16em 0 .12em}
.theme-mono .ch-sub{font-family:"Jost",sans-serif;font-style:normal;font-weight:400;font-size:1.5em;letter-spacing:.02em;color:${BLACK}}
.theme-mono .orn{justify-content:flex-start;color:${BLACK}}
.theme-mono .ch-head .orn svg{width:calc(var(--k)*40mm)}
.theme-mono .ch-note{font-size:1.1em}
.theme-mono .ch-label{font-weight:600;letter-spacing:.34em;color:${BLACK};justify-content:flex-start}
.theme-mono .ch-label::before{display:none}
.theme-mono .ch-label::after{border-top:calc(var(--k)*1.2mm) solid ${BLACK}}
.theme-mono .ch-cols{column-rule:calc(var(--k)*.35mm) solid ${BLACK}}
.theme-mono .ix-letter{font-style:italic;font-weight:600;font-size:2.6em;line-height:1;color:${BLACK}}
.theme-mono .ix-list li{font-size:1.02em}
.theme-mono .ix-dots{border-bottom:calc(var(--k)*.3mm) solid #c8c8c8;opacity:1}
.theme-mono .ix-table{color:${BLACK};font-weight:600}
.theme-mono .fp-room{stroke-width:14}
.theme-mono .fp-chair-open{stroke-dasharray:none;stroke-width:4}
.theme-mono .fp-num{font-style:italic;font-weight:600}
.theme-mono .fp-num-inline{font-family:"Jost",sans-serif;font-style:normal;font-weight:600}
.theme-mono .fp-name{font-family:"Jost",sans-serif;font-weight:500;letter-spacing:.12em;text-transform:uppercase}
.theme-mono .fp-feature rect{stroke-dasharray:none;stroke-width:4}
.theme-mono .fp-feature-label{font-family:"Jost",sans-serif;font-weight:600;text-transform:uppercase;fill:${BLACK}}
.theme-mono .pc{align-items:flex-start;text-align:start;justify-content:flex-end;padding:8mm 10mm 7.5mm;border-left:5mm solid ${BLACK}}
.theme-mono .pc .orn{display:none}
.theme-mono .pc-name{--fbase:32pt;font-style:italic;font-weight:500;line-height:1.15}
.theme-mono .pc-table{color:${BLACK};font-weight:600;letter-spacing:.3em}
.theme-mono .escort{background:${BLACK};color:#ffffff;outline-color:${BLACK}}
.theme-mono .es{align-items:flex-start;text-align:start;justify-content:space-between;padding:5mm 6mm}
.theme-mono .es-name{--fbase:21pt;font-style:italic;font-weight:500;color:#ffffff}
.theme-mono .es-table{color:#ffffff;font-weight:600}
.theme-mono .es-num{color:#ffffff;font-style:italic;font-weight:600;font-size:2.6em}
.theme-mono .es-tname{font-family:"Jost",sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;font-size:7pt;color:#bdbdbd}
.theme-mono .tn{background:${BLACK};--fold:rgba(255,255,255,.4)}
.theme-mono .tn-in{color:#ffffff;align-items:flex-start;text-align:start;justify-content:flex-end;padding:16mm 18mm}
.theme-mono .tn-label{color:#ffffff;font-weight:600}
.theme-mono .tn-num{font-style:italic;font-weight:500;font-size:190pt;line-height:.8;letter-spacing:-.03em}
.theme-mono .tn .orn{color:#ffffff;justify-content:flex-start}
.theme-mono .tn .orn svg{width:30mm}
.theme-mono .tn-name{--fbase:15pt;font-family:"Jost",sans-serif;font-weight:500;letter-spacing:.3em;text-transform:uppercase}
.theme-mono .ct-title{font-style:italic;font-weight:500}
`,
};
