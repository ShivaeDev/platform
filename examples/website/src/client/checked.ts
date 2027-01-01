import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { State } from "#client/state.ts";

// Only what the server says counts: a browser still remembers a guest who is long gone. Who was here before knows the secret.
export function checked(state: typeof State.Type, session: AsyncResult.AsyncResult<unknown, unknown>): typeof State.Type {
	if (!AsyncResult.isSuccess(session) || session.waiting) {
		return state;
	}
	if (session.value === null) {
		return { ...state, joined: "no" };
	}
	const { joined, secret } = state;
	if (joined === "unknown") {
		return { ...state, joined: "yes", secret: "known" };
	}
	return { ...state, joined: "yes", secret: secret === "hidden" ? "planted" : secret };
}
