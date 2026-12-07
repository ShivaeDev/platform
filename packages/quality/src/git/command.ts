import { Context, Effect } from "effect";
import type { ChildProcessSpawner } from "effect/process";
import { type CommandResult, runCommand } from "@shivaedev/command/runCommand.ts";
import { SetupFailure } from "#failure.ts";

// The variables every git child receives on top of Quality's own environment; the CLI sets them once at launch.
export const GitEnvironment = Context.Reference<Readonly<Record<string, string | undefined>>>("@shivaedev/quality/GitEnvironment", {
	defaultValue: () => ({}),
});

export const run = Effect.fn("Git.run")(function* (
	cwd: string,
	args: readonly string[],
): Effect.fn.Return<CommandResult, SetupFailure, ChildProcessSpawner.ChildProcessSpawner> {
	const env = yield* GitEnvironment;
	return yield* runCommand("git", args, { cwd, env, extendEnv: true }).pipe(
		Effect.mapError((error) => new SetupFailure({ cause: error, message: `cannot run git in ${cwd}: ${error.message}` })),
	);
});

export function gitOrFail(cwd: string, args: readonly string[]): Effect.Effect<string, SetupFailure, ChildProcessSpawner.ChildProcessSpawner> {
	return Effect.flatMap(run(cwd, args), (result) =>
		result.exitCode === 0
			? Effect.succeed(result.stdout)
			: Effect.fail(new SetupFailure({ message: `git ${args[0]} exited ${result.exitCode}: ${result.stderr.trim()}` })),
	);
}
