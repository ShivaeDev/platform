import { Effect } from "effect";
import { isolateDatabase } from "#server/adapters/isolateDatabase.ts";
import { connectionHint } from "#server/connectionHint.ts";
import type { PostgresTestTemplate } from "#server/database.ts";

export function withIsolatedDatabase<A, E, R>(effect: Effect.Effect<A, E, R>, options?: { readonly template?: PostgresTestTemplate }) {
	return Effect.scoped(isolateDatabase(effect, options)).pipe(Effect.mapError(connectionHint));
}
