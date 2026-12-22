import type { LoaderFnContext } from "@tanstack/react-router";
import { Effect } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { keepLoaderQuery } from "#adapters/queryHandoff.ts";
import { recheckUnauthorized } from "#sessionRecheck.ts";

export async function loadQuery<A, E>(
	registry: AtomRegistry.AtomRegistry,
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	{ abortController: { signal } }: Pick<LoaderFnContext, "abortController">,
): Promise<A> {
	const handoff = keepLoaderQuery(registry, atom, signal);
	const read = Effect.result(AtomRegistry.getResult(registry, atom)).pipe(Effect.onError(() => Effect.sync(handoff.release)));
	const result = await Effect.runPromise(read, { signal });
	if (result._tag === "Success") {
		handoff.handOver();
		return result.success;
	}
	recheckUnauthorized(registry, result.failure);
	// The route's failure screen holds a query that failed transiently, so its live retry keeps running until the screen mounts.
	if (isTransientFailure(result.failure)) {
		handoff.handOver();
	} else {
		handoff.release();
	}
	throw result.failure;
}
