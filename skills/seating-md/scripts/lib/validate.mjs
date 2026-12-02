// Validate an event. Zero dependencies: this mirrors schema/seating-md.schema.json,
// and test/engine.test.mjs keeps the two in step.
// validate() takes the event after load(): "guests" is already an array.

import { THEME_IDS } from '../themes/index.mjs';
import { POSTER_IDS, PAPER_IDS } from './papers.mjs';
import { charCount, nameKey, LABEL_KEYS } from './text.mjs';
import { seatingProblems } from './assign.mjs';

export const LIMITS = { title: 80, subtitle: 80, date: 60, venue: 80, note: 160 };
export const GUEST_LIMITS = { name: 60, group: 60, dietary: 80 };
export const TABLE_LIMITS = { name: 30, seats: 30, number: 999 };
export const REQUIRED = ['title', 'tables', 'guests'];
export const SHAPES = ['round', 'rect', 'long'];
export const ROTATIONS = [0, 90, 180, 270];
export const FEATURE_KINDS = ['dance', 'stage', 'bar', 'buffet', 'door', 'other'];
const FIELDS = ['$schema', 'title', 'subtitle', 'date', 'venue', 'note', 'lang', 'theme', 'poster', 'paper', 'sortBy', 'assign', 'labels', 'room', 'tables', 'features', 'rules', 'guests'];
const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
const LONG_NAME = 32;

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

/** Find a table by number or name. Returns the table or undefined. */
export function findTable(tables, ref) {
  const r = String(ref ?? '').trim();
  if (!r) return undefined;
  const key = r.replace(/^(table|mesa|tisch|tavolo|#)\s*/i, '');
  return tables.find((t) => String(t.number) === key) || tables.find((t) => t.name && nameKey(t.name) === nameKey(r));
}

/** Check an event. Returns { errors, warnings }; errors block rendering. */
export function validate(doc) {
  const errors = [];
  const warnings = [];
  if (!isObj(doc)) return { errors: ['the file must hold one JSON object'], warnings };

  for (const key of Object.keys(doc)) {
    if (!FIELDS.includes(key)) errors.push(`unknown field "${key}" (allowed: ${FIELDS.slice(1).join(', ')})`);
  }
  if (typeof doc.title !== 'string' || doc.title.trim() === '') errors.push('"title" is required and must be non-empty text');
  for (const key of ['$schema', 'subtitle', 'date', 'venue', 'note', 'theme', 'poster', 'paper', 'lang', 'sortBy']) {
    if (doc[key] !== undefined && typeof doc[key] !== 'string') errors.push(`"${key}" must be text`);
  }
  for (const [key, max] of Object.entries(LIMITS)) {
    if (typeof doc[key] === 'string' && charCount(doc[key]) > max) errors.push(`"${key}" has ${charCount(doc[key])} characters; the limit is ${max}`);
  }
  const enumCheck = (key, allowed) => {
    if (typeof doc[key] === 'string' && !allowed.includes(doc[key])) errors.push(`"${key}" is "${doc[key]}"; use one of: ${allowed.join(', ')}`);
  };
  enumCheck('theme', THEME_IDS);
  enumCheck('poster', POSTER_IDS);
  enumCheck('paper', PAPER_IDS);
  enumCheck('sortBy', ['last', 'first']);
  if (typeof doc.lang === 'string' && !LANG.test(doc.lang)) errors.push(`"lang" is "${doc.lang}"; use a language tag such as "en", "pt-BR" or "ar"`);
  if (doc.assign !== undefined && typeof doc.assign !== 'boolean') errors.push('"assign" must be true or false');
  if (doc.labels !== undefined) {
    if (!isObj(doc.labels)) errors.push('"labels" must be an object, such as { "table": "Mesa" }');
    else {
      for (const [k, v] of Object.entries(doc.labels)) {
        if (!LABEL_KEYS.includes(k)) errors.push(`labels: unknown label "${k}" (allowed: ${LABEL_KEYS.join(', ')})`);
        else if (typeof v !== 'string' || charCount(v) > 40) errors.push(`labels.${k} must be text of 40 characters or fewer`);
      }
    }
  }

  // Room.
  let room = null;
  if (doc.room !== undefined) {
    if (!isObj(doc.room) || !isNum(doc.room.width) || !isNum(doc.room.depth) || doc.room.width <= 0 || doc.room.depth <= 0 || doc.room.width > 200 || doc.room.depth > 200) {
      errors.push('"room" needs "width" and "depth" in metres, each above 0 and at most 200, such as { "width": 24, "depth": 16 }');
    } else {
      room = doc.room;
      for (const k of Object.keys(doc.room)) if (!['width', 'depth'].includes(k)) errors.push(`room: unknown field "${k}" (allowed: width, depth)`);
    }
  }

  // Tables.
  const tables = Array.isArray(doc.tables) ? doc.tables : [];
  if (!Array.isArray(doc.tables) || !doc.tables.length) errors.push('"tables" is required: a list such as [{ "number": 1, "shape": "round", "seats": 10 }]');
  const numbers = new Set();
  const names = new Set();
  let placed = 0;
  tables.forEach((t, i) => {
    const at = `tables[${i}]`;
    if (!isObj(t)) return errors.push(`${at} must be an object`);
    for (const k of Object.keys(t)) if (!['number', 'name', 'shape', 'seats', 'x', 'y', 'rotate'].includes(k)) errors.push(`${at}: unknown field "${k}" (allowed: number, name, shape, seats, x, y, rotate)`);
    if (!Number.isInteger(t.number) || t.number < 1 || t.number > TABLE_LIMITS.number) errors.push(`${at}: "number" must be a whole number from 1 to ${TABLE_LIMITS.number}`);
    else if (numbers.has(t.number)) errors.push(`${at}: table number ${t.number} is used twice`);
    else numbers.add(t.number);
    if (t.name !== undefined) {
      if (typeof t.name !== 'string' || !t.name.trim()) errors.push(`${at}: "name" must be non-empty text`);
      else if (charCount(t.name) > TABLE_LIMITS.name) errors.push(`${at}: "name" has ${charCount(t.name)} characters; the limit is ${TABLE_LIMITS.name}`);
      else if (names.has(nameKey(t.name))) errors.push(`${at}: the table name "${t.name}" is used twice`);
      else names.add(nameKey(t.name));
    }
    if (!SHAPES.includes(t.shape)) errors.push(`${at}: "shape" is ${JSON.stringify(t.shape)}; use one of: ${SHAPES.join(', ')}`);
    if (!Number.isInteger(t.seats) || t.seats < 1 || t.seats > TABLE_LIMITS.seats) errors.push(`${at}: "seats" must be a whole number from 1 to ${TABLE_LIMITS.seats}`);
    if (t.rotate !== undefined && !ROTATIONS.includes(t.rotate)) errors.push(`${at}: "rotate" must be one of ${ROTATIONS.join(', ')}`);
    const hasX = t.x !== undefined;
    const hasY = t.y !== undefined;
    if (hasX || hasY) {
      placed++;
      if (!isNum(t.x) || !isNum(t.y)) errors.push(`${at}: give both "x" and "y" as numbers in metres`);
      else if (!room) errors.push(`${at}: "x" and "y" need a "room" with width and depth`);
      else if (t.x < 0 || t.y < 0 || t.x > room.width || t.y > room.depth) errors.push(`${at}: x ${t.x}, y ${t.y} is outside the room (${room.width} × ${room.depth} m)`);
    }
  });
  if (placed && placed !== tables.length) errors.push(`${placed} of ${tables.length} tables have "x" and "y"; give a position to every table, or to none and the plan lays them out in a grid`);

  // Features on the floor plan.
  if (doc.features !== undefined) {
    if (!Array.isArray(doc.features)) errors.push('"features" must be a list, such as [{ "label": "Dance floor", "kind": "dance", "x": 10, "y": 6, "w": 6, "h": 5 }]');
    else {
      doc.features.forEach((f, i) => {
        const at = `features[${i}]`;
        if (!isObj(f)) return errors.push(`${at} must be an object`);
        for (const k of Object.keys(f)) if (!['label', 'kind', 'x', 'y', 'w', 'h'].includes(k)) errors.push(`${at}: unknown field "${k}" (allowed: label, kind, x, y, w, h)`);
        if (typeof f.label !== 'string' || !f.label.trim() || charCount(f.label) > 30) errors.push(`${at}: "label" must be text of 1 to 30 characters`);
        if (f.kind !== undefined && !FEATURE_KINDS.includes(f.kind)) errors.push(`${at}: "kind" is ${JSON.stringify(f.kind)}; use one of: ${FEATURE_KINDS.join(', ')}`);
        if (!['x', 'y', 'w', 'h'].every((k) => isNum(f[k])) || f.w <= 0 || f.h <= 0) errors.push(`${at}: give "x", "y" (the top-left corner) and "w", "h" in metres`);
        else if (!room) errors.push(`${at}: features need a "room" with width and depth`);
        else if (f.x < 0 || f.y < 0 || f.x + f.w > room.width + 1e-9 || f.y + f.h > room.depth + 1e-9) errors.push(`${at}: "${f.label}" does not fit inside the room (${room.width} × ${room.depth} m)`);
      });
    }
  }

  // Guests.
  if (doc.guests === undefined) errors.push('"guests" is required: the path to a CSV file, or a list of guests');
  const guests = Array.isArray(doc.guests) ? doc.guests : [];
  if (doc.guests !== undefined && !Array.isArray(doc.guests)) errors.push('"guests" must be a CSV path or a list of guests');
  else if (doc.guests !== undefined && !guests.length) errors.push('the guest list is empty; add one row per guest');
  const seen = new Map();
  guests.forEach((g, i) => {
    const at = g && g.line ? `${doc.guestsFile || 'guests.csv'} line ${g.line}` : `guests[${i}]`;
    if (!isObj(g)) return errors.push(`${at} must be an object with a "name"`);
    for (const k of Object.keys(g)) if (!['name', 'table', 'group', 'dietary', 'child', 'line'].includes(k)) errors.push(`${at}: unknown field "${k}" (allowed: name, table, group, dietary, child)`);
    if (typeof g.name !== 'string' || !g.name.trim()) errors.push(`${at}: the guest has no name`);
    for (const [k, max] of Object.entries(GUEST_LIMITS)) {
      if (g[k] !== undefined && typeof g[k] !== 'string') errors.push(`${at}: "${k}" must be text`);
      else if (typeof g[k] === 'string' && charCount(g[k]) > max) errors.push(`${at}: "${k}" has ${charCount(g[k])} characters; the limit is ${max}`);
    }
    if (g.child !== undefined && typeof g.child !== 'boolean') errors.push(`${at}: "child" must be true or false`);
    if (g.table !== undefined && typeof g.table !== 'string' && !Number.isInteger(g.table)) errors.push(`${at}: "table" must be a table number or name`);
    else if (g.table !== undefined && String(g.table).trim() !== '' && tables.length && !findTable(tables, g.table)) {
      errors.push(`${at}: ${g.name || 'the guest'} is at table "${g.table}", which is not in "tables"; use a table number or name from the layout`);
    }
    if (typeof g.name === 'string' && g.name.trim()) {
      const k = nameKey(g.name);
      if (seen.has(k)) warnings.push(`${at}: "${g.name}" appears twice on the guest list; add a middle initial if these are two people`);
      seen.set(k, (seen.get(k) || 0) + 1);
      if (charCount(g.name) > LONG_NAME) warnings.push(`${at}: "${g.name}" is long; the name shrinks to fit the place card`);
    }
  });

  // Rules.
  if (doc.rules !== undefined) {
    if (!isObj(doc.rules)) errors.push('"rules" must be an object: { "together": [["A", "B"]], "apart": [["C", "D"]] }');
    else {
      for (const k of Object.keys(doc.rules)) if (!['together', 'apart'].includes(k)) errors.push(`rules: unknown field "${k}" (allowed: together, apart)`);
      for (const kind of ['together', 'apart']) {
        const list = doc.rules[kind];
        if (list === undefined) continue;
        if (!Array.isArray(list)) {
          errors.push(`rules.${kind} must be a list of name pairs, such as [["Ana Ruiz", "Ben Ito"]]`);
          continue;
        }
        list.forEach((pair, i) => {
          const at = `rules.${kind}[${i}]`;
          if (!Array.isArray(pair) || pair.length < 2 || !pair.every((n) => typeof n === 'string' && n.trim())) {
            return errors.push(`${at} must list two or more guest names`);
          }
          for (const n of pair) {
            const count = seen.get(nameKey(n)) || 0;
            if (!count) errors.push(`${at}: "${n}" is not on the guest list; check the spelling`);
            else if (count > 1) errors.push(`${at}: two guests are called "${n}"; make the names different so the rule knows who you mean`);
          }
        });
      }
    }
  }

  // Seats and rules: only when the structure is sound.
  if (!errors.length) {
    const s = seatingProblems(doc);
    errors.push(...s.errors);
    warnings.push(...s.warnings);
  }
  return { errors, warnings };
}
