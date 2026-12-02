# seating-md

[![CI](https://github.com/isatimur/seating-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/seating-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/seating-md)](https://github.com/isatimur/seating-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-14223b)](https://isatimur.github.io/seating-md/)

Give your agent the guest list, get a seating chart for the wall and a place card for every guest.

![A wedding seating chart in the classic theme: a floor plan with thirteen tables and 120 guests listed A to Z](site/shots/chart-classic.jpg)

seating-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/seating-md/

## What it does

- Reads a guest list (CSV: name, table, group, dietary, child) and a small event file with the tables.
- Seats guests who have no table yet. Households stay together, "together" and "apart" rules hold, and no table overfills. When no plan works, it says why instead of guessing.
- Prints five files in one style: a seating chart poster (A2, A3 or 24 × 36 in) with a floor plan and an A–Z guest list, tent place cards (two per sheet, upright on both faces when folded), escort cards, table numbers, and a caterer's list with dietary notes.
- Ships five themes: classic, kraft, mono, garden and gala.
- Handles any script. Arabic and Hebrew pages read right to left. All user text is escaped.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/seating-md
/plugin install seating-md@seating-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/seating-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/seating-md render party.json --assign --out print/
```

## Ask your agent

> Here's our guest list. Seat the empty ones, keep the Mensahs together, and keep Declan away from Liam. Classic style, A2 poster.

The skill will:

1. Ask for the details it does not have yet: tables, title, date.
2. Write the event file next to your guest list.
3. Validate it and seat the guests without a table.
4. Show three themes side by side, so you can pick one.
5. Render the five print files and open the chart.

The skill never invents guests, and never seats anyone by guessing.

## Themes

| | | | | |
| --- | --- | --- | --- | --- |
| ![Classic](site/shots/chart-classic.jpg) **classic** | ![Kraft](site/shots/chart-kraft.jpg) **kraft** | ![Mono](site/shots/chart-mono.jpg) **mono** | ![Garden](site/shots/chart-garden.jpg) **garden** | ![Gala](site/shots/chart-gala.jpg) **gala** |

More in [skills/seating-md/references/themes.md](skills/seating-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/seating-md.mjs <command>`. Without a clone, use `npx github:isatimur/seating-md <command>`.

```text
seating-md validate <event.json>
seating-md assign   <event.json> [--out seated.csv]
seating-md render   <event.json> [--kind all|chart|cards|escort|numbers|caterer] [--theme <id>]
                    [--poster a2|a3|24x36] [--paper a4|letter] [--assign] [--out <dir or file>]
seating-md preview  <event.json> [--themes a,b,c] [--out previews.html]
seating-md pdf      <file.html> [--out file.pdf]    # only when Playwright is installed
seating-md themes
```

The input format is in [skills/seating-md/references/schema.md](skills/seating-md/references/schema.md) and [schema/seating-md.schema.json](schema/seating-md.schema.json). How seating works: [skills/seating-md/references/seating.md](skills/seating-md/references/seating.md). The five events in [examples/](examples/) are invented.

## Develop

```bash
npm test             # engine, seating, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x output x paper prints to the right pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
