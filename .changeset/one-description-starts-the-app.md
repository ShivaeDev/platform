---
"@shivaedev/server": minor
"@shivaedev/react": patch
---

### Added

- `@shivaedev/server`: you describe an app once, in an `AppDescription`, and its web server, worker and migration start from it: `start(webHost(app, web))`, `start(workerHost(app))` and `NodeRuntime.runMain(migrateApp(app))`. The host gives the database connections their names, the snake_case client, the release from `RAILWAY_GIT_COMMIT_SHA`, `memoryStore` and `AuthenticatedUser`. [Start your app](https://github.com/ShivaeDev/platform/tree/main/packages/server#start-your-app) shows the files.

### Breaking

- `@shivaedev/server`: `appHost` is gone from `appDatabase.ts`. Write the description and call `webHost(app, web)`:
  - What `application` returned, or `routes`, `assets`, `aliasHosts`, `rpcPath` and `sessions`, is now what the Effect `web` returns. `services` there holds only what the web server alone needs; the services of the modules come with `modules`.
  - `modules` takes the result of `appModules(...)` as it is, without `yield*` or a spread. A single `group` with `handlers` becomes a module.
  - `postgresSettings` is `database.settings`, `migrations.table` is `database.migrationsTable` and `config.maxConnections` is `database.maxConnections`. Keep the name of your table: under another name every migration runs again.
  - `config.sensitiveKeys` is `sensitiveKeys`. `config.host`, `config.port` and `config.databaseUrl` are the variables `HOST`, `PORT` and `DATABASE_URL`; a test sets them with Effect's `ConfigProvider`. `config.buildVersion` and `migrations.release` come from `RAILWAY_GIT_COMMIT_SHA`. `config.applicationName` is gone.
  - No host migrates as it starts. Run `migrateApp(app)` before the deployment.
  - An app without a database keeps `appHost` from `appHost.ts`.
- `@shivaedev/server`: `workerHost` takes the description alone. `workers` and `services` come from the modules; what only the jobs need, such as the mailer, goes into `jobs.services`. An app that runs its jobs in the web server sets `jobs.runIn: "web"` and no longer merges `modules.workers` into its services.
- `@shivaedev/server`: the hosts always read and write snake_case columns. An app with quoted camelCase columns renames them in a migration first.
- `@shivaedev/server`: `appModules` no longer takes `replacements`. Start the test host from `{ ...app, replacements }`.
- `@shivaedev/server`: `browserErrors` and `browserTraces` are gone from every host. Delete them. A host always takes both kinds of reports, writes each error to its log and adds the user's id when somebody is signed in. It no longer refuses the reports of somebody who is signed out.
- `@shivaedev/server`: `AppHostInput.ts` and `AppHostFactory.ts` are gone. An app has no use for these types; `AppDescription` and `WebOptions` take their place.

### Changed

- `@shivaedev/react`: the warning of `browserTracing` on a server without the trace route no longer names an option to turn on.
