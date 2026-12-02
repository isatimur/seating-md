// CLI tests: run the real entry point as a user would and check exit codes and files.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERSION } from '../skills/seating-md/scripts/seating-md.mjs';
import { KINDS } from '../skills/seating-md/scripts/lib/papers.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLI = path.join(root, 'cli', 'seating-md.mjs');
const ENGINE = path.join(root, 'skills', 'seating-md', 'scripts', 'seating-md.mjs');
const wedding = path.join(root, 'examples', 'wedding.json');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seating-md-cli-'));
const run = (args, bin = CLI) => spawnSync(process.execPath, [bin, ...args], { encoding: 'utf8', cwd: tmp });
const write = (name, value) => {
  const p = path.join(tmp, name);
  fs.writeFileSync(p, typeof value === 'string' ? value : JSON.stringify(value));
  return p;
};
const small = {
  title: 'Supper',
  tables: [{ number: 1, shape: 'round', seats: 4 }, { number: 2, shape: 'round', seats: 4 }],
  guests: 'small.csv',
};
write('small.csv', 'name,table,group,dietary,child\nAna Ruiz,1,Ruiz,,no\nBo Ruiz,,Ruiz,,no\nCy Moss,,,Vegan,no\nDee Park,2,,,yes\n');

test('help and version', () => {
  const r = run(['help']);
  assert.equal(r.status, 0);
  assert.match(r.stdout, /Usage:/);
  assert.equal(run([]).status, 0);
  assert.equal(run(['--version']).stdout.trim(), VERSION);
});

test('the wrapper and the engine inside the skill give the same result', () => {
  assert.equal(run(['themes'], ENGINE).stdout, run(['themes']).stdout);
  const list = JSON.parse(run(['themes', '--json']).stdout);
  assert.equal(list.length, 5);
});

test('validate: ok exits 0 with a summary; a bad file exits 1 and lists every problem', () => {
  const ok = run(['validate', wedding]);
  assert.equal(ok.status, 0, ok.stderr);
  assert.match(ok.stdout, /is valid: 120 guests, 13 tables, 130 seats, 80 to seat/);
  const bad = run(['validate', write('bad.json', { title: '', tables: [{ number: 1, shape: 'oval', seats: 4 }], guests: [{ name: 'A' }], extra: 1 })]);
  assert.equal(bad.status, 1);
  assert.match(bad.stderr, /3 problems/);
  assert.match(run(['validate', write('broken.json', '{ "title": ')]).stderr, /not valid JSON/);
  assert.match(run(['validate', 'missing.json']).stderr, /no such file/);
  const open = run(['validate', write('small.json', small)]);
  assert.equal(open.status, 0);
  assert.match(open.stderr, /warning: 2 guests have no table yet/);
});

test('assign writes a seated CSV and prints the tables', () => {
  const event = write('small.json', small);
  const r = run(['assign', event, '--out', 'seated.csv']);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /table 1: 3\/4  Ana Ruiz, Bo Ruiz, Cy Moss/);
  const csv = fs.readFileSync(path.join(tmp, 'seated.csv'), 'utf8');
  assert.match(csv, /^name,table,group,dietary,child\nAna Ruiz,1,Ruiz,,no\nBo Ruiz,1,Ruiz,,no/);
  const tight = write('tight.json', { ...small, tables: [{ number: 1, shape: 'round', seats: 2 }, { number: 2, shape: 'round', seats: 1 }] });
  const fail = run(['assign', tight]);
  assert.equal(fail.status, 1);
  assert.match(fail.stderr, /table 1 has|seats are free|must join them/);
});

test('render writes every output into a folder, or one kind into a file', () => {
  const event = write('small.json', small);
  const all = run(['render', event, '--assign', '--out', 'print']);
  assert.equal(all.status, 0, all.stderr);
  for (const k of Object.values(KINDS)) assert.ok(fs.existsSync(path.join(tmp, 'print', k.file)), k.file);
  const one = run(['render', event, '--assign', '--kind', 'cards', '--theme', 'gala', '--paper', 'letter', '--out', 'cards.html']);
  assert.equal(one.status, 0, one.stderr);
  assert.match(one.stdout, /place cards, theme gala, US Letter/);
  assert.match(fs.readFileSync(path.join(tmp, 'cards.html'), 'utf8'), /@page\{size:215.9mm 279.4mm/);
  const chart = run(['render', event, '--assign', '--kind', 'chart', '--poster', '24x36']);
  assert.equal(chart.status, 0, chart.stderr);
  assert.ok(fs.existsSync(path.join(tmp, 'small-seating-chart.html')));
  const noAssign = run(['render', event]);
  assert.equal(noAssign.status, 1);
  assert.match(noAssign.stderr, /2 guests have no table/);
});

test('--guests swaps in another CSV', () => {
  const other = write('other.csv', 'name,table\nZed,1\n');
  const r = run(['validate', write('small.json', small), '--guests', other]);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /1 guest,/);
});

test('preview renders three themes by default, or the chosen ones', () => {
  const r = run(['preview', wedding, '--out', 'prev.html']);
  assert.equal(r.status, 0, r.stderr);
  assert.equal((fs.readFileSync(path.join(tmp, 'prev.html'), 'utf8').match(/class="pv-fig"/g) || []).length, 3);
  const two = run(['preview', wedding, '--themes', 'mono,gala', '--out', 'prev2.html']);
  assert.match(two.stdout, /2 theme previews \(mono, gala\)/);
});

test('usage errors exit 2', () => {
  assert.equal(run(['bogus']).status, 2);
  assert.equal(run(['render']).status, 2);
  assert.equal(run(['render', wedding, '--theme', 'neon']).status, 2);
  assert.equal(run(['render', wedding, '--kind', 'flyer']).status, 2);
  assert.equal(run(['render', wedding, '--poster']).status, 2);
  assert.equal(run(['preview', wedding, '--themes', 'classic,neon']).status, 2);
  assert.equal(run(['pdf']).status, 2);
});

test('pdf of a missing file exits 1 with a clear message', () => {
  const r = run(['pdf', 'nope.html']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /no such file/);
});
