# How the seating works

`assign` seats every guest whose `table` cell is empty. It is deterministic: the same files always give the same plan.

1. Guests with a table keep it.
2. A household (the `group` column) and every `together` rule form one unit. A unit sits at one table. When some of a household already have a table, the rest join them.
3. The remaining units go to tables largest first. Each takes the table it fills best, so tables fill up before a new one opens. Nobody sits at a table with someone they must sit `apart` from.
4. When a choice leads to a dead end, the search steps back and tries the next table.

## Conflicts

When no plan meets every rule, `assign` exits 1 and says why. It never breaks a rule quietly. Examples:

- `12 guests still need a seat, but only 10 seats are free. Add a table or raise "seats" by 2.`
- `household "Fox" (4 people) must sit at one table, but the most free seats at any table is 3. Split the group in the guest list, or add a bigger table.`
- `A and B must sit apart, but they are both in household "H".`
- `Ana and Ben must sit together, but the guest list puts them at tables 1 and 2.`

Show the message to the user and ask which rule to change.

## Checks on a finished plan

`validate` and `render` check every plan, also one the user made by hand: no table over its seats, every `together` rule at one table, every `apart` rule at different tables. A household split across tables is only a warning, because the user may want it.
