import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { AuthSession } from "@shivaedev/client/authSession.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import type { RegisteredSession } from "#client/module.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useFailureLayout } from "#client/useFailureLayout.ts";

export interface SessionCheck {
	readonly answered: RegisteredSession | null | undefined;
	readonly waiting: ReactNode;
}

// The last answer counts, also while a new check runs or fails: who she was a moment ago is a better guess than nobody.
export function useSessionCheck(
	session: AuthSession<RegisteredSession | null, unknown>,
	checking: ReactNode,
	loadFailure: ComponentType<FailureLayout> = FailureScreen,
	atSignIn = false,
): SessionCheck {
	const { cause, data, refresh, refreshing, result } = useQuery(session.atom);
	const layoutOf = useFailureLayout();
	// Sign-in sends a session away at once, so a session that may be over waits there for the answer. A server out of reach counts as before.
	if (atSignIn && refreshing && AsyncResult.isSuccess(result) && result.value !== null) {
		return { answered: undefined, waiting: checking };
	}
	if (Option.isSome(data) || Option.isNone(cause)) {
		return { answered: Option.getOrUndefined(data), waiting: checking };
	}
	const failure = layoutOf({ cause: cause.value, retry: refresh, retrying: false });
	return { answered: undefined, waiting: createElement(loadFailure, failure) };
}
