# @shivaedev/heavy-lock

Run one heavy command at a time on a machine. A build in one repository waits while a test suite in another uses the memory, and says what it is waiting for.

```json
{
	"scripts": {
		"build": "heavy-lock -- tsc --build",
		"ready": "heavy-lock -- pnpm run build",
		"test": "heavy-lock -- vitest run"
	}
}
```

Put it before each script that needs much memory, in every repository. The first command runs, and the next one waits for its turn. A wrapped script may call another one, as `ready` calls `build` here: both run under the same lock. The command gets its arguments unchanged, and its exit code is the script's.

In CI, where `CI` is set, nothing waits.

## What a waiting command says

It says so when it starts to wait and again every minute:

```text
heavy-process lock: waiting for pid 41235 running `pnpm test` in /repo on branch feature/users since 14:02:10 (15m 5s); holder may be hung
heavy-process lock: acquired after 2m 0s
```

`holder may be hung` comes when a command has held the lock for 15 minutes. It keeps the lock all the same; look whether it still does something, and stop it yourself if not.

A command that crashed or was killed blocks nobody: the next one sees that its process is gone. **Never delete the lock's file to hurry,** or two heavy commands run at once.

A process that is killed in the moment in which it clears such a leftover can leave the directory `heavy-process.lock.reclaim` behind, and then everybody waits. Delete that directory when no other command is running.

## Where the lock is

It is the file `~/.cache/heavy-process.lock`. Set `HEAVY_PROCESS_LOCK` to another path to use one of your own, for all commands that should wait for each other.

It needs `ps`. Without one, the command runs without the lock and says so. On Alpine, install `procps`, because the `ps` there cannot tell when a process started.

A program that does not use this package can take part by [the same protocol](https://github.com/ShivaeDev/platform/blob/main/packages/heavy-lock/docs/protocol.md).

## In an Effect program

```ts
import { NodeCrypto, NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { HeldLock } from "@shivaedev/heavy-lock/HeldLock.ts";
import { withHeavyLock } from "@shivaedev/heavy-lock/withHeavyLock.ts";

const build = Effect.gen(function* () {
	const held = yield* HeldLock;
	const { exitCode } = yield* runCommand("pnpm", ["build"], { env: { ...held.env }, extendEnv: true, inherit: true });
	return exitCode;
});

const program = withHeavyLock(build, { command: "pnpm build" }).pipe(Effect.provide([NodeServices.layer, NodeCrypto.layerSecureRandom]));
```

The lock is free again when `build` ends, however it ends. Pass `held.env` to a program that you start, or a wrapped script in it waits for you forever. `command` is what the others read while they wait.

## Install

```sh
pnpm add --save-dev @shivaedev/heavy-lock @effect/platform-node @effect/platform-node-shared effect
```
