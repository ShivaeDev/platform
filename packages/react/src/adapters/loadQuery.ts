import type { LoaderFnContext } from "@tanstack/react-router";
import { Effect, Result } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { recheckUnauthorized } from "@shivaedev/client/sessionRecheck.ts";
import { isTransientFailure } from "@shivaedev/errors/taxonomy.ts";
import { keepLoaderQuery } from "#adapters/queryHandoff.ts";

export async function loadQuery<A, E>(
	registry: AtomRegistry.AtomRegistry,
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	{ abortController: { signal } }: Pick<LoaderFnContext, "abortController">,
): Promise<A> {
	const handoff = keepLoaderQuery(registry, atom, signal);
	const read = Effect.gen(function* () {
		const first = yield* Effect.result(AtomRegistry.getResult(registry, atom));
		if (Result.isSuccess(first) || !(yield* recheckUnauthorized(registry, first.failure))) {
			return first;
		}
		// The connection may have carried a session that has ended, such as before a new password, so a session that goes on gets its page.
		registry.refresh(atom);
		return yield* Effect.result(AtomRegistry.getResult(registry, atom, { suspendOnWaiting: true }));
	});
	const result = await Effect.runPromise(
		Effect.onError(read, () => Effect.sync(handoff.release)),
		{ signal },
	);
	if (Result.isSuccess(result)) {
		handoff.handOver();
		return result.success;
	}
	// The route's failure screen holds a query that failed transiently, so its live retry keeps running until the screen mounts.
	if (isTransientFailure(result.failure)) {
		handoff.handOver();
	} else {
		handoff.release();
	}
	throw result.failure;
}
