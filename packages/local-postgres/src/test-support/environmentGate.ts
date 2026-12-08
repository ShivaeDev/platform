import { NodeServices } from "@effect/platform-node";
import { Config, Effect } from "effect";
import { runCommand } from "@shivaedev/command/runCommand.ts";

const checkRequirement = Effect.fn("EnvironmentGate.checkRequirement")(function* (requirement: string, command: string, args: readonly string[]) {
	const answer = yield* runCommand(command, args).pipe(
		Effect.timeout("10 seconds"),
		Effect.match({ onFailure: (error) => error.message, onSuccess: (result) => (result.exitCode === 0 ? undefined : result.stderr.trim()) }),
	);
	if (answer === undefined) {
		return { configured: true, requirement };
	}
	const message = `${requirement} is required: ${answer}`;
	if (yield* Config.String("CI").pipe(Config.withDefault(""))) {
		return yield* Effect.die(new Error(message));
	}
	return { configured: false, requirement: message };
});

// Vitest reads a kit's requirement while it collects the specs, before any story runs.
export function environmentGate(requirement: string, command: string, args: readonly string[]) {
	return Effect.runPromise(checkRequirement(requirement, command, args).pipe(Effect.provide(NodeServices.layer)));
}
