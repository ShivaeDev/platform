---
"@shivaedev/contract": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/contract`: A query can read which pages have the app open: `yield* (yield* LiveServer).whoIsHere()` lists them with their `personId`, and the query follows when somebody comes or leaves.
- `@shivaedev/server`: The metric `sqlStatements` counts what a process has sent to PostgreSQL.
