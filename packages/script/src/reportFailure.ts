import { Cause, Console, Effect, Predicate, Runtime } from "effect";

function messageOf(error: unknown): string | undefined {
	return Predicate.hasProperty(error, "message") && typeof error.message === "string" ? error.message : undefined;
}

function messages(error: unknown, printed = ""): readonly string[] {
	const message = messageOf(error);
	if (message === undefined) {
		return [];
	}
	const cause = Predicate.hasProperty(error, "cause") ? error.cause : undefined;
	return printed.includes(message) ? messages(cause, printed) : [message, ...messages(cause, `${printed}${message}`)];
}

function described(cause: Cause.Cause<unknown>): string {
	const lines = Cause.hasDies(cause) ? [] : messages(Cause.squash(cause));
	return lines.length === 0 ? Cause.pretty(cause) : lines.join("\nCaused by: ");
}

export function reportFailure(name: string, cause: Cause.Cause<unknown>): Effect.Effect<void> {
	const error = Cause.squash(cause);
	if (Cause.hasInterruptsOnly(cause) || !Runtime.getErrorReported(error)) {
		return Effect.void;
	}
	return Console.error(`${name}: ${described(cause)}`);
}
