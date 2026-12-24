---
"@shivaedev/build": patch
"@shivaedev/calendar": minor
"@shivaedev/identity": patch
"@shivaedev/sql": patch
---

### Breaking

- `@shivaedev/calendar`: `CalendarUnavailable`, `CalendarAccessLost` and `CalendarNotConnected` moved from `@shivaedev/calendar/server/failures.ts` to `@shivaedev/calendar/failures.ts`. Change the import. An operation may now fail with them: until now the web build stopped, because the browser's contract reached a `server/` folder. A catch that turned them into another failure only for that reason can go.

### Fixed

- `@shivaedev/build`: `pnpm dev` also sends `/calendar/callback` and `/push/answer` to your server, so a developer can connect a Google calendar and answer a notification locally.
- `@shivaedev/identity`: An account's export and deletion accept a column that refers to an owned row with `on delete cascade`, because PostgreSQL deletes it with that row. Its table needs an owner mark on a column of its own, and a key of several columns needs `not null` on all of them. Any other such column is still refused by name.
- `@shivaedev/sql`: `mapSqlError` also maps an exclusion constraint by its name, such as the one that refuses two bookings at overlapping times.
