import { Cause } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { queryRuntime } from "@shivaedev/contract/retainQuery.ts";

interface FailedQuery {
	readonly atom: Atom.Atom<AsyncResult.AsyncResult<unknown, unknown>>;
	readonly cause: Cause.Cause<unknown>;
}

// Finds the contract queries behind an error that a page threw. A command is never among them, because reading it again would run it twice.
export function queriesFailedWith(registry: AtomRegistry.AtomRegistry, error: unknown): readonly FailedQuery[] {
	return [...registry.getNodes().values()].flatMap((node) => {
		const result: unknown = queryRuntime(node.atom) === undefined ? undefined : node.value();
		const failed = AsyncResult.isAsyncResult(result) && AsyncResult.isFailure(result) && Cause.squash(result.cause) === error;
		return failed ? [{ atom: node.atom, cause: result.cause }] : [];
	});
}
