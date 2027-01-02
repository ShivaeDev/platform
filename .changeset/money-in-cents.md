---
"@shivaedev/chart": minor
"@shivaedev/form": minor
"@shivaedev/identity": minor
"@shivaedev/kit": minor
"@shivaedev/sql": patch
"@shivaedev/table": minor
---

### Added

- `@shivaedev/form`: A field that is `Cents` of `@shivaedev/money` takes its currency after the label, `expense.amount("Amount", euros)`, and reads `1,234.50` or `1.234,50` into whole cents.
- `@shivaedev/table`: A column of `Cents` takes its currency after the heading, `column.amount("Amount", euros)`.
- `@shivaedev/chart`: A chart of `Cents` takes its currency as `words: euros`.
- `@shivaedev/identity`: `Month` from `month.ts` is a schema for a month, with `monthOf`, `addMonths`, `daysOfMonth` and `formatMonth`.
- `@shivaedev/kit`: `MonthLinks(h, month, { href })` leads to the month before and the one after.

### Changed

- `@shivaedev/form`: A field with `format: "month"` is the month picker of the device.
- `@shivaedev/sql`: The guide to columns names `double precision` for amounts in cents.
