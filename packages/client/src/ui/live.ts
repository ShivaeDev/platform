import type * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { tellingRefreshes } from "#ui/failedRefreshes.ts";
import { watchingSession } from "#ui/refusedSession.ts";

interface LiveQuery<TInput, A, E> {
	readonly name: string;
	readonly query: (input: TInput) => Atom.Atom<AsyncResult.AsyncResult<A, E>>;
}

// A contract's query as a value that components list in `reads`. It stays up to date for as long as one of them shows it.
export function live<TInput, A, E>(query: LiveQuery<TInput, A, E>): UiAtom.Family<string, TInput, AsyncResult.AsyncResult<A, E>> {
	return UiAtom.family(
		Atom.family((input: TInput) => tellingRefreshes(watchingSession(query.query(input)))),
		{ name: query.name },
	);
}
