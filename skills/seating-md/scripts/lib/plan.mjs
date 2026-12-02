// Draw the floor plan as inline SVG from table positions in metres.
// Tables without positions are laid out in rows. Chairs are filled for guests
// and left open for empty seats. Every label is escaped.

import { esc, textDir } from './text.mjs';

const SEAT = 0.62; // metres of table edge per guest
const CHAIR = 0.21; // chair radius
const GAP = 0.3; // chair centre distance from the table edge

/** Table outline and chair positions, centred on 0,0, before rotation. */
export function tableShape(t) {
  const chairs = [];
  if (t.shape === 'round') {
    const r = Math.max(0.5, (t.seats * SEAT) / (2 * Math.PI));
    for (let i = 0; i < t.seats; i++) {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / t.seats;
      chairs.push({ x: Math.cos(a) * (r + GAP), y: Math.sin(a) * (r + GAP) });
    }
    return { kind: 'round', r, w: 2 * r, h: 2 * r, chairs };
  }
  if (t.shape === 'long') {
    // A head table: every chair on one side, facing the room.
    const w = Math.max(1.2, t.seats * SEAT);
    const h = 0.8;
    const step = t.seats > 1 ? (w - SEAT) / (t.seats - 1) : 0;
    for (let i = 0; i < t.seats; i++) chairs.push({ x: t.seats > 1 ? -w / 2 + SEAT / 2 + i * step : 0, y: -h / 2 - GAP });
    return { kind: 'rect', w, h, chairs };
  }
  // rect: chairs on both long sides; an odd seat goes at the end.
  const side = Math.floor(t.seats / 2);
  const w = Math.max(1.2, Math.max(side, 1) * SEAT);
  const h = 1.0;
  const step = side > 1 ? (w - SEAT) / (side - 1) : 0;
  for (let i = 0; i < side; i++) {
    const x = side > 1 ? -w / 2 + SEAT / 2 + i * step : 0;
    chairs.push({ x, y: -h / 2 - GAP }, { x, y: h / 2 + GAP });
  }
  if (t.seats % 2) chairs.push({ x: w / 2 + GAP, y: 0 });
  return { kind: 'rect', w, h, chairs };
}

const rot = (p, deg) => {
  const a = (deg * Math.PI) / 180;
  const [c, s] = [Math.round(Math.cos(a)), Math.round(Math.sin(a))];
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
};

/** The footprint of a table with its chairs, as width and height in metres. */
function footprint(t) {
  const s = tableShape(t);
  const turned = t.rotate === 90 || t.rotate === 270;
  const w = s.w + 2 * (GAP + CHAIR);
  const h = s.h + 2 * (GAP + CHAIR);
  return turned ? { w: h, h: w } : { w, h };
}

/** Tables with positions, and the room. Without positions, tables flow in rows. */
export function layout(doc) {
  const tables = doc.tables;
  if (tables.every((t) => typeof t.x === 'number') && doc.room) return { room: doc.room, tables, features: doc.features || [], auto: false };
  const AISLE = 1.4;
  const prints = tables.map(footprint);
  const area = prints.reduce((s, p) => s + (p.w + AISLE) * (p.h + AISLE), 0);
  const target = Math.max(Math.sqrt(area * 1.7), Math.max(...prints.map((p) => p.w + AISLE)));
  const rows = [];
  let row = { items: [], w: 0, h: 0 };
  tables.forEach((t, i) => {
    const p = prints[i];
    if (row.items.length && row.w + p.w + AISLE > target) {
      rows.push(row);
      row = { items: [], w: 0, h: 0 };
    }
    row.items.push({ t, p });
    row.w += p.w + AISLE;
    row.h = Math.max(row.h, p.h + AISLE);
  });
  rows.push(row);
  const width = Math.max(...rows.map((r) => r.w)) + AISLE;
  const depth = rows.reduce((s, r) => s + r.h, 0) + AISLE;
  const placed = [];
  let y = AISLE;
  for (const r of rows) {
    let x = (width - r.w + AISLE) / 2;
    for (const { t, p } of r.items) {
      placed.push({ ...t, x: x + p.w / 2, y: y + (r.h - AISLE) / 2 });
      x += p.w + AISLE;
    }
    y += r.h;
  }
  return { room: { width: +width.toFixed(2), depth: +depth.toFixed(2) }, tables: placed, features: [], auto: true };
}

const n = (v) => +(v * 100).toFixed(1); // metres to SVG units (centimetres)

/** Rough text width in ems, for squeezing long names into a table. */
function emWidth(text) {
  let w = 0;
  for (const ch of String(text)) w += /[ᄀ-ᇿ⺀-꓏가-힯豈-﫿＀-￯]/u.test(ch) ? 1 : /[A-Z]/.test(ch) ? 0.68 : 0.55;
  return w;
}

function label(text, x, y, size, maxWidth, cls, extra = '') {
  const dir = textDir(text) === 'rtl' ? ' direction="rtl"' : '';
  const squeeze = emWidth(text) * size > maxWidth ? ` textLength="${n(maxWidth)}" lengthAdjust="spacingAndGlyphs"` : '';
  return `<text class="${cls}" x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="middle"${dir}${squeeze}${extra}>${esc(text)}</text>`;
}

/**
 * The floor plan SVG.
 * counts: Map of table number to guests seated. id: a suffix that keeps pattern ids unique.
 */
export function floorPlanSvg(doc, { counts = new Map(), labels = {}, id = 'p' } = {}) {
  const { room, tables, features } = layout(doc);
  const pad = 0.6;
  const vb = `${n(-pad)} ${n(-pad)} ${n(room.width + 2 * pad)} ${n(room.depth + 2 * pad)}`;
  const out = [];
  out.push(`<svg class="fp" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(labels.plan || 'Floor plan')}" preserveAspectRatio="xMidYMid meet">`);
  out.push(`<defs><pattern id="fp-check-${id}" width="100" height="100" patternUnits="userSpaceOnUse"><rect class="fp-check-a" width="100" height="100"/><rect class="fp-check-b" width="50" height="50"/><rect class="fp-check-b" x="50" y="50" width="50" height="50"/></pattern>`);
  out.push(`<pattern id="fp-hatch-${id}" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="fp-hatch-a" width="24" height="24"/><line class="fp-hatch-b" x1="0" y1="0" x2="0" y2="24"/></pattern></defs>`);
  out.push(`<rect class="fp-room" x="0" y="0" width="${n(room.width)}" height="${n(room.depth)}"/>`);
  for (const f of features) {
    const kind = f.kind || 'other';
    // Inline style: theme CSS would override a fill attribute.
    const fill = kind === 'dance' ? ` style="fill:url(#fp-check-${id})"` : kind === 'stage' ? ` style="fill:url(#fp-hatch-${id})"` : '';
    out.push(`<g class="fp-feature fp-${kind}"><rect x="${n(f.x)}" y="${n(f.y)}" width="${n(f.w)}" height="${n(f.h)}"${fill}/>`);
    const size = Math.min(0.42, f.h * 0.28, (f.w * 0.9) / Math.max(1, emWidth(f.label)));
    const lx = f.x + f.w / 2;
    const ly = f.y + f.h / 2 + size * 0.35;
    out.push(`<rect class="fp-feature-tag" x="${n(lx - (emWidth(f.label) * size) / 2 - size * 0.5)}" y="${n(ly - size * 1.05)}" width="${n(emWidth(f.label) * size + size)}" height="${n(size * 1.5)}"/>`);
    out.push(`${label(f.label, lx, ly, size, f.w * 0.9, 'fp-feature-label')}</g>`);
  }
  for (const t of tables) {
    const s = tableShape(t);
    const deg = t.rotate || 0;
    const seated = counts.get(t.number) || 0;
    const g = [`<g class="fp-table fp-${t.shape}" data-table="${t.number}">`];
    for (const [i, c] of s.chairs.entries()) {
      const p = rot(c, deg);
      g.push(`<circle class="fp-chair${i < seated ? '' : ' fp-chair-open'}" cx="${n(t.x + p.x)}" cy="${n(t.y + p.y)}" r="${n(CHAIR)}"/>`);
    }
    const turned = deg === 90 || deg === 270;
    if (s.kind === 'round') {
      g.push(`<circle class="fp-top" cx="${n(t.x)}" cy="${n(t.y)}" r="${n(s.r)}"/>`);
      const num = s.r * 0.66;
      const yNum = t.name ? t.y + num * 0.18 : t.y + num * 0.36;
      g.push(label(String(t.number), t.x, yNum, num, s.r * 1.6, 'fp-num'));
      if (t.name) g.push(label(t.name, t.x, t.y + s.r * 0.52, Math.min(0.27, s.r * 0.3), s.r * 1.5, 'fp-name'));
    } else {
      const w = turned ? s.h : s.w;
      const h = turned ? s.w : s.h;
      g.push(`<rect class="fp-top" x="${n(t.x - w / 2)}" y="${n(t.y - h / 2)}" width="${n(w)}" height="${n(h)}" rx="6"/>`);
      const along = turned ? h : w;
      const across = turned ? w : h;
      const textRot = turned ? ` transform="rotate(-90 ${n(t.x)} ${n(t.y)})"` : '';
      const num = across * 0.46;
      if (t.name) {
        const text = `${t.number} · ${t.name}`;
        g.push(label(text, t.x, t.y + num * 0.36, num, along * 0.88, 'fp-num fp-num-inline', textRot));
      } else g.push(label(String(t.number), t.x, t.y + num * 0.36, num, along * 0.88, 'fp-num', textRot));
    }
    g.push('</g>');
    out.push(g.join(''));
  }
  // A five-metre scale bar in the bottom corner.
  const bar = room.width >= 12 ? 5 : 2;
  const by = room.depth + pad * 0.55;
  out.push(`<g class="fp-scale"><line x1="0" y1="${n(by)}" x2="${n(bar)}" y2="${n(by)}"/><line x1="0" y1="${n(by - 0.12)}" x2="0" y2="${n(by + 0.12)}"/><line x1="${n(bar)}" y1="${n(by - 0.12)}" x2="${n(bar)}" y2="${n(by + 0.12)}"/><text x="${n(bar + 0.25)}" y="${n(by + 0.1)}" font-size="${n(0.3)}">${bar} m</text></g>`);
  out.push('</svg>');
  return out.join('\n');
}
