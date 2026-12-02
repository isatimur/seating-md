// Engine tests: loading, CSV, validation, rendering, tents, direction, schema agreement.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate, LIMITS, REQUIRED, SHAPES } from '../skills/seating-md/scripts/lib/validate.mjs';
import { loadEvent } from '../skills/seating-md/scripts/lib/load.mjs';
import { parseCsv, guestsFromCsv, guestsToCsv, yesNo } from '../skills/seating-md/scripts/lib/csv.mjs';
import { renderKind, renderAll, renderPreview, prepare, expectedPages, dietaryCounts } from '../skills/seating-md/scripts/lib/render.mjs';
import { floorPlanSvg, layout, tableShape } from '../skills/seating-md/scripts/lib/plan.mjs';
import { textDir, langDir, sortKey, indexLetter, labelsFor, esc } from '../skills/seating-md/scripts/lib/text.mjs';
import { POSTERS, POSTER_IDS, PAPERS, PAPER_IDS, KINDS, KIND_IDS } from '../skills/seating-md/scripts/lib/papers.mjs';
import { THEMES, THEME_IDS } from '../skills/seating-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const examples = fs.readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json'));
const load = (f) => loadEvent(path.join(root, 'examples', f)).doc;

export const base = () => ({
  title: 'Supper club',
  tables: [
    { number: 1, name: 'Oak', shape: 'round', seats: 4 },
    { number: 2, shape: 'rect', seats: 4 },
  ],
  guests: [
    { name: 'Ana Ruiz', table: '1', group: 'Ruiz' },
    { name: 'Ben Ito', table: 'Oak' },
    { name: 'Cy Moss', table: '2', dietary: 'Vegan' },
    { name: 'Dee Park', table: '2', child: true },
  ],
});

test('there are at least five examples, every one valid, with 120 guests in the wedding', () => {
  assert.ok(examples.length >= 5);
  for (const f of examples) {
    const { doc, errors } = loadEvent(path.join(root, 'examples', f));
    assert.deepEqual(errors, [], f);
    assert.deepEqual(validate(doc).errors, [], f);
  }
  assert.equal(load('wedding.json').guests.length, 120);
});

test('validate: required fields, unknown fields, limits, enums', () => {
  assert.deepEqual(validate(base()).errors, []);
  const { title, ...noTitle } = base();
  void title;
  assert.match(validate(noTitle).errors.join(), /"title" is required/);
  assert.match(validate({ ...base(), colour: 'red' }).errors.join(), /unknown field "colour"/);
  assert.match(validate({ ...base(), title: 'x'.repeat(81) }).errors.join(), /81 characters; the limit is 80/);
  assert.match(validate({ ...base(), theme: 'neon' }).errors.join(), /"theme" is "neon"/);
  assert.match(validate({ ...base(), poster: 'a0' }).errors.join(), /"poster" is "a0"/);
  assert.match(validate({ ...base(), paper: 'a5' }).errors.join(), /"paper" is "a5"/);
  assert.match(validate({ ...base(), lang: 'english!' }).errors.join(), /"lang"/);
  assert.match(validate({ ...base(), labels: { tabel: 'x' } }).errors.join(), /unknown label "tabel"/);
  assert.match(validate([]).errors.join(), /one JSON object/);
  assert.match(validate({ ...base(), tables: [] }).errors.join(), /"tables" is required/);
});

test('validate: tables, positions and features', () => {
  const t = (over) => validate({ ...base(), tables: [{ number: 1, shape: 'round', seats: 4, ...over }, { number: 2, shape: 'rect', seats: 4 }] }).errors.join('\n');
  assert.match(t({ shape: 'oval' }), /"shape" is "oval"; use one of: round, rect, long/);
  assert.match(t({ seats: 0 }), /"seats" must be a whole number/);
  assert.match(t({ number: 2 }), /table number 2 is used twice/);
  assert.match(t({ x: 1, y: 1 }), /need a "room"/);
  const room = { width: 10, depth: 8 };
  assert.match(validate({ ...base(), room, tables: [{ number: 1, shape: 'round', seats: 4, x: 3, y: 3 }, { number: 2, shape: 'rect', seats: 4 }] }).errors.join(), /1 of 2 tables have "x" and "y"/);
  assert.match(validate({ ...base(), room, tables: [{ number: 1, shape: 'round', seats: 4, x: 30, y: 3 }, { number: 2, shape: 'rect', seats: 4, x: 1, y: 1 }] }).errors.join(), /outside the room/);
  assert.match(validate({ ...base(), room, features: [{ label: 'Bar', x: 8, y: 1, w: 5, h: 1 }] }).errors.join(), /does not fit inside the room/);
});

test('validate: guests and rules name real people', () => {
  const doc = base();
  doc.guests[0].table = '9';
  assert.match(validate(doc).errors.join(), /table "9", which is not in "tables"/);
  const r = validate({ ...base(), rules: { together: [['Ana Ruiz', 'Nobody Here']] } }).errors.join();
  assert.match(r, /"Nobody Here" is not on the guest list/);
  const dup = base();
  dup.guests.push({ name: 'ana ruiz', table: '2' });
  assert.match(validate({ ...dup, rules: { apart: [['Ana Ruiz', 'Ben Ito']] } }).errors.join(), /two guests are called "Ana Ruiz"/);
  assert.match(validate(dup).warnings.join(), /appears twice/);
  const open = base();
  open.guests[0].table = '';
  assert.match(validate(open).warnings.join(), /1 guest has no table yet/);
});

test('limits count characters, not UTF-16 units', () => {
  assert.deepEqual(validate({ ...base(), title: '🌿'.repeat(80) }).errors, []);
  assert.equal(validate({ ...base(), title: '🌿'.repeat(81) }).errors.length, 1);
});

test('the skill copy of the schema matches schema/, and both match the engine', () => {
  const a = fs.readFileSync(path.join(root, 'schema/seating-md.schema.json'), 'utf8');
  const b = fs.readFileSync(path.join(root, 'skills/seating-md/schema.json'), 'utf8');
  assert.equal(b, a, 'copy schema/seating-md.schema.json to skills/seating-md/schema.json');
  const schema = JSON.parse(a);
  assert.deepEqual(schema.properties.theme.enum, THEME_IDS);
  assert.deepEqual(schema.properties.poster.enum, POSTER_IDS);
  assert.deepEqual(schema.properties.paper.enum, PAPER_IDS);
  assert.deepEqual(schema.required, REQUIRED);
  assert.deepEqual(schema.properties.tables.items.properties.shape.enum, SHAPES);
  assert.deepEqual(Object.keys(schema.properties.labels.properties), Object.keys(labelsFor('en')));
  for (const [k, max] of Object.entries(LIMITS)) assert.equal(schema.properties[k].maxLength, max, k);
});

test('CSV: quotes, commas, CRLF, BOM, header aliases, yes/no', () => {
  const rows = parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n');
  assert.deepEqual(rows.map((r) => r.cells), [['a', 'b'], ['x, y', 'say "hi"']]);
  assert.throws(() => parseCsv('a\n"open'), /line 2: a quote opens but never closes/);
  const { guests, errors } = guestsFromCsv(String.fromCharCode(0xfeff) + 'Guest Name,Household,Table,Diet,Kid\nAna,Ruiz,3,Vegan,yes\nBen,,,,maybe\n');
  assert.equal(guests[0].name, 'Ana');
  assert.equal(guests[0].group, 'Ruiz');
  assert.equal(guests[0].table, '3');
  assert.equal(guests[0].child, true);
  assert.match(errors.join(), /line 3: child is "maybe"/);
  assert.match(guestsFromCsv('who,where\nA,1').errors.join(), /no "name" column/);
  assert.equal(guestsFromCsv('nombre,mesa,familia,dieta,niño\nLola,2,Marín,,sí').guests[0].child, true);
  assert.equal(yesNo('لا'), false);
  const round = guestsFromCsv(guestsToCsv([{ name: 'O"Neil, Jo', table: '1', group: '', dietary: 'a,b', child: false }])).guests[0];
  assert.equal(round.name, 'O"Neil, Jo');
  assert.equal(round.dietary, 'a,b');
});

test('loadEvent reads the CSV next to the event file and reports a missing one', () => {
  const doc = load('wedding.json');
  assert.ok(Array.isArray(doc.guests));
  const tmp = fs.mkdtempSync(path.join(root, '.cache-test-'));
  try {
    fs.writeFileSync(path.join(tmp, 'e.json'), JSON.stringify({ ...base(), guests: 'missing.csv' }));
    assert.match(loadEvent(path.join(tmp, 'e.json')).errors.join(), /cannot read the guest list missing.csv: no such file/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('render: every kind, theme and paper has the right page size and page count', () => {
  const doc = base();
  const m = prepare(doc);
  for (const theme of THEME_IDS) {
    for (const kind of KIND_IDS) {
      const sizes = KINDS[kind].paper === 'poster' ? POSTER_IDS.map((id) => [{ poster: id }, POSTERS[id]]) : PAPER_IDS.map((id) => [{ paper: id }, PAPERS[id]]);
      for (const [opt, p] of sizes) {
        const html = renderKind(doc, kind, { theme, ...opt });
        assert.match(html, new RegExp(`@page\\{size:${p.w}mm ${p.h}mm;`), `${kind}/${theme}`);
        assert.match(html, new RegExp(`class="doc theme-${theme} doc-${kind}"`));
        assert.match(html, /data-fit="pending"/);
        const pages = (html.match(/<section class="page /g) || []).length;
        const want = expectedPages(m, kind);
        if (want !== null) assert.equal(pages, want, `${kind}/${theme}`);
      }
    }
  }
  assert.equal(expectedPages(m, 'cards'), 2);
  assert.equal(expectedPages(m, 'escort'), 1);
  assert.equal(expectedPages(m, 'numbers'), 2);
});

test('render: all kinds at once, options override the event, bad values throw', () => {
  const files = renderAll(base());
  assert.deepEqual(Object.keys(files), KIND_IDS.map((k) => KINDS[k].file));
  assert.match(renderKind({ ...base(), theme: 'gala' }, 'chart'), /theme-gala/);
  assert.match(renderKind({ ...base(), theme: 'gala' }, 'chart', { theme: 'kraft' }), /class="doc theme-kraft/);
  assert.throws(() => renderKind(base(), 'chart', { theme: 'neon' }), /unknown theme/);
  assert.throws(() => renderKind(base(), 'poster'), /unknown output "poster"/);
  assert.throws(() => renderKind(base(), 'cards', { paper: 'a5' }), /unknown paper/);
  assert.doesNotMatch(renderKind(base(), 'chart', { webfonts: false }), /fonts\.googleapis/);
});

test('render refuses guests without a table unless assign is on', () => {
  const doc = base();
  doc.guests[2].table = '';
  assert.throws(() => renderKind(doc, 'chart'), /1 guest has no table. Run "assign" first/);
  assert.match(renderKind(doc, 'chart', { assign: true }), /Cy Moss/);
});

test('place cards: two tents per sheet; the back face is on top and turned 180 degrees', () => {
  const html = renderKind(base(), 'cards');
  const tents = [...html.matchAll(/<article class="tent"[\s\S]*?<\/article>/g)].map((m) => m[0]);
  assert.equal(tents.length, 4);
  for (const t of tents) {
    // The face printed first (the top half) is the back face; it holds the same name.
    const back = t.indexOf('face face-back');
    const front = t.indexOf('face face-front');
    assert.ok(back !== -1 && front !== -1 && back < front, 'back face first, at the top');
    const names = [...t.matchAll(/class="pc-name[^"]*"[^>]*>([^<]+)</g)].map((m) => m[1]);
    assert.equal(names.length, 2);
    assert.equal(names[0], names[1]);
  }
  // Folding a tent turns the top half over the fold line: a half-turn.
  // Text printed upside down on the top half therefore reads upright after the fold.
  assert.match(html, /\.face-back\{transform:rotate\(180deg\)\}/);
  assert.match(html, /\.tent \.face-back\{top:0\}\.tent \.face-front\{bottom:0\}/);
  assert.match(html, /\.tent \.face\{height:60mm\}/);
  assert.match(html, /\.tent\{position:relative;width:150mm;height:120mm/);
  // Table numbers fold the same way.
  const tn = renderKind(base(), 'numbers');
  assert.match(tn, /\.tn \.face-back\{top:0\}\.tn \.face-front\{bottom:0\}/);
  assert.equal((tn.match(/face face-back/g) || []).length, 2);
});

test('escort cards are in A-Z order; the chart groups guests under letters', () => {
  const html = renderKind(base(), 'escort');
  const names = [...html.matchAll(/class="es-name[^"]*"[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(names, ['Ben Ito', 'Cy Moss', 'Dee Park', 'Ana Ruiz']);
  const chart = renderKind({ ...base(), sortBy: 'first' }, 'chart');
  const letters = [...chart.matchAll(/class="ix-letter">([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(letters, ['A', 'B', 'C', 'D']);
  assert.equal(sortKey('Ana María Ruiz'), 'Ruiz Ana María');
  assert.equal(sortKey('Ana Ruiz', 'first'), 'Ana Ruiz');
  assert.equal(indexLetter('Élodie'), 'E');
  assert.equal(indexLetter('김민준'), '김');
  assert.equal(indexLetter('3rd guest'), '#');
});

test('caterer list: counts, dietary notes and children per table', () => {
  const html = renderKind(base(), 'caterer');
  assert.match(html, /<strong>4<\/strong><span>guests<\/span>/);
  assert.match(html, /<strong>3<\/strong><span>adults<\/span>/);
  assert.match(html, /<strong>1<\/strong><span>children<\/span>/);
  assert.match(html, /Table 2[^<]*<\/span><small>2 guests · 1 child<\/small>/);
  assert.match(html, /class="ct-diet"><td dir="ltr">Cy Moss<\/td><td dir="ltr">Vegan<\/td>/);
  assert.deepEqual(dietaryCounts([{ dietary: 'Vegan' }, { dietary: 'vegan ' }, { dietary: '' }, { dietary: 'Halal' }]), [
    { note: 'Vegan', count: 2 },
    { note: 'Halal', count: 1 },
  ]);
});

test('floor plan: tables from positions, a grid without them, filled and open chairs', () => {
  const doc = load('wedding.json');
  const m = prepare(doc);
  const svg = floorPlanSvg(doc, { counts: m.counts, id: 't' });
  assert.equal((svg.match(/class="fp-table /g) || []).length, 13);
  assert.equal((svg.match(/class="fp-chair"/g) || []).length, 120);
  assert.equal((svg.match(/fp-chair fp-chair-open/g) || []).length, 10);
  assert.match(svg, /viewBox="-60 -60 3320 2320"/);
  assert.match(svg, /style="fill:url\(#fp-check-t\)"/);
  const auto = layout(base());
  assert.equal(auto.auto, true);
  assert.ok(auto.tables.every((t) => t.x > 0 && t.y > 0 && t.x < auto.room.width && t.y < auto.room.depth));
  assert.equal(tableShape({ shape: 'round', seats: 10 }).chairs.length, 10);
  assert.equal(tableShape({ shape: 'rect', seats: 7 }).chairs.length, 7);
  assert.ok(tableShape({ shape: 'long', seats: 6 }).chairs.every((c) => c.y < 0), 'a head table seats one side');
});

test('preview: the chosen themes side by side, three by default', () => {
  const html = renderPreview(base());
  assert.equal((html.match(/<figure class="pv-fig">/g) || []).length, 3);
  for (const id of THEME_IDS.slice(0, 3)) assert.match(html, new RegExp(`${id} <span>· ${esc(THEMES[id].label)}`));
  assert.equal((renderPreview(base(), { themes: ['gala'] }).match(/class="pv-fig"/g) || []).length, 1);
});

test('right-to-left and non-Latin text', () => {
  assert.equal(textDir('ليلى حداد'), 'rtl');
  assert.equal(textDir('נועה כהן'), 'rtl');
  assert.equal(textDir('123 hello'), 'ltr');
  assert.equal(langDir('ar'), 'rtl');
  assert.equal(langDir('he-IL'), 'rtl');
  assert.equal(langDir('es'), 'ltr');
  const doc = load('family-reunion.json');
  const chart = renderKind(doc, 'chart');
  assert.match(chart, /<html lang="ar" dir="rtl"/);
  assert.match(chart, /<h1 class="ch-title" dir="rtl">لمّ شمل عائلة الحداد<\/h1>/);
  assert.match(chart, /ابحث عن مقعدك/);
  assert.match(chart, /Noto\+Naskh\+Arabic/);
  assert.match(renderKind(doc, 'cards'), /class="pc-name fit fit-one" data-min="0.3" dir="rtl">يوسف الحداد</);
  const wedding = renderKind(load('wedding.json'), 'chart');
  for (const name of ['佐藤結衣', 'Ελένη Παππά', 'Мария Волкова', '김민준', 'ليلى حداد', 'Mikael Sjöberg']) assert.ok(wedding.includes(name), name);
  assert.match(wedding, /Noto\+Serif\+JP/);
  assert.match(renderKind(load('sixtieth-birthday.json'), 'chart'), /Encuentra tu sitio/);
  assert.equal(labelsFor('es', { table: 'Mesita' }).table, 'Mesita');
});

test('every theme has an id, label, mood, fonts, ornament and scoped CSS', () => {
  assert.equal(THEME_IDS.length, 5);
  const families = new Set();
  for (const [id, t] of Object.entries(THEMES)) {
    assert.equal(t.id, id);
    for (const k of ['label', 'mood', 'css', 'ornament']) assert.equal(typeof t[k], 'string', `${id}.${k}`);
    assert.ok(Array.isArray(t.fonts) && t.fonts.length >= 2, `${id}: a type pairing`);
    families.add(t.fonts.map((f) => f.split(':')[0]).sort().join('+'));
    for (const rule of t.css.split('}').map((r) => r.trim()).filter(Boolean)) {
      assert.match(rule, new RegExp(`^\\.theme-${id}`), `${id}: scope every rule to .theme-${id}: ${rule.slice(0, 60)}`);
    }
    assert.doesNotMatch(t.css, /\bInter\b/, `${id}: no Inter`);
  }
  assert.equal(families.size, 5, 'each theme has its own type pairing');
});
