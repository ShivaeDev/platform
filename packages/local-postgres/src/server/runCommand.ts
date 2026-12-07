import { Effect, PlatformError } from "effect";
import { commandOutput, missingExecutable, type CommandOptions as Options } from "@shivaedev/command/runCommand.ts";
import { PostgresCommandError } from "#server/PostgresCommandError.ts";

export type CommandOptions = Pick<Options, "env" | "extendEnv">;

export const runCommand = Effect.fn("LocalPostgres.runCommand")(function* (command: string, args: readonly string[], options: CommandOptions = {}) {
	const label = command === "docker" ? `docker ${args[0] ?? ""}`.trim() : command;
	const stdout = yield* commandOutput(command, args, options).pipe(
		Effect.catchTags({
			CommandFailed: (failure) =>
				Effect.fail(
					new PostgresCommandError({
						command: label,
						exitCode: failure.exitCode,
						message: failure.stderr || `${command} exited with code ${failure.exitCode}.`,
					}),
				),
			PlatformError: (cause) => Effect.fail(new PostgresCommandError({ cause, command: label, message: cause.message })),
		}),
	);
	return stdout.trim();
});

export function missingCommand(error: PostgresCommandError) {
	return error.cause instanceof PlatformError.PlatformError && missingExecutable(error.cause);
}
