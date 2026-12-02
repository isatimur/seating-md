# Event file and guest list

An event is one JSON file plus a guest list. The JSON Schema is in [../schema.json](../schema.json).

## Event fields

| Field | Required | Type | What it holds |
| --- | --- | --- | --- |
| `title` | yes | text, 80 | The headline: the couple, the host, the event. |
| `tables` | yes | list | The tables. See below. |
| `guests` | yes | CSV path or list | The guest list. A path is relative to the event file. |
| `subtitle` | no | text, 80 | A line under the title. |
| `date` | no | text, 60 | Printed as written. |
| `venue` | no | text, 80 | |
| `note` | no | text, 160 | One line under the title on the chart. |
| `theme` | no | `classic`, `kraft`, `mono`, `garden`, `gala` | Default `classic`. See [themes.md](themes.md). |
| `poster` | no | `a2`, `a3`, `24x36` | Chart size. Default `a2`. |
| `paper` | no | `a4`, `letter` | Size for cards and the caterer's list. Default `a4`. |
| `lang` | no | language tag | Default `en`. Sets printed words and sorting. `ar`, `he`, `fa`, `ur` read right to left. Built-in words: en, es, pt, fr, de, it, ar, he. |
| `labels` | no | object | Replace any printed word, such as `{ "table": "Mesa", "findSeat": "Find your seat" }`. |
| `sortBy` | no | `last`, `first` | Sort the chart by the last word of each name (default) or by the name as written. |
| `assign` | no | true or false | Seat guests with no table when rendering. |
| `room` | no | `{ "width", "depth" }` | The room in metres. Needed for positions. |
| `features` | no | list | Dance floor, stage, bar, buffet, door: `{ "label", "kind", "x", "y", "w", "h" }`, top-left corner and size in metres. |
| `rules` | no | object | `{ "together": [[names]], "apart": [[names]] }`. |

Any other field is an error.

## Tables

| Field | Required | What it holds |
| --- | --- | --- |
| `number` | yes | A whole number from 1 to 999, unique. |
| `shape` | yes | `round`; `rect` (chairs on both long sides); `long` (a head table, chairs on one side). |
| `seats` | yes | 1 to 30. |
| `name` | no | Up to 30 characters, unique. Guests may name it in the `table` column. |
| `x`, `y` | no | The centre, in metres from the top-left wall. Give all tables a position, or none. |
| `rotate` | no | 0, 90, 180 or 270. |

## Guest list (CSV)

The first row names the columns. Column names are not case-sensitive, and common names in Spanish, Portuguese, French, German, Italian, Arabic and Hebrew work too.

| Column | Also accepted | What it holds |
| --- | --- | --- |
| `name` | guest, nombre, nome, nom, الاسم | Required. Up to 60 characters. |
| `table` | mesa, tisch, tavolo, طاولة | A table number or name. Empty: seat this guest for me. |
| `group` | household, family, familia, famille, العائلة | The household. Everyone in it sits at one table. |
| `dietary` | diet, allergies, note, dieta | Up to 80 characters. Only the caterer's list shows it. |
| `child` | kid, niño, enfant, طفل | `yes` or `no` (also sí, oui, ja, نعم, כן). |

Quotes, commas inside quotes, Windows line ends and a byte-order mark all work. Instead of a CSV, `guests` can be a list: `[{ "name": "Ana Ruiz", "table": 2, "group": "Ruiz", "dietary": "Vegan", "child": false }]`.

All text is escaped. HTML in a name shows as text; it never runs.
