---
"@shivaedev/agent-codex": minor
"@shivaedev/agent-opencode": patch
"@shivaedev/command": minor
"@shivaedev/local-postgres": patch
"@shivaedev/quality": patch
"@shivaedev/supervisor": patch
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/command`: `RunningCommand` hands out `stdout` and `stderr` as streams of lines, `exitCode`, `pid` and `signal(signal)`, which signals the child and returns at once. `result` collects `{ exitCode, stderr, stdout }` from the same streams.
- `@shivaedev/command`: the `channel` option opens a two-way channel of lines on the child's file descriptor 3, which `RunningCommand.channel` reads. `input` also takes a stream of text, and `killSignal` and `forceKillAfter` choose how the child is stopped when its scope closes.

### Changed

- `@shivaedev/quality`: `effect/process-starts` tells a long-lived child, such as a server or a supervised worker, to run through `startCommand` and read its line streams, instead of taking a config exception.
- `@shivaedev/agent-opencode`: starts `opencode serve` through `@shivaedev/command`.
- `@shivaedev/local-postgres`: starts the app-owned PostgreSQL server through `@shivaedev/command`.
- `@shivaedev/supervisor`: starts supervised children through `@shivaedev/command`.

### Breaking

- `@shivaedev/command`: `startCommand` no longer reads the child's output in the background. Output is read when a caller reads `stdout`, `stderr` or `result`. Migrate a caller that works while the child runs by reading `result` (or the streams) in a fiber it forks, as in `yield* Effect.forkScoped(running.result)`.
- `@shivaedev/agent-codex`: `codexLayer` starts `codex app-server` through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Import `ProcessSpawner`, `LineProcess` and `spawnLineProcess` from `@shivaedev/agent-codex/ProcessSpawner.ts` instead of `@shivaedev/agent-codex/adapters/process.ts`. A custom `ProcessSpawner` returns an Effect of its `LineProcess` (`Effect.succeed(peer)` for a fixed one) instead of the process itself, and `LineProcess` is stream-based: replace `onLine`, `onStderr` and `onExit` listeners with `stdout` and `stderr` streams of lines and an `exitCode` Effect, return `write(line)` as an Effect, and rename `kill()` to the `endInput` Effect, which closes the process's input. `connect` moves from `@shivaedev/agent-codex/adapters/connect.ts` to `@shivaedev/agent-codex/connect.ts` and returns an Effect: it takes the `LineProcess`, the timeout and one handlers object whose `notified`, `serverRequest` and `exited` return Effects, instead of three callbacks.
- `@shivaedev/test-kits`: `hostProcess` starts the host through `@shivaedev/command` and now requires `ChildProcessSpawner` from `effect/process`; provide `NodeServices.layer` from `@effect/platform-node/NodeServices`. Parent and child talk over a channel on file descriptor 3 instead of Node's IPC channel, so a child started any other way must open that descriptor for `reportHostReady`, `acknowledgeHostSignal`, `awaitHostStart` and `hostProcessReadouts`. The child's stderr is written to the parent's stderr instead of being inherited. `@shivaedev/test-kits/host/adapters/processReadouts.ts` is gone: replace `listenHostReadouts` in the child with `hostProcessReadouts` from `@shivaedev/test-kits/host/processReadouts.ts`, and `collectHostReadouts` in the parent with the `activeWork`, `finalizers` and `shutdownDuration` readouts that `hostProcess` returns. `forkHost`, `receiveHostMessage` and `stopHost` are gone from `@shivaedev/test-kits/host/adapters/process.ts`: start the host with `hostProcess`, receive its messages through the handle it returns, and stop it with that handle's `stop()`.
