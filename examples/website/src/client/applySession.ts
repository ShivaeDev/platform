import * as AsyncResult from "effect/reactivity/AsyncResult";
import type { State } from "#client/state.ts";

const SECRET_STAGE_FOR_GUEST = { found: "found", hidden: "opening", open: "open", opening: "opening", unknown: "found" } as const;

// Takes over what the server says about the visitor's session, which somebody has once they have drawn a flower. The browser may still remember a
// session that the server has dropped, so a result that is being checked (`waiting`) is ignored. A session in the first answer belongs to somebody
// who was here before, so the secret, the live part below the flower, is there at once. One in a later answer is new: the visitor has only now drawn
// the flower, perhaps in another window, and the secret opens.
export function applySession(state: typeof State.Type, session: AsyncResult.AsyncResult<unknown, unknown>): typeof State.Type {
	if (!AsyncResult.isSuccess(session) || session.waiting) {
		return state;
	}
	if (session.value !== null) {
		return { ...state, secretStage: SECRET_STAGE_FOR_GUEST[state.secretStage] };
	}
	return state.secretStage === "unknown" ? { ...state, secretStage: "hidden" } : state;
}
