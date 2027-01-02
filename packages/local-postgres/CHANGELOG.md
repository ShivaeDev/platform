# Changelog

## 0.21.2 - 2027-01-01

### Changed

- When Docker does not run, `pnpm dev` and `pnpm db:setup` say so in one line, without a stack.

## 0.21.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.21.0 - 2026-12-24

### Breaking

- Remove `appPostgres`, `migrateAppPostgres`, `prepareAppPostgresData`, `hostPostgresBinaries` and their errors, the PostgreSQL that an installed app brings along; an app that needs it stays on the last version or carries the code itself.

## 0.20.0 - 2026-12-23

### Added

- `emptyDatabase` deletes a local database and makes it again.

### Changed

- Local setup accepts every PostgreSQL 18, so the container or server you have keeps working after an update of this package. It used to accept 18.6 only. `PostgresVersionMismatch.expectedVersion` is now `"18"`.
- A new `development-postgres` container runs PostgreSQL 18.7.

### Breaking

- `prepareDatabases`, `startPostgres` and `sql` are exported from `server/localPostgres.ts` and read `DOCKER_CONTEXT` and `DOCKER_HOST` themselves. Replace `localPostgres(yield* dockerEnvironment).prepareDatabases(urls)` with `prepareDatabases(urls)`. `localPostgres`, `dockerEnvironment` and `localSql` are gone.
- Starting the server no longer raises `max_connections` of a container that an old release created with 100 connections, and `PostgresSettingError` and `ensureConnections` are gone. If yours still has 100 and runs out, run `ALTER SYSTEM SET max_connections = 500` in it and restart it.

## 0.19.1 - 2026-12-22

### Changed

- A PostgreSQL container that setup creates allows 500 connections from its first start, so the first setup on a machine no longer restarts it. An existing container is raised as before.

## 0.19.0 - 2026-12-22

### Breaking

- `sql`, `startPostgres` and `prepareDatabases` read the password only from the user part of the URL. Move the password from `?password=<password>` to `postgresql://<user>:<password>@127.0.0.1:55432/<database>`; PostgreSQL's client still understands the parameter, but then the password is visible in the process list.
- The `docker` function no longer fails when its `env` option sets another `DOCKER_HOST` or `DOCKER_CONTEXT` than its first argument. It ignores the option; select the endpoint in the first argument.

## 0.18.3 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.18.2 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.18.1 - 2026-12-08

### Changed

- starts the app-owned PostgreSQL server through `@shivaedev/command`.

## 0.18.0 - 2026-12-08

### Breaking

- `localPostgres` no longer takes `ReadinessOptions`, and the `ReadinessOptions` type is gone. Setup checks readiness up to 30 times, one second apart. Migrate by calling `localPostgres(environment)` without a second argument.

## 0.17.2 - 2026-12-07

### Changed

- runs docker, psql and the PostgreSQL binaries through `@shivaedev/command`. `PostgresCommandError.message` holds at most the last 2000 characters of the command's stderr.

## 0.17.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.17.0 - 2026-11-21

### Breaking

- import from `@shivaedev/local-postgres/server/clientConnection.ts` instead of `@shivaedev/local-postgres/server/adapters/clientConnection.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/docker.ts` instead of `@shivaedev/local-postgres/server/adapters/docker.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/ensureConnections.ts` instead of `@shivaedev/local-postgres/server/adapters/ensureConnections.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/hostPostgresBinaries.ts` instead of `@shivaedev/local-postgres/server/adapters/hostPostgresBinaries.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/localSql.ts` instead of `@shivaedev/local-postgres/server/adapters/localSql.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/runCommand.ts` instead of `@shivaedev/local-postgres/server/adapters/runCommand.ts`, which moved out of `adapters/`.
- import from `@shivaedev/local-postgres/server/localContainer.ts` instead of `@shivaedev/local-postgres/server/adapters/localContainer.ts`, which moved out of `adapters/`.

## 0.16.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.16.1 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.16.0 - 2026-11-07

### Added

- Allow an explicit list of ports in `assertLocalDatabase` so test configuration can accept a loopback PostgreSQL CI service while shared development setup keeps port 55432 as its default.

## 0.15.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.14.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.14.0 - 2026-11-04

### Breaking

- `assertLocalDatabase` and `clientConnection` return synchronous Effect `Result` values. Use Result combinators for synchronous handling or wrap their return values with `Effect.fromResult` before yielding or entering an Effect pipeline. Validation and password decoding keep their typed errors.

## 0.13.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.12.0 - 2026-11-03

### Added

- App-owned PostgreSQL instances initialize and preserve application data, run as scoped children with private Unix sockets and no TCP listener, and refuse incompatible data major versions with `AppPostgresVersionMismatch`.
- Migration Effects run after a `pg_dump` backup, with configurable retention of completed backups. `PostgresBinaries` separates binary sourcing from lifecycle management; `hostPostgresBinaries` supplies host-installed executables.

## 0.11.0 - 2026-11-03

### Added

- Read Docker settings through Effect Config with `dockerEnvironment` from `@shivaedev/local-postgres/server/dockerEnvironment.ts`.

### Breaking

- Import `PostgresSettingError` from `@shivaedev/local-postgres/server/PostgresSettingError.ts` and `ensureConnections` from `server/adapters/ensureConnections.ts` instead of `server/localConnections.ts`.
- Import `DockerEnvironment` from `@shivaedev/local-postgres/server/dockerEnvironment.ts` and `docker` from `server/adapters/docker.ts` instead of `server/localDocker.ts`. Import `localContainer`, `runCommand` and `clientConnection` modules from `server/adapters/` instead of `server/`; their exported names stay the same.

## 0.10.0 - 2026-11-02

### Breaking

- Import `assertLocalDatabase` from `@shivaedev/local-postgres/server/assertLocalDatabase.ts` instead of `@shivaedev/local-postgres/server/localPostgres.ts`. The validator has its own module so validation stays independent of process execution; its validation behavior is unchanged.

## 0.9.0 - 2026-11-02

### Fixed

- Pin Docker operations to the validated local endpoint and refuse conflicting Docker host or context settings in the command environment before invoking Docker.
- Accept PostgreSQL 18.6 distribution version suffixes and leave native server connection limits unchanged when the managed container is unavailable.
- Return a typed `LocalPostgresError` for malformed URL password escapes instead of a defect.

### Breaking

- `clientConnection` now returns an Effect. Replace direct calls with `yield* clientConnection(url, options)` inside an Effect program so password decoding failures stay in the typed error channel.

## 0.8.0 - 2026-10-31

### Fixed

- Generated applications provide Node services when running database setup, so setup commands participate in Effect interruption and typed failure handling.

### Breaking

- `@shivaedev/local-postgres`: `assertLocalDatabase`, `sql`, `startPostgres`, `prepareDatabases` and lower-level command helpers return Effects. Yield them in an Effect program and provide `ChildProcessSpawner` for commands, for example with `NodeServices.layer` at a Node entry point. Replace synchronous try/catch with Effect error handling. Command failures use `PostgresCommandError`; local-target and image refusals use `LocalPostgresError`. Construct the Schema tagged errors as `new PostgresVersionMismatch({ expectedVersion: "18.6", observedVersion })` or `new PostgresSettingError({ container: "development-postgres", setting: "max_connections", cause })`. Exhausted readiness checks retain their final failure instead of reporting an unobserved version mismatch.
- `@shivaedev/server`: `setupDatabases()` requires `ChildProcessSpawner` and exposes local PostgreSQL failures in its typed error channel. Provide `NodeServices.layer` at the setup entry point instead of relying on synchronous commands hidden inside the host.

## 0.7.0 - 2026-10-25

### Breaking

- Rename `localServer` to `LOCAL_SERVER`. Change the imported name to `LOCAL_SERVER` in imports from `@shivaedev/local-postgres/server/localPostgres.ts`.

## 0.6.0 - 2026-10-19

### Added

- Quality's `manifests/exports-shape` rule checks exports at the package root and in workspace members by default. Modules use one file-preserving TypeScript wildcard with matching source, types and runtime targets; root entries, exact non-code assets, package metadata and null blocks are allowed.

### Breaking

- Quality's Biome preset moves from `@shivaedev/quality/biome` to `@shivaedev/quality/biome/preset.json`. Change the `extends` entry in your Biome config to the new path; the old alias is removed. TypeScript preset paths are unchanged.
- `@shivaedev/effect-pg-boss`, `@shivaedev/effect-test-sql`, `@shivaedev/local-postgres` and `@shivaedev/test-story` expose server modules at their file paths. Add `/server/` after the package name in imports, for example `@shivaedev/test-story/server/storyKit.ts`. The shortened paths are removed; internal server modules remain blocked.
- Work Board moves `@shivaedev/work-board/client/client.ts` to `@shivaedev/work-board/browserClient.ts`; change browser-client imports to that file path. `@shivaedev/work-board/client/document/View.ts` is removed: consume document queries with your own renderer, or use the bundled Board browser UI. The client bundle stays private and the old export overrides are removed.

## 0.5.0 - 2026-10-19

### Added

- `PostgresVersionMismatch` from `@shivaedev/local-postgres/PostgresVersionMismatch.ts` identifies a refused running version through `_tag`, `expectedVersion` and `observedVersion`, retaining the existing error message.

## 0.4.2 - 2026-10-18

### Changed

- Setup scripts whose database names come from configured URLs no longer need their own name check; rely on preparation's local-target check. Keep an independent allowlist for setup scripts that own fixed database names.

## 0.4.1 - 2026-10-18

### Changed

- The shared development PostgreSQL container now allows 500 connections. Existing containers are raised on their next start, preserving their data; containers already allowing 500 or more connections are left running unchanged.
- Setting failures throw `PostgresSettingError` from `localConnections.ts`, identifying the container and `max_connections` setting. The lower-level `ensureConnections(docker, sql, ready)` function applies and verifies the setting through the existing synchronous setup API.

## 0.4.0 - 2026-10-18

### Breaking

- Modules are named in camelCase: `local-container.ts` becomes `localContainer.ts`, and `local-docker.ts` becomes `localDocker.ts`.

## 0.3.0 - 2026-10-17

### Added

- `POSTGRES_IMAGE` exports the pinned PostgreSQL image, so CI can pull it before `db:setup` starts the container.
- `localPostgres(environment, { attempts, delayMillis })` sets how many readiness checks `startPostgres` makes after it starts the container and how long it waits between them. The defaults stay at 30 checks one second apart.

### Fixed

- PostgreSQL setup query errors no longer expose connection passwords from userinfo or query parameters through host or Docker client commands, while preserving diagnostics and the original error as `cause`.

## 0.2.1 - 2026-10-16

### Changed

- Document local service preparation, application-owned database names and schemas, data-preservation priorities and test boundaries in the README, agent guidance, north star and roadmap. Publish `docs/` with the README while keeping agent guidance out of the package.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/local-postgres`: `@shivaedev/local-postgres/localPostgres.ts` (`assertLocalDatabase`, `localPostgres`, `localServer`)
- The module that was the package entry is `localPostgres.ts`.

## 0.1.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.0

- Prepare one persistent local PostgreSQL 18.6 service and create missing databases without resetting existing data.
- Validate loopback database targets and local Docker endpoints; use host or container PostgreSQL client tools.
