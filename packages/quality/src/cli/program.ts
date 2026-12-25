import { Console, Effect } from "effect";
import { mergeBaseline } from "#baseline/merge.ts";
import { parseCommand } from "#cli/args.ts";
import { ci } from "#cli/ci.ts";
import type { Invocation } from "#cli/Invocation.ts";
import { USAGE } from "#cli/usage.ts";
import { SetupFailure } from "#failure.ts";
import { GitEnvironment } from "#git/command.ts";
import { launchEnvironment } from "#git/launchEnvironment.ts";
import { setup } from "#hooks/setup.ts";

const dispatch = Effect.fn("Cli.dispatch")(function* (args: readonly string[], { cwd, launch }: Invocation) {
	const parsed = parseCommand(args);
	if (parsed._tag === "Usage") {
		return yield* new SetupFailure({ message: `${parsed.problem}\n\n${USAGE}` });
	}
	const { command } = parsed;
	if ("config" in command) {
		// Reading the configuration loads every rule and compiler, which takes far longer than the commands below.
		const { configured } = yield* Effect.promise(() => import("#cli/configured.ts"));
		return yield* configured(command, cwd);
	}
	switch (command._tag) {
		case "Help":
			return yield* Console.log(USAGE);
		case "Ci":
			return yield* ci(cwd, command.coverage);
		case "BaselineMerge":
			return yield* mergeBaseline(command.base, command.ours, command.theirs);
		case "Setup":
			return yield* setup(cwd, launch);
	}
});

export const program = Effect.fn("Cli.program")(function* (args: readonly string[], invocation: Invocation) {
	const environment = yield* launchEnvironment(invocation.cwd);
	return yield* dispatch(args, invocation).pipe(Effect.provideService(GitEnvironment, environment));
});
