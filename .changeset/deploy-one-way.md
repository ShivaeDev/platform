---
"@shivaedev/deploy": minor
---

### Breaking

- `@shivaedev/deploy`: `databaseService` no longer takes `pageCacheTrim`; the Postgres start command always checks every 30 seconds and trims above 250 MiB or after 15 minutes. Delete the option from the call.
- `@shivaedev/deploy`: `databaseService` no longer takes `limits.diskBytes`. Set the disk size on the database's `volume(...)` instead.
- `@shivaedev/deploy`: the Postgres schedules CLI reads its token only from `RAILWAY_TOKEN`; rename `RAILWAY_API_TOKEN`.
- `@shivaedev/deploy`: the Postgres schedules CLI no longer takes `--service-id` or `--volume-instance-id`. Set `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID` instead.
