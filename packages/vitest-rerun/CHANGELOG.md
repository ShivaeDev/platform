# Changelog

## 0.19.5 - 2027-01-01

### Changed

- A failed run outside CI ends with the command that repeats only the test files that failed.

## 0.19.4 - 2026-12-31

### Changed

- When a coding agent runs `vitest-rerun`, it reads only about the test files that failed, as it does with `vitest run`. People and CI still see every file.

### Fixed

- A test run in a container ends a second sooner. Vitest's helper process outlived it by a moment, and the run waited for the container to clean that up.

## 0.19.3 - 2026-12-23

### Fixed

- A test run on a fresh checkout no longer warns `Timeout terminating forks worker` after its tests passed. It no longer sets `NODE_COMPILE_CACHE`, because a stopping worker first wrote the empty cache, which takes seconds. A folder that you set yourself is still used.

## 0.19.2 - 2026-12-23

### Changed

- Without `--reruns`, a failed test runs again only where the `CI` variable is set. On your own machine it runs once and answers at once; pass `--reruns 1` to get the second chance there too.

## 0.19.1 - 2026-12-22

### Fixed

- A run with `--coverage` in a workspace with many Vitest projects writes its report several seconds sooner. Vitest repeats its default exclude patterns once per project, and each source file was matched against every copy. The report itself is the same.
- `vitest-rerun --help` prints the usage and exits with `0`. Before, it passed the flag on to Vitest and ran every test.

## 0.19.0 - 2026-12-22

### Added

- A `beforeAll` or `afterAll` that failed and then passed on a rerun prints a `- Flaky:` line that names its file and `hook failure`, and the line goes to the GitHub Actions job summary. Such a recovery used to leave no trace.

### Breaking

- A run writes two reports: `tests.junit.xml`, and `flaky-tests.json` when a test needed a rerun. `tests.json` and the reports of each attempt, `tests.attempt-<n>.json` and `tests.attempt-<n>.junit.xml`, are gone. Read `tests.junit.xml` instead; `flaky-tests.json` holds the message and the duration of each failed attempt.
- `vitest-rerun` no longer moves `coverage.thresholds` to the merged coverage. Vitest checks them after each attempt, so a rerun that covers little misses them; remove them from the Vitest config.
- A `retry` on a test or suite no longer fails the run. Vitest then repeats the test in the same worker, and nothing records it. Quality's `tests/global-retries` reports such a `retry`; remove it.
- `--exclude`, `--typecheck.only`, `--standalone`, `--clearCache`, `--listTags` and `--mergeReports` get no treatment of their own. Set `exclude` and `typecheck` in the Vitest config, and call `vitest` itself for a mode that runs no tests.

## 0.18.3 - 2026-12-22

### Changed

- A test run keeps Node's compiled code in the system's temporary directory, so its workers and the Node programs that tests start no longer compile Vitest and Effect again. Set `NODE_COMPILE_CACHE` to use another folder, or `NODE_DISABLE_COMPILE_CACHE=1` to turn it off.

## 0.18.2 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.18.1 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.18.0 - 2026-12-08

### Breaking

- `main(args, cwd)` from `@shivaedev/vitest-rerun/main.ts` is the one way to run Vitest with reruns, and every module other than `main.ts` and `flakyTests.ts` is internal. `@shivaedev/vitest-rerun/vitest-runner/service.ts` (`VitestRunner`, including `VitestRunner.layer`), `@shivaedev/vitest-rerun/vitest-runner/layer.ts` (`vitestRunnerLayer`), `@shivaedev/vitest-rerun/vitest-runner/open.ts` (`open`) and `@shivaedev/vitest-rerun/VitestRuntime.ts` (`VitestRuntime`) are gone. Migrate a host that ran attempts through them to `main(args, cwd)` with the same Vitest arguments after `--`.

## 0.17.4 - 2026-12-08

### Changed

- Update `@shivaedev/service` from 0.9.3 to 0.10.0.

## 0.17.3 - 2026-12-08

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

## 0.17.2 - 2026-12-07

### Changed

- Align published dependency requirements with the workspace.

## 0.17.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.17.0 - 2026-11-22

### Fixed

- A file filter with a line, such as `checkout.test.ts:12`, runs only the test on that line, as under `vitest run`. Before, the run failed with `IncludeTaskLocationDisabledError` unless the command also passed `--includeTaskLocation`.
- `--standalone` with a file filter runs that file, as under `vitest run`. Before, the run failed with Vitest's "standalone mode requires --watch".

### Breaking

- `--exclude` given to `vitest-rerun` now adds to the config's `exclude`, as under `vitest run`. Before, it replaced the config's list, so a test file the config excludes ran whenever the command passed `--exclude`. A run that relied on that replacement now runs fewer tests: put the full list in the config's `exclude`, or name the files to run as filters.
- `--clearCache`, `--listTags` and `--mergeReports` now exit with code 2 before any test runs and say to run `vitest` directly for them. Before, `vitest-rerun` ignored the mode and ran the tests. A script that used one of them runs it with `vitest` itself.
- `--typecheck.only` now turns type checking on and runs only the type tests, as under `vitest run`. Before, it ran the ordinary tests and checked no types, so a CI job that passed it now stops running its ordinary tests without a code change. A job that needs the ordinary tests drops the flag, and a job that needs both passes `--typecheck` instead.

## 0.16.0 - 2026-11-22

### Breaking

- A Vitest config and its global setup run through `vitest-rerun` now see `TEST=true` and `VITEST=true`, as under `vitest run`, which sets both before it loads the config. Before, both were unset there, so a config that branches on `process.env.VITEST`, such as one that turns a dev-only plugin off under Vitest, took its non-Vitest branch in CI and now takes the same branch as a local `vitest run`. A value the caller sets is kept. A config that relied on the old branch under `vitest-rerun` checks for its own variable instead, or its caller sets `VITEST` to the value it needs.

## 0.15.0 - 2026-11-22

### Fixed

- A run under `quality ci --coverage` keeps `vitest-rerun`'s own reports and merges coverage. Before, the reporters that command adds replaced them, so the coverage merge failed to read `tests.json` and the run exited 1 with every test passing.

### Breaking

- `--reporter` arguments are ignored, and only `vitest-rerun`'s own reports are written. A caller that passed `--reporter=json --outputFile=<file>` or `--reporter=junit` to get a report reads `tests.json` or `tests.junit.xml` in the output directory instead, and sets that directory with `--output-dir`. These reports describe the whole run; a reporter named on the command line described only the last attempt.

## 0.14.0 - 2026-11-21

### Breaking

- Tests run through `vitest-rerun` with `NODE_ENV` unset now see `NODE_ENV=test`, as under `vitest run`. Before, `createVitest` left it unset and Vite set it to `development`, so a CI run through `vitest-rerun` tested development behaviour that a local `vitest run` did not, such as a host's development trace store. A value the caller sets is kept. A test that needs development behaviour sets `NODE_ENV=development` itself, for example in the Vitest project's `test.env` or in the environment its kit gives the process under test.

## 0.13.0 - 2026-11-21

### Breaking

- import from `@shivaedev/vitest-rerun/mergeSnapshotSummary.ts` instead of `@shivaedev/vitest-rerun/adapters/mergeSnapshotSummary.ts`, which moved out of `adapters/`.
- import from `@shivaedev/vitest-rerun/tasks.ts` instead of `@shivaedev/vitest-rerun/adapters/tasks.ts`, which moved out of `adapters/`.
- `@shivaedev/vitest-rerun/adapters/vitestRuntime.ts` is removed; `vitestRunnerLayer` from `@shivaedev/vitest-rerun/vitest-runner/layer.ts` provides the runtime it held.

## 0.12.2 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.12.1 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.12.0 - 2026-11-10

### Breaking

- `rerun` in `@shivaedev/vitest-rerun/rerun.ts` now requires `Path.Path`; provide it with `NodeServices.layer`.

## 0.11.3 - 2026-11-08

### Changed

- Update `@shivaedev/service` from 0.8.2 to 0.9.0.

## 0.11.2 - 2026-11-07

### Changed

- Update `@shivaedev/service` from 0.8.1 to 0.8.2.

## 0.11.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.11.0 - 2026-11-06

### Breaking

- Import `DEFAULT_OUTPUT_DIR` and `DEFAULT_RERUNS` from `@shivaedev/vitest-rerun/defaults.ts` instead of `@shivaedev/vitest-rerun/options.ts`.

## 0.10.0 - 2026-11-05

### Breaking

- Import `VitestRunner` from `/vitest-runner/service.ts` instead of `/adapters/VitestRunner.ts`, and provide `vitestRunnerLayer` from `/vitest-runner/layer.ts` instead of `VitestRunner.layer` to use the package’s Vitest runtime. Hosts using the service-only `VitestRunner.layer` must now provide `VitestRuntime` from `/VitestRuntime.ts`. Import `Selection` and `AttemptRunner` from `/VitestRuntime.ts` instead of `/adapters/VitestRunner.ts`, and `RunOptions` from `/VitestRuntime.ts` instead of `/adapters/open.ts`.

## 0.9.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.8.0 - 2026-11-05

### Breaking

- Remove `internal/` from module imports.

## 0.7.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.7.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.6.0 - 2026-11-04

### Added

- Expose the existing Vitest runner `open` operation and its `RunOptions` type from `/adapters/open.ts`.

## 0.5.1 - 2026-11-04

### Changed

- Update `@shivaedev/service` from 0.6.1 to 0.6.2.

## 0.5.0 - 2026-11-03

### Added

- Record every attempt's duration in milliseconds in each `flaky-tests.json` entry, including the final passing attempt.

### Fixed

- Honor `--passWithNoTests` when a run finds no test files, so generated apps support the config smoke check before builds.
- Reject incomplete `--reruns` and `--output-dir` options with exit code 2 and a diagnostic naming the option before Vitest starts.

## 0.4.0 - 2026-11-02

### Fixed

- Invalid Vitest command-line arguments fail attempts with `VitestRerunError` and a diagnostic naming the argument.

### Breaking

- `runAttempt` requires `VitestRunner`; provide `VitestRunner.layer` from `/adapters/VitestRunner.ts` alongside the existing Node services. Move imports of `Files` and `Task` from `/internal/snapshot.ts` to `/adapters/tasks.ts`, `junitClassname` from `/internal/junit.ts` to `/internal/junitClassname.ts`, and `RerunJunitReporter` from `/internal/junit.ts` to `/adapters/RerunJunitReporter.ts`. Reporter, coverage and snapshot-summary adapters now live under `/adapters/` instead of `/internal/adapters/`.

## 0.3.0 - 2026-11-02

### Fixed

- Refuse per-test and per-suite Vitest retries after each attempt, naming every affected file and test. Use `--reruns` for global fresh-process retries whose recoveries are recorded in `flaky-tests.json`.
- Rerun a file in full when its `beforeAll` or `afterAll` fails, including nested suite hooks. Keep unresolved hook diagnostics and new failures in the merged results.
- Judge coverage thresholds against merged coverage, preserve rerun unhandled errors in JUnit and snapshot totals and coverage in JSON, and remove attempt snapshots when a run is interrupted.
- Refuse reruns that change a test name, suite name or task kind at the same Vitest ID, preserving the earlier final reports instead of reporting a false recovery.

### Breaking

- Code constructing `Snapshot` values for the exported internal merge API must supply `summary` with Vitest's snapshot summary. The runner creates this field automatically.

## 0.2.1 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.2.0 - 2026-10-30

### Added

- Export every engine module through the package's existing `.ts` wildcard, including modules under `internal/` in `test` and `vitest-rerun` and `server/internal/` in `test-story` and `test-sql`, so downstream kits can reuse them directly. Importing the rerun worker leaves test execution to its direct launch.

### Fixed

- Decode snapshots and timed JSON reports before using them, reporting malformed files as typed errors that name the file. Read and write timed reports through Effect FileSystem.
- A rerun that collects a test the attempt before it did not have, or no longer collects one it had, now fails the run with a `vitest-rerun:` message instead of crashing the attempt with an unhandled rejection. The final reports keep the results of the attempt before it.
- A run no longer leaves its internal `tests.attempt-<n>.bin` snapshots in the output directory.

## 0.1.3 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.1.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.1.1 - 2026-10-24

### Changed

- Align published dependency and peer pins and the generated starter with React and React DOM 19.3.1, TanStack Router 1.170.45, Better Auth 1.7.10, happy-dom 21.0.3 and Vitest 5.0.5. The starter also uses pg-boss dashboard 1.12.1.

## 0.1.0 - 2026-10-18

### Added

- Add the `vitest-rerun` command, which runs Vitest with retries off and reruns only the failed tests in a fresh process, up to `--reruns` times (default 1), while the final JSON, JUnit and coverage reports describe the whole run.
- Write `flaky-tests.json` whenever a test fails and then passes, with each test's JUnit `classname` and `name`, its file, its attempt count and the messages of its failed attempts; read it with the `FlakyTests` schema from `flakyTests.ts`.
- Name the Vitest project in the JUnit `classname`, so a file that runs in two projects keeps a distinct identity in each.
