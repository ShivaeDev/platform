import { Effect } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { isUnauthorized } from "@shivaedev/errors/taxonomy.ts";

type SessionRecheck = Effect.Effect<unknown, unknown>;
const rechecks = new WeakMap<AtomRegistry.AtomRegistry, SessionRecheck>();
// A failure a route's loader met reaches the page through the query's result too, as one error.
const reported = new WeakSet<object>();

export function firstUnauthorized(error: unknown): boolean {
	if (!isUnauthorized(error) || reported.has(error)) {
		return false;
	}
	reported.add(error);
	return true;
}

export function registerSessionRecheck(registry: AtomRegistry.AtomRegistry, recheck: SessionRecheck): () => void {
	rechecks.set(registry, recheck);
	return () => {
		rechecks.delete(registry);
	};
}

// Answers whether the session was asked for again, so that the refused call is worth another try.
export function recheckUnauthorized(registry: AtomRegistry.AtomRegistry, error: unknown): Effect.Effect<boolean> {
	const recheck = firstUnauthorized(error) ? rechecks.get(registry) : undefined;
	return recheck === undefined ? Effect.succeed(false) : Effect.isSuccess(recheck);
}
