# Changelog

## 0.2.0 - 2026-12-08

### Added

- `startCommand(command, args, options)` starts a child in the caller's scope and returns a `RunningCommand` whose `result` answers `{ exitCode, stderr, stdout }` and whose `kill(signal)` signals the child, so a caller can work or forward signals while it runs. `inherit: true` lets the child write straight to the caller's stdout and stderr, and `interactive: true` lets it read the caller's stdin.

## 0.1.0 - 2026-12-07

### Added

- a new package that runs child processes from Effect. `runCommand(command, args, { cwd, env, extendEnv, input })` from `@shivaedev/command/runCommand.ts` returns `{ exitCode, stderr, stdout }`, and `commandOutput` returns stdout or fails with `CommandFailed`, which carries the command, exit code and the last 2000 characters of stderr and leaves the arguments out. `missingExecutable(error)` recognises a command that is not installed, and interrupting the caller stops the child.
