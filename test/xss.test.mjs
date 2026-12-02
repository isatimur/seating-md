// Every piece of user text must reach the page escaped. Two layers:
//   1. known attack strings in every field, theme and output;
//   2. a seeded property test with random hostile text (replay with the seed).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderKind, renderPreview } from '../skills/seating-md/scripts/lib/render.mjs';
import { THEME_IDS } from '../skills/seating-md/scripts/themes/index.mjs';
import { KIND_IDS } from '../skills/seating-md/scripts/lib/papers.mjs';

const ATTACKS = [
  '<script>alert(1)</script>',
  '<img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  "'><iframe src=javascript:alert(1)>",
  '</title><script>alert(1)</script>',
  '</style><script>alert(1)</script>',
  '</text><foreignObject><b onmouseover=alert(1)>x</b>',
  '&lt;script&gt; already escaped &amp; stays text',
];

function event(over = {}) {
  return {
    title: 'T',
    room: { width: 12, depth: 10 },
    tables: [
      { number: 1, name: 'Oak', shape: 'round', seats: 6, x: 3, y: 3 },
      { number: 2, shape: 'long', seats: 6, x: 8, y: 3 },
    ],
    features: [{ label: 'Bar', kind: 'bar', x: 1, y: 7, w: 3, h: 2 }],
    guests: [
      { name: 'Ana', table: '1', group: 'G', dietary: 'Vegan' },
      { name: 'Ben', table: '2', child: true },
    ],
    ...over,
  };
}

// Where each attack goes. Each returns an event with the attack in one field.
const PLACES = {
  title: (a) => event({ title: a }),
  subtitle: (a) => event({ subtitle: a }),
  date: (a) => event({ date: a }),
  venue: (a) => event({ venue: a }),
  note: (a) => event({ note: a }),
  tableName: (a) => event({ tables: [{ number: 1, name: a.slice(0, 30), shape: 'round', seats: 6, x: 3, y: 3 }, { number: 2, shape: 'rect', seats: 6, x: 8, y: 3 }] }),
  feature: (a) => event({ features: [{ label: a.slice(0, 30), x: 1, y: 7, w: 3, h: 2 }] }),
  guestName: (a) => event({ guests: [{ name: a, table: '1' }, { name: 'Ben', table: '2' }] }),
  dietary: (a) => event({ guests: [{ name: 'Ana', table: '1', dietary: a }, { name: 'Ben', table: '2' }] }),
  label: (a) => event({ labels: { table: a, findSeat: a, plan: a, fold: a, caterer: a, guests: a, child: a, dietary: a } }),
};

/** The only <script> in a page is the fit script; no tag carries an on* handler. */
function assertSafe(html, label) {
  assert.equal((html.match(/<script\b/gi) || []).length, 1, `${label}: one script only`);
  // Look at attribute names only: drop quoted values, which hold escaped text.
  for (const [tag] of html.matchAll(/<[a-z][^>]*>/gi)) {
    const bare = tag.replace(/"[^"]*"/g, '""');
    assert.doesNotMatch(bare, /\son[a-z]+\s*=/i, `${label}: event handler attribute in ${tag.slice(0, 80)}`);
    assert.doesNotMatch(bare, /javascript:/i, `${label}: javascript: URL in ${tag.slice(0, 80)}`);
  }
  assert.doesNotMatch(html, /<(img|iframe|b|foreignObject)\b/i, `${label}: injected tag`);
  assert.equal((html.match(/<svg\b/gi) || []).filter(Boolean).length, (html.match(/<\/svg>/gi) || []).length, `${label}: svg tags balance`);
  assert.doesNotMatch(html, /<svg onload/i, `${label}: injected svg`);
}

test('attack strings in every field, theme and output are escaped', () => {
  for (const attack of ATTACKS) {
    for (const [place, make] of Object.entries(PLACES)) {
      const doc = make(attack);
      for (const theme of THEME_IDS) {
        for (const kind of KIND_IDS) assertSafe(renderKind(doc, kind, { theme }), `${place}/${theme}/${kind}: ${attack}`);
      }
    }
  }
});

test('the lang attribute cannot break out of its quotes', () => {
  const html = renderKind(event({ lang: 'en" onload="alert(1)' }), 'chart');
  assert.match(html, /lang="en&quot; onload=&quot;alert\(1\)"/);
  assertSafe(html, 'lang');
});

test('preview escapes too', () => {
  assertSafe(renderPreview(PLACES.guestName(ATTACKS[0])), 'preview name');
  assertSafe(renderPreview(PLACES.title(ATTACKS[2])), 'preview title');
});

// mulberry32: small, fast, deterministic.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PIECES = ['<', '>', '"', "'", '&', '/', '=', 'script', 'onerror', ' ', '\n', 'svg', 'مرحبا', 'שלום', '種', '🌿', 'é', 'x', String.fromCharCode(0x202e), String.fromCharCode(0)];

test('property: random hostile text never injects markup', () => {
  const SEED = 20261202;
  const CASES = 150;
  const r = rng(SEED);
  const text = (max) => 'a' + Array.from({ length: Math.floor(r() * max) }, () => PIECES[Math.floor(r() * PIECES.length)]).join('');
  for (let i = 0; i < CASES; i++) {
    const doc = event({ title: text(12), venue: text(8), guests: [{ name: text(10), table: '1', dietary: text(6) }, { name: text(10), table: '2' }] });
    const theme = THEME_IDS[i % THEME_IDS.length];
    const kind = KIND_IDS[i % KIND_IDS.length];
    try {
      assertSafe(renderKind(doc, kind, { theme }), `case ${i}`);
    } catch (e) {
      e.message += `\n(seed ${SEED}, case ${i}, doc ${JSON.stringify(doc)})`;
      throw e;
    }
  }
});
