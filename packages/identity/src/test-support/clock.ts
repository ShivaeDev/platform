import { DateTime, type Effect } from "effect";
import { withIsolatedDatabase } from "@shivaedev/test-sql/server/withIsolatedDatabase.ts";
import { withControlledDate } from "@shivaedev/test-story/server/adapters/withControlledDate.ts";

export const storyClock = DateTime.makeUnsafe("2026-11-04T12:00:00Z");

export function withIdentityDatabase<A, E, R>(effect: Effect.Effect<A, E, R>, providerTime?: () => number) {
	return withIsolatedDatabase(withControlledDate(effect, providerTime));
}
