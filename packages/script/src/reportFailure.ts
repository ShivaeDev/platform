import { Cause, Console, Effect, Runtime } from "effect";

function messages(error: Error): readonly string[] {
	return [error.message === "" ? error.name : error.message, ...(error.cause instanceof Error ? messages(error.cause) : [])];
}

function described(cause: Cause.Cause<unknown>): string {
	const error = Cause.squash(cause);
	return Cause.hasDies(cause) || !(error instanceof Error) ? Cause.pretty(cause) : messages(error).join("\nCaused by: ");
}

export function reportFailure(name: string, cause: Cause.Cause<unknown>): Effect.Effect<void> {
	const error = Cause.squash(cause);
	if (Cause.hasInterruptsOnly(cause) || !Runtime.getErrorReported(error)) {
		return Effect.void;
	}
	return Console.error(`${name}: ${described(cause)}`);
}
