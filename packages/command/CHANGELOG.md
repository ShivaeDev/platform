# Changelog

## 0.1.0 - 2026-12-07

### Added

- a new package that runs child processes from Effect. `runCommand(command, args, { cwd, env, extendEnv, input })` from `@shivaedev/command/runCommand.ts` returns `{ exitCode, stderr, stdout }`, and `commandOutput` returns stdout or fails with `CommandFailed`, which carries the command, exit code and the last 2000 characters of stderr and leaves the arguments out. `missingExecutable(error)` recognises a command that is not installed, and interrupting the caller stops the child.
