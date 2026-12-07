import type { LoaderFnContext } from "@tanstack/react-router";
import { Effect } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { querySignals } from "@shivaedev/contract/querySignals.ts";
import { readsAgain, transientRejections } from "@shivaedev/contract/transientRejections.ts";
import { keepLoaderQuery } from "#adapters/queryHandoff.ts";
import { recheckUnauthorized } from "#sessionRecheck.ts";

export async function loadQuery<A, E>(
	registry: AtomRegistry.AtomRegistry,
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	{ abortController }: Pick<LoaderFnContext, "abortController">,
): Promise<A> {
	const { signal } = abortController;
	const handoff = keepLoaderQuery(registry, atom, signal);
	let handedOver = false;
	try {
		const result = await Effect.runPromise(
			Effect.result(AtomRegistry.getResult(registry, atom, { suspendOnWaiting: registry.get(querySignals(atom)).retained !== true })),
			{ signal },
		);
		if (result._tag === "Failure") {
			recheckUnauthorized(registry, result.failure);
			// The route's failure screen holds a query that failed transiently, so its live retry keeps running until the screen mounts.
			if (readsAgain(result.failure, transientRejections(atom))) {
				handoff.handOver();
				handedOver = true;
			}
			throw result.failure;
		}
		handoff.handOver();
		return result.success;
	} catch (error) {
		if (!handedOver) {
			handoff.release();
		}
		if (signal.aborted) {
			const canceled = new Error("Query loading canceled", { cause: error });
			canceled.name = "AbortError";
			throw canceled;
		}
		throw error;
	}
}
