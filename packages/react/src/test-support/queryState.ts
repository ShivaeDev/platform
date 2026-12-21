import type { Effect, Exit } from "effect";
import type * as AsyncResult from "effect/reactivity/AsyncResult";
import type * as Atom from "effect/reactivity/Atom";
import type { QueryOptions } from "#client/resultState.ts";
import type { ErrorReport } from "#test/errorReports.ts";
import { type heldReads, queryView, type Unavailable } from "#test/queryView.ts";
import type { Screen } from "#test/Screen.ts";

export interface State {
	crash?: Exit.Exit<never>;
	readonly errorReports: ErrorReport[];
	marked?: { readonly content: Element | null; readonly shell: Element | null };
	native?: Atom.Writable<AsyncResult.AsyncResult<string, Unavailable>> | undefined;
	payload: string;
	readonly reads: ReturnType<typeof heldReads>;
	view?: Effect.Success<ReturnType<typeof queryView>>;
}

export function view(state: State) {
	if (!state.view) {
		throw new Error("The query screen is not open");
	}
	return state.view;
}

export function native(state: State) {
	if (!state.native) {
		throw new Error("Expected a writable native query");
	}
	return state.native;
}

export interface Engine {
	readonly screen: Screen;
	readonly state: State;
}

export function* openProbe({ screen, state }: Engine, options: QueryOptions) {
	const root = yield* screen.open();
	state.reads.next("first");
	state.view = yield* queryView(root, state.reads.queries("first"), options);
}
