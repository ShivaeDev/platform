---
"@shivaedev/identity": minor
"@shivaedev/changes": minor
"@shivaedev/contract": minor
"@shivaedev/build": patch
"@shivaedev/test-kits": patch
---

### Breaking

- `@shivaedev/identity`: Ask `AccountClock` with the names that `accountDays` has. Replace `logicalDay(id)` with `today(id)`, `logicalDay(id, moment)` with `dayOfMoment(id, moment)`, and `dayRange(id, day)` with `boundsOfDay(id, day)`.
- `@shivaedev/identity`: A day is a `Day` from `@shivaedev/identity/day.ts`, not any text. Use it as the schema in payloads and rows, and `Day.make("2026-12-31")` for a day written in the code.
- `@shivaedev/identity`: Write the start of a day as a time: `accountPreferences({ dayStart: "04:00" })` instead of `240`. `AccountPreferences.get` returns it, so call `accountDays(preferences)` without the second argument. Where you build those zones yourself, or send them for another person, add `dayStart` beside `timezone` and `pastZones`, with the schema `TimeOfDay` from `@shivaedev/identity/accountDays.ts`.
- `@shivaedev/identity`: `accountDays` no longer returns `zoneOfDay`. Count from `boundsOfDay(day).start` instead.
- `@shivaedev/identity`: `AccountClock`, and `get` and `set` of `AccountPreferencesStore`, fail with `SqlError` or `SchemaError` instead of `AuthUnavailable`. An operation needs no handler for them, so remove the one for `AuthUnavailable`. Where a function of yours names its errors, name these two.

### Added

- `@shivaedev/identity`: A page that is open at midnight shows the new day by itself. A query that asks `AccountClock` which day it is runs again when that person's day ends.
- `@shivaedev/identity`: `AccountPreferences.get` returns `today`, for a page without a query of its own.
- `@shivaedev/identity`: Count with days: `addDays`, `daysBetween`, `weekdayOf` and `formatDay` from `@shivaedev/identity/day.ts`.
- `@shivaedev/changes`: Ask `isAhead(moment)` in a query, a read policy or a delegation rule, and an open page changes when that moment comes, such as when an invitation expires or a coach's access ends.
- `@shivaedev/contract`: Run an open query again at the moments that it asked about with `isAhead`.

### Fixed

- `@shivaedev/identity`: Where the clocks go back over midnight, as in Havana and on the Azores, the day starts at the first midnight. What somebody did in the hour after it counted for the day before.
- `@shivaedev/identity`: `momentOfClock` keeps a corrected time in the zone where it was shown. On the day of a flight west, a correction by five minutes moved the entry by hours.
- `@shivaedev/build`: Find the schema of a brand that a package's service returns, although the module does not import that schema.
- `@shivaedev/test-kits`: `sync()` on the page of a second person waits for what somebody else has written. It returned at once, so a story could look too early.
