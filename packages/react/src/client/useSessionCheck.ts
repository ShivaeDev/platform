import { Cause, Option } from "effect";
import { type ComponentType, createElement, type ReactNode } from "react";
import type { AuthSession } from "#client/authSession.ts";
import { FailureScreen } from "#client/FailureScreen.ts";
import type { RegisteredSession } from "#client/module.ts";
import type { FailureLayout } from "#client/QueryView.ts";
import { useQuery } from "#client/resultState.ts";
import { useFailureWording } from "#client/useFailureWording.ts";

export interface SessionCheck {
	readonly answered: RegisteredSession | null | undefined;
	readonly waiting: ReactNode;
}

// The last answer counts, also while a new check runs or fails: who she was a moment ago is a better guess than nobody.
export function useSessionCheck(
	session: AuthSession<RegisteredSession | null, unknown>,
	checking: ReactNode,
	loadFailure: ComponentType<FailureLayout> = FailureScreen,
): SessionCheck {
	const { cause, data, refresh } = useQuery(session.atom);
	const word = useFailureWording();
	if (Option.isSome(data) || Option.isNone(cause)) {
		return { answered: Option.getOrUndefined(data), waiting: checking };
	}
	const failure = { error: Cause.squash(cause.value), message: word(cause.value), retry: refresh, retrying: false };
	return { answered: undefined, waiting: createElement(loadFailure, failure) };
}
