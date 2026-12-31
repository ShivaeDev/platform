import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { FailureChoices, Unhandled } from "@shivaedev/client/failureChoices.ts";
import { useLoaderHandoff } from "#adapters/useLoaderHandoff.ts";
import type { QueryFailuresOption } from "#client/failures.ts";
import { type QueryState, useQueryState } from "#client/resultState.ts";
import { loadedQuery } from "#loadedQuery.ts";

export interface LoadedQueryState<A, E> extends Omit<QueryState<A, E>, "cause" | "data" | "refusal" | "result"> {
	readonly data: A;
}

export type LoadedQueryOptions<E> = QueryFailuresOption<E>;

// Options are required while the query can fail with a rejection the app declared, so the call names what it shows.
export type LoadedQueryArguments<E> = [Unhandled<E>] extends [never] ? [options?: LoadedQueryOptions<E>] : [options: LoadedQueryOptions<E>];

// The callers have already checked the handlers against the query's rejections: `useLoaderQuery` here, `queryRoute` where the route is declared.
export function useLoadedQueryState<A, E>(
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	loaded: A,
	failures: FailureChoices["failures"],
): LoadedQueryState<A, E> {
	useLoaderHandoff(atom);
	return loadedQuery(useQueryState(atom, { failures, loaded: true }), loaded);
}

export function useLoaderQuery<A, E>(
	atom: Atom.Atom<AsyncResult.AsyncResult<A, E>>,
	loaded: NoInfer<A>,
	...[options]: NoInfer<LoadedQueryArguments<E>>
): LoadedQueryState<A, E> {
	return useLoadedQueryState(atom, loaded, options?.failures);
}
