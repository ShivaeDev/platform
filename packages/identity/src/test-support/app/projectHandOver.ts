import { Data, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql";
import { AccountHandOvers } from "#server/AccountHandOvers.ts";
import { authTestDatabase } from "#server/better-auth/testDatabase.ts";

export class HandOverRefused extends Data.TaggedError("HandOverRefused") {}

export function projectsGoToBob(ending: Effect.Effect<void, HandOverRefused> = Effect.void) {
	return Layer.effect(AccountHandOvers)(
		Effect.map(Effect.all([SqlClient.SqlClient, authTestDatabase]), ([sql, storage]) => [
			Effect.fn("Projects.handOver")(function* (userId: string) {
				const bob = (yield* storage.users).find(({ name }) => name === "bob");
				yield* sql`update projects set user_id = ${bob?.id ?? null} where user_id = ${userId}`;
				yield* ending;
			}),
		]),
	);
}

export function refusesToHandOver(person: string) {
	return Layer.effect(AccountHandOvers)(
		Effect.map(authTestDatabase, (storage) => [
			Effect.fn("Projects.handOver")(function* (userId: string) {
				if ((yield* storage.users).some(({ id, name }) => id === userId && name === person)) {
					return yield* new HandOverRefused();
				}
			}),
		]),
	);
}
