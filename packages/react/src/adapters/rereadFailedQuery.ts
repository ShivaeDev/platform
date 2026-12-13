import { Cause, Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { queryRuntime } from "@shivaedev/contract/retainQuery.ts";

function failedWith(value: unknown, error: unknown): boolean {
	return AsyncResult.isAsyncResult(value) && AsyncResult.isFailure(value) && Cause.squash(value.cause) === error;
}

// A query that a warm list or the shell keeps mounted still holds its failure when the page that threw it renders again, so the retry waits for a new
// answer. Only contract queries are read again: refreshing a failed command would run it twice.
export async function rereadFailedQuery(registry: AtomRegistry.AtomRegistry, error: unknown): Promise<boolean> {
	const failed: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>[] = [...registry.getNodes().values()]
		.filter((node) => queryRuntime(node.atom) !== undefined && failedWith(node.value(), error))
		.map((node) => node.atom);
	await Promise.all(
		failed.map((atom) => {
			registry.refresh(atom);
			return Effect.runPromise(Effect.exit(AtomRegistry.getResult(registry, atom, { suspendOnWaiting: true })));
		}),
	);
	return failed.length > 0;
}
