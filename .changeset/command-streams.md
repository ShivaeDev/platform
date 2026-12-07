---
"@shivaedev/command": minor
"@shivaedev/agent-codex": minor
"@shivaedev/agent-opencode": patch
"@shivaedev/local-postgres": patch
"@shivaedev/supervisor": patch
---

### Added

- `@shivaedev/command`: a `RunningCommand` from `startCommand` hands out `stdout` and `stderr` as streams of lines, `exitCode` and `pid`, so a server can be read until it is ready and a long run shown as it prints. `input` also takes a stream of text, and the `killSignal` and `forceKillAfter` options choose how a child is stopped when its scope closes.

### Changed

- `@shivaedev/command`: `startCommand` reads output only when a caller reads `stdout`, `stderr` or `result`, so a child waits on a full pipe that nobody reads.
- `@shivaedev/agent-opencode`: starts `opencode serve` through `@shivaedev/command`.
- `@shivaedev/local-postgres`: starts the app-owned PostgreSQL server through `@shivaedev/command`.
- `@shivaedev/supervisor`: starts supervised children through `@shivaedev/command`.

### Breaking

- `@shivaedev/agent-codex`: `codexLayer` starts `codex app-server` through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. A custom `ProcessSpawner` returns an Effect of its `LineProcess` (`Effect.succeed(peer)` for a fixed one) instead of the process itself.
