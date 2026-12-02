// Seat guests at tables, and check a seating plan.
//
// The auto-assign is deterministic: the same input always gives the same plan.
//   1. Guests with a table in the CSV stay there ("pinned").
//   2. A household (the "group" column) and every "together" rule form one unit.
//      A unit always sits at one table. Unpinned members join their pinned family.
//   3. Free units go to tables largest first, each to the table it fills best,
//      never next to someone it must sit apart from. When a choice fails later,
//      the search steps back and tries the next table.
// When no plan meets every rule, assign() returns conflicts that say why.
// It never guesses or breaks a rule quietly.

import { nameKey } from './text.mjs';
import { findTable } from './validate.mjs';

const STEP_LIMIT = 200000;

const tableLabel = (t) => (t.name ? `table ${t.number} (${t.name})` : `table ${t.number}`);

function listNames(names) {
  const shown = names.slice(0, 3);
  const more = names.length - shown.length;
  if (more > 0) return `${shown.join(', ')} and ${more} more`;
  return shown.length > 1 ? `${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}` : shown[0];
}

/** Index guests by folded name. Rule names were checked by validate(). */
function byName(guests) {
  const map = new Map();
  guests.forEach((g, i) => map.set(nameKey(g.name), i));
  return map;
}

function rulePairs(doc, kind, index) {
  const out = [];
  for (const group of doc.rules?.[kind] || []) {
    const ids = group.map((n) => index.get(nameKey(n))).filter((i) => i !== undefined);
    if (kind === 'together') out.push(ids);
    else for (let a = 0; a < ids.length; a++) for (let b = a + 1; b < ids.length; b++) out.push([ids[a], ids[b]]);
  }
  return out;
}

/** The table number each guest has in the input, or null. */
export function pinnedTables(doc) {
  return doc.guests.map((g) => {
    const t = findTable(doc.tables, g.table);
    return t ? t.number : null;
  });
}

/**
 * Check a complete plan: every guest has a table.
 * Returns { errors, warnings } in plain words.
 */
export function checkPlan(doc, tableOf) {
  const errors = [];
  const warnings = [];
  const index = byName(doc.guests);
  const name = (i) => doc.guests[i].name;
  const tableBy = new Map(doc.tables.map((t) => [t.number, t]));
  for (const t of doc.tables) {
    const n = tableOf.filter((x) => x === t.number).length;
    if (n > t.seats) {
      errors.push(`${tableLabel(t)} has ${n} guests but seats ${t.seats}. Move ${n - t.seats} guest${n - t.seats === 1 ? '' : 's'} to another table, or raise "seats".`);
    }
  }
  for (const ids of rulePairs(doc, 'together', index)) {
    const at = [...new Set(ids.map((i) => tableOf[i]))];
    if (at.length > 1) errors.push(`${listNames(ids.map(name))} must sit together, but they are at tables ${at.join(' and ')}. Put them at one table.`);
  }
  for (const [a, b] of rulePairs(doc, 'apart', index)) {
    if (tableOf[a] === tableOf[b]) errors.push(`${name(a)} and ${name(b)} must sit apart, but both are at ${tableLabel(tableBy.get(tableOf[a]))}. Move one of them.`);
  }
  const households = new Map();
  doc.guests.forEach((g, i) => {
    if (!g.group) return;
    const k = nameKey(g.group);
    if (!households.has(k)) households.set(k, { label: g.group, tables: new Set() });
    households.get(k).tables.add(tableOf[i]);
  });
  for (const h of households.values()) {
    if (h.tables.size > 1) warnings.push(`household "${h.label}" sits at ${h.tables.size} tables (${[...h.tables].sort((a, b) => a - b).join(', ')}). That is fine if you meant it.`);
  }
  return { errors, warnings };
}

/**
 * Seat every guest who has no table.
 * Returns { tableOf, conflicts, placed, units, steps }.
 * tableOf is complete only when conflicts is empty.
 */
export function assign(doc) {
  const guests = doc.guests;
  const tables = doc.tables;
  const conflicts = [];
  const index = byName(guests);
  const tableOf = pinnedTables(doc);
  const name = (i) => guests[i].name;
  const tableBy = new Map(tables.map((t) => [t.number, t]));
  const order = new Map(tables.map((t, i) => [t.number, i]));

  // Units: households and together rules, joined with union-find.
  const parent = guests.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a, b) => {
    const [ra, rb] = [find(a), find(b)];
    if (ra !== rb) parent[Math.max(ra, rb)] = Math.min(ra, rb);
  };
  const firstOfGroup = new Map();
  guests.forEach((g, i) => {
    if (!g.group) return;
    const k = nameKey(g.group);
    if (firstOfGroup.has(k)) union(firstOfGroup.get(k), i);
    else firstOfGroup.set(k, i);
  });
  const together = rulePairs(doc, 'together', index);
  for (const ids of together) for (const i of ids.slice(1)) union(ids[0], i);
  const apart = rulePairs(doc, 'apart', index);
  const partners = guests.map(() => []);
  for (const [a, b] of apart) {
    partners[a].push(b);
    partners[b].push(a);
  }

  const unitsByRoot = new Map();
  guests.forEach((_, i) => {
    const r = find(i);
    if (!unitsByRoot.has(r)) unitsByRoot.set(r, []);
    unitsByRoot.get(r).push(i);
  });
  const units = [...unitsByRoot.values()];
  const describe = (members) => {
    const groups = new Set(members.map((i) => nameKey(guests[i].group)));
    if (groups.size === 1 && guests[members[0]].group) return `household "${guests[members[0]].group}" (${members.length} ${members.length === 1 ? 'person' : 'people'})`;
    return `the group ${listNames(members.map(name))}`;
  };

  // Apart rules inside one unit can never hold.
  for (const [a, b] of apart) {
    if (find(a) === find(b)) {
      const sameHousehold = guests[a].group && nameKey(guests[a].group) === nameKey(guests[b].group);
      const why = sameHousehold ? `they are both in household "${guests[a].group}"` : 'households and "together" rules link them into one group';
      conflicts.push(`${name(a)} and ${name(b)} must sit apart, but ${why}. Remove the apart rule, or change the household or the together rule.`);
    }
  }

  // Pinned guests first.
  const used = new Map(tables.map((t) => [t.number, 0]));
  tableOf.forEach((t) => t !== null && used.set(t, used.get(t) + 1));
  for (const t of tables) {
    if (used.get(t.number) > t.seats) {
      const n = used.get(t.number);
      conflicts.push(`${tableLabel(t)} has ${n} guests named in the guest list but seats ${t.seats}. Move ${n - t.seats} of them, or raise "seats".`);
    }
  }
  for (const ids of together) {
    const at = [...new Set(ids.map((i) => tableOf[i]).filter((t) => t !== null))];
    if (at.length > 1) conflicts.push(`${listNames(ids.map(name))} must sit together, but the guest list puts them at tables ${at.join(' and ')}. Clear or change one table cell.`);
  }
  for (const [a, b] of apart) {
    if (tableOf[a] !== null && tableOf[a] === tableOf[b]) conflicts.push(`${name(a)} and ${name(b)} must sit apart, but the guest list puts both at ${tableLabel(tableBy.get(tableOf[a]))}. Move one of them.`);
  }

  // Unpinned members follow their pinned family.
  const free = [];
  for (const members of units) {
    const loose = members.filter((i) => tableOf[i] === null);
    if (!loose.length) continue;
    const pins = members.filter((i) => tableOf[i] !== null).map((i) => tableOf[i]);
    if (!pins.length) {
      free.push(members);
      continue;
    }
    const count = new Map();
    for (const t of pins) count.set(t, (count.get(t) || 0) + 1);
    const target = [...count.entries()].sort((a, b) => b[1] - a[1] || order.get(a[0]) - order.get(b[0]))[0][0];
    const t = tableBy.get(target);
    const room = t.seats - used.get(target);
    if (room < loose.length) {
      conflicts.push(`${describe(members)} sits at ${tableLabel(t)}, and ${listNames(loose.map(name))} must join them, but only ${Math.max(room, 0)} seat${room === 1 ? ' is' : 's are'} free there. Free ${loose.length - Math.max(room, 0)} more seat${loose.length - room === 1 ? '' : 's'}, or give them a table in the guest list.`);
      continue;
    }
    for (const i of loose) tableOf[i] = target;
    used.set(target, used.get(target) + loose.length);
    for (const i of loose) {
      for (const p of partners[i]) {
        if (tableOf[p] === target) conflicts.push(`${name(i)} must join ${describe(members)} at ${tableLabel(t)}, but must sit apart from ${name(p)}, who is pinned there. Move ${name(p)} or change a rule.`);
      }
    }
  }
  if (conflicts.length) return { tableOf, conflicts, placed: 0, units: free.length, steps: 0 };

  // Capacity before the search.
  const need = free.reduce((s, u) => s + u.length, 0);
  const freeSeats = tables.reduce((s, t) => s + t.seats - used.get(t.number), 0);
  if (need > freeSeats) {
    conflicts.push(`${need} guests still need a seat, but only ${freeSeats} seat${freeSeats === 1 ? ' is' : 's are'} free. Add a table or raise "seats" by ${need - freeSeats}.`);
    return { tableOf, conflicts, placed: 0, units: free.length, steps: 0 };
  }
  const roomiest = Math.max(...tables.map((t) => t.seats - used.get(t.number)));
  for (const members of free) {
    if (members.length > roomiest) {
      conflicts.push(`${describe(members)} must sit at one table, but the most free seats at any table is ${roomiest}. Split the group in the guest list, or add a bigger table.`);
    }
  }
  if (conflicts.length) return { tableOf, conflicts, placed: 0, units: free.length, steps: 0 };

  // Search: largest units first; ties keep the guest-list order.
  free.sort((a, b) => b.length - a.length || a[0] - b[0]);
  let steps = 0;
  let deepest = 0;
  const fits = (members, t) => {
    if (t.seats - used.get(t.number) < members.length) return false;
    for (const i of members) for (const p of partners[i]) if (tableOf[p] === t.number) return false;
    return true;
  };
  const place = (k) => {
    if (k === free.length) return true;
    if (++steps > STEP_LIMIT) return false;
    deepest = Math.max(deepest, k);
    const members = free[k];
    const options = tables
      .filter((t) => fits(members, t))
      .sort((a, b) => (a.seats - used.get(a.number)) - (b.seats - used.get(b.number)) || order.get(a.number) - order.get(b.number));
    for (const t of options) {
      for (const i of members) tableOf[i] = t.number;
      used.set(t.number, used.get(t.number) + members.length);
      if (place(k + 1)) return true;
      used.set(t.number, used.get(t.number) - members.length);
      for (const i of members) tableOf[i] = null;
      if (steps > STEP_LIMIT) return false;
    }
    return false;
  };
  if (!place(0)) {
    const stuck = free[Math.min(deepest, free.length - 1)];
    const why = steps > STEP_LIMIT ? `the search stopped after ${STEP_LIMIT} tries` : 'every arrangement breaks a rule or overfills a table';
    conflicts.push(`No plan meets every rule: ${why}. The hardest to seat is ${describe(stuck)}. Add seats, give some guests a table in the guest list, or relax an "apart" rule.`);
    return { tableOf: pinnedTables(doc), conflicts, placed: 0, units: free.length, steps };
  }
  const placed = pinnedTables(doc).filter((t) => t === null).length;
  return { tableOf, conflicts, placed, units: free.length, steps };
}

/**
 * Seating checks for validate(). Guests without a table are fine when
 * "assign" is true and the auto-assign succeeds; otherwise they are listed.
 */
export function seatingProblems(doc) {
  const open = doc.guests.filter((g) => !String(g.table ?? '').trim()).length;
  if (open && !doc.assign) {
    return {
      errors: [],
      warnings: [`${open} guest${open === 1 ? ' has' : 's have'} no table yet. Run "assign" to seat them, or set "assign": true to seat them when you render.`],
    };
  }
  if (open) {
    const r = assign(doc);
    if (r.conflicts.length) return { errors: r.conflicts, warnings: [] };
    return checkPlan(doc, r.tableOf);
  }
  return checkPlan(doc, pinnedTables(doc));
}

/**
 * The final plan for rendering. Throws when a guest has no table and assign is
 * off, or when the plan breaks a rule. Returns tableOf, one table number per guest.
 */
export function seat(doc, { assign: auto = doc.assign } = {}) {
  let tableOf = pinnedTables(doc);
  const open = tableOf.filter((t) => t === null).length;
  if (open) {
    if (!auto) throw new Error(`${open} guest${open === 1 ? ' has' : 's have'} no table. Run "assign" first, pass --assign, or set "assign": true in the event file.`);
    const r = assign(doc);
    if (r.conflicts.length) throw new Error(`cannot seat everyone:\n${r.conflicts.map((c) => `  - ${c}`).join('\n')}`);
    tableOf = r.tableOf;
  }
  const { errors } = checkPlan(doc, tableOf);
  if (errors.length) throw new Error(`the seating plan breaks a rule:\n${errors.map((c) => `  - ${c}`).join('\n')}`);
  return tableOf;
}
