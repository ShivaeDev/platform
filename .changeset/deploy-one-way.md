---
"@shivaedev/deploy": minor
---

### Breaking

- `@shivaedev/deploy`: `databaseService` and `configurePostgres` from `railway/configurePostgres.ts` no longer take `pageCacheTrim`, and `PostgresConfig` no longer has it. The Postgres start command always checks every 30 seconds and trims above 250 MiB or after 15 minutes. Delete the option from the call.
- `@shivaedev/deploy`: `postgresStartCommand` from `railway/postgresStartCommand.ts` takes no options, and the `PageCacheTrim` type is gone. Call `postgresStartCommand()`.
- `@shivaedev/deploy`: `databaseService`, `configurePostgres` and `PostgresConfig` no longer accept `limits.diskBytes`. Set the disk size on the database's `volume(...)` instead.
- `@shivaedev/deploy`: the Postgres schedules CLI reads its token only from `RAILWAY_API_TOKEN`, Railway's name for the account or workspace token that its GraphQL API takes as `Authorization: Bearer`. The `RAILWAY_TOKEN` fallback is gone: Railway names project tokens that, and those need another header, so the API refused them. Set `RAILWAY_API_TOKEN` to an account or workspace token.
- `@shivaedev/deploy`: the Postgres schedules CLI no longer takes `--service-id` or `--volume-instance-id`. Set `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID` instead.
