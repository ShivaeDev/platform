---
"@shivaedev/command": minor
"@shivaedev/create-app": patch
"@shivaedev/local-postgres": patch
"@shivaedev/platform": minor
"@shivaedev/quality": minor
"@shivaedev/releases": minor
---

### Added

- `@shivaedev/command`: a new package that runs child processes from Effect. `runCommand(command, args, { cwd, env, extendEnv, input })` from `@shivaedev/command/runCommand.ts` returns `{ exitCode, stderr, stdout }`, and `commandOutput` returns stdout or fails with `CommandFailed`, which carries the command, exit code and the last 2000 characters of stderr and leaves the arguments out. `missingExecutable(error)` recognises a command that is not installed, and interrupting the caller stops the child.
- `@shivaedev/platform`: depends on `@shivaedev/command`.

### Changed

- `@shivaedev/create-app`: runs git, npm, tar and pnpm through `@shivaedev/command`. A failed command now reports `create-app: git exited with code <n>: <stderr>` instead of `create-app: git <subcommand> failed: <stderr>`.
- `@shivaedev/local-postgres`: runs docker, psql and the PostgreSQL binaries through `@shivaedev/command`. `PostgresCommandError.message` holds at most the last 2000 characters of the command's stderr.
- `@shivaedev/releases`: git spans are named `Command.runCommand` instead of `Releases.runCommand`.

### Breaking

- `@shivaedev/releases`: `@shivaedev/releases/runCommand.ts` is gone. Import `runCommand` from `@shivaedev/command/runCommand.ts` and pass the directory as `{ cwd }` after the arguments: `runCommand("git", args, { cwd: root })`.
- `@shivaedev/quality`: `run` from `@shivaedev/quality/git/command.ts` returns `CommandResult` from `@shivaedev/command/runCommand.ts`, and `GitResult` is gone. Read `result.exitCode` where you read `result.code`.
