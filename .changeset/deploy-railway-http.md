---
"@shivaedev/deploy": minor
---

### Breaking

- `@shivaedev/deploy`: `databaseService` moved from `adapters/railway/databaseService.ts` to `railway/databaseService.ts`, and the Postgres schedules from `adapters/railway/postgresSchedules.ts` to `railway/postgresSchedules.ts`. Update the import paths.
- `@shivaedev/deploy`: `databaseService` now requires an `HttpClient` and fails with `PostgresImageRefused` instead of a plain `Error`. `defineRailway` provides the fetch client, so a config run through it needs no change.
- `@shivaedev/deploy`: `checkPostgresSchedules` and `applyPostgresSchedules` are Effects that take only the target and declaration. They read Railway through the `RailwayGraphql` service; provide `RailwayGraphql.layer({ token })` and an `HttpClient`. `RailwayPostgresSchedulesApi` and `postgresSchedulesApi` are removed.

### Fixed

- `@shivaedev/deploy`: Registry and Railway GraphQL calls now go through the `@shivaedev/http` read client. A call that has not answered after thirty seconds fails instead of hanging the deploy or the schedules command, and bodies are read within a 1 MiB limit.
