---
"@shivaedev/deploy": minor
"@shivaedev/quality": patch
---

### Breaking

- `@shivaedev/deploy`: `databaseService` now declares daily, weekly and monthly backups of the database's volume, and updates of the Postgres image within its major version, so the Postgres schedules CLI is gone. Delete `.railway/postgres-schedules.ts` and the `railway:postgres` script, and drop `RAILWAY_API_TOKEN`, `RAILWAY_ENVIRONMENT_ID`, `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID` if you set them for it. Use Railway CLI 5.85.2 or newer. The next `railway config plan` shows the backup schedules that Railway does not have yet, once. To choose other backups, name them on the volume: `volume: { ...volume("postgres-data"), backupSchedules: ["DAILY"] }`.
- `@shivaedev/deploy`: a database that already runs keeps the image updates it has, because Railway's CLI sends that setting only when it creates a database. If you never applied the schedules CLI to it, turn on Configure Auto Updates once in the service's settings on Railway.
- `@shivaedev/deploy`: `railway/postgresSchedules.ts`, `railway/scheduleRequests.ts`, `railway/Graphql.ts`, `railway/GraphqlError.ts` and `cli.ts` are gone with it, and `PostgresConfig` no longer takes `volume`, which `databaseService` takes as a `volume(...)` definition.
- `@shivaedev/deploy`: the `railway` peer moves from 3.20.3 to 3.23.1. Install `railway@3.23.1`.

### Changed

- `@shivaedev/quality`: `code/unused` and `files/named-after-export` check `.railway/postgres-schedules.ts` like any other module, because `@shivaedev/deploy` no longer loads it. Delete the file.
