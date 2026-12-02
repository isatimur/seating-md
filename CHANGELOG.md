# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `seating-md` for Claude Code, Cursor, Codex and other agents. The skill asks for missing details, writes the event file, validates it, seats guests, shows three themes and renders the print files.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `assign`, `render`, `preview`, `pdf` and `themes`.
- Guest list as CSV (name, table, group, dietary, child) with column names in several languages, or as a list in the event file.
- Auto-assign: deterministic, keeps households together, honours "together" and "apart" rules and table seats, steps back when a choice fails, and explains every conflict.
- Five outputs: a seating chart poster (A2, A3, 24 × 36 in) with an SVG floor plan and an A–Z guest list; tent place cards, two per sheet, upright on both faces after folding; escort cards, ten per sheet; table number tents; a caterer's list by table with dietary notes and children.
- Five themes: `classic`, `kraft`, `mono`, `garden` and `gala`.
- Printed words in English, Spanish, Portuguese, French, German, Italian, Arabic and Hebrew. Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- Five invented example events, from a 120-guest wedding to a family reunion in Arabic.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/seating-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/seating-md/releases/tag/v0.1.0
