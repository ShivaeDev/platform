import { Cause, Effect, Option } from "effect";

function described(error: unknown): string {
	return error instanceof Error && "_tag" in error ? `${String(error._tag)}: ${error.message}` : String(error);
}

// A repository build that refuses its model either fails with a typed error the host can answer or dies with the application's bug, and a story tells the two apart.
export function buildOutcome<E, R>(build: Effect.Effect<unknown, E, R>, built: string): Effect.Effect<string, never, R> {
	return build.pipe(
		Effect.matchCause({
			onFailure: (cause) => {
				const failure = Cause.findErrorOption(cause);
				return Option.isSome(failure) ? described(failure.value) : `dies with ${described(Cause.squash(cause))}`;
			},
			onSuccess: () => built,
		}),
	);
}
