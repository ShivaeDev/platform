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

Put it before each script that needs much memory, in every repository. A wrapped script may call another one, as `ready` calls `build` here: both run under the same lock. In CI, where `CI` is set, nothing waits.

## When a command waits for long

A waiting command names the command it waits for, its process and its folder, and after 15 minutes adds `holder may be hung`. The lock is never taken away from a running command, so look whether that process still does something, and stop it if it does not.

A command that crashed or was killed blocks nobody, because the next one sees that its process is gone. **Never delete the lock's file to hurry,** or two heavy commands run at once.

The lock is the file `~/.cache/heavy-process.lock`. Set `HEAVY_PROCESS_LOCK` to another path for commands that should wait only for each other.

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

**Pass `held.env` to every program that you start,** or a wrapped script in it waits for you forever. `command` is what the others read while they wait.

## Install

```sh
pnpm add --save-dev @shivaedev/heavy-lock @effect/platform-node @effect/platform-node-shared effect
```

It needs `ps`. On Alpine, install `procps`.
