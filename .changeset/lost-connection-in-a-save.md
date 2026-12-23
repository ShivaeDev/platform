---
"@shivaedev/sql": minor
"@shivaedev/server": patch
"@shivaedev/test-sql": minor
---

### Breaking

- `@shivaedev/sql`: `postgresLayer`, and with it `appDatabase` and `appHost`, no longer provides the `PgPool` service. For a connection of your own, take `reserve` from `SqlClient`; for the use of the pool, read `poolStats` of `PgClient`.
- `@shivaedev/test-sql`: the database fixtures no longer provide `PgPool` either.

### Fixed

- `@shivaedev/sql`: a transaction whose connection is lost, such as when the database restarts, now fails with a `SqlError`. Before, it ended as a defect: `onSqlError` of `transact` was not asked, and the person got an unexpected error instead of the application's own answer.
- `@shivaedev/server`: workers also start again when the database went away just while the process checked its release. Before, the check could stop for good, and jobs waited until a restart.
