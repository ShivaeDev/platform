# Changelog

## 0.14.3 - 2027-01-01

### Changed

- Publish internal changes that other packages of this release build on.

## 0.14.2 - 2026-12-31

### Changed

- Publish internal changes that other packages of this release build on.

## 0.14.1 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.14.0 - 2026-12-25

### Fixed

- A run that was killed while it took over a dead lock no longer makes every later run wait forever without a word. The next run removes the `<lock>.reclaim` folder that it left behind.

### Breaking

- `withHeavyLock` needs `command`, the text that waiting commands show. Without it they showed the arguments of the running process, whatever stood in them. Write `withHeavyLock(effect, { command: "pnpm build" })`.

## 0.13.3 - 2026-12-22

### Changed

- When a draft file cannot be removed after the lock was taken, acquisition still fails, and the lock is freed when the process ends instead of at once.

## 0.13.2 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.13.1 - 2026-12-08

### Changed

- Update `@shivaedev/command` from 0.3.0 to 0.4.0.

## 0.13.0 - 2026-12-08

### Breaking

- `acquireHeavyLock` and the `@shivaedev/heavy-lock/acquire.ts` module are gone; `withHeavyLock` is the one way to hold the lock from Effect. Migrate `Effect.scoped(Effect.flatMap(acquireHeavyLock(options), (held) => work(held.env)))` to `withHeavyLock(Effect.flatMap(HeldLock, (held) => work(held.env)), options)`.
- `HeavyLockOptions` and `HeavyLockServices` move from `@shivaedev/heavy-lock/acquire.ts` to `@shivaedev/heavy-lock/withHeavyLock.ts`. Migrate by importing them from `withHeavyLock.ts`.

## 0.12.0 - 2026-12-08

### Breaking

- `heavyLockLayer` is gone. Migrate by wrapping the work in `withHeavyLock(effect, { command })`, or by calling `acquireHeavyLock` inside the Scope that should own the hold.
- `HeavyLockOptions` keeps only `command`; `lockPath`, `pollInterval` and `hungAfter` are gone. Migrate by setting `HEAVY_PROCESS_LOCK` (through the environment or a `ConfigProvider`) instead of `lockPath`. A waiter polls every second and warns after a fifteen-minute hold.

## 0.11.8 - 2026-12-08

### Changed

- starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.

## 0.11.7 - 2026-12-06

### Changed

- Align published dependency requirements with the workspace.

## 0.11.6 - 2026-11-22

### Changed

- When `ps` runs but prints no start time, such as BusyBox `ps` in Alpine images, `heavy-lock` and `withHeavyLock` fail with "Could not read this process's start time because this ps does not support `ps -o lstart= -p <pid>`, as BusyBox ps in Alpine images does not; install procps, or set CI to run the command without the lock." instead of "Could not read this process's start time from ps.". The command still does not run.

## 0.11.5 - 2026-11-21

### Changed

- When `ps` is not on the `PATH`, `heavy-lock` and `withHeavyLock` run the command without the lock instead of failing with "Could not run ps to read this process's start time.", and print `heavy-process lock: ps is not on the PATH, so this command runs without the lock.` to stderr. As under CI, `HeldLock.env` carries no owner ID and another holder's lock is left alone. A `ps` that runs but prints no start time still fails acquisition. Builds in slim container images without `ps` no longer need `CI` set to run.

## 0.11.4 - 2026-11-20

### Fixed

- a waiter prints that the holder has held the lock since an unknown time when the holder's recorded start lies past the last date a `DateTime` holds, instead of failing.

## 0.11.3 - 2026-11-20

### Changed

- Require Effect 4.1.4 and its matching platform packages.

## 0.11.2 - 2026-11-11

### Changed

- Align published dependency requirements with the workspace.

## 0.11.1 - 2026-11-07

### Changed

- Require Effect 4.1.1 and its matching platform packages.

## 0.11.0 - 2026-11-05

### Breaking

- Require Effect 4.1.0 and its matching companion packages. Move `effect`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect/sql-pg`, `@effect/sql-sqlite-node`, `@effect/atom-react` and `@effect/vitest` to exactly 4.1.0 together. `HeavyLockServices` requires `SecureRandom` from `effect/crypto` instead of `Crypto`; provide `NodeCrypto.layerSecureRandom` beside `NodeServices.layer`.

## 0.10.1 - 2026-11-04

### Changed

- Require Effect 4.0.7 and its matching companion packages. Install the 4.0.7 Effect stack together.

## 0.10.0 - 2026-11-04

### Breaking

- TypeScript source exports now use `@shivaedev/source` instead of `source`. Replace `source` with `@shivaedev/source` in Node `--conditions`, TypeScript `customConditions`, and Vite/Vitest `resolve.conditions`. Bare `source` selects built JavaScript; no compatibility alias is provided.

## 0.9.0 - 2026-11-04

### Added

- Waiting output names the holder's Git branch when available and warns that the holder may be hung after fifteen minutes of holding the lock. Set the Effect API's `hungAfter` duration option to change that threshold. The warning leaves the live holder's lock in place, and holders without branch metadata remain compatible.

## 0.8.0 - 2026-11-02

### Changed

- Generate lock IDs through Effect's Crypto service and read process metadata and signals through runtime adapters.

### Fixed

- Pass the selected lock path in the held environment so child processes join the same lock when an explicit `lockPath` overrides their environment.
- Remove draft lock files after partial writes, acquisition failures and interruption.
- Report draft and reclamation-gate cleanup failures as acquisition failures, rolling back any newly acquired hold. Scoped release failures surface as defects containing a `HeavyLockError` and preserve a work failure alongside the cleanup failure.

### Breaking

- Reclamation uses a shared `<lock>.reclaim` directory and checks ownership before removing a stale file, so competing reclaimers never displace a live holder. Stop participants and upgrade every implementation sharing a lock path to the documented gate protocol before restarting them; implementations that rename the lock during reclamation cannot safely participate.
- Acquisition now requires `Crypto.Crypto` alongside the filesystem, path and process-spawning services. Provide `NodeServices.layer`, or add `NodeCrypto.layer` to a custom platform layer.
- Import signal helpers from `@shivaedev/heavy-lock/adapters/signals.ts` instead of `@shivaedev/heavy-lock/cli/signals.ts`.

## 0.7.1 - 2026-11-01

### Fixed

- Report production imports of the `@effect/platform-node` barrel with module subpaths that avoid loading optional integrations such as redis.
- Recognize native Effect `catchTags` record keys regardless of the handler body while retaining diagnostics for actual nested component and hook factories.
- Keep a constant's matching filename valid when the constant becomes private.
- Name each conflicting fix and format pass's file and line/column range when `quality fix` cannot settle.
- Use Node platform module subpaths in package runtimes and commands instead of loading the barrel.

## 0.7.0 - 2026-10-31

### Added

- Report swallowed failures with `effect/failure-honesty`: forked forever loops piped through `orDie`, conditional retries without `times` or `schedule`, blanket catches returning success, and FileSystem calls wrapped in `option` or `orElseSucceed`. Findings explain typed recovery alternatives. The rule refuses config exceptions; record reviewed existing debt through first adoption.

### Breaking

- Heavy-lock only treats `NotFound` as an absent holder. Acquisition reports other read failures as `HeavyLockError`, preserving the filesystem cause. Consumers of `lockFile.ts`'s `readHolder` must now handle `PlatformError` in the Effect error channel; callers of `acquireHeavyLock` keep handling `HeavyLockError` and should repair an unreadable lock path instead of waiting for acquisition.

## 0.6.1 - 2026-10-30

### Fixed

- Accept an extra leading `--` so both `pnpm heavy <command>` and `pnpm heavy -- <command>` run under the lock. Show usage when no command follows the separator.

## 0.6.0 - 2026-10-30

### Added

- The command line provides Effect CLI help, version output and flag validation through the Node Effect runtime, while preserving wrapped commands' exit codes and signal handling.

### Breaking

- Invalid CLI arguments exit with code `1` instead of `2`; update scripts that distinguish usage errors. Usage goes to stdout and error details go to stderr. Continue using `heavy-lock -- <command> [args...]` to pass child flags unchanged; commands without flags can now omit `--`.
- The exposed `cli/args.ts` parser module is removed. Consumers of `parseCommandLine` or `USAGE` should use `effect/cli` to parse and render usage. Import `CommandLine` from `cli/runCommand.ts`; `cli/program.ts` now accepts that parsed command tuple without the `--` separator.

## 0.5.2 - 2026-10-30

### Changed

- Require Effect 4.0.6 and align the Effect companion package peers and generated starter catalog to the same exact release. Install the 4.0.6 Effect stack together.

### Fixed

- Register hosted RPC cache-control handling through Effect 4.0.6's request-scoped pre-response API so responses keep `private, no-store`.
- Accept native RPC's `application/x-ndjson` media type while preserving `application/ndjson` callers at the transport guard.
- Keep subscriptions open after their HTTP request body completes; closing the socket still cancels them.

## 0.5.1 - 2026-10-24

### Changed

- Require Effect and its companion packages at exactly 4.0.5. Generated applications use the same versions.

## 0.5.0 - 2026-10-18

### Breaking

- Modules are named in camelCase or after their export: `with-heavy-lock.ts` becomes `withHeavyLock.ts`, `held-lock.ts` becomes `HeldLock.ts`, `lock-file.ts` becomes `lockFile.ts`, `process-start.ts` becomes `processStart.ts`, and `cli/run-command.ts` becomes `cli/runCommand.ts`.

## 0.4.0 - 2026-10-13

### Changed

- Explain shared command coordination, ownership and scoped usage in the README and agent guide; add the north star, roadmap and shared protocol reference, and publish `docs/` with the README.
- Build package JavaScript, declarations and source maps with TypeScript 7.

### Breaking

- Requires stable Effect 4.0.4 in place of 4.0.0-rc.112. Effect 4.0.4 moves the former `effect/unstable/*` modules to `effect/*` and renames constructors such as `Config.string` to `Config.String`. Install `@effect/platform-node` and `@effect/platform-node-shared` 4.0.4 alongside it.

## 0.3.1 - 2026-10-05

### Changed

- The README names the protocol fixture at its new place, `src/test-support/fixtures/reference-holder.lock`. Tests sit beside the code they cover in `src`, and neither they nor their support files are built or packed.

## 0.3.0 - 2026-10-04

### Changed

- Breaking: no root entry and no module that re-exports another. `exports` maps one `"./*.ts"` pattern to every module (`src` under the `source` condition, `dist` otherwise), so you import the module that defines a name, and a bundler sees only the modules you use. Where each name now lives:
  - `@shivaedev/heavy-lock`: `@shivaedev/heavy-lock/acquire.ts` (`acquireHeavyLock`, `HeavyLockOptions`, `HeavyLockServices`), `@shivaedev/heavy-lock/error.ts` (`HeavyLockError`), `@shivaedev/heavy-lock/held-lock.ts` (`HeldLock`, `HeldLockShape`), `@shivaedev/heavy-lock/holder.ts` (`HOLDER_ID_ENV`, `Holder`), `@shivaedev/heavy-lock/with-heavy-lock.ts` (`heavyLockLayer`, `withHeavyLock`)

## 0.2.1 - 2026-10-04

### Changed

- Imports that leave their folder go through `#` aliases declared in the `imports` field of `package.json`: `#*.ts` resolves to `src` under the `source` condition and to `dist` otherwise, and `#test/*` names a test file. The published modules and declarations name the package's own files through these aliases.

- Validate packed consumers and executable bins through the shared workspace gate.

- Trim test support comments, so the package passes the comment rules of `@shivaedev/quality`.

- Build with the `@shivaedev/quality` tsconfig presets, which target ESNext and allow only erasable TypeScript syntax.

- Type-check with TypeScript 7 only. TypeScript 6 still builds the package.

- Lint and format with the `@shivaedev/quality` Biome preset through `quality lint` at the repository root, which replaces the package's `check` script.

- Run tests through the `@shivaedev/quality` Vitest projects, which take a test's environment from its file name. Type tests are named `*.typecheck.test.ts`.

- Keep `package.json` in sort-package-json key order, checked by `quality lint`.

## 0.2.0 - 2026-09-28

### Changed

- Add `@effect/platform-node-shared` as a peer dependency pinned to the same
  exact version as the `effect` and `@effect/platform-node` peers, so an
  install holds one copy of Effect. An application that uses `withHeavyLock` and
  already depends on the Effect stack adds `@effect/platform-node-shared` at
  that version; pnpm, npm and Bun install it otherwise.

### Fixed

- Pin `@effect/platform-node-shared` to the `effect` version, so the
  `heavy-lock` command starts after a fresh install. Before,
  `@effect/platform-node` resolved a newer `@effect/platform-node-shared`
  prerelease than its `effect`, and the command crashed on start importing
  modules that `effect` lacks.

## 0.1.0 - 2026-09-26

### Added

- Add the `heavy-lock -- <command> [args...]` command line: it runs the command
  under one lock shared by every repository on the machine, with inherited
  stdio. A waiting run names the holder when it starts waiting, when the holder
  changes and every minute. It exits with the command's exit code, 128 plus the
  signal number when the command dies of a signal, 127 when the command cannot
  start, 2 on a usage error and 1 when the lock cannot be taken.
- Forward SIGINT, SIGTERM and SIGHUP to the command's process group while it
  runs. A signal while waiting abandons the wait and leaves the holder's lock
  alone.
- Add `withHeavyLock`, `acquireHeavyLock` and `heavyLockLayer` to hold the lock
  around an Effect, for a Scope or for a Layer's lifetime, and the `HeldLock`
  service with the environment a child process needs to join the hold. A hold
  taken inside another joins it.
- Implement the heavy-process lock protocol: the holder file, its key order and
  C-locale process start time, atomic hard-link acquisition, reclaiming dead,
  reused-pid and unreadable holders, release by the holder only, re-entrancy
  through `HEAVY_PROCESS_LOCK_ID`, and the `CI` bypass.
