# @shivaedev/script

Scripts and command line tools with native Effect arguments, configuration and resource lifetimes. Declare the work once; the Node entry point handles parsing, scope closure, failure messages and process exit.

## Keep the script about its work

A small script should not need its own runtime and lifecycle wiring.

```ts
import { Config, Effect } from "effect";
import { Argument } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

export const greet = defineScript(import.meta, {
	args: { name: Argument.String("name") },
	run: ({ name }) =>
		Effect.gen(function* () {
			const greeting = yield* Config.String("GREETING");
			yield* Effect.logInfo(`${greeting} ${name}`);
		}),
});
```

## Write and run a script

`defineScript` starts the script when its file is the one Node was started with, or when a `bin` of its package loads it. Any other import, such as a test's, starts nothing. The script is named after its file, `greet` for `greet.ts`, or after the `bin` that started it. A file called `cli.ts` takes the name of its package's only `bin` even when you start it directly. `--version` answers with the version of the nearest `package.json`. `args` is a native Effect CLI configuration: use `Argument` for positional values and `Flag` for named options. The `run` callback receives their inferred values. Invalid arguments print a diagnostic and exit with code 1 before `run` starts. `--help` describes the arguments and exits with code 0 without running the work or reading its Config.

Use native `Config` inside the effect to read environment variables and native `Effect.logInfo` to log. A missing required configuration value fails the script. The entry point supplies Node platform services and a scope, so `Effect.acquireRelease` resources close on success, failure and Ctrl-C. Application services can be provided with native `Effect.provide` inside `run`.

```ts
import { Config, Effect, FileSystem } from "effect";
import { Argument, Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

export const greet = defineScript(import.meta, {
	args: {
		name: Argument.String("name"),
		count: Flag.Int("count").pipe(Flag.withDefault(1)),
	},
	run: ({ name, count }) =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const directory = yield* fs.makeTempDirectoryScoped();
			const greeting = yield* Config.String("GREETING");
			yield* fs.writeFileString(`${directory}/greeting.txt`, `${greeting} ${name}: ${count * 2}`);
			yield* Effect.logInfo(`Wrote a greeting for ${name}`);
		}),
});
```

`run` returns an Effect whose remaining requirements are Node services or `Scope`; provide application services in that effect. Success exits with code 0. Ctrl-C interrupts the work, releases resources and exits with code 130.

## Fail with a typed error

A typed failure prints `<script name>: <message>` on stderr, followed by the message of each `cause`, and exits with code 1 after releasing resources. A defect prints its stack trace. Two native Effect markers on the error class change that: `Runtime.errorExitCode` sets the exit code, and `Runtime.errorReported = false` prints nothing, for a script that already printed its result.

```ts
import { Runtime, Schema } from "effect";

export class ChecksFailed extends Schema.TaggedError<ChecksFailed>()("ChecksFailed", { message: Schema.String }) {
	override readonly [Runtime.errorExitCode] = 2;
}
```

## Offer several actions

`subcommands` takes native Effect commands. Leave out `run` when the script only has subcommands; it then shows its help. Give a subcommand its application services with `Command.provide`; a missing service is a type error.

```ts
import { Console } from "effect";
import { Argument, Command } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

const add = Command.make("add", { name: Argument.String("name") }, ({ name }) => Console.log(`Added ${name}`));

export const guests = defineScript(import.meta, { description: "Manage the guest list.", subcommands: [add] });
```

## Test a script

`defineScript` returns the native command. Export it: a command is an Effect, so Effect's type-check reports a call whose result goes nowhere. A test can then import it and run it with its own arguments and services through `Command.runWith(guests, { version: "" })(["add", "Ada"])`.

## Install

Install the script package with its native peers:

```sh
pnpm add @shivaedev/script effect @effect/platform-node
```

Save the first example as `greet.ts` and run it with Node:

```sh
GREETING=Hello node greet.ts Ada
```
