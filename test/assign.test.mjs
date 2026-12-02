// Auto-assign: households stay together, rules hold, capacity holds, the same
// input gives the same plan, and every conflict is explained instead of guessed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { assign, checkPlan, seat, pinnedTables } from '../skills/seating-md/scripts/lib/assign.mjs';
import { loadEvent } from '../skills/seating-md/scripts/lib/load.mjs';
import { validate } from '../skills/seating-md/scripts/lib/validate.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tables = (...seats) => seats.map((s, i) => ({ number: i + 1, shape: 'round', seats: s }));
const g = (name, extra = {}) => ({ name, table: '', group: '', dietary: '', child: false, ...extra });
const event = (t, guests, rules) => ({ title: 'T', tables: t, guests, ...(rules ? { rules } : {}) });
const tableOfName = (doc, r, name) => r.tableOf[doc.guests.findIndex((x) => x.name === name)];

test('households sit together and no table is overfilled', () => {
  const doc = event(tables(4, 4, 4), [
    g('A1', { group: 'A' }), g('A2', { group: 'A' }), g('A3', { group: 'A' }),
    g('B1', { group: 'B' }), g('B2', { group: 'B' }), g('B3', { group: 'b' }),
    g('C1'), g('C2'), g('C3'), g('C4'),
  ]);
  const r = assign(doc);
  assert.deepEqual(r.conflicts, []);
  assert.equal(new Set(['A1', 'A2', 'A3'].map((n) => tableOfName(doc, r, n))).size, 1);
  assert.equal(new Set(['B1', 'B2', 'B3'].map((n) => tableOfName(doc, r, n))).size, 1, 'group names match case-insensitively');
  assert.deepEqual(checkPlan(doc, r.tableOf).errors, []);
  for (const t of doc.tables) assert.ok(r.tableOf.filter((x) => x === t.number).length <= t.seats);
});

test('pinned guests stay; their unpinned household joins them', () => {
  const doc = event(tables(4, 4), [g('P1', { group: 'P', table: '2' }), g('P2', { group: 'P' }), g('Q1'), g('Q2')]);
  const r = assign(doc);
  assert.deepEqual(r.conflicts, []);
  assert.equal(tableOfName(doc, r, 'P1'), 2);
  assert.equal(tableOfName(doc, r, 'P2'), 2);
  assert.equal(r.placed, 3);
});

test('together and apart rules hold', () => {
  // Ben may not sit with Ana, Cy or Dee, so the only plan is Ben + Eve, and the other four.
  const doc = event(
    tables(3, 4),
    [g('Ana'), g('Ben'), g('Cy'), g('Dee'), g('Eve'), g('Fay')],
    { together: [['Ana', 'Fay']], apart: [['Ana', 'Ben'], ['Ben', 'Cy'], ['Ben', 'Dee']] },
  );
  const r = assign(doc);
  assert.deepEqual(r.conflicts, []);
  const t = (n) => tableOfName(doc, r, n);
  assert.equal(t('Ana'), t('Fay'));
  assert.notEqual(t('Ana'), t('Ben'));
  assert.notEqual(t('Ben'), t('Cy'));
  assert.notEqual(t('Ben'), t('Dee'));
});

test('the search steps back when a greedy choice fails', () => {
  // Best fit puts the 2-group at table 1 (2 free); then the 3-group cannot sit
  // anywhere without breaking "apart". Backtracking finds the only plan.
  const doc = event(
    tables(2, 5),
    [g('X1', { group: 'X' }), g('X2', { group: 'X' }), g('X3', { group: 'X' }), g('Y1', { group: 'Y' }), g('Y2', { group: 'Y' }), g('Z')],
    { apart: [['Z', 'X1']] },
  );
  const r = assign(doc);
  assert.deepEqual(r.conflicts, []);
  assert.deepEqual(checkPlan(doc, r.tableOf).errors, []);
});

test('the same input gives the same plan', () => {
  const { doc } = loadEvent(path.join(root, 'examples', 'wedding.json'));
  const a = assign(doc).tableOf;
  const b = assign(JSON.parse(JSON.stringify(doc))).tableOf;
  assert.deepEqual(a, b);
  assert.ok(a.every((t) => Number.isInteger(t)));
});

test('conflicts are explained, never guessed', () => {
  const tooMany = assign(event(tables(2, 2), [g('A'), g('B'), g('C'), g('D'), g('E')]));
  assert.match(tooMany.conflicts.join(), /5 guests still need a seat, but only 4 seats are free\. Add a table or raise "seats" by 1/);

  const bigFamily = assign(event(tables(3, 3), ['1', '2', '3', '4'].map((n) => g(`F${n}`, { group: 'Fox' }))));
  assert.match(bigFamily.conflicts.join(), /household "Fox" \(4 people\) must sit at one table, but the most free seats at any table is 3/);

  const apartInHousehold = assign(event(tables(4), [g('A', { group: 'H' }), g('B', { group: 'H' })], { apart: [['A', 'B']] }));
  assert.match(apartInHousehold.conflicts.join(), /A and B must sit apart, but they are both in household "H"/);

  const pinnedSplit = assign(event(tables(4, 4), [g('A', { table: '1' }), g('B', { table: '2' })], { together: [['A', 'B']] }));
  assert.match(pinnedSplit.conflicts.join(), /A and B must sit together, but the guest list puts them at tables 1 and 2/);

  const overPinned = assign(event(tables(1, 4), [g('A', { table: '1' }), g('B', { table: '1' })]));
  assert.match(overPinned.conflicts.join(), /table 1 has 2 guests named in the guest list but seats 1/);

  const noRoomWithFamily = assign(event(tables(2, 4), [g('A', { table: '1', group: 'K' }), g('B', { table: '1' }), g('C', { group: 'K' })]));
  assert.match(noRoomWithFamily.conflicts.join(), /must join them, but only 0 seats are free there/);

  // Three people who must all sit apart, but only two tables.
  const impossible = assign(event(tables(5, 5), [g('A'), g('B'), g('C')], { apart: [['A', 'B', 'C']] }));
  assert.match(impossible.conflicts.join(), /No plan meets every rule: every arrangement breaks a rule or overfills a table/);
});

test('checkPlan finds broken rules in a hand-made plan; seat() refuses it', () => {
  const doc = event(tables(2, 2), [g('A', { table: '1' }), g('B', { table: '1' }), g('C', { table: '1', group: 'H' }), g('D', { table: '2', group: 'H' })], { apart: [['A', 'B']] });
  const { errors, warnings } = checkPlan(doc, pinnedTables(doc));
  assert.match(errors.join('\n'), /table 1 has 3 guests but seats 2/);
  assert.match(errors.join('\n'), /A and B must sit apart, but both are at table 1/);
  assert.match(warnings.join(), /household "H" sits at 2 tables/);
  assert.throws(() => seat(doc), /the seating plan breaks a rule/);
  assert.ok(validate(doc).errors.length >= 2, 'validate reports the same problems');
});

test('validate runs the auto-assign when "assign" is true', () => {
  const doc = { ...event(tables(2), [g('A'), g('B'), g('C')]), assign: true };
  assert.match(validate(doc).errors.join(), /3 guests still need a seat, but only 2 seats are free/);
});
