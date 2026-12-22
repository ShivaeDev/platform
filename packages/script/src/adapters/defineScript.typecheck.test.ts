import { Context, Effect, Schema } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { expectTypeOf } from "vitest";
import { defineScript, type ScriptServices } from "#adapters/defineScript.ts";

class Refused extends Schema.TaggedError<Refused>()("Refused", { message: Schema.String }) {}
class Missing extends Context.Service<Missing, { readonly value: string }>()("@shivaedev/script/Missing") {}

const refused = Command.make("refuse", {}, () => Effect.fail(new Refused({ message: "no" })));
const unprovided = Command.make("unprovided", {}, () => Missing);

const command = defineScript(import.meta, {
	args: {
		count: Flag.Int("count").pipe(Flag.withDefault(1)),
		name: Argument.String("name"),
	},
	run: (args) => {
		expectTypeOf(args).toEqualTypeOf<{ readonly count: number; readonly name: string }>();
		return Effect.void;
	},
	subcommands: [refused],
});

expectTypeOf<Command.Error<typeof command>>().toEqualTypeOf<Refused>();
expectTypeOf<Command.Services<typeof command>>().toEqualTypeOf<ScriptServices>();

// @ts-expect-error a subcommand whose service nobody provides cannot start
defineScript(import.meta, { subcommands: [unprovided] });
