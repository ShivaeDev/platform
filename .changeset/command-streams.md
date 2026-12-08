---
"@shivaedev/agent-codex": minor
"@shivaedev/agent-opencode": patch
"@shivaedev/local-postgres": patch
"@shivaedev/supervisor": patch
"@shivaedev/test-kits": minor
---

### Changed

- `@shivaedev/agent-opencode`: starts `opencode serve` through `@shivaedev/command`.
- `@shivaedev/local-postgres`: starts the app-owned PostgreSQL server through `@shivaedev/command`.
- `@shivaedev/supervisor`: starts supervised children through `@shivaedev/command`.

### Breaking

- `@shivaedev/agent-codex`: `codexLayer` starts `codex app-server` through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Import `ProcessSpawner`, `LineProcess` and `spawnLineProcess` from `@shivaedev/agent-codex/ProcessSpawner.ts` instead of `@shivaedev/agent-codex/adapters/process.ts`. A custom `ProcessSpawner` returns an Effect of its `LineProcess` (`Effect.succeed(peer)` for a fixed one) instead of the process itself, and `LineProcess` is stream-based: replace `onLine`, `onStderr` and `onExit` listeners with `stdout` and `stderr` streams of lines and an `exitCode` Effect, return `write(line)` as an Effect, and rename `kill()` to the `endInput` Effect, which closes the process's input.
- `@shivaedev/test-kits`: `hostProcess` starts the host through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Parent and child talk over a channel on file descriptor 3 instead of Node's IPC channel, so a child started any other way must open that descriptor for `reportHostReady`, `acknowledgeHostSignal`, `awaitHostStart` and `hostProcessReadouts`. The child's stderr is written to the parent's stderr instead of being inherited.
