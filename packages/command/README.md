# @shivaedev/command

Run a child process from Effect, whether it runs to completion or serves for as long as a scope lasts, and get its output or a typed failure that says what went wrong, without rewriting the same spawn, stream handling and exit-code check in every package.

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

`startCommand(command, args, options)` starts the child in the caller's `Scope` and returns at once with a `RunningCommand`. Closing that scope stops a child that is still running. A `RunningCommand` has:

- `stdout` and `stderr`: streams of the lines the child prints to each pipe, for scanning a server's output until it is ready or showing a long run live. Each ends when the child closes that pipe.
- `exitCode`: waits for the child to exit.
- `isRunning`: answers at once whether the child is still running, for a caller that checks on the child without waiting for its exit.
- `result`: reads the whole output and the exit code into the same `{ exitCode, stderr, stdout }` that `runCommand` answers.
- `signal(signal)`: sends the child and its process group a signal and returns at once, for a signal the child answers and keeps running, such as `SIGUSR2` or a forwarded `SIGINT`.
- `kill(signal)`: stops the child with the signal, `SIGTERM` by default, and waits until it exits.
- `pid`: the child's process id.
- `channel`: a stream of the lines the child writes back over the channel, when the caller opened one with the `channel` option, and empty otherwise.

The line streams and `result` read the same pipes, so read each pipe through one of them. The child waits when nobody reads a full pipe, so read both streams and keep reading after the line you waited for, for example in fibers forked into the same scope.

```ts
const running = yield* startCommand("postgres", args, { killSignal: "SIGINT" });
const ready = yield* Deferred.make<void>();
yield* Effect.forkScoped(Stream.runDrain(running.stdout));
yield* Effect.forkScoped(
	Stream.runForEach(running.stderr, (line) => (line.includes("ready to accept connections") ? Deferred.succeed(ready, undefined) : Effect.void)),
);
yield* Deferred.await(ready);
```

### Failures

`CommandFailed` carries `command`, `exitCode`, `stderr` and a `message` such as `git exited with code 128: fatal: not a git repository`. `stderr` holds at most the last 2000 characters of the trimmed stderr, prefixed with `…` when it was cut. The arguments stay out of the failure because callers pass connection URLs and tokens on the command line and the failure reaches logs. Map it once into your own failure where your package's callers expect one:

```ts
commandOutput("git", args, { cwd }).pipe(Effect.catchTag("CommandFailed", (failure) => Effect.fail(new GitFailure({ message: failure.message }))));
```

A command that cannot start fails with Effect's `PlatformError`. `missingExecutable(error)` is true when the executable was not found, so a caller can fall back to another tool.

### Options

- `channel`: a stream of text written to a two-way channel on the child's file descriptor 3, for a child that talks with its caller while it runs, as a test host reporting that it is ready does. A Node child opens its end with `new Socket({ fd: 3 })` from `node:net`. The channel's write side closes when the stream ends, and `RunningCommand.channel` reads its answers.
- `cwd`: the working directory of the child.
- `env`: variables for the child. As in `effect/process`, the child sees only these variables unless `extendEnv` is `true`, which adds them on top of the current environment.
- `inherit`: the child writes straight to this process's stdout and stderr, as a command run from a terminal does. The result's `stdout` and `stderr` are then empty, and `CommandFailed` carries only the exit code.
- `forceKillAfter`: how long a child may take to exit after its stop signal before it is killed with `SIGKILL`. Without it, closing the scope waits for the child to exit.
- `input`: text written to the child's stdin, or a stream of text written as it arrives. The child's stdin closes when the stream ends.
- `interactive`: the child reads this process's own stdin, so a person at the terminal can answer it. Without `input` or `interactive`, the child finds stdin closed.
- `killSignal`: the signal that stops the child when its scope closes. It defaults to `SIGTERM`.

### Scope and interruption

`runCommand` and `commandOutput` own their child for their own duration. Interrupting the fiber that runs it stops the child, and the call holds no resources after it returns.

### Install

```sh
pnpm add @shivaedev/command effect @effect/platform-node
```
