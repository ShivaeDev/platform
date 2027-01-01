# @shivaedev/script

Write a script or a command line tool as one Effect. Arguments, `--help`, a readable failure and the exit code come with it, and what the script opened is closed again, also after Ctrl-C.

```ts
// greet.ts
import { Config, Effect } from "effect";
import { Argument, Flag } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

export const greet = defineScript(import.meta, {
	args: {
		name: Argument.String("name"),
		times: Flag.Int("times").pipe(Flag.withDefault(1)),
	},
	run: ({ name, times }) =>
		Effect.gen(function* () {
			const greeting = yield* Config.String("GREETING");
			yield* Effect.logInfo(`${greeting} ${name}`).pipe(Effect.repeat({ times: times - 1 }));
		}),
});
```

```sh
GREETING=Hello node greet.ts Ada --times 2
```

The file starts when you run it with Node, or through a `bin` of its package. An import, such as a test's, starts nothing. **Export the result,** or Effect's type check reports an Effect that nobody uses.

## Write the work

`args` takes Effect's own `Argument` for a value by its place and `Flag` for one by its name. `run` gets the values with their types.

In `run`, read settings with `Config` and take files, paths and child processes from Effect's environment: `yield* FileSystem.FileSystem` works as it is. Provide the services of your app with `Effect.provide`.

## Fail with a message

Let a typed error fail, and write no `try` and no `process.exit`. The script prints the error's `message` and the message of each `cause`, and exits with 1. A marker of Effect on the error's class changes the exit code:

```ts
import { Runtime, Schema } from "effect";

export class ChecksFailed extends Schema.TaggedError<ChecksFailed>()("ChecksFailed", { message: Schema.String }) {
	override readonly [Runtime.errorExitCode] = 2;
}
```

`override readonly [Runtime.errorReported] = false` prints nothing, for a script that has already said what is wrong.

## Offer several commands

```ts
import { Console } from "effect";
import { Argument, Command } from "effect/cli";
import { defineScript } from "@shivaedev/script/adapters/defineScript.ts";

const add = Command.make("add", { name: Argument.String("name") }, ({ name }) => Console.log(`Added ${name}`));

export const guests = defineScript(import.meta, { description: "Manage the guest list.", subcommands: [add] });
```

Give a command the services of your app with `Command.provide`.

## Test it

What `defineScript` returns is Effect's own command. Import it and run it with arguments: `Command.runWith(guests, { version: "" })(["add", "Ada"])`.

## Install

```sh
pnpm add @shivaedev/script effect @effect/platform-node
```
