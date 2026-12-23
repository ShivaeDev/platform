---
"@shivaedev/jobs": patch
"@shivaedev/server": minor
---

### Breaking

- `@shivaedev/server`: **an app that keeps its jobs in its own PostgreSQL schema moves the name to `jobs.schema` in its description. Without it, the app starts with a new, empty schema and its waiting jobs stay in the old one.** The description brings pg-boss's connection and tables itself:

  ```ts
  // before
  jobs: { client: pgBossLayer({ max: 4, schema: "club_jobs" }), runIn: "worker" },
  // after
  jobs: { maxConnections: 4, runIn: "worker", schema: "club_jobs" },
  ```

  Delete `client`, and delete `pgBossSchema()` from the `components` of your modules; a description with `jobs` refuses to migrate or start while a module still lists it. An app without its own schema name writes only `jobs: { runIn: "worker" }`. The jobs use `DATABASE_URL`, as the app does. A test that gave `client` its own `JobsClientFactory` puts that Layer in `replacements`.

### Changed

- `@shivaedev/jobs`: the steps of `pgBossSchema()` name their errors, `PgBossError`, `SqlError` and `SchemaError`, in place of `unknown`.
