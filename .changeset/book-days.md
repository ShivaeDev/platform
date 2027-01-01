---
"@shivaedev/form": minor
"@shivaedev/identity": minor
"@shivaedev/kit": minor
"@shivaedev/sql": minor
---

### Added

- `@shivaedev/identity`: `Days` from `day.ts` is a schema for a span of days, `{ from, to }` with both included, with `countDays` and `formatDays`. `TakenDays` is what a query answers for a calendar: the days that are taken, and which day it is for the person. The new guide [Book days](https://github.com/ShivaeDev/platform/blob/main/packages/platform/docs/book-days.md) goes from the table to the page.
- `@shivaedev/form`: A field that is `Days` draws a calendar: `loan.days("When", { taken, today })`. Nobody picks across a day that is taken, and a person's own booking stays open for them. A field that is one `Day` gets the calendar too when it is given both, and is the phone's own picker without them.
- `@shivaedev/kit`: `DaysPicker(h, "Days to show", { onPick, today, value })` is the same calendar without a form, and `Datestamp` also writes a span of days, "Jan 12 – 15, 2027".
- `@shivaedev/sql`: `daterange(Days)` from `daterange.ts` keeps a span in a `daterange` column, so an `exclude` constraint refuses that two people take one day. `keepDeleted` works on a table with such a constraint. `mapSqlError` no longer needs a `fallback`: every other error stays as it is.

### Breaking

- `@shivaedev/form`: A payload with a required `from: Day` and `to: Day` no longer draws two date fields, because they can stand in the wrong order. Write `days: Days` in the payload and `loan.days("When", { today })` in the form, and read `days.from` and `days.to` in the command.
