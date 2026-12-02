#!/usr/bin/env node
// seating-md engine. Zero runtime dependencies. Node 20 or newer.
// The engine lives inside the skill folder, so a skill installed on its own
// (skills.sh or the plugin) carries the whole CLI.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validate } from './lib/validate.mjs';
import { loadEvent } from './lib/load.mjs';
import { assign, checkPlan } from './lib/assign.mjs';
import { guestsToCsv } from './lib/csv.mjs';
import { renderKind, renderAll, renderPreview, prepare } from './lib/render.mjs';
import { POSTERS, POSTER_IDS, PAPERS, PAPER_IDS, DEFAULT_POSTER, DEFAULT_PAPER, KINDS, KIND_IDS } from './lib/papers.mjs';
import { THEMES, THEME_IDS, DEFAULT_THEME } from './themes/index.mjs';

export const VERSION = '0.1.0';

const HELP = `seating-md ${VERSION}: a guest list to a seating chart, place cards and more

Usage:
  seating-md validate <event.json>
  seating-md assign   <event.json> [--out seated.csv]
  seating-md render   <event.json> [--kind all|${KIND_IDS.join('|')}] [--theme <id>]
                      [--poster ${POSTER_IDS.join('|')}] [--paper ${PAPER_IDS.join('|')}] [--assign] [--out <dir or file>]
  seating-md preview  <event.json> [--themes a,b,c] [--assign] [--out previews.html]
  seating-md pdf      <file.html> [--out file.pdf]      (needs Playwright)
  seating-md themes [--json]
  seating-md help | --version

The event file holds the title, the tables and a path to the guest CSV
(columns: name, table, group, dietary, child). An empty table cell means
"seat this guest for me": run assign, or pass --assign to render.

Outputs (--kind, default all):
  chart    seating chart poster: floor plan and an A-Z list of guests
  cards    tent place cards, 2 per sheet, upright on both faces when folded
  escort   escort cards, 10 per sheet, A-Z for the welcome table
  numbers  table number tents, 1 per sheet
  caterer  the caterer's list by table, with dietary notes
Themes: ${THEME_IDS.join(', ')} (default ${DEFAULT_THEME})
Poster: ${POSTER_IDS.join(', ')} (default ${DEFAULT_POSTER}). Paper: ${PAPER_IDS.join(', ')} (default ${DEFAULT_PAPER}).
Options:
  --guests <file.csv>  Use this guest list instead of the one in the event file.
  --no-webfonts        Do not link Google Fonts; use local fonts only.

Exit codes: 0 ok, 1 invalid input or failed command, 2 usage error.
`;

const FLAGS = new Set(['help', 'version', 'no-webfonts', 'json', 'assign']);

export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h') out.help = true;
    else if (a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq === -1 ? a.slice(2) : a.slice(2, eq);
      if (eq !== -1) out[key] = a.slice(eq + 1);
      else if (!FLAGS.has(key) && argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) out[key] = argv[++i];
      else out[key] = true;
    } else out._.push(a);
  }
  return out;
}

class UsageError extends Error {}

/** Load, validate and print warnings; throw with every error listed. */
function checked(file, args) {
  if (!file) throw new UsageError('Missing the event JSON file.');
  if (args.guests === true) throw new UsageError('--guests needs a CSV file path.');
  const { doc, errors: loadErrors } = loadEvent(file, { guests: typeof args.guests === 'string' ? args.guests : undefined });
  const errors = [...loadErrors];
  let warnings = [];
  if (!loadErrors.length) {
    const r = validate(args.assign ? { ...doc, assign: true } : doc);
    errors.push(...r.errors);
    warnings = r.warnings;
  }
  for (const w of warnings) process.stderr.write(`warning: ${w}\n`);
  if (errors.length) {
    throw new Error(`${file}: ${errors.length} problem${errors.length > 1 ? 's' : ''}\n${errors.map((e) => `  - ${e}`).join('\n')}`);
  }
  return doc;
}

function write(out, content) {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  fs.writeFileSync(out, content);
}

/** The output path next to the input: party.json -> party<suffix>. */
const nextTo = (file, suffix) => path.join(path.dirname(file), path.basename(file).replace(/\.json$/i, '') + suffix);

function option(value, allowed, name) {
  if (value === undefined) return undefined;
  if (value === true || !allowed.includes(value)) throw new UsageError(`--${name} needs one of: ${allowed.join(', ')}`);
  return value;
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export async function run(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const [cmd, file] = args._;
  if (args.version || cmd === 'version') return void process.stdout.write(`${VERSION}\n`);
  if (!cmd || args.help || cmd === 'help') return void process.stdout.write(HELP);
  const webfonts = !args['no-webfonts'];
  switch (cmd) {
    case 'validate': {
      const doc = checked(file, args);
      const open = doc.guests.filter((g) => !String(g.table ?? '').trim()).length;
      process.stdout.write(`ok: ${file} is valid: ${plural(doc.guests.length, 'guest')}, ${plural(doc.tables.length, 'table')}, ${doc.tables.reduce((s, t) => s + t.seats, 0)} seats${open ? `, ${open} to seat` : ''}\n`);
      return;
    }
    case 'assign': {
      const doc = checked(file, { ...args, assign: true });
      const r = assign(doc);
      if (r.conflicts.length) throw new Error(`cannot seat everyone:\n${r.conflicts.map((c) => `  - ${c}`).join('\n')}`);
      const { warnings } = checkPlan(doc, r.tableOf);
      for (const w of warnings) process.stderr.write(`note: ${w}\n`);
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-seated.csv');
      write(out, guestsToCsv(doc.guests.map((g, i) => ({ ...g, table: String(r.tableOf[i]) }))));
      for (const t of [...doc.tables].sort((a, b) => a.number - b.number)) {
        const at = doc.guests.filter((_, i) => r.tableOf[i] === t.number).map((g) => g.name);
        process.stdout.write(`table ${t.number}${t.name ? ` (${t.name})` : ''}: ${at.length}/${t.seats}${at.length ? `  ${at.join(', ')}` : ''}\n`);
      }
      process.stdout.write(`wrote ${out}: seated ${plural(r.placed, 'guest')}; kept every table from the guest list\n`);
      return;
    }
    case 'render': {
      const doc = checked(file, args);
      const kind = args.kind === undefined ? 'all' : option(args.kind, ['all', ...KIND_IDS], 'kind');
      const theme = option(args.theme, THEME_IDS, 'theme') || doc.theme || DEFAULT_THEME;
      const poster = option(args.poster, POSTER_IDS, 'poster') || doc.poster || DEFAULT_POSTER;
      const paper = option(args.paper, PAPER_IDS, 'paper') || doc.paper || DEFAULT_PAPER;
      const opts = { theme, poster, paper, webfonts, assign: args.assign || doc.assign };
      if (kind === 'all') {
        const dir = typeof args.out === 'string' ? args.out : nextTo(file, '-print');
        const files = renderAll(doc, opts);
        for (const [name, html] of Object.entries(files)) write(path.join(dir, name), html);
        process.stdout.write(`wrote ${Object.keys(files).length} files to ${dir}: ${Object.keys(files).join(', ')}\n`);
        process.stdout.write(`theme ${theme}, chart on ${POSTERS[poster].label}, cards on ${PAPERS[paper].label}\n`);
        return;
      }
      const out = typeof args.out === 'string' ? args.out : nextTo(file, `-${KINDS[kind].file}`);
      const model = prepare(doc, { assign: opts.assign });
      write(out, renderKind(doc, kind, { ...opts, model }));
      const size = KINDS[kind].paper === 'poster' ? POSTERS[poster].label : PAPERS[paper].label;
      process.stdout.write(`wrote ${out}: ${KINDS[kind].label}, theme ${theme}, ${size}\n`);
      return;
    }
    case 'preview': {
      const doc = checked(file, args);
      const themes = typeof args.themes === 'string' ? args.themes.split(',').map((s) => s.trim()).filter(Boolean) : THEME_IDS.slice(0, 3);
      for (const t of themes) option(t, THEME_IDS, 'themes');
      const poster = option(args.poster, POSTER_IDS, 'poster');
      const out = typeof args.out === 'string' ? args.out : nextTo(file, '-previews.html');
      write(out, renderPreview(doc, { themes, poster, webfonts, assign: args.assign || doc.assign }));
      process.stdout.write(`wrote ${out}: ${plural(themes.length, 'theme preview')} (${themes.join(', ')})\n`);
      return;
    }
    case 'pdf': {
      if (!file) throw new UsageError('Missing the HTML file.');
      if (!fs.existsSync(file)) throw new Error(`cannot read ${file}: no such file`);
      const { htmlToPdf } = await import('./lib/pdf.mjs');
      const out = typeof args.out === 'string' ? args.out : file.replace(/\.html?$/i, '') + '.pdf';
      const { pages } = await htmlToPdf(file, out);
      process.stdout.write(`wrote ${out}: ${plural(pages, 'page')}\n`);
      return;
    }
    case 'themes': {
      if (args.json) {
        const list = THEME_IDS.map((id) => ({ id, label: THEMES[id].label, mood: THEMES[id].mood }));
        process.stdout.write(JSON.stringify(list, null, 2) + '\n');
      } else {
        for (const id of THEME_IDS) process.stdout.write(`${id.padEnd(8)} ${THEMES[id].label}: ${THEMES[id].mood}\n`);
      }
      return;
    }
    default:
      throw new UsageError(`Unknown command "${cmd}".`);
  }
}

/** Run the CLI and turn errors into exit codes. */
export async function main(argv) {
  process.stdout.on('error', (e) => {
    if (e.code === 'EPIPE') process.exit(0);
    throw e;
  });
  try {
    await run(argv);
  } catch (e) {
    if (e instanceof UsageError) {
      process.stderr.write(`${e.message}\n\n${HELP}`);
      process.exitCode = 2;
    } else {
      process.stderr.write(`error: ${e.message}\n`);
      process.exitCode = 1;
    }
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
