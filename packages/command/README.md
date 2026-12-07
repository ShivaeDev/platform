# @shivaedev/command

Run a child process from Effect and get its output or a typed failure that says what went wrong, without rewriting the same spawn, stream collection and exit-code check in every package.

## Why you want this

Running `git` or `docker` from Effect takes a scoped spawn, concurrent collection of stdout and stderr, and a check of the exit code. Each package that does this by hand ends up with its own failure shape. This package gives you one call that returns stdout or fails with the exit code and the end of stderr, and stops the child when the caller is interrupted.

```ts
import { commandOutput } from "@shivaedev/command/runCommand.ts";

const head = commandOutput("git", ["rev-parse", "HEAD"], { cwd: repository });
```

`head` succeeds with what git printed, or fails with `CommandFailed` naming `git`, its exit code and its stderr.

## Using it

### Running a command

`runCommand(command, args, options)` runs the command and succeeds with `{ exitCode, stderr, stdout }` whatever the exit code, so you can branch on an expected non-zero exit, such as `git grep` reporting no match. `commandOutput(command, args, options)` succeeds with stdout when the exit code is zero and otherwise fails with `CommandFailed`. Both require `ChildProcessSpawner` from `effect/process`; provide it with `NodeServices.layer` from `@effect/platform-node`.

### Working while a command runs

`startCommand(command, args, options)` starts the child in the caller's `Scope` and returns at once with a `RunningCommand`. Its `result` waits for the same `{ exitCode, stderr, stdout }` that `runCommand` answers, and `kill(signal)` sends the child that signal. The output is read from the moment the child starts, so the caller can work, wait for something else or forward a signal before it reads `result`. Closing the scope stops a child that is still running.

```ts
const running = yield* startCommand("pnpm", ["test"], { inherit: true, interactive: true });
yield* Effect.forkScoped(Effect.forever(Effect.flatMap(Queue.take(signals), running.kill)));
const { exitCode } = yield* running.result;
```

### Failures

`CommandFailed` carries `command`, `exitCode`, `stderr` and a `message` such as `git exited with code 128: fatal: not a git repository`. `stderr` holds at most the last 2000 characters of the trimmed stderr, prefixed with `…` when it was cut. The arguments stay out of the failure because callers pass connection URLs and tokens on the command line and the failure reaches logs. Map it once into your own failure where your package's callers expect one:

```ts
commandOutput("git", args, { cwd }).pipe(Effect.catchTag("CommandFailed", (failure) => Effect.fail(new GitFailure({ message: failure.message }))));
```

A command that cannot start fails with Effect's `PlatformError`. `missingExecutable(error)` is true when the executable was not found, so a caller can fall back to another tool.

### Options

- `cwd`: the working directory of the child.
- `env`: variables for the child. As in `effect/process`, the child sees only these variables unless `extendEnv` is `true`, which adds them on top of the current environment.
- `inherit`: the child writes straight to this process's stdout and stderr, as a command run from a terminal does. The result's `stdout` and `stderr` are then empty, and `CommandFailed` carries only the exit code.
- `input`: text written to the child's stdin.
- `interactive`: the child reads this process's own stdin, so a person at the terminal can answer it. Without `input` or `interactive`, the child finds stdin closed.

### Scope and interruption

`runCommand` and `commandOutput` own their child for their own duration. Interrupting the fiber that runs it stops the child, and the call holds no resources after it returns.

### Install

```sh
pnpm add @shivaedev/command effect @effect/platform-node
```
