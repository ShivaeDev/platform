import { Effect } from "effect";
import { PostgresVersionMismatch } from "#server/PostgresVersionMismatch.ts";

export function outcomeOf<R>(run: Effect.Effect<unknown, Error, R>, done: string) {
	return Effect.match(run, {
		onFailure: (error) =>
			error instanceof PostgresVersionMismatch
				? `refused PostgreSQL ${error.observedVersion}, expected ${error.expectedVersion}`
				: `failed: ${error.message.trim()}`,
		onSuccess: () => done,
	});
}
