import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { State } from "#client/state.ts";

// Only what the server says counts: a browser still remembers a guest who is long gone.
export function checked(state: typeof State.Type, session: AsyncResult.AsyncResult<unknown, unknown>): typeof State.Type {
	return AsyncResult.isSuccess(session) && !session.waiting ? { ...state, joined: session.value === null ? "no" : "yes" } : state;
}
