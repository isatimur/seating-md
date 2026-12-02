// Read an event file. "guests" may be a CSV path (relative to the event file)
// or a list of guests. Returns the event with "guests" as a list, plus any
// errors from reading the CSV.

import fs from 'node:fs';
import path from 'node:path';
import { guestsFromCsv } from './csv.mjs';

function readJson(file) {
  let text;
  try {
    text = fs.readFileSync(file, 'utf8');
  } catch (e) {
    throw new Error(`cannot read ${file}: ${e.code === 'ENOENT' ? 'no such file' : e.message}`);
  }
  try {
    return JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text);
  } catch (e) {
    throw new Error(`${file} is not valid JSON: ${e.message}`);
  }
}

/** Load an event file. Throws only when the file itself cannot be read. */
export function loadEvent(file, { guests: guestsOverride } = {}) {
  const doc = readJson(file);
  const errors = [];
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) return { doc, errors };
  const source = guestsOverride || doc.guests;
  if (typeof source === 'string') {
    const csvPath = guestsOverride ? path.resolve(source) : path.resolve(path.dirname(file), source);
    let text = null;
    try {
      text = fs.readFileSync(csvPath, 'utf8');
    } catch (e) {
      errors.push(`cannot read the guest list ${source}: ${e.code === 'ENOENT' ? 'no such file' : e.message}. "guests" is a path relative to the event file.`);
    }
    if (text !== null) {
      const r = guestsFromCsv(text, path.basename(source));
      errors.push(...r.errors);
      doc.guests = r.guests;
      // Not enumerable: it is not a field of the event file.
      Object.defineProperty(doc, 'guestsFile', { value: path.basename(source), enumerable: false });
    }
    return { doc, errors, csvPath };
  }
  if (Array.isArray(source)) {
    doc.guests = source.map((g) => (g && typeof g === 'object' && Number.isInteger(g.table) ? { ...g, table: String(g.table) } : g));
  }
  return { doc, errors };
}
