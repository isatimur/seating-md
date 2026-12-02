// Gala: black tie. Roman capitals in Cinzel, art-deco Josefin Sans labels,
// Playfair italics for names, gold leaf on near-black, a sunburst fan.

import { SCRIPT } from './stack.mjs';

const NIGHT = '#0f0e0c';
const GOLD = '#d4b26a';
const IVORY = '#f4ecd8';
const FOIL = 'linear-gradient(100deg,#b38b3f 0%,#f3dc9a 28%,#c69c4c 52%,#f6e3a8 74%,#a97f36 100%)';

// A deco sunburst: rays from the bottom centre, framed by two steps.
const rays = Array.from({ length: 13 }, (_, i) => {
  const a = Math.PI * (1 - (i + 1) / 14);
  const [r1, r2] = [8, i % 2 ? 20 : 26];
  const p = (r) => `${(120 + Math.cos(a) * r).toFixed(1)} ${(30 - Math.sin(a) * r).toFixed(1)}`;
  return `<path d="M${p(r1)}L${p(r2)}"/>`;
}).join('');
const fan = `<svg viewBox="0 0 240 34" width="240" height="34" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">${rays}<path d="M10 30H88M152 30H230"/><path d="M40 25H92M148 25H200" stroke-width=".7"/><path d="M114 30a6 6 0 0 1 12 0" /><path d="M6 30l4-4 4 4-4 4zM226 30l4-4 4 4-4 4z" fill="currentColor" stroke="none"/></svg>`;

export default {
  id: 'gala',
  label: 'Gala gold',
  mood: 'Black tie: Roman capitals, art-deco labels, gold foil on near-black, a sunburst fan.',
  fonts: ['Cinzel:wght@400;500;600;700', 'Josefin+Sans:wght@300;400;600', 'Playfair+Display:ital,wght@1,400;1,500'],
  ornament: fan,
  css: `
.theme-gala{--paper:${NIGHT};--ink:${IVORY};--muted:#b8ab8e;--accent:${GOLD};--line:rgba(212,178,106,.5);--card:${NIGHT};--card-ink:${IVORY};--fold:rgba(212,178,106,.45);--cut:rgba(0,0,0,.4);
  --plan-table:#1d1a15;--plan-edge:${GOLD};--plan-chair:${GOLD};--plan-ink:${IVORY};--plan-wall:${GOLD};--plan-feature:rgba(212,178,106,.06);--plan-feature-2:rgba(212,178,106,.2);
  --f-display:"Cinzel","Trajan Pro",Georgia,${SCRIPT},serif;--f-name:"Playfair Display","Didot",Georgia,${SCRIPT},serif;
  --f-text:"Josefin Sans","Futura","Avenir Next",${SCRIPT},sans-serif;--f-label:"Josefin Sans","Futura","Avenir Next",${SCRIPT},sans-serif;
  --work-accent:#a8853f;--work-tint:#f5eedc}
.theme-gala .ch-frame{inset:calc(var(--k)*10mm);border:calc(var(--k)*.8mm) solid ${GOLD}}
.theme-gala .ch-frame::before{content:"";position:absolute;inset:calc(var(--k)*2.6mm);border:calc(var(--k)*.25mm) solid ${GOLD}}
.theme-gala .ch-frame::after{content:"";position:absolute;left:50%;top:calc(var(--k)*-4mm);width:calc(var(--k)*8mm);height:calc(var(--k)*8mm);background:${NIGHT};border:calc(var(--k)*.8mm) solid ${GOLD};transform:translateX(-50%) rotate(45deg)}
.theme-gala .ch-kicker{font-weight:600;letter-spacing:.42em;font-size:.95em}
.theme-gala .ch-title{font-weight:600;font-size:4.9em;line-height:1.08;letter-spacing:.06em;text-transform:uppercase;margin:.3em 0 .1em;color:${GOLD};background:${FOIL};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}
.theme-gala .ch-sub{font-family:"Playfair Display",Georgia,serif;font-size:1.7em;color:${IVORY}}
.theme-gala .ch-note{letter-spacing:.06em}
.theme-gala .ch-label{font-weight:600;letter-spacing:.44em}
.theme-gala .ix-letter{font-weight:600;font-size:1.9em;line-height:1.1;color:${GOLD}}
.theme-gala .ix-list li{font-weight:300;font-size:1.02em;letter-spacing:.02em}
.theme-gala .ix-dots{border-bottom-color:${GOLD};opacity:.55}
.theme-gala .ix-table{font-family:"Cinzel",serif;font-weight:600;color:${GOLD}}
.theme-gala .fp-num{font-weight:600}
.theme-gala .fp-name{font-weight:400;letter-spacing:.14em;text-transform:uppercase}
.theme-gala .fp-feature-label{fill:${GOLD};text-transform:uppercase}
.theme-gala .fp-feature .fp-feature-tag{fill:${NIGHT}}
.theme-gala .face-in::before{content:"";position:absolute;inset:3mm;border:.4mm solid ${GOLD};pointer-events:none}
.theme-gala .face-in::after{content:"";position:absolute;inset:4.3mm;border:.15mm solid ${GOLD};pointer-events:none}
.theme-gala .pc .orn svg{width:30mm}
.theme-gala .pc-name{--fbase:29pt;font-style:italic;line-height:1.3}
.theme-gala .pc-table{font-weight:600;letter-spacing:.36em}
.theme-gala .escort{outline-color:${NIGHT}}
.theme-gala .es-name{--fbase:19pt;font-style:italic}
.theme-gala .es-table{font-weight:600}
.theme-gala .es-num{font-family:"Cinzel",serif;font-weight:600;color:${GOLD}}
.theme-gala .es-tname{font-family:"Josefin Sans",sans-serif;font-style:normal;letter-spacing:.16em;text-transform:uppercase;font-size:7pt}
.theme-gala .tn-label{font-weight:600;letter-spacing:.5em}
.theme-gala .tn-num{font-weight:600;font-size:132pt;color:${GOLD};background:${FOIL};-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;padding:0 .05em}
.theme-gala .tn-name{--fbase:28pt;font-style:italic}
.theme-gala .tn .orn svg{width:64mm}
.theme-gala .ct-title{font-weight:600;letter-spacing:.06em;text-transform:uppercase;font-size:20pt}
`,
};
