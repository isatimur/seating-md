// Build the website assets from the real engine. Never hand-draw a sample.
//   site/examples/<example>-<kind>.html   every example, every output, in its own theme
//   site/examples/wedding-chart-<theme>.html   the wedding chart in every theme
//   site/shots/chart-<theme>.jpg           the wedding chart per theme
//   site/shots/card-<theme>.jpg            the front of a place card per theme
//   site/shots/escort-<theme>.jpg          an escort card per theme
//   site/shots/ex-<example>.jpg            each example's chart in its own theme
//   site/shots/number.jpg, caterer.jpg     a table number and the caterer's list
//   site/sitemap.xml                       the home page plus every example page
// Run: npm run site            (shots need Playwright; skip them with --no-shots)
import { readdirSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderKind, prepare } from '../skills/seating-md/scripts/lib/render.mjs';
import { loadEvent } from '../skills/seating-md/scripts/lib/load.mjs';
import { validate } from '../skills/seating-md/scripts/lib/validate.mjs';
import { KIND_IDS } from '../skills/seating-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/seating-md/scripts/themes/index.mjs';

const SITE_URL = 'https://isatimur.github.io/seating-md/';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const site = path.join(root, 'site');
const exDir = path.join(site, 'examples');
const shotDir = path.join(site, 'shots');
for (const d of [exDir, shotDir]) {
  rmSync(d, { recursive: true, force: true });
  mkdirSync(d, { recursive: true });
}

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
const pages = [];
const docs = {};
for (const file of examples) {
  const name = path.basename(file, '.json');
  const { doc, errors } = loadEvent(path.join(root, 'examples', file));
  errors.push(...validate(doc).errors);
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const model = prepare(doc);
  docs[name] = { doc, model };
  for (const kind of KIND_IDS) {
    const out = path.join(exDir, `${name}-${kind}.html`);
    writeFileSync(out, renderKind(doc, kind, { model }));
    pages.push({ out, name, kind, theme: doc.theme });
  }
}
const wedding = docs.wedding;
for (const theme of THEME_IDS) {
  for (const kind of ['chart', 'cards', 'escort']) {
    const out = path.join(exDir, `wedding-${kind}-${theme}.html`);
    writeFileSync(out, renderKind(wedding.doc, kind, { theme, model: wedding.model }));
    pages.push({ out, name: 'wedding', kind, theme, gallery: true });
  }
}
console.log(`rendered ${pages.length} pages into site/examples/`);

const today = new Date().toISOString().slice(0, 10);
const urls = [`  <url><loc>${SITE_URL}</loc><lastmod>${today}</lastmod></url>`].concat(pages.map((p) => `  <url><loc>${SITE_URL}examples/${path.basename(p.out)}</loc></url>`));
writeFileSync(path.join(site, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
console.log(`wrote site/sitemap.xml: ${urls.length} URLs`);

if (!process.argv.includes('--no-shots')) {
  const { loadPlaywright, openCard } = await import('./load-playwright.mjs');
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch();
  const shoot = async (file, selector, target, scale) => {
    const page = await browser.newPage({ viewport: { width: 2400, height: 3600 }, deviceScaleFactor: scale });
    await openCard(page, file);
    const fit = await page.evaluate(() => document.documentElement.dataset.fit);
    if (fit !== 'ok') throw new Error(`${file}: the text does not fit the page`);
    // The caterer's list flows over many pages; show the first one.
    await page.evaluate(() => document.querySelectorAll('.flow').forEach((f) => Object.assign(f.style, { height: 'var(--ph)', overflow: 'hidden' })));
    await (await page.$(selector)).screenshot({ path: path.join(shotDir, target), type: 'jpeg', quality: 84 });
    await page.close();
    console.log(`shot site/shots/${target}`);
  };
  // With a theme: the wedding gallery page. Without: the example in its own theme.
  const find = (name, kind, theme) => pages.find((p) => p.name === name && p.kind === kind && (theme ? p.gallery && p.theme === theme : !p.gallery)).out;
  for (const theme of THEME_IDS) {
    await shoot(find('wedding', 'chart', theme), '.page', `chart-${theme}.jpg`, 0.62);
    await shoot(find('wedding', 'cards', theme), '.tent .face-front', `card-${theme}.jpg`, 1.6);
    await shoot(find('wedding', 'escort', theme), '.escort', `escort-${theme}.jpg`, 1.6);
  }
  for (const name of Object.keys(docs)) await shoot(find(name, 'chart'), '.page', `ex-${name}.jpg`, 0.5);
  await shoot(find('charity-gala', 'numbers'), '.page', 'number.jpg', 0.9);
  await shoot(find('wedding', 'caterer'), '.flow', 'caterer.jpg', 0.9);
  await browser.close();
}
