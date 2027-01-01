import * as AsyncResult from "effect/reactivity/AsyncResult";
import { becomeGuest, type State } from "#client/state.ts";

// Takes over what the server says about the visitor's session. A guest is somebody who has drawn a flower, and a stranger has not. The browser may
// still remember a session that the server has dropped, so a result that is being checked (`waiting`) is ignored. A guest in the first answer was
// here before, so the secret, the live part below the flower, is there at once. A guest in a later answer has only now drawn the flower, perhaps in
// another window, and `becomeGuest` lets the secret open.
export function applySession(state: typeof State.Type, session: AsyncResult.AsyncResult<unknown, unknown>): typeof State.Type {
	if (!AsyncResult.isSuccess(session) || session.waiting) {
		return state;
	}
	if (session.value === null) {
		return { ...state, guestStatus: "stranger" };
	}
	const isFirstAnswer = state.guestStatus === "unknown";
	return isFirstAnswer ? { ...state, guestStatus: "guest", secretStage: "found" } : becomeGuest(state);
}
