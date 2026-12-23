---
"@shivaedev/jobs": minor
---

### Breaking

- `@shivaedev/jobs`: `pgBossSchema` needs `PgClient` from `@effect/sql-pg/PgClient` and no longer runs on another `SqlClient`. `appDatabase`, `postgresLayer` and `makePostgresTestLayer` already provide it.

### Changed

- `@shivaedev/jobs`: The schema component leaves the upgrade and its index builds to pg-boss and opens a connection of its own for them.
