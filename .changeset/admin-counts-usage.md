---
"@shivaedev/admin": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/server`: In an app whose sign-in has roles, the host counts for each person and day which operations they use: the name and how often, never the payload. Nobody waits for the write. The rows of a person are kept for 90 days and go with their account; the numbers of the day stay. Run the app's migration step to add the tables `app_usage` and `app_usage_days`.
- `@shivaedev/server`: `countUsage(name, amount)` from `@shivaedev/server/countUsage.ts` adds a number of the app's own for the person who is calling, such as the answers of an assistant or their cost.
- `@shivaedev/admin`: `server/usage/tables.ts` and `server/usage/record.ts` hold the tables and the write that the host uses.
