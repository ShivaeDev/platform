# Changelog

## 0.23.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.23.0 - 2026-12-23

### Added

- A single test under `it.effect` or `it.live` can choose its clock with the option `{ clock: … }`, as a test from `makeEffectIt` can.

### Breaking

- `makeEffectIt` no longer takes `makeHarness`, and a test's body receives only Vitest's context. Yield the services of the Layer in the body, or call a function that yields them. The tester it returns has no `each` any more; use `it.effect.each`. The types `EffectTestBody`, `MakeEffectItResult` and `EffectItTest` are gone, and `EffectTest`, `EffectTester` and `MakeEffectItOptions` lost their harness parameter.

## 0.22.1 - 2026-12-23

### Fixed

- A test that fails and then runs out of time while it cleans up now reports its own failure next to the timeout. Before, only the timeout was reported.

## 0.22.0 - 2026-12-22

### Fixed

- The package declares `vitest`, which its runner modules import, as an optional peer.

### Breaking

- The type `VitestTest` is gone from `@shivaedev/test/adapters/runVitest.ts`. Write `VitestRunResult["tests"][number]`.
- `runVitest` no longer takes `tests`. Give the stories that should run on their own a fixture file and name it in `include`.

## 0.21.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.21.0 - 2026-12-08

### Breaking

- `eventually` and `EventuallyOptions` are removed, with the `@shivaedev/test/eventually.ts` module. Stories and kits wait on the engine's own signal, such as a `Deferred` the engine completes, `story.runUntil` or the screen driver's `settle()`. For PostgreSQL catalog state that sends no signal, use `observeUntil(read, settled, waitingFor)` from `@shivaedev/test-sql/server/observeUntil.ts`: return the value from `read`, give the ready condition as `settled`, and handle its typed `NeverSettled` failure in place of the last failure of the retried effect.

## 0.20.0 - 2026-12-08

### Breaking

- `eventually` no longer takes `wait`. It pauses for `interval` on the active clock. Drop the option.

## 0.19.0 - 2026-12-08

### Added

- `RunRequirement` (`{ configured, requirement }`) in `@shivaedev/test/types.ts`. A test declared through `it.effect.runIf`, `it.live.runIf` or a fixture's `effectApp.runIf` with an unmet requirement is skipped and writes `<test name> skipped: <requirement>` to stderr.

### Breaking

- `it.effect.runIf`, `it.live.runIf` and a fixture's `effectApp.runIf` take only a `RunRequirement` that names what is missing; the boolean and `unknown` condition forms are gone. Replace `runIf(condition)` with `runIf({ configured: condition, requirement: "<what to set or do to run it>" })`, or pass a `postgresTestUrl(name)` result from `@shivaedev/test-sql`, which is already a requirement.
- `skipIf` is gone from `it.effect`, `it.live` and a fixture's `effectApp`, so an environment skip always names what is missing. Replace `skipIf(condition)` with `runIf({ configured: !condition, requirement: "<what is missing>" })`.

## 0.18.1 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.18.0 - 2026-11-21

### Breaking

- import from `@shivaedev/test/it.ts` instead of `@shivaedev/test/adapters/it.ts`, which moved out of `adapters/`.

## 0.17.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.17.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.17.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.17.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together.

## 0.16.0 - 2026-11-05

### Fixed

- Documentation directs stories to controlled time and engine signals.

### Breaking

- Remove `internal/` from module imports.

## 0.15.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.15.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.14.0 - 2026-11-03

### Changed

- Ordinary and table tests use the same Vitest context path and share generator and Effect body normalization.

### Fixed

- Apply custom answer formatters to defects as well as typed failures, preserving error details such as SQLSTATE when describing failed cleanup.

### Breaking

- Move the answer-formatting helpers from `@shivaedev/test/answers.ts` to `@shivaedev/test-story/server/answers.ts`. Consumers must depend on `@shivaedev/test-story` and change their imports to the new module; the old module is removed.
- Import `makeEffectIt` from `@shivaedev/test/adapters/makeEffectIt.ts` and `it` from `@shivaedev/test/adapters/it.ts`. Their former module paths are removed. The internal `runEffectTest` bridge also moves from `internal/` to `adapters/`; `buildTestLayer` is now private to the fixture adapter. Replace external calls to it with native `Layer.buildWithScope`.
- Import `AnyTestLayer` from `@shivaedev/test/types.ts`; its former `anyTestLayer.ts` module is removed.

## 0.13.0 - 2026-11-02

### Added

- Share nested Vitest runs through `adapters/runVitest.ts`, including test outcomes, metadata, module errors and unhandled errors, with runner cleanup after collection.

## 0.12.1 - 2026-11-02

### Changed

- Story kits and the Effect test adapter import native Effect submodules instead of whole barrels. Cookie windows, member windows, React mounting and OTLP decoding load when used; browser RPC imports use dedicated modules.
- App test workers reuse Node's on-disk compilation cache while keeping Vitest's file isolation.

### Fixed

- Interrupt pending file Layer acquisition when its test times out and run registered finalizers before file completion without unhandled rejections. Fixture tests, `it.effect` and `it.live` share a five-second cleanup limit and `TestScopeCloseTimeout` error.

## 0.12.0 - 2026-10-30

### Added

- A scoped PostgreSQL disconnect proxy supports disconnecting, refusing and stalling traffic, holding disconnect acknowledgements, observing open clients and dropping LISTEN notifications. Test kits can share the environment reader and empty PostgreSQL template.
- Shared story answer readouts translate Effect failures into words for package test kits.

## 0.11.0 - 2026-10-30

### Added

- Export every engine module through the package's existing `.ts` wildcard, including modules under `internal/` in `test` and `vitest-rerun` and `server/internal/` in `test-story` and `test-sql`, so downstream kits can reuse them directly. Importing the rerun worker leaves test execution to its direct launch.

### Fixed

- Limit per-test scope cleanup after a test timeout to five seconds. A stuck finalizer now fails the test with its scope name and lets the runner continue. Remove duplicate failure logging into the captured test console; Vitest reports the failure.

## 0.10.1 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.10.0 - 2026-10-27

### Breaking

- Rename `@shivaedev/effect-test` to `@shivaedev/test`. Change dependency declarations and imports from `@shivaedev/effect-test/...` to `@shivaedev/test/...`; module paths inside the package are unchanged.

## 0.9.0 - 2026-10-25

### Added

- `@shivaedev/effect-test` readiness retries accept `timeout` and `wait` options. A timeout preserves the final typed failure; a custom wait lets adapters settle observable work through the same retry engine.

### Breaking

- `@shivaedev/effect-react/client/testing.ts` now returns an Effect from `eventually(assert)`. Replace `yield* Effect.promise(() => eventually(assert))` with `yield* eventually(assert)` in stories and Effect tests, or replace `await eventually(assert)` with `await Effect.runPromise(eventually(assert))` in async tests. Assertions wait inside React `act` in live time, including under TestClock. Timeout errors include elapsed milliseconds and the last assertion message, with the assertion error as their `cause`.

## 0.8.1 - 2026-10-25

### Fixed

- Close shared test service Layers before their test file completes so database cleanup finishes before Vitest starts terminating the fork.

## 0.8.0 - 2026-10-25

### Breaking

- Move `@shivaedev/effect-test/vitest.ts` to `@shivaedev/effect-test/makeEffectIt.ts`. Change imports to `@shivaedev/effect-test/makeEffectIt.ts`; the exported `makeEffectIt` function is unchanged.

## 0.7.2 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.7.1 - 2026-10-18

### Fixed

- Wait for an interrupted test's Scope to close after its Vitest timeout, so application workers and database pools finish teardown before the next test starts. Keep the timeout as the test failure without leaking the interrupted program's rejection as an uncaught error.

## 0.7.0 - 2026-10-18

### Added

- Pass a UTC `DateTime` to the existing `clock` option to pin a story or Effect fixture before its per-test setup runs. The exported `EffectClock` type now accepts `DateTime.Utc` alongside `"test"` and `"live"`. Hosts, workers and screens acquired with the story's Effect Context share native `Clock` / `TestClock`, including explicit `TestClock.adjust` advances; application code using `Clock` or `DateTime.now` needs no changes.

## 0.6.0 - 2026-10-18

### Breaking

- Modules are named in camelCase: `any-test-layer.ts` becomes `anyTestLayer.ts`.

## 0.5.0 - 2026-10-16

### Added

- `withLive(effect)` from `@shivaedev/effect-test/withLive.ts` runs sleeps and readiness polls in live time under either TestClock or the live clock, without advancing the surrounding TestClock.

## 0.4.0 - 2026-10-13

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/vitest` 4.0.4 alongside it, which requires Vitest 5.

## 0.3.2 - 2026-10-12

### Added

- `makeEffectIt` fixture testers accept Effect-returning bodies as well as generators, including table cases and tester variants. Both forms retain harness, service, clock and per-test Scope behavior.
- Export `EffectTestBody<THarness, TProvided, A>` from `types.ts` to describe both fixture body forms.
- `makeEffectIt` harnesses, wrappers, generator bodies and table bodies can use the per-test `Scope` already supplied by the runner. The worker Context and inferred Layer services stay unchanged; unrelated services still require a matching Layer.

### Changed

- Name descriptive generic type parameters with a `T` prefix, preserving test runner types and behavior.
- Verify conditional skipping in an isolated Vitest fixture, with passing suite assertions for registration and body non-execution instead of a skipped suite test.
- Explain the runner's purpose, service and test lifetimes, clock choices and typed readiness polling in the README, agent north star and package docs; publish `docs/` with the README.
- Build package JavaScript, declarations and source maps with TypeScript 7.

## 0.3.1 - 2026-10-06

### Fixed

- `makeEffectIt` takes a Layer that provides nothing, such as `Layer.empty`, so a suite whose tests need no services passes no placeholder service. A test body that yields a service such a Layer does not provide still does not type-check.
- `@shivaedev/effect-test/any-test-layer.ts` exports `buildTestLayer(layer, scope)`, which builds any test Layer, `Layer.empty` included, into the services it provides.

## 0.3.0 - 2026-10-05

### Added

- `@shivaedev/effect-test/it.ts` exports `it`: the `it` of `@effect/vitest`, whose `effect` and `live` testers also take a generator function and run it with `Effect.gen`, so a test reads `it.effect("loads the item", function* () { … })`. They take a function that returns an Effect as well, as `@effect/vitest`'s testers do, so a file switches its import without rewriting other tests. Each tester supports `each`, `fails`, `only`, `runIf`, `skip` and `skipIf`, runs the body in a Scope, and types the yielded values, failures and requirements: a body that needs a service the test does not provide does not type-check. `effect` installs the test services, such as TestClock; `live` uses the live ones. The types are `EffectIt`, `EffectItTest` and `EffectItTester` in `@shivaedev/effect-test/types.ts`.

## 0.2.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/effect-test`: `@shivaedev/effect-test/eventually.ts` (`EventuallyOptions`, `eventually`), `@shivaedev/effect-test/types.ts` (`EffectClock`, `EffectTest`, `EffectTester`, `EffectTestOptions`, `MakeEffectItOptions`, `MakeEffectItResult`), `@shivaedev/effect-test/vitest.ts` (`makeEffectIt`)

## 0.1.3 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Consolidate duplicate test cases around observable package behavior.

- Validate packed consumers and executable bins through the shared workspace gate.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.1.2 - 2026-09-26

### Fixed

- Make `eventually` retry only typed failures under TestClock, matching the live
  clock. Defects and interruption propagate without retrying.

### Changed

- Document the live worker-Layer clock and the scope of per-test clock overrides.

## 0.1.1 - 2026-09-04

### Changed

- Require Effect 4.0.0-rc.112, so applications tracking the current release
  candidate install without unmet peer warnings.

## 0.1.0 - 2026-08-30

### Added

- Add `makeEffectIt` for generator Effect tests on a worker-scoped Layer, with
  TestClock by default, an optional `around` hook, and a Clock-aware
  `eventually` helper.
