---
"@shivaedev/identity": minor
"@shivaedev/changes": minor
"@shivaedev/contract": minor
"@shivaedev/build": patch
---

### Breaking

- `@shivaedev/identity`: Ask `AccountClock` with the names that `accountDays` has. Replace `logicalDay(id)` with `today(id)`, `logicalDay(id, moment)` with `dayOfMoment(id, moment)`, and `dayRange(id, day)` with `boundsOfDay(id, day)`.
- `@shivaedev/identity`: A day is a `Day` from `@shivaedev/identity/day.ts`, not any text. Use it as the schema in payloads and rows, and `Day.make("2026-12-31")` for a day written in the code. `boundsOfDay` and `days` no longer fail with a `SchemaError`.
- `@shivaedev/identity`: Write the start of a day as a time: `accountPreferences({ dayStart: "04:00" })` instead of `240`. `AccountPreferences.get` returns it, so call `accountDays(preferences)` without the second argument.

### Added

- `@shivaedev/identity`: A page that is open at midnight shows the new day by itself. A query that asks `AccountClock` which day it is runs again when that person's day ends.
- `@shivaedev/identity`: `AccountPreferences.get` returns `today`, for a page without a query of its own.
- `@shivaedev/identity`: Count with days: `addDays`, `daysBetween`, `weekdayOf` and `formatDay` from `@shivaedev/identity/day.ts`.
- `@shivaedev/changes`: Ask `hasPassed(moment)` in a query or a read policy, and an open page changes at that moment, such as when an invitation expires.
- `@shivaedev/contract`: Run an open query again at the moments that it asked about with `hasPassed`.

### Fixed

- `@shivaedev/build`: Find the schema of a brand that a package's service returns, although the module does not import that schema.
