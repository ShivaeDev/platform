# @shivaedev/heavy-lock

Heavy commands from different repositories compete for the same machine's memory. This package gives cooperating builds, type checks and test suites one shared lock, so another run waits its turn and tells you which command holds it.

## Why you want this

A build in one repository cannot see that a test suite in another already uses the machine. Wrap each heavy command once, and both use the same lock:

```sh
heavy-lock -- pnpm build
```

The command that gets the lock runs. The next waits, names the holder, and runs after the first releases it. A wrapped script can call another wrapped script: the inner command joins the hold instead of waiting for itself. The command's own exit code stays visible to the caller.

## Using it

### How to think about it

A **holder** is the process that takes the lock and waits for its command. The lock file records that process's PID, its process start time, a fresh hold ID, the command, the working directory, its Git branch when available and when the hold began. PID and process start time together distinguish a live holder from a PID the operating system reused.

A **hold** lasts until the owner's scope closes. Another caller using the same lock path waits while the holder is live. A dead holder, a mismatched process start time or an invalid holder file can be reclaimed. Release checks the hold ID before removing the file, so a caller cannot release a different holder's lock.

A **joined hold** lets nested work share its owner's lifetime. The command line gives the child `HEAVY_PROCESS_LOCK_ID` and the selected path in `HEAVY_PROCESS_LOCK`; a nested run joins when that ID matches the lock file. In an Effect program, an existing `HeldLock` service joins directly. Joining does not take ownership of release: the outer hold remains in charge.

This is an advisory lock. Give cooperating commands the same path and route their heavy work through it. [The shared protocol](https://github.com/ShivaeDev/platform/blob/main/packages/heavy-lock/docs/protocol.md) describes how another implementation can participate.

### Once per repository: wrap the heavy scripts

Put the wrapper on the scripts that start heavy work:

```json
{
	"scripts": {
		"build": "heavy-lock -- tsc --build",
		"ready": "heavy-lock -- pnpm run build",
		"test": "heavy-lock -- vitest run"
	}
}
```

`ready` holds the lock while it calls `build`; `build` joins that hold. Use `heavy-lock -- <command> [args...]` to run one executable and pass its arguments unchanged, including flags. A command without flags can omit the separator. `heavy-lock --help` shows usage without running a command.

### Every run: read the wait and the result

```sh
heavy-lock -- pnpm test
```

The wrapper waits for the lock, starts the command with inherited standard input, output and error streams, and releases its hold when the command exits.

A waiter prints to stderr when it starts waiting and reminds you every minute. After it acquires the lock, it prints how long it waited:

```text
heavy-process lock: waiting for pid 41235 running `pnpm test` in /repo on branch feature/users since 14:02:10 (1m 5s)
heavy-process lock: waiting for pid 41235 running `pnpm test` in /repo on branch feature/users since 14:02:10 (15m 5s); holder may be hung
heavy-process lock: acquired after 2m 0s
```

The waiting line identifies the holder's PID, command, directory and Git branch recorded when acquisition began. If Git is unavailable, the holder is outside a Git repository, HEAD is detached or an older participant supplies no branch, the branch is omitted. The time is local; the duration in that line is the age of the hold. Once the hold reaches 15 minutes, the line adds `holder may be hung`. The Effect API's `hungAfter` option changes that threshold. The warning appears at the next poll, even before a minute reminder, and repeats with subsequent reminders. It does not preempt the holder. The acquired line measures this caller's wait.

| Exit code             | Meaning                                                                                   |
| --------------------- | ----------------------------------------------------------------------------------------- |
| The command's code    | The command exited on its own, including an exit chosen by its signal handler.            |
| `128 + signal number` | The command died from a signal, or the wrapper received a supported signal while waiting. |
| `127`                 | The executable could not start.                                                           |
| `1`                   | Invalid CLI arguments, acquisition failure or lock cleanup failure.                       |

The child is the leader of its own process group. While it runs, the wrapper forwards `SIGINT`, `SIGTERM` and `SIGHUP` to it, and the child's exit decides the wrapper's exit. A signal while waiting stops the wait and leaves the current holder's file alone.

### Once per Effect program: provide the hold

Use `withHeavyLock` when one Effect owns the heavy work. Read `HeldLock.env` and pass it to any child that may itself run a wrapped command:

```ts
import { NodeCrypto, NodeServices } from "@effect/platform-node";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { withHeavyLock } from "@shivaedev/heavy-lock/withHeavyLock.ts";
import { Effect } from "effect";

const build = Effect.gen(function* () {
	const held = yield* HeldLock;
	const { exitCode } = yield* runCommand("pnpm", ["build"], { env: { ...held.env }, extendEnv: true, inherit: true });
	return exitCode;
});

const program = withHeavyLock(build, { command: "pnpm build" }).pipe(Effect.provide([NodeServices.layer, NodeCrypto.layerSecureRandom]));
```

`withHeavyLock` provides `HeldLock` to `build`. `runCommand` from [`@shivaedev/command`](https://github.com/ShivaeDev/platform/tree/main/packages/command#readme) starts the child. `NodeServices.layer` supplies the filesystem, path and process-spawning services, and `NodeCrypto.layerSecureRandom` supplies Effect's `SecureRandom`, which draws the lock IDs. The lock is released when the Effect succeeds, fails or is interrupted; a failure from `build` stays its own failure. Interrupting a waiter leaves the existing holder and no temporary draft behind.

Filesystem cleanup failures are reported. Draft and reclamation-gate cleanup failures fail acquisition; a scoped release failure surfaces as a defect containing a `HeavyLockError` and the filesystem cause. Effect retains a work failure alongside a release failure. The CLI reports cleanup failures and exits with code 1.

For a service that owns the hold through a Layer, use `heavyLockLayer`:

```ts
import { NodeCrypto, NodeServices } from "@effect/platform-node";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { heavyLockLayer } from "@shivaedev/heavy-lock/withHeavyLock.ts";
import { Effect, Layer } from "effect";

const lockLayer = heavyLockLayer({ command: "asset pipeline" }).pipe(Layer.provide([NodeServices.layer, NodeCrypto.layerSecureRandom]));

const program = Effect.gen(function* () {
	const held = yield* HeldLock;
	return held.env;
}).pipe(Effect.provide(lockLayer));
```

The Layer owns the hold for its lifetime. Use `acquireHeavyLock` directly when the surrounding Scope should own acquisition:

```ts
import { NodeCrypto, NodeServices } from "@effect/platform-node";
import { acquireHeavyLock } from "@shivaedev/heavy-lock/acquire.ts";
import { Effect } from "effect";

const program = Effect.scoped(
	Effect.gen(function* () {
		const held = yield* acquireHeavyLock({ command: "asset pipeline" });
		return held.env;
	}),
).pipe(Effect.provide([NodeServices.layer, NodeCrypto.layerSecureRandom]));
```

`acquireHeavyLock` returns the held environment rather than providing the service. Its surrounding Scope owns release. A nested `withHeavyLock` joins an existing `HeldLock` service instead of waiting for itself.

### API

Import the module that defines each name; there is no root entry.

| Module                                   | Exports                                                     |
| ---------------------------------------- | ----------------------------------------------------------- |
| `@shivaedev/heavy-lock/acquire.ts`       | `acquireHeavyLock`, `HeavyLockOptions`, `HeavyLockServices` |
| `@shivaedev/heavy-lock/withHeavyLock.ts` | `withHeavyLock`, `heavyLockLayer`                           |
| `@shivaedev/heavy-lock/HeldLock.ts`      | `HeldLock`, `HeldLockShape`                                 |
| `@shivaedev/heavy-lock/error.ts`         | `HeavyLockError`, `failWith`                                |

`HeldLock` is an Effect service whose value is `HeldLockShape`. Its `env` contains the hold ID and selected lock path for children, including when an explicit `lockPath` overrides `HEAVY_PROCESS_LOCK`, and is empty when CI or a missing `ps` skips acquisition. Pass `held.env` to child processes so nested runs join the same hold. `HeavyLockError` has the tag `HeavyLockError`, a `message` and an optional `cause`; caller failures remain separate from acquisition failures. `failWith(message)` constructs an error mapper that keeps the cause.

| Option         | Meaning                                                                              | Default                                                            |
| -------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| `command`      | Command description recorded for waiters.                                            | This process's arguments after the executable, joined with spaces. |
| `lockPath`     | File every participating caller shares.                                              | `HEAVY_PROCESS_LOCK`, then `HOME/.cache/heavy-process.lock`.       |
| `pollInterval` | Delay between waiting attempts.                                                      | One second.                                                        |
| `hungAfter`    | Hold age before warning that the holder may be hung; accepts Effect duration inputs. | Fifteen minutes.                                                   |

The package also exposes the modules that implement the shared protocol, such as `@shivaedev/heavy-lock/lockFile.ts`; the [protocol reference](https://github.com/ShivaeDev/platform/blob/main/packages/heavy-lock/docs/protocol.md) describes the holder and acquisition rules. Use the scoped acquisition API for ordinary command wrapping: the lower-level `tryAcquire` registers no release finalizer, so its caller must release an acquired hold.

### Install and environment

```sh
pnpm add --save-dev @shivaedev/heavy-lock @effect/platform-node @effect/platform-node-shared effect
```

The Effect packages are peers. The package requires Node 24 or later.

| Variable                | Meaning                                                                      |
| ----------------------- | ---------------------------------------------------------------------------- |
| `HEAVY_PROCESS_LOCK`    | Shared lock path when `lockPath` is not supplied.                            |
| `HOME`                  | Supplies `HOME/.cache/heavy-process.lock` when no explicit path is supplied. |
| `HEAVY_PROCESS_LOCK_ID` | An inherited hold ID; joins when it matches the lock file.                   |
| `CI`                    | A nonempty value skips acquisition. An empty value does not.                 |
| `PATH`                  | Locates `ps`. Without `ps`, acquisition is skipped with one notice line.     |

The Effect API reads all but `PATH` through Effect's `Config`, so a `ConfigProvider` can supply them; `ps` is looked up on the process's own `PATH`. CI, or a `PATH` without `ps`, gives `HeldLock.env` no new owner ID and leaves another holder's lock alone.

### Limits

- Participants must share a lock path. This does not stop commands that run outside the protocol.
- A hold needs `ps -o lstart= -p <pid>` in the C locale and a filesystem that supports hard links and atomic directory creation in the lock directory. All participants must use the [reclamation gate protocol](https://github.com/ShivaeDev/platform/blob/main/packages/heavy-lock/docs/protocol.md#acquire-and-reclaim); stop participants before upgrading from an implementation that renames stale locks.
- Without `ps` on the `PATH` the lock cannot record a holder, so the command runs without the lock and prints `heavy-process lock: ps is not on the PATH, so this command runs without the lock.` to stderr. A `ps` that runs but prints no start time fails acquisition and does not run the command. BusyBox `ps`, as in Alpine images, cannot run `ps -o lstart= -p <pid>`, so there `heavy-lock` exits 1 with ``heavy-lock: Could not read this process's start time because this ps does not support `ps -o lstart= -p <pid>`, as BusyBox ps in Alpine images does not; install procps, or set CI to run the command without the lock.``
- The holder's identity is the wrapper process and its start time. A matching inherited hold ID joins the recorded hold; it is not an authentication token.
- A stopped holder can leave a file behind. The next acquisition checks its identity and reclaims a stale file; do not remove a live holder's file to hurry a waiter.
- An uncatchable termination during reclamation can leave `<lock>.reclaim` behind. Stop participants and remove that abandoned directory before restarting them.
- Signal forwarding does not promise delivery to every descendant or exactly-once delivery under terminal-generated signals.
