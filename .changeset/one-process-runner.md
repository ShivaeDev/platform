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

- `@shivaedev/command`: `startCommand(command, args, options)` starts a child in the caller's scope and returns a `RunningCommand`, so a caller can work, read output or forward signals while the child runs. It hands out `stdout` and `stderr` as streams of lines, `exitCode`, `pid`, `signal(signal)`, which signals the child and returns at once, `kill(signal)`, which stops the child and waits for its exit, and `result`, which collects `{ exitCode, stderr, stdout }` from the same streams. The `channel` option opens a two-way channel of lines on the child's file descriptor 3, which `RunningCommand.channel` reads. Output is read only when a caller reads it, so a child waits on a full pipe that nobody reads. `input` takes a string or a stream of text, `inherit: true` lets the child write straight to the caller's stdout and stderr, `interactive: true` lets it read the caller's stdin, and `killSignal` and `forceKillAfter` choose how the child is stopped when its scope closes.
- `@shivaedev/quality`: `effect/process-starts` reports a value import of `node:child_process` and of `ChildProcess` from `effect/process` outside tests and `test-support/`, adapters included. Run commands through `@shivaedev/command`, long-lived children such as servers and supervised workers included.

### Changed

- `@shivaedev/browser-check`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/create-app`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/github`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/heavy-lock`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/quality`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/server`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/vitest-rerun`: starts its child processes through `@shivaedev/command`. A child that is neither given input nor run interactively finds stdin closed instead of an open pipe nobody writes to.
- `@shivaedev/quality`: a failed `generate` script reports its stdout followed by its stderr instead of the two interleaved.
