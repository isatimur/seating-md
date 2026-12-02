// Prove the print layout: render every example in every theme, every output and
// every paper size, print each to PDF in Chromium, and check:
//   - the page count: chart 1, place cards guests/2, escort cards guests/10,
//     table numbers one per table, the caterer's list at least one page;
//   - the text fits (data-fit="ok"), and the chart's guest list stays readable;
//   - on place cards and table numbers, the back face sits above the fold and
//     is turned 180 degrees, so both faces read upright once folded.
// Run: npm run print-check [-- outDir]   (needs Playwright, see load-playwright.mjs)
import { readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadPlaywright, openCard, countPdfPages } from './load-playwright.mjs';
import { renderKind, prepare, expectedPages } from '../skills/seating-md/scripts/lib/render.mjs';
import { loadEvent } from '../skills/seating-md/scripts/lib/load.mjs';
import { validate } from '../skills/seating-md/scripts/lib/validate.mjs';
import { POSTER_IDS, PAPER_IDS, KINDS, KIND_IDS } from '../skills/seating-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/seating-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = process.argv[2] || path.join(root, '.cache', 'print-check');
mkdirSync(outDir, { recursive: true });

// Below this the fit script has shrunk the chart's guest list too far to read.
const MIN_SCALE = 0.6;

const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
if (!examples.length) throw new Error('no examples/*.json to check');

const { chromium } = loadPlaywright();
const browser = await chromium.launch();
const page = await browser.newPage();
let failures = 0;
let total = 0;
for (const file of examples) {
  const { doc, errors: loadErrors } = loadEvent(path.join(root, 'examples', file));
  const errors = [...loadErrors, ...validate(doc).errors];
  if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
  const model = prepare(doc);
  for (const theme of THEME_IDS) {
    for (const kind of KIND_IDS) {
      const sizes = KINDS[kind].paper === 'poster' ? POSTER_IDS.map((poster) => ({ poster })) : PAPER_IDS.map((paper) => ({ paper }));
      for (const size of sizes) {
        const name = `${path.basename(file, '.json')}-${theme}-${kind}-${size.poster || size.paper}`;
        const html = path.join(outDir, `${name}.html`);
        writeFileSync(html, renderKind(doc, kind, { theme, ...size, model }));
        await openCard(page, html);
        await page.emulateMedia({ media: 'print' });
        await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
        const info = await page.evaluate(() => {
          const r = document.documentElement;
          // Fold check on the first tent: back face above the front face, turned 180 degrees.
          const holder = document.querySelector('.tent, .tn');
          let fold = 'n/a';
          if (holder) {
            const back = holder.querySelector('.face-back');
            const front = holder.querySelector('.face-front');
            const t = getComputedStyle(back).transform;
            const above = back.getBoundingClientRect().bottom <= front.getBoundingClientRect().top + 0.5;
            fold = above && /^matrix\(-1, ?[-0e.]+, ?[-0e.]+, ?-1,/.test(t) ? 'ok' : `bad (${t}, above=${above})`;
          }
          return { fit: r.dataset.fit, scale: Number(r.dataset.scale || 0), fold };
        });
        const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        await page.emulateMedia({ media: 'screen' });
        const pages = countPdfPages(pdf);
        const want = expectedPages(model, kind);
        const pagesOk = want === null ? pages >= 1 && pages <= Math.ceil(doc.guests.length / 12) + 1 : pages === want;
        const ok = pagesOk && info.fit === 'ok' && info.scale >= MIN_SCALE && (info.fold === 'ok' || info.fold === 'n/a');
        total++;
        if (!ok) failures++;
        if (!ok || kind === 'chart' || process.env.VERBOSE) {
          console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${pages} page${pages === 1 ? '' : 's'}${want === null ? '' : ` (want ${want})`}, fit=${info.fit}, scale=${info.scale}, fold=${info.fold}`);
        }
      }
    }
  }
}
await browser.close();
console.log(failures ? `${failures} of ${total} layouts failed` : `all ${total} layouts print to the expected pages at a readable size, with tents that fold upright (HTML in ${path.relative(root, outDir) || outDir})`);
process.exit(failures ? 1 : 0);
