import { Deferred, Effect } from "effect";
import type { betterAuthDatabase } from "#server/better-auth/adapters/database.ts";

export type HeldMoment = "before taking a connection" | "before running its query" | "after its query was answered";
type Database = Effect.Success<ReturnType<typeof betterAuthDatabase>>;

interface Hold {
	readonly moment: HeldMoment;
	readonly reached: Deferred.Deferred<void>;
	readonly resumed: Deferred.Deferred<void>;
}

// Better Auth takes a connection and runs its query in separate promise steps, so a story stops a call between two of them.
export function heldDatabase(database: Database) {
	let hold: Hold | undefined;
	async function pass(moment: HeldMoment) {
		if (hold?.moment === moment) {
			await Effect.runPromise(Deferred.succeed(hold.reached, undefined).pipe(Effect.andThen(Deferred.await(hold.resumed))));
		}
	}
	const current = Effect.suspend(() => (hold === undefined ? Effect.die(new Error("No story trait holds a database call")) : Effect.succeed(hold)));
	const pool: Database = {
		...database,
		connect: async () => {
			await pass("before taking a connection");
			const client = await database.connect();
			const query: unknown = Reflect.get(client, "query");
			if (typeof query !== "function") {
				throw new Error("The auth database client has no query function");
			}
			Reflect.set(client, "query", async (...statement: readonly unknown[]): Promise<unknown> => {
				await pass("before running its query");
				try {
					return await Reflect.apply(query, client, statement);
				} finally {
					await pass("after its query was answered");
				}
			});
			return client;
		},
	};
	return {
		holdAt: Effect.fnUntraced(function* (moment: HeldMoment) {
			hold = { moment, reached: yield* Deferred.make<void>(), resumed: yield* Deferred.make<void>() };
		}),
		pool,
		reached: Effect.flatMap(current, ({ reached }) => Deferred.await(reached)),
		resume: Effect.flatMap(current, ({ resumed }) => Deferred.succeed(resumed, undefined)).pipe(Effect.asVoid),
	};
}
