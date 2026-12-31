import { Context, Effect } from "effect";
import type { JobsConnection } from "#server/JobsConnection.ts";
import { PgBoss } from "#server/PgBoss.ts";

export function clientKey<const TKey extends string>(id: TKey) {
	const key = Context.Service<TKey, JobsConnection>(id);
	// A key is a function, whose own name cannot be assigned until it is writable.
	Object.defineProperty(key, "name", { writable: true });
	return {
		key,
		onClient: <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, Exclude<R, PgBoss> | TKey> =>
			Effect.flatMap(key, (boss) => Effect.provideService(effect, PgBoss, boss)),
	};
}
