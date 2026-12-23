---
"@shivaedev/jobs": patch
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: **an app that keeps its jobs in its own PostgreSQL schema moves the name to `jobs.schema` in its description, or the jobs that wait at the moment of the update stay behind in the old tables.** Delete `pgBossSchema()` from your registration. The description brings pg-boss's connection and tables itself:

  ```ts
  // before
  jobs: { client: pgBossLayer({ max: 4, schema: "club_jobs" }), runIn: "worker" },
  // after
  jobs: { maxConnections: 4, runIn: "worker", schema: "club_jobs" },
  ```

  An app without its own schema name writes only `jobs: { runIn: "worker" }`. The jobs use `DATABASE_URL`, as the app does. A test that gave `client` its own `JobsClientFactory` puts that Layer in `replacements`.

### Changed

- `@shivaedev/jobs`: the steps of `pgBossSchema()` name their errors, `PgBossError`, `SqlError` and `SchemaError`, in place of `unknown`.
