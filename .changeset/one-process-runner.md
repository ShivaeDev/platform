---
"@shivaedev/browser-check": patch
"@shivaedev/command": minor
"@shivaedev/create-app": patch
"@shivaedev/github": patch
"@shivaedev/heavy-lock": patch
"@shivaedev/quality": minor
"@shivaedev/server": patch
"@shivaedev/vitest-rerun": patch
---

### Added

- `@shivaedev/command`: `startCommand(command, args, options)` starts a child in the caller's scope and returns a `RunningCommand` whose `result` answers `{ exitCode, stderr, stdout }` and whose `kill(signal)` signals the child, so a caller can work or forward signals while it runs. `inherit: true` lets the child write straight to the caller's stdout and stderr, and `interactive: true` lets it read the caller's stdin.
- `@shivaedev/quality`: `effect/process-starts` reports a value import of `node:child_process` and of `ChildProcess` from `effect/process` outside tests and `test-support/`, adapters included. Run commands through `@shivaedev/command`; a long-lived child, such as a server or a supervised worker, takes a config exception with its reason.

### Changed

- `@shivaedev/browser-check`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/create-app`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/github`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/heavy-lock`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/quality`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/server`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/vitest-rerun`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/quality`: a failed `generate` script reports its stdout followed by its stderr instead of the two interleaved.
