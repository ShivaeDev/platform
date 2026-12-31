# Changelog

## 0.4.2 - 2026-12-31

### Changed

- Align published dependency requirements with the workspace.

## 0.4.1 - 2026-12-22

### Changed

- Align published dependency requirements with the workspace.

## 0.4.0 - 2026-12-08

### Added

- `RunningCommand.isRunning` answers at once whether a started child is still running, from the same `effect/process` handle that `exitCode` waits on. An app that kept its own `Deferred` of the exit or polled a forked `exitCode` fiber to check on a child reads `isRunning` instead.

## 0.3.0 - 2026-12-08

### Added

- `RunningCommand` hands out `stdout` and `stderr` as streams of lines, `exitCode`, `pid` and `signal(signal)`, which signals the child and returns at once. `result` collects `{ exitCode, stderr, stdout }` from the same streams.
- the `channel` option opens a two-way channel of lines on the child's file descriptor 3, which `RunningCommand.channel` reads. `input` also takes a stream of text, and `killSignal` and `forceKillAfter` choose how the child is stopped when its scope closes.

### Breaking

- `startCommand` no longer reads the child's output in the background. Output is read when a caller reads `stdout`, `stderr` or `result`. Migrate a caller that works while the child runs by reading `result` (or the streams) in a fiber it forks, as in `yield* Effect.forkScoped(running.result)`.

## 0.2.0 - 2026-12-08

### Added

- `startCommand(command, args, options)` starts a child in the caller's scope and returns a `RunningCommand` whose `result` answers `{ exitCode, stderr, stdout }` and whose `kill(signal)` signals the child, so a caller can work or forward signals while it runs. `inherit: true` lets the child write straight to the caller's stdout and stderr, and `interactive: true` lets it read the caller's stdin.

## 0.1.0 - 2026-12-07

### Added

- a new package that runs child processes from Effect. `runCommand(command, args, { cwd, env, extendEnv, input })` from `@shivaedev/command/runCommand.ts` returns `{ exitCode, stderr, stdout }`, and `commandOutput` returns stdout or fails with `CommandFailed`, which carries the command, exit code and the last 2000 characters of stderr and leaves the arguments out. `missingExecutable(error)` recognises a command that is not installed, and interrupting the caller stops the child.
