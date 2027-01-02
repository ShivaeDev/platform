# Changelog

## 0.20.13 - 2027-01-02

### Changed

- Update `@shivaedev/http` from 0.30.0 to 0.30.1.

## 0.20.12 - 2027-01-02

### Changed

- The new guide `docs/worker.md` says when an app needs a worker of its own, and how to move the jobs there.

## 0.20.11 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.1 to 0.30.0.

## 0.20.10 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.29.0 to 0.29.1.

## 0.20.9 - 2027-01-01

### Changed

- Update `@shivaedev/http` from 0.28.0 to 0.29.0.

## 0.20.8 - 2027-01-01

### Changed

- `webService` and `workerService` start the app with `node src/server/main.ts` and no longer through `pnpm start` and `pnpm worker`, so each process needs about 50 MB less. An app whose scripts hold more than that writes its own `startCommand`. One that sets `start: "pnpm start"` itself deletes that line.

## 0.20.7 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.27.0 to 0.27.1.

## 0.20.6 - 2026-12-31

### Fixed

- the README uses the disk's name on Railway, and [Put your app on Railway](https://github.com/ShivaeDev/platform/blob/main/packages/deploy/docs/first-deploy.md) says how to write its region and size into the description, so that the next plan does not want to clear them.

## 0.20.5 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.3 to 0.27.0.

## 0.20.4 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.2 to 0.26.3.

## 0.20.3 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.20.2 - 2026-12-31

### Changed

- Update `@shivaedev/http` from 0.26.0 to 0.26.1.

## 0.20.1 - 2026-12-26

### Changed

- Update `@shivaedev/http` from 0.25.0 to 0.26.0.

## 0.20.0 - 2026-12-25

### Breaking

- `railway/configurePostgres.ts` is gone. Use `databaseService`, which returns the same database together with its volume.

## 0.19.2 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.24.0 to 0.25.0.

## 0.19.1 - 2026-12-25

### Changed

- Update `@shivaedev/http` from 0.23.0 to 0.24.0.

## 0.19.0 - 2026-12-24

### Breaking

- The `railway` peer moves from 3.23.1 to 3.26.0. Install `railway@3.26.0`. The `railway/iac` builders that `@shivaedev/deploy` uses are unchanged.

## 0.18.2 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.1 to 0.22.2.

## 0.18.1 - 2026-12-24

### Changed

- Update `@shivaedev/http` from 0.22.0 to 0.22.1.

## 0.18.0 - 2026-12-23

### Fixed

- The package brings its `docs` folder, which its README links to.

### Breaking

- `webService` and `workerService` build with Railpack and `pnpm build`, and start with `pnpm start` and `pnpm worker`. If yours are the same, delete `build` and `start` of both services in `.railway/project.ts`. A service that starts with the command of its Dockerfile now has to name it in `start`.

## 0.17.0 - 2026-12-23

### Breaking

- `webService` and `workerService` take a service's variables in `env` alone. Move the entries of `variables` into `env`.

## 0.16.0 - 2026-12-23

### Added

- `webService` brings what every app repeated: `HOST`, the `/health` check with 120 seconds, and tracing without automatic instrumentation. `workerService` brings the tracing, and `databaseService` puts the volume in the database's region, lets it grow online and alerts at 80, 95 and 100 percent usage. Remove these lines from your Railway file; a value you keep still wins, and `tracing: { enabled: false }` keeps a service without traces.

### Changed

- `webService` sets `deploy.drainingSeconds` to 75, as `workerService` does. Delete your own `drainingSeconds`; a service that runs jobs and keeps a value below 65, such as 60, is killed in the middle of a job.

### Fixed

- A web service gets 90 seconds to stop instead of 75, so jobs that run in the web process keep their full 65 seconds after open requests have ended.

## 0.15.3 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.20.0 to 0.21.0.

## 0.15.2 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.19.0 to 0.20.0.

## 0.15.1 - 2026-12-22

### Changed

- Update `@shivaedev/http` from 0.18.1 to 0.19.0.

## 0.15.0 - 2026-12-22

### Breaking

- `databaseService` now declares daily, weekly and monthly backups of the database's volume, and updates of the Postgres image within its major version, so the Postgres schedules CLI is gone. Delete `.railway/postgres-schedules.ts` and the `railway:postgres` script, and drop `RAILWAY_API_TOKEN`, `RAILWAY_ENVIRONMENT_ID`, `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID` if you set them for it. Use Railway CLI 5.85.2 or newer. The next `railway config plan` shows the backup schedules that Railway does not have yet, once. To choose other backups, name them on the volume: `volume: { ...volume("postgres-data"), backupSchedules: ["DAILY"] }`.
- a database that already runs keeps the image updates it has, because Railway's CLI sends that setting only when it creates a database. If you never applied the schedules CLI to it, turn on Configure Auto Updates once in the service's settings on Railway.
- `railway/postgresSchedules.ts`, `railway/scheduleRequests.ts`, `railway/Graphql.ts`, `railway/GraphqlError.ts` and `cli.ts` are gone with it, and `PostgresConfig` no longer takes `volume`, which `databaseService` takes as a `volume(...)` definition.
- the `railway` peer moves from 3.20.3 to 3.23.1. Install `railway@3.23.1`.

## 0.14.5 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.14.4 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.17.0 to 0.18.0.

## 0.14.3 - 2026-12-21

### Changed

- Update `@shivaedev/http` from 0.16.3 to 0.17.0.

## 0.14.2 - 2026-12-13

### Changed

- Update `@shivaedev/http` from 0.16.2 to 0.16.3.

## 0.14.1 - 2026-12-09

### Changed

- Update `@shivaedev/http` from 0.16.1 to 0.16.2.

## 0.14.0 - 2026-12-08

### Breaking

- The `railway` peer moves from 3.20.1 to 3.20.3. Install `railway@3.20.3`. The `railway/iac` builders that `@shivaedev/deploy` uses keep their behaviour; `database()` and its engine helpers such as `postgres()` gain an optional `volume` for the database's own data volume.

## 0.13.1 - 2026-12-08

### Changed

- Update `@shivaedev/http` from 0.16.0 to 0.16.1.

## 0.13.0 - 2026-12-08

### Breaking

- `webService` and `workerService` no longer take a database as a third argument; each service names its database in its own `env`. Migrate `webService("web", config, database)` to `webService("web", { ...config, env: { ...config.env, DATABASE_URL: database.env.DATABASE_URL } })`, and do the same for `workerService`.

## 0.12.0 - 2026-12-08

### Breaking

- `databaseService` and `configurePostgres` from `railway/configurePostgres.ts` no longer take `pageCacheTrim`, and `PostgresConfig` no longer has it. The Postgres start command always checks every 30 seconds and trims above 250 MiB or after 15 minutes. Delete the option from the call.
- `postgresStartCommand` from `railway/postgresStartCommand.ts` takes no options, and the `PageCacheTrim` type is gone. Call `postgresStartCommand()`.
- `databaseService`, `configurePostgres` and `PostgresConfig` no longer accept `limits.diskBytes`. Set the disk size on the database's `volume(...)` instead.
- the Postgres schedules CLI reads its token only from `RAILWAY_API_TOKEN`, Railway's name for the account or workspace token that its GraphQL API takes as `Authorization: Bearer`. The `RAILWAY_TOKEN` fallback is gone: Railway names project tokens that, and those need another header, so the API refused them. Set `RAILWAY_API_TOKEN` to an account or workspace token.
- the Postgres schedules CLI no longer takes `--service-id` or `--volume-instance-id`. Set `RAILWAY_SERVICE_ID` and `RAILWAY_POSTGRES_VOLUME_INSTANCE_ID` instead.

## 0.11.1 - 2026-12-08

### Changed

- Update `@shivaedev/http` from 0.14.0 to 0.15.0.

## 0.11.0 - 2026-12-07

### Breaking

- The `railway` peer moves from 3.19.1 to 3.20.1. Install `railway@3.20.1`. The `railway/iac` builders that `@shivaedev/deploy` uses are unchanged. Application code that runs sandbox commands through `railway`'s `Sandbox.exec` now reuses one exec WebSocket per sandbox by default; pass `execSocketPool: false` to open one per command as before.

## 0.10.3 - 2026-12-07

### Changed

- Update `@shivaedev/http` from 0.12.0 to 0.13.0.

## 0.10.2 - 2026-12-07

### Fixed

- The previous release did not reach npm, so this release publishes its changes.

## 0.10.1 - 2026-12-07

### Fixed

- When Railway's GraphQL API refuses a schedules call with an HTTP status, `RailwayGraphqlError` now includes Railway's own error messages after the status, such as `Railway GraphQL failed: HTTP 400: Volume instance not found`, instead of the status alone.

## 0.10.0 - 2026-12-07

### Fixed

- Registry and Railway GraphQL calls now go through the `@shivaedev/http` read client. A call that has not answered after thirty seconds fails instead of hanging the deploy or the schedules command, and bodies are read within a 1 MiB limit.

### Breaking

- `databaseService` moved from `adapters/railway/databaseService.ts` to `railway/databaseService.ts`, and the Postgres schedules from `adapters/railway/postgresSchedules.ts` to `railway/postgresSchedules.ts`. Update the import paths.
- `databaseService` now requires an `HttpClient` and fails with `PostgresImageRefused` instead of a plain `Error`. `defineRailway` provides the fetch client, so a config run through it needs no change.
- `checkPostgresSchedules` and `applyPostgresSchedules` are Effects that take only the target and declaration. They read Railway through the `RailwayGraphql` service; provide `RailwayGraphql.layer({ token })` and an `HttpClient`. `RailwayPostgresSchedulesApi` and `postgresSchedulesApi` are removed.

## 0.9.0 - 2026-12-07

### Breaking

- The `railway` peer moves from 3.17.0 to 3.19.1. Install `railway@3.19.1`.

## 0.8.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.8.0 - 2026-11-21

### Breaking

- import from `@shivaedev/deploy/railway/configurePostgres.ts` instead of `@shivaedev/deploy/adapters/railway/configurePostgres.ts`, which moved out of `adapters/`.
- import from `@shivaedev/deploy/railway/postgresStartCommand.ts` instead of `@shivaedev/deploy/adapters/railway/postgresStartCommand.ts`, which moved out of `adapters/`.
- import from `@shivaedev/deploy/railway/webService.ts` instead of `@shivaedev/deploy/adapters/railway/webService.ts`, which moved out of `adapters/`.
- import from `@shivaedev/deploy/railway/workerService.ts` instead of `@shivaedev/deploy/adapters/railway/workerService.ts`, which moved out of `adapters/`.

## 0.7.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.7.1 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.7.0 - 2026-11-08

### Breaking

- `databaseService` yields `{ database, resources }` and declares its volume as a standalone resource, the way `railway config pull` writes it, instead of adding `volumeAttachments` to the database. Plans against a project that already has the volume no longer list a change for it. To migrate, change `const database = yield* databaseService(...)` to `const { database, resources } = yield* databaseService(...)`, replace `database` in the project's list with `...resources`, and copy the volume's name and config from your pulled file into `volume(name, config)`.

## 0.6.0 - 2026-11-08

### Breaking

- `databaseService` returns an Effect with an `Error` failure, and `defineRailway` accepts an Effect-returning callback. Migrate `defineRailway(async (ctx) => { const database = await databaseService(...); return project(...); })` to `defineRailway((ctx, project) => Effect.gen(function* () { const database = yield* databaseService(...); return project(ctx.projectName ?? "my-app", { resources: [database] }); }))`.

## 0.5.1 - 2026-11-07

### Fixed

- Clarify that application-owned PostgreSQL settings apply only on Railway deployments and leave shared development PostgreSQL unchanged.

## 0.5.0 - 2026-11-07

### Breaking

- Postgres backup schedules and image auto-update windows are no longer configured through `databaseService` IaC. Declare them in an app TypeScript module and run `node node_modules/@shivaedev/deploy/dist/cli.js` to check Railway's API state; pass `--apply` to write missing backup kinds or declared update windows. Set the Railway token, environment, service and volume instance IDs before running it. Railway owns backup cron and retention, which the command reports without changing.

## 0.4.0 - 2026-11-06

### Breaking

- Await `databaseService(...)`, including inside an async `defineRailway` callback. It now verifies Railway's Postgres image ENTRYPOINT and CMD before returning a definition; registry failures and changed startup chains stop deployment.
- Supply `volume: volume("your-existing-volume-name")` from `railway/iac`, using the attached volume's exact name for existing databases. Backup schedules now reach Railway through native volume attachments and default to daily, weekly and monthly. Explicit schedules, `[]` and `null` remain supported.
- The default start command trims clean Postgres file cache above 250 MiB or after 15 minutes, checking every 30 seconds. Override the three `pageCacheTrim` numeric options as needed. Remove any PITR option and archive/pgBackRest configuration, and disable Railway PITR and HA before adopting this command; scheduled volume backups replace them.
- Image updates default to immediate minor and patch updates with SHA tracking. For an existing database whose image tag is unchanged, set this policy once through Railway's image source settings or API, as described in the README, because the CLI skips its source diff.

## 0.3.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.2.0 - 2026-11-03

### Added

- Add `databaseService` for PostgreSQL with explicit resource limits and daily volume backups by default, with configurable backup schedules.
- Let web and worker services accept a PostgreSQL definition to wire `DATABASE_URL`, while preserving explicit application overrides.

## 0.1.0 - 2026-11-02

### Added

- Compose native Railway web and worker service definitions with overridable pre-deploy migration, trusted proxy, client-IP header and worker draining defaults.
