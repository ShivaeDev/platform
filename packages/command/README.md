# @shivaedev/command

Run another program from Effect, such as `git` or `docker`, and get what it printed or a failure that says what went wrong. When your Effect is interrupted, the program is stopped too.

```ts
import { commandOutput } from "@shivaedev/command/runCommand.ts";

const head = commandOutput("git", ["rev-parse", "HEAD"], { cwd: repository });
```

When git ends with another code than 0, this fails with `CommandFailed`, and the message reads `git exited with code 128: fatal: not a git repository`.

It needs `ChildProcessSpawner`, which `NodeServices.layer` of `@effect/platform-node` provides. A script and an operation of the web server have it already. For a job, merge that Layer into the `services` of `jobs` in your [app's description](https://github.com/ShivaeDev/platform/tree/main/packages/server#run-your-jobs).

## Run a command to its end

`runCommand` gives `{ exitCode, stdout, stderr }` for every exit code. Use it instead of `commandOutput` for a command such as `git grep`, where 1 only means "no match".

- **`env` is everything that the command sees,** so it then lacks even `PATH`. Add `extendEnv: true` to put your variables on top of the current ones.
- **`inherit: true`** shows the output in your terminal, and the result then has no text. Add `interactive: true` when somebody has to answer the command, such as a login.

**`CommandFailed` leaves the arguments out,** because they can carry a password and failures reach the log. Keep them out of an error of your own too.

A command that cannot start fails with Effect's `PlatformError`. `missingExecutable(error)`, from `runCommand.ts` too, is `true` when the program is not installed, so that you can take another one.

## Work while a command runs

`startCommand`, from the same module, returns as soon as the program runs. It stops with the scope in which you start it:

```ts
const running = yield* startCommand("postgres", args, { killSignal: "SIGINT" });
const ready = yield* Deferred.make<void>();
yield* Effect.forkScoped(Stream.runDrain(running.stdout));
yield* Effect.forkScoped(
	Stream.runForEach(running.stderr, (line) => (line.includes("ready to accept connections") ? Deferred.succeed(ready, undefined) : Effect.void)),
);
yield* Deferred.await(ready);
```

**Read `stdout` and `stderr` to the end, both of them.** The program stands still when it has printed a lot and nobody reads it. `running.result` collects both for you; use either that or the two streams of lines.

**Closing the scope waits until the program has ended.** For one that may ignore the signal, `forceKillAfter: "5 seconds"` ends it by force.

To talk with a Node program of your own while it runs, pass a stream of text as `channel`. The program opens its end with `new Socket({ fd: 3 })` from `node:net`, and `running.channel` gives the lines that it writes back.

## Install

```sh
pnpm add @shivaedev/command effect @effect/platform-node
```
