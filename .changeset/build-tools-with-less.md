---
"@shivaedev/deploy": minor
"@shivaedev/local-postgres": minor
---

### Breaking

- `@shivaedev/local-postgres`: `prepareDatabases`, `startPostgres` and `sql` are exported from `server/localPostgres.ts` and read `DOCKER_CONTEXT` and `DOCKER_HOST` themselves. Replace `localPostgres(yield* dockerEnvironment).prepareDatabases(urls)` with `prepareDatabases(urls)`. `localPostgres`, `dockerEnvironment` and `localSql` are gone.
- `@shivaedev/local-postgres`: Starting the server no longer raises `max_connections` of a container that an old release created with 100 connections, and `PostgresSettingError` and `ensureConnections` are gone. If yours still has 100 and runs out, run `ALTER SYSTEM SET max_connections = 500` in it and restart it.
- `@shivaedev/deploy`: `webService` and `workerService` take a service's variables in `env` alone. Move the entries of `variables` into `env`.
